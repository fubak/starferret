import Phaser from "phaser";
import { DEPTH, FONT_FAMILY_TITLE, FONT_SIZES, RANK_BONUS_SALVAGE, RANK_THRESHOLDS, UI_COLORS } from "../config/constants";
import { MissionResult } from "../utils/types";
import { createPanelFrame } from "./PanelFrame";

/** Map rank letter to star count: C=1, B=2, A=3, S=4 */
const RANK_STARS: Record<string, number> = { C: 1, B: 2, A: 3, S: 4 };

/** Star colors */
const STAR_FILLED = 0xffd700;
const STAR_EMPTY = 0x334455;

function drawStar(gfx: Phaser.GameObjects.Graphics, cx: number, cy: number, outerR: number, filled: boolean) {
  const innerR = outerR * 0.42;
  const points = 5;
  const color = filled ? STAR_FILLED : STAR_EMPTY;
  const alpha = filled ? 1 : 0.35;

  gfx.fillStyle(color, alpha);
  gfx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / points - Math.PI / 2;
    const px = cx + Math.cos(angle) * r;
    const py = cy + Math.sin(angle) * r;
    if (i === 0) gfx.moveTo(px, py);
    else gfx.lineTo(px, py);
  }
  gfx.closePath();
  gfx.fillPath();

  if (filled) {
    gfx.lineStyle(1.5, 0xffe066, 0.8);
    gfx.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const angle = (i * Math.PI) / points - Math.PI / 2;
      const px = cx + Math.cos(angle) * r;
      const py = cy + Math.sin(angle) * r;
      if (i === 0) gfx.moveTo(px, py);
      else gfx.lineTo(px, py);
    }
    gfx.closePath();
    gfx.strokePath();
  }
}

export class ResultsPanel {
  private objects: Phaser.GameObjects.GameObject[] = [];

  constructor(private scene: Phaser.Scene) {}

