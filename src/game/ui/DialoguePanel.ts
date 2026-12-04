import Phaser from "phaser";
import { portraitKeyBySpeaker, speakerColorById } from "../config/portraits";
import { DEPTH, FONT_SIZES, UI_COLORS } from "../config/constants";
import { attachResize, getSafeZone } from "../systems/LayoutService";

interface DialogueLine {
  speakerId: string;
  text: string;
}

export class DialoguePanel {
  private box: Phaser.GameObjects.Rectangle;
  private speakerText: Phaser.GameObjects.Text;
  private bodyText: Phaser.GameObjects.Text;
  private indicator: Phaser.GameObjects.Text;
  private portraitImage?: Phaser.GameObjects.Image;
  private index = 0;
  private lines: DialogueLine[] = [];
  private autoDismissTimer?: Phaser.Time.TimerEvent;
  private panelW = 480;
  private panelH = 76;

  constructor(private scene: Phaser.Scene) {
    this.box = scene.add.rectangle(0, 0, this.panelW, this.panelH, 0x0c1020, 0.88)
      .setOrigin(0, 0).setScrollFactor(0).setDepth(DEPTH.HUD_OVERLAY).setVisible(false)
      .setStrokeStyle(1, 0x334466, 0.6);
    this.speakerText = scene.add.text(0, 0, "", { fontSize: FONT_SIZES.SM, color: UI_COLORS.TEAL, fontStyle: "bold" })
      .setScrollFactor(0).setDepth(DEPTH.HUD).setVisible(false);
    this.bodyText = scene.add.text(0, 0, "", { fontSize: FONT_SIZES.SM, color: UI_COLORS.WHITE })
      .setScrollFactor(0).setDepth(DEPTH.HUD).setVisible(false);
    this.indicator = scene.add.text(0, 0, "\u25B6", { fontSize: FONT_SIZES.XS, color: UI_COLORS.GREY })
      .setScrollFactor(0).setDepth(DEPTH.HUD).setVisible(false);

    scene.tweens.add({
      targets: this.indicator,
      alpha: { from: 0.3, to: 1 },
      duration: 600,
      yoyo: true,
      repeat: -1,
    });

    attachResize(scene, () => this.layout());
    this.layout();
    scene.events.once("shutdown", () => this.destroy());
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
    this.portraitImage?.setVisible(false);
    this.lines = [];
    this.index = 0;
    this.autoDismissTimer?.destroy();
    this.autoDismissTimer = undefined;
  }

  destroy() {
    this.hide();
    this.portraitImage?.destroy();
    this.portraitImage = undefined;
    this.box.destroy();
    this.speakerText.destroy();
    this.bodyText.destroy();
    this.indicator.destroy();
  }

  private layout() {
    const safe = getSafeZone(this.scene, 24);
    this.panelW = Math.min(520, this.scene.scale.width * 0.38);
    this.panelH = 76;

    const x = safe.left;
    const y = safe.bottom - this.panelH - 12;

    this.box.setPosition(x, y).setSize(this.panelW, this.panelH);

    const textX = x + (this.portraitImage?.visible ? 58 : 12);
    this.speakerText.setPosition(textX, y + 8);
    this.bodyText.setPosition(textX, y + 28).setWordWrapWidth(this.panelW - (textX - x) - 16);
    this.indicator.setPosition(x + this.panelW - 14, y + this.panelH - 18);

    if (this.portraitImage) {
      this.portraitImage.setPosition(x + 28, y + this.panelH * 0.5);
    }
  }

  private render() {
    const line = this.lines[this.index];
    if (!line) return;

    const speakerKey = line.speakerId.toLowerCase();
    const name = speakerKey.charAt(0).toUpperCase() + speakerKey.slice(1);
    const color = speakerColorById[speakerKey] ?? UI_COLORS.TEAL;
    this.speakerText.setText(name).setColor(color);
    this.bodyText.setText(line.text);

    const portraitKey = portraitKeyBySpeaker[speakerKey];
    if (portraitKey && this.scene.textures.exists(portraitKey)) {
      if (!this.portraitImage) {
        this.portraitImage = this.scene.add
          .image(0, 0, portraitKey)
          .setScrollFactor(0)
          .setDepth(DEPTH.HUD)
          .setDisplaySize(44, 44);
      } else {
        this.portraitImage.setTexture(portraitKey);
      }
      this.portraitImage.setVisible(true);
    } else {
      this.portraitImage?.setVisible(false);
    }

    this.layout();
  }

  private scheduleAutoDismiss() {
    this.autoDismissTimer?.destroy();
    this.autoDismissTimer = this.scene.time.delayedCall(4500, () => {
      this.next();
    });
  }
}
