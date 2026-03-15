import Phaser from "phaser";
import { DEPTH, FONT_SIZES, UI_COLORS } from "../config/constants";

interface DialogueLine {
  speakerId: string;
  text: string;
}

export class DialoguePanel {
  private box: Phaser.GameObjects.Rectangle;
  private speakerText: Phaser.GameObjects.Text;
  private bodyText: Phaser.GameObjects.Text;
  private indicator: Phaser.GameObjects.Text;
  private index = 0;
  private lines: DialogueLine[] = [];
  private autoDismissTimer?: Phaser.Time.TimerEvent;

  constructor(private scene: Phaser.Scene) {
    const boxW = Math.min(480, scene.scale.width * 0.4);
    this.box = scene.add.rectangle(20, 188, boxW, 76, 0x0c1020, 0.88)
      .setOrigin(0, 0).setScrollFactor(0).setDepth(DEPTH.HUD_OVERLAY).setVisible(false)
      .setStrokeStyle(1, 0x334466, 0.6);
    this.speakerText = scene.add.text(32, 196, "", { fontSize: FONT_SIZES.SM, color: UI_COLORS.TEAL, fontStyle: "bold" })
      .setScrollFactor(0).setDepth(DEPTH.MENU).setVisible(false);
    this.bodyText = scene.add.text(32, 216, "", { fontSize: FONT_SIZES.SM, color: UI_COLORS.WHITE, wordWrap: { width: boxW - 24 } })
      .setScrollFactor(0).setDepth(DEPTH.MENU).setVisible(false);
    this.indicator = scene.add.text(boxW + 6, 250, "\u25B6", { fontSize: FONT_SIZES.XS, color: UI_COLORS.GREY })
      .setScrollFactor(0).setDepth(DEPTH.MENU).setVisible(false);

    // Pulse the indicator
    scene.tweens.add({
      targets: this.indicator,
      alpha: { from: 0.3, to: 1 },
      duration: 600,
      yoyo: true,
      repeat: -1,
    });
  }

  show(lines: DialogueLine[]) {
    this.lines = lines;
    this.index = 0;
    this.box.setVisible(true);
    this.speakerText.setVisible(true);
    this.bodyText.setVisible(true);
    this.indicator.setVisible(true);
    this.render();
    this.scheduleAutoDismiss();
  }

  next() {
    if (!this.lines.length) return;
    this.index += 1;
    if (this.index >= this.lines.length) {
      this.hide();
      return;
    }
    this.render();
    this.scheduleAutoDismiss();
  }

  hide() {
    this.box.setVisible(false);
    this.speakerText.setVisible(false);
    this.bodyText.setVisible(false);
    this.indicator.setVisible(false);
    this.lines = [];
    this.index = 0;
    this.autoDismissTimer?.destroy();
    this.autoDismissTimer = undefined;
  }

  private render() {
    const line = this.lines[this.index];
    const name = line.speakerId.charAt(0).toUpperCase() + line.speakerId.slice(1).toLowerCase();
    this.speakerText.setText(name);
    this.bodyText.setText(line.text);
  }

  private scheduleAutoDismiss() {
    this.autoDismissTimer?.destroy();
    this.autoDismissTimer = this.scene.time.delayedCall(4500, () => {
      this.next();
    });
  }
}
