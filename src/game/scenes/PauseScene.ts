import Phaser from "phaser";

export class PauseScene extends Phaser.Scene {
  constructor() {
    super("Pause");
  }

  create() {
    this.add.text(20, 20, "Paused", { fontSize: "24px", color: "#ffffff" });
    this.input.keyboard!.once("keydown-ESC", () => {
      this.scene.stop();
      this.scene.resume("Gameplay");
    });
  }
}
