import Phaser from "phaser";

export class BriefingScene extends Phaser.Scene {
  constructor() {
    super("Briefing");
  }

  create() {
    this.add.rectangle(240, 135, 480, 270, 0x05070b);
    this.add
      .text(240, 20, "MISSION BRIEFING", { fontSize: "20px", color: "#f3c969", fontFamily: "monospace" })
      .setOrigin(0.5);
    this.add
      .text(240, 50, "BORDER ORBIT", { fontSize: "16px", color: "#4fe3d6", fontFamily: "monospace" })
      .setOrigin(0.5);

    const briefingLines = [
      "Destroy 10 fighter drones",
      "Escort the tanker to safety",
      "Neutralize the Corsair Carrier",
    ];
    briefingLines.forEach((line, i) => {
      this.add
        .text(40, 85 + i * 20, `• ${line}`, { fontSize: "13px", color: "#cccccc", fontFamily: "monospace" });
    });

    const launch = this.add
      .text(240, 210, "[ LAUNCH MISSION ]", { fontSize: "18px", color: "#4fe3d6", fontFamily: "monospace" })
      .setOrigin(0.5)
      .setInteractive();
    launch.on("pointerover", () => launch.setColor("#ffffff"));
    launch.on("pointerout", () => launch.setColor("#4fe3d6"));
    launch.on("pointerup", () => this.scene.start("Gameplay"));

    this.input.keyboard?.once("keydown-ENTER", () => this.scene.start("Gameplay"));
    this.input.keyboard?.once("keydown-ESC", () => this.scene.start("MainMenu"));
  }
}
