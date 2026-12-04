import Phaser from "phaser";
import { COMBO_THRESHOLDS, COMBO_WINDOW_MS, DifficultyMultipliers, LOW_HEALTH_THRESHOLD, RANK_THRESHOLDS } from "../config/constants";
import { PlayerShip, SupportMode } from "../entities/player/PlayerShip";
import { ProjectileManager } from "./ProjectileManager";
import { EnemyShip } from "../entities/enemies/EnemyShip";
import { Boss } from "../entities/enemies/Boss";
import { DamageSource, ProjectileDefinition } from "../utils/types";
import { SaveService } from "./SaveService";
import { UpgradeMods, UpgradeService } from "./UpgradeService";
import { WeaponSystem } from "./WeaponSystem";

export const projectileDefinitions: Record<string, ProjectileDefinition> = {
  p_blast: { id: "p_blast", friendly: true, speed: 420, lifetimeMs: 1100, hitbox: { w: 4, h: 4 }, damage: 8, splashRadius: 0, pierce: 0, homing: false },
  p_charge_0: { id: "p_charge_0", friendly: true, speed: 360, lifetimeMs: 1200, hitbox: { w: 6, h: 6 }, damage: 12, splashRadius: 0, pierce: 0, homing: false },
  p_charge_1: { id: "p_charge_1", friendly: true, speed: 340, lifetimeMs: 1300, hitbox: { w: 10, h: 10 }, damage: 28, splashRadius: 16, pierce: 1, homing: false },
  p_charge_2: { id: "p_charge_2", friendly: true, speed: 320, lifetimeMs: 1400, hitbox: { w: 14, h: 14 }, damage: 52, splashRadius: 24, pierce: 2, homing: false },
  p_charge_3: { id: "p_charge_3", friendly: true, speed: 300, lifetimeMs: 1500, hitbox: { w: 18, h: 18 }, damage: 70, splashRadius: 24, pierce: 5, homing: false },
  p_missile: { id: "p_missile", friendly: true, speed: 120, lifetimeMs: 2200, hitbox: { w: 8, h: 8 }, damage: 28, splashRadius: 12, pierce: 0, homing: true, maxSpeed: 250, turnRateDeg: 220, armingMs: 120 },
  p_drone_bolt: { id: "p_drone_bolt", friendly: true, speed: 360, lifetimeMs: 1000, hitbox: { w: 4, h: 4 }, damage: 5, splashRadius: 0, pierce: 0, homing: false },
  p_plasma: { id: "p_plasma", friendly: true, speed: 340, lifetimeMs: 1200, hitbox: { w: 8, h: 6 }, damage: 11, splashRadius: 0, pierce: 1, homing: false },
  p_arc: { id: "p_arc", friendly: true, speed: 400, lifetimeMs: 900, hitbox: { w: 5, h: 5 }, damage: 9, splashRadius: 8, pierce: 0, homing: false },
  p_nova: { id: "p_nova", friendly: true, speed: 260, lifetimeMs: 1600, hitbox: { w: 10, h: 10 }, damage: 18, splashRadius: 16, pierce: 0, homing: false },
  e_laser_red: { id: "e_laser_red", friendly: false, speed: 35, lifetimeMs: 5000, hitbox: { w: 4, h: 4 }, damage: 9, splashRadius: 0, pierce: 0, homing: false },
  e_burst_red: { id: "e_burst_red", friendly: false, speed: 40, lifetimeMs: 4500, hitbox: { w: 4, h: 4 }, damage: 7, splashRadius: 0, pierce: 0, homing: false },
  e_bomb_orb: { id: "e_bomb_orb", friendly: false, speed: 25, lifetimeMs: 5000, hitbox: { w: 8, h: 8 }, damage: 18, splashRadius: 10, pierce: 0, homing: false },
  e_turret_plasma: { id: "e_turret_plasma", friendly: false, speed: 30, lifetimeMs: 5000, hitbox: { w: 6, h: 6 }, damage: 12, splashRadius: 0, pierce: 0, homing: false },
  e_boss_flak: { id: "e_boss_flak", friendly: false, speed: 30, lifetimeMs: 5000, hitbox: { w: 6, h: 6 }, damage: 10, splashRadius: 0, pierce: 0, homing: false },
  e_sniper_beam: { id: "e_sniper_beam", friendly: false, speed: 90, lifetimeMs: 2500, hitbox: { w: 12, h: 2 }, damage: 24, splashRadius: 0, pierce: 1, homing: false },
  e_mine_shard: { id: "e_mine_shard", friendly: false, speed: 30, lifetimeMs: 3000, hitbox: { w: 4, h: 4 }, damage: 8, splashRadius: 0, pierce: 0, homing: false },
  e_boss_lance: { id: "e_boss_lance", friendly: false, speed: 45, lifetimeMs: 3500, hitbox: { w: 6, h: 12 }, damage: 18, splashRadius: 0, pierce: 2, homing: false },
  e_flame_glob: { id: "e_flame_glob", friendly: false, speed: 20, lifetimeMs: 5000, hitbox: { w: 8, h: 8 }, damage: 14, splashRadius: 12, pierce: 0, homing: false },
  e_boss_homing: { id: "e_boss_homing", friendly: false, speed: 28, lifetimeMs: 6000, hitbox: { w: 5, h: 5 }, damage: 12, splashRadius: 0, pierce: 0, homing: true, maxSpeed: 40, turnRateDeg: 90, armingMs: 400 },
  e_spiral_orb: { id: "e_spiral_orb", friendly: false, speed: 25, lifetimeMs: 5000, hitbox: { w: 5, h: 5 }, damage: 10, splashRadius: 0, pierce: 0, homing: false },
};

