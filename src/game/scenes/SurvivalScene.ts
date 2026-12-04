import Phaser from "phaser";
import { DEPTH, FONT_SIZES, UI_COLORS } from "../config/constants";
import { EnemyShip } from "../entities/enemies/EnemyShip";
import { GameSession } from "../systems/GameSession";
import { GridFormation } from "../systems/GridFormation";
import { PlaySession } from "../systems/PlaySession";
import { WaveGenerator } from "../systems/WaveGenerator";
import { MissionResult } from "../utils/types";

const WAVE_BANNER_MS = 2000;
const INTER_WAVE_PAUSE_MS = 3000;
const SCORE_MULT_PER_WAVE = 0.05;

interface StarData {
  x: number;
  y: number;
  size: number;
  brightness: number;
}

interface StarLayer {
  graphics: Phaser.GameObjects.Graphics;
  stars: StarData[];
  speed: number;
  tintR: number;
  tintG: number;
  tintB: number;
}

const enum SurvivalState {
  STARTING,
  WAVE_BANNER,
  FIGHTING,
  WAVE_CLEARED,
  GAME_OVER,
}

export class SurvivalScene extends Phaser.Scene {
  private play!: PlaySession;
  private waveGenerator!: WaveGenerator;

  private waveNumber = 0;
  private state: SurvivalState = SurvivalState.STARTING;
  private scoreMultiplier = 1.0;

  private waveBannerText!: Phaser.GameObjects.Text;
  private waveCounterText!: Phaser.GameObjects.Text;
  private multiplierText!: Phaser.GameObjects.Text;
  private starLayers: StarLayer[] = [];

  constructor() {
    super("Survival");
  }

  create() {
    this.cameras.main.fadeIn(500, 0, 0, 0);

    this.play = new PlaySession({
      scene: this,
      missionId: "border_orbit",
      clampMode: "screen",
      bossMode: "survival",
    });
    this.play.init();
    this.play.scoreMultFn = () => this.scoreMultiplier;

    this.waveGenerator = new WaveGenerator(this);

    this.play.wireEvents({
      onPlayerDeath: () => this.handleGameOver(),
      scoreMultiplier: () => this.scoreMultiplier,
    });
    this.play.wireCollisions();

    this.createStarfield();
    this.createSurvivalHUD();

    this.waveNumber = 0;
    this.play.score = 0;
    this.play.comboKills = 0;
    this.scoreMultiplier = 1.0;
    this.setState(SurvivalState.STARTING);

    this.showBanner("SURVIVAL MODE", UI_COLORS.TEAL_BRIGHT);
    this.time.delayedCall(2000, () => {
      this.startNextWave();
    });

    this.play.synthAudio.startMusic("border_orbit");
  }

  update(time: number, rawDelta: number) {
    const delta = Math.min(rawDelta, 33);

    if (this.state === SurvivalState.GAME_OVER) {
      return;
    }

    this.updateStarfield(delta);

    const alive = this.play.updateFrame(
      time,
      delta,
      { missionTitle: `WAVE ${this.waveNumber}`, objectives: [] },
    );
    if (!alive) {
      return;
    }

    if (this.state === SurvivalState.FIGHTING) {
      const aliveCount = this.play.countAliveEnemies();
      if (aliveCount <= 0 && !this.play.boss?.active) {
        this.setState(SurvivalState.WAVE_CLEARED);
        this.time.delayedCall(INTER_WAVE_PAUSE_MS, () => {
          if (this.state === SurvivalState.WAVE_CLEARED) {
            this.startNextWave();
          }
        });
      }
    }

    this.waveCounterText.setText(`WAVE ${this.waveNumber}`);
    this.multiplierText.setText(`x${this.scoreMultiplier.toFixed(2)}`);
  }

  private setState(newState: SurvivalState) {
    this.state = newState;
  }

