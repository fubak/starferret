import Phaser from "phaser";
import shipsData from "../../data/ships.json";
import { MAX_CHARGE_MS } from "../config/constants";
import { Boss } from "../entities/enemies/Boss";
import { EnemyShip } from "../entities/enemies/EnemyShip";
import { Mine } from "../entities/enemies/Mine";
import { Pickup } from "../entities/pickups/Pickup";
import { PlayerShip } from "../entities/player/PlayerShip";
import { GridFormation } from "./GridFormation";
import { HudSnapshot } from "../ui/HudSceneGraph";
import { ShipDefinition } from "../utils/types";
import { BossCombatHandler, BossCombatMode, BossSpawnOptions } from "./BossCombatHandler";
import { CollisionSystem } from "./CollisionSystem";
import { CombatEventBinder, CombatEventHooks } from "./CombatEventBinder";
import { CombatSystem, projectileDefinitions } from "./CombatSystem";
import { FXSystem } from "./FXSystem";
import { InputService } from "./InputService";
import { PickupService } from "./PickupService";
import { ProjectileManager } from "./ProjectileManager";
import { SaveService } from "./SaveService";
import { SpawnSystem } from "./SpawnSystem";
import { SynthAudio } from "./SynthAudio";
import { UIBuilder } from "./UIBuilder";

const shipDefs: ShipDefinition[] = (shipsData as { ships: ShipDefinition[] }).ships;

export type PlayClampMode = "viewport" | "screen";

export interface PlaySessionConfig {
  scene: Phaser.Scene;
  missionId: string;
  clampMode: PlayClampMode;
  bossMode: BossCombatMode;
  playerSpawn?: { x: number; y: number };
}

export interface PlayHudContext {
  missionTitle: string;
  objectives: HudSnapshot["objectives"];
}

export interface PlaySessionUpdateOptions {
  skipPauseCheck?: boolean;
  skipCombatUpdate?: boolean;
  sweepProjectiles?: boolean;
  rawDelta?: number;
}

export class PlaySession {
  readonly saveService = new SaveService();
  readonly inputService: InputService;
  readonly projectileManager: ProjectileManager;
  readonly combatSystem: CombatSystem;
  readonly spawnSystem: SpawnSystem;
  readonly uiBuilder: UIBuilder;
  readonly fxSystem: FXSystem;
  readonly collisionSystem: CollisionSystem;
  readonly synthAudio: SynthAudio;

  readonly enemies: Phaser.Physics.Arcade.Group;
  readonly pickups: Phaser.Physics.Arcade.Group;

  player!: PlayerShip;
  activeGrid: GridFormation | null = null;
  activeMines: Mine[] = [];

  score = 0;
  comboKills = 0;

  private readonly scene: Phaser.Scene;
  private readonly clampMode: PlayClampMode;
  private readonly bossMode: BossCombatMode;

  private pickupService!: PickupService;
  private bossHandler!: BossCombatHandler;
  private eventBinder!: CombatEventBinder;

  private _dodgeFxFired = false;
  private _prevShieldFull = true;
  scoreMultFn: () => number = () => 1;

  constructor(config: PlaySessionConfig) {
    this.scene = config.scene;
    this.clampMode = config.clampMode;
    this.bossMode = config.bossMode;

    this.synthAudio = new SynthAudio(this.saveService);
    this.inputService = new InputService(this.scene);
    this.projectileManager = new ProjectileManager(this.scene, projectileDefinitions);
    this.combatSystem = new CombatSystem(this.scene, this.projectileManager);
    this.enemies = this.scene.physics.add.group({
      classType: EnemyShip,
      runChildUpdate: false,
      maxSize: 200,
    });
    this.spawnSystem = new SpawnSystem(this.scene, this.enemies, config.missionId);
    this.pickups = this.scene.physics.add.group({ classType: Pickup, runChildUpdate: false, maxSize: 100 });
    this.uiBuilder = new UIBuilder(this.scene);
    this.fxSystem = new FXSystem(this.scene);
    this.collisionSystem = new CollisionSystem(this.scene);

    const save = this.saveService.load();
    const selectedShipId = save.campaign.selectedShipId ?? "viper";
    const shipDef = shipDefs.find((s) => s.id === selectedShipId) ?? shipDefs[0];
    const spawn = config.playerSpawn ?? {
      x: this.scene.scale.width * 0.5,
      y: this.scene.scale.height * 0.85,
    };

    this.player = new PlayerShip(
      this.scene,
      spawn.x,
      spawn.y,
      shipDef,
      this.inputService,
      this.combatSystem,
      save,
    );
  }

