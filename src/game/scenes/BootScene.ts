import Phaser from "phaser";

export class BootScene extends Phaser.Scene {
  constructor() {
    super("Boot");
  }

  create() {
    const shipGraphics = this.add.graphics();
    shipGraphics.fillStyle(0xff6b1d, 1);
    shipGraphics.fillTriangle(16, 0, 32, 32, 0, 32);
    shipGraphics.lineStyle(2, 0x1b2430);
    shipGraphics.strokeTriangle(16, 0, 32, 32, 0, 32);
    shipGraphics.generateTexture("ship_player", 32, 32);
    shipGraphics.destroy();

    const projGraphics = this.add.graphics();
    projGraphics.fillStyle(0x4fe3d6, 1);
    projGraphics.fillCircle(4, 4, 4);
    projGraphics.generateTexture("proj_blaster", 8, 8);
    projGraphics.destroy();

    const enemyGraphics = this.add.graphics();
    enemyGraphics.fillStyle(0xef5a43, 1);
    enemyGraphics.fillTriangle(16, 0, 32, 32, 0, 32);
    enemyGraphics.lineStyle(2, 0x05070b);
    enemyGraphics.strokeTriangle(16, 0, 32, 32, 0, 32);
    enemyGraphics.generateTexture("ship_enemy_needle", 32, 32);
    enemyGraphics.destroy();

    this.scene.start("Preload");
  }
}
