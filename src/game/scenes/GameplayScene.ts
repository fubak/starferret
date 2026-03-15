import Phaser from "phaser";
import bossesData from "../../data/bosses.json";
import pickupsData from "../../data/pickups.json";
import { placeholderMaps } from "../../data/maps/placeholderMaps";
import { AUTO_SCROLL_SPEED, CORRIDOR_HEIGHT, DEPTH, MAX_CHARGE_MS, RANK_BONUS_SALVAGE, SPEED_REF_WIDTH, SPRITE_REF_WIDTH } from "../config/constants";
import { Boss } from "../entities/enemies/Boss";
import { EnemyShip } from "../entities/enemies/EnemyShip";
import { Mine } from "../entities/enemies/Mine";
import { Pickup, PickupSpec } from "../entities/pickups/Pickup";
import { PlayerShip } from "../entities/player/PlayerShip";
import { CollisionSystem } from "../systems/CollisionSystem";
import { CombatSystem, projectileDefinitions } from "../systems/CombatSystem";
import { EnvironmentRenderer } from "../systems/EnvironmentRenderer";
import { FXSystem } from "../systems/FXSystem";
import { GameSession } from "../systems/GameSession";
import { InputService } from "../systems/InputService";
import { MissionDirector } from "../systems/MissionDirector";
import { ProjectileManager } from "../systems/ProjectileManager";
import { SaveService } from "../systems/SaveService";
import { SpawnSystem } from "../systems/SpawnSystem";
import { SynthAudio } from "../systems/SynthAudio";
import { UIBuilder } from "../systems/UIBuilder";
import { DialoguePanel } from "../ui/DialoguePanel";
import { MissionBanner } from "../ui/MissionBanner";
import { BossDefinition, MissionResult } from "../utils/types";

/** Spawn-point X values in map data use a 480px reference width; scale to actual screen. */
const MAP_REF_WIDTH = 480;

const bossDefs = Object.fromEntries((bossesData as { bosses: BossDefinition[] }).bosses.map((boss) => [boss.id, boss])) as Record<string, BossDefinition>;
const pickupDefs = (pickupsData as { pickups: PickupSpec[] }).pickups;

interface AmbientNebula {
  x: number;
  y: number;
  radiusX: number;
  radiusY: number;
  color: number;
  alpha: number;
  speed: number;
  drift: number;
  seed: number;
}

interface AmbientCelestial {
  x: number;
  y: number;
  radius: number;
  color: number;
  glowColor: number;
  alpha: number;
  speed: number;
  drift: number;
  ring: boolean;
  crescent: boolean;
  seed: number;
}

interface AmbientAsteroid {
  x: number;
  y: number;
  size: number;
  alpha: number;
  speed: number;
  drift: number;
  rotation: number;
  spin: number;
  color: number;
}

interface AmbientComet {
  x: number;
  y: number;
  length: number;
  speed: number;
  angle: number;
  alpha: number;
  color: number;
  glowColor: number;
}

interface AmbientRay {
  x: number;
  y: number;
  width: number;
  height: number;
  angle: number;
  alpha: number;
  color: number;
  drift: number;
  speed: number;
  seed: number;
}

interface AmbientGlowBand {
  y: number;
  height: number;
  alpha: number;
  color: number;
  speed: number;
  wobble: number;
  seed: number;
}

interface BackdropLayer {
  image: Phaser.GameObjects.Image;
  baseScaleX: number;
  baseScaleY: number;
  driftX: number;
  driftY: number;
  pulse: number;
  baseX: number;
  baseY: number;
  alpha: number;
}

interface WorldLandmark {
  type: string;
  worldY: number;
  x: number;
  width: number;
  height: number;
  parallax: number;
  alpha: number;
  rotation: number;
  tint: number;
  glow: number;
  drift: number;
  seed: number;
  side?: -1 | 1;
}

interface WorldParticle {
  type: string;
  worldY: number;
  x: number;
  size: number;
  parallax: number;
  alpha: number;
  tint: number;
  drift: number;
  speed: number;
  seed: number;
}

interface BackdropState {
  openness: number;
  haze: number;
  energy: number;
  density: number;
  landmarkAlpha: number;
  threat: number;
}

export class GameplayScene extends Phaser.Scene {
  private missionId = GameSession.selectedMissionId;

  private player!: PlayerShip;
  private inputService!: InputService;
  private combatSystem!: CombatSystem;
  private missionDirector!: MissionDirector;
  private projectileManager!: ProjectileManager;
  private spawnSystem!: SpawnSystem;
  private saveService!: SaveService;
  private synthAudio!: SynthAudio;

  private uiBuilder!: UIBuilder;
  private fxSystem!: FXSystem;
  private collisionSystem!: CollisionSystem;
  private missionBanner!: MissionBanner;
  private dialoguePanel!: DialoguePanel;

  private scrollSpeed = 0;
  private parallaxLayers: BackdropLayer[] = [];
  private starLayers: { graphics: Phaser.GameObjects.Graphics; stars: { x: number; y: number; size: number; brightness: number }[]; speed: number; tintR?: number; tintG?: number; tintB?: number }[] = [];
  private colorGradeLayer: Phaser.GameObjects.Graphics | null = null;
  private nebulaLayer: Phaser.GameObjects.Graphics | null = null;
  private rayLayer: Phaser.GameObjects.Graphics | null = null;
  private celestialLayer: Phaser.GameObjects.Graphics | null = null;
  private asteroidBackdropLayer: Phaser.GameObjects.Graphics | null = null;
  private cometLayer: Phaser.GameObjects.Graphics | null = null;
  private atmosphereLayer: Phaser.GameObjects.Graphics | null = null;
  private landmarkLayer: Phaser.GameObjects.Graphics | null = null;
  private detailLayer: Phaser.GameObjects.Graphics | null = null;
  private worldOverlayLayer: Phaser.GameObjects.Graphics | null = null;
  private worldSweepLayer: Phaser.GameObjects.Graphics | null = null;
  private ambientNebulas: AmbientNebula[] = [];
  private ambientCelestials: AmbientCelestial[] = [];
  private ambientAsteroids: AmbientAsteroid[] = [];
  private ambientComets: AmbientComet[] = [];
  private ambientRays: AmbientRay[] = [];
  private ambientGlowBands: AmbientGlowBand[] = [];
  private worldLandmarks: WorldLandmark[] = [];
  private worldParticles: WorldParticle[] = [];
  private envRenderer!: EnvironmentRenderer;
  private initialCameraScrollY = 1;

  private enemies!: Phaser.Physics.Arcade.Group;
  private pickups!: Phaser.Physics.Arcade.Group;
  private boss: Boss | null = null;
  private droneTurret: Phaser.GameObjects.Image | null = null;
  private droneFireAt = 0;
  private activeMines: Mine[] = [];

  private score = 0;
  private comboKills = 0;
  private missionTitle = "";
  private _dodgeFxFired = false;
  private _prevShieldFull = true;

  constructor() {
    super("Gameplay");
  }

  init(data: { missionId?: string }) {
    this.missionId = data?.missionId ?? GameSession.selectedMissionId;
  }

  create() {
    this.cameras.main.fadeIn(500, 0, 0, 0);
    this.saveService = new SaveService();
    this.synthAudio = new SynthAudio(this.saveService);
    this.synthAudio.init();
    this.inputService = new InputService(this);
    this.projectileManager = new ProjectileManager(this, projectileDefinitions);
    this.combatSystem = new CombatSystem(this, this.projectileManager);
    this.missionDirector = new MissionDirector(this);

    this.enemies = this.physics.add.group({ classType: EnemyShip, runChildUpdate: false, maxSize: 120 });
    this.pickups = this.physics.add.group({ classType: Pickup, runChildUpdate: false, maxSize: 60 });

    this.spawnSystem = new SpawnSystem(this, this.enemies, this.missionId);
    this.player = new PlayerShip(this, this.scale.width * 0.5, this.scale.height * 0.85, this.inputService, this.combatSystem);
    this.uiBuilder = new UIBuilder(this);
    this.uiBuilder.buildHUD();
    this.fxSystem = new FXSystem(this);
    this.collisionSystem = new CollisionSystem(this);
    this.missionBanner = new MissionBanner(this);
    this.dialoguePanel = new DialoguePanel(this);

    const speedScale = Math.max(1, this.scale.width / SPEED_REF_WIDTH);
    this.scrollSpeed = AUTO_SCROLL_SPEED * speedScale;

    this.createMissionVisuals();

    this.combatSystem.on("score", (stats) => {
      this.score = stats.score;
      this.comboKills = stats.comboKills;
    });

    this.combatSystem.on("kill", (enemy: EnemyShip) => {
      this.spawnPickup(enemy.x, enemy.y);
      if (enemy.definition?.type !== "boss") {
        const enemyId = enemy.definition?.id;
        const destroyObjective = this.missionDirector
          .getObjectives()
          .find((obj) => obj.type === "kill_group" && !obj.completed && obj.raw.target === enemyId);
        if (destroyObjective) {
          this.missionDirector.incrementObjective(destroyObjective.id, 1);
        }
      }
      this.fxSystem.spawnExplosionForEnemy(enemy.x, enemy.y, enemy.definition?.ai ?? "needle");
      if (enemy.definition?.ai === "sniper") {
        this.fxSystem.spawnArmorScrape(enemy.x, enemy.y);
      }

      // Hit stop for elite kills (ace/engineer)
      const aiType = enemy.definition?.ai;
      if (aiType === "ace" || aiType === "engineer") {
        this.fxSystem.hitStop(40, 0.1);
      }
      this.synthAudio.play(aiType === "ace" || aiType === "engineer" ? "explosion_large" : "explosion_small");

      // Combo celebration at thresholds
      const stats = this.combatSystem.getStats();
      const comboTier = stats.comboKills >= 20 ? 4 : stats.comboKills >= 12 ? 3 : stats.comboKills >= 5 ? 2 : 0;
      if (comboTier >= 2) {
        this.fxSystem.spawnComboCelebration(enemy.x, enemy.y, stats.comboKills, comboTier);
        this.synthAudio.play("combo");
      }
    });

    this.combatSystem.on("fire", () => {
      this.fxSystem.spawnMuzzleFlash(this.player.x, this.player.y - 16);
      this.synthAudio.play("laser_fire");
    });

    this.combatSystem.on("emp", (emp: { x: number; y: number; radius: number; stunMs: number }) => {
      this.projectileManager.clearEnemyProjectiles();
      this.enemies.children.each((entry) => {
        const enemy = entry as EnemyShip;
        if (!enemy.active) {
          return;
        }
        if (Phaser.Math.Distance.Between(emp.x, emp.y, enemy.x, enemy.y) <= emp.radius) {
          enemy.stun(emp.stunMs);
        }
      });
      this.fxSystem.spawnEffect("emp", emp.x, emp.y);
      this.synthAudio.play("emp");
    });

    this.combatSystem.on("playerdamaged", (info: { amount: number; dead: boolean }) => {
      if (info.dead) {
        this.synthAudio.play("player_death");
        this.fxSystem.playPlayerDeath(this.player.x, this.player.y, () => {
          this.synthAudio.stopMusic();
          this.scene.start("MainMenu");
        });
      } else {
        this.synthAudio.play("hit_player");
      }
    });

    this.combatSystem.on("emergencydrop", (pos: { x: number; y: number }) => {
      const pool = this.pickups.get(pos.x, pos.y, "pickup_salvage") as Pickup;
      if (pool) {
        const hullSpec = pickupDefs.find((p) => p.id === "health_small");
        if (hullSpec) {
          pool.initialize(hullSpec);
          this.fxSystem.spawnPickupText(pos.x, pos.y, "EMERGENCY!", "#ff4444");
        }
      }
    });

    this.combatSystem.on("drone", (pos: { x: number; y: number }) => {
      if (this.droneTurret) {
        this.droneTurret.destroy();
      }
      this.droneTurret = this.add.image(pos.x, pos.y, "support_drone_sprite").setScale(0.8).setDepth(DEPTH.ENEMY);
      this.droneFireAt = this.time.now + 180;
      this.time.delayedCall(8000, () => {
        this.droneTurret?.destroy();
        this.droneTurret = null;
      });
    });

    this.missionDirector.on("missionstart", (mission) => {
      this.missionTitle = mission.displayName;
      this.missionBanner.show(mission.displayName);
    });

    this.missionDirector.on("dialogue", (line: { speakerId: string; text: string }) => {
      this.dialoguePanel.show([line]);
      // Auto-advance after 4 seconds
      this.time.delayedCall(4000, () => this.dialoguePanel.hide());
    });

    // Wire click-to-advance for dialogue
    this.input.on("pointerdown", () => {
      this.dialoguePanel.next();
    });

    this.missionDirector.on("wavespawn", (waveId: string) => {
      const mission = this.missionDirector.getCurrentMission();
      if (!mission) {
        return;
      }
      const spawned = this.spawnSystem.spawnWaveFromMission(mission, waveId);
      // Assign formation indices and wire mine-drop events
      spawned.forEach((enemy, index) => {
        enemy.setFormationIndex(index);
        this.bindEnemyFx(enemy);
        if (enemy.definition?.ai === "bomber") {
          enemy.on("dropmine", (pos: { x: number; y: number }) => {
            this.spawnMine(pos.x, pos.y);
          });
        }
        if (enemy.definition?.ai === "engineer") {
          enemy.on("supportpulse", (pulse: { x: number; y: number; radius: number }) => {
            this.applyEngineerBuff(pulse.x, pulse.y, pulse.radius);
          });
        }
      });
    });

    this.missionDirector.on("bossspawn", (bossId: string) => {
      this.synthAudio.play("boss_warning");
      this.fxSystem.playBossWarning(() => {
        // Compute position at spawn time (after warning), not when event fired
        const cam = this.cameras.main;
        const bx = cam.scrollX + cam.width * 0.5;
        const by = cam.scrollY + cam.height * 0.18;
        this.spawnBoss(bossId, bx, by);
      });
    });

    this.missionDirector.on("missioncomplete", () => this.finishMission());

    this.collisionSystem.wire({
      player: this.player,
      enemies: this.enemies,
      pickups: this.pickups,
      projectileManager: this.projectileManager,
      combat: this.combatSystem,
      fxSystem: this.fxSystem,
      onEnemyKilled: () => undefined,
      onPickup: (pickup) => this.collectPickup(pickup),
      getBoss: () => this.boss,
    });

    const map = placeholderMaps[this.missionId];
    const spawn = map.spawnPoints[map.id === "border_orbit" ? "spawn_start" : "spawn_entry"] ?? map.spawnPoints.spawn_start;
    const xScale = this.scale.width / MAP_REF_WIDTH;
    this.player.setPosition(spawn.x * xScale, spawn.y);

    // Start camera at the bottom of the corridor (player start area)
    const cam = this.cameras.main;
    cam.scrollX = 0;
    cam.scrollY = spawn.y - cam.height * 0.8;
    this.initialCameraScrollY = Math.max(1, cam.scrollY);

    this.missionDirector.loadMission(this.missionId);
    this.synthAudio.startMusic(this.missionId);
  }

