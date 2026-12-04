import { RankDefinition, RankReward } from "../utils/types";
import ranksData from "../../data/ranks.json";

const ranks: RankDefinition[] =
  (ranksData as { ranks: RankDefinition[] }).ranks ?? [];

export class RankService {
  /** Get the rank definition for a given rank number. */
  static getRankDef(rank: number): RankDefinition {
    const def = ranks.find((r) => r.rank === rank);
    if (def) return def;

    // Fallback for ranks beyond the data file — scale from last known rank.
    const last = ranks[ranks.length - 1];
    return {
      rank,
      displayName: `Rank ${rank}`,
      xpRequired: last ? Math.floor(last.xpRequired * Math.pow(1.15, rank - last.rank)) : rank * 1000,
      rewards: [],
    };
  }

  /** Get XP required to advance from currentRank to the next rank. */
  static getXpForNextRank(currentRank: number): number {
    const nextDef = RankService.getRankDef(currentRank + 1);
    return nextDef.xpRequired;
  }

  /**
   * Calculate rank-up progression when adding XP.
   * Returns the new rank, remaining XP, whether a rank-up occurred,
   * and all rewards earned from any rank-ups.
   */
  static calculateRankUp(
    currentRank: number,
    currentXp: number,
    xpToAdd: number,
  ): { newRank: number; newXp: number; rankedUp: boolean; rewards: RankReward[] } {
    let rank = currentRank;
    let xp = currentXp + xpToAdd;
    const rewards: RankReward[] = [];
    let rankedUp = false;

    // Process multiple rank-ups if XP is enough.
    let needed = RankService.getXpForNextRank(rank);
    while (xp >= needed) {
      xp -= needed;
      rank += 1;
      rankedUp = true;

      const def = RankService.getRankDef(rank);
      for (const reward of def.rewards) {
        rewards.push(reward);
      }

      needed = RankService.getXpForNextRank(rank);
    }

    return { newRank: rank, newXp: xp, rankedUp, rewards };
  }
}
