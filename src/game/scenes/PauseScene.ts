import Phaser from "phaser";
import { AudioService } from "../systems/AudioService";

export class PauseScene extends Phaser.Scene {
  constructor() {
    super("Pause");
  }

  create(): void {
    const audio: AudioService | undefined = this.game.registry.get("audioService");
    audio?.pauseMusic();
    this.add.rectangle(480, 270, 960, 540, 0x000000, 0.76);
    this.add.rectangle(480, 270, 500, 350, 0x03060c, 0.96).setStrokeStyle(1, 0xffffff, 0.72);
    this.add.text(480, 132, "FLIGHT PAUSED", {
      fontFamily: "monospace", fontSize: "30px", color: "#ffffff", letterSpacing: 5,
    }).setOrigin(0.5);
    this.add.text(480, 184, "Q / E  ROLL     SHIFT / CTRL  THRUST\nLMB  LASER      RMB  CHARGE      B  BOMB      X  U-TURN", {
      fontFamily: "monospace", fontSize: "11px", color: "#8c969f", align: "center", lineSpacing: 7,
    }).setOrigin(0.5);
    this.makeButton(360, 252, "RESUME FLIGHT", true, () => {
      audio?.resumeMusic();
      this.scene.stop();
      this.scene.resume("Gameplay");
    });
    this.makeButton(360, 310, "RESTART MISSION", false, () => {
      audio?.stopMusic();
      const missionId: string | undefined = this.game.registry.get("currentMissionId");
      this.scene.stop("Gameplay");
      this.scene.stop();
      this.scene.start("Briefing", { missionId });
    });
    this.makeButton(360, 368, "ABORT TO MAP", false, () => {
      audio?.stopMusic();
      this.scene.stop("Gameplay");
      this.scene.stop();
      this.scene.start("MainMenu");
    });
    this.input.keyboard?.once("keydown-ESC", () => {
      audio?.resumeMusic();
      this.scene.stop();
      this.scene.resume("Gameplay");
    });
  }

  private makeButton(x: number, y: number, label: string, primary: boolean, action: () => void): void {
    const bg = this.add.rectangle(x, y, 240, 42, primary ? 0xf3c969 : 0x03060c)
      .setOrigin(0).setStrokeStyle(1, primary ? 0xf3c969 : 0x8c969f).setInteractive({ useHandCursor: true });
    const text = this.add.text(x + 18, y + 13, label, {
      fontFamily: "monospace", fontSize: "12px", color: primary ? "#000000" : "#ffffff", letterSpacing: 1,
    });
    bg.on("pointerover", () => text.setColor(primary ? "#000000" : "#f3c969"));
    bg.on("pointerup", action);
  }
}
