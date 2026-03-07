import Phaser from "phaser";

export class MainMenuScene extends Phaser.Scene {
  constructor() {
    super("MainMenu");
  }

  create() {
    this.add.text(20, 20, "Star Ferret", { fontSize: "32px", color: "#f3c969" });
    const start = this.add
      .text(20, 80, "Start Campaign", { fontSize: "18px", color: "#ffffff" })
      .setInteractive();
    start.on("pointerup", () => this.scene.start("Briefing"));
  }
}
