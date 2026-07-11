import { FixedTimestepper, FixedTimestepperValidationError, SimulationError } from './src/game/core/FixedTimestepper';

// Test edge cases to find potential issues

console.log("Testing Fixed Timestep System edge cases...\n");

try {
  // 1. Test very small deltaTime values
  console.log("1. Testing very small deltaTime values:");
  const stepper1 = new FixedTimestepper(16.666667);
  const callback1 = (delta: number, tick: number) => {
    console.log(`  Tick ${tick}: delta=${delta}`);
  };

  let result = stepper1.step(0.000001, callback1);
  console.log(`  Result: accumulator=${result.accumulator}, ticks=${result.totalTicks}\n`);

  // 2. Test floating point precision with 60fps
  console.log("2. Testing 60fps precision over many frames:");
  const dt = 1000 / 60; // 16.666666666666668
  let stepper2 = new FixedTimestepper(dt);
  let tickCount = 0;
  const callback2 = () => { tickCount++; };

  for (let i = 0; i < 1000; i++) {
    stepper2 = stepper2.step(dt, callback2);
  }
  console.log(`  After 1000 frames: accumulator=${stepper2.accumulator}, ticks=${tickCount}\n`);

  // 3. Test maxTicksPerFrame limit behavior
  console.log("3. Testing maxTicksPerFrame limit with large deltaTime:");
  const stepper3 = new FixedTimestepper(1, 0, 0, { maxTicksPerFrame: 5 });
  let tickCount3 = 0;
  const callback3 = () => { tickCount3++; };

  const result3 = stepper3.step(100, callback3);
  console.log(`  Large deltaTime (100ms): ticks executed=${tickCount3}, accumulator=${result3.accumulator}, timeDropped=${result3.timeDropped}\n`);

  // 4. Test nanosecond conversion accuracy
  console.log("4. Testing nanosecond conversion accuracy:");
  const stepper4 = new FixedTimestepper(16.66666667);
  const result4 = stepper4.step(16.66666667, () => {});
  console.log(`  Expected 1 tick, got ${result4.totalTicks} ticks, accumulator=${result4.accumulator}\n`);

  // 5. Test accumulator behavior with non-integer nanosecond conversion
  console.log("5. Testing accumulator with fractional nanosecond conversion:");
  const stepper5 = new FixedTimestepper(10.333333);
  let result5 = stepper5;
  for (let i = 0; i < 10; i++) {
    result5 = result5.step(5.166666, () => {});
  }
  console.log(`  After 10 steps of 5.166666ms: accumulator=${result5.accumulator}, ticks=${result5.totalTicks}\n`);

  console.log("All edge case tests completed successfully!");

} catch (error) {
  console.error("Error during edge case testing:", error);
}