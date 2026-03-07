import Phaser from "phaser";

export class CreditsScene extends Phaser.Scene {
  constructor() {
    super("Credits");
  }

  create() {
    this.add.text(20, 20, "Credits", { fontSize: "24px", color: "#ffffff" });
    this.add
      .text(20, 80, "Back to Menu", { fontSize: "16px", color: "#4FE3D6" })
      .setInteractive()
      .on("pointerup", () => this.scene.start("MainMenu"));
  }
}
