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

import { Pickup } from "../../../src/game/entities/pickups/Pickup";

function createPickupInstance(type: 'health_small' | 'shield_cell' | 'boost_orb', value: number) {
  const pickup = Object.assign(Object.create(Pickup.prototype), {
    pickupType: type,
    pickupValue: value,
  }) as Pickup;
  return pickup;
}

describe("Pickup.apply", () => {
  it("health_small calls healHull with value", () => {
    const pickup = createPickupInstance("health_small", 20);
    const player = { healHull: vi.fn(), boostShield: vi.fn() };

    pickup.apply(player);

    expect(player.healHull).toHaveBeenCalledWith(20);
    expect(player.boostShield).not.toHaveBeenCalled();
  });

  it("shield_cell calls boostShield with value", () => {
    const pickup = createPickupInstance("shield_cell", 25);
    const player = { healHull: vi.fn(), boostShield: vi.fn() };

    pickup.apply(player);

    expect(player.boostShield).toHaveBeenCalledWith(25);
    expect(player.healHull).not.toHaveBeenCalled();
  });

  it("boost_orb splits value between hull and shield", () => {
    const pickup = createPickupInstance("boost_orb", 35);
    const player = { healHull: vi.fn(), boostShield: vi.fn() };

    pickup.apply(player);

    expect(player.healHull).toHaveBeenCalledWith(17);
    expect(player.boostShield).toHaveBeenCalledWith(18);
  });
});
