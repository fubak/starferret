import { describe, it, expect, vi } from "vitest";
import {
  FixedTimestepper,
  FixedTimestepperValidationError,
  SimulationError
} from "../../../src/game/core/FixedTimestepper";

describe("FixedTimestepper", () => {
  const targetFps = 60;
  const targetDelta = 1000 / targetFps; // ~16.6667ms

  describe("Constructor Validation", () => {
    it("should initialize with targetDeltaMs and default values", () => {
      const stepper = new FixedTimestepper(targetDelta);
      expect(stepper.targetDeltaMs).toBe(targetDelta);
      expect(stepper.accumulator).toBe(0);
      expect(stepper.totalTicks).toBe(0);
      expect(stepper.maxTicksPerFrame).toBe(10);
      expect(stepper.maxAccumulatorMs).toBeCloseTo(10 * targetDelta, 5);
      expect(stepper.timeDropped).toBe(0);
    });

    it("should allow custom maxTicksPerFrame and validate it", () => {
      const stepper = new FixedTimestepper(targetDelta, 0, 0, { maxTicksPerFrame: 20 });
      expect(stepper.maxTicksPerFrame).toBe(20);
      expect(stepper.maxAccumulatorMs).toBeCloseTo(20 * targetDelta, 5);
    });

    it("should throw for invalid maxTicksPerFrame", () => {
      expect(() => new FixedTimestepper(targetDelta, 0, 0, { maxTicksPerFrame: 0 })).toThrow(
        "maxTicksPerFrame must be an integer between 1 and 100."
      );
      expect(() => new FixedTimestepper(targetDelta, 0, 0, { maxTicksPerFrame: 101 })).toThrow(
        "maxTicksPerFrame must be an integer between 1 and 100."
      );
      expect(() => new FixedTimestepper(targetDelta, 0, 0, { maxTicksPerFrame: 1.5 })).toThrow(
        "maxTicksPerFrame must be an integer between 1 and 100."
      );
    });

    it("should throw for invalid maxAccumulatorMs (bounds check)", () => {
      // Too small (tick starvation)
      expect(() => new FixedTimestepper(10, 0, 0, { maxTicksPerFrame: 5, maxAccumulatorMs: 40 })).toThrow(
        "Invalid maxAccumulatorMs: must be between maxTicksPerFrame * targetDeltaMs"
      );
      // Too large (sustained catchup / slow DoS)
      expect(() => new FixedTimestepper(10, 0, 0, { maxTicksPerFrame: 5, maxAccumulatorMs: 260 })).toThrow(
        "Invalid maxAccumulatorMs: must be between maxTicksPerFrame * targetDeltaMs"
      );
    });

    it("should throw an error for invalid targetDeltaMs", () => {
      expect(() => new FixedTimestepper(0)).toThrow("Target delta must be a finite positive number between 0.001ms and 1000.0ms.");
      expect(() => new FixedTimestepper(-16.6)).toThrow("Target delta must be a finite positive number between 0.001ms and 1000.0ms.");
      expect(() => new FixedTimestepper(NaN)).toThrow("Target delta must be a finite positive number between 0.001ms and 1000.0ms.");
      expect(() => new FixedTimestepper(Infinity)).toThrow("Target delta must be a finite positive number between 0.001ms and 1000.0ms.");
      expect(() => new FixedTimestepper(0.0001)).toThrow("Target delta must be a finite positive number between 0.001ms and 1000.0ms.");
      expect(() => new FixedTimestepper(1001)).toThrow("Target delta must be a finite positive number between 0.001ms and 1000.0ms.");
    });

    it("should throw an error for invalid accumulator", () => {
      expect(() => new FixedTimestepper(targetDelta, -1)).toThrow("Accumulator must be a finite non-negative number.");
      expect(() => new FixedTimestepper(targetDelta, NaN)).toThrow("Accumulator must be a finite non-negative number.");
      expect(() => new FixedTimestepper(targetDelta, Infinity)).toThrow("Accumulator must be a finite non-negative number.");
    });

    it("should throw an error for accumulator > maxAccumulatorMs (silent data loss prevention)", () => {
      expect(() => new FixedTimestepper(10, 51, 0, { maxTicksPerFrame: 5 })).toThrow(
        "Accumulator exceeds maximum configured accumulator size (silent data loss prevention)."
      );
    });

    it("should throw an error for invalid totalTicks", () => {
      expect(() => new FixedTimestepper(targetDelta, 0, -1)).toThrow("Total ticks must be a non-negative integer below MAX_SAFE_INTEGER.");
      expect(() => new FixedTimestepper(targetDelta, 0, 1.5)).toThrow("Total ticks must be a non-negative integer below MAX_SAFE_INTEGER.");
      expect(() => new FixedTimestepper(targetDelta, 0, NaN)).toThrow("Total ticks must be a non-negative integer below MAX_SAFE_INTEGER.");
      expect(() => new FixedTimestepper(targetDelta, 0, Infinity)).toThrow("Total ticks must be a non-negative integer below MAX_SAFE_INTEGER.");
      expect(() => new FixedTimestepper(targetDelta, 0, Number.MAX_SAFE_INTEGER)).toThrow("Total ticks must be a non-negative integer below MAX_SAFE_INTEGER.");
    });

    it("should prevent Stack Trace leakage in validation errors", () => {
      let thrown = false;
      try {
        new FixedTimestepper(0);
      } catch (err: any) {
        thrown = true;
        expect(err).toBeInstanceOf(FixedTimestepperValidationError);
        expect(err.name).toBe("ValidationError");
        expect(err.stack).toBe("ValidationError: Target delta must be a finite positive number between 0.001ms and 1000.0ms.");
      }
      expect(thrown).toBe(true);
    });
  });

  describe("Immutability", () => {
    it("should not mutate the original instance when step is called", () => {
      const stepper = new FixedTimestepper(10);
      const callback = vi.fn();
      const nextStepper = stepper.step(15, callback);

      expect(stepper.accumulator).toBe(0);
      expect(stepper.totalTicks).toBe(0);

      expect(nextStepper).not.toBe(stepper);
      expect(nextStepper.accumulator).toBe(5);
      expect(nextStepper.totalTicks).toBe(1);
    });
  });

  describe("Accumulation Behavior & Steps", () => {
    it("should accumulate time and not trigger callback if targetDeltaMs is not reached", () => {
      const stepper = new FixedTimestepper(16);
      const callback = vi.fn();
      const nextStepper = stepper.step(10, callback);

      expect(callback).not.toHaveBeenCalled();
      expect(nextStepper.accumulator).toBe(10);
      expect(nextStepper.totalTicks).toBe(0);
    });

    it("should trigger callback once and reset accumulator when targetDeltaMs is exactly reached", () => {
      const stepper = new FixedTimestepper(16);
      const callback = vi.fn();
      const nextStepper = stepper.step(16, callback);

      expect(callback).toHaveBeenCalledTimes(1);
      expect(callback).toHaveBeenCalledWith(16, 1);
      expect(nextStepper.accumulator).toBe(0);
      expect(nextStepper.totalTicks).toBe(1);
    });

    it("should accumulate across multiple steps and trigger tick when total exceeds targetDeltaMs", () => {
      const stepper = new FixedTimestepper(16);
      const callback = vi.fn();

      // Step 1: add 10ms (accumulator = 10, 0 ticks)
      const stepper1 = stepper.step(10, callback);
      expect(callback).not.toHaveBeenCalled();

      // Step 2: add 10ms (accumulator = 20 -> tick 1 runs, accumulator = 4, 1 tick total)
      const stepper2 = stepper1.step(10, callback);
      expect(callback).toHaveBeenCalledTimes(1);
      expect(callback).toHaveBeenLastCalledWith(16, 1);
      expect(stepper2.accumulator).toBe(4);
      expect(stepper2.totalTicks).toBe(1);

      // Step 3: add 12ms (accumulator = 16 -> tick 2 runs, accumulator = 0, 2 ticks total)
      const stepper3 = stepper2.step(12, callback);
      expect(callback).toHaveBeenCalledTimes(2);
      expect(callback).toHaveBeenLastCalledWith(16, 2);
      expect(stepper3.accumulator).toBe(0);
      expect(stepper3.totalTicks).toBe(2);
    });

    it("should handle multiple ticks in a single step (high deltaTime / catch up)", () => {
      const stepper = new FixedTimestepper(16);
      const callback = vi.fn();

      const nextStepper = stepper.step(50, callback);

      expect(callback).toHaveBeenCalledTimes(3);
      expect(callback).toHaveBeenNthCalledWith(1, 16, 1);
      expect(callback).toHaveBeenNthCalledWith(2, 16, 2);
      expect(callback).toHaveBeenNthCalledWith(3, 16, 3);
      expect(nextStepper.accumulator).toBe(2);
      expect(nextStepper.totalTicks).toBe(3);
    });

    it("should handle very low/zero deltaTime correctly", () => {
      const stepper = new FixedTimestepper(16, 5, 2);
      const callback = vi.fn();

      const nextStepper = stepper.step(0, callback);
      expect(callback).not.toHaveBeenCalled();
      expect(nextStepper.accumulator).toBe(5);
      expect(nextStepper.totalTicks).toBe(2);
    });
  });

  describe("Vulnerability and Safeguard Protections", () => {
    it("should protect against extremely large deltaTime (DoS / Spiral of Death prevention)", () => {
      const stepper = new FixedTimestepper(1, 0, 0, { maxTicksPerFrame: 10 });
      const callback = vi.fn();

      const nextStepper = stepper.step(1_000_000_000, callback);

      expect(callback).toHaveBeenCalledTimes(10);
      expect(nextStepper.accumulator).toBe(0);
      expect(nextStepper.totalTicks).toBe(10);
      expect(nextStepper.timeDropped).toBe(1_000_000_000 - 10);
    });

    it("should handle sustained high tick rates by clearing catch-up over time", () => {
      const stepper = new FixedTimestepper(10, 0, 0, { maxTicksPerFrame: 10 });
      const callback = vi.fn();

      // Large lag spike adds 500ms
      const stepper1 = stepper.step(500, callback);
      // It processes max 10 ticks (100ms processed).
      // Excess 400ms is dropped, and accumulator becomes 0.
      expect(callback).toHaveBeenCalledTimes(10);
      expect(stepper1.accumulator).toBe(0);
      expect(stepper1.timeDropped).toBe(400);

      // Next frame has a normal 10ms frame.
      const stepper2 = stepper1.step(10, callback);
      expect(callback).toHaveBeenCalledTimes(11);
      expect(stepper2.accumulator).toBe(0);
      expect(stepper2.timeDropped).toBe(0);
    });

    it("should prevent floating-point accumulation drift over long runs", () => {
      const dt = 1000 / 60;
      let stepper = new FixedTimestepper(dt);
      const callback = vi.fn();

      for (let i = 0; i < 1000; i++) {
        stepper = stepper.step(dt, callback);
      }

      expect(stepper.totalTicks).toBe(1000);
      expect(stepper.accumulator).toBe(0);
    });

    it("should prevent safe integer overflow in tickCount", () => {
      const closeToMax = Number.MAX_SAFE_INTEGER - 1;
      const stepper = new FixedTimestepper(10, 0, closeToMax);
      const callback = vi.fn();

      expect(() => stepper.step(20, callback)).toThrow(
        "Tick count exceeded maximum safe integer limit."
      );
    });
  });

  describe("Callback Security & Sandboxing", () => {
    const stepper = new FixedTimestepper(10);

    it("should reject callbacks that access global scope or process variables", () => {
      // Try process
      const callbackWithProcess = (d: number, c: number) => {
        const p = process.env;
      };
      expect(() => stepper.step(10, callbackWithProcess)).toThrow(
        "Callback contains unsafe references or operations."
      );

      // Try global
      const callbackWithGlobal = (d: number, c: number) => {
        const g = global;
      };
      expect(() => stepper.step(10, callbackWithGlobal)).toThrow(
        "Callback contains unsafe references or operations."
      );

      // Try window/globalThis
      const callbackWithGlobalThis = (d: number, c: number) => {
        const gt = globalThis;
      };
      expect(() => stepper.step(10, callbackWithGlobalThis)).toThrow(
        "Callback contains unsafe references or operations."
      );

      // Try prototypes
      const callbackWithProto = (d: number, c: number) => {
        const proto = (Object.prototype as any).__proto__;
      };
      expect(() => stepper.step(10, callbackWithProto)).toThrow(
        "Callback contains unsafe references or operations."
      );
    });

    it("should reject bound or native functions to prevent security bypasses", () => {
      const normalCallback = (d: number, c: number) => {};
      const boundCallback = normalCallback.bind(null);

      expect(() => stepper.step(10, boundCallback)).toThrow(
        "Callback must be a user-defined non-bound function to pass security analysis."
      );
    });

    it("should execute callback under a frozen prototype-less 'this' context", () => {
      const stepper = new FixedTimestepper(10);
      
      let checkThis: any = null;
      const callback = function(this: any, d: number, c: number) {
        checkThis = this;
      };

      stepper.step(10, callback);

      expect(checkThis).not.toBeNull();
      expect(Object.getPrototypeOf(checkThis)).toBeNull();
      expect(Object.isFrozen(checkThis)).toBe(true);
    });

    it("should prevent information disclosure when callback throws an error", () => {
      const callbackWithError = () => {
        throw new Error("Sensitive database credentials or private key");
      };

      let thrown = false;
      try {
        stepper.step(10, callbackWithError);
      } catch (err: any) {
        thrown = true;
        expect(err).toBeInstanceOf(SimulationError);
        expect(err.name).toBe("SimulationError");
        expect(err.message).toBe("An error occurred during simulation tick execution.");
        expect(err.cause).toBeUndefined();
        expect(err.stack).toBe("SimulationError: An error occurred during simulation tick execution.");
      }
      expect(thrown).toBe(true);
    });
  });

  describe("Error Handling on Step Input", () => {
    const stepper = new FixedTimestepper(16);

    it("should throw error if deltaTime is negative", () => {
      expect(() => stepper.step(-5, () => {})).toThrow("Delta time must be a finite non-negative number.");
    });

    it("should throw error if deltaTime is NaN or infinite", () => {
      expect(() => stepper.step(NaN, () => {})).toThrow("Delta time must be a finite non-negative number.");
      expect(() => stepper.step(Infinity, () => {})).toThrow("Delta time must be a finite non-negative number.");
    });

    it("should throw error if callback is not a function", () => {
      expect(() => stepper.step(10, null as any)).toThrow("Callback must be a function.");
      expect(() => stepper.step(10, undefined as any)).toThrow("Callback must be a function.");
    });
  });

  describe("Integration Tests with Mock Game Systems", () => {
    it("should run updates deterministically regardless of fluctuating frame rate", () => {
      // Create a mock player with position and velocity
      const createMockPlayer = () => ({
        x: 0,
        update(fixedDelta: number) {
          // Move 100 units per second (0.1 units per ms)
          this.x += 0.1 * fixedDelta;
        }
      });

      // Scenario A: Consistent frame rate of 60fps (~16.67ms per frame)
      let stepperA = new FixedTimestepper(16.666667);
      const playerA = createMockPlayer();
      for (let i = 0; i < 3; i++) {
        stepperA = stepperA.step(16.666667, (fd) => playerA.update(fd));
      }

      // Scenario B: Fluctuating frame rate (one 50ms frame)
      let stepperB = new FixedTimestepper(16.666667);
      const playerB = createMockPlayer();
      stepperB = stepperB.step(50, (fd) => playerB.update(fd));

      // Both players should end up at exactly the same position (or within tiny floating point diff)
      expect(playerA.x).toBeCloseTo(5.0, 5);
      expect(playerB.x).toBeCloseTo(5.0, 5);
      expect(playerA.x).toBe(playerB.x);
      expect(stepperA.totalTicks).toBe(stepperB.totalTicks);
    });
  });
});
