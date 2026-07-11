import Phaser from "phaser";
import { PoolManager } from "../core/PoolManager";

interface FireConfig {
  x: number;
  y: number;
  angle: number;
  speed: number;
  lifetime: number;
  damage: number;
  textureKey?: string; // Phase 7+ A: support enemy proj variants (laser, bomb, flame)
}

export class ProjectileManager {
  private group: Phaser.Physics.Arcade.Group;
  private projPool?: PoolManager<any>;

  constructor(private scene: Phaser.Scene) {
    this.group = this.scene.physics.add.group({
      maxSize: 64,
      classType: Phaser.Physics.Arcade.Image,
      runChildUpdate: true,
    });
    // Adopt PoolManager for projectiles (per Phase 7+ plan)
    this.projPool = new PoolManager(() => {
      const s = this.scene.physics.add.image(0, 0, "proj_blaster") as any;
      s.setActive(false).setVisible(false);
      return s;
    }, 64);
  }

  fire(config: FireConfig) {
    const key = config.textureKey || "proj_blaster";
    let sprite: Phaser.Physics.Arcade.Image | null = null;
    if (this.projPool) {
      sprite = this.projPool.spawn();
      if (sprite) {
        sprite.setTexture(key);
        this.group.add(sprite);
      }
    }
    if (!sprite) {
      sprite = this.group.get(config.x, config.y, key) as Phaser.Physics.Arcade.Image;
    }
    if (!sprite) {
      return;
    }
    sprite.setActive(true).setVisible(true);
    sprite.setPosition(config.x, config.y);
    sprite.setDisplaySize(16, 16);
    sprite.setRotation(config.angle);
    sprite.setData("damage", config.damage);
    const velocity = this.scene.physics.velocityFromRotation(config.angle, config.speed);
    const body = sprite.body as Phaser.Physics.Arcade.Body;
    body.setVelocity(velocity.x, velocity.y);
    body.setAllowGravity(false);
    this.scene.time.addEvent({
      delay: config.lifetime,
      callback: () => {
        sprite!.setActive(false).setVisible(false);
        body.stop();
        // Note: PoolManager adoption for proj (factory creates pooled images); group handles physics pooling too.
      },
    });
  }

  get groupRef() {
    return this.group;
  }
}
