import Phaser from "phaser";
import { AssetKeys } from "../config/assetKeys";
import { DEPTH, FONT_FAMILY_TITLE, FONT_SIZES, UI_COLORS } from "../config/constants";
import { getSafeZone } from "../systems/LayoutService";
import { SaveService } from "../systems/SaveService";
import { MENU_DEEP_SPACE_GRADIENT, MenuBackground } from "../ui/MenuBackground";

const CREDITS_SECTIONS = [
  { heading: "STAR FERRET", lines: [] },
  { heading: "Game Design & Direction", lines: ["Star Ferret Design Team"] },
  { heading: "Programming", lines: ["TypeScript + Phaser 3.90"] },
  { heading: "Visual Assets", lines: ["Retro Diffusion AI Pipeline"] },
  { heading: "Audio", lines: ["Procedural SFX via Web Audio API"] },
  { heading: "Engine & Tools", lines: ["Phaser 3 / Vite / TypeScript"] },
  { heading: "Rendering", lines: ["Responsive HD (1080p to 4K)"] },
];

/** Floating ambient particle */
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

export class CreditsScene extends Phaser.Scene {
  private menuBackground?: MenuBackground;
  private readonly saveService = new SaveService();

  constructor() {
    super("Credits");
  }

  create() {
    this.cameras.main.fadeIn(400, 0, 0, 0);
    const safe = getSafeZone(this, 36);
    const w = this.scale.width;
    const h = this.scale.height;
    const cx = w * 0.5;

    this.menuBackground = new MenuBackground(this, this.saveService, {
      gradient: MENU_DEEP_SPACE_GRADIENT,
      starCount: 155,
      nebulaPreset: "credits",
    });
    this.menuBackground.build(w, h);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.menuBackground?.destroy();
    });

    // Mission vignettes — slowly cycle far-layer backgrounds
    const vignetteMissions = [
      "border_orbit", "glass_canyon", "verdant_monolith",
      "nebula_graveyard", "magma_hive", "citadel_run",
    ];
    let vignetteIndex = 0;
    const showVignette = () => {
      const key = `bg_${vignetteMissions[vignetteIndex]}_far`;
      if (this.textures.exists(key)) {
        const img = this.textures.get(key).getSourceImage();
        const scale = Math.max(w / img.width, h / img.height);
        const vignette = this.add.image(w * 0.5, h * 0.5, key)
          .setScale(scale)
          .setAlpha(0)
          .setDepth(0.15);
        this.tweens.add({
          targets: vignette,
          alpha: 0.2,
          duration: 2000,
          yoyo: true,
          hold: 3000,
          onComplete: () => vignette.destroy(),
        });
      }
      vignetteIndex = (vignetteIndex + 1) % vignetteMissions.length;
    };
    showVignette();
    this.time.addEvent({ delay: 7000, loop: true, callback: showVignette });

    // === LAYER 4: Title — STAR FERRET with slam-in or gold fallback ===
    const titleY = safe.top + 50;

    if (this.textures.exists(AssetKeys.Branding.Title)) {
      const titleScale = Math.min(2.8, w / 800);

      // Title glow behind
      const titleGlowGfx = this.add.graphics().setDepth(DEPTH.MENU - 0.1).setBlendMode(Phaser.BlendModes.ADD);
      this.time.addEvent({
        delay: 60,
        loop: true,
        callback: () => {
          titleGlowGfx.clear();
          const pulse = 0.5 + 0.5 * Math.sin(this.time.now * 0.0012);
          titleGlowGfx.fillStyle(0xf3c969, 0.06 * pulse);
          titleGlowGfx.fillCircle(cx, titleY, 100 * titleScale);
        },
      });

      const title = this.add.image(cx, titleY, AssetKeys.Branding.Title)
        .setScale(titleScale)
        .setDepth(DEPTH.MENU);

      // Slam-in animation
      title.setScale(titleScale * 3).setAlpha(0);
      this.tweens.add({
        targets: title,
        scaleX: titleScale,
        scaleY: titleScale,
        alpha: 1,
        duration: 600,
        ease: "Back.easeOut",
      });
    } else {
      const title = this.add.text(cx, titleY, "STAR FERRET", {
        fontFamily: FONT_FAMILY_TITLE,
        fontSize: FONT_SIZES.HERO,
        color: UI_COLORS.GOLD,
        fontStyle: "bold",
      }).setOrigin(0.5).setDepth(DEPTH.MENU);

      // Fade-in
      title.setAlpha(0);
      this.tweens.add({
        targets: title,
        alpha: 1,
        duration: 600,
        ease: "Power2",
      });
    }

    // Decorative separator lines under title
    const lineGfx = this.add.graphics().setDepth(DEPTH.MENU);
    const lineW = Math.min(400, w * 0.5);
    lineGfx.fillStyle(0xf3c969, 0.4);
    lineGfx.fillRect(cx - lineW * 0.5, titleY + 40, lineW, 2);
    lineGfx.fillStyle(0x4fe3d6, 0.25);
    lineGfx.fillRect(cx - lineW * 0.35, titleY + 44, lineW * 0.7, 1);

    // === LAYER 5: Credits sections — scroll upward with staggered entry ===
    const items: Phaser.GameObjects.GameObject[] = [];
    let yOffset = 0;
    const creditsStartIndex = 1; // skip first "STAR FERRET" heading (shown as title image)

    for (let s = creditsStartIndex; s < CREDITS_SECTIONS.length; s++) {
      const section = CREDITS_SECTIONS[s];

      const heading = this.add.text(cx, yOffset, section.heading, {
        fontFamily: FONT_FAMILY_TITLE,
        fontSize: FONT_SIZES.LG,
        color: UI_COLORS.GOLD,
        fontStyle: "bold",
      }).setOrigin(0.5);
      items.push(heading);
      yOffset += 36;

      for (const line of section.lines) {
        const txt = this.add.text(cx, yOffset, line, {
          fontSize: FONT_SIZES.MD,
          color: UI_COLORS.WHITE,
        }).setOrigin(0.5);
        items.push(txt);
        yOffset += 28;
      }
      yOffset += 30;
    }

    const container = this.add.container(0, h, items).setDepth(DEPTH.MENU - 0.5);

    // Start all items invisible, fade them in as they enter the viewport
    for (const item of items) {
      (item as Phaser.GameObjects.Text).setAlpha(0);
    }

    // Staggered fade-in for each item as the container scrolls
    const totalHeight = yOffset + 60;
    const scrollDuration = 14000;
    const staggerMs = scrollDuration / (items.length + 4);

    items.forEach((item, index) => {
      this.tweens.add({
        targets: item,
        alpha: 1,
        duration: 500,
        delay: 300 + index * staggerMs * 0.4,
      });
    });

    // Scroll container upward
    this.tweens.add({
      targets: container,
      y: -totalHeight,
      duration: scrollDuration,
      ease: "Linear",
      onComplete: () => {
        container.setY(safe.top + 80);
      },
    });

    // === LAYER 6: Back to Menu button — bottom-left with shadow ===
    const backShadow = this.add.text(safe.left + 2, safe.bottom - 18, "Back to Menu", {
      fontSize: FONT_SIZES.LG,
      color: "#000000",
      fontStyle: "bold",
    }).setOrigin(0, 1).setDepth(DEPTH.MENU - 0.01).setAlpha(0.35);

    const back = this.add.text(safe.left, safe.bottom - 20, "Back to Menu", {
      fontSize: FONT_SIZES.LG,
      color: UI_COLORS.TEAL,
      fontStyle: "bold",
    }).setOrigin(0, 1).setDepth(DEPTH.MENU).setInteractive({ useHandCursor: true });

    // Slide-in from left
    back.setX(safe.left - 80).setAlpha(0);
    backShadow.setX(safe.left - 78).setAlpha(0);
    this.tweens.add({
      targets: back,
      x: safe.left,
      alpha: 1,
      duration: 400,
      delay: 500,
      ease: "Power2",
    });
    this.tweens.add({
      targets: backShadow,
      x: safe.left + 2,
      alpha: 0.35,
      duration: 400,
      delay: 500,
      ease: "Power2",
    });

    back.on("pointerover", () => { back.setColor(UI_COLORS.TEAL_BRIGHT); back.setScale(1.04); });
    back.on("pointerout", () => { back.setColor(UI_COLORS.TEAL); back.setScale(1); });
    back.on("pointerup", () => {
      this.cameras.main.fadeOut(300, 0, 0, 0);
      this.cameras.main.once("camerafadeoutcomplete", () => this.scene.start("MainMenu"));
    });

    // === LAYER 7: Ambient floating particles (gold/teal motes, ADD blend) ===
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
