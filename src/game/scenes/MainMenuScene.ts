import Phaser from "phaser";

export class MainMenuScene extends Phaser.Scene {
  constructor() {
    super("MainMenu");
  }

  create() {
    this.add.rectangle(240, 135, 480, 270, 0x05070b);
    this.add
      .text(240, 60, "STAR FERRET", { fontSize: "36px", color: "#f3c969", fontFamily: "monospace" })
      .setOrigin(0.5);
    this.add
      .text(240, 95, "pixel-art space shooter", { fontSize: "12px", color: "#4fe3d6", fontFamily: "monospace" })
      .setOrigin(0.5);

    const start = this.add
      .text(240, 155, "[ START CAMPAIGN ]", { fontSize: "18px", color: "#ffffff", fontFamily: "monospace" })
      .setOrigin(0.5)
      .setInteractive();
    start.on("pointerover", () => start.setColor("#f3c969"));
    start.on("pointerout", () => start.setColor("#ffffff"));
    start.on("pointerup", () => this.scene.start("Briefing"));

    const credits = this.add
      .text(240, 195, "[ CREDITS ]", { fontSize: "14px", color: "#666666", fontFamily: "monospace" })
      .setOrigin(0.5)
      .setInteractive();
    credits.on("pointerover", () => credits.setColor("#aaaaaa"));
    credits.on("pointerout", () => credits.setColor("#666666"));
    credits.on("pointerup", () => this.scene.start("Credits"));
  }
}
