import Phaser from "phaser";
import weaponsData from "../../data/weapons.json";
import { ProjectileManager } from "./ProjectileManager";
import { PlayerShip } from "../entities/player/PlayerShip";

export interface WeaponLevelDef {
  level: number;
  shots: number;
  spread: number;
  intervalMs: number;
  damageBonus: number;
  pierce?: number;
  splash?: number;
}

export interface PlayerWeaponDef {
  id: string;
  displayName: string;
  description: string;
  projectileId: string;
  tint: string;
  levels: WeaponLevelDef[];
}

const playerWeapons: PlayerWeaponDef[] =
  (weaponsData as { playerWeapons: PlayerWeaponDef[] }).playerWeapons ?? [];

/** All weapon IDs in cycle order. */
export const WEAPON_IDS = playerWeapons.map((w) => w.id);

export class WeaponSystem {
  /** Current weapon index in playerWeapons array. */
  private weaponIndex = 0;
  /** Current weapon level (1-4). */
  private weaponLevel = 1;
  /** Timestamp of last primary fire. */
  private lastFire = 0;
  /** Total shots fired (for accuracy tracking). */
  shotCount = 0;

  constructor(private scene: Phaser.Scene, private projectileManager: ProjectileManager) {}

  /** Get current weapon definition. */
  getCurrentWeapon(): PlayerWeaponDef {
    return playerWeapons[this.weaponIndex];
  }

  /** Get current level definition. */
  getCurrentLevel(): WeaponLevelDef {
    const weapon = this.getCurrentWeapon();
    return weapon.levels[Math.min(this.weaponLevel - 1, weapon.levels.length - 1)];
  }

  /** Get weapon level (1-4). */
  getLevel(): number {
    return this.weaponLevel;
  }

  /** Get weapon display name. */
  getDisplayName(): string {
    return this.getCurrentWeapon().displayName;
  }

  /** Get the fire interval for current weapon + level. */
  getFireInterval(): number {
    return this.getCurrentLevel().intervalMs;
  }

  /**
   * Upgrade the current weapon by 1 level (max 4).
   * Returns true if the weapon was actually upgraded.
   */
  upgradeWeapon(): boolean {
    if (this.weaponLevel >= 4) {
      return false;
    }
    this.weaponLevel += 1;
    return true;
  }

  /**
   * Switch to the next weapon in the cycle. Resets level to 1.
   */
  cycleWeapon(): void {
    this.weaponIndex = (this.weaponIndex + 1) % playerWeapons.length;
    this.weaponLevel = 1;
  }

  /**
   * Switch to a specific weapon by ID. Resets level to 1.
   */
  setWeapon(weaponId: string): void {
    const idx = playerWeapons.findIndex((w) => w.id === weaponId);
    if (idx >= 0) {
      this.weaponIndex = idx;
      this.weaponLevel = 1;
    }
  }

  /**
   * Fire the current weapon. Returns true if shots were fired.
   */
  fire(player: PlayerShip, time: number): boolean {
    const level = this.getCurrentLevel();
    if (time - this.lastFire < level.intervalMs) {
      return false;
    }
    this.lastFire = time;

    const weapon = this.getCurrentWeapon();
    const tint = parseInt(weapon.tint.replace("0x", ""), 16);
    const baseAngle = -Math.PI / 2;
    const shots = level.shots;

    if (shots === 1) {
      // Single centered shot
      const jitter = Phaser.Math.FloatBetween(-0.03, 0.03);
      const proj = this.projectileManager.fire({
        id: weapon.projectileId,
        x: player.x,
        y: player.y - 4,
        angle: baseAngle + jitter,
        source: "player",
        damage: undefined,
        pierce: level.pierce,
      });
      if (proj) {
        proj.damage += level.damageBonus;
        if (level.splash) proj.splashRadius = level.splash;
        proj.sprite.setTint(tint);
      }
      this.shotCount += 1;
    } else if (shots === 2) {
      // Dual symmetrical
      for (let i = 0; i < 2; i++) {
        const side = i === 0 ? -1 : 1;
        const proj = this.projectileManager.fire({
          id: weapon.projectileId,
          x: player.x + side * 6,
          y: player.y - 4,
          angle: baseAngle + side * level.spread,
          source: "player",
          pierce: level.pierce,
        });
        if (proj) {
          proj.damage += level.damageBonus;
          if (level.splash) proj.splashRadius = level.splash;
          proj.sprite.setTint(tint);
        }
      }
      this.shotCount += 2;
    } else if (shots === 3) {
      // Center + two wings
      const offsets = [0, -1, 1];
      for (const side of offsets) {
        const proj = this.projectileManager.fire({
          id: weapon.projectileId,
          x: player.x + side * 8,
          y: player.y - 4 + Math.abs(side) * 3,
          angle: baseAngle + side * level.spread,
          source: "player",
          pierce: level.pierce,
        });
        if (proj) {
          proj.damage += level.damageBonus;
          if (level.splash) proj.splashRadius = level.splash;
          proj.sprite.setTint(tint);
        }
      }
      this.shotCount += 3;
    } else if (shots === 4) {
      // Double pair — inner and outer wings
      const positions = [-1.5, -0.5, 0.5, 1.5];
      for (const pos of positions) {
        const proj = this.projectileManager.fire({
          id: weapon.projectileId,
          x: player.x + pos * 6,
          y: player.y - 4 + Math.abs(pos) * 2,
          angle: baseAngle + pos * (level.spread / 1.5),
          source: "player",
          pierce: level.pierce,
        });
        if (proj) {
          proj.damage += level.damageBonus;
          if (level.splash) proj.splashRadius = level.splash;
          proj.sprite.setTint(tint);
        }
      }
      this.shotCount += 4;
    } else if (shots >= 5) {
      // Full fan spread
      const halfCount = Math.floor(shots / 2);
      for (let i = 0; i < shots; i++) {
        const t = shots > 1 ? (i - halfCount) / halfCount : 0;
        const proj = this.projectileManager.fire({
          id: weapon.projectileId,
          x: player.x + t * 10,
          y: player.y - 4 + Math.abs(t) * 4,
          angle: baseAngle + t * level.spread,
          source: "player",
          pierce: level.pierce,
        });
        if (proj) {
          proj.damage += level.damageBonus;
          if (level.splash) proj.splashRadius = level.splash;
          proj.sprite.setTint(tint);
        }
      }
      this.shotCount += shots;
    }

    return true;
  }
}
