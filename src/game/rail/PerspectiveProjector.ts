export interface RailPoint {
  x: number;
  y: number;
  z: number;
}

export interface ProjectedPoint {
  x: number;
  y: number;
  scale: number;
  visible: boolean;
}

/**
 * Small deterministic perspective camera used by the rail shooter. World X/Y
 * describe an offset from the flight path and Z describes distance ahead.
 */
export class PerspectiveProjector {
  constructor(
    readonly width = 960,
    readonly height = 540,
    readonly horizonY = 188,
    readonly focalLength = 300,
  ) {}

  project(point: RailPoint): ProjectedPoint {
    const safeZ = Math.max(-this.focalLength + 1, point.z);
    const scale = this.focalLength / (this.focalLength + safeZ);
    return {
      x: this.width / 2 + point.x * scale,
      y: this.horizonY + point.y * scale,
      scale,
      visible: point.z > -40 && point.z < 4200,
    };
  }

  screenRadius(worldRadius: number, z: number): number {
    return Math.max(5, worldRadius * this.project({ x: 0, y: 0, z }).scale);
  }

  distanceToReticle(point: RailPoint, reticleX: number, reticleY: number): number {
    const projected = this.project(point);
    return Math.hypot(projected.x - reticleX, projected.y - reticleY);
  }
}
