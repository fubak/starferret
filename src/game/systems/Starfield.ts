import Phaser from "phaser";
import { DEPTH } from "../config/layers";
import { GAME_WIDTH, GAME_HEIGHT } from "../config/constants";

interface StarLayer {
  readonly graphics: Phaser.GameObjects.Graphics;
  readonly speed: number;
  readonly stars: ReadonlyArray<{ x: number; y: number; size: number; brightness: number }>;
}

const LAYER_CONFIGS = [
  { count: 40, speed: 0.15, minSize: 0.5, maxSize: 1, minBright: 0.15, maxBright: 0.3 },
  { count: 25, speed: 0.3, minSize: 0.8, maxSize: 1.5, minBright: 0.3, maxBright: 0.55 },
  { count: 12, speed: 0.5, minSize: 1, maxSize: 2, minBright: 0.5, maxBright: 0.85 },
];

export class Starfield {
  private layers: StarLayer[] = [];
  private nebula: Phaser.GameObjects.Graphics | null = null;
  private offset = 0;

  constructor(private scene: Phaser.Scene) {
    this.createNebula();
    this.createStarLayers();
  }

  private createNebula() {
    const g = this.scene.add.graphics()
      .setDepth(DEPTH.BACKDROP_FAR)
      .setScrollFactor(0);

    // Subtle nebula blobs — purple/blue tinted areas
    const blobs = [
      { x: 120, y: 80, r: 90, color: 0x3322aa, alpha: 0.06 },
      { x: 350, y: 180, r: 70, color: 0x4422bb, alpha: 0.05 },
      { x: 60, y: 220, r: 60, color: 0x2244aa, alpha: 0.04 },
      { x: 400, y: 50, r: 50, color: 0x552288, alpha: 0.05 },
      { x: 240, y: 135, r: 100, color: 0x221166, alpha: 0.03 },
    ];

    for (const blob of blobs) {
      // Multi-layer radial gradient simulation
      for (let ring = 3; ring >= 0; ring--) {
        const ringR = blob.r * (1 - ring * 0.2);
        const ringAlpha = blob.alpha * (1 + ring * 0.3);
        g.fillStyle(blob.color, ringAlpha);
        g.fillCircle(blob.x, blob.y, ringR);
      }
    }

    this.nebula = g;
  }

  private createStarLayers() {
    for (const cfg of LAYER_CONFIGS) {
      const stars: { x: number; y: number; size: number; brightness: number }[] = [];
      for (let i = 0; i < cfg.count; i++) {
        stars.push({
          x: Math.random() * GAME_WIDTH,
          y: Math.random() * GAME_HEIGHT,
          size: cfg.minSize + Math.random() * (cfg.maxSize - cfg.minSize),
          brightness: cfg.minBright + Math.random() * (cfg.maxBright - cfg.minBright),
        });
      }

      const graphics = this.scene.add.graphics()
        .setDepth(DEPTH.BACKDROP_FAR + 1)
        .setScrollFactor(0);

      this.layers.push({ graphics, speed: cfg.speed, stars });
    }
  }

  update(_time: number, delta: number) {
    this.offset += delta * 0.02;

    for (const layer of this.layers) {
      layer.graphics.clear();
      for (const star of layer.stars) {
        const y = (star.y + this.offset * layer.speed) % GAME_HEIGHT;
        // Twinkling — slight alpha variation
        const twinkle = 0.85 + 0.15 * Math.sin(this.offset * 0.003 + star.x * 0.1);
        const alpha = star.brightness * twinkle;

        // Star core
        layer.graphics.fillStyle(0xffffff, alpha);
        layer.graphics.fillCircle(star.x, y, star.size);

        // Faint blue glow on brighter stars
        if (star.brightness > 0.5) {
          layer.graphics.fillStyle(0x88aaff, alpha * 0.3);
          layer.graphics.fillCircle(star.x, y, star.size * 2.5);
        }
      }
    }
  }

  destroy() {
    for (const layer of this.layers) {
      layer.graphics.destroy();
    }
    this.layers = [];
    if (this.nebula) {
      this.nebula.destroy();
      this.nebula = null;
    }
  }
}
