import Phaser from "phaser";
import borderOrbitDialogue from "../../data/dialogue/border_orbit.json";
import glassCanyonDialogue from "../../data/dialogue/glass_canyon.json";
import verdantDialogue from "../../data/dialogue/verdant_monolith.json";
import nebulaDialogue from "../../data/dialogue/nebula_graveyard.json";
import magmaDialogue from "../../data/dialogue/magma_hive.json";
import citadelDialogue from "../../data/dialogue/citadel_run.json";
import { portraitKeyBySpeaker, speakerColorById } from "../config/portraits";
import { DEPTH, FONT_FAMILY_TITLE, FONT_SIZES, UI_COLORS } from "../config/constants";
import { getSafeZone } from "../systems/LayoutService";
import { GameSession } from "../systems/GameSession";
import { SaveService } from "../systems/SaveService";
import { MENU_DEEP_SPACE_GRADIENT, MenuBackground } from "../ui/MenuBackground";
import { DifficultyLevel } from "../utils/types";

const dialogueMap: Record<string, { lines: Array<{ speakerId: string; text: string }> }> = {
  border_orbit: borderOrbitDialogue,
  glass_canyon: glassCanyonDialogue,
  verdant_monolith: verdantDialogue,
  nebula_graveyard: nebulaDialogue,
  magma_hive: magmaDialogue,
  citadel_run: citadelDialogue,
};

/** Mission color accents for visual theming */
const MISSION_ACCENTS: Record<string, { primary: number; secondary: number }> = {
  border_orbit: { primary: 0x3388cc, secondary: 0x225588 },
  glass_canyon: { primary: 0x44ccbb, secondary: 0x227766 },
  verdant_monolith: { primary: 0x44aa66, secondary: 0x226633 },
  nebula_graveyard: { primary: 0x8855cc, secondary: 0x553388 },
  magma_hive: { primary: 0xcc5533, secondary: 0x883322 },
  citadel_run: { primary: 0xcc3344, secondary: 0x882233 },
};

