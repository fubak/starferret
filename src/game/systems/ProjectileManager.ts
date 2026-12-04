import Phaser from "phaser";
import { FireConfig } from "../utils/types";

export class ProjectileManager {
  private group: Phaser.Physics.Arcade.Group;
  private timerMap = new WeakMap<Phaser.Physics.Arcade.Image, Phaser.Time.TimerEvent>();

  constructor(private scene: Phaser.Scene) {
    this.group = this.scene.physics.add.group({
      maxSize: 64,
      classType: Phaser.Physics.Arcade.Image,
      runChildUpdate: true,
    });
  }

  fire(config: FireConfig) {
    const sprite = this.group.get(config.x, config.y, "proj_blaster") as Phaser.Physics.Arcade.Image;
    if (!sprite) {
      return;
    }
    const existingTimer = this.timerMap.get(sprite);
    if (existingTimer) {
      existingTimer.destroy();
    }
    sprite.setActive(true).setVisible(true);
    sprite.setPosition(config.x, config.y);
    sprite.setRotation(config.angle);
    sprite.setData("damage", config.damage);
    const velocity = this.scene.physics.velocityFromRotation(config.angle, config.speed);
    const body = sprite.body as Phaser.Physics.Arcade.Body;
    body.setVelocity(velocity.x, velocity.y);
    body.setAllowGravity(false);
    const timer = this.scene.time.addEvent({
      delay: config.lifetime,
      callback: () => {
        this.deactivate(sprite);
      },
    });
    this.timerMap.set(sprite, timer);
  }

  deactivate(projectile: Phaser.GameObjects.GameObject) {
    const sprite = projectile as Phaser.Physics.Arcade.Image;
    if (!sprite.active) {
      return;
    }
    sprite.setActive(false).setVisible(false);
    (sprite.body as Phaser.Physics.Arcade.Body).stop();
    const timer = this.timerMap.get(sprite);
    if (timer) {
      timer.destroy();
      this.timerMap.delete(sprite);
    }
  }

  get groupRef() {
    return this.group;
  }

  destroy() {
    this.group.destroy(true);
  }
}
