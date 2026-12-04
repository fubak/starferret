import Phaser from "phaser";
import { DEPTH } from "../../config/layers";

export class Pickup extends Phaser.Physics.Arcade.Sprite {
  private glow: Phaser.GameObjects.Image | null = null;
  private bobTween: Phaser.Tweens.Tween | null = null;
  private glowTween: Phaser.Tweens.Tween | null = null;

  constructor(scene: Phaser.Scene, x: number, y: number, key: string) {
    super(scene, x, y, key);
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setDepth(DEPTH.PROPS_LOW);
  }

  activatePickup(x: number, y: number) {
    this.setPosition(x, y);
    this.setActive(true).setVisible(true);
    this.enableBody(true, x, y, true, true);
    this.setTexture("pickup_item");

    // Add glow halo behind the pickup
    if (!this.glow || !this.glow.active) {
      this.glow = this.scene.add.image(x, y, "glow_halo")
        .setDepth(DEPTH.PROPS_LOW - 1)
        .setScale(1.2)
        .setAlpha(0.5)
        .setTint(0x44ff88)
        .setBlendMode(Phaser.BlendModes.ADD);
    } else {
      this.glow.setPosition(x, y).setActive(true).setVisible(true);
    }

    // Gentle bob animation
    this.bobTween = this.scene.tweens.add({
      targets: [this, this.glow],
      y: y - 3,
      duration: 800,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut",
    });

    // Glow pulse
    if (this.glow) {
      this.glowTween = this.scene.tweens.add({
        targets: this.glow,
        alpha: { from: 0.3, to: 0.7 },
        scaleX: { from: 1.0, to: 1.5 },
        scaleY: { from: 1.0, to: 1.5 },
        duration: 600,
        yoyo: true,
        repeat: -1,
        ease: "Sine.easeInOut",
      });
    }
  }

  deactivatePickup() {
    this.disableBody(true, true);
    if (this.bobTween) {
      this.bobTween.destroy();
      this.bobTween = null;
    }
    if (this.glowTween) {
      this.glowTween.destroy();
      this.glowTween = null;
    }
    if (this.glow) {
      this.glow.setActive(false).setVisible(false);
    }
  }
}
