import Phaser from "phaser";

export interface ResultsData {
  score: number;
  kills: number;
  combo: number;
  missionName: string;
}

export class ResultsScene extends Phaser.Scene {
  constructor() {
    super("Results");
  }

  create(): void {
    const data =
      (this.scene.settings.data as ResultsData) || {
        score: 0,
        kills: 0,
        combo: 0,
        missionName: "Unknown",
      };

    this.add
      .text(240, 40, "MISSION COMPLETE", { fontSize: "24px", color: "#f3c969", fontFamily: "monospace" })
      .setOrigin(0.5);
    this.add
      .text(240, 70, data.missionName, { fontSize: "16px", color: "#4fe3d6", fontFamily: "monospace" })
      .setOrigin(0.5);

    this.add.text(140, 110, "SCORE", { fontSize: "14px", color: "#aaaaaa", fontFamily: "monospace" });
    this.add.text(300, 110, String(data.score), { fontSize: "14px", color: "#ffffff", fontFamily: "monospace" });

    this.add.text(140, 130, "KILLS", { fontSize: "14px", color: "#aaaaaa", fontFamily: "monospace" });
    this.add.text(300, 130, String(data.kills), { fontSize: "14px", color: "#ffffff", fontFamily: "monospace" });

    this.add.text(140, 150, "MAX COMBO", { fontSize: "14px", color: "#aaaaaa", fontFamily: "monospace" });
    this.add.text(300, 150, data.combo + "x", { fontSize: "14px", color: "#ffffff", fontFamily: "monospace" });

    this.add
      .text(240, 210, "[ RETURN TO MENU ]", { fontSize: "16px", color: "#4fe3d6", fontFamily: "monospace" })
      .setOrigin(0.5)
      .setInteractive()
      .on("pointerup", () => this.scene.start("MainMenu"));
  }
}
