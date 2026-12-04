import Phaser from "phaser";
import dronesData from "../../data/drones.json";
import { placeholderMaps } from "../../data/maps/placeholderMaps";
import { AUTO_SCROLL_SPEED, COMBO_THRESHOLDS, CORRIDOR_HEIGHT, DEPTH, RANK_BONUS_SALVAGE, SPEED_REF_WIDTH } from "../config/constants";
import { EnemyShip } from "../entities/enemies/EnemyShip";
import { Drone } from "../entities/player/Drone";
import { PlaySession } from "../systems/PlaySession";
import { EnvironmentRenderer } from "../systems/EnvironmentRenderer";
import { GridFormation } from "../systems/GridFormation";
import { GameSession } from "../systems/GameSession";
import { MissionDirector } from "../systems/MissionDirector";
import { DialoguePanel } from "../ui/DialoguePanel";
import { MissionBanner } from "../ui/MissionBanner";
import { DroneDefinition, MissionResult } from "../utils/types";

/** Spawn-point X values in map data use a 480px reference width; scale to actual screen. */
const MAP_REF_WIDTH = 480;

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
  private missionId: string = GameSession.selectedMissionId;

  private play!: PlaySession;
  private missionDirector!: MissionDirector;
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

  private droneTurret: Phaser.GameObjects.Image | null = null;
  private droneFireAt = 0;
  private persistentDrones: Drone[] = [];
  private missionTitle = "";

  private get player() { return this.play.player; }
  private get inputService() { return this.play.inputService; }
  private get combatSystem() { return this.play.combatSystem; }
  private get projectileManager() { return this.play.projectileManager; }
  private get spawnSystem() { return this.play.spawnSystem; }
  private get saveService() { return this.play.saveService; }
  private get synthAudio() { return this.play.synthAudio; }
  private get uiBuilder() { return this.play.uiBuilder; }
  private get fxSystem() { return this.play.fxSystem; }
  private get enemies() { return this.play.enemies; }
  private get pickups() { return this.play.pickups; }
  private get boss() { return this.play.boss; }
  private get activeMines() { return this.play.activeMines; }
  private get activeGrid() { return this.play.activeGrid; }
  private set activeGrid(g: GridFormation | null) { this.play.activeGrid = g; }
  private get score() { return this.play.score; }
  private set score(v: number) { this.play.score = v; }
  private get comboKills() { return this.play.comboKills; }
  private set comboKills(v: number) { this.play.comboKills = v; }

  constructor() {
    super("Gameplay");
  }

  init(data: { missionId?: string }) {
    this.missionId = data?.missionId ?? GameSession.selectedMissionId;
  }

  create() {
    this.cameras.main.fadeIn(500, 0, 0, 0);
    this.play = new PlaySession({
      scene: this,
      missionId: this.missionId,
      clampMode: "viewport",
      bossMode: "campaign",
    });
    this.play.init();

    const save = this.saveService.load();
    this.missionDirector = new MissionDirector(this);
    this.play.setBossDefeatCallback(() => this.missionDirector.markBossDefeated());
    this.missionBanner = new MissionBanner(this);
    this.dialoguePanel = new DialoguePanel(this);

    const speedScale = Math.max(1, this.scale.width / SPEED_REF_WIDTH);
    this.scrollSpeed = AUTO_SCROLL_SPEED * speedScale;

    this.createMissionVisuals();

    this.play.wireEvents({
      onPlayerDeath: () => {
        this.fxSystem.playPlayerDeath(this.player.x, this.player.y, () => {
          this.synthAudio.stopMusic();
          this.scene.start("MainMenu");
        });
      },
      onKill: (enemy) => {
        if (enemy.definition?.type !== "boss") {
          const enemyId = enemy.definition?.id;
          const destroyObjective = this.missionDirector
            .getObjectives()
            .find((obj) => obj.type === "kill_group" && !obj.completed && obj.raw.target === enemyId);
          if (destroyObjective) {
            this.missionDirector.incrementObjective(destroyObjective.id, 1);
          }
        }
        const killComboTier = 1 + COMBO_THRESHOLDS.filter((threshold) => this.comboKills >= threshold).length - 1;
        const killPoints = enemy.definition?.type === "boss" ? 2000 : (enemy.definition?.score ?? 100);
        const totalPoints = killPoints * killComboTier;
        const scoreColor = killComboTier >= 3 ? "#ffdd44" : killComboTier >= 2 ? "#88ffcc" : "#cccccc";
        this.fxSystem.spawnPickupText(enemy.x, enemy.y - 12, `+${totalPoints}`, scoreColor);

        this.time.delayedCall(100, () => {
          const aliveCount = this.enemies.getChildren().filter((e) => (e as EnemyShip).active).length;
          if (aliveCount <= 0) {
            this.missionDirector.notifyWaveCleared();
          }
        });
        if (enemy.definition?.ai === "sniper") {
          this.fxSystem.spawnArmorScrape(enemy.x, enemy.y);
        }
      },
      onDroneDrop: (pos) => {
        if (this.droneTurret) {
          this.droneTurret.destroy();
        }
        this.droneTurret = this.add.image(pos.x, pos.y, "support_drone_sprite").setScale(0.8).setDepth(DEPTH.ENEMY);
        this.droneFireAt = this.time.now + 180;
        this.time.delayedCall(8000, () => {
          this.droneTurret?.destroy();
          this.droneTurret = null;
        });
      },
    });

    this.missionDirector.on("missionstart", (mission: { displayName: string }) => {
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

      // Create Space Invaders grid formation for non-turret waves
      const gridEnemies = spawned.filter((e) => e.definition?.ai !== "turret");
      if (gridEnemies.length >= 2) {
        // Wide grid like Space Invaders: prefer 8-10 columns, at least 5
        const cols = Math.min(gridEnemies.length, Math.max(5, Math.min(10, Math.ceil(gridEnemies.length / 4))));
        const grid = new GridFormation(this);
        const slots = GridFormation.assignGrid(gridEnemies, cols);
        gridEnemies.forEach((enemy, i) => {
          grid.addMember(enemy, slots[i].row, slots[i].col);
        });
        this.activeGrid = grid;
      }

      // Assign formation indices and wire mine-drop events
      spawned.forEach((enemy, index) => {
        enemy.setFormationIndex(index);
        this.play.bindEnemyFx(enemy);
        if (enemy.definition?.ai === "bomber") {
          enemy.on("dropmine", (pos: { x: number; y: number }) => {
            this.play.spawnMine(pos.x, pos.y);
          });
        }
        if (enemy.definition?.ai === "engineer") {
          enemy.on("supportpulse", (pulse: { x: number; y: number; radius: number }) => {
            this.play.applyEngineerBuff(pulse.x, pulse.y, pulse.radius);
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
        this.play.spawnBoss(bossId, bx, by);
      });
    });

    this.missionDirector.on("missioncomplete", () => this.finishMission());

    this.play.wireCollisions();

    const map = placeholderMaps[this.missionId];
    const spawn = map.spawnPoints[map.id === "border_orbit" ? "spawn_start" : "spawn_entry"] ?? map.spawnPoints.spawn_start;
    const xScale = this.scale.width / MAP_REF_WIDTH;
    this.player.setPosition(spawn.x * xScale, spawn.y);

    // Start camera at the bottom of the corridor (player start area)
    const cam = this.cameras.main;
    cam.scrollX = 0;
    cam.scrollY = spawn.y - cam.height * 0.8;
    this.initialCameraScrollY = Math.max(1, cam.scrollY);

    // Spawn persistent drone wingmen based on equipped drones
    this.persistentDrones = [];
    const equippedDroneIds = save.campaign.equippedDroneIds ?? [];
    const droneDefs = (dronesData as { drones: DroneDefinition[] }).drones ?? [];
    equippedDroneIds.forEach((droneId: string, index: number) => {
      const droneDef = droneDefs.find((d: DroneDefinition) => d.id === droneId);
      if (droneDef) {
        const drone = new Drone(this, this.player, droneDef, index);
        this.persistentDrones.push(drone);
      }
    });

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
      const driftX = Math.sin(time * 0.00008 * layer.driftX + i * 0.9) * (12 + i * 6) * (0.65 + backdropState.energy * 0.8);
      const pulse = 1 + Math.sin(time * 0.00005 * layer.pulse + i) * (0.008 + backdropState.energy * 0.008);
      layer.image.setPosition(layer.baseX + driftX, layer.baseY);
      layer.image.setScale(layer.baseScaleX * pulse, layer.baseScaleY * pulse);
      // Scroll tilePosition for endless vertical parallax
      const tile = layer.image as unknown as Phaser.GameObjects.TileSprite;
      if (tile.tilePositionY !== undefined) {
        tile.tilePositionY -= layer.driftY * delta * 0.06;
      }
      layer.image.setAlpha(layer.alpha * (0.72 + backdropState.density * 0.4 + 0.08 * Math.sin(time * 0.0001 + i * 0.5)));
    }

    // --- Update mission environment terrain ---
    this.envRenderer.update(time);

    const frameAlive = this.play.updateFrame(
      time,
      delta,
      {
        missionTitle: this.missionTitle,
        objectives: this.missionDirector.getObjectives(),
      },
      {
        skipPauseCheck: true,
        sweepProjectiles: true,
        rawDelta,
      },
    );
    if (!frameAlive) {
      return;
    }

    this.updateDroneTurret(time);
    this.updatePersistentDrones(time, delta);
    this.renderAmbientLighting(time);

    this.missionDirector.update(time);
    this.detectZoneObjectives();
  }

  private updatePersistentDrones(time: number, deltaMs: number) {
    if (this.persistentDrones.length === 0) return;
    // Find nearest active enemy for targeting
    let nearestEnemy: EnemyShip | undefined;
    let nearestDist = Infinity;
    this.enemies.children.each((entry) => {
      const enemy = entry as EnemyShip;
      if (!enemy.active) return true;
      const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, enemy.x, enemy.y);
      if (dist < nearestDist) {
        nearestDist = dist;
        nearestEnemy = enemy;
      }
      return true;
    });
    for (const drone of this.persistentDrones) {
      drone.update(time, deltaMs, this.projectileManager, nearestEnemy);
    }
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

    // --- Mission-specific parallax background layers (primary visual) ---
    this.parallaxLayers = [];
    const mission = this.missionDirector.getCurrentMission();
    const parallaxKeys = mission?.parallaxKeys ?? [
      `bg_${this.missionId}_far`,
      `bg_${this.missionId}_mid`,
      `bg_${this.missionId}_near`,
    ];
    // Far layer is the hero background, mid adds depth, near adds foreground detail
    // Per-mission alpha overrides: some levels have better tiling assets than others
    const missionAlphaOverrides: Record<string, [number, number, number]> = {
      border_orbit:     [0.85, 0.30, 0.18],
      glass_canyon:     [0.80, 0.30, 0.18],
      verdant_monolith: [0.88, 0.40, 0.28],
      nebula_graveyard: [0.80, 0.30, 0.15],
      magma_hive:       [0.82, 0.28, 0.15],
      citadel_run:      [0.85, 0.25, 0.18],
    };
    const plateAlphas = missionAlphaOverrides[this.missionId] ?? [0.82, 0.35, 0.20];
    const plateDepths = [0.3, 0.6, 1.05];
    const plateScrollSpeeds = [0.15, 0.35, 0.65];
    // NORMAL blend for all layers — SCREEN causes white blowout on transparent assets
    const plateBlendModes = [
      Phaser.BlendModes.NORMAL,
      Phaser.BlendModes.NORMAL,
      Phaser.BlendModes.NORMAL,
    ];

    parallaxKeys.forEach((key, i) => {
      if (this.textures.exists(key)) {
        const source = this.textures.get(key).getSourceImage() as HTMLImageElement;
        const scaleX = (viewW * 1.05) / source.width;
        const scaleY = scaleX;
        const tileSprite = this.add.tileSprite(
          viewW * 0.5,
          viewH * 0.5,
          source.width,
          source.height * 3,
          key
        );
        tileSprite.setScrollFactor(0);
        tileSprite.setDepth(plateDepths[i] ?? 0.5);
        tileSprite.setBlendMode(plateBlendModes[i] ?? Phaser.BlendModes.NORMAL);
        tileSprite.setAlpha(plateAlphas[i] ?? 0.4);
        tileSprite.setScale(scaleX, scaleY);
        this.parallaxLayers.push({
          image: tileSprite as unknown as Phaser.GameObjects.Image,
          baseScaleX: scaleX,
          baseScaleY: scaleY,
          driftX: 0.5 + i * 0.15,
          driftY: plateScrollSpeeds[i] ?? 0.3,
          pulse: 0.6 + i * 0.15,
          baseX: viewW * 0.5,
          baseY: viewH * 0.5,
          alpha: plateAlphas[i] ?? 0.4,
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

  private getNearestEnemy(x: number, y: number): EnemyShip | null {
    let nearest: EnemyShip | null = null;
    let bestDist = Number.POSITIVE_INFINITY;
    this.enemies.children.each((entry) => {
      const enemy = entry as EnemyShip;
      if (!enemy.active) {
        return true;
      }
      const dist = Phaser.Math.Distance.Between(x, y, enemy.x, enemy.y);
      if (dist < bestDist) {
        bestDist = dist;
        nearest = enemy;
      }
      return true;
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

  private finishMission() {
    const mission = this.missionDirector.getCurrentMission();
    if (!mission) {
      this.scene.start("MainMenu");
      return;
    }

    const stats = this.combatSystem.getStats();
    const optionalCompleted = this.missionDirector.getObjectives().filter((obj) => obj.optional).every((obj) => obj.completed);
    const rank = stats.rank;
    const baseSalvage = mission.clearReward + (optionalCompleted ? mission.optionalReward : 0) + RANK_BONUS_SALVAGE[rank];
    const salvageEarned = Math.floor(baseSalvage * this.combatSystem.difficultyMult.salvageReward);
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

    // Award XP and track career stats
    const xpEarned = Math.floor(stats.score * 0.1 + stats.kills * 5);
    this.saveService.update((s) => ({
      ...s,
      campaign: {
        ...s.campaign,
        xp: (s.campaign.xp ?? 0) + xpEarned,
        totalKills: (s.campaign.totalKills ?? 0) + stats.kills,
        totalMissionsCleared: (s.campaign.totalMissionsCleared ?? 0) + 1,
      },
    }));

    // Award bonus crystals for high ranks
    if (rank === "S") {
      this.saveService.update((s) => ({
        ...s,
        campaign: { ...s.campaign, crystals: (s.campaign.crystals ?? 0) + 10 },
      }));
    } else if (rank === "A") {
      this.saveService.update((s) => ({
        ...s,
        campaign: { ...s.campaign, crystals: (s.campaign.crystals ?? 0) + 5 },
      }));
    }

    GameSession.lastResult = result;

    this.synthAudio.stopMusic();
    this.cameras.main.fadeOut(600, 0, 0, 0);
    this.cameras.main.once("camerafadeoutcomplete", () => {
      this.scene.start("Results");
    });
  }
}
