import { beforeEach, describe, expect, it, vi } from "vitest";

// Mock phaser so it does not throw errors on import
vi.mock("phaser", () => ({
  default: {
    Scene: vi.fn(),
  },
}));

import Phaser from "phaser";
import { FXSystem } from "../../../src/game/systems/FXSystem";

describe("FXSystem", () => {
  let mockScene: any;
  let mockExplode: any;
  let mockParticles: any;
  let fxSystem: FXSystem;

  beforeEach(() => {
    mockExplode = vi.fn();
    mockParticles = vi.fn().mockReturnValue({
      explode: mockExplode,
    });

    mockScene = {
      add: {
        particles: mockParticles,
      },
    };

    fxSystem = new FXSystem(mockScene as unknown as Phaser.Scene);
  });

  it("should trigger an orange explosion burst at the given coordinates", () => {
    fxSystem.explosion(100, 200);

    expect(mockParticles).toHaveBeenCalledWith(
      100,
      200,
      "proj_blaster",
      expect.objectContaining({
        speed: { min: 60, max: 140 },
        lifespan: 400,
        quantity: 10,
        tint: 0xef5a43,
        scale: { start: 1.2, end: 0 },
        alpha: { start: 1, end: 0 },
        blendMode: "ADD",
        emitting: false,
      })
    );

    expect(mockExplode).toHaveBeenCalledWith(10, 100, 200);
  });

  it("should trigger a cyan hit burst at the given coordinates", () => {
    fxSystem.hit(150, 250);

    expect(mockParticles).toHaveBeenCalledWith(
      150,
      250,
      "proj_blaster",
      expect.objectContaining({
        speed: { min: 30, max: 80 },
        lifespan: 200,
        quantity: 5,
        tint: 0x4fe3d6,
        scale: { start: 0.8, end: 0 },
        alpha: { start: 1, end: 0 },
        emitting: false,
      })
    );

    expect(mockExplode).toHaveBeenCalledWith(5, 150, 250);
  });
});
