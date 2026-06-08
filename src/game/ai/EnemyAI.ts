import { FSM } from "../core/FSM";
import { EnemyShip } from "../entities/enemies/EnemyShip";

export type AIState = "idle" | "patrol" | "charge" | "strafe" | "retreat";

export class EnemyAI {
  public aiType: string;
  public ship: EnemyShip;
  public fsm: FSM<AIState>;

  // AI configuration parameters (exposed for customization and unit testing)
  public speed = 150;
  public chargeRange = 200;
  public retreatRange = 300;
  public detectRange = 250;
  public orbitDistance = 150;
  public patrolSpeed = 80;
  public patrolFrequency = 0.002;

  private lastHp: number;
  private patrolTimer = 0;

  constructor(aiType: string, ship: EnemyShip) {
    this.aiType = aiType;
    this.ship = ship;
    this.lastHp = ship.hp;

    this.fsm = new FSM<AIState>({
      states: ["idle", "patrol", "charge", "strafe", "retreat"] as const,
      initial: "idle" as AIState,
      transitions: {
        idle: {
          player_in_range: "charge",
          start_patrol: "patrol",
          damaged: "retreat",
          to_idle: "idle",
          to_patrol: "patrol",
          to_charge: "charge",
          to_strafe: "strafe",
          to_retreat: "retreat",
        },
        patrol: {
          player_in_range: "strafe",
          damaged: "retreat",
          stop_patrol: "idle",
          to_idle: "idle",
          to_patrol: "patrol",
          to_charge: "charge",
          to_strafe: "strafe",
          to_retreat: "retreat",
        },
        charge: {
          damaged: "retreat",
          player_out_of_range: "idle",
          to_idle: "idle",
          to_patrol: "patrol",
          to_charge: "charge",
          to_strafe: "strafe",
          to_retreat: "retreat",
        },
        strafe: {
          player_out_of_range: "patrol",
          damaged: "retreat",
          stop_strafe: "idle",
          to_idle: "idle",
          to_patrol: "patrol",
          to_charge: "charge",
          to_strafe: "strafe",
          to_retreat: "retreat",
        },
        retreat: {
          safe: "idle",
          safe_to_patrol: "patrol",
          to_idle: "idle",
          to_patrol: "patrol",
          to_charge: "charge",
          to_strafe: "strafe",
          to_retreat: "retreat",
        },
      },
    });
  }

  public update(deltaTime: number, playerPos: { x: number; y: number }): void {
    let state = this.fsm.currentState;

    // 1. Check for damage. If HP has decreased, trigger a damaged transition.
    if (this.ship.hp < this.lastHp) {
      if (this.fsm.trigger("damaged")) {
        state = this.fsm.currentState;
      }
    }

    const dx = playerPos.x - this.ship.x;
    const dy = playerPos.y - this.ship.y;
    const distance = Math.hypot(dx, dy);

    if (this.aiType === "needle") {
      // Needle transitions
      if (state === "idle" && distance <= this.chargeRange) {
        if (this.fsm.trigger("player_in_range")) {
          state = this.fsm.currentState;
        }
      } else if (state === "charge" && distance > this.chargeRange) {
        if (this.fsm.trigger("player_out_of_range")) {
          state = this.fsm.currentState;
        }
      } else if (state === "retreat" && distance >= this.retreatRange) {
        if (this.fsm.trigger("safe")) {
          state = this.fsm.currentState;
        }
      }

      // Execute movement behavior
      if (state === "idle") {
        this.setShipVelocity(0, 0);
      } else if (state === "charge") {
        this.moveTowards(dx, dy);
      } else if (state === "retreat") {
        this.moveAway(dx, dy);
      }
    } else if (this.aiType === "pike") {
      // Pike transitions
      if (state === "idle") {
        if (this.fsm.trigger("start_patrol")) {
          state = this.fsm.currentState;
        }
      }

      if (state === "patrol" && distance <= this.detectRange) {
        if (this.fsm.trigger("player_in_range")) {
          state = this.fsm.currentState;
        }
      } else if (state === "strafe" && distance > this.detectRange) {
        if (this.fsm.trigger("player_out_of_range")) {
          state = this.fsm.currentState;
        }
      } else if (state === "retreat" && distance >= this.retreatRange) {
        if (this.fsm.trigger("safe_to_patrol")) {
          state = this.fsm.currentState;
        }
      }

      // Execute movement behavior
      if (state === "idle") {
        this.setShipVelocity(0, 0);
      } else if (state === "patrol") {
        this.runPatrol(deltaTime);
      } else if (state === "strafe") {
        this.runStrafeOrbit(distance, dx, dy);
      } else if (state === "retreat") {
        this.moveAway(dx, dy);
      }
    } else {
      this.setShipVelocity(0, 0);
    }

    // Update lastHp at the very end of the update cycle
    this.lastHp = this.ship.hp;
  }

  private setShipVelocity(vx: number, vy: number): void {
    if (this.ship && this.ship.body) {
      (this.ship.body as Phaser.Physics.Arcade.Body).setVelocity(vx, vy);
    }
  }

  private moveTowards(dx: number, dy: number): void {
    const dist = Math.hypot(dx, dy);
    if (dist > 0) {
      this.setShipVelocity((dx / dist) * this.speed, (dy / dist) * this.speed);
    } else {
      this.setShipVelocity(0, 0);
    }
  }

  private moveAway(dx: number, dy: number): void {
    const dist = Math.hypot(dx, dy);
    if (dist > 0) {
      this.setShipVelocity((-dx / dist) * this.speed, (-dy / dist) * this.speed);
    } else {
      this.setShipVelocity(0, 0);
    }
  }

  private runPatrol(deltaTime: number): void {
    this.patrolTimer += deltaTime;
    const vx = Math.sin(this.patrolTimer * this.patrolFrequency) * this.patrolSpeed;
    this.setShipVelocity(vx, 0);
  }

  private runStrafeOrbit(distance: number, dx: number, dy: number): void {
    if (distance > 5) {
      // Perpendicular tangent vector for orbiting (counter-clockwise)
      const tx = -dy / distance;
      const ty = dx / distance;

      // Radial vector pointing towards/away from player
      const rx = dx / distance;
      const ry = dy / distance;

      // Blend factor for maintaining the orbit distance:
      // If far, move inwards; if close, move outwards.
      const k = 0.8;
      const distanceDiff = distance - this.orbitDistance;
      const radialScale = Math.min(1, Math.max(-1, distanceDiff / 50)) * k;

      let vx = tx + rx * radialScale;
      let vy = ty + ry * radialScale;

      const length = Math.hypot(vx, vy);
      if (length > 0) {
        vx = (vx / length) * this.speed;
        vy = (vy / length) * this.speed;
      }
      this.setShipVelocity(vx, vy);
    } else {
      this.moveAway(dx, dy);
    }
  }
}
