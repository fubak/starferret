import { BoosterDefinition } from "../utils/types";
import boostersData from "../../data/boosters.json";

const boosters: BoosterDefinition[] =
  (boostersData as { boosters: BoosterDefinition[] }).boosters ?? [];

export interface BoosterModifiers {
  readonly hullMultiplier: number;
  readonly shieldMultiplier: number;
  readonly damageMultiplier: number;
  readonly speedMultiplier: number;
  readonly salvageMultiplier: number;
  readonly xpMultiplier: number;
}

/** Maps booster effectType to the corresponding modifier key. */
const EFFECT_TO_MODIFIER: Record<string, keyof BoosterModifiers> = {
  hull_up: "hullMultiplier",
  shield_up: "shieldMultiplier",
  damage_up: "damageMultiplier",
  speed_up: "speedMultiplier",
  salvage_up: "salvageMultiplier",
  xp_up: "xpMultiplier",
};

export class BoosterService {
  /** Get all available booster definitions. */
  static getAvailableBoosters(): BoosterDefinition[] {
    return [...boosters];
  }

  /**
   * Combine all active boosters into a single set of multipliers.
   * Each multiplier starts at 1.0; active boosters add their effectMultiplier - 1
   * so effects stack additively (e.g. two 1.2x boosters = 1.4x, not 1.44x).
   */
  static getActiveModifiers(activeBoosterIds: string[]): BoosterModifiers {
    const mods: Record<keyof BoosterModifiers, number> = {
      hullMultiplier: 1.0,
      shieldMultiplier: 1.0,
      damageMultiplier: 1.0,
      speedMultiplier: 1.0,
      salvageMultiplier: 1.0,
      xpMultiplier: 1.0,
    };

    for (const boosterId of activeBoosterIds) {
      const def = boosters.find((b) => b.id === boosterId);
      if (!def) continue;

      const modKey = EFFECT_TO_MODIFIER[def.effectType];
      if (modKey) {
        mods[modKey] += def.effectMultiplier - 1;
      }
    }

    return { ...mods };
  }
}
