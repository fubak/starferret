import Phaser from "phaser";
import { PoolEntity } from "../../core/PoolManager";

export type PickupType = 'health_small' | 'shield_cell' | 'boost_orb';

export class Pickup extends Phaser.Physics.Arcade.Sprite implements PoolEntity {
  id = 'pickup';
  generation = 0;
  active = false;
  pickupType: PickupType = 'health_small';
  pickupValue: number = 20;

  constructor(scene: Phaser.Scene, x: number, y: number, key: string) {
    super(scene, x, y, key);
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setDepth(30);
    this.setDisplaySize(32, 32);
    (this.body as Phaser.Physics.Arcade.Body)?.setSize(28, 28, true);
    this.reset();
  }

  reset(): void {
    this.active = false;
    this.visible = false;
    this.setActive(false);
    if (this.body) (this.body as Phaser.Physics.Arcade.Body).enable = false;
  }

  apply(player: { healHull(n: number): void; boostShield(n: number): void }): void {
    switch (this.pickupType) {
      case 'health_small':
        player.healHull(this.pickupValue);
        break;
      case 'shield_cell':
        player.boostShield(this.pickupValue);
        break;
      case 'boost_orb':
        player.healHull(Math.floor(this.pickupValue / 2));
        player.boostShield(Math.ceil(this.pickupValue / 2));
        break;
      default: {
        const _: never = this.pickupType;
        throw new Error('Unknown pickupType: ' + _);
      }
    }
  }
}
