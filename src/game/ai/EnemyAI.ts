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

    const verticalBias = 65; // strong downward for vertical scroller / 1942 descent

    if (this.aiType === "needle") {
      // Needle transitions (kept for test compat + behavior)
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

      // Execute with vertical descent bias
      if (state === "idle") {
        this.setShipVelocity(0, verticalBias);
      } else if (state === "charge") {
        this.moveTowards(dx, dy);
        // bias the resulting velocity downward
        this.setShipVelocity(this.getCurrentVx() * 0.6, verticalBias);
      } else if (state === "retreat") {
        this.moveAway(dx, dy);
        this.setShipVelocity(this.getCurrentVx() * 0.6, verticalBias);
      } else {
        this.setShipVelocity(0, verticalBias);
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

      // Execute with vertical descent + horizontal sine
      if (state === "idle") {
        this.setShipVelocity(0, verticalBias);
      } else if (state === "patrol") {
        this.runPatrol(deltaTime);
        const currentVx = this.getCurrentVx();
        this.setShipVelocity(currentVx, verticalBias * 0.9);
      } else if (state === "strafe") {
        this.runStrafeOrbit(distance, dx, dy);
        const currentVx = this.getCurrentVx();
        this.setShipVelocity(currentVx * 0.85, verticalBias * 0.85);
      } else if (state === "retreat") {
        this.moveAway(dx, dy);
        this.setShipVelocity(this.getCurrentVx() * 0.5, verticalBias);
      } else {
        this.setShipVelocity(0, verticalBias);
      }
    } else if (this.aiType === "turret") {
      // Slow drift or stationary, vertical bias low
      this.setShipVelocity( Math.sin(this.patrolTimer * 0.001) * 20 , verticalBias * 0.3);
    } else if (this.aiType === "bomber") {
      // Fast descent, "drop" by faster vertical then slow
      const drop = (this.patrolTimer * 1000 % 2000) < 300 ? 1.8 : 1.0;
      this.setShipVelocity(0, verticalBias * 1.2 * drop);
    } else if (this.aiType === "swarm") {
      // Swarm pattern: jittery group rush towards player, high vertical
      const jitterX = Math.sin(this.patrolTimer * 3 + (this.ship.x * 0.01)) * 80;
      this.setShipVelocity( (dx * 0.8) + jitterX , verticalBias * 1.8 );
    } else if (this.aiType === "sniper") {
      // Keep distance, horizontal strafing, low vertical
      const strafe = Math.sin(this.patrolTimer * 0.002) * 120;
      this.setShipVelocity( strafe , verticalBias * 0.4 );
    } else {
      this.setShipVelocity(0, verticalBias);
    }

    // Update lastHp at the very end of the update cycle
    this.lastHp = this.ship.hp;
  }

  // Helper to read current velocity X (plain access for test mock compatibility)
  private getCurrentVx(): number {
    const body = this.ship && (this.ship as any).body;
    return body && body.velocity ? (body.velocity.x || 0) : 0;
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
