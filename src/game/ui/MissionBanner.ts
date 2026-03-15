import Phaser from "phaser";
import { DEPTH, FONT_SIZES, UI_COLORS } from "../config/constants";
import { attachResize } from "../systems/LayoutService";

export class MissionBanner {
  private text: Phaser.GameObjects.Text;
  private subText: Phaser.GameObjects.Text;

  constructor(scene: Phaser.Scene) {
    this.text = scene
      .add.text(scene.scale.width * 0.5, 40, "", { fontSize: FONT_SIZES.XXL, color: UI_COLORS.GOLD, fontStyle: "bold" })
      .setOrigin(0.5)
      .setDepth(DEPTH.WARNING)
      .setScrollFactor(0)
      .setVisible(false);

    this.subText = scene
      .add.text(scene.scale.width * 0.5, 88, "", { fontSize: FONT_SIZES.MD, color: UI_COLORS.LIGHT_GREY })
      .setOrigin(0.5)
      .setDepth(DEPTH.WARNING)
      .setScrollFactor(0)
      .setVisible(false);

    attachResize(scene, () => {
      this.text.setPosition(scene.scale.width * 0.5, 40);
      this.subText.setPosition(scene.scale.width * 0.5, 88);
    });
  }

  show(text: string, subtitle?: string, holdMs = 900) {
    const scene = this.text.scene;
    scene.tweens.killTweensOf(this.text);
    scene.tweens.killTweensOf(this.subText);

    this.text.setText(text).setVisible(true).setAlpha(0);
    this.subText.setText(subtitle ?? "").setVisible(!!subtitle).setAlpha(0);

    scene.tweens.add({
      targets: [this.text, this.subText],
      alpha: 1,
      yoyo: true,
      hold: holdMs,
      duration: 300,
      onComplete: () => {
        this.text.setVisible(false);
        this.subText.setVisible(false);
      },
    });
  }
}
