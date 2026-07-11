import Phaser from "phaser";

export class FXSystem {
  constructor(private scene: Phaser.Scene) {}

  explosion(x: number, y: number): void {
    // 10-12 particles, orange burst, 400ms lifetime
    this.scene.add.particles(x, y, "proj_blaster", {
      speed: { min: 60, max: 140 },
      lifespan: 400,
      quantity: 10,
      tint: 0xef5a43,
      scale: { start: 1.2, end: 0 },
      alpha: { start: 1, end: 0 },
      blendMode: "ADD",
      emitting: false,
    }).explode(10, x, y);
  }

  hit(x: number, y: number): void {
    // 4-5 particles, cyan burst, 200ms lifetime
    this.scene.add.particles(x, y, "proj_blaster", {
      speed: { min: 30, max: 80 },
      lifespan: 200,
      quantity: 5,
      tint: 0x4fe3d6,
      scale: { start: 0.8, end: 0 },
      alpha: { start: 1, end: 0 },
      emitting: false,
    }).explode(5, x, y);
  }
}
