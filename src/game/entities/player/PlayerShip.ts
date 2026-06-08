import Phaser from "phaser";
import { InputService } from "../../systems/InputService";
import { CombatSystem } from "../../systems/CombatSystem";
import { DamageCalculator } from "../../simulation/DamageCalculator";
import { PLAYER_DAMAGE_COOLDOWN_MS } from "../../config/constants";
import { ChargeCannon } from "../../weapons/ChargeCannon";

const ACCELERATION = 900;
const MAX_SPEED = 165;

function isDynamicBody(
  body: Phaser.Types.Physics.Arcade.GameObjectWithBody["body"] | null,
): body is Phaser.Physics.Arcade.Body {
  return body instanceof Phaser.Physics.Arcade.Body;
}

export class PlayerShip extends Phaser.Physics.Arcade.Sprite {
  private chargeCannon!: ChargeCannon;
  private dead = false;
  private lastDamageAt = Number.NEGATIVE_INFINITY;
  hull = 100;
  shield = 60;
  armor = 0;
  maxHull = 100;
  maxShield = 60;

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

    if (!isDynamicBody(this.body)) {
      throw new Error("PlayerShip requires a dynamic Arcade Physics body");
    }

    this.body.setCircle(10);
    this.setDepth(40);
    this.setDrag(800, 800);
    this.setMaxVelocity(MAX_SPEED, MAX_SPEED);
    this.chargeCannon = new ChargeCannon(
      this.scene,
      this.combatSystem.projectileManager,
    );

    this.emitStatsUpdate();
  }

  update(time: number, _delta: number) {
    const body = this.body;
    if (!isDynamicBody(body)) {
      return;
    }

    if (this.dead) {
      body.setAcceleration(0, 0);
      body.setVelocity(0, 0);
      return;
    }

    const move = this.inputService.getMovement();
    body.setAcceleration(move.x * ACCELERATION, move.y * ACCELERATION);
    if (!move.x && !move.y) {
      body.setAcceleration(0, 0);
    }

    const pointer = this.inputService.getPointer();
    const angle = Phaser.Math.Angle.Between(
      this.x,
      this.y,
      pointer.x,
      pointer.y,
    );
    this.setRotation(angle + Math.PI / 2);

    const firing = this.inputService.isFiring();
    if (firing) {
      if (!this.chargeCannon.isCharging) {
        this.chargeCannon.startCharge();
      }
      this.chargeCannon.update(_delta);
    } else if (this.chargeCannon.isCharging) {
      this.chargeCannon.fire(this.x, this.y, this.rotation - Math.PI / 2);
    }
  }

  takeDamage(amount: number): boolean {
    if (this.dead) {
      return true;
    }

    const result = DamageCalculator.applyDamage(this, amount);
    const now = this.scene.time.now;
    if (
      result.damageDealt > 0 &&
      now - this.lastDamageAt < PLAYER_DAMAGE_COOLDOWN_MS
    ) {
      return false;
    }

    this.shield = result.newShield;
    this.hull = result.newHull;

    if (result.damageDealt > 0) {
      this.lastDamageAt = now;
      this.showDamageFeedback();
    }

    if (result.killed) {
      this.dead = true;
      const body = this.body;
      if (isDynamicBody(body)) {
        body.setAcceleration(0, 0);
        body.setVelocity(0, 0);
        body.enable = false;
      }
      this.emit("player-death", this);
    }

    this.emitStatsUpdate();
    return result.killed;
  }

  healHull(amount: number) {
    if (this.dead) {
      return;
    }
    this.hull = Math.min(this.maxHull, this.hull + amount);
    this.emitStatsUpdate();
  }

  boostShield(amount: number) {
    if (this.dead) {
      return;
    }
    this.shield = Math.min(this.maxShield, this.shield + amount);
    this.emitStatsUpdate();
  }

  private showDamageFeedback() {
    this.setTint(0xff0000);
    this.scene.time.delayedCall(100, () => {
      if (!this.dead && this.active) {
        this.clearTint();
      }
    });
  }

  emitStatsUpdate(): void {
    const game = this.scene?.game;
    if (game?.events) {
      game.events.emit("player-stats-update", {
        hull: this.hull,
        shield: this.shield,
        maxHull: this.maxHull,
        maxShield: this.maxShield,
      });
    }
  }
}
