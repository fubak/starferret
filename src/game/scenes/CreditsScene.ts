import Phaser from "phaser";
import { FONT_SIZES, UI_COLORS } from "../config/constants";
import { getSafeZone } from "../systems/LayoutService";

const CREDITS_SECTIONS = [
  { heading: "STAR FERRET", lines: [] },
  { heading: "Game Design & Direction", lines: ["Star Ferret Design Team"] },
  { heading: "Programming", lines: ["TypeScript + Phaser 3.90"] },
  { heading: "Visual Assets", lines: ["Retro Diffusion AI Pipeline"] },
  { heading: "Audio", lines: ["Procedural SFX via Web Audio API"] },
  { heading: "Engine & Tools", lines: ["Phaser 3 / Vite / TypeScript"] },
  { heading: "Rendering", lines: ["Responsive HD (1080p to 4K)"] },
];

export class CreditsScene extends Phaser.Scene {
  constructor() {
    super("Credits");
  }

  create() {
    this.cameras.main.fadeIn(300, 0, 0, 0);
    const safe = getSafeZone(this, 40);
    const cx = this.scale.width * 0.5;

    // Build all credits text into a container that scrolls upward
    const items: Phaser.GameObjects.GameObject[] = [];
    let y = 0;

    for (const section of CREDITS_SECTIONS) {
      const heading = this.add.text(cx, y, section.heading, {
        fontSize: section.lines.length === 0 ? FONT_SIZES.TITLE : FONT_SIZES.LG,
        color: UI_COLORS.GOLD,
        fontStyle: "bold",
      }).setOrigin(0.5);
      items.push(heading);
      y += section.lines.length === 0 ? 80 : 36;

      for (const line of section.lines) {
        const txt = this.add.text(cx, y, line, { fontSize: FONT_SIZES.MD, color: UI_COLORS.WHITE }).setOrigin(0.5);
        items.push(txt);
        y += 28;
      }
      y += 30;
    }

    const container = this.add.container(0, this.scale.height, items);

    // Scroll upward
    this.tweens.add({
      targets: container,
      y: -y - 40,
      duration: 12000,
      ease: "Linear",
      onComplete: () => {
        container.setY(safe.top + 20);
      },
    });

    // Back button (always visible)
    const back = this.add
      .text(safe.left, safe.bottom - 20, "Back to Menu", { fontSize: FONT_SIZES.LG, color: UI_COLORS.TEAL, fontStyle: "bold" })
      .setOrigin(0, 1)
      .setInteractive({ useHandCursor: true });
    back.on("pointerover", () => back.setColor(UI_COLORS.TEAL_BRIGHT));
    back.on("pointerout", () => back.setColor(UI_COLORS.TEAL));
    back.on("pointerup", () => {
      this.cameras.main.fadeOut(300, 0, 0, 0);
      this.cameras.main.once("camerafadeoutcomplete", () => this.scene.start("MainMenu"));
    });
  }
}
