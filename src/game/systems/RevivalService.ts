import { SaveData } from "../utils/types";

export class RevivalService {
  /** Check whether the player has at least one revival token remaining. */
  static canRevive(save: SaveData): boolean {
    return save.campaign.revivals > 0;
  }

  /**
   * Get the salvage cost for the Nth revival.
   * First revival (timesRevived === 0) is free, then 50, 100, 200, ... (doubles).
   */
  static getRevivalCost(timesRevived: number): number {
    if (timesRevived <= 0) return 0;
    return 50 * Math.pow(2, timesRevived - 1);
  }

  /**
   * Get the revival parameters: hull/shield restoration percentages and
   * invulnerability window in milliseconds.
   */
  static revivePlayer(): { hullPercent: number; shieldPercent: number; invulnMs: number } {
    return {
      hullPercent: 0.5,
      shieldPercent: 1.0,
      invulnMs: 3000,
    };
  }
}