function titleCase(id: string): string {
  return id.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export class BriefingScene extends Phaser.Scene {
  private menuBackground?: MenuBackground;
  private readonly saveService = new SaveService();

  constructor() {
    super("Briefing");
  }

  create() {
    this.cameras.main.fadeIn(400, 0, 0, 0);
    const missionId = GameSession.selectedMissionId;
    const dialogue = dialogueMap[missionId]?.lines ?? [];
    const safe = getSafeZone(this, 36);
    const w = this.scale.width;
    const h = this.scale.height;
    const accent = MISSION_ACCENTS[missionId] ?? MISSION_ACCENTS.border_orbit;

    this.menuBackground = new MenuBackground(this, this.saveService, {
      gradient: MENU_DEEP_SPACE_GRADIENT,
      starCount: 100,
      nebulaAccent: accent,
    });
    this.menuBackground.build(w, h);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.menuBackground?.destroy();
    });

    // Mission-specific background image (subtle, behind everything)
    const bgKey = `bg_${missionId}_far`;
    if (this.textures.exists(bgKey)) {
      const img = this.textures.get(bgKey).getSourceImage();
      const bgScale = Math.max(w / img.width, h / img.height);
      const bg = this.add.image(w * 0.5, h * 0.5, bgKey)
        .setScale(bgScale)
        .setAlpha(0.2)
        .setDepth(0.1);
      this.tweens.add({
        targets: bg,
        y: h * 0.5 - 12,
        duration: 10000,
        yoyo: true,
        repeat: -1,
        ease: "Sine.easeInOut",
      });
    }

    // Portrait — large, left side (StarFox style)
    const firstSpeaker = dialogue[0]?.speakerId ?? "ops";
    const portraitKey = portraitKeyBySpeaker[firstSpeaker];
    if (portraitKey && this.textures.exists(portraitKey)) {
      const pImg = this.textures.get(portraitKey).getSourceImage();
      const targetH = h * 0.45;
      const pScale = targetH / pImg.height;
      const px = w * 0.18;
      const py = h * 0.48;

      const portraitGlow = this.add.graphics().setDepth(DEPTH.MENU - 2).setBlendMode(Phaser.BlendModes.ADD);
      this.time.addEvent({
        delay: 60,
        loop: true,
        callback: () => {
          portraitGlow.clear();
          const pulse = 0.6 + 0.4 * Math.sin(this.time.now * 0.001);
          portraitGlow.fillStyle(accent.primary, 0.06 * pulse);
          portraitGlow.fillCircle(px, py, targetH * 0.4);
        },
      });

      const portrait = this.add.image(px, py, portraitKey)
        .setScale(pScale)
        .setDepth(DEPTH.MENU - 1)
        .setAlpha(0);

      portrait.setY(py + 15);
      this.tweens.add({
        targets: portrait,
        alpha: 1,
        y: py,
        duration: 600,
        delay: 200,
        ease: "Power2",
      });

      this.tweens.add({
        targets: portrait,
        scaleX: pScale * 1.012,
        scaleY: pScale * 1.018,
        duration: 3000,
        yoyo: true,
        repeat: -1,
        ease: "Sine.easeInOut",
        delay: 800,
      });
    }

    const displayName = titleCase(missionId);
    const missionLabel = this.add.text(w * 0.5, safe.top + 10, "MISSION BRIEFING", {
      fontFamily: FONT_FAMILY_TITLE,
      fontSize: FONT_SIZES.MD,
      color: UI_COLORS.TEAL,
      fontStyle: "bold",
      letterSpacing: 6,
    }).setOrigin(0.5, 0).setDepth(DEPTH.MENU).setAlpha(0);

    const missionTitle = this.add.text(w * 0.5, safe.top + 42, displayName.toUpperCase(), {
      fontSize: FONT_SIZES.XL_PLUS,
      color: UI_COLORS.GOLD,
      fontStyle: "bold",
      fontFamily: FONT_FAMILY_TITLE,
    }).setOrigin(0.5, 0).setDepth(DEPTH.MENU).setAlpha(0);

    const titleShadow = this.add.text(w * 0.5 + 2, safe.top + 44, displayName.toUpperCase(), {
      fontSize: FONT_SIZES.XL_PLUS,
      color: "#000000",
      fontStyle: "bold",
      fontFamily: FONT_FAMILY_TITLE,
    }).setOrigin(0.5, 0).setDepth(DEPTH.MENU - 0.01).setAlpha(0);

    const lineGfx = this.add.graphics().setDepth(DEPTH.MENU);
    const lineW = Math.min(400, w * 0.5);
    lineGfx.fillStyle(0xf3c969, 0.4);
    lineGfx.fillRect(w * 0.5 - lineW * 0.5, safe.top + 88, lineW, 2);
    lineGfx.fillStyle(0x4fe3d6, 0.25);
    lineGfx.fillRect(w * 0.5 - lineW * 0.35, safe.top + 92, lineW * 0.7, 1);

    this.tweens.add({ targets: missionLabel, alpha: 0.8, duration: 400, delay: 100 });
    this.tweens.add({ targets: missionTitle, alpha: 1, duration: 500, delay: 200 });
    this.tweens.add({ targets: titleShadow, alpha: 0.35, duration: 500, delay: 200 });

    const dialogueX = w * 0.38;
    const dialogueStartY = safe.top + 120;
    const wrapWidth = w * 0.55;

    const dialogueBg = this.add.graphics().setDepth(DEPTH.MENU - 1.5);
    dialogueBg.fillStyle(0x060e18, 0.55);
    dialogueBg.fillRoundedRect(
      dialogueX - 16, dialogueStartY - 10,
      wrapWidth + 32, Math.min(h * 0.5, dialogue.length * 65 + 30),
      8
    );
    dialogueBg.lineStyle(1, 0x35506b, 0.3);
    dialogueBg.strokeRoundedRect(
      dialogueX - 16, dialogueStartY - 10,
      wrapWidth + 32, Math.min(h * 0.5, dialogue.length * 65 + 30),
      8
    );

    let dy = dialogueStartY;
    dialogue.forEach((line, index) => {
      const name = titleCase(line.speakerId);
      const color = speakerColorById[line.speakerId] ?? UI_COLORS.WHITE;

      const nameText = this.add.text(dialogueX, dy, `${name}:`, {
        fontSize: FONT_SIZES.MD_PLUS,
        color,
        fontStyle: "bold",
      }).setDepth(DEPTH.MENU).setAlpha(0);

      const bodyText = this.add.text(dialogueX + 90, dy + 2, line.text, {
        fontSize: FONT_SIZES.MD,
        color: UI_COLORS.WHITE,
        wordWrap: { width: wrapWidth - 100 },
      }).setDepth(DEPTH.MENU).setAlpha(0);

      const entryDelay = 500 + index * 350;
      this.tweens.add({ targets: nameText, alpha: 1, x: dialogueX, duration: 300, delay: entryDelay, ease: "Power2" });
      nameText.setX(dialogueX + 20);
      this.tweens.add({ targets: bodyText, alpha: 0.9, duration: 400, delay: entryDelay + 100 });

      dy += Math.max(38, bodyText.height + 18);
    });

    const currentDifficulty = this.saveService.load().options.difficulty ?? "normal";
    const diffOptions: { id: DifficultyLevel; label: string; color: string; desc: string }[] = [
      { id: "easy", label: "EASY", color: "#44cc66", desc: "Relaxed combat" },
      { id: "normal", label: "NORMAL", color: "#5fb8ff", desc: "Balanced challenge" },
      { id: "hard", label: "HARD", color: "#ff5544", desc: "Punishing" },
    ];
    const diffY = h - 170;
    const diffLabel = this.add.text(safe.left + 20, diffY - 4, "DIFFICULTY", {
      fontSize: FONT_SIZES.XS,
      color: UI_COLORS.GREY,
      letterSpacing: 3,
    }).setDepth(DEPTH.MENU).setAlpha(0);
    this.tweens.add({ targets: diffLabel, alpha: 0.6, duration: 300, delay: 750 });

    let selectedDifficulty = currentDifficulty;
    const diffTexts: Phaser.GameObjects.Text[] = [];
    const diffDescs: Phaser.GameObjects.Text[] = [];

    diffOptions.forEach((opt, i) => {
      const dx = safe.left + 120 + i * 130;
      const isSelected = opt.id === selectedDifficulty;

      const txt = this.add.text(dx, diffY, opt.label, {
        fontSize: FONT_SIZES.MD,
        color: isSelected ? opt.color : UI_COLORS.DARK_GREY,
        fontStyle: isSelected ? "bold" : "normal",
      }).setDepth(DEPTH.MENU).setAlpha(0).setInteractive({ useHandCursor: true });
      diffTexts.push(txt);

      const desc = this.add.text(dx, diffY + 22, opt.desc, {
        fontSize: FONT_SIZES.XS,
        color: UI_COLORS.GREY,
      }).setDepth(DEPTH.MENU).setAlpha(isSelected ? 0.5 : 0);
      diffDescs.push(desc);

      this.tweens.add({ targets: txt, alpha: 1, duration: 300, delay: 780 + i * 60 });

      txt.on("pointerover", () => {
        if (opt.id !== selectedDifficulty) txt.setColor(opt.color);
        txt.setScale(1.06);
      });
      txt.on("pointerout", () => {
        if (opt.id !== selectedDifficulty) txt.setColor(UI_COLORS.DARK_GREY);
        txt.setScale(1);
      });
      txt.on("pointerup", () => {
        selectedDifficulty = opt.id;
        this.saveService.setOption("difficulty", opt.id);
        diffOptions.forEach((o, j) => {
          const sel = o.id === selectedDifficulty;
          diffTexts[j].setColor(sel ? o.color : UI_COLORS.DARK_GREY);
          diffTexts[j].setFontStyle(sel ? "bold" : "normal");
          diffDescs[j].setAlpha(sel ? 0.5 : 0);
        });
      });
    });

    const controlsY = h - 120;
    const controls = [
      ["A/D", "Move"], ["Click", "Fire"], ["Hold", "Charge"],
      ["SHIFT", "Dodge"], ["SPACE", "Boost"], ["Q/E", "Support"],
    ];
    const controlSpacing = Math.min(120, (w - safe.left * 2) / controls.length);

    controls.forEach(([key, action], i) => {
      const cx = safe.left + 20 + i * controlSpacing;

      const keyText = this.add.text(cx, controlsY, key, {
        fontSize: FONT_SIZES.SM,
        color: UI_COLORS.TEAL,
        fontStyle: "bold",
      }).setDepth(DEPTH.MENU).setAlpha(0);

      const actionText = this.add.text(cx, controlsY + 18, action, {
        fontSize: FONT_SIZES.XS,
        color: UI_COLORS.GREY,
      }).setDepth(DEPTH.MENU).setAlpha(0);

      this.tweens.add({ targets: keyText, alpha: 0.7, duration: 300, delay: 800 + i * 60 });
      this.tweens.add({ targets: actionText, alpha: 0.5, duration: 300, delay: 850 + i * 60 });
    });

    const sepGfx = this.add.graphics().setDepth(DEPTH.MENU - 0.5);
    sepGfx.fillStyle(0x35506b, 0.3);
    sepGfx.fillRect(safe.left, controlsY - 16, w - safe.left * 2, 1);

    const btnY = h - 45;

    const launchShadow = this.add.text(safe.left + 22, btnY + 2, "Launch Mission", {
      fontSize: "32px", color: "#000000", fontStyle: "bold",
    }).setOrigin(0, 1).setDepth(DEPTH.MENU - 0.01).setAlpha(0);

    const launch = this.add.text(safe.left + 20, btnY, "Launch Mission", {
      fontSize: "32px", color: UI_COLORS.TEAL, fontStyle: "bold",
    }).setOrigin(0, 1).setDepth(DEPTH.MENU).setAlpha(0).setInteractive({ useHandCursor: true });

    const launchGlow = this.add.graphics().setDepth(DEPTH.MENU - 0.5).setBlendMode(Phaser.BlendModes.ADD);
    this.time.addEvent({
      delay: 50,
      loop: true,
      callback: () => {
        launchGlow.clear();
        if (launch.alpha > 0.5) {
          const pulse = 0.3 + 0.7 * Math.abs(Math.sin(this.time.now * 0.002));
          launchGlow.fillStyle(0x4fe3d6, 0.04 * pulse);
          launchGlow.fillCircle(safe.left + 120, btnY - 12, 80);
        }
      },
    });

    launch.setX(safe.left - 100);
    launchShadow.setX(safe.left - 98);
    this.tweens.add({
      targets: [launch, launchShadow],
      x: (target: Phaser.GameObjects.Text) => target === launch ? safe.left + 20 : safe.left + 22,
      alpha: (target: Phaser.GameObjects.Text) => target === launch ? 1 : 0.35,
      duration: 500,
      delay: 600,
      ease: "Power2",
    });

    launch.on("pointerover", () => { launch.setColor(UI_COLORS.TEAL_BRIGHT); launch.setScale(1.04); });
    launch.on("pointerout", () => { launch.setColor(UI_COLORS.TEAL); launch.setScale(1); });
    launch.on("pointerup", () => {
      this.cameras.main.fadeOut(300, 0, 0, 0);
      this.cameras.main.once("camerafadeoutcomplete", () => {
        this.scene.start("Gameplay", { missionId });
      });
    });

    const back = this.add.text(safe.right - 20, btnY, "Back to Menu", {
      fontSize: FONT_SIZES.LG,
      color: UI_COLORS.GREY,
    }).setOrigin(1, 1).setDepth(DEPTH.MENU).setAlpha(0).setInteractive({ useHandCursor: true });

    this.tweens.add({ targets: back, alpha: 0.7, duration: 400, delay: 700 });

    back.on("pointerover", () => { back.setColor(UI_COLORS.WHITE); back.setScale(1.04); });
    back.on("pointerout", () => { back.setColor(UI_COLORS.GREY); back.setScale(1); });
    back.on("pointerup", () => {
      this.cameras.main.fadeOut(200, 0, 0, 0);
      this.cameras.main.once("camerafadeoutcomplete", () => {
        this.scene.start("MainMenu");
      });
    });

    const particleGfx = this.add.graphics().setDepth(DEPTH.MENU - 0.3).setBlendMode(Phaser.BlendModes.ADD);
    interface Mote { x: number; y: number; vy: number; vx: number; life: number; maxLife: number; size: number; color: number }
    const motes: Mote[] = [];

    this.time.addEvent({
      delay: 500,
      loop: true,
      callback: () => {
        if (motes.length < 12) {
          motes.push({
            x: Math.random() * w,
            y: h + 10,
            vy: -(10 + Math.random() * 18),
            vx: Phaser.Math.FloatBetween(-3, 3),
            life: 4500,
            maxLife: 4500,
            size: 0.6 + Math.random() * 1.8,
            color: Math.random() > 0.5 ? accent.primary : 0xf3c969,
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
          const alpha = (p.life / p.maxLife) * 0.4;
          particleGfx.fillStyle(p.color, alpha);
          particleGfx.fillCircle(p.x, p.y, p.size * (p.life / p.maxLife));
        }
      },
    });
  }
}