  init() {
    this.synthAudio.init();
    this.uiBuilder.buildHUD();

    this.pickupService = new PickupService(
      this.scene,
      this.pickups,
      this.player,
      this.combatSystem,
      this.saveService,
      this.fxSystem,
      this.synthAudio,
      () => this.score,
      (s) => { this.score = s; },
      this.bossMode === "survival" ? () => this.scoreMultFn() : undefined,
    );

    this.bossHandler = new BossCombatHandler(
      this.scene,
      this.bossMode,
      this.player,
      this.enemies,
      this.combatSystem,
      this.projectileManager,
      this.spawnSystem,
      this.fxSystem,
      this.synthAudio,
      this.pickupService,
      () => this.score,
      (s) => { this.score = s; },
      this.bossMode === "survival" ? () => this.scoreMultFn() : undefined,
    );

    this.eventBinder = new CombatEventBinder(
      this.scene,
      this.combatSystem,
      this.projectileManager,
      this.enemies,
      this.pickups,
      this.player,
      this.fxSystem,
      this.synthAudio,
      this.pickupService,
      () => this.comboKills,
    );
  }

  wireEvents(hooks: CombatEventHooks) {
    this.eventBinder.wire({
      ...hooks,
      onScore: (stats) => {
        this.score = stats.score;
        this.comboKills = stats.comboKills;
        hooks.onScore?.(stats);
      },
    });
  }

  wireCollisions() {
    this.collisionSystem.wire({
      player: this.player,
      enemies: this.enemies,
      pickups: this.pickups,
      projectileManager: this.projectileManager,
      combat: this.combatSystem,
      fxSystem: this.fxSystem,
      onEnemyKilled: () => undefined,
      onPickup: (pickup) => this.pickupService.collectPickup(pickup),
      getBoss: () => this.bossHandler.boss,
    });
  }

  get boss(): Boss | null {
    return this.bossHandler.boss;
  }

  spawnBoss(bossId: string, x: number, y: number, options?: BossSpawnOptions) {
    this.bossHandler.spawnBoss(bossId, x, y, options);
  }

  spawnMine(x: number, y: number) {
    const mine = new Mine(this.scene, x, y);
    mine.arm(this.bossMode === "campaign" ? 2200 : 2000);
    this.activeMines.push(mine);
    if (this.bossMode === "survival") {
      mine.on("detonate", (pos: { x: number; y: number }) => {
        this.fxSystem.spawnExplosionForEnemy(pos.x, pos.y, "bomber");
        const shardCount = 6;
        for (let i = 0; i < shardCount; i++) {
          const angle = (i / shardCount) * Math.PI * 2;
          this.projectileManager.fire({
            id: "e_mine_shard",
            x: pos.x,
            y: pos.y,
            angle,
            source: "enemy",
          });
        }
      });
    }
  }

