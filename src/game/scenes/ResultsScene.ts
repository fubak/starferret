import Phaser from "phaser";

export class ResultsScene extends Phaser.Scene {
  constructor() {
    super("Results");
  }

  create() {
    this.add.text(20, 20, "Results", { fontSize: "24px", color: "#f3c969" });
    this.add
      .text(20, 80, "Return to Menu", { fontSize: "16px", color: "#ffffff" })
      .setInteractive()
      .on("pointerup", () => this.scene.start("MainMenu"));
  }
}
