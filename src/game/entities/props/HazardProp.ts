import Phaser from "phaser";

export class HazardProp extends Phaser.GameObjects.Rectangle {
  constructor(scene: Phaser.Scene, x: number, y: number, w: number, h: number) {
    super(scene, x, y, w, h, 0xaa4422, 0.3);
    scene.add.existing(this);
  }
}
