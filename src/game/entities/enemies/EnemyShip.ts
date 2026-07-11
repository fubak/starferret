import Phaser from "phaser";
import { EnemyAI } from "../../ai/EnemyAI";
import { PoolEntity } from "../../core/PoolManager";

export class EnemyShip extends Phaser.Physics.Arcade.Sprite implements PoolEntity {
  id = 'enemy';
  generation = 0;
  active = false;
  hp: number;
  ai?: EnemyAI;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, "ship_enemy_needle");
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.hp = 20;
    this.setDepth(40);
    // Scale the 1024×1024 source down to 64px display.
    const displayPx = 64;
    this.setDisplaySize(displayPx, displayPx);
    const r = 20;
    const off = displayPx / 2 - r;
    this.body?.setCircle(r, off, off);
    this.reset();
  }

  reset(): void {
    this.active = false;
    this.visible = false;
    this.setActive(false);
    this.hp = 20;
    this.ai = undefined;
    if (this.body) (this.body as Phaser.Physics.Arcade.Body).enable = false;
  }

  takeDamage(amount: number): boolean {
    if (typeof amount !== "number" || !Number.isFinite(amount)) {
      throw new TypeError("damage must be a finite number");
    }
    if (amount <= 0 || this.hp <= 0) {
      return this.hp <= 0;
    }

    this.hp = Math.max(0, this.hp - amount);
    if (this.hp === 0) {
      this.destroy();
      return true;
    }
    return false;
  }
}
