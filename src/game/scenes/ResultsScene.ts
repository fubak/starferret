import Phaser from "phaser";
import { getRailMission } from "../rail/RailCampaign";
import { SaveService } from "../systems/SaveService";

interface SquadResult {
  name: string;
  color: string;
  health: number;
}

export interface ResultsData {
  score: number;
  kills: number;
  combo: number;
  missionName: string;
  missionId?: string;
  medal?: boolean;
  hardRoute?: boolean;
  beaconsDestroyed?: number;
  objectiveProgress?: number;
  objectiveTarget?: number;
  nextMissions?: string[];
  squad?: SquadResult[];
  failed?: boolean;
  training?: boolean;
}

export class ResultsScene extends Phaser.Scene {
  constructor() {
    super("Results");
  }

  create(): void {
    const data = (this.scene.settings.data as ResultsData | undefined) ?? {
      score: 0, kills: 0, combo: 0, missionName: "UNKNOWN", failed: true,
    };
    const mission = getRailMission(data.missionId);
    const save = new SaveService();
    this.game.registry.get("audioService")?.stopMusic?.();

    let isNewBest = false;
    if (!data.failed && !data.training) {
      const unlocked = data.hardRoute ? mission.next : mission.next.slice(0, 1);
      save.completeMission(mission.id, unlocked, data.medal === true);
      isNewBest = save.updateBestScore(mission.id, data.score);
      if (mission.next.length === 0) save.recordCampaignClear();
    }

    this.add.image(480, 270, mission.backgroundKey).setDisplaySize(960, 540).setTint(0x4f5a65);
    this.add.rectangle(480, 270, 960, 540, 0x02050a, 0.76);
    this.add.rectangle(54, 44, 852, 452, 0x03060c, 0.88).setOrigin(0).setStrokeStyle(1, 0xffffff, 0.55);

    this.add.text(84, 72, data.failed ? "MISSION FAILED" : data.training ? "TRAINING COMPLETE" : data.hardRoute ? "MISSION ACCOMPLISHED" : "MISSION COMPLETE", {
      fontFamily: "monospace", fontSize: "14px", color: data.failed ? "#ff183d" : data.hardRoute ? "#f3c969" : "#55e8ff", letterSpacing: 4,
    });
    this.add.text(82, 108, mission.displayName, {
      fontFamily: "monospace", fontSize: "42px", color: "#ffffff", fontStyle: "bold", letterSpacing: 3,
    });
    if (data.medal) {
      this.add.text(824, 80, "★ MEDAL", { fontFamily: "monospace", fontSize: "18px", color: "#f3c969", letterSpacing: 2 }).setOrigin(1, 0);
    }

    const rows: Array<[string, string, string]> = [
      ["HITS", String(data.kills).padStart(3, "0"), data.kills >= mission.medalHits ? "MEDAL PACE" : `TARGET ${mission.medalHits}`],
      ["SCORE", String(data.score).padStart(7, "0"), isNewBest ? "NEW BEST" : "COMBAT TOTAL"],
      ["MAX CHAIN", `×${Math.max(1, data.combo)}`, "LOCK-ON COMBO"],
      ["ROUTE OBJECTIVE", `${data.objectiveProgress ?? data.beaconsDestroyed ?? 0}/${data.objectiveTarget ?? 4}`, data.hardRoute ? "HARD ROUTE OPEN" : "STANDARD ROUTE"],
    ];
    rows.forEach(([label, value, note], index) => {
      const y = 190 + index * 55;
      this.add.text(84, y, label, { fontFamily: "monospace", fontSize: "10px", color: "#8c969f", letterSpacing: 2 });
      this.add.text(252, y - 5, value, { fontFamily: "monospace", fontSize: "22px", color: "#ffffff" });
      this.add.text(410, y, note, { fontFamily: "monospace", fontSize: "10px", color: note.includes("OPEN") || note.includes("BEST") ? "#f3c969" : "#6f7c86" });
    });

    if (data.squad?.length) {
      this.add.text(652, 186, "WING STATUS", { fontFamily: "monospace", fontSize: "10px", color: "#8c969f", letterSpacing: 2 });
      data.squad.forEach((pilot, index) => {
        this.add.text(652, 218 + index * 36, `${pilot.name.padEnd(9, " ")} ${pilot.health > 0 ? `${Math.ceil(pilot.health)}%` : "DOWN"}`, {
          fontFamily: "monospace", fontSize: "12px", color: pilot.health > 0 ? pilot.color : "#ff183d",
        });
      });
    }

    if (data.failed) {
      this.makeButton(650, 405, "RETRY MISSION", true, () => this.scene.start("Briefing", { missionId: mission.id }));
    } else if (data.training) {
      this.add.text(650, 396, "FLIGHT CERTIFIED", { fontFamily: "monospace", fontSize: "16px", color: "#55e8ff", letterSpacing: 2 });
    } else if (mission.next.length > 0) {
      const available = data.hardRoute ? mission.next : mission.next.slice(0, 1);
      available.forEach((missionId, index) => {
        const next = getRailMission(missionId);
        this.makeButton(590, 390 + index * 48, `NEXT // ${next.displayName}`, index === 0, () => {
          this.scene.start("Briefing", { missionId });
        });
      });
    } else {
      this.add.text(650, 396, "CAMPAIGN CLEARED", { fontFamily: "monospace", fontSize: "16px", color: "#f3c969", letterSpacing: 2 });
      this.makeButton(590, 430, "VIEW ENDING", true, () => this.scene.start("Credits", { ending: true }));
    }
    this.makeButton(84, 438, "RETURN TO ROUTE MAP", false, () => this.scene.start("MainMenu"));
  }

  private makeButton(x: number, y: number, label: string, primary: boolean, action: () => void): void {
    const width = label.length > 22 ? 270 : 230;
    const bg = this.add.rectangle(x, y, width, 38, primary ? 0xf3c969 : 0x03060c, 1)
      .setOrigin(0).setStrokeStyle(1, primary ? 0xf3c969 : 0x8c969f).setInteractive({ useHandCursor: true });
    const text = this.add.text(x + 14, y + 11, label, {
      fontFamily: "monospace", fontSize: "11px", color: primary ? "#000000" : "#ffffff", letterSpacing: 1,
    });
    bg.on("pointerover", () => text.setColor(primary ? "#000000" : "#f3c969"));
    bg.on("pointerup", action);
  }
}
