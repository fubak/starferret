import Phaser from "phaser";

export class PreloadScene extends Phaser.Scene {
  constructor() {
    super("Preload");
  }

  preload() {
    const bar = this.add.graphics();
    this.load.on("progress", (v: number) => {
      bar.clear();
      bar.fillStyle(0x4fe3d6);
      bar.fillRect(80, 127, Math.floor(320 * v), 16);
    });

    this.load.image("bg_stars", "assets/sprites/bg_stars.png");
    this.load.image("ship_player", "assets/sprites/ship_player.png");
    this.load.image("ship_enemy_needle", "assets/sprites/ship_enemy_needle.png");
    this.load.image("ship_enemy_pike", "assets/sprites/ship_enemy_pike.png");
    this.load.image("proj_blaster", "assets/sprites/proj_blaster.png");
    this.load.image("pickup_health", "assets/sprites/pickup_health.png");
    this.load.image("pickup_shield", "assets/sprites/pickup_shield.png");
    this.load.image("pickup_boost", "assets/sprites/pickup_boost.png");
  }

  create() {
    this.scene.start("MainMenu");
  }
}
