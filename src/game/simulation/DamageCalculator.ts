export interface DamageTarget {
  armor: number;
  shield: number;
  hull: number;
}

export interface DamageResult {
  damageDealt: number;
  newShield: number;
  newHull: number;
  killed: boolean;
}

export class DamageCalculator {
  private static readonly PRECISION = 1_000_000_000;

  static applyDamage(target: DamageTarget, damage: number): DamageResult {
    const armor = DamageCalculator.nonNegative("armor", target.armor);
    const shield = DamageCalculator.nonNegative("shield", target.shield);
    const hull = DamageCalculator.nonNegative("hull", target.hull);
    const incomingDamage = DamageCalculator.nonNegative("damage", damage);

    if (incomingDamage === 0 || incomingDamage <= armor) {
      return {
        damageDealt: 0,
        newShield: shield,
        newHull: hull,
        killed: hull <= 0,
      };
    }

    const penetratedDamage = DamageCalculator.round(incomingDamage - armor);
    const damageAfterArmor = Math.max(1, penetratedDamage);
    const shieldDamage = Math.min(shield, damageAfterArmor);
    const remainingDamage = DamageCalculator.round(
      damageAfterArmor - shieldDamage,
    );
    const hullDamage = Math.min(hull, remainingDamage);
    const newShield = DamageCalculator.round(shield - shieldDamage);
    const newHull = DamageCalculator.round(hull - hullDamage);

    return {
      damageDealt: DamageCalculator.round(shieldDamage + hullDamage),
      newShield,
      newHull,
      killed: newHull <= 0,
    };
  }

  private static nonNegative(name: string, value: number): number {
    if (typeof value !== "number" || !Number.isFinite(value)) {
      throw new TypeError(`${name} must be a finite number`);
    }

    return DamageCalculator.round(Math.max(0, value));
  }

  private static round(value: number): number {
    return (
      Math.round(value * DamageCalculator.PRECISION) /
      DamageCalculator.PRECISION
    );
  }
}
