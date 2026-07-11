import Phaser from "phaser";

export interface HealthBarConfig {
  scene: Phaser.Scene;
  x: number;
  y: number;
  width: number;
  maxHull: number;
  maxShield: number;
}

export class HealthBar extends Phaser.GameObjects.Container {
  private graphics: Phaser.GameObjects.Graphics;
  private barWidth: number;
  private maxHull: number;
  private maxShield: number;
  private currentHull: number;
  private currentShield: number;

  constructor(config: HealthBarConfig) {
    super(config.scene, config.x, config.y);
    this.barWidth = config.width;
    this.maxHull = config.maxHull;
    this.maxShield = config.maxShield;
    this.currentHull = config.maxHull;
    this.currentShield = config.maxShield;
    this.graphics = config.scene.add.graphics();
    this.add(this.graphics);
    config.scene.add.existing(this);
    this.setScrollFactor(0);
    this.setDepth(100);
    this.renderBars();
  }

  setMaxValues(maxHull: number, maxShield: number): void {
    this.maxHull = maxHull;
    this.maxShield = maxShield;
    // Re-render to avoid stale proportions when max changes without an immediate setValues call.
    this.renderBars();
  }

  setValues(hull: number, shield: number): void {
    this.currentHull = hull;
    this.currentShield = shield;
    this.renderBars();
  }

  private renderBars(): void {
    const { barWidth, maxHull, maxShield, currentHull, currentShield } = this;
    this.graphics.clear();

    // Hull bar background
    this.graphics.fillStyle(0x1b2430);
    this.graphics.fillRect(0, 0, barWidth, 6);

    // Hull bar fill (clamped [0, max])
    const clampedHull = Math.max(0, Math.min(currentHull, maxHull));
    this.graphics.fillStyle(0xf3c969);
    this.graphics.fillRect(0, 0, Math.round(barWidth * (clampedHull / maxHull)), 6);

    // Shield bar background
    this.graphics.fillStyle(0x1b2430);
    this.graphics.fillRect(0, 8, barWidth, 4);

    // Shield bar fill (clamped [0, max])
    const clampedShield = Math.max(0, Math.min(currentShield, maxShield));
    this.graphics.fillStyle(0x4fe3d6);
    this.graphics.fillRect(0, 8, Math.round(barWidth * (clampedShield / maxShield)), 4);
  }
}
