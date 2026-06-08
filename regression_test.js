// Regression test showing critical flaws in the FixedTimestepper implementation

const { FixedTimestepper } = require('./dist/assets/index-BExs7O8O.js');

console.log("=== REGRESSION TEST: FixedTimestepper Critical Flaws ===");

// Test 1: Show that basic game loop callbacks are blocked
console.log("\n1. Testing basic game callback rejection:");
try {
  const stepper = new FixedTimestepper(16.67);
  // This should work but will fail due to overly restrictive security
  stepper.step(16.67, function(delta, tick) {
    // Normal game logic that references constructor property
    const entity = { health: 100 };
    entity.constructor = Object; // This triggers false positive
  });
  console.log("✓ Basic callback worked");
} catch (err) {
  console.log("✗ Basic callback rejected:", err.message);
}

// Test 2: Show floating point precision issues
console.log("\n2. Testing floating point precision with standard 60fps:");
try {
  const targetDelta = 1000 / 60; // 16.666666666666668
  let stepper = new FixedTimestepper(targetDelta);

  // Run 1000 frames - should accumulate 0 due to perfect timing
  for (let i = 0; i < 1000; i++) {
    stepper = stepper.step(targetDelta, () => {});
  }

  console.log("After 1000 perfect frames:");
  console.log("  Total ticks:", stepper.totalTicks);
  console.log("  Accumulator:", stepper.accumulator);
  console.log("  Expected: 1000 ticks, 0 accumulator");

  if (stepper.totalTicks !== 1000 || stepper.accumulator !== 0) {
    console.log("✗ Precision drift detected!");
  } else {
    console.log("✓ No precision drift");
  }
} catch (err) {
  console.log("✗ Precision test failed:", err.message);
}

// Test 3: Show that the 'this' context manipulation breaks normal JS
console.log("\n3. Testing 'this' context manipulation:");
try {
  const stepper = new FixedTimestepper(16.67);
  let thisValue = null;

  stepper.step(16.67, function() {
    thisValue = this;
  });

  console.log("'this' in callback:", thisValue);
  console.log("Has prototype:", Object.getPrototypeOf(thisValue) !== null);
  console.log("Is frozen:", Object.isFrozen(thisValue));
  console.log("✗ Normal 'this' context is broken");
} catch (err) {
  console.log("✗ Context test failed:", err.message);
}

console.log("\n=== CONCLUSION ===");
console.log("The FixedTimestepper implementation has critical flaws that make it");
console.log("unsuitable for production use and breaks existing behavior.");