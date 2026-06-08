import { describe, it, expect } from "vitest";
import { SeededRNG } from "../../../src/game/core/SeededRNG";

describe("SeededRNG", () => {
  it("should generate identical sequences for the same seed", () => {
    const seed = 12345;
    const rng1 = new SeededRNG(seed);
    const rng2 = new SeededRNG(seed);

    const seq1 = Array.from({ length: 100 }, () => rng1.random());
    const seq2 = Array.from({ length: 100 }, () => rng2.random());

    expect(seq1).toEqual(seq2);
  });

  it("should generate different sequences for different seeds", () => {
    const rng1 = new SeededRNG(12345);
    const rng2 = new SeededRNG(67890);

    const seq1 = Array.from({ length: 100 }, () => rng1.random());
    const seq2 = Array.from({ length: 100 }, () => rng2.random());

    expect(seq1).not.toEqual(seq2);
  });

  it("should restrict random() outputs to the [0, 1) range", () => {
    const rng = new SeededRNG(42);
    for (let i = 0; i < 1000; i++) {
      const val = rng.random();
      expect(val).toBeGreaterThanOrEqual(0);
      expect(val).toBeLessThan(1);
    }
  });

  it("should restrict randomFloat() outputs to the [min, max) range", () => {
    const rng = new SeededRNG(101);
    const min = 5.5;
    const max = 10.5;
    for (let i = 0; i < 1000; i++) {
      const val = rng.randomFloat(min, max);
      expect(val).toBeGreaterThanOrEqual(min);
      expect(val).toBeLessThan(max);
    }
  });

  it("should restrict randomInt() outputs to the [min, max] range (inclusive)", () => {
    const rng = new SeededRNG(202);
    const min = -5;
    const max = 5;
    const counts = new Map<number, number>();

    for (let i = 0; i < 2000; i++) {
      const val = rng.randomInt(min, max);
      expect(Number.isInteger(val)).toBe(true);
      expect(val).toBeGreaterThanOrEqual(min);
      expect(val).toBeLessThanOrEqual(max);
      counts.set(val, (counts.get(val) || 0) + 1);
    }

    // Verify all possible outcomes in the range are covered (statistical test)
    for (let i = min; i <= max; i++) {
      expect(counts.get(i)).toBeGreaterThan(0);
    }
  });

  it("should throw an error for invalid ranges in randomInt and randomFloat", () => {
    const rng = new SeededRNG(303);
    expect(() => rng.randomInt(10, 5)).toThrow("min cannot be greater than max");
    expect(() => rng.randomFloat(10.5, 5.5)).toThrow("min cannot be greater than max");
  });

  it("should select a random choice from an array", () => {
    const rng = new SeededRNG(404);
    const choices = ["apple", "banana", "cherry", "date"];
    const counts = new Map<string, number>();

    for (let i = 0; i < 1000; i++) {
      const choice = rng.randomChoice(choices);
      expect(choices).toContain(choice);
      counts.set(choice, (counts.get(choice) || 0) + 1);
    }

    // Verify all choices are selected at least once
    for (const choice of choices) {
      expect(counts.get(choice)).toBeGreaterThan(0);
    }
  });

  it("should throw an error when choosing from an empty array", () => {
    const rng = new SeededRNG(505);
    expect(() => rng.randomChoice([])).toThrow("Cannot make a random choice from an empty array.");
  });

  it("should handle floating point and negative seeds predictably", () => {
    const rng1 = new SeededRNG(123.456);
    const rng2 = new SeededRNG(123);
    const rng3 = new SeededRNG(-123);
    const rng4 = new SeededRNG(123);

    // 123.456 and 123 should produce the same sequence (due to Math.floor)
    const seq1 = Array.from({ length: 10 }, () => rng1.random());
    const seq2 = Array.from({ length: 10 }, () => rng2.random());
    expect(seq1).toEqual(seq2);

    // -123 and 123 should produce the same sequence (due to Math.abs)
    const seq3 = Array.from({ length: 10 }, () => rng3.random());
    const seq4 = Array.from({ length: 10 }, () => rng4.random());
    expect(seq3).toEqual(seq4);
  });
});
