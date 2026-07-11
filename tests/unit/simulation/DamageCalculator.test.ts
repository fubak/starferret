import { describe, expect, it } from "vitest";
import { DamageCalculator } from "../../../src/game/simulation/DamageCalculator";

describe("DamageCalculator", () => {
  it("applies armor before shield and hull damage", () => {
    const result = DamageCalculator.applyDamage(
      { armor: 3, shield: 5, hull: 10 },
      10,
    );

    expect(result).toEqual({
      damageDealt: 7,
      newShield: 0,
      newHull: 8,
      killed: false,
    });
  });

  it("fully blocks damage that does not exceed armor", () => {
    const result = DamageCalculator.applyDamage(
      { armor: 20, shield: 3, hull: 10 },
      5,
    );

    expect(result).toEqual({
      damageDealt: 0,
      newShield: 3,
      newHull: 10,
      killed: false,
    });
  });

  it("deals at least one damage when an attack penetrates armor", () => {
    const result = DamageCalculator.applyDamage(
      { armor: 4.5, shield: 3, hull: 10 },
      5,
    );

    expect(result).toEqual({
      damageDealt: 1,
      newShield: 2,
      newHull: 10,
      killed: false,
    });
  });

  it("uses shield before spilling remaining damage into hull", () => {
    const result = DamageCalculator.applyDamage(
      { armor: 0, shield: 4, hull: 10 },
      7,
    );

    expect(result).toEqual({
      damageDealt: 7,
      newShield: 0,
      newHull: 7,
      killed: false,
    });
  });

  it("detects lethal damage and clamps overkill at zero hull", () => {
    const result = DamageCalculator.applyDamage(
      { armor: 0, shield: 2, hull: 5 },
      20,
    );

    expect(result).toEqual({
      damageDealt: 7,
      newShield: 0,
      newHull: 0,
      killed: true,
    });
  });

  it("does not apply or invent damage for zero and negative amounts", () => {
    const target = { armor: 2, shield: 6, hull: 12 };

    expect(DamageCalculator.applyDamage(target, 0)).toEqual({
      damageDealt: 0,
      newShield: 6,
      newHull: 12,
      killed: false,
    });
    expect(DamageCalculator.applyDamage(target, -10)).toEqual({
      damageDealt: 0,
      newShield: 6,
      newHull: 12,
      killed: false,
    });
  });

  it("reports an already depleted target as killed without resurrecting it", () => {
    const result = DamageCalculator.applyDamage(
      { armor: 0, shield: 0, hull: -5 },
      0,
    );

    expect(result).toEqual({
      damageDealt: 0,
      newShield: 0,
      newHull: 0,
      killed: true,
    });
  });

  it("keeps decimal damage calculations stable", () => {
    const result = DamageCalculator.applyDamage(
      { armor: 0.1, shield: 0.2, hull: 1 },
      0.4,
    );

    expect(result).toEqual({
      damageDealt: 1,
      newShield: 0,
      newHull: 0.2,
      killed: false,
    });
  });

  it("rejects non-finite values instead of silently masking invalid input", () => {
    expect(() =>
      DamageCalculator.applyDamage(
        { armor: Number.NaN, shield: 1, hull: 1 },
        1,
      ),
    ).toThrow(TypeError);
    expect(() =>
      DamageCalculator.applyDamage(
        { armor: 0, shield: 1, hull: 1 },
        Number.POSITIVE_INFINITY,
      ),
    ).toThrow(TypeError);
    expect(() =>
      DamageCalculator.applyDamage(
        { armor: 0, shield: 1, hull: 1 },
        "1" as unknown as number,
      ),
    ).toThrow(TypeError);
  });
});
