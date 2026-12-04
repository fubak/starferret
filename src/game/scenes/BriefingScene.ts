import Phaser from "phaser";

export class BriefingScene extends Phaser.Scene {
  constructor() {
    super("Briefing");
  }

  create(data?: { missionId?: string }) {
    const missionId = data?.missionId ?? "border_orbit";

    this.add.text(20, 20, "Mission Briefing", { fontSize: "24px", color: "#ffffff" });
    this.add.text(20, 60, `Mission: ${missionId.replace(/_/g, " ")}`, {
      fontSize: "16px",
      color: "#f3c969",
    });
    this.add
      .text(20, 120, "Press Enter to Launch", { fontSize: "16px", color: "#4FE3D6" })
      .setInteractive()
      .on("pointerup", () => this.scene.start("Gameplay", { missionId }));

    this.input.keyboard!.on("keydown-ENTER", () => {
      this.scene.start("Gameplay", { missionId });
    });
  }
}
