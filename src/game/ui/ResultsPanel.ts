import Phaser from "phaser";
import { DEPTH, FONT_SIZES, RANK_BONUS_SALVAGE, UI_COLORS } from "../config/constants";
import { MissionResult } from "../utils/types";

const RANK_COLORS: Record<string, string> = {
  S: "#ffd700",
  A: "#ffffff",
  B: "#aaaaaa",
  C: "#888888",
};

export class ResultsPanel {
  private objects: Phaser.GameObjects.GameObject[] = [];

  constructor(private scene: Phaser.Scene) {}

  show(result: MissionResult & { shotsFired?: number; accuracy?: number; maxCombo?: number }) {
    this.objects.forEach((o) => o.destroy());
    this.objects = [];

    const panelW = Math.min(860, this.scene.scale.width * 0.72);
    const panelH = Math.min(620, this.scene.scale.height * 0.76);
    const glow = this.scene.add.rectangle(this.scene.scale.width * 0.5, this.scene.scale.height * 0.46, panelW + 12, panelH + 12, 0x15314a, 0.08);
    const panel = this.scene.add.rectangle(this.scene.scale.width * 0.5, this.scene.scale.height * 0.46, panelW, panelH, 0x0a1020, 0.94).setStrokeStyle(1, 0x36506b, 0.7);
    const top = this.scene.add.rectangle(panel.x, panel.y - panelH * 0.5 + 10, panelW - 30, 3, 0x6cd9ff, 0.5);
    const bottom = this.scene.add.rectangle(panel.x, panel.y + panelH * 0.5 - 10, panelW - 30, 2, 0xf3c969, 0.18);
    this.objects.push(glow, panel, top, bottom);

    const x = panel.x - panelW * 0.42;
    let y = panel.y - panelH * 0.42;

    // Title
    const title = this.scene.add.text(x, y, "Mission Results", { fontSize: FONT_SIZES.XXL, color: UI_COLORS.GOLD, fontStyle: "bold" }).setDepth(DEPTH.HUD);
    this.objects.push(title);
    y += 72;

    // Mission name
    const missionName = result.missionId.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
    const missionText = this.scene.add.text(x, y, missionName, { fontSize: FONT_SIZES.LG_PLUS, color: UI_COLORS.WHITE }).setDepth(DEPTH.HUD);
    this.objects.push(missionText);
    y += 48;

    // Rank — large and prominent
    const rankColor = RANK_COLORS[result.rank] ?? RANK_COLORS.C;
    const rankLabel = this.scene.add.text(x, y, "RANK", { fontSize: FONT_SIZES.MD, color: UI_COLORS.GREY }).setDepth(DEPTH.HUD);
    const rankValue = this.scene.add.text(x + 80, y - 8, result.rank, { fontSize: FONT_SIZES.TITLE, color: rankColor, fontStyle: "bold" }).setDepth(DEPTH.HUD);
    this.objects.push(rankLabel, rankValue);

    // S-rank glow effect
    if (result.rank === "S") {
      this.scene.tweens.add({
        targets: rankValue,
        alpha: { from: 0.7, to: 1 },
        duration: 500,
        yoyo: true,
        repeat: -1,
      });
    }
    y += 70;

    // Score — medium prominence
    const scoreText = this.scene.add.text(x, y, `Score  ${result.score.toLocaleString()}`, { fontSize: FONT_SIZES.LG, color: UI_COLORS.GOLD, fontStyle: "bold" }).setDepth(DEPTH.HUD);
    this.objects.push(scoreText);
    y += 42;

    // Secondary stats in a compact grid
    const accuracy = result.accuracy ? `${Math.round(result.accuracy)}%` : "N/A";
    const stats = [
      ["Kills", `${result.kills}`],
      ["Accuracy", accuracy],
      ["Max Combo", `x${result.maxCombo ?? 1}`],
      ["Damage Taken", `${result.damageTaken}`],
    ];

    stats.forEach(([label, value]) => {
      const lbl = this.scene.add.text(x, y, label, { fontSize: FONT_SIZES.SM, color: UI_COLORS.GREY }).setDepth(DEPTH.HUD);
      const val = this.scene.add.text(x + 160, y, value, { fontSize: FONT_SIZES.SM, color: UI_COLORS.WHITE }).setDepth(DEPTH.HUD);
      this.objects.push(lbl, val);
      y += 26;
    });

    y += 8;

    // Optional objective
    const objLabel = result.optionalCompleted ? "Optional Objective" : "Optional Objective";
    const objValue = result.optionalCompleted ? "Complete" : "Missed";
    const objColor = result.optionalCompleted ? UI_COLORS.SUCCESS_GREEN : UI_COLORS.DARK_GREY;
    const objLbl = this.scene.add.text(x, y, objLabel, { fontSize: FONT_SIZES.SM, color: UI_COLORS.GREY }).setDepth(DEPTH.HUD);
    const objVal = this.scene.add.text(x + 160, y, objValue, { fontSize: FONT_SIZES.SM, color: objColor, fontStyle: "bold" }).setDepth(DEPTH.HUD);
    this.objects.push(objLbl, objVal);
    y += 34;

    // Salvage breakdown
    const rankKey = result.rank as keyof typeof RANK_BONUS_SALVAGE;
    const rankBonus = RANK_BONUS_SALVAGE[rankKey] ?? 0;
    const base = result.salvageEarned - rankBonus;
    const salvageBreakdown = rankBonus > 0
      ? `+${base} base  +${rankBonus} ${result.rank}-rank  = +${result.salvageEarned}`
      : `+${result.salvageEarned}`;
    const salvLbl = this.scene.add.text(x, y, "Salvage Earned", { fontSize: FONT_SIZES.SM, color: UI_COLORS.GREY }).setDepth(DEPTH.HUD);
    const salvVal = this.scene.add.text(x + 160, y, salvageBreakdown, { fontSize: FONT_SIZES.SM, color: UI_COLORS.GOLD, fontStyle: "bold" }).setDepth(DEPTH.HUD);
    this.objects.push(salvLbl, salvVal);
  }
}