  update(time: number, rawDelta: number) {
    // Clamp delta to prevent tunneling when tab is in background (browser throttles to ~2 FPS)
    const delta = Math.min(rawDelta, 33); // Cap at ~30 FPS step

    if (this.inputService.pausePressed()) {
      this.scene.launch("Pause");
      this.scene.pause();
      return;
    }

    // --- Auto-scroll camera upward (pause during boss fight) ---
    const cam = this.cameras.main;
    cam.scrollX = 0;
    if (!this.boss) {
      cam.scrollY -= this.scrollSpeed * (delta / 1000);
      if (cam.scrollY < 0) {
        cam.scrollY = 0;
      }
    }

    // --- Update procedural starfield ---
    const viewW = cam.width;
    const viewH = cam.height;
    const scrollDelta = this.scrollSpeed * (delta / 1000);
    const missionProgress = this.getMissionProgress();
    const backdropState = this.getBackdropState(missionProgress);
    for (const layer of this.starLayers) {
      const gfx = layer.graphics;
      gfx.clear();
      for (const star of layer.stars) {
        star.y += layer.speed * scrollDelta * 0.5;
        if (star.y > viewH + 4) { star.y = -4; star.x = Math.random() * viewW; }
        const twinkle = 0.7 + 0.3 * Math.sin(cam.scrollY * 0.01 + star.x * 0.5);
        const alpha = star.brightness * twinkle * (0.4 + backdropState.openness * 0.85);
        const b = star.brightness;
        const r = Math.min(255, Math.floor(120 + b * (layer.tintR ?? 180) * 0.5));
        const g = Math.min(255, Math.floor(120 + b * (layer.tintG ?? 180) * 0.5));
        const bl = Math.min(255, Math.floor(120 + b * (layer.tintB ?? 220) * 0.5));
        gfx.fillStyle(Phaser.Display.Color.GetColor(r, g, bl), alpha);
        gfx.fillCircle(star.x, star.y, star.size);
      }
    }

    this.renderAmbientBackdrop(scrollDelta, time, backdropState);
    this.renderWorldSetDressing(time, backdropState);

    // --- Update parallax background layers ---
    for (let i = 0; i < this.parallaxLayers.length; i++) {
      const layer = this.parallaxLayers[i];
      const driftX = Math.sin(time * 0.00008 * layer.driftX + i * 0.9) * (18 + i * 10) * (0.65 + backdropState.energy * 0.8);
      const driftY = Math.cos(time * 0.00006 * layer.driftY + i * 0.7) * (14 + i * 8) * (0.75 + backdropState.haze * 0.5);
      const pulse = 1 + Math.sin(time * 0.00005 * layer.pulse + i) * (0.01 + backdropState.energy * 0.012);
      layer.image.setPosition(layer.baseX + driftX, layer.baseY + driftY);
      layer.image.setScale(layer.baseScaleX * pulse, layer.baseScaleY * pulse);
      layer.image.setAlpha(layer.alpha * (0.72 + backdropState.density * 0.4 + 0.08 * Math.sin(time * 0.0001 + i * 0.5)));
    }

    // --- Update mission environment terrain ---
    this.envRenderer.update(time);

    this.player.update(time, delta);

    // --- Clamp player position to camera viewport bounds ---
    const viewLeft = cam.scrollX;
    const viewRight = cam.scrollX + cam.width;
    const viewTop = cam.scrollY;
    const viewBottom = cam.scrollY + cam.height;
    const marginX = 8;
    const marginTop = 8;
    const marginBottom = this.player.displayHeight * 0.5 + 8;
    this.player.x = Phaser.Math.Clamp(this.player.x, viewLeft + marginX, viewRight - marginX);
    this.player.y = Phaser.Math.Clamp(this.player.y, viewTop + marginTop, viewBottom - marginBottom);

    // --- Player engine trail (enhanced during boost) ---
    const snap = this.player.getSnapshot();
    if (snap.isBoosting) {
      this.fxSystem.emitBoostTrail(this.player.x, this.player.y + 14);
    } else {
      this.fxSystem.emitEngineTrail(this.player.x, this.player.y + 14, 0x4488ff, 1);
    }
    // Dodge activation flash (fires once at start of dodge)
    if (snap.isDodging && !this._dodgeFxFired) {
      this._dodgeFxFired = true;
      const body = this.player.body as Phaser.Physics.Arcade.Body;
      this.fxSystem.spawnDodgeFlash(this.player.x, this.player.y, body.velocity.x > 0 ? 1 : -1);
      this.synthAudio.play("dodge");
    } else if (!snap.isDodging) {
      this._dodgeFxFired = false;
    }

    this.enemies.children.each((entry) => {
      const enemy = entry as EnemyShip;
      if (!enemy.active) {
        return;
      }
      enemy.updateAI(time, this.player, this.projectileManager);
      // Enemy engine trails (less frequent)
      if (Math.random() < 0.3) {
        this.fxSystem.emitEnemyEngineTrail(enemy.x, enemy.y);
      }
    });

    this.updateBoss(time);
    this.updateDroneTurret(time);
    this.updateMines(time);
    this.updatePickups(time);
    this.sweepProjectileCollisions(rawDelta); // Use raw delta for accurate sweep

    this.combatSystem.update(delta);
    this.missionDirector.update(time);
    this.detectZoneObjectives();

    if (this.player.isDead()) {
      return; // Death handled by playerdamaged event
    }

    // --- Update FX particle systems ---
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

    // --- Ambient environment lighting ---
    this.renderAmbientLighting(time);

    // --- Charge aura visual ---
    if (snap.chargeMs > 0) {
      const chargeRatio = snap.chargeMs / MAX_CHARGE_MS;
      this.fxSystem.renderChargeAura(this.player.x, this.player.y, Math.min(1, chargeRatio));
    }

    this.fxSystem.renderSupportModeState(this.player.x, this.player.y, snap.supportMode, snap.supportCooldownRemainingMs <= 0);
    this.fxSystem.renderCriticalDamageSmoke(this.player.x, this.player.y, this.player.hull <= this.player.maxHull * 0.25);

    // --- Shield regen glow ---
    this.fxSystem.renderShieldRegenGlow(this.player.x, this.player.y, snap.isShieldRegenerating);

    // --- Shield break / shield full flash ---
    if (this.player.consumeShieldBreak()) {
      this.fxSystem.spawnShieldBreak(this.player.x, this.player.y);
      this.synthAudio.play("shield_break");
    }
    if (!this._prevShieldFull && snap.shield >= snap.maxShield && snap.maxShield > 0) {
      this.fxSystem.spawnShieldFullFlash(this.player.x, this.player.y);
    }
    this._prevShieldFull = snap.shield >= snap.maxShield;

    const save = this.saveService.load();
    this.uiBuilder.refreshHUD({
      ...snap,
      score: this.score,
      comboKills: this.comboKills,
      missionTitle: this.missionTitle,
      objectives: this.missionDirector.getObjectives(),
      bossHpRatio: this.boss ? this.boss.hull / this.boss.maxHull : undefined,
      bossPhase: this.boss ? this.boss.phase : undefined,
      salvage: save.campaign.salvage,
    });

    this.fxSystem.lowHealthPulse(this.player.hull <= 25, time);
  }

  private updatePickups(now: number) {
    this.pickups.children.each((entry) => {
      const pickup = entry as Pickup;
      if (pickup.active) {
        pickup.update(now);
        // Render glow halo around each active pickup
        this.fxSystem.renderPickupGlow(pickup.x, pickup.y, pickup.spec?.kind ?? "salvage", now);
      }
    });
  }

  private renderAmbientLighting(time: number) {
    const cam = this.cameras.main;
    const lights: { x: number; y: number; radius: number; color: number; alpha: number }[] = [];

    // Player engine light
    lights.push({
      x: this.player.x,
      y: this.player.y + 16,
      radius: 40,
      color: 0x4488ff,
      alpha: 0.06 + 0.02 * Math.sin(time * 0.008),
    });

    // Boss presence glow
    if (this.boss && this.boss.active) {
      const bossPhaseColor = this.boss.phase === 3 ? 0xff4444 : this.boss.phase === 2 ? 0xffaa44 : 0xff6644;
      lights.push({
        x: this.boss.x,
        y: this.boss.y,
        radius: 80 + this.boss.displayWidth * 0.3,
        color: bossPhaseColor,
        alpha: 0.05 + 0.02 * Math.sin(time * 0.003),
      });
    }

    // Ambient scene-edge rim lights (subtle colored wash from edges)
    const viewCx = cam.scrollX + cam.width * 0.5;
    const viewCy = cam.scrollY + cam.height * 0.5;
    const rimPulse = 0.5 + 0.5 * Math.sin(time * 0.001);
    lights.push(
      { x: cam.scrollX - 20, y: viewCy, radius: 120, color: 0x223366, alpha: 0.03 * rimPulse },
      { x: cam.scrollX + cam.width + 20, y: viewCy, radius: 120, color: 0x223366, alpha: 0.03 * rimPulse },
    );

    this.fxSystem.renderAmbientLights(lights);
  }

