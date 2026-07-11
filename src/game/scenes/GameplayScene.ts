import Phaser from "phaser";
import { PerspectiveProjector } from "../rail/PerspectiveProjector";
import { getRailMission, RailMission } from "../rail/RailCampaign";
import { EncounterFormation, EncounterHazard, getEncounterProfile } from "../rail/RailEncounters";
import { BossGeometry, getBossProfile } from "../rail/RailBosses";
import { getWingPerformance, wingJustBroke } from "../rail/WingPerformance";
import { AudioService } from "../systems/AudioService";
import { SaveService } from "../systems/SaveService";

interface RailTarget {
  id: number;
  kind: "fighter" | "ace" | "hazard" | "protected" | "beacon" | "boss" | "boss-part" | "shield-ring" | "gold-ring" | "laser-upgrade" | "bomb-pickup" | "wing-repair" | "checkpoint" | "objective-pickup";
  hazardKind?: EncounterHazard;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  speed: number;
  hp: number;
  maxHp: number;
  radius: number;
  score: number;
  phase: number;
  fireAt: number;
  display: Phaser.GameObjects.Image | Phaser.GameObjects.Arc | Phaser.GameObjects.Container;
  parentId?: number;
  rescuePilot?: string;
  offsetX?: number;
  offsetY?: number;
  objectiveDecoy?: boolean;
  /** All-range re-approaches after flying past the craft. Despawn after the limit. */
  passCount?: number;
}

interface EnemyShot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  display: Phaser.GameObjects.Arc;
}

interface Tracer {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  age: number;
  life: number;
  color: number;
  width: number;
}

interface StarStreak {
  x: number;
  y: number;
  length: number;
  alpha: number;
}

interface SquadPilot {
  name: string;
  color: string;
  health: number;
  slot: number;
  nextFireAt: number;
  craft?: Phaser.GameObjects.Image;
}

type CursorKeys = Phaser.Types.Input.Keyboard.CursorKeys;

export class GameplayScene extends Phaser.Scene {
  private readonly projector = new PerspectiveProjector(960, 540, 188, 300);
  private mission!: RailMission;
  private difficulty: "normal" | "expert" = "normal";
  private training = false;
  private trainingCueIndex = 0;
  private audio!: AudioService;
  private save!: SaveService;

  private background!: Phaser.GameObjects.Image;
  private tunnel!: Phaser.GameObjects.Graphics;
  private tracerLayer!: Phaser.GameObjects.Graphics;
  private reticleLayer!: Phaser.GameObjects.Graphics;
  private hudLayer!: Phaser.GameObjects.Graphics;
  private radarLayer!: Phaser.GameObjects.Graphics;
  private vignette!: Phaser.GameObjects.Graphics;
  private player!: Phaser.GameObjects.Image;

  private targets: RailTarget[] = [];
  private enemyShots: EnemyShot[] = [];
  private tracers: Tracer[] = [];
  private stars: StarStreak[] = [];
  private nextTargetId = 1;

  private cursors!: CursorKeys;
  private keyW!: Phaser.Input.Keyboard.Key;
  private keyA!: Phaser.Input.Keyboard.Key;
  private keyS!: Phaser.Input.Keyboard.Key;
  private keyD!: Phaser.Input.Keyboard.Key;
  private keyFire!: Phaser.Input.Keyboard.Key;
  private keyCharge!: Phaser.Input.Keyboard.Key;
  private keyBomb!: Phaser.Input.Keyboard.Key;
  private keyBoost!: Phaser.Input.Keyboard.Key;
  private keyBrake!: Phaser.Input.Keyboard.Key;
  private keyRollLeft!: Phaser.Input.Keyboard.Key;
  private keyRollRight!: Phaser.Input.Keyboard.Key;
  private keyUTurn!: Phaser.Input.Keyboard.Key;

  private aimX = 480;
  private aimY = 250;
  private shipX = 480;
  private shipY = 430;
  private pointerMoved = false;
  private routeDistance = 0;
  private missionDistance = 10_000;
  private missionElapsed = 0;
  private spawnAt = 0;
  private nextRadioAt = 5;
  private nextRescueAt = 18;
  private bossActive = false;
  private bossSpawned = false;
  private bossId = 0;
  private bossPhase = 1;
  private missionOver = false;

  private shield = 200;
  private maxShield = 200;
  private leftWing = 100;
  private rightWing = 100;
  private boost = 100;
  private bombs = 3;
  private laserLevel = 1;
  private lives = 3;
  private hits = 0;
  private score = 0;
  private combo = 0;
  private bestCombo = 0;
  private comboExpires = 0;
  private objectiveProgress = 0;
  private protectedIntegrity = 100;
  private lastShotAt = -1;
  private chargeStartedAt = 0;
  private chargeTargetId = 0;
  private wasCharging = false;
  private rollReadyAt = 0;
  private invulnerableUntil = 0;
  private lowHealthWarned = false;
  private arenaYaw = 0;
  private uTurnReadyAt = 0;
  private goldRings = 0;
  private checkpointSpawned = false;
  private checkpointDistance = 0;
  private encounterBeatIndex = 0;

  private shieldText!: Phaser.GameObjects.Text;
  private scoreText!: Phaser.GameObjects.Text;
  private missionText!: Phaser.GameObjects.Text;
  private weaponText!: Phaser.GameObjects.Text;
  private bossText!: Phaser.GameObjects.Text;
  private bossBar!: Phaser.GameObjects.Rectangle;
  private boostBar!: Phaser.GameObjects.Rectangle;
  private shieldBar!: Phaser.GameObjects.Rectangle;
  private radioPanel!: Phaser.GameObjects.Container;
  private radioName!: Phaser.GameObjects.Text;
  private radioCopy!: Phaser.GameObjects.Text;
  private radioPortrait!: Phaser.GameObjects.Image;
  private squadText!: Phaser.GameObjects.Text;
  private objectiveText!: Phaser.GameObjects.Text;

  private squad: SquadPilot[] = [
    { name: "KITE", color: "#f3c969", health: 100, slot: 0, nextFireAt: 0 },
    { name: "MICA", color: "#55e8ff", health: 100, slot: 1, nextFireAt: 0 },
    { name: "BRAMBLE", color: "#72ef9d", health: 100, slot: 2, nextFireAt: 0 },
  ];

  constructor() {
    super("Gameplay");
  }

