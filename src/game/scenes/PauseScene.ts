import Phaser from "phaser";

export class PauseScene extends Phaser.Scene {
  constructor() {
    super("Pause");
  }

  create(): void {
    // Semi-transparent overlay
    const overlay = this.add.rectangle(240, 135, 480, 270, 0x000000, 0.6);
    overlay.setScrollFactor(0);

    this.add
      .text(240, 90, "PAUSED", { fontSize: "28px", color: "#f3c969", fontFamily: "monospace" })
      .setOrigin(0.5)
      .setScrollFactor(0);

    const resume = this.add
      .text(240, 140, "[ RESUME ]", { fontSize: "18px", color: "#4fe3d6", fontFamily: "monospace" })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setInteractive();
    resume.on("pointerover", () => resume.setColor("#ffffff"));
    resume.on("pointerout", () => resume.setColor("#4fe3d6"));
    resume.on("pointerup", () => {
      this.scene.stop();
      this.scene.resume("Gameplay");
    });

    const quit = this.add
      .text(240, 175, "[ QUIT TO MENU ]", { fontSize: "18px", color: "#ff6b6b", fontFamily: "monospace" })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setInteractive();
    quit.on("pointerover", () => quit.setColor("#ffffff"));
    quit.on("pointerout", () => quit.setColor("#ff6b6b"));
    quit.on("pointerup", () => {
      this.scene.stop("Gameplay");
      this.scene.stop();
      this.scene.start("MainMenu");
    });

    this.input.keyboard?.once("keydown-ESC", () => {
      this.scene.stop();
      this.scene.resume("Gameplay");
    });
  }
}