  private bindEnemyFx(enemy: EnemyShip) {
    enemy.removeAllListeners("telegraph");
    enemy.on("telegraph", (info: { type: string; x: number; y: number; angle?: number }) => {
      if (info.type === "sniper") {
        const cam = this.cameras.main;
        const dx = Math.cos(info.angle ?? Math.PI / 2) * cam.height;
        const dy = Math.sin(info.angle ?? Math.PI / 2) * cam.height;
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

  private bindBossFx(boss: Boss) {
    boss.removeAllListeners("telegraph");
    boss.on("telegraph", (info: { type: string; x: number; y: number; angle?: number; radius?: number }) => {
      if (info.type === "lance") {
        const length = this.cameras.main.height * 0.9;
        this.fxSystem.warnSniperLine(info.x, info.y, info.x + Math.cos(info.angle ?? Math.PI / 2) * length, info.y + Math.sin(info.angle ?? Math.PI / 2) * length, 620);
      } else if (info.type === "burst") {
        this.fxSystem.warnRing(info.x, info.y, info.radius ?? 80, 520, 0xff7744);
      } else if (info.type === "swarm") {
        this.fxSystem.warnReticle(info.x, info.y, 34, 620, 0xffcc66, "LOCK");
      } else {
        this.fxSystem.warnReticle(info.x, info.y, info.radius ?? 24, 480, 0xff6666);
      }
    });
  }

  private createMissionVisuals() {
    const w = this.scale.width;
    const h = CORRIDOR_HEIGHT;
    this.physics.world.setBounds(0, 0, w, h);

    // Initialize environment renderer for mission-specific terrain
    this.envRenderer = new EnvironmentRenderer(this, this.missionId);
    this.envRenderer.create();
    this.cameras.main.setBackgroundColor(this.envRenderer.bgColor);
    const starTint = this.envRenderer.starTint;

    const cam = this.cameras.main;
    const viewW = cam.width;
    const viewH = cam.height;

    this.colorGradeLayer = this.add.graphics().setScrollFactor(0).setDepth(0.15);
    this.nebulaLayer = this.add.graphics().setScrollFactor(0).setDepth(0.35).setBlendMode(Phaser.BlendModes.SCREEN);
    this.rayLayer = this.add.graphics().setScrollFactor(0).setDepth(0.55).setBlendMode(Phaser.BlendModes.ADD);
    this.celestialLayer = this.add.graphics().setScrollFactor(0).setDepth(0.8).setBlendMode(Phaser.BlendModes.SCREEN);
    this.asteroidBackdropLayer = this.add.graphics().setScrollFactor(0).setDepth(1.4);
    this.cometLayer = this.add.graphics().setScrollFactor(0).setDepth(1.7).setBlendMode(Phaser.BlendModes.ADD);
    this.atmosphereLayer = this.add.graphics().setScrollFactor(0).setDepth(1.85).setBlendMode(Phaser.BlendModes.SCREEN);
    this.landmarkLayer = this.add.graphics().setScrollFactor(0).setDepth(1.18);
    this.detailLayer = this.add.graphics().setScrollFactor(0).setDepth(1.62).setBlendMode(Phaser.BlendModes.ADD);
    this.worldOverlayLayer = this.add.graphics().setScrollFactor(0).setDepth(1.76);
    this.worldSweepLayer = this.add.graphics().setScrollFactor(0).setDepth(1.79).setBlendMode(Phaser.BlendModes.ADD);

    // --- Procedural starfield (3 parallax layers) ---
    // Dim stars for non-space missions, full brightness for space missions
    const starAlphaScale = this.envRenderer.keepStars ? 1 : 0.3;
    this.starLayers = [];
    const sr = (starTint >> 16) & 0xff;
    const sg = (starTint >> 8) & 0xff;
    const sb = starTint & 0xff;
    const layerConfigs = [
      { count: 140, maxSize: 0.8, speed: 0.06, brightness: 0.25 * starAlphaScale },
      { count: 110, maxSize: 1.1, speed: 0.12, brightness: 0.35 * starAlphaScale },
      { count: 80, maxSize: 1.4, speed: 0.22, brightness: 0.45 * starAlphaScale },
      { count: 48, maxSize: 1.9, speed: 0.42, brightness: 0.7 * starAlphaScale },
      { count: 24, maxSize: 2.6, speed: 0.82, brightness: 1.0 * starAlphaScale },
    ];
    layerConfigs.forEach((cfg, index) => {
      const gfx = this.add.graphics();
      gfx.setScrollFactor(0);
      gfx.setDepth(index);
      const stars: { x: number; y: number; size: number; brightness: number }[] = [];
      for (let i = 0; i < cfg.count; i++) {
        stars.push({
          x: Math.random() * viewW,
          y: Math.random() * viewH,
          size: 0.5 + Math.random() * cfg.maxSize,
          brightness: 0.3 + Math.random() * 0.7,
        });
      }
      this.starLayers.push({ graphics: gfx, stars, speed: cfg.speed, tintR: sr, tintG: sg, tintB: sb });
    });

    this.createAmbientBackdrop(viewW, viewH);
    this.createWorldSetDressing(viewW);

    // --- Mission-specific cinematic background plates (non-repeating) ---
    this.parallaxLayers = [];
    const mission = this.missionDirector.getCurrentMission();
    const parallaxKeys = mission?.parallaxKeys ?? [
      `bg_${this.missionId}_far`,
      `bg_${this.missionId}_mid`,
      `bg_${this.missionId}_near`,
    ];
    const plateAlphas = [0.42, 0.3, 0.22];
    const plateRotations = [-0.04, 0.02, -0.015];
    const plateOffsets = [
      { x: -viewW * 0.08, y: -viewH * 0.02 },
      { x: viewW * 0.06, y: viewH * 0.03 },
      { x: -viewW * 0.04, y: -viewH * 0.01 },
    ];

    parallaxKeys.forEach((key, i) => {
      if (this.textures.exists(key)) {
        const source = this.textures.get(key).getSourceImage() as HTMLImageElement;
        const coverScale = Math.max((viewW * 1.2) / source.width, (viewH * 1.2) / source.height);
        const image = this.add.image(
          viewW * 0.5 + (plateOffsets[i]?.x ?? 0),
          viewH * 0.5 + (plateOffsets[i]?.y ?? 0),
          key
        );
        image.setScrollFactor(0);
        image.setDepth(0.45 + i * 0.28);
        image.setBlendMode(i === 0 ? Phaser.BlendModes.NORMAL : Phaser.BlendModes.SCREEN);
        image.setAlpha(plateAlphas[i] ?? 0.18);
        image.setScale(coverScale);
        image.setRotation(plateRotations[i] ?? 0);
        this.parallaxLayers.push({
          image,
          baseScaleX: coverScale,
          baseScaleY: coverScale,
          driftX: 0.7 + i * 0.25,
          driftY: 0.6 + i * 0.18,
          pulse: 0.7 + i * 0.22,
          baseX: image.x,
          baseY: image.y,
          alpha: plateAlphas[i] ?? 0.18,
        });
      }
    });
  }

  private createAmbientBackdrop(viewW: number, viewH: number) {
    const theme = this.getAmbientTheme();
    const hash = Array.from(this.missionId).reduce((acc, ch, index) => acc + ch.charCodeAt(0) * (index + 1), 97);
    const rng = (() => {
      let seed = hash;
      return () => {
        seed = (seed * 1664525 + 1013904223) % 4294967296;
        return seed / 4294967296;
      };
    })();

    this.ambientNebulas = [];
    this.ambientCelestials = [];
    this.ambientAsteroids = [];
    this.ambientComets = [];
    this.ambientRays = [];
    this.ambientGlowBands = [];

    const nebulaCount = theme.nebulaCount;
    for (let i = 0; i < nebulaCount; i++) {
      this.ambientNebulas.push({
        x: rng() * viewW,
        y: rng() * viewH,
        radiusX: 120 + rng() * 240,
        radiusY: 70 + rng() * 180,
        color: theme.nebulaColors[Math.floor(rng() * theme.nebulaColors.length)],
        alpha: 0.035 + rng() * 0.07,
        speed: 0.02 + rng() * 0.08,
        drift: 6 + rng() * 10,
        seed: rng() * Math.PI * 2,
      });
    }

    const celestialCount = theme.celestialCount;
    for (let i = 0; i < celestialCount; i++) {
      this.ambientCelestials.push({
        x: viewW * (0.15 + rng() * 0.7),
        y: viewH * (0.1 + rng() * 0.45),
        radius: 28 + rng() * 84,
        color: theme.planetColors[Math.floor(rng() * theme.planetColors.length)],
        glowColor: theme.glowColors[Math.floor(rng() * theme.glowColors.length)],
        alpha: 0.18 + rng() * 0.22,
        speed: 0.01 + rng() * 0.05,
        drift: 4 + rng() * 12,
        ring: rng() > 0.55,
        crescent: rng() > 0.55,
        seed: rng() * Math.PI * 2,
      });
    }

    const asteroidCount = theme.asteroidCount;
    for (let i = 0; i < asteroidCount; i++) {
      this.ambientAsteroids.push({
        x: rng() * viewW,
        y: rng() * viewH,
        size: 2 + rng() * 8,
        alpha: 0.12 + rng() * 0.22,
        speed: 0.18 + rng() * 0.55,
        drift: 10 + rng() * 28,
        rotation: rng() * Math.PI * 2,
        spin: -0.3 + rng() * 0.6,
        color: theme.asteroidColors[Math.floor(rng() * theme.asteroidColors.length)],
      });
    }

    const cometCount = theme.cometCount;
    for (let i = 0; i < cometCount; i++) {
      this.ambientComets.push({
        x: rng() * viewW,
        y: rng() * viewH,
        length: 80 + rng() * 150,
        speed: 0.8 + rng() * 1.5,
        angle: Phaser.Math.DegToRad(-65 + rng() * 26),
        alpha: 0.18 + rng() * 0.18,
        color: theme.glowColors[Math.floor(rng() * theme.glowColors.length)],
        glowColor: theme.planetColors[Math.floor(rng() * theme.planetColors.length)],
      });
    }

    const rayCount = theme.rayCount;
    for (let i = 0; i < rayCount; i++) {
      this.ambientRays.push({
        x: viewW * (0.12 + rng() * 0.76),
        y: viewH * (0.08 + rng() * 0.48),
        width: 90 + rng() * 150,
        height: viewH * (0.6 + rng() * 0.45),
        angle: Phaser.Math.DegToRad(-24 + rng() * 48),
        alpha: 0.02 + rng() * 0.05,
        color: theme.glowColors[Math.floor(rng() * theme.glowColors.length)],
        drift: 12 + rng() * 24,
        speed: 0.02 + rng() * 0.08,
        seed: rng() * Math.PI * 2,
      });
    }

    for (let i = 0; i < theme.bandCount; i++) {
      this.ambientGlowBands.push({
        y: viewH * (0.12 + i * 0.2 + rng() * 0.04),
        height: 90 + rng() * 120,
        alpha: 0.025 + rng() * 0.04,
        color: theme.nebulaColors[Math.floor(rng() * theme.nebulaColors.length)],
        speed: 0.04 + rng() * 0.08,
        wobble: 8 + rng() * 16,
        seed: rng() * Math.PI * 2,
      });
    }
  }

  private renderAmbientBackdrop(scrollDelta: number, time: number, state: BackdropState) {
    const viewW = this.cameras.main.width;
    const viewH = this.cameras.main.height;
    const t = time * 0.001;
    const theme = this.getAmbientTheme();

    this.colorGradeLayer?.clear();
    this.nebulaLayer?.clear();
    this.rayLayer?.clear();
    this.celestialLayer?.clear();
    this.asteroidBackdropLayer?.clear();
    this.cometLayer?.clear();
    this.atmosphereLayer?.clear();

    if (this.colorGradeLayer) {
      this.colorGradeLayer.fillStyle(theme.gradeTop, 0.18 + state.threat * 0.14);
      this.colorGradeLayer.fillRect(0, 0, viewW, viewH * 0.42);
      this.colorGradeLayer.fillStyle(theme.gradeBottom, 0.2 + state.haze * 0.2);
      this.colorGradeLayer.fillRect(0, viewH * 0.45, viewW, viewH * 0.55);
      this.colorGradeLayer.fillStyle(theme.horizonColor, 0.05 + state.energy * 0.08);
      this.colorGradeLayer.fillEllipse(viewW * 0.5, viewH * (0.44 + state.openness * 0.06), viewW * (1.15 + state.openness * 0.25), viewH * (0.28 + state.haze * 0.22));
    }

    if (this.atmosphereLayer) {
      for (const band of this.ambientGlowBands) {
        band.y += scrollDelta * band.speed;
        if (band.y - band.height > viewH + 50) {
          band.y = -band.height - 50;
        }
        const y = band.y + Math.sin(t * 0.3 + band.seed) * band.wobble;
        this.atmosphereLayer.fillStyle(band.color, band.alpha * (0.6 + state.haze * 0.9));
        this.atmosphereLayer.fillEllipse(viewW * 0.5, y, viewW * (0.85 + state.openness * 0.45), band.height * (0.8 + state.density * 0.45));
      }
    }

    for (const nebula of this.ambientNebulas) {
      nebula.y += scrollDelta * nebula.speed;
      nebula.x += Math.sin(t * 0.15 + nebula.seed) * 0.05;
      if (nebula.y - nebula.radiusY > viewH + 80) {
        nebula.y = -nebula.radiusY - 80;
        nebula.x = Phaser.Math.Wrap(nebula.x + 120 + Math.sin(nebula.seed) * 90, -100, viewW + 100);
      }

      const pulse = 0.7 + 0.3 * Math.sin(t * 0.25 + nebula.seed);
      const x = nebula.x + Math.sin(t * 0.35 + nebula.seed) * nebula.drift;
      const y = nebula.y + Math.cos(t * 0.22 + nebula.seed) * nebula.drift * 0.6;
      const layer = this.nebulaLayer;
      if (!layer) continue;
      const alpha = nebula.alpha * pulse * (0.5 + state.density * 0.95);
      layer.fillStyle(nebula.color, alpha);
      layer.fillEllipse(x, y, nebula.radiusX * (1.8 + state.haze * 0.45), nebula.radiusY * (1.8 + state.haze * 0.4));
      layer.fillStyle(nebula.color, alpha * 0.62);
      layer.fillEllipse(x + nebula.radiusX * 0.18, y - nebula.radiusY * 0.12, nebula.radiusX * 1.2, nebula.radiusY * 1.1);
      layer.fillStyle(nebula.color, alpha * 0.3);
      layer.fillEllipse(x - nebula.radiusX * 0.16, y + nebula.radiusY * 0.18, nebula.radiusX * 1.45, nebula.radiusY * 0.82);
    }

    for (const ray of this.ambientRays) {
      const layer = this.rayLayer;
      if (!layer) continue;
      const x = ray.x + Math.sin(t * 0.22 + ray.seed) * ray.drift;
      const y = ray.y + Math.cos(t * 0.16 + ray.seed) * ray.drift * 0.5;
      const alpha = ray.alpha * (0.45 + state.energy * 1.1) * (0.75 + 0.25 * Math.sin(t * 0.35 + ray.seed));
      layer.save();
      layer.translateCanvas(x, y);
      layer.rotateCanvas(ray.angle + Math.sin(t * 0.08 + ray.seed) * 0.05);
      layer.fillStyle(ray.color, alpha);
      layer.beginPath();
      layer.moveTo(0, -ray.height * 0.5);
      layer.lineTo(ray.width * (0.35 + state.openness * 0.25), ray.height * 0.5);
      layer.lineTo(-ray.width * (0.35 + state.openness * 0.25), ray.height * 0.5);
      layer.closePath();
      layer.fillPath();
      layer.restore();
    }

    for (const body of this.ambientCelestials) {
      body.y += scrollDelta * body.speed;
      if (body.y - body.radius > viewH + 120) {
        body.y = -body.radius - 120;
        body.x = Phaser.Math.Wrap(body.x + 180, -120, viewW + 120);
      }

      const x = body.x + Math.sin(t * 0.12 + body.seed) * body.drift;
      const y = body.y + Math.cos(t * 0.1 + body.seed) * body.drift * 0.45;
      const layer = this.celestialLayer;
      if (!layer) continue;

      const bodyAlpha = body.alpha * (0.35 + state.openness * 0.95);
      layer.fillStyle(body.glowColor, bodyAlpha * 0.22);
      layer.fillCircle(x, y, body.radius * 1.45);
      layer.fillStyle(body.glowColor, bodyAlpha * 0.08);
      layer.fillCircle(x, y, body.radius * 1.9);
      layer.fillStyle(body.color, bodyAlpha);
      layer.fillCircle(x, y, body.radius);

      layer.fillStyle(0xffffff, bodyAlpha * 0.08);
      layer.fillEllipse(x - body.radius * 0.18, y - body.radius * 0.26, body.radius * 1.15, body.radius * 0.6);

      if (body.crescent) {
        layer.fillStyle(0x05070d, 0.2 + state.threat * 0.2);
        layer.fillCircle(x + body.radius * 0.3, y - body.radius * 0.05, body.radius * 0.95);
      }

      if (body.ring) {
        layer.lineStyle(Math.max(1, body.radius * 0.08), body.glowColor, bodyAlpha * 0.45);
        layer.strokeEllipse(x, y, body.radius * 2.4, body.radius * 1.1);
        layer.lineStyle(Math.max(1, body.radius * 0.03), 0xffffff, bodyAlpha * 0.15);
        layer.strokeEllipse(x, y, body.radius * 2.9, body.radius * 1.32);
      }
    }

    for (const asteroid of this.ambientAsteroids) {
      asteroid.y += scrollDelta * asteroid.speed;
      asteroid.x += Math.sin(t * 0.6 + asteroid.rotation) * 0.08;
      asteroid.rotation += asteroid.spin * 0.0025;
      if (asteroid.y - asteroid.size > viewH + 30) {
        asteroid.y = -asteroid.size - 30;
        asteroid.x = Math.random() * viewW;
      }

      const x = asteroid.x + Math.sin(t * 0.45 + asteroid.rotation) * asteroid.drift * 0.08;
      const y = asteroid.y;
      const layer = this.asteroidBackdropLayer;
      if (!layer) continue;

      layer.save();
      layer.translateCanvas(x, y);
      layer.rotateCanvas(asteroid.rotation);
      const asteroidAlpha = asteroid.alpha * (0.25 + state.density * 0.9);
      layer.fillStyle(asteroid.color, asteroidAlpha);
      layer.beginPath();
      layer.moveTo(-asteroid.size, -asteroid.size * 0.4);
      layer.lineTo(-asteroid.size * 0.25, -asteroid.size);
      layer.lineTo(asteroid.size * 0.9, -asteroid.size * 0.55);
      layer.lineTo(asteroid.size, asteroid.size * 0.25);
      layer.lineTo(asteroid.size * 0.15, asteroid.size);
      layer.lineTo(-asteroid.size * 0.85, asteroid.size * 0.4);
      layer.closePath();
      layer.fillPath();
      layer.fillStyle(0xffffff, asteroidAlpha * 0.08);
      layer.fillCircle(-asteroid.size * 0.2, -asteroid.size * 0.15, Math.max(1, asteroid.size * 0.18));
      layer.restore();
    }

    for (const comet of this.ambientComets) {
      comet.y += scrollDelta * comet.speed;
      comet.x += Math.cos(comet.angle) * 0.25;
      if (comet.y - comet.length > viewH + 120 || comet.x < -220 || comet.x > viewW + 220) {
        comet.x = Phaser.Math.Between(-80, viewW + 80);
        comet.y = -120 - Math.random() * 240;
      }
      const layer = this.cometLayer;
      if (!layer) continue;
      const dx = Math.cos(comet.angle) * comet.length;
      const dy = Math.sin(comet.angle) * comet.length;
      const cometAlpha = comet.alpha * (0.25 + state.energy * 0.95);
      layer.lineStyle(2, comet.color, cometAlpha);
      layer.beginPath();
      layer.moveTo(comet.x, comet.y);
      layer.lineTo(comet.x - dx, comet.y - dy);
      layer.strokePath();
      layer.lineStyle(6, comet.glowColor, cometAlpha * 0.08);
      layer.beginPath();
      layer.moveTo(comet.x, comet.y);
      layer.lineTo(comet.x - dx * 0.7, comet.y - dy * 0.7);
      layer.strokePath();
      layer.fillStyle(0xffffff, cometAlpha * 0.65);
      layer.fillCircle(comet.x, comet.y, 2.2);
    }

    if (this.atmosphereLayer) {
      this.atmosphereLayer.fillStyle(theme.vignetteColor, 0.08 + state.threat * 0.08);
      this.atmosphereLayer.fillRect(0, 0, viewW, 42);
      this.atmosphereLayer.fillRect(0, viewH - 54, viewW, 54);
      this.atmosphereLayer.fillRect(0, 0, 32, viewH);
      this.atmosphereLayer.fillRect(viewW - 32, 0, 32, viewH);
    }
  }

  private createWorldSetDressing(viewW: number) {
    const seedBase = Array.from(this.missionId).reduce((acc, ch, index) => acc + ch.charCodeAt(0) * (index + 11), 211);
    let seed = seedBase;
    const rng = () => {
      seed = (seed * 1103515245 + 12345) % 2147483647;
      return seed / 2147483647;
    };
    const pushLandmark = (type: string, worldY: number, x: number, width: number, height: number, parallax: number, alpha: number, tint: number, glow: number, drift: number, side?: -1 | 1) => {
      this.worldLandmarks.push({
        type,
        worldY,
        x,
        width,
        height,
        parallax,
        alpha,
        rotation: Phaser.Math.FloatBetween(-0.08, 0.08),
        tint,
        glow,
        drift,
        side,
        seed: rng() * Math.PI * 2,
      });
    };
    const pushParticle = (type: string, worldY: number, x: number, size: number, parallax: number, alpha: number, tint: number, drift: number, speed: number) => {
      this.worldParticles.push({
        type,
        worldY,
        x,
        size,
        parallax,
        alpha,
        tint,
        drift,
        speed,
        seed: rng() * Math.PI * 2,
      });
    };

    this.worldLandmarks = [];
    this.worldParticles = [];

    switch (this.missionId) {
      case "border_orbit":
        [5300, 4100, 2800].forEach((y, index) => pushLandmark("station_ring", y, viewW * (0.32 + index * 0.18), 260 + index * 40, 180 + index * 30, 0.12, 0.28, 0x5978a8, 0xa9d4ff, 8));
        [4850, 3520, 2260].forEach((y, index) => pushLandmark("dock_arm", y, viewW * (index % 2 === 0 ? 0.12 : 0.88), 220, 170, 0.34, 0.38, 0x42516c, 0x8ec5ff, 4, index % 2 === 0 ? -1 : 1));
        [4620, 3180, 1980].forEach((y) => pushLandmark("cargo_lane", y, viewW * 0.5, viewW * 0.7, 70, 0.18, 0.26, 0x50668b, 0xa8d4ff, 6));
        for (let i = 0; i < 24; i++) pushParticle("traffic", 500 + i * 210, viewW * (0.18 + rng() * 0.64), 2 + rng() * 2, 0.16 + rng() * 0.18, 0.18 + rng() * 0.18, rng() > 0.5 ? 0x7fb9ff : 0xff7466, 12 + rng() * 18, 0.45 + rng() * 0.4);
        break;
      case "glass_canyon":
        [5200, 4300, 3400, 2360].forEach((y, index) => {
          pushLandmark("crystal_wall", y, viewW * 0.08, 180 + index * 30, 280 + index * 40, 0.44, 0.42, 0x1f6fc4, 0xb8f2ff, 3, -1);
          pushLandmark("crystal_wall", y - 80, viewW * 0.92, 180 + index * 30, 280 + index * 36, 0.44, 0.42, 0x1f6fc4, 0xb8f2ff, 3, 1);
        });
        [4700, 3180, 1800].forEach((y, index) => pushLandmark("crystal_arch", y, viewW * 0.5, viewW * (0.62 - index * 0.06), 150, 0.2, 0.24, 0x6cc7ff, 0xe8ffff, 5));
        [4480, 2920, 1560].forEach((y, index) => pushLandmark("canyon_gate", y, viewW * 0.5, viewW * (0.78 - index * 0.08), 160 + index * 30, 0.16, 0.18, 0x1d4268, 0xcdf6ff, 4));
        [4920, 3560, 2220].forEach((y, index) => pushLandmark("crystal_fan", y, viewW * (index % 2 === 0 ? 0.2 : 0.8), 170, 190, 0.28, 0.24, 0x4ba7df, 0xe6ffff, 6, index % 2 === 0 ? -1 : 1));
        for (let i = 0; i < 36; i++) pushParticle("shard_dust", 300 + i * 150, viewW * (0.16 + rng() * 0.68), 1.5 + rng() * 3.5, 0.25 + rng() * 0.22, 0.14 + rng() * 0.14, 0xb4ebff, 10 + rng() * 14, 0.7 + rng() * 0.5);
        for (let i = 0; i < 14; i++) pushParticle("prism_flare", 520 + i * 360, viewW * (0.22 + rng() * 0.56), 8 + rng() * 12, 0.12 + rng() * 0.12, 0.08 + rng() * 0.06, 0xe7fdff, 18 + rng() * 14, 0.18 + rng() * 0.2);
        break;
      case "verdant_monolith":
        [5200, 3820, 2450].forEach((y, index) => pushLandmark("monolith", y, viewW * (0.18 + index * 0.3), 140 + index * 20, 360 + index * 60, 0.18, 0.22, 0x17351e, 0x7df2af, 4));
        [4680, 3260, 2100].forEach((y, index) => pushLandmark("root_bridge", y, viewW * 0.5, viewW * (0.68 - index * 0.04), 110 + index * 30, 0.26, 0.3, 0x245a34, 0x96ffc3, 6));
        [5050, 3550, 1680].forEach((y) => pushLandmark("canopy", y, viewW * 0.5, viewW * 1.05, 170, 0.1, 0.18, 0x0d2612, 0x6de39a, 4));
        for (let i = 0; i < 40; i++) pushParticle("spore", 220 + i * 140, viewW * (0.12 + rng() * 0.76), 1.5 + rng() * 3.5, 0.24 + rng() * 0.2, 0.16 + rng() * 0.15, rng() > 0.5 ? 0x87ffc7 : 0xb2ff9d, 8 + rng() * 12, 0.32 + rng() * 0.28);
        break;
      case "nebula_graveyard":
        [5200, 3950, 2550].forEach((y, index) => pushLandmark("wreck_rib", y, viewW * (0.22 + index * 0.28), 300 + index * 50, 180 + index * 35, 0.16, 0.24, 0x443452, 0xd0a6ff, 7));
        [4620, 3080].forEach((y, index) => pushLandmark("drydock", y, viewW * (index === 0 ? 0.62 : 0.42), 320, 170, 0.12, 0.2, 0x352244, 0xbd8cff, 6));
        [4380, 2780, 1640].forEach((y, index) => pushLandmark("mine_chain", y, viewW * (index % 2 === 0 ? 0.12 : 0.88), 120, 260, 0.32, 0.32, 0x594768, 0xff9158, 3, index % 2 === 0 ? -1 : 1));
        for (let i = 0; i < 28; i++) pushParticle("distress", 350 + i * 190, viewW * (0.14 + rng() * 0.72), 2 + rng() * 3, 0.18 + rng() * 0.2, 0.16 + rng() * 0.18, rng() > 0.55 ? 0xff8456 : 0xd2a3ff, 12 + rng() * 18, 0.28 + rng() * 0.38);
        break;
      case "magma_hive":
        [5200, 4000, 2700].forEach((y, index) => {
          pushLandmark("furnace_tower", y, viewW * 0.16, 150 + index * 20, 330 + index * 40, 0.26, 0.24, 0x45221a, 0xffa264, 5, -1);
          pushLandmark("furnace_tower", y - 120, viewW * 0.84, 150 + index * 24, 330 + index * 40, 0.26, 0.24, 0x45221a, 0xffa264, 5, 1);
        });
        [4760, 3320, 1880].forEach((y) => pushLandmark("lava_fall", y, viewW * 0.5, viewW * 0.62, 120, 0.18, 0.24, 0x9c3110, 0xffcf76, 7));
        for (let i = 0; i < 34; i++) pushParticle("ember", 260 + i * 150, viewW * (0.1 + rng() * 0.8), 2 + rng() * 4, 0.2 + rng() * 0.22, 0.14 + rng() * 0.16, rng() > 0.4 ? 0xff9145 : 0xffd275, 14 + rng() * 20, 0.65 + rng() * 0.55);
        break;
      case "citadel_run":
        [5400, 4580, 3720, 2920, 1960].forEach((y, index) => {
          pushLandmark("trench_wall", y, viewW * 0.08, 210 + index * 12, 280 + index * 18, 0.4, 0.34, 0x342839, 0xff9d7d, 3, -1);
          pushLandmark("trench_wall", y - 60, viewW * 0.92, 210 + index * 12, 280 + index * 18, 0.4, 0.34, 0x342839, 0xff9d7d, 3, 1);
        });
        [4720, 3140, 1540].forEach((y, index) => pushLandmark("gate_arc", y, viewW * 0.5, viewW * (0.74 - index * 0.06), 150 + index * 24, 0.18, 0.22, 0x56304f, 0xffb18c, 4));
        [4220, 2480].forEach((y) => pushLandmark("relay_pylon", y, viewW * 0.5, 220, 280, 0.14, 0.24, 0x402b3d, 0xff8d73, 5));
        [5080, 3960, 2720, 1320].forEach((y) => pushLandmark("trench_bridge", y, viewW * 0.5, viewW * 0.82, 110, 0.22, 0.18, 0x433041, 0xffa68a, 4));
        [4520, 3400, 2180].forEach((y, index) => pushLandmark("turret_bank", y, viewW * (index % 2 === 0 ? 0.18 : 0.82), 180, 220, 0.3, 0.2, 0x3a2b39, 0xff8b73, 4, index % 2 === 0 ? -1 : 1));
        for (let i = 0; i < 26; i++) pushParticle("beacon", 340 + i * 210, viewW * (0.18 + rng() * 0.64), 2 + rng() * 2.5, 0.16 + rng() * 0.18, 0.15 + rng() * 0.12, rng() > 0.5 ? 0xff9e7e : 0xffd8c3, 10 + rng() * 12, 0.3 + rng() * 0.26);
        for (let i = 0; i < 18; i++) pushParticle("warning_scan", 600 + i * 300, viewW * (0.22 + rng() * 0.56), 10 + rng() * 14, 0.1 + rng() * 0.08, 0.06 + rng() * 0.05, 0xffa58a, 16 + rng() * 10, 0.15 + rng() * 0.14);
        break;
      default:
        break;
    }
  }

  private renderWorldSetDressing(time: number, state: BackdropState) {
    const cam = this.cameras.main;
    const viewW = cam.width;
    const viewH = cam.height;
    const camY = cam.scrollY;
    const t = time * 0.001;
    this.landmarkLayer?.clear();
    this.detailLayer?.clear();

    for (const landmark of this.worldLandmarks) {
      const y = landmark.worldY - camY * landmark.parallax;
      if (y < -360 || y > viewH + 360) {
        continue;
      }
      const x = landmark.x + Math.sin(t * 0.22 + landmark.seed) * landmark.drift;
      const alpha = landmark.alpha * state.landmarkAlpha * (0.85 + 0.15 * Math.sin(t * 0.45 + landmark.seed));
      this.drawLandmark(landmark, x, y, alpha, state);
    }

    for (const particle of this.worldParticles) {
      const y = particle.worldY - camY * particle.parallax + ((t * 1000 * particle.speed) % (viewH + 220)) - 110;
      if (y < -60 || y > viewH + 60 || !this.detailLayer) {
        continue;
      }
      const x = particle.x + Math.sin(t * 0.8 + particle.seed) * particle.drift;
      const alpha = particle.alpha * (0.55 + state.energy * 0.7);
      this.drawWorldParticle(particle, x, y, alpha, state);
    }

    this.renderMissionOverlay(viewW, viewH, t, state);
  }

  private renderMissionOverlay(viewW: number, viewH: number, t: number, state: BackdropState) {
    this.worldOverlayLayer?.clear();
    this.worldSweepLayer?.clear();

    if (this.missionId === "glass_canyon") {
      const overlay = this.worldOverlayLayer;
      const sweep = this.worldSweepLayer;
      if (!overlay || !sweep) {
        return;
      }
      const tightness = 1 - state.openness;
      const mouth = viewW * (0.16 + tightness * 0.18);
      const jawWave = Math.sin(t * 0.42) * 18;
      overlay.fillStyle(0x08131e, 0.28 + tightness * 0.22);
      overlay.beginPath();
      overlay.moveTo(0, 0);
      overlay.lineTo(mouth + jawWave, 0);
      overlay.lineTo(mouth * 0.72, viewH * 0.45);
      overlay.lineTo(mouth + 40, viewH);
      overlay.lineTo(0, viewH);
      overlay.closePath();
      overlay.fillPath();
      overlay.beginPath();
      overlay.moveTo(viewW, 0);
      overlay.lineTo(viewW - mouth + jawWave, 0);
      overlay.lineTo(viewW - mouth * 0.72, viewH * 0.45);
      overlay.lineTo(viewW - mouth - 40, viewH);
      overlay.lineTo(viewW, viewH);
      overlay.closePath();
      overlay.fillPath();

      overlay.lineStyle(3, 0xb9f4ff, 0.16 + state.energy * 0.18);
      overlay.beginPath();
      overlay.moveTo(mouth + jawWave * 0.4, 0);
      overlay.lineTo(mouth * 0.7, viewH * 0.42);
      overlay.lineTo(mouth + 32, viewH);
      overlay.strokePath();
      overlay.beginPath();
      overlay.moveTo(viewW - mouth + jawWave * 0.4, 0);
      overlay.lineTo(viewW - mouth * 0.7, viewH * 0.42);
      overlay.lineTo(viewW - mouth - 32, viewH);
      overlay.strokePath();

      const refractY = (t * 140) % (viewH + 220) - 110;
      sweep.lineStyle(4, 0xe8ffff, 0.08 + state.energy * 0.12);
      sweep.beginPath();
      sweep.moveTo(viewW * 0.2, refractY);
      sweep.lineTo(viewW * 0.8, refractY - 26);
      sweep.strokePath();
      sweep.fillStyle(0xdffcff, 0.05 + state.haze * 0.08);
      sweep.fillEllipse(viewW * 0.5, refractY, viewW * 0.42, 18);
      return;
    }

    if (this.missionId === "citadel_run") {
      const overlay = this.worldOverlayLayer;
      const sweep = this.worldSweepLayer;
      if (!overlay || !sweep) {
        return;
      }
      const tightness = 1 - state.openness;
      const trenchInset = viewW * (0.14 + tightness * 0.1);
      overlay.fillStyle(0x0f0a12, 0.28 + state.threat * 0.2);
      overlay.fillRect(0, 0, trenchInset, viewH);
      overlay.fillRect(viewW - trenchInset, 0, trenchInset, viewH);
      overlay.fillStyle(0x1a121a, 0.34 + state.threat * 0.12);
      overlay.fillRect(trenchInset - 24, 0, 24, viewH);
      overlay.fillRect(viewW - trenchInset, 0, 24, viewH);
      overlay.fillStyle(0xff9f85, 0.08 + state.energy * 0.08);
      for (let i = 0; i < 10; i++) {
        const y = ((t * 160) + i * 90) % (viewH + 120) - 60;
        overlay.fillRect(trenchInset - 14, y, 8, 34);
        overlay.fillRect(viewW - trenchInset + 6, y + 20, 8, 34);
      }
      for (let i = 0; i < 4; i++) {
        const y = ((t * 90) + i * 180) % (viewH + 180) - 90;
        sweep.lineStyle(3, 0xffb190, 0.09 + state.threat * 0.08);
        sweep.beginPath();
        sweep.moveTo(trenchInset, y);
        sweep.lineTo(viewW - trenchInset, y - 18);
        sweep.strokePath();
      }
    }
  }

  private drawLandmark(landmark: WorldLandmark, x: number, y: number, alpha: number, state: BackdropState) {
    const layer = this.landmarkLayer;
    if (!layer) {
      return;
    }
    layer.save();
    layer.translateCanvas(x, y);
    layer.rotateCanvas(landmark.rotation * (0.55 + state.energy * 0.35));

    switch (landmark.type) {
      case "station_ring":
        layer.lineStyle(8, landmark.tint, alpha);
        layer.strokeEllipse(0, 0, landmark.width, landmark.height);
        layer.lineStyle(2, landmark.glow, alpha * 0.7);
        layer.strokeEllipse(0, 0, landmark.width * 1.14, landmark.height * 1.14);
        for (let i = -2; i <= 2; i++) {
          layer.fillStyle(landmark.glow, alpha * 0.25);
          layer.fillRect(-landmark.width * 0.22, i * 16, landmark.width * 0.44, 4);
        }
        break;
      case "dock_arm": {
        const dir = landmark.side ?? 1;
        layer.fillStyle(landmark.tint, alpha);
        layer.fillRect(-landmark.width * (dir < 0 ? 0 : 1), -landmark.height * 0.12, landmark.width, landmark.height * 0.24);
        layer.fillRect(-landmark.width * dir * 0.15, -landmark.height * 0.5, landmark.width * 0.16, landmark.height * 0.9);
        layer.fillStyle(landmark.glow, alpha * 0.28);
        layer.fillRect(-landmark.width * (dir < 0 ? 0 : 1), -3, landmark.width, 6);
        break;
      }
      case "cargo_lane":
        layer.lineStyle(4, landmark.tint, alpha * 0.5);
        layer.strokeRect(-landmark.width * 0.5, -landmark.height * 0.2, landmark.width, landmark.height * 0.4);
        for (let i = -5; i <= 5; i++) {
          layer.fillStyle(i % 2 === 0 ? landmark.glow : 0xff6f6f, alpha * 0.45);
          layer.fillCircle(i * (landmark.width / 11), 0, 3);
        }
        break;
      case "crystal_wall": {
        const dir = landmark.side ?? -1;
        layer.fillStyle(landmark.tint, alpha);
        for (let i = 0; i < 6; i++) {
          const offset = i / 5;
          const spikeH = landmark.height * (0.45 + offset * 0.55);
          const baseX = dir < 0 ? -landmark.width * 0.55 + offset * landmark.width * 0.35 : landmark.width * 0.55 - offset * landmark.width * 0.35;
          layer.beginPath();
          layer.moveTo(baseX, landmark.height * 0.5);
          layer.lineTo(baseX + dir * landmark.width * 0.18, -spikeH * 0.5);
          layer.lineTo(baseX + dir * landmark.width * 0.28, landmark.height * 0.5);
          layer.closePath();
          layer.fillPath();
        }
        layer.lineStyle(2, landmark.glow, alpha * 0.4);
        layer.strokeRect(-landmark.width * 0.5, -landmark.height * 0.5, landmark.width, landmark.height);
        break;
      }
      case "crystal_arch":
        layer.lineStyle(8, landmark.tint, alpha * 0.8);
        layer.strokeEllipse(0, 0, landmark.width, landmark.height);
        layer.lineStyle(2, landmark.glow, alpha * 0.55);
        layer.strokeEllipse(0, 0, landmark.width * 0.78, landmark.height * 0.72);
        break;
      case "canyon_gate":
        layer.lineStyle(10, landmark.tint, alpha * 0.62);
        layer.strokeRect(-landmark.width * 0.5, -landmark.height * 0.2, landmark.width, landmark.height * 0.4);
        layer.lineStyle(4, landmark.glow, alpha * 0.55);
        layer.strokeRect(-landmark.width * 0.38, -landmark.height * 0.12, landmark.width * 0.76, landmark.height * 0.24);
        layer.lineStyle(2, landmark.glow, alpha * 0.35);
        for (let i = -3; i <= 3; i++) {
          layer.beginPath();
          layer.moveTo(i * (landmark.width / 8), -landmark.height * 0.18);
          layer.lineTo(i * (landmark.width / 8), landmark.height * 0.18);
          layer.strokePath();
        }
        break;
      case "crystal_fan": {
        const dir = landmark.side ?? -1;
        for (let i = 0; i < 5; i++) {
          const spread = i / 4;
          layer.fillStyle(landmark.tint, alpha * (0.45 + spread * 0.3));
          layer.beginPath();
          layer.moveTo(0, 0);
          layer.lineTo(dir * landmark.width * (0.32 + spread * 0.28), -landmark.height * (0.5 - spread * 0.08));
          layer.lineTo(dir * landmark.width * (0.14 + spread * 0.18), landmark.height * (0.48 - spread * 0.06));
          layer.closePath();
          layer.fillPath();
        }
        layer.fillStyle(landmark.glow, alpha * 0.18);
        layer.fillCircle(0, 0, 14);
        break;
      }
      case "monolith":
        layer.fillStyle(landmark.tint, alpha);
        layer.fillRoundedRect(-landmark.width * 0.25, -landmark.height * 0.5, landmark.width * 0.5, landmark.height, 18);
        layer.fillStyle(landmark.glow, alpha * 0.4);
        for (let i = -2; i <= 2; i++) {
          layer.fillCircle(0, i * (landmark.height / 5.5), 5);
        }
        break;
      case "root_bridge":
        layer.lineStyle(landmark.height * 0.1, landmark.tint, alpha);
        layer.beginPath();
        layer.moveTo(-landmark.width * 0.5, 0);
        layer.lineTo(-landmark.width * 0.15, -landmark.height * 0.22);
        layer.lineTo(landmark.width * 0.12, landmark.height * 0.12);
        layer.lineTo(landmark.width * 0.5, -landmark.height * 0.08);
        layer.strokePath();
        layer.lineStyle(3, landmark.glow, alpha * 0.45);
        layer.strokePath();
        break;
      case "canopy":
        layer.fillStyle(landmark.tint, alpha);
        layer.fillEllipse(0, 0, landmark.width, landmark.height);
        layer.fillStyle(landmark.glow, alpha * 0.18);
        layer.fillEllipse(0, landmark.height * 0.06, landmark.width * 0.7, landmark.height * 0.45);
        break;
      case "wreck_rib":
        layer.lineStyle(7, landmark.tint, alpha);
        layer.strokeEllipse(0, 0, landmark.width, landmark.height);
        layer.fillStyle(landmark.tint, alpha * 0.35);
        for (let i = -3; i <= 3; i++) {
          layer.fillRect(i * 24 - 4, -landmark.height * 0.38, 8, landmark.height * 0.76);
        }
        layer.fillStyle(landmark.glow, alpha * 0.18);
        layer.fillEllipse(0, 0, landmark.width * 0.7, landmark.height * 0.45);
        break;
      case "drydock":
        layer.lineStyle(10, landmark.tint, alpha * 0.7);
        layer.strokeEllipse(0, 0, landmark.width, landmark.height);
        layer.lineStyle(3, landmark.glow, alpha * 0.65);
        layer.strokeEllipse(0, 0, landmark.width * 0.82, landmark.height * 0.82);
        layer.fillStyle(0x0b0812, alpha * 0.5);
        layer.fillRect(-landmark.width * 0.12, -landmark.height * 0.5, landmark.width * 0.24, landmark.height);
        break;
      case "mine_chain": {
        const dir = landmark.side ?? -1;
        layer.lineStyle(3, landmark.tint, alpha * 0.7);
        layer.beginPath();
        layer.moveTo(dir * landmark.width * 0.2, -landmark.height * 0.5);
        layer.lineTo(dir * landmark.width * 0.02, landmark.height * 0.5);
        layer.strokePath();
        for (let i = 0; i < 5; i++) {
          const py = -landmark.height * 0.4 + i * (landmark.height / 4.2);
          layer.fillStyle(landmark.glow, alpha * 0.3);
          layer.fillCircle(dir * (landmark.width * 0.12 - i * 4), py, 8);
          layer.fillStyle(landmark.tint, alpha);
          layer.fillCircle(dir * (landmark.width * 0.12 - i * 4), py, 5);
        }
        break;
      }
      case "furnace_tower": {
        const dir = landmark.side ?? -1;
        layer.fillStyle(landmark.tint, alpha);
        layer.fillRect(dir < 0 ? -landmark.width * 0.5 : 0, -landmark.height * 0.5, landmark.width * 0.5, landmark.height);
        layer.fillStyle(landmark.glow, alpha * 0.26);
        for (let i = 0; i < 4; i++) {
          layer.fillRect((dir < 0 ? -landmark.width * 0.38 : landmark.width * 0.12), -landmark.height * 0.38 + i * (landmark.height / 4.4), landmark.width * 0.24, 8);
        }
        break;
      }
      case "lava_fall":
        layer.fillStyle(landmark.tint, alpha * 0.7);
        layer.fillRect(-landmark.width * 0.5, -landmark.height * 0.5, landmark.width, landmark.height);
        layer.fillStyle(landmark.glow, alpha * 0.4);
        for (let i = -3; i <= 3; i++) {
          layer.fillRect(i * (landmark.width / 9), -landmark.height * 0.5, 6, landmark.height);
        }
        break;
      case "trench_wall": {
        const dir = landmark.side ?? -1;
        layer.fillStyle(landmark.tint, alpha);
        layer.fillRect(dir < 0 ? -landmark.width * 0.5 : 0, -landmark.height * 0.5, landmark.width * 0.5, landmark.height);
        layer.fillStyle(0x120c16, alpha * 0.6);
        for (let i = 0; i < 6; i++) {
          layer.fillRect((dir < 0 ? -landmark.width * 0.43 : landmark.width * 0.08), -landmark.height * 0.38 + i * (landmark.height / 6.8), landmark.width * 0.24, 10);
        }
        layer.fillStyle(landmark.glow, alpha * 0.22);
        layer.fillRect(dir < 0 ? -6 : 0, -landmark.height * 0.5, 6, landmark.height);
        break;
      }
      case "gate_arc":
        layer.lineStyle(10, landmark.tint, alpha * 0.75);
        layer.strokeEllipse(0, 0, landmark.width, landmark.height);
        layer.lineStyle(3, landmark.glow, alpha * 0.7);
        layer.strokeEllipse(0, 0, landmark.width * 0.82, landmark.height * 0.72);
        break;
      case "trench_bridge":
        layer.fillStyle(landmark.tint, alpha);
        layer.fillRect(-landmark.width * 0.5, -landmark.height * 0.18, landmark.width, landmark.height * 0.36);
        layer.fillStyle(0x140f16, alpha * 0.65);
        for (let i = -5; i <= 5; i++) {
          layer.fillRect(i * (landmark.width / 12) - 4, -landmark.height * 0.18, 8, landmark.height * 0.36);
        }
        layer.fillStyle(landmark.glow, alpha * 0.25);
        layer.fillRect(-landmark.width * 0.5, -3, landmark.width, 6);
        break;
      case "turret_bank": {
        const dir = landmark.side ?? -1;
        layer.fillStyle(landmark.tint, alpha);
        layer.fillRect(dir < 0 ? -landmark.width * 0.5 : 0, -landmark.height * 0.5, landmark.width * 0.5, landmark.height);
        for (let i = 0; i < 3; i++) {
          const py = -landmark.height * 0.3 + i * (landmark.height / 3.1);
          layer.fillStyle(landmark.glow, alpha * 0.25);
          layer.fillCircle(dir < 0 ? -landmark.width * 0.16 : landmark.width * 0.16, py, 10);
          layer.lineStyle(3, landmark.glow, alpha * 0.4);
          layer.beginPath();
          layer.moveTo(dir < 0 ? -landmark.width * 0.12 : landmark.width * 0.12, py);
          layer.lineTo(dir < 0 ? landmark.width * 0.05 : -landmark.width * 0.05, py);
          layer.strokePath();
        }
        break;
      }
      case "relay_pylon":
        layer.fillStyle(landmark.tint, alpha);
        layer.fillRect(-landmark.width * 0.08, -landmark.height * 0.5, landmark.width * 0.16, landmark.height);
        layer.fillRect(-landmark.width * 0.42, -landmark.height * 0.08, landmark.width * 0.84, landmark.height * 0.16);
        layer.fillStyle(landmark.glow, alpha * 0.26);
        layer.fillCircle(0, -landmark.height * 0.18, 12);
        break;
      default:
        break;
    }

    if (state.threat > 0.65) {
      layer.fillStyle(landmark.glow, alpha * 0.1 * state.threat);
      layer.fillEllipse(0, 0, landmark.width * 1.08, landmark.height * 1.08);
    }
    layer.restore();
  }

  private drawWorldParticle(particle: WorldParticle, x: number, y: number, alpha: number, state: BackdropState) {
    const layer = this.detailLayer;
    if (!layer) {
      return;
    }
    switch (particle.type) {
      case "traffic":
      case "beacon":
      case "distress":
        layer.fillStyle(particle.tint, alpha);
        layer.fillCircle(x, y, particle.size);
        layer.fillStyle(0xffffff, alpha * 0.25);
        layer.fillCircle(x, y, particle.size * 2.6);
        break;
      case "shard_dust":
        layer.lineStyle(1.5, particle.tint, alpha);
        layer.beginPath();
        layer.moveTo(x - particle.size, y + particle.size * 1.4);
        layer.lineTo(x, y - particle.size * 1.4);
        layer.lineTo(x + particle.size, y + particle.size * 1.4);
        layer.strokePath();
        break;
      case "prism_flare":
        layer.fillStyle(particle.tint, alpha * 0.16);
        layer.fillEllipse(x, y, particle.size * (8 + state.energy * 3), particle.size * 1.4);
        layer.lineStyle(2, particle.tint, alpha * 0.45);
        layer.beginPath();
        layer.moveTo(x - particle.size * 2.4, y);
        layer.lineTo(x + particle.size * 2.4, y);
        layer.strokePath();
        break;
      case "spore":
        layer.fillStyle(particle.tint, alpha);
        layer.fillCircle(x, y, particle.size);
        layer.fillStyle(particle.tint, alpha * 0.18);
        layer.fillCircle(x, y, particle.size * (2.5 + state.haze * 0.8));
        break;
      case "ember":
        layer.fillStyle(particle.tint, alpha);
        layer.fillCircle(x, y, particle.size);
        layer.lineStyle(1, particle.tint, alpha * 0.35);
        layer.beginPath();
        layer.moveTo(x, y);
        layer.lineTo(x, y + particle.size * (5 + state.energy * 4));
        layer.strokePath();
        break;
      case "warning_scan":
        layer.lineStyle(2, particle.tint, alpha * 0.5);
        layer.beginPath();
        layer.moveTo(x - particle.size * 2.6, y);
        layer.lineTo(x + particle.size * 2.6, y);
        layer.strokePath();
        layer.fillStyle(particle.tint, alpha * 0.18);
        layer.fillEllipse(x, y, particle.size * (5 + state.threat * 2), particle.size * 0.9);
        break;
      default:
        break;
    }
  }

  private getMissionProgress() {
    return Phaser.Math.Clamp(1 - this.cameras.main.scrollY / Math.max(1, this.initialCameraScrollY), 0, 1);
  }

  private getBackdropState(progress: number): BackdropState {
    const lerp = Phaser.Math.Linear;
    const blend = (start: BackdropState, end: BackdropState, t: number): BackdropState => ({
      openness: lerp(start.openness, end.openness, t),
      haze: lerp(start.haze, end.haze, t),
      energy: lerp(start.energy, end.energy, t),
      density: lerp(start.density, end.density, t),
      landmarkAlpha: lerp(start.landmarkAlpha, end.landmarkAlpha, t),
      threat: lerp(start.threat, end.threat, t),
    });
    const stages: Record<string, BackdropState[]> = {
      border_orbit: [
        { openness: 0.95, haze: 0.24, energy: 0.28, density: 0.28, landmarkAlpha: 0.45, threat: 0.18 },
        { openness: 0.72, haze: 0.34, energy: 0.48, density: 0.5, landmarkAlpha: 0.68, threat: 0.42 },
        { openness: 0.42, haze: 0.46, energy: 0.68, density: 0.75, landmarkAlpha: 0.9, threat: 0.82 },
      ],
      glass_canyon: [
        { openness: 0.44, haze: 0.42, energy: 0.48, density: 0.54, landmarkAlpha: 0.68, threat: 0.26 },
        { openness: 0.2, haze: 0.58, energy: 0.66, density: 0.76, landmarkAlpha: 0.86, threat: 0.54 },
        { openness: 0.16, haze: 0.72, energy: 0.84, density: 0.94, landmarkAlpha: 1, threat: 0.84 },
      ],
      verdant_monolith: [
        { openness: 0.5, haze: 0.36, energy: 0.34, density: 0.52, landmarkAlpha: 0.54, threat: 0.14 },
        { openness: 0.34, haze: 0.5, energy: 0.5, density: 0.72, landmarkAlpha: 0.74, threat: 0.34 },
        { openness: 0.24, haze: 0.66, energy: 0.72, density: 0.9, landmarkAlpha: 0.96, threat: 0.74 },
      ],
      nebula_graveyard: [
        { openness: 0.62, haze: 0.54, energy: 0.4, density: 0.66, landmarkAlpha: 0.58, threat: 0.24 },
        { openness: 0.44, haze: 0.66, energy: 0.58, density: 0.82, landmarkAlpha: 0.8, threat: 0.48 },
        { openness: 0.3, haze: 0.82, energy: 0.84, density: 0.98, landmarkAlpha: 1, threat: 0.9 },
      ],
      magma_hive: [
        { openness: 0.48, haze: 0.34, energy: 0.54, density: 0.44, landmarkAlpha: 0.56, threat: 0.28 },
        { openness: 0.36, haze: 0.48, energy: 0.74, density: 0.64, landmarkAlpha: 0.78, threat: 0.52 },
        { openness: 0.26, haze: 0.64, energy: 0.96, density: 0.82, landmarkAlpha: 0.98, threat: 0.88 },
      ],
      citadel_run: [
        { openness: 0.34, haze: 0.22, energy: 0.38, density: 0.5, landmarkAlpha: 0.72, threat: 0.34 },
        { openness: 0.2, haze: 0.34, energy: 0.62, density: 0.72, landmarkAlpha: 0.9, threat: 0.72 },
        { openness: 0.12, haze: 0.46, energy: 0.86, density: 0.9, landmarkAlpha: 1, threat: 1 },
      ],
    };
    const missionStages = stages[this.missionId] ?? stages.border_orbit;
    if (progress <= 0.5) {
      return blend(missionStages[0], missionStages[1], progress / 0.5);
    }
    return blend(missionStages[1], missionStages[2], (progress - 0.5) / 0.5);
  }

  private getAmbientTheme() {
    const themes: Record<string, {
      nebulaColors: number[];
      planetColors: number[];
      glowColors: number[];
      asteroidColors: number[];
      keepDenseNebula: boolean;
      nebulaCount: number;
      celestialCount: number;
      asteroidCount: number;
      cometCount: number;
      rayCount: number;
      bandCount: number;
      gradeTop: number;
      gradeBottom: number;
      horizonColor: number;
      vignetteColor: number;
    }> = {
      border_orbit: {
        nebulaColors: [0x223863, 0x2c265d, 0x304885],
        planetColors: [0x5b84d6, 0xa8bfd8, 0x6f74b9],
        glowColors: [0x88b6ff, 0xc4d4ff],
        asteroidColors: [0x6e7486, 0x4e576d, 0x8a7468],
        keepDenseNebula: false,
        nebulaCount: 3,
        celestialCount: 2,
        asteroidCount: 16,
        cometCount: 1,
        rayCount: 2,
        bandCount: 2,
        gradeTop: 0x08111e,
        gradeBottom: 0x120d20,
        horizonColor: 0x294f88,
        vignetteColor: 0x04070d,
      },
      glass_canyon: {
        nebulaColors: [0x1c5c8f, 0x2e86c1, 0x4aa0dd],
        planetColors: [0x87d7ff, 0x5f8ee5, 0xaee8ff],
        glowColors: [0x8ae8ff, 0x63a4ff],
        asteroidColors: [0x5d7488, 0x7f8fa5, 0x8db4d6],
        keepDenseNebula: true,
        nebulaCount: 6,
        celestialCount: 0,
        asteroidCount: 8,
        cometCount: 1,
        rayCount: 7,
        bandCount: 5,
        gradeTop: 0x071822,
        gradeBottom: 0x0f2744,
        horizonColor: 0x4ba9f1,
        vignetteColor: 0x040d14,
      },
      verdant_monolith: {
        nebulaColors: [0x0f4421, 0x20663d, 0x2b8f57],
        planetColors: [0x66c97f, 0xa4e4bf, 0x5ca892],
        glowColors: [0x93ffc8, 0x63d48a],
        asteroidColors: [0x556f5b, 0x6b7d57, 0x708f72],
        keepDenseNebula: true,
        nebulaCount: 6,
        celestialCount: 1,
        asteroidCount: 4,
        cometCount: 0,
        rayCount: 3,
        bandCount: 6,
        gradeTop: 0x05140c,
        gradeBottom: 0x10251a,
        horizonColor: 0x43bb73,
        vignetteColor: 0x030805,
      },
      nebula_graveyard: {
        nebulaColors: [0x4b1d64, 0x733095, 0x8b4cc2],
        planetColors: [0xa186ff, 0x6e78d6, 0xd3beff],
        glowColors: [0xd19dff, 0x8ab2ff],
        asteroidColors: [0x665a76, 0x7d677a, 0x90707d],
        keepDenseNebula: true,
        nebulaCount: 10,
        celestialCount: 2,
        asteroidCount: 28,
        cometCount: 3,
        rayCount: 8,
        bandCount: 5,
        gradeTop: 0x13081f,
        gradeBottom: 0x1f0f2f,
        horizonColor: 0xa54cff,
        vignetteColor: 0x06030b,
      },
      magma_hive: {
        nebulaColors: [0x582014, 0x7a2418, 0x8e4418],
        planetColors: [0xff874a, 0xd66941, 0xffc46c],
        glowColors: [0xff8b52, 0xffcb74],
        asteroidColors: [0x6a5249, 0x8d624f, 0x50433a],
        keepDenseNebula: false,
        nebulaCount: 4,
        celestialCount: 1,
        asteroidCount: 6,
        cometCount: 1,
        rayCount: 3,
        bandCount: 4,
        gradeTop: 0x190b08,
        gradeBottom: 0x2d120b,
        horizonColor: 0xff7a35,
        vignetteColor: 0x090403,
      },
      citadel_run: {
        nebulaColors: [0x34163f, 0x55245e, 0x69366f],
        planetColors: [0xffaa88, 0xb38ad1, 0xd6a0a8],
        glowColors: [0xffb695, 0xff8d73],
        asteroidColors: [0x7c6570, 0x8a6c61, 0x5a4d59],
        keepDenseNebula: false,
        nebulaCount: 2,
        celestialCount: 1,
        asteroidCount: 2,
        cometCount: 0,
        rayCount: 2,
        bandCount: 3,
        gradeTop: 0x120812,
        gradeBottom: 0x24111e,
        horizonColor: 0xff8f74,
        vignetteColor: 0x060408,
      },
    };

    return themes[this.missionId] ?? themes.border_orbit;
  }

  private spawnPickup(x: number, y: number) {
    const pool = this.pickups.get(x, y, "pickup_salvage") as Pickup;
    if (!pool) {
      return;
    }

    const roll = Phaser.Math.Between(1, 100);
    const spec =
      roll <= 35
        ? pickupDefs.find((p) => p.id === "salvage_small")
        : roll <= 60
        ? pickupDefs.find((p) => p.id === "shield_cell")
        : roll <= 80
        ? pickupDefs.find((p) => p.id === "health_small")
        : roll <= 90
        ? pickupDefs.find((p) => p.id === "boost_orb")
        : roll <= 97
        ? pickupDefs.find((p) => p.id === "score_star")
        : pickupDefs.find((p) => p.id === "support_charge");

    if (!spec) {
      return;
    }

    pool.initialize(spec);
  }

  private collectPickup(pickup: Pickup) {
    this.synthAudio.play("pickup");
    const pickupColors: Record<string, string> = {
      hull: "#ff4444",
      shield: "#4488ff",
      boost: "#ffcc00",
      support: "#44ff44",
      salvage: "#ffd700",
      score: "#ffffff",
    };
    const kind = pickup.spec.kind;
    const value = pickup.spec.value;
    const label = kind === "salvage" ? `+${value} SALVAGE` : kind === "score" ? `+${value} SCORE` : `+${value} ${kind.toUpperCase()}`;
    this.fxSystem.spawnPickupText(pickup.x, pickup.y, label, pickupColors[kind] ?? "#ffffff");

    switch (kind) {
      case "hull":
        this.player.healHull(value);
        break;
      case "shield":
        this.player.boostShield(value);
        break;
      case "boost":
        this.player.refillBoost(value);
        break;
      case "salvage":
        this.saveService.addSalvage(value);
        break;
      case "support":
        this.player.reduceSupportCooldown(value);
        break;
      case "score":
        this.score += value;
        break;
      default:
        break;
    }
  }

  private spawnBoss(bossId: string, x: number, y: number) {
    if (this.boss?.active) {
      return;
    }
    const bossDef = bossDefs[bossId];
    if (!bossDef) {
      return;
    }

    // Boss enters from off-screen above
    const cam = this.cameras.main;
    const entryY = cam.scrollY - 100;
    this.boss = new Boss(this, x, entryY);
    this.boss.initialize(bossDef);
    this.bindBossFx(this.boss);
    // Invulnerable during entry
    this.boss.setActive(false);

    // Tween boss into position over 1500ms
    this.tweens.add({
      targets: this.boss,
      y: y,
      duration: 1500,
      ease: "Power2",
      onComplete: () => {
        if (this.boss) {
          this.boss.setActive(true);
        }
      },
    });
    this.boss.on("bossattack", (attack: { phase: number; angle: number }) => {
      const bx = this.boss?.x ?? x;
      const by = this.boss?.y ?? y;

      if (attack.phase === 1) {
        // Phase 1: Fan volley of 5 flak shots
        const shots = 5;
        for (let i = 0; i < shots; i++) {
          const spread = Phaser.Math.DegToRad(-20 + (40 / Math.max(1, shots - 1)) * i);
          this.projectileManager.fire({ id: "e_boss_flak", x: bx, y: by, angle: attack.angle + spread, source: "enemy" });
        }
      } else if (attack.phase === 2) {
        // Phase 2: Alternate between homing missiles and wide spread
        const attackType = Math.random() > 0.5 ? "homing" : "spread";
        if (attackType === "homing") {
          for (let i = 0; i < 3; i++) {
            this.time.delayedCall(i * 150, () => {
              const shot = this.projectileManager.fire({ id: "e_boss_homing", x: bx, y: by, angle: attack.angle + Phaser.Math.FloatBetween(-0.3, 0.3), source: "enemy" });
              if (shot) shot.target = this.player;
            });
          }
        } else {
          const shots = 7;
          for (let i = 0; i < shots; i++) {
            const spread = Phaser.Math.DegToRad(-35 + (70 / Math.max(1, shots - 1)) * i);
            this.projectileManager.fire({ id: "e_boss_flak", x: bx, y: by, angle: attack.angle + spread, source: "enemy" });
          }
          // Plus a lance down the middle
          this.projectileManager.fire({ id: "e_boss_lance", x: bx, y: by, angle: attack.angle, source: "enemy" });
        }
      } else {
        // Phase 3: Spiral pattern + rain
        const spiralShots = 12;
        const spiralBase = this.time.now * 0.003; // rotating base angle
        for (let i = 0; i < spiralShots; i++) {
          const spiralAngle = spiralBase + (Math.PI * 2 / spiralShots) * i;
          this.projectileManager.fire({ id: "e_spiral_orb", x: bx, y: by, angle: spiralAngle, source: "enemy" });
        }
        // Plus 2 homing shots
        for (let i = 0; i < 2; i++) {
          this.time.delayedCall(i * 200, () => {
            const shot = this.projectileManager.fire({ id: "e_boss_homing", x: bx, y: by, angle: attack.angle, source: "enemy" });
            if (shot) shot.target = this.player;
          });
        }
      }
    });
    this.boss.on("weakpointdestroyed", () => {
      this.fxSystem.spawnEffect("explosion", this.boss?.x ?? x, this.boss?.y ?? y);
      this.fxSystem.spawnWeakpointBurst(this.boss?.x ?? x, this.boss?.y ?? y);
    });

    // --- Unique boss ability handlers ---
    this.boss.on("spawnfighters", (data: { x: number; y: number; count: number; enemyId: string }) => {
      for (let i = 0; i < data.count; i++) {
        const sx = data.x + Phaser.Math.FloatBetween(-60, 60);
        const sy = data.y + Phaser.Math.FloatBetween(-20, 20);
        const spawned = this.spawnSystem.spawnEnemy(data.enemyId, sx, sy);
        if (spawned) {
          spawned.setFormationIndex(i);
          this.enemies.add(spawned);
        }
      }
    });

    this.boss.on("burrowcharge", (data: { x: number; y: number }) => {
      // Fire a burst of projectiles at the charge destination
      for (let i = 0; i < 8; i++) {
        const angle = (Math.PI * 2 / 8) * i;
        this.projectileManager.fire({ id: "e_boss_flak", x: data.x, y: data.y, angle, source: "enemy" });
      }
      this.cameras.main.shake(100, 0.004);
    });

    this.boss.on("flametrail", (data: { x: number; y: number }) => {
      // Drop 5 flame globs in a spread
      for (let i = 0; i < 5; i++) {
        const angle = Math.PI / 2 + Phaser.Math.FloatBetween(-0.6, 0.6);
        this.projectileManager.fire({ id: "e_flame_glob", x: data.x + (i - 2) * 20, y: data.y, angle, source: "enemy" });
      }
    });
  }

  private updateBoss(time: number) {
    if (!this.boss || !this.boss.active) {
      return;
    }

    // Keep boss pinned at top 18% of camera viewport
    const cam = this.cameras.main;
    this.boss.y = cam.scrollY + cam.height * 0.18;

    const transitioned = this.boss.updatePattern(time, this.player);
    if (transitioned) {
      this.projectileManager.clearEnemyProjectiles();
      this.cameras.main.shake(this.boss.phase === 2 ? 180 : 220, this.boss.phase === 2 ? 0.005 : 0.007);
      this.fxSystem.playBossPhaseTransition(this.boss.x, this.boss.y, this.boss.phase);
      this.fxSystem.spawnDebrisBurst(this.boss.x, this.boss.y, this.boss.phase === 2 ? 10 : 16, this.boss.phase === 2 ? 0xffcc66 : 0xff6644, true);
      this.synthAudio.play("boss_phase");
    }

    // Render weak point indicators
    this.fxSystem.renderBossWeakPoints(this.boss.x, this.boss.y, this.boss.weakPoints, this.boss.displayWidth);

    if (this.boss.hull <= 0) {
      this.missionDirector.markBossDefeated();
      const bx = this.boss.x;
      const by = this.boss.y;
      const bw = this.boss.displayWidth;
      const bh = this.boss.displayHeight;
      this.fxSystem.spawnBossDeathSequence(bx, by, bw, bh);
      this.synthAudio.play("explosion_large");
      this.fxSystem.hitStop(120, 0.03);

      // Hide boss sprite during hull breakapart phase (after 1800ms)
      const dyingBoss = this.boss;
      dyingBoss.setActive(false);
      this.time.delayedCall(1800, () => {
        dyingBoss.setVisible(false);
      });
      // Destroy boss after death sequence completes
      this.time.delayedCall(this.fxSystem.bossDeathDurationMs, () => {
        if (dyingBoss && dyingBoss.scene) {
          dyingBoss.destroy();
        }
      });
      this.boss = null;
    }
  }

  private updateDroneTurret(time: number) {
    if (!this.droneTurret || time < this.droneFireAt) {
      return;
    }

    const target = this.getNearestEnemy(this.droneTurret.x, this.droneTurret.y);
    if (!target) {
      this.droneFireAt = time + 180;
      return;
    }

    const angle = Phaser.Math.Angle.Between(this.droneTurret.x, this.droneTurret.y, target.x, target.y);
    this.projectileManager.fire({
      id: "p_drone_bolt",
      x: this.droneTurret.x,
      y: this.droneTurret.y,
      angle,
      source: "player",
    });
    this.droneFireAt = time + 180;
  }

  private applyEngineerBuff(x: number, y: number, radius: number) {
    let buffed = 0;
    this.enemies.children.each((entry) => {
      const enemy = entry as EnemyShip;
      if (!enemy.active || buffed >= 4) return;
      if (Phaser.Math.Distance.Between(x, y, enemy.x, enemy.y) <= radius) {
        buffed++;
        enemy.speedMultiplier = 1.2;
        enemy.fireRateMultiplier = 1.15;
        // Visual feedback: brief green tint
        enemy.setTint(0x88ff88);
        this.time.delayedCall(3000, () => {
          if (enemy.active) {
            enemy.speedMultiplier = 1;
            enemy.fireRateMultiplier = 1;
            enemy.setTint(0xffffff);
          }
        });
      }
    });
    // Enhanced visual pulse via FXSystem
    this.fxSystem.renderEngineerPulse(x, y, radius);
  }

  spawnMine(x: number, y: number) {
    const mine = new Mine(this, x, y);
    mine.arm(2200);
    this.activeMines.push(mine);
  }

  private updateMines(time: number) {
    for (let i = this.activeMines.length - 1; i >= 0; i--) {
      const mine = this.activeMines[i];
      if (!mine.active) {
        this.activeMines.splice(i, 1);
        continue;
      }
      const detonated = mine.updateMine(time);
      if (detonated) {
        // Radial burst: 6 shards in a ring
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
    }
  }

  private getNearestEnemy(x: number, y: number): EnemyShip | null {
    let nearest: EnemyShip | null = null;
    let bestDist = Number.POSITIVE_INFINITY;
    this.enemies.children.each((entry) => {
      const enemy = entry as EnemyShip;
      if (!enemy.active) {
        return;
      }
      const dist = Phaser.Math.Distance.Between(x, y, enemy.x, enemy.y);
      if (dist < bestDist) {
        bestDist = dist;
        nearest = enemy;
      }
    });
    return nearest;
  }

  private detectZoneObjectives() {
    const map = placeholderMaps[this.missionId];
    const cam = this.cameras.main;
    const camTop = cam.scrollY;
    const camBottom = cam.scrollY + cam.height;
    map.zones.forEach((zone) => {
      // Zone is reached when camera viewport overlaps with it
      if (camBottom >= zone.y && camTop <= zone.y + zone.height) {
        this.missionDirector.markZoneReached(zone.id);
      }
    });
  }

  /**
   * Sweep-based collision detection for projectiles.
   * At low FPS, projectiles can tunnel through enemies between physics steps.
   * This checks the line segment from the projectile's previous position to
   * its current position for intersections with enemy hitboxes.
   */
  private sweepProjectileCollisions(deltaMs: number) {
    const dt = deltaMs / 1000;
    const hitRadius = 40;

    for (const proj of this.projectileManager.activeProjectiles) {
      if (!proj.alive) continue;

      const body = proj.sprite.body as Phaser.Physics.Arcade.Body;
      const cx = proj.sprite.x;
      const cy = proj.sprite.y;
      // Previous position = current - velocity * dt
      const px = cx - body.velocity.x * dt;
      const py = cy - body.velocity.y * dt;

      if (proj.source === "player") {
        this.enemies.children.each((entry) => {
          const enemy = entry as EnemyShip;
          if (!enemy.active || !proj.alive) return;
          if (this.lineCircleIntersect(px, py, cx, cy, enemy.x, enemy.y, hitRadius)) {
            this.fxSystem.spawnHitSpark(enemy.x, enemy.y);
            this.fxSystem.spawnDamageNumber(enemy.x, enemy.y, proj.damage, proj.damage >= 20);
            const dead = this.combatSystem.damageActor(enemy, "player", proj.damage);
            proj.pierce -= 1;
            if (proj.pierce < 0) {
              this.projectileManager.recycle(proj);
            }
            if (dead) {
              this.spawnPickup(enemy.x, enemy.y);
              this.fxSystem.spawnExplosionForEnemy(enemy.x, enemy.y, enemy.definition?.ai ?? "needle");
            }
          }
        });
      } else {
        // Enemy projectile vs player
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

  /** Check if a line segment (x1,y1)-(x2,y2) intersects a circle at (cx,cy) with radius r. */
  private lineCircleIntersect(x1: number, y1: number, x2: number, y2: number, cx: number, cy: number, r: number): boolean {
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

  private finishMission() {
    const mission = this.missionDirector.getCurrentMission();
    if (!mission) {
      this.scene.start("MainMenu");
      return;
    }

    const stats = this.combatSystem.getStats();
    const optionalCompleted = this.missionDirector.getObjectives().filter((obj) => obj.optional).every((obj) => obj.completed);
    const rank = stats.rank;
    const salvageEarned = mission.clearReward + (optionalCompleted ? mission.optionalReward : 0) + RANK_BONUS_SALVAGE[rank];
    const shotsFired = stats.shotCount;
    const accuracy = shotsFired > 0 ? (stats.hitCount / shotsFired) * 100 : 0;

    const result: MissionResult = {
      missionId: mission.id,
      score: stats.score,
      kills: stats.kills,
      damageTaken: stats.damageTaken,
      rank,
      optionalCompleted,
      salvageEarned,
      shotsFired,
      accuracy,
      maxCombo: stats.maxCombo,
    };

    this.saveService.addSalvage(salvageEarned);
    this.saveService.recordMissionClear(mission.id, result.score, result.rank);
    GameSession.lastResult = result;

    this.synthAudio.stopMusic();
    this.cameras.main.fadeOut(600, 0, 0, 0);
    this.cameras.main.once("camerafadeoutcomplete", () => {
      this.scene.start("Results");
    });
  }
}