export class CombatSystem extends Phaser.Events.EventEmitter {
  private shotCount = 0;
  private score = 0;
  private kills = 0;
  private damageTaken = 0;
  private comboKills = 0;
  private comboUntil = 0;
  private maxCombo = 0;
  private hitCount = 0;

  weaponSystem: WeaponSystem;
  primaryIntervalMs = 120;
  upgradeMods: UpgradeMods = {
    primaryIntervalMs: 120,
    chargeDamageMultiplier: 1,
    chargePierceBonus: 0,
    missileCountBonus: 0,
    emergencyDropEnabled: 0,
    damageMultiplier: 1.0,
    salvageMultiplier: 1.0,
    lifestealPercent: 0,
    dodgeInvulnMs: 180,
    armorBonus: 0,
    speedMultiplier: 1.0,
  };
  difficultyMult: DifficultyMultipliers;

  constructor(private scene: Phaser.Scene, public projectileManager: ProjectileManager) {
    super();
    const saveService = new SaveService();
    const save = saveService.load();
    const { mods } = UpgradeService.getModifiedDefaults(save.campaign.purchasedUpgrades);
    this.upgradeMods = mods;
    this.primaryIntervalMs = mods.primaryIntervalMs;
    this.difficultyMult = saveService.getDifficultyMultipliers();
    this.weaponSystem = new WeaponSystem(scene, projectileManager);
  }

  update(deltaMs: number) {
    this.projectileManager.update(deltaMs);
    if (this.scene.time.now > this.comboUntil && this.comboKills > 0) {
      this.comboKills = 0;
      this.emitScore();
    }
  }

  firePlayerBlaster(player: PlayerShip) {
    const time = this.scene.time.now;
    const fired = this.weaponSystem.fire(player, time);
    if (fired) {
      this.shotCount = this.weaponSystem.shotCount;
      this.emit("fire", this.shotCount);
    }
  }

  releaseChargeShot(player: PlayerShip, chargeMs: number) {
    const stage = chargeMs >= 1100 ? "p_charge_3" : chargeMs >= 700 ? "p_charge_2" : chargeMs >= 300 ? "p_charge_1" : "p_charge_0";
    const angle = -Math.PI / 2;
    const hasChargeUpgrade = this.upgradeMods.chargeDamageMultiplier > 1;

    const proj = this.projectileManager.fire({
      id: stage,
      x: player.x,
      y: player.y,
      angle,
      source: "player",
    });
    if (proj) {
      proj.damage = Math.floor(proj.damage * this.upgradeMods.chargeDamageMultiplier);
      proj.pierce += this.upgradeMods.chargePierceBonus;

      // Upgraded charge: larger, golden tint
      if (hasChargeUpgrade) {
        proj.sprite.setTint(0xffdd44);
        proj.sprite.setScale(proj.sprite.scaleX * 1.3);
      }
    }

    // Upgraded charge fires flanking bolts at higher stages
    if (hasChargeUpgrade && (stage === "p_charge_2" || stage === "p_charge_3")) {
      const sideL = this.projectileManager.fire({ id: "p_blast", x: player.x - 14, y: player.y, angle: -Math.PI / 2 - 0.15, source: "player" });
      const sideR = this.projectileManager.fire({ id: "p_blast", x: player.x + 14, y: player.y, angle: -Math.PI / 2 + 0.15, source: "player" });
      if (sideL) sideL.sprite.setTint(0xffdd44);
      if (sideR) sideR.sprite.setTint(0xffdd44);
    }

    if (stage === "p_charge_2") {
      this.scene.cameras.main.shake(70, 0.0015);
    }
    if (stage === "p_charge_3") {
      this.scene.cameras.main.shake(120, 0.003);
    }
  }