  show(result: MissionResult & { shotsFired?: number; accuracy?: number; maxCombo?: number }) {
    this.objects.forEach((o) => o.destroy());
    this.objects = [];

    const panelW = Math.min(860, this.scene.scale.width * 0.72);
    const panelH = Math.min(660, this.scene.scale.height * 0.8);
    const cx = this.scene.scale.width * 0.5;
    const cy = this.scene.scale.height * 0.46;

    const panelParts = createPanelFrame(this.scene, {
      x: cx,
      y: cy,
      width: panelW,
      height: panelH,
      variant: "main",
      depth: DEPTH.HUD,
      alpha: 0.94,
    });
    this.objects.push(...panelParts);

    const x = cx - panelW * 0.42;
    let y = cy - panelH * 0.42;

    // Title
    const title = this.scene.add.text(x, y, "Mission Complete", {
      fontSize: FONT_SIZES.XXL,
      color: UI_COLORS.GOLD,
      fontStyle: "bold",
      fontFamily: FONT_FAMILY_TITLE,
    }).setDepth(DEPTH.HUD);
    this.objects.push(title);
    y += 60;

    // Mission name
    const missionName = result.missionId.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
    const missionText = this.scene.add.text(x, y, missionName, {
      fontSize: FONT_SIZES.LG_PLUS, color: UI_COLORS.WHITE,
    }).setDepth(DEPTH.HUD);
    this.objects.push(missionText);
    y += 52;

    // === Star Rating ===
    const starCount = RANK_STARS[result.rank] ?? 1;
    const totalStars = 4;
    const starR = 18;
    const starSpacing = starR * 2.8;
    const starsGfx = this.scene.add.graphics().setDepth(DEPTH.HUD + 1);
    this.objects.push(starsGfx);

    const starStartX = x + 10;
    const starY = y + starR;

    // Draw empty star outlines
    for (let i = 0; i < totalStars; i++) {
      drawStar(starsGfx, starStartX + i * starSpacing, starY, starR, false);
    }

    // Animate filled stars popping in
    for (let i = 0; i < starCount; i++) {
      this.scene.time.delayedCall(500 + i * 250, () => {
        drawStar(starsGfx, starStartX + i * starSpacing, starY, starR, true);
        this.scene.cameras.main.shake(80, 0.003);

        if (i === starCount - 1 && starCount >= 3) {
          this.spawnStarBurst(starStartX + i * starSpacing, starY);
        }
      });
    }

    // Rank label next to stars
    const rankLabel = this.scene.add.text(
      starStartX + totalStars * starSpacing + 12, starY - 10,
      `${result.rank}-Rank`,
      {
        fontSize: FONT_SIZES.LG,
        color: starCount >= 4 ? "#ffd700" : starCount >= 3 ? UI_COLORS.WHITE : UI_COLORS.GREY,
        fontStyle: "bold",
      }
    ).setDepth(DEPTH.HUD).setAlpha(0);
    this.objects.push(rankLabel);
    this.scene.tweens.add({ targets: rankLabel, alpha: 1, duration: 400, delay: 500 + starCount * 250 });

    y += starR * 2 + 18;

    // === Score (counts up) ===
    const scoreText = this.scene.add.text(x, y, "Score  0", {
      fontSize: FONT_SIZES.LG, color: UI_COLORS.GOLD, fontStyle: "bold",
    }).setDepth(DEPTH.HUD);
    this.objects.push(scoreText);
    const scoreCounter = { value: 0 };
    this.scene.tweens.add({
      targets: scoreCounter,
      value: result.score,
      duration: Math.min(2000, 600 + result.score * 0.05),
      delay: 1000,
      ease: "Power2",
      onUpdate: () => {
        scoreText.setText(`Score  ${Math.floor(scoreCounter.value).toLocaleString()}`);
      },
    });
    y += 42;

    // === Achievement Progress Bars ===
    const achievements = this.buildAchievements(result);
    achievements.forEach((ach, i) => {
      const entryDelay = 1200 + i * 180;
      const barW = Math.min(320, panelW * 0.4);
      const barH = 14;

      const lbl = this.scene.add.text(x, y + 2, ach.label, {
        fontSize: FONT_SIZES.SM, color: UI_COLORS.GREY,
      }).setDepth(DEPTH.HUD).setAlpha(0);
      this.objects.push(lbl);
      this.scene.tweens.add({ targets: lbl, alpha: 1, duration: 300, delay: entryDelay });

      const valText = this.scene.add.text(x + 140 + barW + 12, y + 2, `${Math.round(ach.percent)}%`, {
        fontSize: FONT_SIZES.SM,
        color: ach.percent >= 100 ? UI_COLORS.GOLD : ach.percent >= 75 ? UI_COLORS.WHITE : UI_COLORS.GREY,
        fontStyle: ach.percent >= 100 ? "bold" : "normal",
      }).setDepth(DEPTH.HUD).setAlpha(0);
      this.objects.push(valText);
      this.scene.tweens.add({ targets: valText, alpha: 1, duration: 300, delay: entryDelay + 200 });

      const barX = x + 140;
      const barBg = this.scene.add.rectangle(
        barX + barW * 0.5, y + barH * 0.5 + 2,
        barW, barH, 0x1a2a3a, 0.8
      ).setStrokeStyle(1, 0x2a3a4a, 0.5).setDepth(DEPTH.HUD);
      this.objects.push(barBg);

      const fillW = Math.max(2, barW * Math.min(1, ach.percent / 100));
      const barFill = this.scene.add.rectangle(barX + 1, y + 3, 0, barH - 2, ach.color, 0.85)
        .setOrigin(0, 0).setDepth(DEPTH.HUD + 0.1);
      this.objects.push(barFill);

      this.scene.tweens.add({
        targets: barFill, width: fillW,
        duration: 600, delay: entryDelay + 100, ease: "Power2",
      });

      y += 30;
    });

    y += 8;

    // Optional objective
    const objValue = result.optionalCompleted ? "Complete" : "Missed";
    const objColor = result.optionalCompleted ? UI_COLORS.SUCCESS_GREEN : UI_COLORS.DARK_GREY;
    const objIcon = result.optionalCompleted ? "★" : "☆";
    const objLbl = this.scene.add.text(x, y, "Optional Objective", {
      fontSize: FONT_SIZES.SM, color: UI_COLORS.GREY,
    }).setDepth(DEPTH.HUD);
    const objVal = this.scene.add.text(x + 160, y, `${objIcon} ${objValue}`, {
      fontSize: FONT_SIZES.SM, color: objColor, fontStyle: "bold",
    }).setDepth(DEPTH.HUD);
    this.objects.push(objLbl, objVal);
    y += 34;

    // Salvage breakdown
    const rankKey = result.rank as keyof typeof RANK_BONUS_SALVAGE;
    const rankBonus = RANK_BONUS_SALVAGE[rankKey] ?? 0;
    const base = result.salvageEarned - rankBonus;
    const salvageBreakdown = rankBonus > 0
      ? `+${base} base  +${rankBonus} ${result.rank}-rank  = +${result.salvageEarned}`
      : `+${result.salvageEarned}`;
    const salvLbl = this.scene.add.text(x, y, "Salvage Earned", {
      fontSize: FONT_SIZES.SM, color: UI_COLORS.GREY,
    }).setDepth(DEPTH.HUD);
    const salvVal = this.scene.add.text(x + 160, y, salvageBreakdown, {
      fontSize: FONT_SIZES.SM, color: UI_COLORS.GOLD, fontStyle: "bold",
    }).setDepth(DEPTH.HUD);
    this.objects.push(salvLbl, salvVal);
  }

