import Phaser from "phaser";
import bossesData from "../../data/bosses.json";
import { Boss } from "../entities/enemies/Boss";
import { EnemyShip } from "../entities/enemies/EnemyShip";
import { PlayerShip } from "../entities/player/PlayerShip";
import { BossDefinition } from "../utils/types";
import { CombatSystem } from "./CombatSystem";
import { FXSystem } from "./FXSystem";
import { ProjectileManager } from "./ProjectileManager";
import { SpawnSystem } from "./SpawnSystem";
import { SynthAudio } from "./SynthAudio";
import { PickupService } from "./PickupService";

const bossDefs = Object.fromEntries(
  (bossesData as { bosses: BossDefinition[] }).bosses.map((b) => [b.id, b]),
) as Record<string, BossDefinition>;

export type BossCombatMode = "campaign" | "survival";

export interface BossSpawnOptions {
  hullMultiplier?: number;
  onCampaignDefeated?: () => void;
}

export class BossCombatHandler {
  boss: Boss | null = null;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly mode: BossCombatMode,
    private readonly player: PlayerShip,
    private readonly enemies: Phaser.Physics.Arcade.Group,
    private readonly combatSystem: CombatSystem,
    private readonly projectileManager: ProjectileManager,
    private readonly spawnSystem: SpawnSystem,
    private readonly fxSystem: FXSystem,
    private readonly synthAudio: SynthAudio,
    private readonly pickupService: PickupService,
    private readonly getScore: () => number,
    private readonly setScore: (score: number) => void,
    private readonly scoreMultiplier?: () => number,
  ) {}

  spawnBoss(bossId: string, x: number, y: number, options: BossSpawnOptions = {}) {
    if (this.boss?.active) {
      return;
    }
    const baseBossDef = bossDefs[bossId];
    if (!baseBossDef) {
      return;
    }

    const dm = this.combatSystem.difficultyMult;
    const hullMult = (options.hullMultiplier ?? 1) * dm.bossHull;
    const bossDef: BossDefinition = {
      ...baseBossDef,
      hull: Math.floor(baseBossDef.hull * hullMult),
      shield: Math.floor(baseBossDef.shield * dm.bossShield),
      weakPoints: baseBossDef.weakPoints.map((wp) => ({
        ...wp,
        hp: Math.floor(wp.hp * hullMult),
      })),
    };

    const cam = this.scene.cameras.main;
    const entryY = this.mode === "campaign" ? cam.scrollY - 100 : -100;
    this.boss = new Boss(this.scene, x, entryY);
    this.boss.initialize(bossDef);
    if (this.mode === "campaign") {
      this.bindBossFx(this.boss);
    }
    this.boss.setActive(false);

    this.scene.tweens.add({
      targets: this.boss,
      y,
      duration: 1500,
      ease: "Power2",
      onComplete: () => {
        if (this.boss) {
          this.boss.setActive(true);
        }
      },
    });

    this.boss.on("bossattack", (attack: { phase: number; angle: number }) => {
      this.handleBossAttack(attack, x, y);
    });

    if (this.mode === "campaign") {
      this.wireCampaignBossEvents(x, y);
    }
  }

  private wireCampaignBossEvents(spawnX: number, spawnY: number) {
    if (!this.boss) return;

    this.boss.on("weakpointdestroyed", () => {
      this.fxSystem.spawnEffect("explosion", this.boss?.x ?? spawnX, this.boss?.y ?? spawnY);
      this.fxSystem.spawnWeakpointBurst(this.boss?.x ?? spawnX, this.boss?.y ?? spawnY);
    });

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
      for (let i = 0; i < 8; i++) {
        const angle = (Math.PI * 2 / 8) * i;
        this.projectileManager.fire({ id: "e_boss_flak", x: data.x, y: data.y, angle, source: "enemy" });
      }
      this.scene.cameras.main.shake(100, 0.004);
    });

    this.boss.on("flametrail", (data: { x: number; y: number }) => {
      for (let i = 0; i < 5; i++) {
        const angle = Math.PI / 2 + Phaser.Math.FloatBetween(-0.6, 0.6);
        this.projectileManager.fire({
          id: "e_flame_glob",
          x: data.x + (i - 2) * 20,
          y: data.y,
          angle,
          source: "enemy",
        });
      }
    });
  }

  private handleBossAttack(attack: { phase: number; angle: number }, spawnX: number, spawnY: number) {
    const bx = this.boss?.x ?? spawnX;
    const by = this.boss?.y ?? spawnY;

    if (this.mode === "survival") {
      this.handleSurvivalBossAttack(attack, bx, by);
      return;
    }

    if (attack.phase === 1) {
      const shots = 5;
      for (let i = 0; i < shots; i++) {
        const spread = Phaser.Math.DegToRad(-20 + (40 / Math.max(1, shots - 1)) * i);
        this.projectileManager.fire({ id: "e_boss_flak", x: bx, y: by, angle: attack.angle + spread, source: "enemy" });
      }
    } else if (attack.phase === 2) {
      const attackType = Math.random() > 0.5 ? "homing" : "spread";
      if (attackType === "homing") {
        for (let i = 0; i < 3; i++) {
          this.scene.time.delayedCall(i * 150, () => {
            const shot = this.projectileManager.fire({
              id: "e_boss_homing",
              x: bx,
              y: by,
              angle: attack.angle + Phaser.Math.FloatBetween(-0.3, 0.3),
              source: "enemy",
            });
            if (shot) shot.target = this.player;
          });
        }
      } else {
        const shots = 7;
        for (let i = 0; i < shots; i++) {
          const spread = Phaser.Math.DegToRad(-35 + (70 / Math.max(1, shots - 1)) * i);
          this.projectileManager.fire({ id: "e_boss_flak", x: bx, y: by, angle: attack.angle + spread, source: "enemy" });
        }
        this.projectileManager.fire({ id: "e_boss_lance", x: bx, y: by, angle: attack.angle, source: "enemy" });
      }
    } else {
      const spiralShots = 12;
      const spiralBase = this.scene.time.now * 0.003;
      for (let i = 0; i < spiralShots; i++) {
        const spiralAngle = spiralBase + (Math.PI * 2 / spiralShots) * i;
        this.projectileManager.fire({ id: "e_spiral_orb", x: bx, y: by, angle: spiralAngle, source: "enemy" });
      }
      for (let i = 0; i < 2; i++) {
        this.scene.time.delayedCall(i * 200, () => {
          const shot = this.projectileManager.fire({ id: "e_boss_homing", x: bx, y: by, angle: attack.angle, source: "enemy" });
          if (shot) shot.target = this.player;
        });
      }
    }
  }

  private handleSurvivalBossAttack(attack: { phase: number; angle: number }, bx: number, by: number) {
    if (attack.phase === 1) {
      const shots = 5;
      for (let i = 0; i < shots; i++) {
        const spread = ((i - (shots - 1) / 2) / shots) * 0.8;
        this.projectileManager.fire({
          id: "e_boss_flak",
          x: bx,
          y: by,
          angle: Math.PI / 2 + spread,
          source: "enemy",
        });
      }
    } else if (attack.phase === 2) {
      this.projectileManager.fire({
        id: "e_boss_homing",
        x: bx,
        y: by,
        angle: Math.PI / 2,
        source: "enemy",
        target: this.player,
      });
      for (let i = 0; i < 3; i++) {
        const spread = ((i - 1) / 3) * 0.6;
        this.projectileManager.fire({
          id: "e_boss_lance",
          x: bx,
          y: by,
          angle: Math.PI / 2 + spread,
          source: "enemy",
        });
      }
    } else {
      const spiralCount = 8;
      for (let i = 0; i < spiralCount; i++) {
        const spiralAngle = attack.angle + (i / spiralCount) * Math.PI * 2;
        this.projectileManager.fire({
          id: "e_spiral_orb",
          x: bx,
          y: by,
          angle: spiralAngle,
          source: "enemy",
        });
      }
      this.projectileManager.fire({
        id: "e_boss_homing",
        x: bx,
        y: by,
        angle: Math.PI / 2,
        source: "enemy",
        target: this.player,
      });
    }
  }

  bindBossFx(boss: Boss) {
    boss.removeAllListeners("telegraph");
    boss.on("telegraph", (info: { type: string; x: number; y: number; angle?: number; radius?: number }) => {
      if (info.type === "lance") {
        const length = this.scene.cameras.main.height * 0.9;
        this.fxSystem.warnSniperLine(
          info.x,
          info.y,
          info.x + Math.cos(info.angle ?? Math.PI / 2) * length,
          info.y + Math.sin(info.angle ?? Math.PI / 2) * length,
          620,
        );
      } else if (info.type === "burst") {
        this.fxSystem.warnRing(info.x, info.y, info.radius ?? 80, 520, 0xff7744);
      } else if (info.type === "swarm") {
        this.fxSystem.warnReticle(info.x, info.y, 34, 620, 0xffcc66, "LOCK");
      } else {
        this.fxSystem.warnReticle(info.x, info.y, info.radius ?? 24, 480, 0xff6666);
      }
    });
  }

  updateBoss(time: number, options: BossSpawnOptions = {}) {
    if (!this.boss || !this.boss.active) {
      return;
    }

    const cam = this.scene.cameras.main;
    if (this.mode === "campaign") {
      this.boss.y = cam.scrollY + cam.height * 0.18;
    } else {
      this.boss.y = this.scene.scale.height * 0.18;
    }

    const transitioned = this.boss.updatePattern(time, this.player);
    if (transitioned) {
      this.projectileManager.clearEnemyProjectiles();
      this.scene.cameras.main.shake(this.boss.phase === 2 ? 180 : 220, this.boss.phase === 2 ? 0.005 : 0.007);
      if (this.mode === "campaign") {
        this.fxSystem.playBossPhaseTransition(this.boss.x, this.boss.y, this.boss.phase);
        this.fxSystem.spawnDebrisBurst(
          this.boss.x,
          this.boss.y,
          this.boss.phase === 2 ? 10 : 16,
          this.boss.phase === 2 ? 0xffcc66 : 0xff6644,
          true,
        );
      }
      this.synthAudio.play("boss_phase");
    }

    if (this.mode === "campaign") {
      this.fxSystem.renderBossWeakPoints(this.boss.x, this.boss.y, this.boss.weakPoints, this.boss.displayWidth);
    }

    if (this.boss.hull <= 0) {
      if (this.mode === "campaign") {
        this.handleCampaignBossDeath(options.onCampaignDefeated);
      } else {
        this.handleSurvivalBossDeath();
      }
    }
  }

  private handleCampaignBossDeath(onDefeated?: () => void) {
    if (!this.boss) return;
    const bx = this.boss.x;
    const by = this.boss.y;
    const bw = this.boss.displayWidth;
    const bh = this.boss.displayHeight;
    this.fxSystem.spawnBossDeathSequence(bx, by, bw, bh);
    this.synthAudio.play("explosion_large");
    this.fxSystem.hitStop(120, 0.03);
    this.player.setInvulnerable();

    const dyingBoss = this.boss;
    dyingBoss.setActive(false);
    this.scene.time.delayedCall(1800, () => {
      dyingBoss.setVisible(false);
    });

    const deathDuration = this.fxSystem.bossDeathDurationMs;
    this.scene.time.delayedCall(deathDuration + 600, () => {
      if (dyingBoss.scene) {
        dyingBoss.destroy();
      }
      onDefeated?.();
    });
    this.boss = null;
  }

  private handleSurvivalBossDeath() {
    if (!this.boss) return;
    this.fxSystem.spawnExplosionForEnemy(this.boss.x, this.boss.y, "ace");
    const mult = this.scoreMultiplier?.() ?? 1;
    const points = Math.floor(2000 * mult);
    this.setScore(this.getScore() + points);
    this.fxSystem.spawnPickupText(this.boss.x, this.boss.y - 12, `+${points}`, "#ffdd44");
    this.pickupService.spawnPickup(this.boss.x, this.boss.y);
    this.pickupService.spawnPickup(this.boss.x - 30, this.boss.y + 20);
    this.pickupService.spawnPickup(this.boss.x + 30, this.boss.y + 20);
    this.boss.destroy();
    this.boss = null;
  }
}
