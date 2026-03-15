import Phaser from "phaser";
import { DEPTH, UI_COLORS } from "../config/constants";

export class HealthBar {
  private labelText: Phaser.GameObjects.Text;
  private bg: Phaser.GameObjects.Rectangle;
  private fill: Phaser.GameObjects.Rectangle;
  private frame: Phaser.GameObjects.Rectangle;
  private accent: Phaser.GameObjects.Rectangle;
  private icon?: Phaser.GameObjects.Image;
  private currentWidth: number;
  private currentHeight: number;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    width: number,
    height: number,
    private color: number,
    label: string,
    fontSizePx = 14,
    iconKey?: string
  ) {
    this.currentWidth = width;
    this.currentHeight = height;
    this.frame = scene.add.rectangle(x, y, width, height, 0x05080d, 0.92).setOrigin(0, 0).setScrollFactor(0).setDepth(DEPTH.HUD);
    this.bg = scene.add.rectangle(x + 2, y + 2, width - 4, height - 4, 0x111111, 0.9).setOrigin(0, 0).setScrollFactor(0).setDepth(DEPTH.HUD);
    this.fill = scene.add.rectangle(x + 4, y + 4, width - 8, height - 8, color, 0.95).setOrigin(0, 0).setScrollFactor(0).setDepth(DEPTH.HUD_OVERLAY);
    this.accent = scene.add.rectangle(x + 2, y + 2, width - 4, 2, 0xffffff, 0.22).setOrigin(0, 0).setScrollFactor(0).setDepth(DEPTH.HUD_OVERLAY);
    this.labelText = scene
      .add.text(x + 8, y + Math.max(0, height * 0.5 - fontSizePx * 0.4), label, { fontSize: `${fontSizePx}px`, color: UI_COLORS.WHITE, fontStyle: "bold" })
      .setScrollFactor(0)
      .setDepth(DEPTH.HUD_OVERLAY);

    if (iconKey && scene.textures.exists(iconKey)) {
      this.icon = scene.add.image(x + height * 0.5 + 2, y + height * 0.5, iconKey)
        .setScrollFactor(0)
        .setDepth(DEPTH.HUD_OVERLAY)
        .setDisplaySize(height - 4, height - 4)
        .setTint(color);
    }
  }

  setPosition(x: number, y: number) {
    this.frame.setPosition(x, y);
    this.bg.setPosition(x + 2, y + 2);
    this.fill.setPosition(x + 4, y + 4);
    this.accent.setPosition(x + 2, y + 2);
    const iconOffset = this.icon ? this.currentHeight : 0;
    this.labelText.setPosition(x + 8 + iconOffset, y + Math.max(0, this.currentHeight * 0.5 - this.labelText.height * 0.5));
    if (this.icon) {
      this.icon.setPosition(x + this.currentHeight * 0.5 + 2, y + this.currentHeight * 0.5);
    }
  }

  setWidth(width: number) {
    this.currentWidth = width;
    this.frame.width = width;
    this.bg.width = width - 4;
    this.fill.width = width - 8;
    this.accent.width = width - 4;
  }

  update(current: number, max: number) {
    const ratio = Phaser.Math.Clamp(max <= 0 ? 0 : current / max, 0, 1);
    const fullWidth = this.currentWidth - 8;
    this.fill.width = Math.max(1, fullWidth * ratio);
    this.fill.fillColor = this.color;
    this.accent.width = Math.max(1, this.currentWidth - 4);
  }
}