  private startNextWave() {
    this.waveNumber += 1;
    this.scoreMultiplier = 1.0 + (this.waveNumber - 1) * SCORE_MULT_PER_WAVE;
    this.setState(SurvivalState.WAVE_BANNER);

    const isBossWave = this.waveNumber > 0 && this.waveNumber % 5 === 0;
    const bannerColor = isBossWave ? UI_COLORS.RED : UI_COLORS.GOLD;
    const bannerLabel = isBossWave ? `BOSS WAVE ${this.waveNumber}` : `WAVE ${this.waveNumber}`;
    this.showBanner(bannerLabel, bannerColor);

    this.time.delayedCall(WAVE_BANNER_MS, () => {
      if (this.state !== SurvivalState.WAVE_BANNER) return;
      this.setState(SurvivalState.FIGHTING);
      this.spawnWaveEnemies();
    });
  }

  private spawnWaveEnemies() {
    const spawnList = this.waveGenerator.generateWave(this.waveNumber, 1);
    const isBossWave = this.waveNumber > 0 && this.waveNumber % 5 === 0;

    if (isBossWave) {
      const bossId = this.waveGenerator.getBossForWave(this.waveNumber);
      const bx = this.scale.width * 0.5;
      const by = this.scale.height * 0.18;
      const hullMult = this.waveGenerator.getHullMultiplier(this.waveNumber);
      this.play.synthAudio.play("boss_warning");
      this.play.fxSystem.playBossWarning(() => {
        this.play.spawnBoss(bossId, bx, by, { hullMultiplier: hullMult });
      });
      return;
    }

    const screenW = this.scale.width;
    const hullMult = this.waveGenerator.getHullMultiplier(this.waveNumber);
    const spawned: EnemyShip[] = [];

    for (const entry of spawnList) {
      for (let i = 0; i < entry.count; i++) {
        const spawnX = Phaser.Math.Between(screenW * 0.1, screenW * 0.9);
        const spawnY = Phaser.Math.Between(-200, -50);
        const enemy = this.play.spawnSystem.spawnEnemy(entry.enemyId, spawnX, spawnY);
        if (enemy) {
          enemy.hull = Math.floor(enemy.hull * hullMult);
          enemy.shield = Math.floor(enemy.shield * hullMult);
          spawned.push(enemy);
        }
      }
    }

    if (spawned.length >= 2) {
      const cols = Math.min(spawned.length, Math.max(5, Math.min(10, Math.ceil(spawned.length / 4))));
      const grid = new GridFormation(this);
      const slots = GridFormation.assignGrid(spawned, cols);
      spawned.forEach((enemy, i) => {
        grid.addMember(enemy, slots[i].row, slots[i].col);
      });
      this.play.activeGrid = grid;
    }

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
  }

  private handleGameOver() {
    this.setState(SurvivalState.GAME_OVER);
    this.play.saveService.recordSurvivalScore(this.waveNumber, this.play.score);

    const stats = this.play.combatSystem.getStats();
    const result: MissionResult = {
      missionId: "survival",
      score: this.play.score,
      kills: stats.kills,
      damageTaken: stats.damageTaken,
      rank: stats.rank,
      optionalCompleted: false,
      salvageEarned: 0,
      shotsFired: stats.shotCount,
      accuracy: stats.shotCount > 0 ? (stats.hitCount / stats.shotCount) * 100 : 0,
      maxCombo: stats.maxCombo,
    };
    GameSession.lastResult = result;

    this.play.fxSystem.playPlayerDeath(this.play.player.x, this.play.player.y, () => {
      this.play.synthAudio.stopMusic();
      this.cameras.main.fadeOut(600, 0, 0, 0);
      this.cameras.main.once("camerafadeoutcomplete", () => {
        this.scene.start("Results");
      });
    });
  }

