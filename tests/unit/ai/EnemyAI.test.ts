import { describe, expect, it, vi } from "vitest";
import { EnemyAI } from "../../../src/game/ai/EnemyAI";
import { EnemyShip } from "../../../src/game/entities/enemies/EnemyShip";

// A mock helper that acts as the EnemyShip, providing exactly the properties EnemyAI uses
function createMockShip(hp = 20, x = 0, y = 0) {
  const mockBody = {
    setVelocity: vi.fn(),
  };
  return {
    hp,
    x,
    y,
    body: mockBody,
  } as unknown as EnemyShip;
}

function getBody(ship: EnemyShip) {
  return ship.body as unknown as { setVelocity: ReturnType<typeof vi.fn> };
}

describe("EnemyAI", () => {
  describe("Constructor & Initial State", () => {
    it("should initialize in the idle state for both AI types", () => {
      const needleShip = createMockShip();
      const needleAI = new EnemyAI("needle", needleShip);
      expect(needleAI.fsm.currentState).toBe("idle");
      expect(needleAI.aiType).toBe("needle");

      const pikeShip = createMockShip();
      const pikeAI = new EnemyAI("pike", pikeShip);
      expect(pikeAI.fsm.currentState).toBe("idle");
      expect(pikeAI.aiType).toBe("pike");
    });
  });

  describe("Needle AI Behavior & Transitions", () => {
    it("should stay idle when player is out of charge range", () => {
      const ship = createMockShip(20, 100, 100);
      const ai = new EnemyAI("needle", ship);
      ai.chargeRange = 200;

      // Player is at 500, 100 (distance = 400, greater than chargeRange)
      ai.update(16, { x: 500, y: 100 });

      expect(ai.fsm.currentState).toBe("idle");
      expect(getBody(ship).setVelocity).toHaveBeenCalledWith(0, 0);
    });

    it("should transition from idle to charge and move towards player when player is in charge range", () => {
      const ship = createMockShip(20, 100, 100);
      const ai = new EnemyAI("needle", ship);
      ai.chargeRange = 200;
      ai.speed = 100;

      // Player is at 250, 100 (distance = 150, inside chargeRange)
      ai.update(16, { x: 250, y: 100 });

      expect(ai.fsm.currentState).toBe("charge");
      // Direction is directly to the right, vx should be speed (100) and vy should be 0
      expect(getBody(ship).setVelocity).toHaveBeenCalledWith(100, 0);
    });

    it("should transition from charge back to idle when player goes out of charge range", () => {
      const ship = createMockShip(20, 100, 100);
      const ai = new EnemyAI("needle", ship);
      ai.chargeRange = 200;

      // First update puts it in charge state
      ai.update(16, { x: 250, y: 100 });
      expect(ai.fsm.currentState).toBe("charge");

      // Next update player moves out of range
      ai.update(16, { x: 500, y: 100 });
      expect(ai.fsm.currentState).toBe("idle");
      expect(getBody(ship).setVelocity).toHaveBeenLastCalledWith(0, 0);
    });

    it("should transition from charge to retreat when damaged, and move away from player", () => {
      const ship = createMockShip(20, 100, 100);
      const ai = new EnemyAI("needle", ship);
      ai.chargeRange = 200;
      ai.retreatRange = 300;
      ai.speed = 100;

      // Start by charging
      ai.update(16, { x: 250, y: 100 });
      expect(ai.fsm.currentState).toBe("charge");

      // Ship takes damage (HP decreases from 20 to 15)
      ship.hp = 15;
      ai.update(16, { x: 250, y: 100 });

      expect(ai.fsm.currentState).toBe("retreat");
      // Direction is directly away from player (left, vx = -100)
      expect(getBody(ship).setVelocity).toHaveBeenLastCalledWith(-100, -0);
    });

    it("should transition from retreat to idle when safe distance is reached", () => {
      const ship = createMockShip(20, 100, 100);
      const ai = new EnemyAI("needle", ship);
      ai.chargeRange = 200;
      ai.retreatRange = 300;

      // Transition to charge, then to retreat
      ai.update(16, { x: 250, y: 100 });
      ship.hp = 15;
      ai.update(16, { x: 250, y: 100 });
      expect(ai.fsm.currentState).toBe("retreat");

      // Move player far away (distance = 400, retreatRange = 300)
      ai.update(16, { x: 500, y: 100 });
      expect(ai.fsm.currentState).toBe("idle");
      expect(getBody(ship).setVelocity).toHaveBeenLastCalledWith(0, 0);
    });
  });

  describe("Pike AI Behavior & Transitions", () => {
    it("should transition from idle to patrol on the first update and patrol horizontally", () => {
      const ship = createMockShip(20, 100, 100);
      const ai = new EnemyAI("pike", ship);
      ai.patrolSpeed = 80;
      ai.patrolFrequency = 0.5; // High frequency for test predictability

      // Player is far away
      ai.update(1, { x: 1000, y: 100 });

      expect(ai.fsm.currentState).toBe("patrol");
      // Sin(1 * 0.5) * 80 = Sin(0.5) * 80 ~= 38.35
      const expectedVx = Math.sin(0.5) * 80;
      const [actualVx, actualVy] = (getBody(ship).setVelocity as any).mock.calls[0];
      expect(actualVx).toBeCloseTo(expectedVx, 2);
      expect(actualVy).toBe(0);
    });

    it("should transition from patrol to strafe and orbit player when in range", () => {
      const ship = createMockShip(20, 100, 100);
      const ai = new EnemyAI("pike", ship);
      ai.detectRange = 250;
      ai.orbitDistance = 150;
      ai.speed = 100;

      // Player is at 100, 250 (distance = 150)
      // First update transitions idle -> patrol -> strafe (due to player in range)
      ai.update(16, { x: 100, y: 250 });
      expect(ai.fsm.currentState).toBe("strafe");

      // Orbit: player is directly below ship (dx = 0, dy = 150).
      // Tangent vector counter-clockwise should be (-dy, dx) = (-150, 0), normalized is (-1, 0).
      // Since distance (150) equals orbitDistance (150), radialScale is 0.
      // Expected velocity is tangent * speed = (-100, 0)
      const lastCall = (getBody(ship).setVelocity as any).mock.lastCall;
      expect(lastCall[0]).toBeCloseTo(-100, 2);
      expect(lastCall[1]).toBeCloseTo(0, 2);
    });

    it("should adjust distance towards orbitDistance while orbiting", () => {
      const ship = createMockShip(20, 100, 100);
      const ai = new EnemyAI("pike", ship);
      ai.detectRange = 250;
      ai.orbitDistance = 150; // target is 150
      ai.speed = 100;

      // Player is at 100, 300 (distance = 200, which is > orbitDistance)
      ai.update(16, { x: 100, y: 300 });
      expect(ai.fsm.currentState).toBe("strafe");

      // Since distance is 200 (farther than 150), the ship should move somewhat towards the player (down, +y) while orbiting.
      // Let's verify vy is positive (moving towards player) and vx is negative (tangent/orbit component).
      const [vx, vy] = (getBody(ship).setVelocity as any).mock.lastCall;
      expect(vx).toBeLessThan(0);
      expect(vy).toBeGreaterThan(0);
    });

    it("should transition from strafe back to patrol when player goes out of range", () => {
      const ship = createMockShip(20, 100, 100);
      const ai = new EnemyAI("pike", ship);
      ai.detectRange = 250;

      // Enter strafe
      ai.update(16, { x: 100, y: 250 });
      expect(ai.fsm.currentState).toBe("strafe");

      // Player moves away
      ai.update(16, { x: 100, y: 500 });
      expect(ai.fsm.currentState).toBe("patrol");
    });

    it("should transition from patrol/strafe to retreat when damaged", () => {
      const ship = createMockShip(20, 100, 100);
      const ai = new EnemyAI("pike", ship);
      ai.detectRange = 250;
      ai.retreatRange = 300;
      ai.speed = 100;

      // Enter strafe
      ai.update(16, { x: 100, y: 250 });
      expect(ai.fsm.currentState).toBe("strafe");

      // Take damage
      ship.hp = 10;
      ai.update(16, { x: 100, y: 250 });
      expect(ai.fsm.currentState).toBe("retreat");

      // Moving away from player (player is below at 250, so move up: vy < 0)
      const [vx, vy] = (getBody(ship).setVelocity as any).mock.lastCall;
      expect(vx).toBeCloseTo(0, 2);
      expect(vy).toBeCloseTo(-100, 2);
    });

    it("should transition from retreat to patrol when safe distance is reached", () => {
      const ship = createMockShip(20, 100, 100);
      const ai = new EnemyAI("pike", ship);
      ai.detectRange = 250;
      ai.retreatRange = 300;

      // Enter retreat
      ai.update(16, { x: 100, y: 250 });
      ship.hp = 10;
      ai.update(16, { x: 100, y: 250 });
      expect(ai.fsm.currentState).toBe("retreat");

      // Player goes far away (distance = 400)
      ai.update(16, { x: 100, y: 500 });
      expect(ai.fsm.currentState).toBe("patrol");
    });

    it("should handle extremely close distances in strafe orbit by moving away to avoid instability", () => {
      const ship = createMockShip(20, 100, 100);
      const ai = new EnemyAI("pike", ship);
      ai.detectRange = 250;
      ai.orbitDistance = 150;
      ai.speed = 100;

      // Force state into strafe
      ai.fsm.trigger("start_patrol");
      ai.fsm.trigger("player_in_range");
      expect(ai.fsm.currentState).toBe("strafe");

      // Clear calls
      (getBody(ship).setVelocity as any).mockClear();

      // Player is extremely close: at 101, 101 (distance = Math.hypot(1, 1) = 1.414 <= 5)
      ai.update(16, { x: 101, y: 101 });

      // Should move away directly (vx < 0, vy < 0) rather than dividing by tiny distance and causing instability
      const [vx, vy] = (getBody(ship).setVelocity as any).mock.lastCall;
      expect(vx).toBeLessThan(0);
      expect(vy).toBeLessThan(0);
    });
  });
});
