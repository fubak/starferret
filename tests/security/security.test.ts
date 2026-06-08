import { describe, it, expect } from "vitest";
import { FixedTimestepper } from "../../src/game/core/FixedTimestepper";

describe("FixedTimestepper Security Vulnerabilities", () => {
  describe("Code Injection Vulnerabilities", () => {
    it("should reject Function constructor callbacks", () => {
      const stepper = new FixedTimestepper(16);
      // Try to bypass static analysis with Function constructor
      const maliciousCallback = new Function('d', 'c', 'return process.env');

      expect(() => stepper.step(16, maliciousCallback as unknown as (fixedDelta: number, tickCount: number) => void)).toThrow(
        "Callback contains unsafe references or operations."
      );
    });

    it("should detect and block eval usage in callbacks", () => {
      const stepper = new FixedTimestepper(16);
      const evalCallback = (d: number, c: number) => {
        eval("console.log('injected')");
      };

      expect(() => stepper.step(16, evalCallback)).toThrow(
        "Callback contains unsafe references or operations."
      );
    });

    it("should block process access attempts", () => {
      const stepper = new FixedTimestepper(16);
      const processCallback = (d: number, c: number) => {
        const env = process.env;
      };

      expect(() => stepper.step(16, processCallback)).toThrow(
        "Callback contains unsafe references or operations."
      );
    });

    it("should block globalThis access attempts", () => {
      const stepper = new FixedTimestepper(16);
      const globalCallback = (d: number, c: number) => {
        const gt = globalThis;
      };

      expect(() => stepper.step(16, globalCallback)).toThrow(
        "Callback contains unsafe references or operations."
      );
    });
  });

  describe("Prototype Pollution Protection", () => {
    it("should execute callbacks in prototype-less context", () => {
      const stepper = new FixedTimestepper(16);
      let capturedThis: any = null;

      const callback = function(this: any, d: number, c: number) {
        capturedThis = this;
      };

      stepper.step(16, callback);

      expect(capturedThis).not.toBeNull();
      expect(Object.getPrototypeOf(capturedThis)).toBeNull();
      expect(Object.isFrozen(capturedThis)).toBe(true);
    });

    it("should prevent prototype pollution attempts", () => {
      const stepper = new FixedTimestepper(16);
      const pollutionCallback = (d: number, c: number) => {
        (Object.prototype as any).__proto__.polluted = 'test';
      };

      expect(() => stepper.step(16, pollutionCallback)).toThrow(
        "Callback contains unsafe references or operations."
      );
    });
  });

  describe("Error Information Disclosure", () => {
    it("should prevent sensitive error information leakage", () => {
      const stepper = new FixedTimestepper(16);
      const errorCallback = (d: number, c: number) => {
        throw new Error("Sensitive database password: admin123");
      };

      expect(() => stepper.step(16, errorCallback)).toThrow(
        "An error occurred during simulation tick execution."
      );

      try {
        stepper.step(16, errorCallback);
      } catch (err: any) {
        expect(err.message).not.toContain("database");
        expect(err.message).not.toContain("admin123");
        expect(err.cause).toBeUndefined();
        expect(err.stack).toBe("SimulationError: An error occurred during simulation tick execution.");
      }
    });
  });

  describe("Resource Exhaustion Protection", () => {
    it("should cap excessive accumulator to prevent DoS", () => {
      const stepper = new FixedTimestepper(1, 0, 0, { maxTicksPerFrame: 10 });
      const callback = () => {};

      // Attempt to cause 1 billion ticks with massive deltaTime
      const result = stepper.step(1_000_000_000, callback);

      expect(result.totalTicks).toBe(10); // Should be capped
      expect(result.timeDropped).toBeGreaterThan(0);
    });
  });
});