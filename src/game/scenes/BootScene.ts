import Phaser from "phaser";
import { FONT_SIZES, UI_COLORS } from "../config/constants";

export class BootScene extends Phaser.Scene {
  constructor() {
    super("Boot");
  }

  create() {
    if (this.game.renderer && this.game.renderer.type === Phaser.CANVAS) {
      this.add
        .text(24, 24, "WebGL renderer unavailable.\nStar Ferret requires WebGL.", {
          color: UI_COLORS.ERROR_RED,
          fontSize: FONT_SIZES.LG,
        })
        .setScrollFactor(0);
      return;
    }

    this.scene.start("Preload");
  }
}
