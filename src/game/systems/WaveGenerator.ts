import Phaser from "phaser";

/** Enemy pools by difficulty tier. */
const TIER_POOLS: Record<string, string[]> = {
  early: ["needle", "pike"],
  mid: ["swarm", "sniper"],
  heavy: ["bomber", "engineer"],
  elite: ["ace"],
};

/** All enemy types across all tiers. */
const ALL_ENEMY_IDS = [
  ...TIER_POOLS.early,
  ...TIER_POOLS.mid,
  ...TIER_POOLS.heavy,
  ...TIER_POOLS.elite,
];

/** Boss rotation list. */
const BOSS_ROTATION = [
  "corsair_carrier",
  "razor_mole",
  "vine_sentinel",
  "wraith_frigate",
  "brood_furnace",
  "regent_dreadnought",
];

/** Base enemy count ranges per wave bracket. */
const WAVE_BRACKETS: { maxWave: number; minCount: number; maxCount: number; pools: string[] }[] = [
  { maxWave: 5, minCount: 3, maxCount: 8, pools: ["early"] },
  { maxWave: 10, minCount: 8, maxCount: 15, pools: ["early", "mid"] },
  { maxWave: 15, minCount: 15, maxCount: 25, pools: ["early", "mid", "heavy"] },
  { maxWave: 20, minCount: 20, maxCount: 35, pools: ["early", "mid", "heavy", "elite"] },
  { maxWave: Infinity, minCount: 25, maxCount: 50, pools: ["early", "mid", "heavy", "elite"] },
];

export class WaveGenerator {
  private scene: Phaser.Scene;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  /**
   * Generate a spawn list for the given wave number and difficulty.
   * Every 5th wave is a boss wave (single boss enemy).
   */
  generateWave(
    waveNumber: number,
    _difficulty: number,
  ): { enemyId: string; count: number }[] {
    // Boss wave every 5th wave.
    if (waveNumber > 0 && waveNumber % 5 === 0) {
      return [{ enemyId: this.getBossForWave(waveNumber), count: 1 }];
    }

    // Find the bracket for this wave.
    const bracket = WAVE_BRACKETS.find((b) => waveNumber <= b.maxWave)
      ?? WAVE_BRACKETS[WAVE_BRACKETS.length - 1];

    // Scale enemy count by wave number.
    const baseCount = Phaser.Math.Between(bracket.minCount, bracket.maxCount);
    const scaledCount = Math.floor(baseCount * (1 + waveNumber * 0.15));

    // Build the available pool of enemy IDs.
    const pool: string[] = [];
    for (const poolKey of bracket.pools) {
      pool.push(...(TIER_POOLS[poolKey] ?? []));
    }

    // Distribute enemies across the pool.
    // Weight harder enemies more as wave number increases.
    const counts = new Map<string, number>();
    let remaining = scaledCount;

    for (let i = pool.length - 1; i >= 0 && remaining > 0; i--) {
      const enemyId = pool[i];
      // Later pool entries (harder) get a larger share as waves increase.
      const weight = 1 + (i / pool.length) * (waveNumber / 10);
      const share = i === 0
        ? remaining // First entry gets whatever is left.
        : Math.max(1, Math.floor(remaining * (weight / (pool.length + waveNumber * 0.1))));
      const assigned = Math.min(share, remaining);
      counts.set(enemyId, (counts.get(enemyId) ?? 0) + assigned);
      remaining -= assigned;
    }

    // If anything remains, give it to the first enemy type.
    if (remaining > 0 && pool.length > 0) {
      counts.set(pool[0], (counts.get(pool[0]) ?? 0) + remaining);
    }

    // Convert to output format (only include entries with count > 0).
    const result: { enemyId: string; count: number }[] = [];
    for (const [enemyId, count] of counts) {
      if (count > 0) {
        result.push({ enemyId, count });
      }
    }

    return result;
  }

  /** Get the boss ID for a given wave number, cycling through the boss list. */
  getBossForWave(waveNumber: number): string {
    const bossIndex = Math.floor(waveNumber / 5) - 1;
    return BOSS_ROTATION[bossIndex % BOSS_ROTATION.length];
  }

  /** Speed multiplier: 1.0 at wave 1, +2% per wave, capped at 2.0. */
  getSpeedMultiplier(waveNumber: number): number {
    return Math.min(2.0, 1.0 + (waveNumber - 1) * 0.02);
  }

  /** Hull multiplier: 1.0 at wave 1, +3% per wave, capped at 3.0. */
  getHullMultiplier(waveNumber: number): number {
    return Math.min(3.0, 1.0 + (waveNumber - 1) * 0.03);
  }
}
