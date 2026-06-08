import { FixedTimestepper } from './src/game/core/FixedTimestepper';

console.log("Testing for critical issue in maxAccumulatorMs validation...\n");

// The issue: the validation forces maxAccumulatorMs to equal maxTicksPerFrame * targetDeltaMs
// This means the accumulator can never exceed the maximum number of ticks that can be processed in one frame
// But this creates a logical contradiction - if accumulator == maxAccumulatorMs,
// and we can process maxTicksPerFrame ticks, then after processing we should have accumulator = 0
// However, this means ANY deltaTime > maxAccumulatorMs will be completely dropped

try {
  console.log("1. Testing accumulator behavior at the limit:");
  const stepper = new FixedTimestepper(10, 0, 0, { maxTicksPerFrame: 5 }); // maxAccumulatorMs = 50
  console.log(`  maxAccumulatorMs: ${stepper.maxAccumulatorMs}`);
  console.log(`  maxTicksPerFrame: ${stepper.maxTicksPerFrame}`);
  console.log(`  targetDeltaMs: ${stepper.targetDeltaMs}\n`);

  // Case 1: deltaTime exactly at limit
  console.log("  Case 1: deltaTime = maxAccumulatorMs (50ms)");
  let result1 = stepper.step(50, () => {});
  console.log(`    Result: ticks=${result1.totalTicks}, accumulator=${result1.accumulator}, dropped=${result1.timeDropped}`);

  // Case 2: deltaTime slightly over limit
  console.log("  Case 2: deltaTime = maxAccumulatorMs + 1 (51ms)");
  let result2 = stepper.step(51, () => {});
  console.log(`    Result: ticks=${result2.totalTicks}, accumulator=${result2.accumulator}, dropped=${result2.timeDropped}`);

  // Case 3: Build up accumulator then add more
  console.log("  Case 3: Accumulator near limit, then add small amount");
  const stepperWithAcc = new FixedTimestepper(10, 45, 0, { maxTicksPerFrame: 5 }); // accumulator = 45, max = 50
  let result3 = stepperWithAcc.step(10, () => {}); // Should cause 5 ticks + 5 excess
  console.log(`    Result: ticks=${result3.totalTicks}, accumulator=${result3.accumulator}, dropped=${result3.timeDropped}\n`);

  console.log("Test completed successfully!");

} catch (error) {
  console.error("Error:", error);
}