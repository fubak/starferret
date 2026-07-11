import { describe, expect, it } from "vitest";
import { PerspectiveProjector } from "../../../src/game/rail/PerspectiveProjector";

describe("PerspectiveProjector", () => {
  const projector = new PerspectiveProjector();

  it("makes distant objects smaller and closer to the vanishing point", () => {
    const near = projector.project({ x: 200, y: 180, z: 100 });
    const far = projector.project({ x: 200, y: 180, z: 1500 });

    expect(near.scale).toBeGreaterThan(far.scale);
    expect(Math.abs(near.x - 480)).toBeGreaterThan(Math.abs(far.x - 480));
    expect(Math.abs(near.y - 188)).toBeGreaterThan(Math.abs(far.y - 188));
  });

  it("keeps the flight-path centre fixed at the horizon", () => {
    expect(projector.project({ x: 0, y: 0, z: 80 })).toMatchObject({ x: 480, y: 188 });
    expect(projector.project({ x: 0, y: 0, z: 2500 })).toMatchObject({ x: 480, y: 188 });
  });

  it("reports reticle distance in screen space", () => {
    const point = { x: 120, y: 80, z: 300 };
    const projected = projector.project(point);
    expect(projector.distanceToReticle(point, projected.x, projected.y)).toBeCloseTo(0);
  });
});
