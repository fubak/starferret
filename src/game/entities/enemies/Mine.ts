import Phaser from "phaser";
import { gameplaySpriteScale } from "../../config/spriteScale";

/**
 * Mine entity dropped by Bramble Bombers.
 * Sits still for a delay, then detonates into a radial burst of shards.
 */
export class Mine extends Phaser.Physics.Arcade.Sprite {
  private detonateAt = 0;
  private detonated = false;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, "ship_enemy_mine");
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setDepth(42);
    const spriteScale = gameplaySpriteScale(scene.scale.width);
    this.setScale(spriteScale * 0.7);
    const hitRadius = 8 * spriteScale;
    (this.body as Phaser.Physics.Arcade.Body).setCircle(hitRadius);
    (this.body as Phaser.Physics.Arcade.Body).setAllowGravity(false);
  }

  arm(fuseMs: number) {
    this.detonateAt = this.scene.time.now + fuseMs;
    this.detonated = false;
    this.setActive(true).setVisible(true);
    this.setTint(0xff8844);
    // Gentle pulsing tween
    this.scene.tweens.add({
      targets: this,
      scaleX: this.scaleX * 1.15,
      scaleY: this.scaleY * 1.15,
      duration: 400,
      yoyo: true,
      repeat: -1,
    });
  }

  updateMine(time: number): boolean {
    if (this.detonated || !this.active) return false;
    if (time >= this.detonateAt) {
      this.detonated = true;
      this.destroy();
      return true; // signals detonation
    }
    // Flash faster as fuse runs out
    const remaining = this.detonateAt - time;
    if (remaining < 800) {
      this.setTint(time % 200 < 100 ? 0xff2222 : 0xff8844);
    }
    return false;
  }
}
