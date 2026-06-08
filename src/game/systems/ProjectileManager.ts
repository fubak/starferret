import Phaser from "phaser";

interface FireConfig {
  x: number;
  y: number;
  angle: number;
  speed: number;
  lifetime: number;
  damage: number;
}

export class ProjectileManager {
  private group: Phaser.Physics.Arcade.Group;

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
    sprite.setActive(true).setVisible(true);
    sprite.setPosition(config.x, config.y);
    sprite.setRotation(config.angle);
    sprite.setData("damage", config.damage);
    const velocity = this.scene.physics.velocityFromRotation(config.angle, config.speed);
    const body = sprite.body as Phaser.Physics.Arcade.Body;
    body.setVelocity(velocity.x, velocity.y);
    body.setAllowGravity(false);
    this.scene.time.addEvent({
      delay: config.lifetime,
      callback: () => {
        sprite.setActive(false).setVisible(false);
        body.stop();
      },
    });
  }

  get groupRef() {
    return this.group;
  }
}
