import Phaser from "phaser";
import { getRailMission } from "../rail/RailCampaign";

export class BriefingScene extends Phaser.Scene {
  constructor() {
    super("Briefing");
  }

  create(data?: { missionId?: string; training?: boolean }): void {
    const passed = (this.scene.settings.data as { missionId?: string; training?: boolean } | undefined) ?? data;
    const mission = getRailMission(passed?.missionId);
    this.add.image(480, 270, mission.backgroundKey).setDisplaySize(960, 540).setTint(0x52606c);
    this.add.rectangle(480, 270, 960, 540, 0x02050a, 0.72);
    this.add.rectangle(64, 54, 832, 432, 0x02060b, 0.82).setOrigin(0).setStrokeStyle(1, 0xffffff, 0.62);
    this.add.rectangle(64, 54, 8, 432, mission.bossColor).setOrigin(0);

    this.add.text(98, 80, passed?.training ? "TRAINING BRIEF" : "MISSION BRIEFING", {
      fontFamily: "monospace", fontSize: "12px", color: "#f3c969", letterSpacing: 3,
    });
    this.add.text(96, 112, mission.displayName, {
      fontFamily: "monospace", fontSize: "48px", color: "#ffffff", fontStyle: "bold", letterSpacing: 3,
    });
    this.add.text(98, 173, `${mission.sectorCode} // ${mission.vehicle.toUpperCase()} // ${mission.mode === "all-range" ? "ALL-RANGE ENGAGEMENT" : "3D SCROLL ROUTE"}`, {
      fontFamily: "monospace", fontSize: "12px", color: "#55e8ff", letterSpacing: 2,
    });
    this.add.text(98, 224, mission.briefing, {
      fontFamily: "monospace", fontSize: "16px", color: "#d7dde1", lineSpacing: 7, wordWrap: { width: 720 },
    });
    this.add.text(98, 318, "OPTIONAL ROUTE OBJECTIVE", {
      fontFamily: "monospace", fontSize: "10px", color: "#f3c969", letterSpacing: 2,
    });
    this.add.text(98, 342, mission.objective, {
      fontFamily: "monospace", fontSize: "14px", color: "#ffffff", wordWrap: { width: 700 },
    });
    this.add.text(98, 410, `MEDAL THRESHOLD  ${mission.medalHits} HITS + ALL WINGS SURVIVE`, {
      fontFamily: "monospace", fontSize: "11px", color: "#8c969f", letterSpacing: 1,
    });

    const launch = this.add.rectangle(638, 420, 214, 44, 0xf3c969).setOrigin(0).setInteractive({ useHandCursor: true });
    const launchText = this.add.text(658, 435, "LAUNCH MISSION", {
      fontFamily: "monospace", fontSize: "13px", color: "#000000", fontStyle: "bold", letterSpacing: 1,
    });
    launch.on("pointerover", () => launch.setFillStyle(0xffffff));
    launch.on("pointerout", () => launch.setFillStyle(0xf3c969));
    launch.on("pointerup", () => this.scene.start("Gameplay", { missionId: mission.id, training: passed?.training }));
    this.input.keyboard?.once("keydown-ENTER", () => this.scene.start("Gameplay", { missionId: mission.id, training: passed?.training }));
    this.input.keyboard?.once("keydown-ESC", () => this.scene.start("MainMenu"));
    if (typeof window !== "undefined" && (new URLSearchParams(window.location.search).has("test") || new URLSearchParams(window.location.search).has("training"))) {
      this.time.delayedCall(180, () => this.scene.start("Gameplay", { missionId: mission.id, training: passed?.training }));
    }
    launchText.setDepth(2);
  }
}