  private buildAchievements(result: MissionResult & { shotsFired?: number; accuracy?: number; maxCombo?: number }) {
    const scoreMax = RANK_THRESHOLDS.S * 1.2;
    const scorePercent = Math.min(100, (result.score / scoreMax) * 100);
    const accuracyPercent = result.accuracy ?? 0;
    const maxDmgForZero = 200;
    const survivalPercent = Math.max(0, Math.min(100, ((maxDmgForZero - result.damageTaken) / maxDmgForZero) * 100));
    const comboMax = 20;
    const comboPercent = Math.min(100, ((result.maxCombo ?? 0) / comboMax) * 100);

    return [
      { label: "Score", percent: scorePercent, color: 0xf3c969 },
      { label: "Accuracy", percent: accuracyPercent, color: 0x5fb8ff },
      { label: "Survivability", percent: survivalPercent, color: 0x44aa66 },
      { label: "Combo Mastery", percent: comboPercent, color: 0xff8844 },
    ];
  }

  private spawnStarBurst(sx: number, sy: number) {
    const gfx = this.scene.add.graphics().setDepth(DEPTH.HUD + 2).setBlendMode(Phaser.BlendModes.ADD);
    this.objects.push(gfx);

    const particles: { x: number; y: number; vx: number; vy: number; life: number; size: number }[] = [];
    for (let i = 0; i < 12; i++) {
      const angle = (Math.PI * 2 / 12) * i;
      particles.push({
        x: sx, y: sy,
        vx: Math.cos(angle) * (30 + Math.random() * 25),
        vy: Math.sin(angle) * (30 + Math.random() * 25),
        life: 700, size: 1.5 + Math.random() * 2.5,
      });
    }

    this.scene.time.addEvent({
      delay: 33, repeat: 21,
      callback: () => {
        gfx.clear();
        for (const p of particles) {
          p.life -= 33;
          p.x += p.vx * 0.033;
          p.y += p.vy * 0.033;
          if (p.life > 0) {
            const a = p.life / 700;
            gfx.fillStyle(0xffd700, a * 0.8);
            gfx.fillCircle(p.x, p.y, p.size * a);
          }
        }
      },
    });
  }
}
