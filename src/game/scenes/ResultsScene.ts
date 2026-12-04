import Phaser from "phaser";
import { DEPTH, FONT_SIZES, MISSION_ORDER, UI_COLORS } from "../config/constants";
import { GameSession } from "../systems/GameSession";
import { getSafeZone } from "../systems/LayoutService";
import { SaveService } from "../systems/SaveService";
import { MenuBackground } from "../ui/MenuBackground";
import { ResultsPanel } from "../ui/ResultsPanel";

interface AmbientMote {
  x: number;
  y: number;
  vy: number;
  vx: number;
  life: number;
  maxLife: number;
  size: number;
  color: number;
}

export class ResultsScene extends Phaser.Scene {
  private saveService = new SaveService();
  private menuBackground?: MenuBackground;

  constructor() {
    super("Results");
  }

  create() {
    this.cameras.main.fadeIn(400, 0, 0, 0);
    const safe = getSafeZone(this, 36);
    const result = GameSession.lastResult;
    const w = this.scale.width;
    const h = this.scale.height;

    this.menuBackground?.destroy();
    this.menuBackground = new MenuBackground(this, this.saveService, {
      gradient: [0x020810, 0x020810, 0x0a1628, 0x0a1628],
      starCount: 80,
      nebula: true,
    });
    this.menuBackground.build(w, h);

    // === Results panel (has its own animations) ===
    const panel = new ResultsPanel(this);
    if (result) {
      panel.show(result);
    } else {
      this.add.text(safe.left, safe.top, "No mission results available.", {
        color: UI_COLORS.WHITE,
        fontSize: "30px",
      });
    }

    // === LAYER 4: Total Salvage display — fade in with gold styling ===
    const latestSave = this.saveService.load();
    const salvageLabel = this.add.text(
      safe.left,
      safe.bottom - 100,
      `Total Salvage: ${latestSave.campaign.salvage}`,
      { fontSize: FONT_SIZES.LG, color: UI_COLORS.GOLD, fontStyle: "bold" }
    ).setDepth(DEPTH.MENU).setAlpha(0);

    const salvageShadow = this.add.text(
      safe.left + 2,
      safe.bottom - 98,
      `Total Salvage: ${latestSave.campaign.salvage}`,
      { fontSize: FONT_SIZES.LG, color: "#000000", fontStyle: "bold" }
    ).setDepth(DEPTH.MENU - 0.01).setAlpha(0);

    this.tweens.add({
      targets: salvageShadow,
      alpha: 0.35,
      duration: 600,
      delay: 1200,
      ease: "Power2",
    });
    this.tweens.add({
      targets: salvageLabel,
      alpha: 1,
      duration: 600,
      delay: 1200,
      ease: "Power2",
    });

    // === LAYER 5: Buttons — bottom area with shadow text and staggered slide-in ===
    const btnY = safe.bottom - 32;
    const btnSpacing = 220;
    let btnIndex = 0;

    const buttons: Array<{ label: string; color: string; onClick: () => void }> = [
      {
        label: "Main Menu",
        color: UI_COLORS.TEAL,
        onClick: () => {
          this.cameras.main.fadeOut(300, 0, 0, 0);
          this.cameras.main.once("camerafadeoutcomplete", () => this.scene.start("MainMenu"));
        },
      },
      {
        label: "Upgrades",
        color: UI_COLORS.GOLD,
        onClick: () => {
          this.cameras.main.fadeOut(300, 0, 0, 0);
          this.cameras.main.once("camerafadeoutcomplete", () => this.scene.start("UpgradeShop"));
        },
      },
    ];

    // Conditionally add Next Mission button
    if (result) {
      const idx = MISSION_ORDER.indexOf(result.missionId as (typeof MISSION_ORDER)[number]);
      if (idx >= 0 && idx + 1 < MISSION_ORDER.length && latestSave.campaign.unlockedMissionIds.includes(MISSION_ORDER[idx + 1])) {
        const nextMissionId = MISSION_ORDER[idx + 1];
        buttons.push({
          label: "Next Mission",
          color: UI_COLORS.WHITE,
          onClick: () => {
            GameSession.selectedMissionId = nextMissionId;
            this.cameras.main.fadeOut(300, 0, 0, 0);
            this.cameras.main.once("camerafadeoutcomplete", () => this.scene.start("Briefing"));
          },
        });
      }
    }

    buttons.forEach((entry) => {
      const btnX = safe.left + btnIndex * btnSpacing;
      const index = btnIndex;

      // Drop shadow
      const shadow = this.add.text(btnX + 2, btnY + 2, entry.label, {
        fontSize: FONT_SIZES.LG,
        color: "#000000",
        fontStyle: "bold",
      }).setOrigin(0, 1).setDepth(DEPTH.MENU - 0.01).setAlpha(0);

      // Main button text
      const btn = this.add.text(btnX, btnY, entry.label, {
        fontSize: FONT_SIZES.LG,
        color: entry.color,
        fontStyle: "bold",
      }).setOrigin(0, 1).setDepth(DEPTH.MENU).setAlpha(0).setInteractive({ useHandCursor: true });

      // Selection indicator bar (hidden until hover)
      const indicator = this.add.rectangle(btnX - 10, btnY - 10, 3, 22, 0xf3c969, 0)
        .setDepth(DEPTH.MENU);

      // Staggered slide-in from left
      const targetX = btnX;
      btn.setX(targetX - 80);
      shadow.setX(targetX - 78);
      this.tweens.add({
        targets: btn,
        x: targetX,
        alpha: 1,
        duration: 450,
        delay: 1400 + index * 120,
        ease: "Power2",
      });
      this.tweens.add({
        targets: shadow,
        x: targetX + 2,
        alpha: 0.35,
        duration: 450,
        delay: 1400 + index * 120,
        ease: "Power2",
      });

      // Hover effects matching main menu style
      btn.on("pointerover", () => {
        btn.setColor(UI_COLORS.TEAL_BRIGHT);
        btn.setScale(1.06);
        shadow.setScale(1.06);
        indicator.setAlpha(1);
      });
      btn.on("pointerout", () => {
        btn.setColor(entry.color);
        btn.setScale(1);
        shadow.setScale(1);
        indicator.setAlpha(0);
      });
      btn.on("pointerup", entry.onClick);

      btnIndex++;
    });

    // === LAYER 6: Ambient floating particles (gold/teal motes rising upward, ADD blend) ===
    const particleGfx = this.add.graphics().setDepth(DEPTH.MENU - 0.3).setBlendMode(Phaser.BlendModes.ADD);
    const motes: AmbientMote[] = [];

    this.time.addEvent({
      delay: 400,
      loop: true,
      callback: () => {
        if (motes.length < 15) {
          motes.push({
            x: Math.random() * w,
            y: h + 10,
            vy: -(12 + Math.random() * 20),
            vx: Phaser.Math.FloatBetween(-4, 4),
            life: 4000,
            maxLife: 4000,
            size: 0.8 + Math.random() * 2,
            color: Math.random() > 0.6 ? 0xf3c969 : 0x4fe3d6,
          });
        }
      },
    });

    this.time.addEvent({
      delay: 33,
      loop: true,
      callback: () => {
        particleGfx.clear();
        for (let i = motes.length - 1; i >= 0; i--) {
          const p = motes[i];
          p.life -= 33;
          p.x += p.vx * 0.033;
          p.y += p.vy * 0.033;
          if (p.life <= 0) {
            motes.splice(i, 1);
            continue;
          }
          const alpha = (p.life / p.maxLife) * 0.45;
          particleGfx.fillStyle(p.color, alpha);
          particleGfx.fillCircle(p.x, p.y, p.size * (p.life / p.maxLife));
        }
      },
    });
  }
}
