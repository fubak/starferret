import { describe, expect, it, vi } from "vitest";

vi.mock("phaser", () => {
  class Body {}
  class Sprite {}

  return {
    default: {
      Events: {
        EventEmitter: class {},
      },
      Math: {
        Angle: {
          Between: vi.fn(),
        },
      },
      Physics: {
        Arcade: {
          Body,
          Sprite,
        },
      },
    },
  };
});

import Phaser from "phaser";
import { PlayerShip } from "../../../../src/game/entities/player/PlayerShip";

function createPlayer() {
  const body = Object.assign(
    Object.create(Phaser.Physics.Arcade.Body.prototype),
    {
      enable: true,
      setAcceleration: vi.fn(),
      setVelocity: vi.fn(),
    },
  );
  const delayedCall = vi.fn();
  const emit = vi.fn();
  const setTint = vi.fn();

  const player = Object.assign(Object.create(PlayerShip.prototype), {
    armor: 2,
    shield: 3,
    hull: 5,
    maxHull: 100,
    maxShield: 60,
    dead: false,
    active: true,
    body,
    lastDamageAt: Number.NEGATIVE_INFINITY,
    scene: {
      time: { delayedCall, now: 1_000 },
      game: { events: { emit: vi.fn() } },
      sound: { play: vi.fn() },
    },
    emit,
    setTint,
    clearTint: vi.fn(),
  }) as PlayerShip;

  return { player, body, delayedCall, emit, setTint };
}

describe("PlayerShip.takeDamage", () => {
  it("applies damage through armor, shield, and hull with visual feedback", () => {
    const { player, delayedCall, emit, setTint } = createPlayer();

    expect(player.takeDamage(7)).toBe(false);
    expect(player.shield).toBe(0);
    expect(player.hull).toBe(3);
    expect(setTint).toHaveBeenCalledWith(0xff0000);
    expect(delayedCall).toHaveBeenCalledOnce();
    expect(emit).not.toHaveBeenCalled();
  });

  it("rate-limits repeated damage from any caller", () => {
    const { player, setTint } = createPlayer();

    expect(player.takeDamage(3)).toBe(false);
    expect(player.shield).toBe(2);
    expect(player.takeDamage(3)).toBe(false);
    expect(player.shield).toBe(2);
    expect(setTint).toHaveBeenCalledOnce();
  });

  it("handles a missing physics body during death without throwing", () => {
    const { player, emit } = createPlayer();
    Object.assign(player, { body: null });

    expect(player.takeDamage(20)).toBe(true);
    expect(emit).toHaveBeenCalledWith("player-death", player);
  });

  it("emits player-death once and cannot be resurrected by later damage", () => {
    const { player, body, emit } = createPlayer();

    expect(player.takeDamage(20)).toBe(true);
    expect(player.hull).toBe(0);
    expect(body.setAcceleration).toHaveBeenCalledWith(0, 0);
    expect(body.setVelocity).toHaveBeenCalledWith(0, 0);
    expect(body.enable).toBe(false);
    expect(emit).toHaveBeenCalledOnce();
    expect(emit).toHaveBeenCalledWith("player-death", player);

    expect(player.takeDamage(-100)).toBe(true);
    expect(player.hull).toBe(0);
    expect(emit).toHaveBeenCalledOnce();
  });
});
