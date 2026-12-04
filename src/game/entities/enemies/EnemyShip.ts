import Phaser from "phaser";
import { DEPTH } from "../../config/layers";

export interface EnemyStats {
  readonly id: string;
  readonly hull: number;
  readonly shield: number;
  readonly speed: number;
  readonly score: number;
  readonly ai: string;
}

export class EnemyShip extends Phaser.Physics.Arcade.Sprite {
  hp = 0;
  score = 0;
  enemyId = "";
  aiType = "";

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, "ship_enemy_needle");
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setDepth(DEPTH.ACTORS);
  }

  resetEnemy(x: number, y: number, stats: EnemyStats) {
    this.setPosition(x, y);
    this.setActive(true).setVisible(true);
    this.enableBody(true, x, y, true, true);
    (this.body as Phaser.Physics.Arcade.Body).setCircle(10);
    this.hp = stats.hull;
    this.score = stats.score;
    this.enemyId = stats.id;
    this.aiType = stats.ai;
  }

  takeDamage(amount: number): boolean {
    this.hp -= amount;
    if (this.hp <= 0) {
      this.disableBody(true, true);
      return true;
    }
    return false;
  }
}
