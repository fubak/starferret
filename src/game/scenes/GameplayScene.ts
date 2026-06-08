import Phaser from "phaser";
import { InputService } from "../systems/InputService";
import { PlayerShip } from "../entities/player/PlayerShip";
import { ProjectileManager } from "../systems/ProjectileManager";
import { CombatSystem } from "../systems/CombatSystem";
import { MissionDirector, ObjectiveStatus } from "../systems/MissionDirector";
import { EnemyShip } from "../entities/enemies/EnemyShip";
import { Pickup } from "../entities/pickups/Pickup";
import { SaveService } from "../systems/SaveService";
import { FixedTimestepper } from "../core/FixedTimestepper";
import { UIBuilder } from "../systems/UIBuilder";
import { SpawnSystem } from "../systems/SpawnSystem";
import { CollisionSystem } from "../systems/CollisionSystem";
import { WaveScheduler } from "../systems/WaveScheduler";
import {
  PICKUP_HULL_REPAIR,
  PICKUP_SALVAGE,
  PICKUP_SHIELD_BOOST,
  PLAYER_CONTACT_DAMAGE,
} from "../config/constants";

export class GameplayScene extends Phaser.Scene {
  private player!: PlayerShip;
  private inputService!: InputService;
  private combatSystem!: CombatSystem;
  private missionDirector!: MissionDirector;
  private missionTitle!: Phaser.GameObjects.Text;
  private uiBuilder!: UIBuilder;
  private objectiveContainer!: Phaser.GameObjects.Container;
  private maxHull!: number;
  private maxShield!: number;
  private enemies!: Phaser.Physics.Arcade.Group;
  private pickups!: Phaser.Physics.Arcade.Group;
  private projectileManager?: ProjectileManager;
  private saveService!: SaveService;
  private salvageText!: Phaser.GameObjects.Text;
  private timestepper!: FixedTimestepper;
  private spawnSystem!: SpawnSystem;
  private collisionSystem!: CollisionSystem;
  private waveScheduler?: WaveScheduler;

  constructor() {
    super("Gameplay");
  }

  create() {
    this.add.image(240, 135, "bg_stars").setScrollFactor(0).setDepth(-1);
    this.inputService = new InputService(this);
    const projectiles = new ProjectileManager(this);
    this.projectileManager = projectiles;
    this.combatSystem = new CombatSystem(this, projectiles);
    this.player = new PlayerShip(this, 240, 200, this.inputService, this.combatSystem);
    this.maxHull = this.player.hull;
    this.maxShield = this.player.shield;

    this.missionDirector = new MissionDirector(this);
    this.uiBuilder = new UIBuilder(this);
    const hudRefs = this.uiBuilder.buildHUD();
    this.missionTitle = hudRefs.missionTitle;
    this.salvageText = hudRefs.salvageText;
    this.objectiveContainer = hudRefs.objectiveContainer;

    this.missionDirector.on("missionstart", (mission: any) => {
      this.missionTitle.setText(mission.displayName);
      this.renderObjectives(this.missionDirector.getObjectives());
    });
    this.missionDirector.on("objectiveupdate", (objectives: ObjectiveStatus[]) => this.renderObjectives(objectives));
    this.missionDirector.on("objectivecomplete", (obj: any) => {
      this.add.text(12, 190, `Objective complete: ${obj.name}`, { color: "#4fe3d6" }).setScrollFactor(0).setDepth(80);
    });

    this.saveService = new SaveService();
    this.updateSalvageDisplay();

    this.missionDirector.loadMission("border_orbit");

    this.cameras.main.startFollow(this.player, true, 0.08, 0.08);
    this.cameras.main.setBounds(0, 0, 640, 360);

    this.input.keyboard?.once("keydown-ESC", () => {
      this.scene.launch("Pause");
      this.scene.pause();
    });

    this.enemies = this.physics.add.group({
      classType: EnemyShip,
      runChildUpdate: false,
    });
    this.pickups = this.physics.add.group({
      classType: Pickup,
    });

    this.spawnSystem = new SpawnSystem(this, this.enemies);
    this.collisionSystem = new CollisionSystem(this, {
      player: this.player,
      enemies: this.enemies,
      pickups: this.pickups,
      projectileManager: this.projectileManager!,
      missionDirector: this.missionDirector,
      saveService: this.saveService,
      onEnemyKilled: (x, y) => this.spawnPickup(x, y),
      onPickupCollected: () => {
        this.updateSalvageDisplay();
        this.emitPlayerStats();
      },
    });
    this.collisionSystem.register();

    this.timestepper = new FixedTimestepper(1000 / 60);

    const mission = this.missionDirector.getCurrentMission();
    if (mission && mission.waves.length > 0) {
      this.waveScheduler = new WaveScheduler(this, mission.waves, this.spawnSystem);
    } else {
      this.spawnSystem.spawnEnemy("needle_drone", 80, 40);
      this.spawnSystem.spawnEnemy("needle_drone", 360, 40);
      this.spawnSystem.spawnEnemy("needle_drone", 200, 20);
    }

    this.scene.launch("Hud");
    this.emitPlayerStats();
  }

  update(time: number, delta: number) {
    this.waveScheduler?.update(delta);
    this.timestepper = this.timestepper.step(delta, (fixedDelta, _tickCount) => {
      this.player.update(time, fixedDelta);

      this.enemies.getChildren().forEach((enemyObj) => {
        const enemy = enemyObj as EnemyShip;
        if (enemy.active && enemy.ai) {
          enemy.ai.update(fixedDelta, { x: this.player.x, y: this.player.y });
        }
      });
    });
  }

  private spawnPickup(x: number, y: number) {
    const pickup = this.pickups.get(x, y, "pickup_health") as Pickup;
    if (!pickup) {
      return;
    }
    pickup.setActive(true).setVisible(true);
    if (pickup.body) {
      pickup.body.enable = true;
    }
  }

  private renderObjectives(objectives: ObjectiveStatus[]) {
    this.uiBuilder.renderObjectives(this.objectiveContainer, objectives);
  }

  private updateSalvageDisplay() {
    const data = this.saveService.load();
    this.salvageText.setText(`Salvage: ${data.salvage}`);
  }

  private emitPlayerStats() {
    this.game.events.emit("player-stats-update", {
      hull: this.player.hull,
      shield: this.player.shield,
      maxHull: this.maxHull,
      maxShield: this.maxShield,
    });
  }
}