  bindEnemyFx(enemy: EnemyShip) {
    enemy.removeAllListeners("telegraph");
    enemy.on("telegraph", (info: { type: string; x: number; y: number; angle?: number }) => {
      if (info.type === "sniper") {
        const lineLen = this.clampMode === "viewport"
          ? this.scene.cameras.main.height
          : this.scene.scale.height;
        const dx = Math.cos(info.angle ?? Math.PI / 2) * lineLen;
        const dy = Math.sin(info.angle ?? Math.PI / 2) * lineLen;
        this.fxSystem.warnSniperLine(info.x, info.y, info.x + dx, info.y + dy, 480);
      } else if (info.type === "bomber") {
        this.fxSystem.warnLane(info.x, info.y + 100, 72, 220, 420, 0xff8844);
      } else if (info.type === "engineer") {
        this.fxSystem.warnRing(info.x, info.y, 110, 420, 0x66ff99);
      } else if (info.type === "ace") {
        this.fxSystem.warnReticle(this.player.x, this.player.y, 20, 380, 0xffaa55, "DIVE");
      } else {
        this.fxSystem.warnReticle(info.x, info.y, 18, 300, 0xffcc66);
      }
    });
  }

  applyEngineerBuff(x: number, y: number, radius: number) {
    if (this.bossMode === "campaign") {
      let buffed = 0;
      this.enemies.children.each((entry) => {
        const enemy = entry as EnemyShip;
        if (!enemy.active || buffed >= 4) return true;
        if (Phaser.Math.Distance.Between(x, y, enemy.x, enemy.y) <= radius) {
          buffed++;
          enemy.speedMultiplier = 1.2;
          enemy.fireRateMultiplier = 1.15;
          enemy.setTint(0x88ff88);
          this.scene.time.delayedCall(3000, () => {
            if (enemy.active) {
              enemy.speedMultiplier = 1;
              enemy.fireRateMultiplier = 1;
              enemy.setTint(0xffffff);
            }
          });
        }
        return true;
      });
      this.fxSystem.renderEngineerPulse(x, y, radius);
      return;
    }

    this.fxSystem.spawnEffect("emp", x, y);
    this.enemies.children.each((entry) => {
      const enemy = entry as EnemyShip;
      if (!enemy.active) return true;
      if (Phaser.Math.Distance.Between(x, y, enemy.x, enemy.y) <= radius) {
        enemy.speedMultiplier = 1.2;
        enemy.fireRateMultiplier = 0.85;
        this.scene.time.delayedCall(3000, () => {
          enemy.speedMultiplier = 1;
          enemy.fireRateMultiplier = 1;
        });
      }
      return true;
    });
  }

