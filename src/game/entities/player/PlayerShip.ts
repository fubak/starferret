import Phaser from "phaser";
import { InputService } from "../../systems/InputService";
import { CombatSystem } from "../../systems/CombatSystem";
import { DEPTH } from "../../config/layers";

const ACCELERATION = 900;
const MAX_SPEED = 165;

export class PlayerShip extends Phaser.Physics.Arcade.Sprite {
  private lastFire = 0;
  hull = 100;
  shield = 60;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    private inputService: InputService,
    private combatSystem: CombatSystem,
  ) {
    super(scene, x, y, "ship_player");
    scene.add.existing(this);
    scene.physics.add.existing(this);
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setCircle(10);
    this.setDepth(DEPTH.ACTORS);
    this.setDrag(800, 800);
    this.setMaxVelocity(MAX_SPEED, MAX_SPEED);
  }

  update(time: number, _delta: number) {
    const body = this.body as Phaser.Physics.Arcade.Body;
    const move = this.inputService.getMovement();
    body.setAcceleration(move.x * ACCELERATION, move.y * ACCELERATION);
    if (!move.x && !move.y) {
      body.setAcceleration(0, 0);
    }

    const pointer = this.inputService.getPointer();
    const angle = Phaser.Math.Angle.Between(this.x, this.y, pointer.x, pointer.y);
    this.setRotation(angle + Math.PI / 2);

    if (this.inputService.isFiring()) {
      this.firePrimary(time);
    }
  }

  healHull(amount: number) {
    this.hull = Math.min(120, this.hull + amount);
  }

  boostShield(amount: number) {
    this.shield = Math.min(80, this.shield + amount);
  }

  private firePrimary(time: number) {
    if (time - this.lastFire < 120) {
      return;
    }
    this.lastFire = time;
    this.combatSystem.firePlayerBlaster(this, time);
  }
}
