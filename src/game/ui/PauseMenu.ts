import Phaser from "phaser";
import { DEPTH, FONT_SIZES, UI_COLORS } from "../config/constants";

export class PauseMenu {
  private container: Phaser.GameObjects.Container;

  constructor(scene: Phaser.Scene, onResume: () => void, onQuit: () => void) {
    const cx = scene.scale.width * 0.5;
    const cy = scene.scale.height * 0.5;
    const w = Math.min(720, scene.scale.width * 0.55);
    const h = Math.min(400, scene.scale.height * 0.5);

    const dim = scene.add.rectangle(cx, cy, scene.scale.width, scene.scale.height, 0x02060d, 0.55);
    const glow = scene.add.rectangle(cx, cy, w + 12, h + 12, 0x15314a, 0.08);
    const bg = scene.add.rectangle(cx, cy, w, h, 0x080c18, 0.92).setStrokeStyle(1, 0x36506b, 0.7);
    const top = scene.add.rectangle(cx, cy - h * 0.5 + 8, w - 28, 3, 0x6cd9ff, 0.55);
    const bottom = scene.add.rectangle(cx, cy + h * 0.5 - 8, w - 28, 2, 0xf3c969, 0.18);
    const title = scene.add.text(cx, cy - 100, "Paused", { fontSize: FONT_SIZES.TITLE, color: UI_COLORS.WHITE, fontStyle: "bold" }).setOrigin(0.5);

    const resume = scene.add.text(cx, cy + 6, "Resume", { fontSize: FONT_SIZES.XL_PLUS, color: UI_COLORS.TEAL, fontStyle: "bold" })
      .setOrigin(0.5).setInteractive({ useHandCursor: true });
    const quit = scene.add.text(cx, cy + 70, "Return to Menu", { fontSize: FONT_SIZES.LG, color: UI_COLORS.GREY })
      .setOrigin(0.5).setInteractive({ useHandCursor: true });

    // Hover effects with scale
    resume.on("pointerover", () => { resume.setColor(UI_COLORS.TEAL_BRIGHT); resume.setScale(1.06); });
    resume.on("pointerout", () => { resume.setColor(UI_COLORS.TEAL); resume.setScale(1); });
    quit.on("pointerover", () => { quit.setColor(UI_COLORS.WHITE); quit.setScale(1.04); });
    quit.on("pointerout", () => { quit.setColor(UI_COLORS.GREY); quit.setScale(1); });

    resume.on("pointerup", onResume);
    quit.on("pointerup", onQuit);

    // Keyboard support
    scene.input.keyboard?.on("keydown-ENTER", onResume);

    this.container = scene.add.container(0, 0, [dim, glow, bg, top, bottom, title, resume, quit]).setDepth(DEPTH.MENU);
  }

  open() {
    this.container.setVisible(true);
  }
}