  updateFrame(time: number, delta: number, hud: PlayHudContext, options: PlaySessionUpdateOptions = {}) {
    if (!options.skipPauseCheck && this.inputService.pausePressed()) {
      this.scene.scene.launch("Pause");
      this.scene.scene.pause();
      return false;
    }

    this.player.update(time, delta);
    this.clampPlayer();

    this.updatePlayerFx();

    if (this.activeGrid && this.activeGrid.aliveCount > 0) {
      this.activeGrid.update(delta);
    } else {
      this.activeGrid = null;
    }

    this.enemies.children.each((entry) => {
      const enemy = entry as EnemyShip;
      if (!enemy.active) return true;
      enemy.updateAI(time, this.player, this.projectileManager);
      if (Math.random() < 0.3) {
        this.fxSystem.emitEnemyEngineTrail(enemy.x, enemy.y);
      }
      return true;
    });

    this.bossHandler.updateBoss(time, this.bossDefeatOptions);
    this.updateMines(time);
    this.pickupService.updatePickups(time);

    if (options.sweepProjectiles && options.rawDelta !== undefined) {
      this.sweepProjectileCollisions(options.rawDelta);
    }

    if (!options.skipCombatUpdate) {
      this.combatSystem.update(delta);
    }

    if (this.player.isDead()) {
      return true;
    }

    const snap = this.player.getSnapshot();
    const projPositions: { x: number; y: number; color?: number }[] = [];
    for (const proj of this.projectileManager.activeProjectiles) {
      if (proj.alive) {
        projPositions.push({
          x: proj.sprite.x,
          y: proj.sprite.y,
          color: proj.color ?? (proj.source === "player" ? 0x44aaff : 0xff4422),
        });
      }
    }
    this.fxSystem.updateParticles(delta, this.player.x, this.player.y, projPositions);

    if (snap.chargeMs > 0) {
      const chargeRatio = snap.chargeMs / MAX_CHARGE_MS;
      this.fxSystem.renderChargeAura(this.player.x, this.player.y, Math.min(1, chargeRatio));
    }
    this.fxSystem.renderSupportModeState(
      this.player.x,
      this.player.y,
      snap.supportMode,
      snap.supportCooldownRemainingMs <= 0,
    );
    this.fxSystem.renderCriticalDamageSmoke(this.player.x, this.player.y, this.player.hull <= this.player.maxHull * 0.25);
    this.fxSystem.renderShieldBubble(this.player.x, this.player.y, snap.shield, snap.maxShield);
    this.fxSystem.renderShieldRegenGlow(this.player.x, this.player.y, snap.isShieldRegenerating);

    if (this.player.consumeShieldBreak()) {
      this.fxSystem.spawnShieldBreak(this.player.x, this.player.y);
      this.synthAudio.play("shield_break");
    }
    if (!this._prevShieldFull && snap.shield >= snap.maxShield && snap.maxShield > 0) {
      this.fxSystem.spawnShieldFullFlash(this.player.x, this.player.y);
    }
    this._prevShieldFull = snap.shield >= snap.maxShield;
    this.fxSystem.lowHealthPulse(this.player.hull <= 25, time);

    const save = this.saveService.load();
    const ws = this.combatSystem.weaponSystem;
    this.uiBuilder.refreshHUD({
      ...snap,
      score: this.score,
      comboKills: this.comboKills,
      missionTitle: hud.missionTitle,
      objectives: hud.objectives,
      bossHpRatio: this.bossHandler.boss ? this.bossHandler.boss.hull / this.bossHandler.boss.maxHull : undefined,
      bossPhase: this.bossHandler.boss ? this.bossHandler.boss.phase : undefined,
      salvage: save.campaign.salvage,
      weaponName: ws.getDisplayName(),
      weaponLevel: ws.getLevel(),
    });

    return true;
  }

  private bossDefeatOptions: BossSpawnOptions = {};

  setBossDefeatCallback(onCampaignDefeated: () => void) {
    this.bossDefeatOptions = { onCampaignDefeated };
  }

  countAliveEnemies(): number {
    let count = 0;
    this.enemies.children.each((entry) => {
      if ((entry as EnemyShip).active) count += 1;
      return true;
    });
    return count;
  }

  private clampPlayer() {
    if (this.clampMode === "screen") {
      const marginX = 8;
      const marginTop = 8;
      const marginBottom = this.player.displayHeight * 0.5 + 8;
      this.player.x = Phaser.Math.Clamp(this.player.x, marginX, this.scene.scale.width - marginX);
      this.player.y = Phaser.Math.Clamp(this.player.y, marginTop, this.scene.scale.height - marginBottom);
      return;
    }

    const cam = this.scene.cameras.main;
    const viewLeft = cam.scrollX;
    const viewRight = cam.scrollX + cam.width;
    const viewTop = cam.scrollY;
    const viewBottom = cam.scrollY + cam.height;
    const marginX = 8;
    const marginTop = 8;
    const marginBottom = this.player.displayHeight * 0.5 + 8;
    this.player.x = Phaser.Math.Clamp(this.player.x, viewLeft + marginX, viewRight - marginX);
    this.player.y = Phaser.Math.Clamp(this.player.y, viewTop + marginTop, viewBottom - marginBottom);
  }

  private updatePlayerFx() {
    const snap = this.player.getSnapshot();
    if (snap.isBoosting) {
      this.fxSystem.emitBoostTrail(this.player.x, this.player.y + 14);
    } else {
      this.fxSystem.emitEngineTrail(this.player.x, this.player.y + 14, 0x4488ff, 1);
    }
    if (snap.isDodging && !this._dodgeFxFired) {
      this._dodgeFxFired = true;
      const body = this.player.body as Phaser.Physics.Arcade.Body;
      this.fxSystem.spawnDodgeFlash(this.player.x, this.player.y, body.velocity.x > 0 ? 1 : -1);
      this.synthAudio.play("dodge");
    } else if (!snap.isDodging) {
      this._dodgeFxFired = false;
    }
  }

