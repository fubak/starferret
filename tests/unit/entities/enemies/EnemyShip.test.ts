import { describe, expect, it, vi } from "vitest";

vi.mock("phaser", () => ({
  default: {
    Physics: {
      Arcade: {
        Sprite: class {},
      },
    },
  },
}));

import { EnemyShip } from "../../../../src/game/entities/enemies/EnemyShip";

function createEnemy(hp = 20) {
  return Object.assign(Object.create(EnemyShip.prototype), {
    hp,
    destroy: vi.fn(),
  }) as EnemyShip;
}

describe("EnemyShip.takeDamage", () => {
  it("does not allow zero or negative damage to heal the enemy", () => {
    const enemy = createEnemy();

    expect(enemy.takeDamage(0)).toBe(false);
    expect(enemy.takeDamage(-5)).toBe(false);
    expect(enemy.hp).toBe(20);
  });

  it("rejects non-finite damage", () => {
    const enemy = createEnemy();

    expect(() => enemy.takeDamage(Number.NaN)).toThrow(TypeError);
    expect(() => enemy.takeDamage(Number.POSITIVE_INFINITY)).toThrow(TypeError);
  });

  it("clamps lethal damage and destroys the enemy", () => {
    const enemy = createEnemy(5);

    expect(enemy.takeDamage(10)).toBe(true);
    expect(enemy.hp).toBe(0);
    expect(enemy.destroy).toHaveBeenCalledOnce();
  });
});
