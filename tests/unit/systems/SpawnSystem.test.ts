import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";

vi.mock("phaser", () => ({
  default: {
    Scene: class {},
    Physics: {
      Arcade: {
        Group: class {},
        Sprite: class {},
      },
    },
  },
}));

import { SpawnSystem } from "../../../src/game/systems/SpawnSystem";
import { EnemyShip } from "../../../src/game/entities/enemies/EnemyShip";
import { EnemyAI } from "../../../src/game/ai/EnemyAI";

function createFakeEnemy(hp = 20) {
  const body = { enable: true };
  return {
    hp,
    setActive: vi.fn().mockReturnThis(),
    setVisible: vi.fn().mockReturnThis(),
    body,
    ai: undefined as EnemyAI | undefined,
  } as unknown as EnemyShip;
}

describe("SpawnSystem", () => {
  let group: { get: ReturnType<typeof vi.fn> };
  let scene: any;
  let warnSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    group = { get: vi.fn() };
    scene = {};
    warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
  });

  afterEach(() => {
    warnSpy.mockRestore();
  });

  it("spawns a known enemy, configures hp/ai/texture via group, and returns it", () => {
    const fake = createFakeEnemy();
    group.get.mockReturnValue(fake);

    const system = new SpawnSystem(scene, group as any);
    const result = system.spawnEnemy("needle_drone", 100, 50);

    expect(result).toBe(fake);
    expect(group.get).toHaveBeenCalledWith(100, 50, "ship_enemy_needle");
    expect(fake.setActive).toHaveBeenCalledWith(true);
    expect(fake.setVisible).toHaveBeenCalledWith(true);
    expect(fake.hp).toBe(18);
    expect(fake.ai).toBeInstanceOf(EnemyAI);
    expect((fake.ai as EnemyAI).aiType).toBe("needle");
    expect(warnSpy).not.toHaveBeenCalled();
  });

  it("returns null and warns for unknown enemy id", () => {
    const system = new SpawnSystem(scene, group as any);
    const result = system.spawnEnemy("nonexistent", 0, 0);

    expect(result).toBeNull();
    expect(group.get).not.toHaveBeenCalled();
    expect(warnSpy).toHaveBeenCalledWith("Unknown enemy:", "nonexistent");
  });
});
