// Import the TypeScript source directly for testing
import { FixedTimestepper } from './src/game/core/FixedTimestepper.ts';

console.log('Testing FixedTimestepper security...');

// Test 1: Try to exploit Function constructor
try {
  const stepper = new FixedTimestepper(16);
  const maliciousCallback = new Function('d', 'c', 'return process.env');
  stepper.step(16, maliciousCallback);
  console.log('❌ VULNERABILITY: Function constructor bypassed validation');
  process.exit(1);
} catch (e) {
  console.log('✅ Safe: Function constructor blocked:', e.message);
}

// Test 2: Try prototype pollution through callback context
try {
  const stepper = new FixedTimestepper(16);
  const pollutionCallback = function(d, c) {
    this.__proto__.polluted = 'compromised';
  };
  const result = stepper.step(16, pollutionCallback);
  if (Object.prototype.polluted) {
    console.log('❌ VULNERABILITY: Prototype pollution succeeded');
    process.exit(1);
  } else {
    console.log('✅ Safe: Prototype pollution blocked');
  }
} catch (e) {
  console.log('✅ Safe: Prototype pollution callback rejected:', e.message);
}

// Test 3: Try accessing process environment
try {
  const stepper = new FixedTimestepper(16);
  const processCallback = function(d, c) {
    const env = process.env;
    return env;
  };
  stepper.step(16, processCallback);
  console.log('❌ VULNERABILITY: Process access succeeded');
  process.exit(1);
} catch (e) {
  console.log('✅ Safe: Process access blocked:', e.message);
}

// Test 4: Try a bound function
try {
  const stepper = new FixedTimestepper(16);
  const normalCallback = (d, c) => {};
  const boundCallback = normalCallback.bind(null);
  stepper.step(16, boundCallback);
  console.log('❌ VULNERABILITY: Bound function allowed');
  process.exit(1);
} catch (e) {
  console.log('✅ Safe: Bound function rejected:', e.message);
}

console.log('All security tests passed!');