  private createStarfield() {
    const w = this.scale.width;
    const h = this.scale.height;
    const configs = [
      { count: 100, sizeRange: [0.3, 0.8], speed: 0.3, depth: DEPTH.STARFIELD_FAR, tintR: 160, tintG: 170, tintB: 220 },
      { count: 60, sizeRange: [0.6, 1.2], speed: 0.6, depth: DEPTH.STARFIELD_MID, tintR: 180, tintG: 180, tintB: 210 },
      { count: 30, sizeRange: [1.0, 1.8], speed: 1.0, depth: DEPTH.STARFIELD_NEAR, tintR: 200, tintG: 190, tintB: 230 },
    ];

    this.starLayers = configs.map((cfg) => {
      const gfx = this.add.graphics().setDepth(cfg.depth).setScrollFactor(0);
      const stars: StarData[] = [];
      for (let i = 0; i < cfg.count; i++) {
        stars.push({
          x: Math.random() * w,
          y: Math.random() * h,
          size: cfg.sizeRange[0] + Math.random() * (cfg.sizeRange[1] - cfg.sizeRange[0]),
          brightness: 0.4 + Math.random() * 0.6,
        });
      }
      return { graphics: gfx, stars, speed: cfg.speed, tintR: cfg.tintR, tintG: cfg.tintG, tintB: cfg.tintB };
    });
  }

  private updateStarfield(delta: number) {
    const w = this.scale.width;
    const h = this.scale.height;
    const scrollSpeed = 40 * (delta / 1000);

    for (const layer of this.starLayers) {
      const gfx = layer.graphics;
      gfx.clear();
      for (const star of layer.stars) {
        star.y += layer.speed * scrollSpeed;
        if (star.y > h + 4) {
          star.y = -4;
          star.x = Math.random() * w;
        }
        const twinkle = 0.7 + 0.3 * Math.sin(this.time.now * 0.003 + star.x * 0.5);
        const alpha = star.brightness * twinkle;
        const b = star.brightness;
        const r = Math.min(255, Math.floor(120 + b * layer.tintR * 0.5));
        const g = Math.min(255, Math.floor(120 + b * layer.tintG * 0.5));
        const bl = Math.min(255, Math.floor(120 + b * layer.tintB * 0.5));
        gfx.fillStyle(Phaser.Display.Color.GetColor(r, g, bl), alpha);
        gfx.fillCircle(star.x, star.y, star.size);
      }
    }
  }

  private createSurvivalHUD() {
    const w = this.scale.width;

    this.waveBannerText = this.add
      .text(w * 0.5, this.scale.height * 0.35, "", {
        fontFamily: "monospace",
        fontSize: FONT_SIZES.XXL,
        color: UI_COLORS.GOLD,
        stroke: "#000000",
        strokeThickness: 4,
        align: "center",
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.WARNING)
      .setScrollFactor(0)
      .setAlpha(0);

    this.waveCounterText = this.add
      .text(w * 0.5, 12, "WAVE 0", {
        fontFamily: "monospace",
        fontSize: FONT_SIZES.MD,
        color: UI_COLORS.TEAL,
        stroke: "#000000",
        strokeThickness: 2,
      })
      .setOrigin(0.5, 0)
      .setDepth(DEPTH.HUD)
      .setScrollFactor(0);

    this.multiplierText = this.add
      .text(w - 12, 12, "x1.00", {
        fontFamily: "monospace",
        fontSize: FONT_SIZES.SM,
        color: UI_COLORS.GOLD,
        stroke: "#000000",
        strokeThickness: 2,
      })
      .setOrigin(1, 0)
      .setDepth(DEPTH.HUD)
      .setScrollFactor(0);
  }

  private showBanner(text: string, color: string) {
    this.waveBannerText.setText(text);
    this.waveBannerText.setColor(color);
    this.waveBannerText.setAlpha(1);
    this.waveBannerText.setScale(0.5);

    this.tweens.add({
      targets: this.waveBannerText,
      scaleX: 1,
      scaleY: 1,
      duration: 300,
      ease: "Back.easeOut",
    });

    this.time.delayedCall(WAVE_BANNER_MS - 300, () => {
      this.tweens.add({
        targets: this.waveBannerText,
        alpha: 0,
        duration: 300,
        ease: "Power2",
      });
    });
  }
}
