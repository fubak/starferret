import Phaser from "phaser";
import { InputService } from "../systems/InputService";
import { PlayerShip } from "../entities/player/PlayerShip";
import { ProjectileManager } from "../systems/ProjectileManager";
import { CombatSystem } from "../systems/CombatSystem";
import { MissionDirector, ObjectiveStatus } from "../systems/MissionDirector";
import { EnemyShip } from "../entities/enemies/EnemyShip";
import { Pickup } from "../entities/pickups/Pickup";
import { SaveService } from "../systems/SaveService";
import { CollisionSystem } from "../systems/CollisionSystem";
import { SpawnSystem } from "../systems/SpawnSystem";
import { GameSession } from "../systems/GameSession";
import { FXSystem } from "../systems/FXSystem";
import { Starfield } from "../systems/Starfield";
import { GAME_WIDTH, GAME_HEIGHT } from "../config/constants";
import { DEPTH } from "../config/layers";

export class GameplayScene extends Phaser.Scene {
  private player!: PlayerShip;
  private inputService!: InputService;
  private combatSystem!: CombatSystem;
  private missionDirector!: MissionDirector;
  private collisionSystem!: CollisionSystem;
  private spawnSystem!: SpawnSystem;
  private saveService!: SaveService;
  private session!: GameSession;
  private fx!: FXSystem;
  private starfield!: Starfield;

  private missionTitle!: Phaser.GameObjects.Text;
  private objectiveTexts: Phaser.GameObjects.Text[] = [];
  private salvageText!: Phaser.GameObjects.Text;

  constructor() {
    super("Gameplay");
  }

  create(data?: { missionId?: string }) {
    const missionId = data?.missionId ?? "border_orbit";
    this.session = GameSession.get();
    this.session.startMission(missionId);

    // Visual systems
    this.starfield = new Starfield(this);
    this.fx = new FXSystem(this);

    // Core systems
    this.inputService = new InputService(this);
    const projectiles = new ProjectileManager(this);
    this.combatSystem = new CombatSystem(this, projectiles);
    this.saveService = new SaveService();

    // Player
    this.player = new PlayerShip(
      this, GAME_WIDTH / 2, GAME_HEIGHT * 0.75,
      this.inputService, this.combatSystem,
    );

    // Entity groups
    const enemies = this.physics.add.group({
      classType: EnemyShip,
      runChildUpdate: false,
    });
    const pickups = this.physics.add.group({
      classType: Pickup,
    });

    // Spawn system
    this.spawnSystem = new SpawnSystem(this, enemies, pickups);

    // Collision system (with FX)
    this.collisionSystem = new CollisionSystem(
      this, this.player, enemies, pickups, this.combatSystem, this.fx, {
        onEnemyKilled: (enemy) => {
          this.session.addScore(enemy.score);
          this.session.recordKill();
          this.missionDirector.incrementObjective("destroy_fighters", 1);
          this.spawnSystem.spawnPickup(enemy.x, enemy.y);
        },
        onPickupCollected: () => {
          this.player.healHull(10);
          this.player.boostShield(6);
          this.saveService.addSalvage(12);
          this.updateSalvageDisplay();
        },
      },
    );

    // Muzzle flash on player fire
    this.combatSystem.on("fire", () => {
      this.session.recordShot();
      this.fx.flash(this.player.x, this.player.y - 8, 0.6);
    });

    // Mission director
    this.missionDirector = new MissionDirector(this);
    this.missionTitle = this.add
      .text(12, 12, "", { fontSize: "18px", color: "#f3c969" })
      .setScrollFactor(0)
      .setDepth(DEPTH.HUD);
    this.missionDirector.on("missionstart", (mission: { displayName: string }) => {
      this.missionTitle.setText(mission.displayName);
      this.renderObjectives(this.missionDirector.getObjectives());
    });
    this.missionDirector.on("objectiveupdate", (objectives: ObjectiveStatus[]) =>
      this.renderObjectives(objectives),
    );
    this.missionDirector.on("objectivecomplete", (obj: ObjectiveStatus) => {
      this.add
        .text(12, 190, `Objective complete: ${obj.name}`, { color: "#4fe3d6" })
        .setScrollFactor(0)
        .setDepth(DEPTH.HUD);
    });

    // HUD
    this.salvageText = this.add
      .text(360, 12, "", { fontSize: "14px", color: "#f3c969" })
      .setScrollFactor(0)
      .setDepth(DEPTH.HUD);
    this.updateSalvageDisplay();

    // Camera
    this.cameras.main.startFollow(this.player, true, 0.08, 0.08);
    this.cameras.main.setBounds(0, 0, GAME_WIDTH, GAME_HEIGHT);

    // Input: ESC to pause (repeatable)
    this.input.keyboard!.on("keydown-ESC", () => {
      this.scene.launch("Pause");
      this.scene.pause();
    });

    // Start mission
    this.missionDirector.loadMission(missionId);
    this.spawnSystem.startWaveLoop();
  }

  update(time: number, delta: number) {
    this.player.update(time, delta);
    this.starfield.update(time, delta);
  }

  shutdown() {
    this.combatSystem.destroy();
    this.missionDirector.destroy();
    this.spawnSystem.destroy();
    this.collisionSystem.destroy();
    this.starfield.destroy();
    this.fx.destroy();
  }

  private renderObjectives(objectives: ObjectiveStatus[]) {
    this.objectiveTexts.forEach((text) => text.destroy());
    this.objectiveTexts = objectives.map((objective, index) => {
      const line = `${objective.completed ? "[x]" : "[ ]"} ${objective.name}${
        objective.target ? ` (${objective.progress}/${objective.target})` : ""
      }`;
      return this.add
        .text(12, 40 + index * 16, line, { fontSize: "14px", color: "#ffffff" })
        .setScrollFactor(0)
        .setDepth(DEPTH.HUD);
    });
  }

  private updateSalvageDisplay() {
    const data = this.saveService.load();
    this.salvageText.setText(`Salvage: ${data.salvage}`);
  }
}