  private updateMines(time: number) {
    for (let i = this.activeMines.length - 1; i >= 0; i--) {
      const mine = this.activeMines[i];
      if (!mine.active) {
        this.activeMines.splice(i, 1);
        continue;
      }
      if (this.bossMode === "campaign") {
        const detonated = mine.updateMine(time);
        if (detonated) {
          const shardCount = 6;
          for (let s = 0; s < shardCount; s++) {
            const angle = (Math.PI * 2 / shardCount) * s;
            this.projectileManager.fire({
              id: "e_mine_shard",
              x: mine.x,
              y: mine.y,
              angle,
              source: "enemy",
            });
          }
          this.fxSystem.spawnEffect("explosion", mine.x, mine.y);
          this.activeMines.splice(i, 1);
        }
      } else {
        mine.update(time);
      }
    }
  }

  sweepProjectileCollisions(deltaMs: number) {
    const dt = deltaMs / 1000;
    const hitRadius = 40;

    for (const proj of this.projectileManager.activeProjectiles) {
      if (!proj.alive) continue;

      const body = proj.sprite.body as Phaser.Physics.Arcade.Body;
      const cx = proj.sprite.x;
      const cy = proj.sprite.y;
      const px = cx - body.velocity.x * dt;
      const py = cy - body.velocity.y * dt;

      if (proj.source === "player") {
        this.enemies.children.each((entry) => {
          const enemy = entry as EnemyShip;
          if (!enemy.active || !proj.alive) return true;
          if (this.lineCircleIntersect(px, py, cx, cy, enemy.x, enemy.y, hitRadius)) {
            this.fxSystem.spawnHitSpark(enemy.x, enemy.y);
            this.fxSystem.spawnDamageNumber(enemy.x, enemy.y, proj.damage, proj.damage >= 20);
            const dead = this.combatSystem.damageActor(enemy, "player", proj.damage);
            proj.pierce -= 1;
            if (proj.pierce < 0) {
              this.projectileManager.recycle(proj);
            }
            if (dead) {
              this.pickupService.spawnPickup(enemy.x, enemy.y);
              this.fxSystem.spawnExplosionForEnemy(enemy.x, enemy.y, enemy.definition?.ai ?? "needle");
            }
          }
          return true;
        });
      } else {
        if (this.lineCircleIntersect(px, py, cx, cy, this.player.x, this.player.y, hitRadius * 0.6)) {
          const hadShieldBefore = this.player.shield > 0;
          this.combatSystem.damagePlayer(this.player, proj.damage);
          if (hadShieldBefore && this.player.hadShieldAbsorb()) {
            this.fxSystem.spawnShieldHitFlash(this.player.x, this.player.y);
            this.synthAudio.play("shield_hit");
          } else {
            this.fxSystem.spawnHitSpark(this.player.x, this.player.y);
            this.fxSystem.spawnArmorScrape(this.player.x, this.player.y);
          }
          this.fxSystem.playerDamageFlash(this.player);
          this.fxSystem.spawnDamageNumber(this.player.x, this.player.y, proj.damage);
          this.projectileManager.recycle(proj);
        }
      }
    }
  }

  private lineCircleIntersect(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    cx: number,
    cy: number,
    r: number,
  ): boolean {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const fx = x1 - cx;
    const fy = y1 - cy;
    const a = dx * dx + dy * dy;
    const b = 2 * (fx * dx + fy * dy);
    const c = fx * fx + fy * fy - r * r;
    let discriminant = b * b - 4 * a * c;
    if (discriminant < 0) return false;
    discriminant = Math.sqrt(discriminant);
    const t1 = (-b - discriminant) / (2 * a);
    const t2 = (-b + discriminant) / (2 * a);
    return (t1 >= 0 && t1 <= 1) || (t2 >= 0 && t2 <= 1) || (t1 < 0 && t2 > 1);
  }
}
