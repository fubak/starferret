import { FixedTimestepper } from "./src/game/core/FixedTimestepper";

console.log("=== Advanced Security Testing ===\n");

// Test 1: Can we bypass validation using string templates?
try {
  const stepper = new FixedTimestepper(16);
  const str = 'process';
  const templateCallback = (d: number, c: number) => {
    // Use template literal to construct the banned word
    const env = globalThis[`${str.slice(0, 4)}ess`];
    return env;
  };

  stepper.step(16, templateCallback);
  console.log("❌ VULNERABILITY: Template literal bypass worked");
} catch (e) {
  console.log("✅ Template literal attack blocked:", (e as Error).message);
}

// Test 2: Can we access globals through array indexing?
try {
  const stepper = new FixedTimestepper(16);
  const indexCallback = (d: number, c: number) => {
    const keys = ['p', 'r', 'o', 'c', 'e', 's', 's'];
    const key = keys.join('');
    return globalThis[key];
  };

  stepper.step(16, indexCallback);
  console.log("❌ VULNERABILITY: Array indexing bypass worked");
} catch (e) {
  console.log("✅ Array indexing attack blocked:", (e as Error).message);
}

// Test 3: Can we use computed property access?
try {
  const stepper = new FixedTimestepper(16);
  const computedCallback = (d: number, c: number) => {
    const chars = [112, 114, 111, 99, 101, 115, 115]; // "process" as char codes
    const key = String.fromCharCode(...chars);
    return globalThis[key];
  };

  stepper.step(16, computedCallback);
  console.log("❌ VULNERABILITY: Computed property access bypass worked");
} catch (e) {
  console.log("✅ Computed property access blocked:", (e as Error).message);
}

// Test 4: Test if large deltaTime causes resource exhaustion
console.log("\n=== Resource Exhaustion Tests ===");

try {
  const stepper = new FixedTimestepper(0.1, 0, 0, { maxTicksPerFrame: 5 });
  let callCount = 0;

  const countCallback = () => {
    callCount++;
  };

  // Try to cause 10 million ticks
  const start = Date.now();
  const result = stepper.step(1000000, countCallback);
  const duration = Date.now() - start;

  if (callCount > 5) {
    console.log(`❌ POTENTIAL DoS: ${callCount} callbacks executed in ${duration}ms`);
  } else {
    console.log(`✅ DoS protection working: ${callCount} callbacks executed, ${result.timeDropped}ms dropped`);
  }
} catch (e) {
  console.log("✅ Resource exhaustion blocked:", (e as Error).message);
}

// Test 5: Test if we can cause integer overflow
try {
  const stepper = new FixedTimestepper(1, 0, Number.MAX_SAFE_INTEGER - 1);
  const callback = () => {};

  stepper.step(2, callback);
  console.log("❌ VULNERABILITY: Integer overflow not prevented");
} catch (e) {
  console.log("✅ Integer overflow prevented:", (e as Error).message);
}

console.log("\n=== Security Testing Complete ===");