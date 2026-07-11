import { FixedTimestepper } from './src/game/core/FixedTimestepper';

console.log("Testing determinism and correctness...\n");

// Test 1: Frame rate independence - different deltaTime patterns should yield same results
console.log("Test 1: Frame rate independence");
let stepper1a = new FixedTimestepper(16);
let stepper1b = new FixedTimestepper(16);

// Scenario A: Consistent 16ms frames (perfect timing)
for (let i = 0; i < 10; i++) {
  stepper1a = stepper1a.step(16, () => {});
}

// Scenario B: Varying frame times that sum to same total
stepper1b = stepper1b.step(32, () => {}); // 2 ticks
stepper1b = stepper1b.step(8, () => {});  // 0 ticks
stepper1b = stepper1b.step(24, () => {}); // 1 tick
stepper1b = stepper1b.step(8, () => {});  // 0 ticks
stepper1b = stepper1b.step(8, () => {});  // 1 tick
stepper1b = stepper1b.step(80, () => {}); // 5 ticks (total)

console.log(`  Consistent timing: ticks=${stepper1a.totalTicks}, accumulator=${stepper1a.accumulator}`);
console.log(`  Variable timing: ticks=${stepper1b.totalTicks}, accumulator=${stepper1b.accumulator}`);

// Both should have processed same amount of time (160ms) with 16ms timesteps = 10 ticks
const expectedTicks = Math.floor(160 / 16);
console.log(`  Expected ticks: ${expectedTicks}`);
console.log(`  Match: ${stepper1a.totalTicks === expectedTicks && stepper1b.totalTicks === expectedTicks}\n`);

// Test 2: Very high/low deltaTime handling
console.log("Test 2: Extreme deltaTime handling");
const stepper2 = new FixedTimestepper(16, 0, 0, { maxTicksPerFrame: 3 });

// Very high deltaTime - should be capped
let ticksExecuted = 0;
const result2a = stepper2.step(1000, () => { ticksExecuted++; });
console.log(`  High deltaTime (1000ms): executed=${ticksExecuted} ticks, dropped=${result2a.timeDropped}ms`);
console.log(`  Should execute max 3 ticks and drop excess time: ${ticksExecuted === 3 && result2a.timeDropped > 0}\n`);

// Test 3: Accumulator precision over many small steps
console.log("Test 3: Accumulator precision with small increments");
let stepper3 = new FixedTimestepper(100); // 100ms timestep
let totalTime = 0;

// Add 1ms 1000 times (should equal 1000ms = 10 ticks exactly)
for (let i = 0; i < 1000; i++) {
  stepper3 = stepper3.step(1, () => {});
  totalTime += 1;
}

console.log(`  Total time added: ${totalTime}ms`);
console.log(`  Ticks executed: ${stepper3.totalTicks} (expected: 10)`);
console.log(`  Accumulator: ${stepper3.accumulator}ms (expected: 0)`);
console.log(`  Precision maintained: ${stepper3.totalTicks === 10 && Math.abs(stepper3.accumulator) < 0.001}\n`);

// Test 4: Callback execution order and parameters
console.log("Test 4: Callback execution order and parameters");
const stepper4 = new FixedTimestepper(10);
const callResults: Array<{delta: number, tick: number}> = [];

stepper4.step(35, (delta, tick) => {
  callResults.push({ delta, tick });
});

console.log("  Callback invocations:");
callResults.forEach((result, index) => {
  console.log(`    Call ${index + 1}: delta=${result.delta}, tick=${result.tick}`);
});

// Should have 3 calls with delta=10 and tick=1,2,3
const correctOrder = callResults.length === 3 &&
                    callResults.every((r, i) => r.delta === 10 && r.tick === i + 1);
console.log(`  Correct order and parameters: ${correctOrder}\n`);

console.log("Determinism tests completed!");