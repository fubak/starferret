import Phaser from "phaser";

export class PreloadScene extends Phaser.Scene {
  constructor() {
    super("Preload");
  }

  preload() {
    this.add.text(20, 20, "Loading assets...", { color: "#f3c969" });
    this.time.delayedCall(500, () => {
      this.scene.start("MainMenu");
    });
  }
}
