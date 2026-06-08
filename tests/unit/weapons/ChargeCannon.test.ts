import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("phaser", () => ({
  default: { Scene: vi.fn(), GameObjects: { Sprite: vi.fn() } },
}));

import { ChargeCannon } from "../../../src/game/weapons/ChargeCannon";
import { ProjectileManager } from "../../../src/game/systems/ProjectileManager";

describe("ChargeCannon", () => {
  let mockProjectiles: Array<{ setData: ReturnType<typeof vi.fn> }>;
  let mockProjectileManager: {
    fire: ReturnType<typeof vi.fn>;
    groupRef: { getChildren: ReturnType<typeof vi.fn> };
  };
  let cannon: ChargeCannon;

  beforeEach(() => {
    mockProjectiles = [];
    mockProjectileManager = {
      fire: vi.fn().mockImplementation(() => {
        mockProjectiles.push({ setData: vi.fn() });
      }),
      groupRef: {
        getChildren: vi.fn().mockReturnValue(mockProjectiles),
      },
    };
    cannon = new ChargeCannon(
      {} as Phaser.Scene,
      mockProjectileManager as unknown as ProjectileManager,
    );
  });

  it("should initialize with default state", () => {
    expect(cannon.isCharging).toBe(false);
    expect(cannon.chargeTime).toBe(0);
    expect(cannon.chargeStage).toBe(0);
  });

  it("should progress through charge stages", () => {
    cannon.startCharge();

    cannon.update(250);
    expect(cannon.chargeStage).toBe(0);

    cannon.update(100);
    expect(cannon.chargeStage).toBe(1);

    cannon.update(400);
    expect(cannon.chargeStage).toBe(2);

    cannon.update(400);
    expect(cannon.chargeStage).toBe(3);
  });

  it("should meet ±50ms accuracy at each threshold", () => {
    const thresholds = [300, 700, 1100] as const;

    for (const threshold of thresholds) {
      cannon.startCharge();
      cannon.update(threshold - 50);
      expect(cannon.chargeStage).toBe(threshold === 300 ? 0 : threshold === 700 ? 1 : 2);

      cannon.update(100);
      expect(cannon.chargeStage).toBe(threshold === 300 ? 1 : threshold === 700 ? 2 : 3);
    }
  });

  it("should fire with correct damage and pierce per stage", () => {
    const stages = [
      { chargeMs: 0, damage: 8, pierce: 0 },
      { chargeMs: 300, damage: 28, pierce: 1 },
      { chargeMs: 700, damage: 52, pierce: 2 },
      { chargeMs: 1100, damage: 80, pierce: 3 },
    ];

    for (const stage of stages) {
      mockProjectileManager.fire.mockClear();
      mockProjectiles.length = 0;

      cannon.startCharge();
      if (stage.chargeMs > 0) {
        cannon.update(stage.chargeMs);
      }
      cannon.fire(10, 20, 1.5);

      expect(mockProjectileManager.fire).toHaveBeenCalledWith({
        x: 10,
        y: 20,
        angle: 1.5,
        speed: 400,
        lifetime: 2000,
        damage: stage.damage,
      });

      const lastProjectile = mockProjectiles[mockProjectiles.length - 1];
      expect(lastProjectile.setData).toHaveBeenCalledWith("pierce", stage.pierce);
    }
  });

  it("should reset state after fire", () => {
    cannon.startCharge();
    cannon.update(500);
    cannon.fire(0, 0, 0);

    expect(cannon.isCharging).toBe(false);
    expect(cannon.chargeTime).toBe(0);
    expect(cannon.chargeStage).toBe(0);
  });

  it("should reset state on cancelCharge", () => {
    cannon.startCharge();
    cannon.update(500);
    cannon.cancelCharge();

    expect(cannon.isCharging).toBe(false);
    expect(cannon.chargeTime).toBe(0);
    expect(cannon.chargeStage).toBe(0);
  });

  it("should ignore non-positive deltaTime", () => {
    cannon.startCharge();
    cannon.update(100);

    cannon.update(0);
    expect(cannon.chargeTime).toBe(100);

    cannon.update(-50);
    expect(cannon.chargeTime).toBe(100);
  });
});