  create(data?: { missionId?: string; training?: boolean }): void {
    this.resetRuntime();
    const settingsData = (this.scene.settings.data as { missionId?: string; training?: boolean } | undefined) ?? data;
    this.mission = getRailMission(settingsData?.missionId);
    this.training = settingsData?.training === true;
    this.difficulty = this.game.registry.get("difficulty") === "expert" ? "expert" : "normal";
    this.configureVehicle();
    if (this.mission.objectiveType === "rescue") this.nextRescueAt = 10;
    if (this.training) {
      this.nextRadioAt = Number.POSITIVE_INFINITY;
      this.nextRescueAt = Number.POSITIVE_INFINITY;
    }
    this.game.registry.set("currentMissionId", this.mission.id);
    this.missionDistance = (this.training ? 34 : this.mission.durationSeconds) * 160;
    this.audio = this.game.registry.get("audioService") ?? new AudioService(this);
    this.save = this.game.registry.get("saveService") ?? new SaveService();
    this.laserLevel = this.training ? 1 : this.save.getCampaignLaserLevel();
    this.audio.playMusic(this.mission.musicKey);

    this.createWorld();
    if (this.mission.objectiveType === "protect") this.spawnProtectedObjective();
    this.createPlayer();
    this.createSquadron();
    this.createHud();
    this.createInput();
    this.showMissionIntro();

    (window as unknown as { __SF?: unknown }).__SF = {
      getMode: () => this.mission.mode,
      getMission: () => this.mission.id,
      getPlayer: () => {
        const wing = getWingPerformance(this.leftWing, this.rightWing);
        return { x: this.shipX, y: this.shipY, shield: this.shield, maxShield: this.maxShield, boost: this.boost, vehicle: this.mission.vehicle, texture: this.player.texture.key, difficulty: this.difficulty, leftWing: this.leftWing, rightWing: this.rightWing, handling: wing.handling, laserBarrels: wing.barrelOffsets.length };
      },
      getTargets: () => this.targets.map((target) => ({ id: target.id, kind: target.kind, hazardKind: target.hazardKind, rescuePilot: target.rescuePilot, objectiveDecoy: target.objectiveDecoy, x: target.x, y: target.y, z: target.z, hp: target.hp, maxHp: target.maxHp, screen: this.projector.project(target) })),
      getProgress: () => this.routeDistance / this.missionDistance,
      getCombatState: () => ({ hits: this.hits, bombs: this.bombs, laserLevel: this.laserLevel, lives: this.lives, bossActive: this.bossActive, training: this.training, checkpointProgress: this.checkpointDistance / this.missionDistance }),
      getChargeState: () => ({ aimX: this.aimX, aimY: this.aimY, pointerX: this.input.activePointer.x, pointerY: this.input.activePointer.y, charging: this.wasCharging, targetId: this.chargeTargetId }),
      getBossState: () => {
        const profile = getBossProfile(this.mission.bossProfile);
        const boss = this.targets.find((target) => target.id === this.bossId);
        return { profile: this.mission.bossProfile, geometry: profile.geometry, firePattern: profile.firePattern, phase: this.bossPhase, coreHp: boss?.hp ?? 0, coreMaxHp: boss?.maxHp ?? profile.coreHp, armorRemaining: this.targets.filter((target) => target.parentId === this.bossId).length };
      },
      getArenaState: () => ({ yaw: this.arenaYaw, uTurnReadyAt: this.uTurnReadyAt }),
      getObjectiveState: () => ({ type: this.mission.objectiveType, progress: this.getObjectiveProgress(), target: this.mission.objectiveTarget, integrity: this.protectedIntegrity }),
      getEncounterState: () => ({ profile: this.mission.encounterProfile, beatIndex: this.encounterBeatIndex }),
      getSquadState: () => this.squad.map((pilot) => ({ name: pilot.name, health: pilot.health, visible: pilot.craft?.visible ?? false })),
      spawnRescueThreat: (name = "KITE") => {
        const pilot = this.squad.find((candidate) => candidate.name === name);
        if (!pilot) return;
        pilot.health = Math.min(pilot.health, 70);
        this.spawnAce(true, pilot.name);
      },
      setSquadHealth: (name: string, health: number) => {
        const pilot = this.squad.find((candidate) => candidate.name === name);
        if (!pilot) return;
        pilot.health = Phaser.Math.Clamp(health, 0, 100);
        this.game.registry.set("campaignSquad", this.squad.map(({ name: pilotName, health: pilotHealth }) => ({ name: pilotName, health: pilotHealth })));
      },
      launchMission: (missionId: string) => this.scene.start("Gameplay", { missionId }),
      destroyCraft: () => this.loseCraft(),
      setWingIntegrity: (left: number, right: number) => { this.leftWing = Phaser.Math.Clamp(left, 0, 100); this.rightWing = Phaser.Math.Clamp(right, 0, 100); },
      breakWing: (side: "left" | "right") => this.applyWingDamage(side, 120),
      activateCheckpoint: () => { this.checkpointSpawned = true; this.checkpointDistance = this.missionDistance * 0.43; },
      damageProtectedObjective: (amount: number) => this.damageProtectedObjective(amount),
      spawnObjectiveNow: () => {
        if (this.mission.objectiveType === "destroy" || this.mission.objectiveType === "charge") this.spawnBeacon();
        else if (this.mission.objectiveType === "collect") this.spawnObjectivePickup();
      },
      completeForRouteTest: () => this.completeMission(),
      skipToEncounter: (index = 0) => {
        const beat = getEncounterProfile(this.mission.encounterProfile).beats[index];
        if (!beat) return;
        this.encounterBeatIndex = index;
        this.routeDistance = this.missionDistance * (beat.at + 0.002);
      },
      skipToBoss: () => { this.routeDistance = this.missionDistance * 0.815; },
    };

    if (typeof window !== "undefined") {
      window.addEventListener("contextmenu", this.preventContextMenu);
    }
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      window.removeEventListener("contextmenu", this.preventContextMenu);
      this.audio.stopMusic();
    });
  }

  update(time: number, rawDelta: number): void {
    if (this.missionOver) return;
    const delta = Math.min(rawDelta / 1000, 0.05);
    this.missionElapsed += delta;

    this.updateInput(time, delta);
    this.updateFlight(delta);
    this.updateSquadron(time);
    this.updateTargets(time, delta);
    this.updateEnemyShots(time, delta);
    this.updateTracers(delta);
    this.updateMission(time);
    this.drawWorld(time);
    this.drawReticle(time);
    this.updateHud(time);
  }

  private resetRuntime(): void {
    this.targets = [];
    this.enemyShots = [];
    this.tracers = [];
    this.stars = [];
    this.nextTargetId = 1;
    this.aimX = 480;
    this.aimY = 250;
    this.shipX = 480;
    this.shipY = 430;
    this.routeDistance = 0;
    this.missionElapsed = 0;
    this.spawnAt = 2;
    this.nextRadioAt = 5;
    this.nextRescueAt = 18;
    this.bossActive = false;
    this.bossSpawned = false;
    this.bossId = 0;
    this.bossPhase = 1;
    this.missionOver = false;
    this.shield = 200;
    this.leftWing = 100;
    this.rightWing = 100;
    this.boost = 100;
    this.bombs = 3;
    this.laserLevel = 1;
    this.lives = 3;
    this.hits = 0;
    this.score = 0;
    this.combo = 0;
    this.bestCombo = 0;
    this.comboExpires = 0;
    this.objectiveProgress = 0;
    this.protectedIntegrity = 100;
    this.lastShotAt = -1;
    this.chargeStartedAt = 0;
    this.chargeTargetId = 0;
    this.wasCharging = false;
    this.rollReadyAt = 0;
    this.invulnerableUntil = 0;
    this.lowHealthWarned = false;
    this.trainingCueIndex = 0;
    this.arenaYaw = 0;
    this.uTurnReadyAt = 0;
    this.goldRings = 0;
    this.checkpointSpawned = false;
    this.checkpointDistance = 0;
    this.encounterBeatIndex = 0;
    this.squad = [
      { name: "KITE", color: "#f3c969", health: 100, slot: 0, nextFireAt: 0 },
      { name: "MICA", color: "#55e8ff", health: 100, slot: 1, nextFireAt: 0 },
      { name: "BRAMBLE", color: "#72ef9d", health: 100, slot: 2, nextFireAt: 0 },
    ];
  }

  private configureVehicle(): void {
    if (this.mission.vehicle === "skimmer") {
      this.maxShield = 260;
      this.shield = 260;
      this.bombs = 2;
    } else if (this.mission.vehicle === "submersible") {
      this.maxShield = 220;
      this.shield = 220;
      this.bombs = 4;
    } else {
      this.maxShield = 200;
      this.shield = 200;
      this.bombs = 3;
    }
    if (this.difficulty === "expert") {
      this.maxShield = Math.ceil(this.maxShield * 0.75);
      this.shield = this.maxShield;
    }
  }

  private createWorld(): void {
    this.background = this.add.image(480, 270, this.mission.backgroundKey)
      .setDisplaySize(960, 540)
      .setDepth(-30)
      .setTint(0xb9c9db);
    this.add.rectangle(480, 270, 960, 540, 0x03060c, 0.24).setDepth(-29);
    this.tunnel = this.add.graphics().setDepth(-10);
    this.tracerLayer = this.add.graphics().setDepth(70);
    this.reticleLayer = this.add.graphics().setDepth(120);
    this.hudLayer = this.add.graphics().setDepth(110);
    this.radarLayer = this.add.graphics().setDepth(114);
    this.vignette = this.add.graphics().setDepth(108);

    for (let index = 0; index < 54; index += 1) {
      this.stars.push({
        x: Phaser.Math.Between(28, 932),
        y: Phaser.Math.Between(20, 450),
        length: Phaser.Math.Between(2, 10),
        alpha: Phaser.Math.FloatBetween(0.2, 0.8),
      });
    }
  }

  private createPlayer(): void {
    this.add.ellipse(480, 456, 146, 34, 0x000000, 0.44).setDepth(79);
    const texture = this.mission.vehicle === "skimmer"
      ? "vehicle_skimmer"
      : this.mission.vehicle === "submersible"
        ? "vehicle_submersible"
        : "ship_player_hd";
    this.player = this.add.image(this.shipX, this.shipY, texture)
      .setDisplaySize(150, 150)
      .setDepth(80);
    this.add.rectangle(480, 523, 960, 34, 0x020408, 0.9).setDepth(105);
  }

  private createSquadron(): void {
    const carried = this.game.registry.get("campaignSquad") as Array<{ name: string; health: number }> | undefined;
    this.squad.forEach((pilot) => {
      const previous = carried?.find((candidate) => candidate.name === pilot.name);
      if (previous) pilot.health = Phaser.Math.Clamp(previous.health, 0, 100);
      const tint = Phaser.Display.Color.HexStringToColor(pilot.color).color;
      pilot.craft = this.add.image(480, 430, "ship_player_hd")
        .setDisplaySize(58, 58)
        .setTint(tint)
        .setAlpha(0.78)
        .setDepth(76)
        .setVisible(pilot.health > 0);
    });
  }

  private updateSquadron(time: number): void {
    const slots = [{ x: -142, y: -112 }, { x: 142, y: -112 }, { x: 0, y: -172 }];
    for (const pilot of this.squad) {
      const craft = pilot.craft;
      if (!craft) continue;
      if (pilot.health <= 0) {
        craft.setVisible(false);
        continue;
      }
      const slot = slots[pilot.slot];
      craft.setVisible(true);
      craft.x = Phaser.Math.Linear(craft.x, this.shipX + slot.x, 0.055 + pilot.slot * 0.008);
      craft.y = Phaser.Math.Linear(craft.y, this.shipY + slot.y, 0.065);
      craft.setRotation(this.player.rotation * 0.72 + Math.sin(time * 0.0015 + pilot.slot) * 0.035);
      if (time < pilot.nextFireAt) continue;
      const target = this.targets
        .filter((candidate) => ["fighter", "ace", "hazard", "boss-part", "boss"].includes(candidate.kind) && candidate.hp > 8 && candidate.display.visible)
        .sort((a, b) => a.z - b.z)[0];
      if (!target) continue;
      const projected = this.projector.project(target);
      this.tracers.push({ x1: craft.x, y1: craft.y - 18, x2: projected.x, y2: projected.y, age: 0, life: 0.16, color: Phaser.Display.Color.HexStringToColor(pilot.color).color, width: 2 });
      target.hp = Math.max(1, target.hp - 8);
      pilot.nextFireAt = time + 780 + pilot.slot * 130;
    }
  }

  private createHud(): void {
    const tech = { fontFamily: "monospace", color: "#ffffff" };
    this.missionText = this.add.text(24, 20, `${this.mission.sectorCode} // ${this.mission.displayName}`, {
      ...tech, fontSize: "14px", letterSpacing: 2,
    }).setDepth(115);
    this.scoreText = this.add.text(936, 18, "HITS 000   SCORE 000000", {
      ...tech, fontSize: "15px", letterSpacing: 1,
    }).setOrigin(1, 0).setDepth(115);
    this.shieldText = this.add.text(24, 468, "SHIELD", { ...tech, fontSize: "11px", color: "#b9c4cc" }).setDepth(115);
    this.weaponText = this.add.text(936, 468, "LASER I  //  BOMB ×3", { ...tech, fontSize: "12px" }).setOrigin(1, 0).setDepth(115);
    this.objectiveText = this.add.text(480, 56, this.mission.objective.toUpperCase(), {
      ...tech, fontSize: "11px", color: "#f3c969", letterSpacing: 1,
    }).setOrigin(0.5).setDepth(115);
    this.squadText = this.add.text(936, 52, "", {
      ...tech, fontSize: "10px", align: "right", lineSpacing: 4,
    }).setOrigin(1, 0).setDepth(115);

    this.shieldBar = this.add.rectangle(24, 491, 260, 12, 0x55e8ff, 1).setOrigin(0, 0.5).setDepth(115);
    this.boostBar = this.add.rectangle(24, 512, 180, 5, 0xffffff, 0.85).setOrigin(0, 0.5).setDepth(115);
    this.add.text(214, 504, "THRUST", { ...tech, fontSize: "9px", color: "#8c969f" }).setDepth(115);

    this.bossText = this.add.text(480, 84, "", { ...tech, fontSize: "11px", color: "#ff8a3d", letterSpacing: 2 })
      .setOrigin(0.5).setDepth(115).setVisible(false);
    this.bossBar = this.add.rectangle(330, 103, 300, 5, 0xff8a3d).setOrigin(0, 0.5).setDepth(115).setVisible(false);

    const panelBg = this.add.rectangle(0, 0, 410, 74, 0x03060c, 0.92).setOrigin(0);
    panelBg.setStrokeStyle(1, 0xffffff, 0.7);
    const portraitFrame = this.add.rectangle(12, 12, 48, 48, 0x02050a, 1).setOrigin(0).setStrokeStyle(2, 0xf3c969, 0.9);
    this.radioPortrait = this.add.image(36, 36, "portrait_command").setDisplaySize(44, 44);
    this.radioName = this.add.text(74, 10, "COMMAND", { ...tech, fontSize: "10px", color: "#f3c969", letterSpacing: 2 });
    this.radioCopy = this.add.text(74, 28, "Flight path synchronized.", {
      ...tech, fontSize: "13px", color: "#ffffff", wordWrap: { width: 316 },
    });
    this.radioPanel = this.add.container(24, 372, [panelBg, portraitFrame, this.radioPortrait, this.radioName, this.radioCopy])
      .setDepth(116).setAlpha(0);
  }

  private createInput(): void {
    if (!this.input.keyboard) return;
    this.cursors = this.input.keyboard.createCursorKeys();
    this.keyW = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W);
    this.keyA = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A);
    this.keyS = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S);
    this.keyD = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D);
    this.keyFire = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
    this.keyCharge = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.C);
    this.keyBomb = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.B);
    this.keyBoost = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT);
    this.keyBrake = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.CTRL);
    this.keyRollLeft = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.Q);
    this.keyRollRight = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E);
    this.keyUTurn = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.X);
    this.input.on("pointermove", () => { this.pointerMoved = true; });
    this.input.keyboard.once("keydown-ESC", () => {
      this.scene.launch("Pause");
      this.scene.pause();
    });
  }

  private updateInput(time: number, delta: number): void {
    const pointer = this.input.activePointer;
    if (this.pointerMoved && pointer) {
      this.aimX = Phaser.Math.Linear(this.aimX, Phaser.Math.Clamp(pointer.x, 92, 868), 0.24);
      this.aimY = Phaser.Math.Linear(this.aimY, Phaser.Math.Clamp(pointer.y, 86, 406), 0.24);
    }

    const moveX = (this.cursors?.left?.isDown || this.keyA?.isDown ? -1 : 0) + (this.cursors?.right?.isDown || this.keyD?.isDown ? 1 : 0);
    const moveY = (this.cursors?.up?.isDown || this.keyW?.isDown ? -1 : 0) + (this.cursors?.down?.isDown || this.keyS?.isDown ? 1 : 0);
    this.aimX = Phaser.Math.Clamp(this.aimX + moveX * 360 * delta, 92, 868);
    this.aimY = Phaser.Math.Clamp(this.aimY + moveY * 300 * delta, 86, 406);

    const firing = pointer.leftButtonDown() || this.keyFire?.isDown;
    if (firing && time - this.lastShotAt > Math.max(82, 150 - this.laserLevel * 20)) {
      this.fireLaser(time);
    }

    const charging = pointer.rightButtonDown() || this.keyCharge?.isDown;
    if (charging && !this.wasCharging) {
      this.chargeStartedAt = time;
      this.chargeTargetId = 0;
      this.audio.playSfx("sfx_charge", { volume: 0.45 });
    } else if (charging) {
      const lockX = pointer.rightButtonDown() && this.pointerMoved ? Phaser.Math.Clamp(pointer.x, 92, 868) : this.aimX;
      const lockY = pointer.rightButtonDown() && this.pointerMoved ? Phaser.Math.Clamp(pointer.y, 86, 406) : this.aimY;
      // Prefer the live nearest contact under the reticle so charge tracking follows aim.
      // Keep the previous lock only when no closer valid contact is in range.
      const nearest = this.findTargetAtReticle(185, lockX, lockY);
      if (nearest) {
        this.chargeTargetId = nearest.id;
      } else {
        const locked = this.targets.find((target) => target.id === this.chargeTargetId && target.hp > 0 && target.display.visible);
        if (!locked) this.chargeTargetId = 0;
      }
    } else if (!charging && this.wasCharging) {
      this.releaseCharge(time);
    }
    this.wasCharging = charging;

    if (Phaser.Input.Keyboard.JustDown(this.keyBomb)) this.detonateBomb();
    if (Phaser.Input.Keyboard.JustDown(this.keyRollLeft)) this.roll(-1, time);
    if (Phaser.Input.Keyboard.JustDown(this.keyRollRight)) this.roll(1, time);
    if (Phaser.Input.Keyboard.JustDown(this.keyUTurn)) this.performUTurn(time);
  }

  private updateFlight(delta: number): void {
    const boosting = this.keyBoost?.isDown && this.boost > 0;
    const braking = this.keyBrake?.isDown && this.boost > 0 && !boosting;
    if (boosting || braking) this.boost = Math.max(0, this.boost - 33 * delta);
    else this.boost = Math.min(100, this.boost + 22 * delta);

    const speedMultiplier = boosting ? 1.75 : braking ? 0.55 : 1;
    if (!this.bossActive) this.routeDistance = Math.min(this.missionDistance * 0.82, this.routeDistance + 160 * speedMultiplier * delta);

    const desiredX = 480 + (this.aimX - 480) * 0.62;
    const wingPerformance = getWingPerformance(this.leftWing, this.rightWing);
    const verticalFactor = this.mission.vehicle === "skimmer" ? 0.09 : this.mission.vehicle === "submersible" ? 0.34 : 0.28;
    const minY = this.mission.vehicle === "skimmer" ? 426 : this.mission.vehicle === "submersible" ? 360 : 386;
    const desiredY = 438 + (this.aimY - 246) * verticalFactor;
    this.shipX = Phaser.Math.Linear(this.shipX, desiredX, 0.035 + 0.105 * wingPerformance.handling);
    this.shipY = Phaser.Math.Linear(this.shipY, Phaser.Math.Clamp(desiredY, minY, 474), 0.14);
    this.player.setPosition(this.shipX, this.shipY);
    this.player.setRotation(Phaser.Math.Clamp((desiredX - this.shipX) * 0.006, -0.2, 0.2));
    const vehicleScale = this.mission.vehicle === "skimmer" ? 0.17 : this.mission.vehicle === "submersible" ? 0.155 : 0.147;
    this.player.setScale(vehicleScale * (boosting ? 1.06 : braking ? 0.96 : 1));
    this.background.x = 480 + (this.shipX - 480) * -0.018 - Math.sin(this.arenaYaw) * 18;
    this.background.y = 270 + (this.shipY - 430) * -0.018;

    if (this.mission.mode === "all-range") {
      const turn = ((this.aimX - 480) / 388) * 0.72 * delta;
      this.rotateArena(-turn);
      this.arenaYaw = Phaser.Math.Angle.Wrap(this.arenaYaw + turn);
    }
  }

  private updateTargets(time: number, delta: number): void {
    const remove: RailTarget[] = [];
    for (const target of this.targets) {
      const parent = target.parentId ? this.targets.find((candidate) => candidate.id === target.parentId) : undefined;
      if (parent) {
        target.x = parent.x + (target.offsetX ?? 0);
        target.y = parent.y + (target.offsetY ?? 0);
        target.z = parent.z - 5;
      } else if (target.kind === "boss") {
        const profile = getBossProfile(this.mission.bossProfile);
        if (target.z > 900) {
          target.z = Phaser.Math.Linear(target.z, 760, 0.025);
        } else {
          const phaseSpeed = (this.bossPhase === 2 ? 1.32 : 1) * (this.difficulty === "expert" ? 1.12 : 1);
          const baseZ = 560 + Math.sin(time * profile.motion.depthRate * phaseSpeed) * profile.motion.depth;
          const baseX = Math.sin(time * profile.motion.rate * phaseSpeed) * profile.motion.width;
          if (this.mission.mode === "all-range") {
            const cosine = Math.cos(-this.arenaYaw);
            const sine = Math.sin(-this.arenaYaw);
            target.x = baseX * cosine - baseZ * sine;
            target.z = baseX * sine + baseZ * cosine;
          } else {
            target.x = baseX;
            target.z = baseZ;
          }
          target.y = 20 + Math.cos(time * profile.motion.rate * 1.47 * phaseSpeed) * profile.motion.height;
        }
        if (this.bossPhase === 1 && target.hp / target.maxHp <= profile.phase2At) {
          this.bossPhase = 2;
          this.cameras.main.flash(220, 255, 122, 47, false);
          this.cameras.main.shake(350, 0.01);
          this.showRadio("COMMAND", "#ff8a3d", profile.phase2Call);
        }
        if (this.mission.bossPattern === "cloak" && target.z < 900) {
          // Visual cloak only. Targeting uses isBossCloaked() so hit-flash alpha
          // cannot permanently hide the core from weapons.
          target.display.setAlpha(this.bossCloakAlpha(time));
        }
      } else if (target.kind === "protected") {
        const baseX = -520;
        const baseZ = 780;
        const cosine = Math.cos(-this.arenaYaw);
        const sine = Math.sin(-this.arenaYaw);
        target.x = baseX * cosine - baseZ * sine;
        target.z = baseX * sine + baseZ * cosine;
        target.y = 65;
        target.hp = this.protectedIntegrity;
      } else {
        target.z -= target.speed * delta;
        target.x += target.vx * delta + Math.sin(time * 0.002 + target.phase) * 22 * delta;
        target.y += target.vy * delta + Math.cos(time * 0.0016 + target.phase) * 15 * delta;
      }

      const projected = this.projector.project(target);
      target.display.setPosition(projected.x, projected.y).setVisible(projected.visible);
      if (target.display instanceof Phaser.GameObjects.Image) {
        const base = target.kind === "beacon" ? 190 : target.kind === "ace" ? 245 : 210;
        target.display.setDisplaySize(base * projected.scale, base * projected.scale);
        target.display.setRotation(Math.sin(time * 0.003 + target.phase) * 0.18);
      } else if (target.display instanceof Phaser.GameObjects.Arc) {
        target.display.setRadius(Math.max(7, target.radius * projected.scale));
      } else {
        target.display.setScale(projected.scale);
        target.display.setRotation(Math.sin(time * 0.0016 + target.phase) * 0.045);
      }
      target.display.setDepth(12 + Math.floor(4000 - target.z));

      if (!target.parentId && !this.isCollectible(target) && target.kind !== "beacon" && target.kind !== "hazard" && target.kind !== "protected" && target.z < 880 && time > target.fireAt) {
        this.enemyFire(target, projected.x, projected.y);
        const profile = getBossProfile(this.mission.bossProfile);
        const bossDelay = Phaser.Math.Between(profile.fireDelay[0], profile.fireDelay[1])
          * (this.bossPhase === 2 ? profile.phase2FireScale : 1)
          * (this.difficulty === "expert" ? 0.82 : 1);
        const fighterDelay = Phaser.Math.Between(850, 1450) * (this.mission.mode === "all-range" ? 1.35 : 1);
        target.fireAt = time + (target.kind === "boss" ? bossDelay : fighterDelay);
      }

      if (this.isCollectible(target) && target.z < 110 && Math.hypot(projected.x - this.shipX, projected.y - this.shipY) < (target.kind === "checkpoint" ? 135 : 72)) {
        this.collectTarget(target);
        remove.push(target);
      } else if (this.isCollectible(target) && target.z < -30) {
        remove.push(target);
      } else if (!target.parentId && target.kind !== "boss" && target.kind !== "protected" && target.z < -20) {
        // Collision damage only when the contact actually clips the craft silhouette.
        // Off-axis pass-throughs (especially all-range wraps) must not tax shield.
        const passRadius = target.kind === "hazard" ? 96 : target.kind === "ace" ? 78 : 70;
        if (Math.hypot(projected.x - this.shipX, projected.y - this.shipY) < passRadius) {
          this.damagePlayer(target.kind === "ace" ? 32 : target.kind === "hazard" ? 28 : 18, projected.x < this.shipX ? "left" : "right", time);
        }
        if (this.mission.mode === "all-range") {
          target.passCount = (target.passCount ?? 0) + 1;
          // Wave contacts re-approach once, then leave the arena so density does not stack forever.
          if (target.passCount >= 2) {
            remove.push(target);
          } else {
            target.z = Phaser.Math.Between(1100, 1800);
            target.x = Phaser.Math.Between(-720, 720);
            target.y = Phaser.Math.Between(-220, 220);
          }
        } else {
          remove.push(target);
        }
      }
    }
    remove.forEach((target) => this.removeTarget(target));
  }

  private updateEnemyShots(time: number, delta: number): void {
    const remove: EnemyShot[] = [];
    for (const shot of this.enemyShots) {
      shot.age += delta;
      shot.x += shot.vx * delta;
      shot.y += shot.vy * delta;
      const scale = 0.7 + shot.age / shot.life;
      shot.display.setPosition(shot.x, shot.y).setScale(scale);
      if (Math.hypot(shot.x - this.shipX, shot.y - this.shipY) < 34 && time > this.invulnerableUntil) {
        this.damagePlayer(14, shot.x < this.shipX ? "left" : "right", time);
        remove.push(shot);
      } else if (shot.age >= shot.life || shot.x < -30 || shot.x > 990 || shot.y > 570) {
        remove.push(shot);
      }
    }
    remove.forEach((shot) => {
      shot.display.destroy();
      this.enemyShots.splice(this.enemyShots.indexOf(shot), 1);
    });
  }

  private updateTracers(delta: number): void {
    this.tracers.forEach((tracer) => { tracer.age += delta; });
    this.tracers = this.tracers.filter((tracer) => tracer.age < tracer.life);
  }

  private updateMission(time: number): void {
    if (this.training) this.updateTrainingCues();
    if (this.combo > 0 && time > this.comboExpires) this.combo = 0;

    const encounter = getEncounterProfile(this.mission.encounterProfile);
    const nextBeat = encounter.beats[this.encounterBeatIndex];
    if (!this.bossActive && nextBeat && this.routeDistance / this.missionDistance >= nextBeat.at) {
      this.spawnEncounterBeat(nextBeat.formation, nextBeat.hazard, nextBeat.radio);
      this.encounterBeatIndex += 1;
    }

    if (!this.bossSpawned && this.routeDistance >= this.missionDistance * 0.81) {
      this.spawnBoss();
    } else if (!this.bossActive && this.missionElapsed >= this.spawnAt) {
      const liveThreats = this.targets.filter((target) => target.kind === "fighter" || target.kind === "ace" || target.kind === "hazard").length;
      const threatCap = this.mission.mode === "all-range" ? 10 : 16;
      if (liveThreats < threatCap) {
        const ratio = this.routeDistance / this.missionDistance;
        const count = ratio > 0.55 ? 4 : ratio > 0.25 ? 3 : 2;
        this.spawnFormation(count, ratio > 0.45 && Math.random() > 0.56);
      }
      const ratio = this.routeDistance / this.missionDistance;
      const expertPace = this.difficulty === "expert" ? 0.78 : 1;
      this.spawnAt = this.missionElapsed + Math.max(0.58, (1.55 - ratio * 0.62) * expertPace);
    }

    if (!this.checkpointSpawned && !this.bossActive && this.routeDistance >= this.missionDistance * 0.43) {
      this.checkpointSpawned = true;
      // Soft checkpoint: craft loss rolls back here even if the ring is missed.
      this.checkpointDistance = Math.max(this.checkpointDistance, this.routeDistance);
      this.spawnCollectible("checkpoint", 0, 205, 1500);
      this.showRadio("COMMAND", "#f3c969", "Checkpoint ring ahead. Fly through for field repairs.");
    }

    if (!this.bossActive && this.missionElapsed > 8 && this.objectiveProgress < this.mission.objectiveTarget) {
      const nextObjectiveRatio = 0.12 + this.objectiveProgress * (0.61 / Math.max(1, this.mission.objectiveTarget));
      const hasObjectiveTarget = this.targets.some((target) => target.kind === "beacon" || target.kind === "objective-pickup");
      if (this.routeDistance / this.missionDistance > nextObjectiveRatio && !hasObjectiveTarget) {
        if (this.mission.objectiveType === "destroy" || this.mission.objectiveType === "charge") this.spawnBeacon();
        else if (this.mission.objectiveType === "collect") this.spawnObjectivePickup();
      }
    }

    if (this.missionElapsed >= this.nextRadioAt) {
      const index = Math.floor(this.nextRadioAt / 9) % this.squad.length;
      const pilot = this.squad[index];
      this.showRadio(pilot.name, pilot.color, this.mission.radio[index]);
      this.nextRadioAt += 11;
    }

    if (this.missionElapsed >= this.nextRescueAt && !this.bossActive) {
      const pilot = this.squad.find((member) => member.health > 0);
      if (pilot) {
        pilot.health = Math.max(0, pilot.health - 15);
        this.showRadio(pilot.name, pilot.color, "I have one on my tail—need a hand!");
        this.spawnAce(true, pilot.name);
      }
      this.nextRescueAt += this.mission.objectiveType === "rescue" ? 14 : 22;
    }
  }

  private updateTrainingCues(): void {
    const cues = [
      { at: 2, name: "MICA", color: "#55e8ff", copy: "Move the reticle. Your interceptor follows with a short flight-control delay." },
      { at: 7, name: "KITE", color: "#f3c969", copy: "Fire rapid lasers, then hold and release charge to lock onto a target." },
      { at: 13, name: "BRAMBLE", color: "#72ef9d", copy: "Use Shift to boost, Ctrl to brake, and Q or E to roll through incoming fire." },
      { at: 20, name: "COMMAND", color: "#f3c969", copy: "Destroy route targets and keep every wingmate flying to open hard routes." },
    ];
    const cue = cues[this.trainingCueIndex];
    if (cue && this.missionElapsed >= cue.at) {
      this.showRadio(cue.name, cue.color, cue.copy);
      this.trainingCueIndex += 1;
    }
  }

  private drawWorld(time: number): void {
    const boosting = this.keyBoost?.isDown && this.boost > 0;
    this.tunnel.clear();

    this.tunnel.lineStyle(1, 0x7fa7ba, 0.18);
    for (const star of this.stars) {
      const drift = ((this.routeDistance * (0.08 + star.length * 0.006)) % 620);
      const y = (star.y + drift) % 510;
      const pullX = (star.x - 480) * (boosting ? 0.08 : 0.025);
      this.tunnel.lineBetween(star.x, y, star.x + pullX, y + star.length * (boosting ? 2.8 : 0.7));
    }

    const ringOffset = this.routeDistance % 260;
    for (let z = 180 - ringOffset; z < 2400; z += 260) {
      const leftTop = this.projector.project({ x: -720, y: -330, z });
      const rightTop = this.projector.project({ x: 720, y: -330, z });
      const rightBottom = this.projector.project({ x: 720, y: 390, z });
      const leftBottom = this.projector.project({ x: -720, y: 390, z });
      const alpha = Phaser.Math.Clamp(0.38 - z / 8000, 0.06, 0.34);
      this.tunnel.lineStyle(Math.max(1, 4 * leftTop.scale), this.mission.bossColor, alpha);
      this.tunnel.strokePoints([leftTop, rightTop, rightBottom, leftBottom, leftTop], false);
    }

    this.tunnel.lineStyle(1, 0xffffff, 0.14);
    [-720, -360, 0, 360, 720].forEach((x) => {
      const near = this.projector.project({ x, y: 390, z: 20 });
      this.tunnel.lineBetween(480, 188, near.x, near.y);
    });
    [-330, 0, 390].forEach((y) => {
      const nearLeft = this.projector.project({ x: -720, y, z: 20 });
      const nearRight = this.projector.project({ x: 720, y, z: 20 });
      this.tunnel.lineBetween(480, 188, nearLeft.x, nearLeft.y);
      this.tunnel.lineBetween(480, 188, nearRight.x, nearRight.y);
    });

    this.tracerLayer.clear();
    for (const tracer of this.tracers) {
      const alpha = 1 - tracer.age / tracer.life;
      this.tracerLayer.lineStyle(tracer.width, tracer.color, alpha);
      this.tracerLayer.lineBetween(tracer.x1, tracer.y1, tracer.x2, tracer.y2);
    }

    this.vignette.clear();
    if (this.shield < 60) {
      const pulse = 0.08 + Math.sin(time * 0.009) * 0.05;
      this.vignette.lineStyle(24, 0xff183d, pulse);
      this.vignette.strokeRect(0, 0, 960, 540);
    }
  }

  private drawReticle(time: number): void {
    const charging = this.wasCharging;
    const charge = charging ? Phaser.Math.Clamp((time - this.chargeStartedAt) / 900, 0, 1) : 0;
    const lock = this.findTargetAtReticle(charging ? 128 : 60);
    const color = lock ? (charge >= 1 ? 0xf3c969 : 0x55e8ff) : 0xffffff;
    const size = lock ? 30 + Math.sin(time * 0.012) * 3 : 24;

    this.reticleLayer.clear();
    this.reticleLayer.lineStyle(lock ? 2 : 1, color, 0.95);
    this.reticleLayer.strokeRect(this.aimX - size, this.aimY - size, size * 2, size * 2);
    this.reticleLayer.lineBetween(this.aimX - size - 10, this.aimY, this.aimX - size + 2, this.aimY);
    this.reticleLayer.lineBetween(this.aimX + size - 2, this.aimY, this.aimX + size + 10, this.aimY);
    this.reticleLayer.lineBetween(this.aimX, this.aimY - size - 10, this.aimX, this.aimY - size + 2);
    this.reticleLayer.lineBetween(this.aimX, this.aimY + size - 2, this.aimX, this.aimY + size + 10);
    if (charging) {
      this.reticleLayer.lineStyle(4, 0xf3c969, 0.9);
      this.reticleLayer.beginPath();
      this.reticleLayer.arc(this.aimX, this.aimY, size + 9, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * charge);
      this.reticleLayer.strokePath();
    }
  }

  private updateHud(time: number): void {
    const shieldRatio = Math.max(0, this.shield / this.maxShield);
    const shieldColor = shieldRatio < 0.3 ? 0xff183d : shieldRatio < 0.6 ? 0xf3c969 : 0x55e8ff;
    this.shieldBar.setScale(shieldRatio, 1).setFillStyle(shieldColor);
    this.boostBar.setScale(this.boost / 100, 1).setFillStyle(this.boost < 25 ? 0xff8a3d : 0xffffff);
    this.shieldText.setText(`SHIELD ${String(Math.ceil(this.shield)).padStart(3, "0")}   WING L${Math.ceil(this.leftWing)} / R${Math.ceil(this.rightWing)}`);
    this.scoreText.setText(`HITS ${String(this.hits).padStart(3, "0")}   SCORE ${String(this.score).padStart(6, "0")}${this.combo > 1 ? `   ×${this.combo}` : ""}`);
    this.weaponText.setText(`CRAFT ×${this.lives}  //  LASER ${["I", "II", "III"][this.laserLevel - 1]}  //  BOMB ×${this.bombs}  //  GOLD ${this.goldRings}/3`);
    this.objectiveText.setText(this.mission.objectiveType === "protect"
      ? `${this.mission.objective.toUpperCase()}  [INTEGRITY ${Math.ceil(this.protectedIntegrity)}%]`
      : `${this.mission.objective.toUpperCase()}  [${this.getObjectiveProgress()}/${this.mission.objectiveTarget}]`);
    const pct = Math.min(100, Math.floor((this.routeDistance / (this.missionDistance * 0.82)) * 100));
    const phaseLabel = this.bossActive
      ? this.mission.mode === "all-range" ? "ALL-RANGE ENGAGEMENT" : "BOSS ENGAGEMENT"
      : `${pct}%`;
    this.missionText.setText(this.bossActive
      ? `${this.mission.sectorCode} // ${this.difficulty.toUpperCase()} // ${phaseLabel}`
      : `${this.mission.sectorCode} // ${this.difficulty.toUpperCase()} // ${this.mission.vehicle.toUpperCase()} // ${this.mission.displayName} // ${phaseLabel}`);
    this.squadText.setText(this.squad.map((pilot) => `${pilot.name.padEnd(8, " ")} ${pilot.health > 0 ? `${Math.ceil(pilot.health)}%` : "DOWN"}`).join("\n"));
    this.drawRadar();

    if (this.bossActive) {
      const boss = this.targets.find((target) => target.id === this.bossId);
      const parts = this.targets.filter((target) => target.parentId === this.bossId);
      const total = (boss?.hp ?? 0) + parts.reduce((sum, part) => sum + part.hp, 0);
      const max = (boss?.maxHp ?? 1) + parts.reduce((sum, part) => sum + part.maxHp, 0);
      this.bossBar.setScale(Phaser.Math.Clamp(total / max, 0, 1), 1);
    }

    this.hudLayer.clear();
    this.hudLayer.lineStyle(1, 0xffffff, 0.36);
    this.hudLayer.lineBetween(24, 44, 340, 44);
    this.hudLayer.lineBetween(620, 44, 936, 44);
    this.hudLayer.lineStyle(3, this.mission.bossColor, 0.9);
    this.hudLayer.lineBetween(24, 44, 24 + 316 * Math.min(1, this.routeDistance / (this.missionDistance * 0.82)), 44);

    if (this.shield < 55 && !this.lowHealthWarned && time > 4000) {
      this.lowHealthWarned = true;
      this.audio.playSfx("sfx_low_health");
      this.showRadio("SYSTEM", "#ff183d", "Shield critical. Defensive roll advised.");
    }
  }

  private spawnFormation(count: number, ace: boolean): void {
    const centreX = Phaser.Math.Between(-400, 400);
    const centreY = Phaser.Math.Between(-170, 170);
    for (let index = 0; index < count; index += 1) {
      const column = index - (count - 1) / 2;
      this.spawnTarget({
        kind: ace && index === Math.floor(count / 2) ? "ace" : "fighter",
        x: centreX + column * 180,
        y: centreY + Math.abs(column) * 55,
        z: 1650 + Math.abs(column) * 120,
        vx: Phaser.Math.Between(-18, 18),
        vy: Phaser.Math.Between(-8, 8),
        speed: (ace ? 190 : Phaser.Math.Between(145, 185)) * (this.difficulty === "expert" ? 1.14 : 1),
        hp: (ace ? 42 : 18 + this.laserLevel * 2) * (this.difficulty === "expert" ? 1.3 : 1),
        radius: ace ? 92 : 72,
        score: ace ? 350 : 100,
      });
    }
  }

  private spawnEncounterBeat(formation: EncounterFormation, hazard: EncounterHazard, radio: string): void {
    // Give each authored set piece a clean screen before ambient formations resume.
    this.spawnAt = this.missionElapsed + 2.2;
    const count = formation === "wall" || formation === "crossfire" ? 6 : 5;
    for (let index = 0; index < count; index += 1) {
      const column = index - (count - 1) / 2;
      let x = column * 170;
      let y = Math.abs(column) * 48 - 80;
      let z = 1450 + Math.abs(column) * 90;
      let vx = 0;
      let vy = 0;
      if (formation === "wall") {
        x = column * 190; y = index % 2 ? 90 : -110; z = 1500;
      } else if (formation === "pincer") {
        x = (index % 2 ? 1 : -1) * (420 + Math.floor(index / 2) * 105); y = column * 36; vx = -Math.sign(x) * 54;
      } else if (formation === "spiral") {
        const angle = (index / count) * Math.PI * 2; x = Math.cos(angle) * 470; y = Math.sin(angle) * 210; z += index * 55;
      } else if (formation === "column") {
        x = Math.sin(index * 1.7) * 105; y = -170 + index * 78; z = 1320 + index * 155;
      } else if (formation === "crossfire") {
        x = index % 2 ? 560 : -560; y = -170 + Math.floor(index / 2) * 150; vx = -Math.sign(x) * 70; z = 1380 + index * 55;
      }
      this.spawnTarget({
        kind: index === Math.floor(count / 2) ? "ace" : "fighter", x, y, z, vx, vy,
        speed: (index === Math.floor(count / 2) ? 205 : 172) * (this.difficulty === "expert" ? 1.14 : 1),
        hp: (index === Math.floor(count / 2) ? 44 : 22) * (this.difficulty === "expert" ? 1.3 : 1),
        radius: index === Math.floor(count / 2) ? 92 : 72, score: index === Math.floor(count / 2) ? 400 : 125,
      });
    }
    this.spawnHazardSet(hazard);
    const profile = getEncounterProfile(this.mission.encounterProfile);
    this.showRadio("COMMAND", "#f3c969", `${profile.label} // ${radio}`);
  }

  private spawnHazardSet(hazardKind: EncounterHazard): void {
    const gap = Phaser.Math.Between(-1, 1);
    [-1, 0, 1].forEach((lane, index) => {
      if (lane === gap) return;
      this.spawnTarget({
        kind: "hazard", hazardKind, x: lane * 390, y: this.mission.vehicle === "skimmer" ? 270 : -10 + index * 75,
        z: 1720 + index * 115, vx: 0, vy: 0, speed: 122,
        hp: 38, radius: 105, score: 175,
      });
    });
  }

  private spawnAce(rescue: boolean, rescuePilot?: string): void {
    const target = this.spawnTarget({
      kind: "ace", x: Phaser.Math.Between(-480, 480), y: Phaser.Math.Between(-80, 160), z: 1200,
      vx: Phaser.Math.Between(-28, 28), vy: 0, speed: 175, hp: 46, radius: 98, score: rescue ? 600 : 350,
      rescuePilot,
    });
    (target.display as Phaser.GameObjects.Image).setTint(0xf35b6e);
  }

  private spawnBeacon(): void {
    if (this.mission.id === "regent_core") {
      this.spawnRegentCoreChoice();
      return;
    }
    const beacon = this.spawnTarget({
      kind: "beacon", x: Phaser.Math.Between(-560, 560), y: Phaser.Math.Between(-220, 170), z: 1350,
      vx: 0, vy: 0, speed: 110, hp: 30, radius: 76, score: 500,
    });
    (beacon.display as Phaser.GameObjects.Image).setTint(0xf3c969);
    const verb = this.mission.objectiveType === "charge" ? "Lock and hit it with a full charge!" : "Destroy it!";
    this.showRadio("COMMAND", "#f3c969", `Objective target ${this.objectiveProgress + 1}/${this.mission.objectiveTarget}. ${verb}`);
  }

  private spawnRegentCoreChoice(): void {
    const trueIndex = Phaser.Math.Between(0, 2);
    [-1, 0, 1].forEach((lane, index) => {
      const decoy = index !== trueIndex;
      const core = this.spawnTarget({
        kind: "beacon", objectiveDecoy: decoy, x: lane * 430, y: index === 1 ? -75 : 75, z: 1380 + Math.abs(lane) * 80,
        vx: 0, vy: 0, speed: 104, hp: 34, radius: 82, score: decoy ? 0 : 650,
      });
      (core.display as Phaser.GameObjects.Image).setTint(decoy ? 0x9d7dff : 0xf3c969).setAlpha(decoy ? 0.72 : 1);
    });
    this.showRadio("COMMAND", "#f3c969", `Core split ${this.objectiveProgress + 1}/${this.mission.objectiveTarget}. Hold a full lock and choose the true gold signature.`);
  }

  private spawnObjectivePickup(): void {
    const objectiveY = this.mission.vehicle === "skimmer" ? 315 : Phaser.Math.Between(120, 260);
    const pickup = this.spawnCollectible("objective-pickup", Phaser.Math.Between(-520, 520), objectiveY, 1450);
    (pickup.display as Phaser.GameObjects.Arc).setStrokeStyle(8, this.mission.bossColor, 0.98);
    this.showRadio("COMMAND", "#f3c969", `Route item ${this.objectiveProgress + 1}/${this.mission.objectiveTarget} ahead. Fly through it.`);
  }

  private spawnBoss(): void {
    this.bossSpawned = true;
    this.bossActive = true;
    this.targets.filter((target) => target.kind !== "beacon" && target.kind !== "protected").forEach((target) => this.removeTarget(target));
    this.cameras.main.flash(300, 255, 110, 30, false);
    this.cameras.main.shake(600, 0.007);
    this.audio.playSfx("sfx_boss_roar");
    this.audio.playMusic("music_boss_engagement");
    this.showRadio("COMMAND", "#ff8a3d", `${this.mission.bossName} entering the combat zone.`);
    const profile = getBossProfile(this.mission.bossProfile);
    this.bossPhase = 1;

    const boss = this.spawnTarget({
      kind: "boss", x: 0, y: 20, z: 1180, vx: 0, vy: 0, speed: 0,
      hp: profile.coreHp * (this.difficulty === "expert" ? 1.18 : 1), radius: profile.radius, score: 5000,
    });
    this.bossId = boss.id;
    profile.armor.forEach((armor, index) => {
      const part = this.spawnTarget({
        kind: "boss-part", x: armor.x, y: armor.y, z: 1175,
        vx: 0, vy: 0, speed: 0, hp: armor.hp * (this.difficulty === "expert" ? 1.15 : 1), radius: armor.radius, score: 800,
        offsetX: armor.x, offsetY: armor.y,
      }, boss.id);
      (part.display as Phaser.GameObjects.Arc).setFillStyle(index === Math.floor(profile.armor.length / 2) ? 0xffffff : this.mission.bossColor, 0.86);
    });
    this.bossText.setText(`WARNING // ${this.mission.bossName}`).setVisible(true);
    this.bossBar.setScale(1, 1).setVisible(true);
  }

  private spawnTarget(
    spec: Omit<RailTarget, "id" | "maxHp" | "phase" | "fireAt" | "display" | "parentId">,
    parentId?: number,
  ): RailTarget {
    const display = spec.kind === "boss"
      ? this.createBossDisplay()
      : spec.kind === "boss-part"
      ? this.add.circle(0, 0, 14, this.mission.bossColor, 0.9).setStrokeStyle(2, 0xffffff, 0.9)
      : spec.kind === "hazard"
      ? this.createHazardDisplay(spec.hazardKind ?? "debris")
      : spec.kind === "protected"
      ? this.createProtectedDisplay()
      : this.isCollectibleKind(spec.kind)
        ? this.createCollectibleDisplay(spec.kind)
        : this.add.image(0, 0, "ship_enemy_rail");
    const target: RailTarget = {
      ...spec,
      id: this.nextTargetId++,
      maxHp: spec.hp,
      phase: Phaser.Math.FloatBetween(0, Math.PI * 2),
      fireAt: this.time.now + Phaser.Math.Between(600, 1400),
      display,
      parentId,
    };
    this.targets.push(target);
    return target;
  }

  private spawnProtectedObjective(): void {
    this.spawnTarget({
      kind: "protected", x: -520, y: 65, z: 780, vx: 0, vy: 0, speed: 0,
      hp: 100, radius: 145, score: 0,
    });
  }

  private createProtectedDisplay(): Phaser.GameObjects.Container {
    const graphics = this.add.graphics();
    graphics.fillStyle(0x0a1820, 0.96);
    graphics.lineStyle(8, 0x55e8ff, 0.92);
    graphics.fillCircle(0, 0, 112);
    graphics.strokeCircle(0, 0, 112);
    graphics.strokeCircle(0, 0, 72);
    graphics.lineStyle(5, 0xffffff, 0.72);
    for (let angle = 0; angle < Math.PI * 2; angle += Math.PI / 3) {
      graphics.lineBetween(Math.cos(angle) * 68, Math.sin(angle) * 68, Math.cos(angle) * 132, Math.sin(angle) * 132);
    }
    graphics.fillStyle(0x55e8ff, 0.88);
    graphics.fillRect(-30, -30, 60, 60);
    return this.add.container(0, 0, [graphics]).setSize(290, 290);
  }

  private createHazardDisplay(kind: EncounterHazard): Phaser.GameObjects.Container {
    const graphics = this.add.graphics();
    const hot = ["lava-plume", "searchlight", "blast-door", "turret-line"].includes(kind);
    const organic = kind === "vine-pod" || kind === "decoy-core";
    const color = hot ? 0xff7a2f : organic ? 0x72ef9d : kind === "depth-charge" ? 0x55e8ff : this.mission.bossColor;
    graphics.fillStyle(0x091018, 0.92);
    graphics.lineStyle(7, color, 0.9);
    const polygon = (points: Array<{ x: number; y: number }>) => { graphics.fillPoints(points, true); graphics.strokePoints([...points, points[0]], false); };
    if (kind === "debris") {
      polygon([{ x: -120, y: -40 }, { x: -35, y: -125 }, { x: 80, y: -95 }, { x: 130, y: 5 }, { x: 55, y: 120 }, { x: -90, y: 95 }]);
      graphics.lineStyle(3, color, .5); graphics.lineBetween(-70, -50, 75, 65); graphics.lineBetween(35, -85, -35, 80);
    } else if (kind === "minefield") {
      graphics.fillCircle(0, 0, 82); graphics.strokeCircle(0, 0, 82);
      for (let angle = 0; angle < Math.PI * 2; angle += Math.PI / 4) {
        graphics.lineBetween(Math.cos(angle) * 82, Math.sin(angle) * 82, Math.cos(angle) * 135, Math.sin(angle) * 135);
      }
    } else if (kind === "ice-shard") {
      polygon([{ x: 0, y: -145 }, { x: 76, y: 20 }, { x: 18, y: 135 }, { x: -82, y: 42 }]);
      graphics.lineStyle(3, 0xffffff, .65); graphics.lineBetween(0, -120, 18, 105); graphics.lineBetween(-58, 35, 55, 18);
    } else if (kind === "vine-pod") {
      graphics.fillCircle(0, 0, 88); graphics.strokeCircle(0, 0, 88); graphics.strokeCircle(0, 0, 48);
      for (let angle = 0; angle < Math.PI * 2; angle += Math.PI / 3) graphics.lineBetween(Math.cos(angle) * 75, Math.sin(angle) * 75, Math.cos(angle + .3) * 135, Math.sin(angle + .3) * 135);
    } else if (kind === "turret-line") {
      graphics.fillRect(-125, -90, 250, 180); graphics.strokeRect(-125, -90, 250, 180);
      graphics.fillRect(-95, -145, 48, 95); graphics.fillRect(47, -145, 48, 95); graphics.lineStyle(3, color, .5); graphics.strokeCircle(0, 20, 55);
    } else if (kind === "crystal-gate") {
      polygon([{ x: -125, y: -135 }, { x: -42, y: -85 }, { x: -58, y: 135 }, { x: -145, y: 90 }]);
      polygon([{ x: 125, y: -135 }, { x: 42, y: -85 }, { x: 58, y: 135 }, { x: 145, y: 90 }]);
    } else if (kind === "satellite-grid") {
      graphics.fillRect(-135, -42, 270, 84); graphics.strokeRect(-135, -42, 270, 84); graphics.fillRect(-42, -135, 84, 270); graphics.strokeRect(-42, -135, 84, 270); graphics.strokeCircle(0, 0, 62);
    } else if (kind === "lava-plume") {
      polygon([{ x: 0, y: -145 }, { x: 55, y: -35 }, { x: 115, y: 125 }, { x: 0, y: 85 }, { x: -115, y: 125 }, { x: -55, y: -35 }]);
      graphics.lineStyle(4, 0xffd05a, .72); graphics.lineBetween(-45, 75, 0, -105); graphics.lineBetween(45, 75, 0, -105);
    } else if (kind === "depth-charge") {
      graphics.fillCircle(0, 18, 86); graphics.strokeCircle(0, 18, 86); graphics.fillRect(-24, -128, 48, 65); graphics.strokeRect(-24, -128, 48, 65); graphics.lineStyle(3, color, .55); graphics.lineBetween(-65, 18, 65, 18);
    } else if (kind === "searchlight") {
      graphics.fillTriangle(0, -135, 115, 120, -115, 120); graphics.strokeTriangle(0, -135, 115, 120, -115, 120); graphics.fillStyle(0xf3c969, .42); graphics.fillTriangle(0, -90, 68, 92, -68, 92);
    } else if (kind === "rail-barrier") {
      graphics.fillRect(-145, -82, 290, 164); graphics.strokeRect(-145, -82, 290, 164); graphics.lineStyle(14, color, .75); for (let x = -120; x < 130; x += 55) graphics.lineBetween(x, 70, x + 55, -70);
    } else if (kind === "wreckage") {
      polygon([{ x: -145, y: -85 }, { x: -25, y: -115 }, { x: 10, y: -35 }, { x: 135, y: -75 }, { x: 80, y: 5 }, { x: 120, y: 115 }, { x: -15, y: 78 }, { x: -115, y: 125 }]);
      graphics.lineStyle(3, color, .5); graphics.lineBetween(-105, -55, 85, 90);
    } else if (kind === "shield-pylon") {
      polygon([{ x: 0, y: -145 }, { x: 88, y: -65 }, { x: 65, y: 115 }, { x: 0, y: 145 }, { x: -65, y: 115 }, { x: -88, y: -65 }]); graphics.strokeCircle(0, 10, 52);
    } else if (kind === "blast-door") {
      graphics.fillRect(-145, -125, 132, 250); graphics.strokeRect(-145, -125, 132, 250); graphics.fillRect(13, -125, 132, 250); graphics.strokeRect(13, -125, 132, 250); graphics.lineStyle(5, color, .5); graphics.lineBetween(-125, -100, -35, 100); graphics.lineBetween(125, -100, 35, 100);
    } else {
      polygon([{ x: 0, y: -145 }, { x: 115, y: 0 }, { x: 0, y: 145 }, { x: -115, y: 0 }]); graphics.strokeCircle(0, 0, 72); graphics.strokeCircle(0, 0, 38);
    }
    graphics.fillStyle(color, 0.8); graphics.fillCircle(0, 0, 22);
    return this.add.container(0, 0, [graphics]).setSize(280, 280);
  }

  private createBossDisplay(): Phaser.GameObjects.Container {
    const graphics = this.add.graphics();
    const accent = this.mission.bossColor;
    const geometry: BossGeometry = getBossProfile(this.mission.bossProfile).geometry;
    graphics.lineStyle(8, accent, 1);
    graphics.fillStyle(0x111820, 0.98);
    const polygon = (points: Array<{ x: number; y: number }>) => { graphics.fillPoints(points, true); graphics.strokePoints([...points, points[0]], false); };
    if (geometry === "carrier") {
      polygon([{ x: -300, y: 35 }, { x: -210, y: -110 }, { x: 0, y: -155 }, { x: 210, y: -110 }, { x: 300, y: 35 }, { x: 180, y: 145 }, { x: -180, y: 145 }]);
      graphics.fillStyle(0x263746, .98); graphics.fillRect(-122, -92, 244, 206);
      graphics.lineStyle(3, accent, .58); graphics.strokeRect(-122, -92, 244, 206);
      graphics.lineBetween(-210, -78, -122, -18); graphics.lineBetween(210, -78, 122, -18);
      graphics.lineBetween(-265, 30, -122, 45); graphics.lineBetween(265, 30, 122, 45);
      graphics.lineBetween(-95, 72, 95, 72); graphics.lineBetween(0, -92, 0, 114);
      graphics.fillStyle(0x55e8ff, .78); graphics.fillRect(-30, -126, 60, 28);
      graphics.fillStyle(accent, .88); graphics.fillRect(-250, 55, 90, 54); graphics.fillRect(160, 55, 90, 54);
      graphics.fillStyle(0x05090f, .96); graphics.fillRect(-232, 68, 54, 28); graphics.fillRect(178, 68, 54, 28);
    } else if (geometry === "crusher") {
      polygon([{ x: -270, y: -175 }, { x: -55, y: -65 }, { x: -55, y: 65 }, { x: -270, y: 175 }, { x: 270, y: 175 }, { x: 55, y: 65 }, { x: 55, y: -65 }, { x: 270, y: -175 }]);
      graphics.lineStyle(5, accent, .7); graphics.lineBetween(-260, -140, 260, 140); graphics.lineBetween(260, -140, -260, 140);
    } else if (geometry === "sentinel") {
      polygon([{ x: 0, y: -225 }, { x: 210, y: -115 }, { x: 255, y: 100 }, { x: 0, y: 220 }, { x: -255, y: 100 }, { x: -210, y: -115 }]);
      graphics.strokeCircle(0, 0, 145); graphics.fillStyle(accent, .82); graphics.fillCircle(0, 0, 75);
    } else if (geometry === "mimic") {
      polygon([{ x: 0, y: -235 }, { x: 72, y: -38 }, { x: 270, y: 55 }, { x: 95, y: 95 }, { x: 0, y: 210 }, { x: -95, y: 95 }, { x: -270, y: 55 }, { x: -72, y: -38 }]);
      graphics.lineStyle(3, 0xffffff, .7); graphics.strokeCircle(0, 18, 68);
    } else if (geometry === "golem") {
      polygon([{ x: -180, y: -190 }, { x: -55, y: -225 }, { x: 55, y: -225 }, { x: 180, y: -190 }, { x: 250, y: 45 }, { x: 145, y: 205 }, { x: -145, y: 205 }, { x: -250, y: 45 }]);
      graphics.lineStyle(12, accent, .75); graphics.lineBetween(-135, -100, -190, 125); graphics.lineBetween(135, -100, 190, 125);
    } else if (geometry === "mole") {
      polygon([{ x: 0, y: -255 }, { x: 185, y: -70 }, { x: 120, y: 160 }, { x: 0, y: 225 }, { x: -120, y: 160 }, { x: -185, y: -70 }]);
      graphics.fillStyle(accent, .82); for (let y = -185; y < 130; y += 65) graphics.fillTriangle(0, y - 35, -58, y + 28, 58, y + 28);
    } else if (geometry === "saucer") {
      graphics.fillEllipse(0, 30, 570, 250); graphics.strokeEllipse(0, 30, 570, 250); graphics.strokeEllipse(0, 30, 365, 150); graphics.fillStyle(accent, .82); graphics.fillCircle(0, -25, 78);
    } else if (geometry === "furnace") {
      polygon([{ x: -235, y: -145 }, { x: 0, y: -225 }, { x: 235, y: -145 }, { x: 275, y: 115 }, { x: 0, y: 220 }, { x: -275, y: 115 }]);
      graphics.fillStyle(accent, .72); graphics.fillRect(-180, -60, 360, 120); graphics.lineStyle(4, 0xffffff, .5); for (let x = -135; x <= 135; x += 90) graphics.lineBetween(x, -60, x, 60);
    } else if (geometry === "leviathan") {
      graphics.lineStyle(72, 0x111820, 1); graphics.beginPath(); graphics.moveTo(-265, 105); graphics.lineTo(-120, -65); graphics.lineTo(20, 75); graphics.lineTo(155, -105); graphics.lineTo(275, 25); graphics.strokePath();
      graphics.lineStyle(8, accent, 1); graphics.strokeCircle(190, -65, 95); graphics.fillStyle(accent, .8); graphics.fillCircle(210, -75, 28);
    } else if (geometry === "refinery") {
      graphics.fillRect(-290, -130, 580, 260); graphics.strokeRect(-290, -130, 580, 260); graphics.fillStyle(accent, .72); graphics.fillRect(-220, -205, 70, 335); graphics.fillRect(145, -170, 82, 300); graphics.lineStyle(4, accent, .65); graphics.strokeCircle(0, 0, 92);
    } else if (geometry === "centipede") {
      for (let index = -3; index <= 3; index += 1) { graphics.fillCircle(index * 82, Math.sin(index * 1.2) * 72, 72); graphics.strokeCircle(index * 82, Math.sin(index * 1.2) * 72, 72); }
      graphics.fillStyle(accent, .82); graphics.fillCircle(245, -10, 42);
    } else if (geometry === "frigate") {
      polygon([{ x: -310, y: 80 }, { x: -145, y: -120 }, { x: 185, y: -170 }, { x: 310, y: 0 }, { x: 170, y: 170 }, { x: -165, y: 135 }]);
      graphics.lineStyle(4, accent, .65); graphics.lineBetween(-210, 75, 220, -75); graphics.strokeCircle(80, 0, 70);
    } else if (geometry === "grid") {
      graphics.fillRect(-270, -170, 540, 340); graphics.strokeRect(-270, -170, 540, 340); graphics.lineStyle(5, accent, .72); for (let x = -180; x <= 180; x += 90) graphics.lineBetween(x, -170, x, 170); for (let y = -85; y <= 85; y += 85) graphics.lineBetween(-270, y, 270, y); graphics.fillStyle(accent, .86); graphics.fillRect(-55, -55, 110, 110);
    } else if (geometry === "dreadnought") {
      polygon([{ x: -315, y: 120 }, { x: -235, y: -145 }, { x: -75, y: -205 }, { x: 0, y: -135 }, { x: 75, y: -205 }, { x: 235, y: -145 }, { x: 315, y: 120 }, { x: 0, y: 205 }]);
      graphics.fillStyle(accent, .75); graphics.fillRect(-250, 60, 500, 72); graphics.strokeCircle(0, 15, 82);
    } else {
      polygon([{ x: 0, y: -250 }, { x: 95, y: -125 }, { x: 260, y: -175 }, { x: 205, y: 15 }, { x: 290, y: 155 }, { x: 80, y: 125 }, { x: 0, y: 235 }, { x: -80, y: 125 }, { x: -290, y: 155 }, { x: -205, y: 15 }, { x: -260, y: -175 }, { x: -95, y: -125 }]);
      graphics.lineStyle(5, accent, .7); graphics.strokeCircle(0, 0, 125); graphics.fillStyle(0xffffff, .85); graphics.fillCircle(0, 0, 38);
    }

    return this.add.container(0, 0, [graphics]).setSize(620, 460);
  }

  private spawnCollectible(kind: Extract<RailTarget["kind"], "shield-ring" | "gold-ring" | "laser-upgrade" | "bomb-pickup" | "wing-repair" | "checkpoint" | "objective-pickup">, x: number, y: number, z: number): RailTarget {
    return this.spawnTarget({
      kind, x, y, z, vx: 0, vy: 0, speed: kind === "checkpoint" ? 105 : 135,
      hp: 1, radius: kind === "checkpoint" ? 150 : 48, score: 0,
    });
  }

  private createCollectibleDisplay(kind: RailTarget["kind"]): Phaser.GameObjects.Arc {
    const colors: Partial<Record<RailTarget["kind"], number>> = {
      "shield-ring": 0x55e8ff,
      "gold-ring": 0xf3c969,
      "laser-upgrade": 0x72ef9d,
      "bomb-pickup": 0xff527d,
      "wing-repair": 0xffffff,
      checkpoint: 0xf3c969,
      "objective-pickup": this.mission.bossColor,
    };
    const color = colors[kind] ?? 0xffffff;
    const radius = kind === "checkpoint" ? 110 : 30;
    return this.add.circle(0, 0, radius, 0x02050a, 0.18)
      .setStrokeStyle(kind === "checkpoint" ? 8 : 6, color, 0.96);
  }

  private isCollectible(target: RailTarget): boolean {
    return this.isCollectibleKind(target.kind);
  }

  private isCollectibleKind(kind: RailTarget["kind"]): boolean {
    return ["shield-ring", "gold-ring", "laser-upgrade", "bomb-pickup", "wing-repair", "checkpoint", "objective-pickup"].includes(kind);
  }

  private collectTarget(target: RailTarget): void {
    if (target.kind === "shield-ring") {
      this.shield = Math.min(this.maxShield, this.shield + 34);
      this.showRadio("SYSTEM", "#55e8ff", "Shield ring recovered.");
    } else if (target.kind === "gold-ring") {
      this.goldRings += 1;
      this.shield = Math.min(this.maxShield, this.shield + 20);
      if (this.goldRings >= 3) {
        this.goldRings = 0;
        this.maxShield += 40;
        this.shield = this.maxShield;
        this.showRadio("SYSTEM", "#f3c969", "Gold ring set complete. Shield capacity increased.");
      }
    } else if (target.kind === "laser-upgrade") {
      this.laserLevel = Math.min(3, this.laserLevel + 1);
      if (!this.training) this.save.setCampaignLaserLevel(this.laserLevel);
      this.showRadio("SYSTEM", "#72ef9d", `Laser upgraded to level ${this.laserLevel}.`);
    } else if (target.kind === "bomb-pickup") {
      this.bombs = Math.min(9, this.bombs + 1);
      this.showRadio("BRAMBLE", "#72ef9d", "Smart bomb loaded.");
    } else if (target.kind === "wing-repair") {
      this.leftWing = 100;
      this.rightWing = 100;
      this.showRadio("MICA", "#55e8ff", "Wing structure restored.");
    } else if (target.kind === "checkpoint") {
      this.checkpointDistance = this.routeDistance;
      this.shield = Math.min(this.maxShield, this.shield + Math.ceil(this.maxShield * 0.35));
      this.leftWing = Math.min(100, this.leftWing + 25);
      this.rightWing = Math.min(100, this.rightWing + 25);
      this.showRadio("COMMAND", "#f3c969", "Checkpoint crossed. Field repairs complete.");
    } else if (target.kind === "objective-pickup") {
      this.objectiveProgress = Math.min(this.mission.objectiveTarget, this.objectiveProgress + 1);
      this.showRadio("COMMAND", "#f3c969", `Route objective ${this.objectiveProgress}/${this.mission.objectiveTarget}.`);
    }
    this.score += target.kind === "checkpoint" ? 500 : 100;
    this.audio.playSfx("sfx_pickup");
  }

  private enemyFire(target: RailTarget, x: number, y: number): void {
    const life = target.kind === "boss" ? 1.15 : 1.45;
    if (this.mission.objectiveType === "protect") {
      this.damageProtectedObjective(target.kind === "boss" ? (this.difficulty === "expert" ? 1.25 : 0.9) : (this.difficulty === "expert" ? 0.7 : 0.45));
    }
    if (target.kind === "boss") {
      const profile = getBossProfile(this.mission.bossProfile);
      const speed = this.bossPhase === 2 ? 310 : 260;
      const aimAngle = Math.atan2(this.shipY - y, this.shipX - x);
      if (profile.firePattern === "radial" || profile.firePattern === "spiral") {
        const count = profile.firePattern === "spiral" ? (this.bossPhase === 2 ? 14 : 11) : (this.bossPhase === 2 ? 12 : 10);
        const spin = this.time.now * (profile.firePattern === "spiral" ? 0.00135 : 0.0007);
        for (let index = 0; index < count; index += 1) {
          const angle = (index / count) * Math.PI * 2 + spin;
          this.createEnemyShot(x, y, Math.cos(angle) * speed, Math.sin(angle) * speed, 1.72, 5);
        }
        return;
      }
      if (profile.firePattern === "lattice") {
        const gap = Phaser.Math.Between(-2, 2);
        for (let lane = -3; lane <= 3; lane += 1) {
          if (lane === gap) continue;
          this.createEnemyShot(x + lane * 58, y, lane * 24, this.bossPhase === 2 ? 330 : 280, 1.78, 6);
        }
        return;
      }
      if (profile.firePattern === "fan" || profile.firePattern === "burst") {
        const count = profile.firePattern === "fan" ? (this.bossPhase === 2 ? 7 : 5) : 3;
        const spread = profile.firePattern === "fan" ? 0.19 : 0.08;
        for (let index = 0; index < count; index += 1) {
          const angle = aimAngle + (index - (count - 1) / 2) * spread;
          this.createEnemyShot(x, y, Math.cos(angle) * speed, Math.sin(angle) * speed, life, profile.firePattern === "burst" ? 7 : 5);
        }
        return;
      }
      if (profile.firePattern === "swarm" && this.targets.filter((candidate) => candidate.kind === "fighter").length < (this.bossPhase === 2 ? 8 : 5)) {
        this.spawnFormation(this.bossPhase === 2 ? 3 : 2, false);
      }
    }
    this.createEnemyShot(x, y, (this.shipX - x) / life, (this.shipY - y) / life, life, target.kind === "boss" ? 6 : 4);
  }

  private createEnemyShot(x: number, y: number, vx: number, vy: number, life: number, radius: number): void {
    const display = this.add.circle(x, y, radius, 0xff3153, 1)
      .setStrokeStyle(1, 0xffffff, 0.85).setDepth(76);
    this.enemyShots.push({ x, y, vx, vy, age: 0, life, display });
  }

  private fireLaser(time: number): void {
    this.lastShotAt = time;
    // Boss armor nodes are small on screen; use a wider acquisition cone so rapid fire
    // can finish weak points without pixel-perfect reticle placement.
    const lockRadius = this.bossActive ? 130 + this.laserLevel * 14 : 64 + this.laserLevel * 8;
    const target = this.findTargetAtReticle(lockRadius);
    const targetPoint = target ? this.projector.project(target) : { x: this.aimX, y: this.aimY };
    const color = this.laserLevel === 3 ? 0xf3c969 : 0x55e8ff;
    const wingPerformance = getWingPerformance(this.leftWing, this.rightWing);
    this.tracers.push(...wingPerformance.barrelOffsets.map((offset) => ({
      x1: this.shipX + offset, y1: this.shipY - 25, x2: targetPoint.x, y2: targetPoint.y,
      age: 0, life: 0.105, color, width: 2 + this.laserLevel,
    })));
    this.audio.playSfx("sfx_blaster", { volume: 0.34 });
    const vehicleDamage = this.mission.vehicle === "skimmer" ? 1.12 : this.mission.vehicle === "submersible" ? 0.92 : 1;
    if (target) this.hitTarget(target, 7 * this.laserLevel * vehicleDamage * wingPerformance.rapidDamageMultiplier);
  }

  private releaseCharge(time: number): void {
    const charge = Phaser.Math.Clamp((time - this.chargeStartedAt) / 900, 0, 1);
    if (charge < 0.28) return;
    const locked = this.targets.find((candidate) => candidate.id === this.chargeTargetId && candidate.hp > 0 && candidate.display.visible);
    const target = locked ?? this.findTargetAtReticle(charge >= 0.9 ? 150 : 95);
    this.chargeTargetId = 0;
    const point = target ? this.projector.project(target) : { x: this.aimX, y: this.aimY };
    this.tracers.push({
      x1: this.shipX, y1: this.shipY - 30, x2: point.x, y2: point.y,
      age: 0, life: 0.26, color: charge >= 0.9 ? 0xf3c969 : 0x55e8ff, width: 7 + charge * 9,
    });
    this.cameras.main.shake(110, 0.0035 * charge);
    this.audio.playSfx("sfx_laser", { volume: 0.65 });
    if (target) {
      const chargeMultiplier = this.mission.vehicle === "submersible" ? 1.45 : 1;
      // Boss armor and cores accept any solid charge; objective beacons still need full charge.
      const chargedHit = charge >= 0.9 || target.kind === "boss" || target.kind === "boss-part";
      this.hitTarget(target, (24 + charge * 52) * chargeMultiplier, chargedHit);
      if (charge >= 0.9) {
        this.targets
          .filter((candidate) => candidate !== target
            && !(this.mission.id === "regent_core" && candidate.kind === "beacon")
            && this.projector.distanceToReticle(candidate, point.x, point.y) < 120)
          .forEach((candidate) => this.hitTarget(candidate, 20, true));
      }
    }
  }

  private detonateBomb(): void {
    if (this.bombs <= 0 || this.missionOver) return;
    this.bombs -= 1;
    this.cameras.main.flash(280, 80, 230, 255, false);
    this.cameras.main.shake(500, 0.014);
    this.audio.playSfx("sfx_explosion");
    [...this.enemyShots].forEach((shot) => {
      shot.display.destroy();
      this.enemyShots.splice(this.enemyShots.indexOf(shot), 1);
    });
    const armorActive = this.targets.some((target) => target.kind === "boss-part");
    [...this.targets]
      .filter((target) => !this.isCollectible(target) && target.kind !== "protected" && !(target.kind === "boss" && armorActive))
      .forEach((target) => this.hitTarget(target, target.kind === "boss" ? 70 : 120));
  }

  private roll(direction: -1 | 1, time: number): void {
    if (time < this.rollReadyAt) return;
    this.rollReadyAt = time + 800;
    this.invulnerableUntil = time + 620;
    this.tweens.add({ targets: this.player, angle: this.player.angle + direction * 360, duration: 520, ease: "Sine.InOut" });
    this.enemyShots
      .filter((shot) => Math.hypot(shot.x - this.shipX, shot.y - this.shipY) < 125)
      .forEach((shot) => {
        shot.display.destroy();
        this.enemyShots.splice(this.enemyShots.indexOf(shot), 1);
        this.score += 25;
      });
  }

  private performUTurn(time: number): void {
    if (this.mission.mode !== "all-range" || time < this.uTurnReadyAt) return;
    this.uTurnReadyAt = time + 1800;
    this.arenaYaw = Phaser.Math.Angle.Wrap(this.arenaYaw + Math.PI);
    // Bosses stay in arena world space; updateTargets repositions them from arenaYaw.
    // Remapping them with Clamp(2050 - z) would force approach (z > 900) and keep z positive.
    this.targets.filter((target) => !target.parentId && target.kind !== "boss").forEach((target) => {
      target.x *= -1;
      target.z = Phaser.Math.Clamp(2050 - target.z, 320, 1850);
    });
    this.invulnerableUntil = time + 850;
    this.tweens.add({ targets: this.player, scaleY: 0.035, duration: 230, yoyo: true, ease: "Sine.InOut" });
    this.cameras.main.flash(120, 85, 232, 255, false);
    this.showRadio("SYSTEM", "#55e8ff", "High-energy U-turn complete.");
  }

  private rotateArena(angle: number): void {
    if (Math.abs(angle) < 0.0001) return;
    const cosine = Math.cos(angle);
    const sine = Math.sin(angle);
    this.targets.filter((target) => !target.parentId).forEach((target) => {
      const x = target.x;
      const z = target.z;
      target.x = x * cosine - z * sine;
      target.z = x * sine + z * cosine;
      if (target.kind !== "boss" && target.z < -500) target.z += 2300;
    });
  }

  private drawRadar(): void {
    this.radarLayer.clear();
    if (this.mission.mode !== "all-range") return;
    const cx = 875;
    const cy = 405;
    const radius = 48;
    this.radarLayer.fillStyle(0x02050a, 0.78);
    this.radarLayer.fillCircle(cx, cy, radius + 5);
    this.radarLayer.lineStyle(1, 0x55e8ff, 0.75);
    this.radarLayer.strokeCircle(cx, cy, radius);
    this.radarLayer.lineBetween(cx - radius, cy, cx + radius, cy);
    this.radarLayer.lineBetween(cx, cy - radius, cx, cy + radius);
    this.radarLayer.fillStyle(0xffffff, 1);
    this.radarLayer.fillTriangle(cx, cy - 6, cx - 4, cy + 5, cx + 4, cy + 5);
    this.targets.filter((target) => !target.parentId && !this.isCollectible(target)).slice(0, 18).forEach((target) => {
      const dx = Phaser.Math.Clamp(target.x / 1500, -1, 1) * radius;
      const dz = Phaser.Math.Clamp(target.z / 1800, -1, 1) * radius;
      const color = target.kind === "boss" ? 0xf3c969 : target.kind === "protected" ? 0x55e8ff : 0xff3153;
      this.radarLayer.fillStyle(color, 0.95);
      this.radarLayer.fillCircle(cx + dx, cy - dz, target.kind === "boss" || target.kind === "protected" ? 4 : 2);
    });
    this.radarLayer.lineStyle(2, 0xf3c969, 0.8);
    const headingX = Math.sin(this.arenaYaw) * 8;
    const headingY = Math.cos(this.arenaYaw) * 8;
    this.radarLayer.lineBetween(cx, cy, cx + headingX, cy - headingY);
  }

  private bossCloakAlpha(time = this.time.now): number {
    return 0.22 + (Math.sin(time * 0.0024) + 1) * 0.39;
  }

  private isBossCloaked(time = this.time.now): boolean {
    // Only deep cloak hides the core; keep a majority of the cycle targetable.
    return this.mission.bossPattern === "cloak" && this.bossCloakAlpha(time) < 0.38;
  }

  private findTargetAtReticle(radius: number, reticleX = this.aimX, reticleY = this.aimY): RailTarget | undefined {
    const bossParts = this.targets.filter((target) => target.kind === "boss-part");
    let candidates = this.targets.filter((target) => !this.isCollectible(target) && target.kind !== "protected" && (target.kind !== "boss" || bossParts.length === 0));
    const objectiveSignatures = candidates.filter((target) => target.kind === "beacon");
    if (this.mission.objectiveType === "charge" && objectiveSignatures.length > 0) {
      candidates = objectiveSignatures;
    } else if (this.bossActive && bossParts.length > 0) {
      candidates = bossParts;
    } else if (this.bossActive) {
      const core = candidates.filter((target) => target.kind === "boss");
      if (core.length > 0) candidates = core;
    }
    candidates = candidates.filter((target) => {
      if (target.kind === "boss" && this.isBossCloaked()) return false;
      return target.hp > 0 && target.display.visible;
    });
    return candidates
      .map((target) => ({ target, distance: this.projector.distanceToReticle(target, reticleX, reticleY) }))
      .filter(({ target, distance }) => distance <= Math.max(radius, this.projector.screenRadius(target.radius, target.z)))
      .sort((a, b) => a.distance - b.distance || a.target.z - b.target.z)[0]?.target;
  }

  private hitTarget(target: RailTarget, damage: number, charged = false): void {
    if (!this.targets.includes(target)) return;
    if (target.kind === "beacon" && this.mission.objectiveType === "charge" && !charged) {
      target.display.setAlpha(0.35);
      this.time.delayedCall(70, () => target.display?.active && target.display.setAlpha(1));
      return;
    }
    target.hp -= damage;
    target.display.setAlpha(0.48);
    this.time.delayedCall(45, () => target.display?.active && target.display.setAlpha(1));
    if (target.hp > 0) {
      if (target.kind === "boss" || target.kind === "boss-part") this.audio.playSfx("sfx_hit", { volume: 0.3 });
      return;
    }

    const position = this.projector.project(target);
    this.explodeAt(position.x, position.y, target.kind === "boss" ? 2.4 : 1);
    this.hits += target.kind === "boss" ? 10 : 1;
    this.combo = Math.min(9, this.combo + 1);
    this.bestCombo = Math.max(this.bestCombo, this.combo);
    this.comboExpires = this.time.now + 2600;
    this.score += Math.round(target.score * Math.max(1, this.combo) * (this.difficulty === "expert" ? 1.5 : 1));
    if (target.kind === "beacon" && target.objectiveDecoy) {
      this.showRadio("COMMAND", "#9d7dff", "False core. Reacquire the gold signature!");
    } else if (target.kind === "beacon") {
      this.objectiveProgress = Math.min(this.mission.objectiveTarget, this.objectiveProgress + 1);
      if (this.mission.id === "regent_core") {
        this.targets.filter((candidate) => candidate.kind === "beacon" && candidate !== target).forEach((candidate) => this.removeTarget(candidate));
      }
    }
    if (target.kind === "ace" && target.score >= 600 && this.mission.objectiveType === "rescue") {
      this.objectiveProgress = Math.min(this.mission.objectiveTarget, this.objectiveProgress + 1);
      const pilot = this.squad.find((member) => member.name === target.rescuePilot)
        ?? this.squad.find((member) => member.health > 0 && member.health < 100);
      if (pilot) pilot.health = Math.min(100, pilot.health + 15);
      this.showRadio(pilot?.name ?? "COMMAND", pilot?.color ?? "#f3c969", `Tail clear. Rescue ${this.objectiveProgress}/${this.mission.objectiveTarget}.`);
    }
    if (target.kind === "boss-part") this.showRadio("MICA", "#55e8ff", "Armor node destroyed. The core is opening!");
    const killedBoss = target.kind === "boss";
    const defeatedFighter = target.kind === "fighter" || target.kind === "ace";
    if (defeatedFighter) {
      if ((this.hits === 12 || this.hits === 36) && this.laserLevel < 3) {
        this.spawnCollectible("laser-upgrade", target.x, target.y + 40, Math.max(240, target.z + 80));
      } else if (this.hits % 24 === 0 && (this.leftWing < 100 || this.rightWing < 100)) {
        this.spawnCollectible("wing-repair", target.x, target.y + 40, Math.max(240, target.z + 80));
      } else if (this.hits % 20 === 0) {
        this.spawnCollectible("bomb-pickup", target.x, target.y + 40, Math.max(240, target.z + 80));
      } else if (this.hits % 14 === 0) {
        this.spawnCollectible("gold-ring", target.x, target.y + 40, Math.max(240, target.z + 80));
      } else if (this.hits % 8 === 0) {
        this.spawnCollectible("shield-ring", target.x, target.y + 40, Math.max(240, target.z + 80));
      }
    }
    this.removeTarget(target);
    if (killedBoss) this.completeMission();
  }

  private damagePlayer(amount: number, wing: "left" | "right", time: number): void {
    if (time < this.invulnerableUntil || this.missionOver) return;
    this.invulnerableUntil = time + 430;
    const difficultyDamage = this.difficulty === "expert" ? amount * 1.35 : amount;
    const absorbed = this.mission.vehicle === "skimmer" ? difficultyDamage * 0.78 : difficultyDamage;
    this.shield = Math.max(0, this.shield - absorbed);
    this.applyWingDamage(wing, amount * 0.7);
    this.cameras.main.flash(90, 255, 24, 61, false);
    this.cameras.main.shake(170, 0.008);
    this.player.setTint(0xff3855);
    this.time.delayedCall(100, () => this.player.active && this.player.clearTint());
    this.audio.playSfx("sfx_player_damage");
    if (this.shield <= 0) this.loseCraft();
  }

  private applyWingDamage(wing: "left" | "right", amount: number): void {
    const previousWing = wing === "left" ? this.leftWing : this.rightWing;
    if (wing === "left") this.leftWing = Math.max(0, this.leftWing - amount);
    else this.rightWing = Math.max(0, this.rightWing - amount);
    const currentWing = wing === "left" ? this.leftWing : this.rightWing;
    if (wingJustBroke(previousWing, currentWing)) {
      this.laserLevel = 1;
      if (!this.training) this.save.setCampaignLaserLevel(1);
      this.showRadio("SYSTEM", "#ff183d", `${wing.toUpperCase()} WING LOST. Handling and laser output reduced.`);
    }
  }

  private loseCraft(): void {
    if (this.lives <= 1) {
      this.failMission();
      return;
    }
    this.lives -= 1;
    this.shield = this.maxShield;
    this.leftWing = 100;
    this.rightWing = 100;
    this.laserLevel = 1;
    if (!this.training) this.save.setCampaignLaserLevel(1);
    this.targets.forEach((target) => target.display.destroy());
    this.targets = [];
    this.bossActive = false;
    this.bossSpawned = false;
    this.bossId = 0;
    this.bossPhase = 1;
    this.bossText.setVisible(false);
    this.bossBar.setVisible(false);
    this.audio.playMusic(this.mission.musicKey);
    this.routeDistance = this.checkpointDistance;
    if (this.checkpointDistance <= 0) {
      this.encounterBeatIndex = 0;
      this.checkpointSpawned = false;
    }
    this.spawnAt = this.missionElapsed + 1.6;
    // Longer post-loss invulnerability so checkpoint re-entry and boss re-engage are fair.
    this.invulnerableUntil = this.time.now + 2800;
    this.enemyShots.forEach((shot) => shot.display.destroy());
    this.enemyShots = [];
    this.player.setPosition(480, 470);
    this.shipX = 480;
    this.shipY = 470;
    this.cameras.main.flash(500, 85, 232, 255, false);
    this.showRadio("COMMAND", "#ff8a3d", `${this.checkpointDistance > 0 ? "Checkpoint restart" : "Route restart"}. Replacement craft deployed; ${this.lives} remaining.`);
  }

  private explodeAt(x: number, y: number, scale: number): void {
    const flash = this.add.circle(x, y, 12 * scale, 0xffffff, 0.95).setDepth(95);
    const ring = this.add.circle(x, y, 18 * scale, 0xff8a3d, 0.2).setStrokeStyle(3, 0xff8a3d, 0.9).setDepth(94);
    this.tweens.add({ targets: [flash, ring], scale: 5, alpha: 0, duration: 330 * scale, onComplete: () => { flash.destroy(); ring.destroy(); } });
    this.audio.playSfx("sfx_explosion", { volume: Math.min(0.9, 0.3 + scale * 0.2) });
  }

  private removeTarget(target: RailTarget): void {
    if (!this.targets.includes(target)) return;
    if (target.kind === "boss") {
      this.targets.filter((candidate) => candidate.parentId === target.id).forEach((part) => this.removeTarget(part));
    }
    target.display.destroy();
    this.targets.splice(this.targets.indexOf(target), 1);
  }

  private showMissionIntro(): void {
    const mode = this.training ? "GUIDED FLIGHT SIMULATION" : this.mission.mode === "all-range" ? "ALL-RANGE MISSION" : "3D SCROLL MISSION";
    const title = this.add.text(480, 198, this.mission.displayName, {
      fontFamily: "monospace", fontSize: "46px", color: "#ffffff", fontStyle: "bold", letterSpacing: 5,
    }).setOrigin(0.5).setDepth(150).setAlpha(0);
    const subtitle = this.add.text(480, 254, `${this.mission.sectorCode} // ${mode}`, {
      fontFamily: "monospace", fontSize: "13px", color: "#f3c969", letterSpacing: 3,
    }).setOrigin(0.5).setDepth(150).setAlpha(0);
    this.tweens.add({ targets: [title, subtitle], alpha: 1, duration: 350, yoyo: true, hold: 1300, onComplete: () => { title.destroy(); subtitle.destroy(); } });
    this.time.delayedCall(1800, () => this.showRadio("COMMAND", "#f3c969", this.mission.briefing));
  }

  private showRadio(name: string, color: string, copy: string): void {
    this.radioName.setText(name).setColor(color);
    this.radioCopy.setText(copy);
    const portraits: Record<string, string> = { KITE: "portrait_kite", MICA: "portrait_mica", BRAMBLE: "portrait_bramble" };
    this.radioPortrait.setTexture(portraits[name] ?? "portrait_command");
    this.radioPanel.setAlpha(1).setY(372);
    this.tweens.killTweensOf(this.radioPanel);
    this.tweens.add({ targets: this.radioPanel, alpha: 0, y: 384, delay: 3300, duration: 420 });
  }

  private completeMission(): void {
    if (this.missionOver) return;
    this.missionOver = true;
    this.bossActive = false;
    const hardRoute = this.isMissionObjectiveComplete();
    this.bossText.setText(hardRoute ? "MISSION ACCOMPLISHED" : "MISSION COMPLETE");
    this.bossBar.setVisible(false);
    this.cameras.main.flash(500, 255, 210, 120, false);
    const medal = this.hits >= this.mission.medalHits && this.squad.every((pilot) => pilot.health > 0);
    if (hardRoute) this.audio.playSfx("sfx_objective", { volume: 0.8 });
    this.game.registry.set("campaignSquad", this.squad.map(({ name, health }) => ({ name, health })));
    this.time.delayedCall(1900, () => {
      this.scene.start("Results", {
        score: this.score,
        kills: this.hits,
        combo: this.bestCombo,
        missionName: this.mission.displayName,
        missionId: this.mission.id,
        medal,
        hardRoute,
        objectiveProgress: this.getObjectiveProgress(),
        objectiveTarget: this.mission.objectiveTarget,
        nextMissions: this.mission.next,
        squad: this.squad.map(({ name, color, health }) => ({ name, color, health })),
        training: this.training,
      });
    });
  }

  private getObjectiveProgress(): number {
    if (this.mission.objectiveType === "protect") {
      return this.protectedIntegrity >= 50 ? 1 : 0;
    }
    if (this.mission.objectiveType === "survive") {
      return this.leftWing > 0 && this.rightWing > 0 && this.squad.every((pilot) => pilot.health > 0) ? 1 : 0;
    }
    return this.objectiveProgress;
  }

  private damageProtectedObjective(amount: number): void {
    if (this.mission.objectiveType !== "protect" || this.protectedIntegrity <= 0) return;
    this.protectedIntegrity = Math.max(0, this.protectedIntegrity - Math.max(0, amount));
    const target = this.targets.find((candidate) => candidate.kind === "protected");
    if (target) {
      target.hp = this.protectedIntegrity;
      target.display.setAlpha(this.protectedIntegrity > 50 ? 1 : 0.45 + Math.sin(this.time.now * 0.02) * 0.2);
    }
    if (this.protectedIntegrity < 50 && this.protectedIntegrity + amount >= 50) {
      this.showRadio("COMMAND", "#ff183d", "Protected structure below fifty percent. Hard route condition lost!");
    }
  }

  private isMissionObjectiveComplete(): boolean {
    return this.getObjectiveProgress() >= this.mission.objectiveTarget;
  }

  private failMission(): void {
    if (this.missionOver) return;
    this.missionOver = true;
    this.audio.stopMusic();
    this.cameras.main.fadeOut(900, 255, 30, 45);
    const text = this.add.text(480, 250, "SHIP LOST", {
      fontFamily: "monospace", fontSize: "44px", color: "#ff183d", letterSpacing: 5,
    }).setOrigin(0.5).setDepth(160);
    this.time.delayedCall(1600, () => {
      text.destroy();
      this.scene.start("Results", {
        score: this.score, kills: this.hits, combo: this.bestCombo,
        missionName: this.mission.displayName, missionId: this.mission.id, failed: true,
      });
    });
  }

  private readonly preventContextMenu = (event: Event): void => event.preventDefault();
}