  castSupport(player: PlayerShip, mode: SupportMode): number {
    if (mode === "missile_swarm") {
      const missiles = 6 + this.upgradeMods.missileCountBonus;
      for (let i = 0; i < missiles; i += 1) {
        this.scene.time.delayedCall(i * 90, () => {
          const angle = -Math.PI / 2 + Phaser.Math.FloatBetween(-0.5, 0.5);
          this.projectileManager.fire({ id: "p_missile", x: player.x, y: player.y, angle, source: "player" });
        });
      }
      return 14000;
    }
    if (mode === "emp_pulse") {
      this.emit("emp", { x: player.x, y: player.y, radius: 110, stunMs: 1500 });
      return 18000;
    }

    this.emit("drone", { x: player.x - 28, y: player.y });
    return 16000;
  }

  damageActor(target: EnemyShip | Boss, source: DamageSource, amount: number): boolean {
    const scaledAmount = source === "player" ? Math.max(1, Math.floor(amount * this.difficultyMult.playerDamage)) : amount;
    const died = target.applyDamage(scaledAmount);
    if (source === "player") {
      this.hitCount += 1;
    }
    if (!died && source === "player") {
      // Micro-shake on non-lethal hit
      this.scene.cameras.main.shake(50, 0.001);
    }
    if (died && source === "player") {
      this.kills += 1;
      this.comboKills += 1;
      if (this.comboKills > this.maxCombo) {
        this.maxCombo = this.comboKills;
      }
      this.comboUntil = this.scene.time.now + COMBO_WINDOW_MS;
      const comboTier = 1 + COMBO_THRESHOLDS.filter((threshold) => this.comboKills >= threshold).length - 1;
      const points = target instanceof Boss ? 2000 : (target as EnemyShip).definition?.score ?? 100;
      this.score += points * comboTier;
      this.emit("kill", target);
      this.emitScore();
    }
    return died;
  }

  private emergencyDropFired = false;

  damagePlayer(player: PlayerShip, amount: number) {
    const scaledAmount = Math.max(1, Math.floor(amount * this.difficultyMult.enemyDamage));
    const dead = player.applyDamage(scaledAmount);
    this.damageTaken += scaledAmount;
    this.scene.cameras.main.shake(80, 0.002);
    this.emit("playerdamaged", { amount, dead });

    // Emergency Protocol upgrade: drop a hull pickup once when HP goes critical
    if (
      this.upgradeMods.emergencyDropEnabled &&
      !this.emergencyDropFired &&
      player.hull > 0 &&
      player.hull <= LOW_HEALTH_THRESHOLD
    ) {
      this.emergencyDropFired = true;
      this.emit("emergencydrop", { x: player.x, y: player.y + 30 });
    }

    return dead;
  }

  rankForCurrentScore(): "C" | "B" | "A" | "S" {
    if (this.score >= RANK_THRESHOLDS.S && this.damageTaken < 70) {
      return "S";
    }
    if (this.score >= RANK_THRESHOLDS.A && this.damageTaken < 120) {
      return "A";
    }
    if (this.score >= RANK_THRESHOLDS.B) {
      return "B";
    }
    return "C";
  }

  getShotCount() {
    return this.shotCount;
  }

  getStats() {
    return {
      score: this.score,
      kills: this.kills,
      damageTaken: this.damageTaken,
      rank: this.rankForCurrentScore(),
      comboKills: this.comboKills,
      comboRemainingMs: Math.max(0, this.comboUntil - this.scene.time.now),
      maxCombo: this.maxCombo,
      hitCount: this.hitCount,
      shotCount: this.shotCount,
    };
  }

  private emitScore() {
    this.emit("score", this.getStats());
  }
}
