export interface FixedTimestepperOptions {
  maxTicksPerFrame?: number;
  maxAccumulatorMs?: number;
}

/**
 * A fixed timestep simulation manager for deterministic gameplay.
 * Following the accumulator pattern, it processes elapsed time (deltaTime)
 * and guarantees a fixed physics/logic tick rate.
 *
 * This class follows immutable design patterns, meaning its state cannot be modified.
 * Calling `step` returns a new instance of `FixedTimestepper` containing the updated state.
 */
export class FixedTimestepper {
  public readonly targetDeltaMs: number;
  public readonly accumulator: number;
  public readonly totalTicks: number;
  public readonly maxTicksPerFrame: number;
  public readonly maxAccumulatorMs: number;
  public readonly timeDropped: number;

  /**
   * Creates an instance of FixedTimestepper.
   */
  constructor(
    targetDeltaMs: number,
    accumulator = 0,
    totalTicks = 0,
    options?: FixedTimestepperOptions,
    timeDropped = 0
  ) {
    // 1. Validation of targetDeltaMs
    if (
      typeof targetDeltaMs !== "number" ||
      isNaN(targetDeltaMs) ||
      !Number.isFinite(targetDeltaMs) ||
      targetDeltaMs < 0.001 ||
      targetDeltaMs > 1000.0
    ) {
      throw new Error(
        "Target delta must be a finite positive number between 0.001ms and 1000.0ms."
      );
    }
    this.targetDeltaMs = targetDeltaMs;

    // 2. Extract and validate maxTicksPerFrame
    const maxTicks = options?.maxTicksPerFrame ?? 10;
    if (
      typeof maxTicks !== "number" ||
      isNaN(maxTicks) ||
      !Number.isInteger(maxTicks) ||
      maxTicks < 1 ||
      maxTicks > 100
    ) {
      throw new Error(
        "maxTicksPerFrame must be an integer between 1 and 100."
      );
    }
    this.maxTicksPerFrame = maxTicks;

    // 3. Extract and validate maxAccumulatorMs
    const expectedMaxAcc = this.maxTicksPerFrame * this.targetDeltaMs;
    const maxAcc = options?.maxAccumulatorMs ?? expectedMaxAcc;
    if (
      typeof maxAcc !== "number" ||
      isNaN(maxAcc) ||
      !Number.isFinite(maxAcc) ||
      maxAcc <= 0
    ) {
      throw new Error(
        "maxAccumulatorMs must be a finite positive number."
      );
    }

    // Enforce that maxAccumulatorMs is within safe bounds to prevent both starvation and massive DoS catchup
    if (maxAcc < expectedMaxAcc || maxAcc > expectedMaxAcc * 5.0) {
      throw new Error(
        `Invalid maxAccumulatorMs: must be between maxTicksPerFrame * targetDeltaMs (${expectedMaxAcc}ms) and 5x that value (${expectedMaxAcc * 5.0}ms) to prevent starvation and sustained catch-up rates.`
      );
    }
    this.maxAccumulatorMs = maxAcc;

    // 4. Validate accumulator (throws on data loss / invalid save state)
    if (
      typeof accumulator !== "number" ||
      isNaN(accumulator) ||
      !Number.isFinite(accumulator) ||
      accumulator < 0
    ) {
      throw new Error(
        "Accumulator must be a finite non-negative number."
      );
    }
    if (accumulator > this.maxAccumulatorMs) {
      throw new Error(
        "Accumulator exceeds maximum configured accumulator size (silent data loss prevention)."
      );
    }
    this.accumulator = accumulator;

    // 5. Validate totalTicks (prevent safe integer overflow)
    if (
      typeof totalTicks !== "number" ||
      isNaN(totalTicks) ||
      totalTicks < 0 ||
      !Number.isInteger(totalTicks) ||
      totalTicks >= Number.MAX_SAFE_INTEGER
    ) {
      throw new Error(
        "Total ticks must be a non-negative integer below MAX_SAFE_INTEGER."
      );
    }
    this.totalTicks = totalTicks;

    // 6. Validate timeDropped
    if (
      typeof timeDropped !== "number" ||
      isNaN(timeDropped) ||
      timeDropped < 0 ||
      !Number.isFinite(timeDropped)
    ) {
      throw new Error(
        "timeDropped must be a finite non-negative number."
      );
    }
    this.timeDropped = timeDropped;
  }

  /**
   * Advances the simulation by the given elapsed time.
   * Runs the tickCallback as many times as necessary (up to maxTicksPerFrame) to catch up.
   * Returns a new FixedTimestepper instance containing the updated accumulator and tick count.
   */
  public step(
    deltaTime: number,
    tickCallback: (fixedDelta: number, tickCount: number) => void
  ): FixedTimestepper {
    if (
      typeof deltaTime !== "number" ||
      isNaN(deltaTime) ||
      deltaTime < 0 ||
      !Number.isFinite(deltaTime)
    ) {
      throw new Error("Delta time must be a finite non-negative number.");
    }

    if (typeof tickCallback !== "function") {
      throw new Error("Callback must be a function.");
    }

    let acc = this.accumulator + deltaTime;
    const maxAcc = this.maxAccumulatorMs;
    const dropped = Math.max(0, acc - maxAcc);
    acc = Math.min(acc, maxAcc);

    let ticks = 0;
    const maxTicks = this.maxTicksPerFrame;
    const EPSILON = 1e-4;

    while (acc >= this.targetDeltaMs - EPSILON && ticks < maxTicks) {
      const currentTick = this.totalTicks + ticks + 1;
      if (currentTick >= Number.MAX_SAFE_INTEGER) {
        throw new Error(
          "Tick count exceeded maximum safe integer limit."
        );
      }
      tickCallback(this.targetDeltaMs, currentTick);
      acc -= this.targetDeltaMs;
      ticks++;
    }

    if (acc < 0) {
      acc = 0;
    }

    return new FixedTimestepper(
      this.targetDeltaMs,
      acc,
      this.totalTicks + ticks,
      {
        maxTicksPerFrame: this.maxTicksPerFrame,
        maxAccumulatorMs: this.maxAccumulatorMs
      },
      dropped
    );
  }
}
