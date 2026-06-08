/**
 * SeededRNG provides a deterministic, reproducible pseudo-random number generator
 * using a Linear Congruential Generator (LCG) algorithm.
 *
 * Algorithm: X_{n+1} = (a * X_n + c) % m
 * Where:
 * - a = 1664525
 * - c = 1013904223
 * - m = 2^32 (4294967296)
 */
export class SeededRNG {
  private state: number;
  private readonly a = 1664525;
  private readonly c = 1013904223;
  private readonly m = 4294967296; // 2^32

  /**
   * Initializes the generator with a seed value.
   * @param seed The initial seed value.
   */
  constructor(seed: number) {
    // Ensure the seed is an integer and fits within the 32-bit unsigned range
    this.state = Math.abs(Math.floor(seed)) % this.m;
  }

  /**
   * Generates the next pseudo-random number in the range [0, 1).
   * @returns A pseudo-random number between 0 (inclusive) and 1 (exclusive).
   */
  public random(): number {
    this.state = (this.a * this.state + this.c) % this.m;
    return this.state / this.m;
  }

  /**
   * Generates a pseudo-random integer in the range [min, max] (inclusive).
   * @param min The minimum integer value (inclusive).
   * @param max The maximum integer value (inclusive).
   * @returns A pseudo-random integer.
   */
  public randomInt(min: number, max: number): number {
    const minVal = Math.ceil(min);
    const maxVal = Math.floor(max);
    if (minVal > maxVal) {
      throw new Error("min cannot be greater than max");
    }
    return Math.floor(this.random() * (maxVal - minVal + 1)) + minVal;
  }

  /**
   * Generates a pseudo-random float in the range [min, max) (min inclusive, max exclusive).
   * @param min The minimum float value (inclusive).
   * @param max The maximum float value (exclusive).
   * @returns A pseudo-random float.
   */
  public randomFloat(min: number, max: number): number {
    if (min > max) {
      throw new Error("min cannot be greater than max");
    }
    return this.random() * (max - min) + min;
  }

  /**
   * Selects a random element from the provided array.
   * @param array The array to select from.
   * @returns A randomly selected element from the array.
   * @throws Error if the array is empty.
   */
  public randomChoice<T>(array: T[]): T {
    if (array.length === 0) {
      throw new Error("Cannot make a random choice from an empty array.");
    }
    const index = this.randomInt(0, array.length - 1);
    return array[index];
  }
}
