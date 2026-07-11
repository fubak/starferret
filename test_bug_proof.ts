import { FixedTimestepper } from './src/game/core/FixedTimestepper';

console.log("Demonstrating the critical bug in accumulator handling...\n");

// The bug: when maxAccumulatorMs = maxTicksPerFrame * targetDeltaMs,
// the system cannot handle situations where we need to process fewer than maxTicksPerFrame
// but still maintain proper accumulator state

console.log("Bug demonstration:");
console.log("Setting up: targetDeltaMs=10, maxTicksPerFrame=5, maxAccumulatorMs=50");

const stepper1 = new FixedTimestepper(10, 0, 0, { maxTicksPerFrame: 5 });

console.log("\nScenario: Start with accumulator=35, add deltaTime=10");
console.log("Expected: accumulator should become 45 (35+10), no ticks should execute");
console.log("Reason: 45 < 50 (targetDeltaMs), so no tick should fire yet");

const stepper2 = new FixedTimestepper(10, 35, 0, { maxTicksPerFrame: 5 });
const result = stepper2.step(10, () => console.log("  UNEXPECTED: Tick executed!"));

console.log(`\nActual result:`);
console.log(`  accumulator: ${result.accumulator} (expected: 45)`);
console.log(`  totalTicks: ${result.totalTicks} (expected: 0)`);
console.log(`  timeDropped: ${result.timeDropped} (expected: 0)`);

const bugExists = result.accumulator !== 45 || result.totalTicks !== 0 || result.timeDropped !== 0;

if (bugExists) {
  console.log(`\n❌ BUG CONFIRMED: Accumulator logic is incorrect!`);
} else {
  console.log(`\n✅ No bug found in this case.`);
}

// Let's test the boundary case more precisely
console.log("\n" + "=".repeat(60));
console.log("Testing exact boundary conditions:");

console.log("\nTest: accumulator=40, deltaTime=5, should result in accumulator=45, 0 ticks");
const stepper3 = new FixedTimestepper(10, 40, 0, { maxTicksPerFrame: 5 });
const result2 = stepper3.step(5, () => console.log("  WRONG: Tick fired!"));
console.log(`Result: accumulator=${result2.accumulator}, ticks=${result2.totalTicks}, dropped=${result2.timeDropped}`);

console.log("\nTest: accumulator=40, deltaTime=10, should result in accumulator=0, 1 tick");
const stepper4 = new FixedTimestepper(10, 40, 0, { maxTicksPerFrame: 5 });
let tickCount = 0;
const result3 = stepper4.step(10, () => { tickCount++; });
console.log(`Result: accumulator=${result3.accumulator}, ticks=${result3.totalTicks}, dropped=${result3.timeDropped}, executed=${tickCount}`);

console.log("\nTest: accumulator=40, deltaTime=15, should result in accumulator=5, 1 tick");
const stepper5 = new FixedTimestepper(10, 40, 0, { maxTicksPerFrame: 5 });
let tickCount2 = 0;
const result4 = stepper5.step(15, () => { tickCount2++; });
console.log(`Result: accumulator=${result4.accumulator}, ticks=${result4.totalTicks}, dropped=${result4.timeDropped}, executed=${tickCount2}`);