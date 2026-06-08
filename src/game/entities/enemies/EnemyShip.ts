import Phaser from "phaser";
import { EnemyAI } from "../../ai/EnemyAI";

export class EnemyShip extends Phaser.Physics.Arcade.Sprite {
  hp: number;
  ai?: EnemyAI;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, "ship_enemy_needle");
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.hp = 20;
    this.setDepth(40);
    this.body.setCircle(10);
  }

  takeDamage(amount: number): boolean {
    this.hp -= amount;
    if (this.hp <= 0) {
      this.destroy();
      return true;
    }
    return false;
  }
}
