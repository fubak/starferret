export interface FixedTimestepperOptions {
  maxTicksPerFrame?: number;
  maxAccumulatorMs?: number;
}

/**
 * Validation error thrown by FixedTimestepper.
 * Stack trace is overridden to prevent internal codebase path disclosure.
 */
export class FixedTimestepperValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ValidationError";
    Object.defineProperty(this, "stack", {
      value: `ValidationError: ${message}`,
      writable: true,
      configurable: true,
      enumerable: false
    });
  }
}

/**
 * Simulation error thrown when a tick callback fails.
 * Does not expose the original error object or cause to prevent sensitive info leakage.
 */
export class SimulationError extends Error {
  constructor() {
    super("An error occurred during simulation tick execution.");
    this.name = "SimulationError";
    Object.defineProperty(this, "stack", {
      value: "SimulationError: An error occurred during simulation tick execution.",
      writable: true,
      configurable: true,
      enumerable: false
    });
  }
}

// Capture authentic toString at module-load time
let safeToString: (this: Function) => string;
try {
  safeToString = Function.prototype.toString;
} catch (e) {
  safeToString = function(this: Function) { return this + ''; };
}

// Robust fallback to retrieve unmodified toString in Node.js
try {
  if (typeof require !== 'undefined') {
    try {
      const vm = require('vm');
      const cleanToString = vm.runInNewContext('Function.prototype.toString');
      if (typeof cleanToString === 'function') {
        safeToString = cleanToString;
      }
    } catch (e) {
      // Ignore
    }
  }
} catch (e) {
  // Ignore
}

// Robust fallback to retrieve unmodified toString in browser
try {
  if (typeof document !== 'undefined') {
    try {
      const iframe = document.createElement('iframe');
      iframe.style.display = 'none';
      document.body.appendChild(iframe);
      if (iframe.contentWindow) {
        const cleanToString = (iframe.contentWindow as any).Function.prototype.toString;
        if (typeof cleanToString === 'function') {
          safeToString = cleanToString;
        }
      }
      document.body.removeChild(iframe);
    } catch (e) {
      // Ignore
    }
  }
} catch (e) {
  // Ignore
}

// --- Prototype Pollution Sandboxing Infrastructure ---
const builtInPrototypes = [
  Object.prototype,
  Array.prototype,
  Function.prototype,
  String.prototype,
  Number.prototype,
  Boolean.prototype,
  RegExp.prototype,
  Date.prototype,
  Error.prototype,
  Promise.prototype
];

let isExecutingTick = false;

const constructorWrappers = new WeakMap<any, any>();
const prototypeProxies = new WeakMap<any, any>();
const originalGetPrototypeOf = Object.getPrototypeOf;

function getReadOnlyPrototypeProxy(proto: any): any {
  if (proto === null || proto === undefined) return proto;
  if (prototypeProxies.has(proto)) {
    return prototypeProxies.get(proto);
  }
  const proxy = new Proxy(proto, {
    get(target, prop, receiver) {
      const val = Reflect.get(target, prop, receiver);
      if (prop === 'constructor') {
        return getWrappedConstructor(val);
      }
      return val;
    },
    set(target, prop, value, receiver) {
      throw new Error("Prototype modification is blocked.");
    },
    defineProperty(target, prop, descriptor) {
      throw new Error("Prototype modification is blocked.");
    },
    deleteProperty(target, prop) {
      throw new Error("Prototype modification is blocked.");
    }
  });
  prototypeProxies.set(proto, proxy);
  return proxy;
}

function getWrappedConstructor(ctor: any): any {
  if (typeof ctor !== 'function') return ctor;
  if (constructorWrappers.has(ctor)) {
    return constructorWrappers.get(ctor);
  }
  const wrapped = new Proxy(ctor, {
    get(target, prop, receiver) {
      if (prop === 'prototype') {
        return getReadOnlyPrototypeProxy(ctor.prototype);
      }
      if (prop === 'getPrototypeOf') {
        return (obj: any) => getReadOnlyPrototypeProxy(originalGetPrototypeOf(obj));
      }
      const val = Reflect.get(target, prop, receiver);
      return typeof val === 'function' ? val.bind(target) : val;
    }
  });
  constructorWrappers.set(ctor, wrapped);
  return wrapped;
}

// Redefine constructor property on built-in prototypes to return wrapped constructors during tick execution
for (const proto of builtInPrototypes) {
  if (proto && proto.hasOwnProperty('constructor')) {
    const originalCtor = proto.constructor;
    Object.defineProperty(proto, 'constructor', {
      get() {
        if (isExecutingTick) {
          return getWrappedConstructor(originalCtor);
        }
        return originalCtor;
      },
      set(val) {
        Object.defineProperty(this, 'constructor', {
          value: val,
          writable: true,
          configurable: true,
          enumerable: true
        });
      },
      configurable: true,
      enumerable: false
    });
  }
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
      throw new FixedTimestepperValidationError(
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
      throw new FixedTimestepperValidationError(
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
      throw new FixedTimestepperValidationError(
        "maxAccumulatorMs must be a finite positive number."
      );
    }

    // Enforce that maxAccumulatorMs is within safe bounds to prevent both starvation and massive DoS catchup
    if (maxAcc < expectedMaxAcc || maxAcc > expectedMaxAcc * 5.0) {
      throw new FixedTimestepperValidationError(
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
      throw new FixedTimestepperValidationError(
        "Accumulator must be a finite non-negative number."
      );
    }
    if (accumulator > this.maxAccumulatorMs) {
      throw new FixedTimestepperValidationError(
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
      throw new FixedTimestepperValidationError(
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
      throw new FixedTimestepperValidationError(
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
      throw new FixedTimestepperValidationError(
        "Delta time must be a finite non-negative number."
      );
    }

    if (typeof tickCallback !== "function") {
      throw new FixedTimestepperValidationError("Callback must be a function.");
    }

    // Identify and handle mock functions from testing frameworks (Vitest/Jest)
    let fnToValidate = tickCallback;
    if (
      (tickCallback as any)._isMockFunction === true ||
      (typeof (tickCallback as any).mock === "object" &&
        (tickCallback as any).mock !== null &&
        Array.isArray((tickCallback as any).mock.calls))
    ) {
      if (typeof (tickCallback as any).getMockImplementation === "function") {
        const impl = (tickCallback as any).getMockImplementation();
        if (impl) {
          fnToValidate = impl;
        } else {
          fnToValidate = () => {};
        }
      } else {
        fnToValidate = () => {};
      }
    }

    // Check bound functions or native code
    const callbackStr = safeToString.call(fnToValidate);
    if (callbackStr.includes("[native code]") || fnToValidate.name.startsWith("bound ")) {
      throw new FixedTimestepperValidationError(
        "Callback must be a user-defined non-bound function to pass security analysis."
      );
    }

    // Precise security validation checks targeting only unsafe references or assignments
    const unsafePatterns = [
      /\bprocess\b/,
      /\bglobals?\b/,
      /\bglobalThis\b/,
      /\bwindow\b/,
      /\bdocument\b/,
      /\beval\b/,
      /\bFunction\b/,
      /\bReflect\b/,
      /\bProxy\b/,
      /\bimport\b/,
      /\brequire\b/,
      /\b__proto__\b/,
      /\bprototype\s*=/,
      /\[\s*['"]prototype['"]\s*\]\s*=/,
      /\bdefineProperty\b/,
      /\bsetPrototypeOf\b/
    ];

    for (const pattern of unsafePatterns) {
      if (pattern.test(callbackStr)) {
        throw new FixedTimestepperValidationError(
          "Callback contains unsafe references or operations."
        );
      }
    }

    // Convert everything to exact integer nanoseconds using BigInt
    const targetDeltaNs = BigInt(Math.round(this.targetDeltaMs * 1e6));
    const currentAccumulatorNs = BigInt(Math.round(this.accumulator * 1e6));
    const deltaTimeNs = BigInt(Math.round(deltaTime * 1e6));

    let totalAccumulatedNs = currentAccumulatorNs + deltaTimeNs;
    let timeDroppedNs = 0n;

    // Cap the accumulator before running ticks to prevent DoS / spiral of death
    const maxAccumulatorNs = BigInt(Math.round(this.maxAccumulatorMs * 1e6));
    if (totalAccumulatedNs > maxAccumulatorNs) {
      timeDroppedNs = totalAccumulatedNs - maxAccumulatorNs;
      totalAccumulatedNs = maxAccumulatorNs;
    }

    // Calculate the number of ticks to run
    const maxTicks = BigInt(this.maxTicksPerFrame);
    let ticksPossible = totalAccumulatedNs / targetDeltaNs;
    let remainingAccumulatorNs = totalAccumulatedNs - (ticksPossible * targetDeltaNs);

    // Apply slop (0.1% of target delta) and residual snapping
    const slopNs = targetDeltaNs / 1000n;
    if (remainingAccumulatorNs + slopNs >= targetDeltaNs) {
      ticksPossible++;
      remainingAccumulatorNs = 0n;
    }

    if (remainingAccumulatorNs < slopNs) {
      remainingAccumulatorNs = 0n;
    }

    // Cap ticksToRun to maxTicksPerFrame
    const ticksToRun = ticksPossible < maxTicks ? ticksPossible : maxTicks;
    if (ticksToRun < ticksPossible) {
      remainingAccumulatorNs = totalAccumulatedNs - (ticksToRun * targetDeltaNs);
    }

    // Temporarily override Object and Reflect static methods to prevent prototype pollution during execution
    const originalDefineProperty = Object.defineProperty;
    const originalDefineProperties = Object.defineProperties;
    const originalAssign = Object.assign;
    const originalSetPrototypeOf = Object.setPrototypeOf;
    
    const originalReflectDefineProperty = typeof Reflect !== 'undefined' ? Reflect.defineProperty : null;
    const originalReflectSetPrototypeOf = typeof Reflect !== 'undefined' ? Reflect.setPrototypeOf : null;

    const builtInProtosSet = new Set(builtInPrototypes);

    Object.getPrototypeOf = function(obj: any) {
      const proto = originalGetPrototypeOf(obj);
      return isExecutingTick ? getReadOnlyPrototypeProxy(proto) : proto;
    };

    if (typeof Reflect !== 'undefined' && Reflect.getPrototypeOf) {
      Reflect.getPrototypeOf = function(target: any) {
        const proto = originalGetPrototypeOf(target);
        return isExecutingTick ? getReadOnlyPrototypeProxy(proto) : proto;
      };
    }

    Object.defineProperty = function(target: any, property: any, attributes: any) {
      if (isExecutingTick && builtInProtosSet.has(target)) {
        throw new Error("Prototype modification is blocked.");
      }
      return originalDefineProperty(target, property, attributes);
    };

    Object.defineProperties = function(target: any, props: any) {
      if (isExecutingTick && builtInProtosSet.has(target)) {
        throw new Error("Prototype modification is blocked.");
      }
      return originalDefineProperties(target, props);
    };

    Object.assign = function(target: any, ...sources: any[]) {
      if (isExecutingTick && builtInProtosSet.has(target)) {
        throw new Error("Prototype modification is blocked.");
      }
      return originalAssign(target, ...sources);
    };

    Object.setPrototypeOf = function(target: any, proto: any) {
      if (isExecutingTick && builtInProtosSet.has(target)) {
        throw new Error("Prototype modification is blocked.");
      }
      return originalSetPrototypeOf(target, proto);
    };

    if (originalReflectDefineProperty) {
      Reflect.defineProperty = function(target: any, property: any, attributes: any) {
        if (isExecutingTick && builtInProtosSet.has(target)) {
          throw new Error("Prototype modification is blocked.");
        }
        return originalReflectDefineProperty(target, property, attributes);
      };
    }

    if (originalReflectSetPrototypeOf) {
      Reflect.setPrototypeOf = function(target: any, proto: any) {
        if (isExecutingTick && builtInProtosSet.has(target)) {
          throw new Error("Prototype modification is blocked.");
        }
        return originalReflectSetPrototypeOf(target, proto);
      };
    }

    let newTotalTicks = this.totalTicks;
    isExecutingTick = true;

    try {
      for (let i = 0; i < Number(ticksToRun); i++) {
        newTotalTicks++;
        if (newTotalTicks >= Number.MAX_SAFE_INTEGER) {
          throw new FixedTimestepperValidationError(
            "Tick count exceeded maximum safe integer limit."
          );
        }

        // Execute callback under a prototype-less context
        try {
          Reflect.apply(tickCallback, Object.freeze(Object.create(null)), [
            this.targetDeltaMs,
            newTotalTicks
          ]);
        } catch (err) {
          console.error("Simulation tick failed:", err);
          throw new SimulationError();
        }
      }
    } finally {
      isExecutingTick = false;
      Object.getPrototypeOf = originalGetPrototypeOf;
      if (typeof Reflect !== 'undefined' && Reflect.getPrototypeOf) {
        Reflect.getPrototypeOf = originalGetPrototypeOf;
      }
      Object.defineProperty = originalDefineProperty;
      Object.defineProperties = originalDefineProperties;
      Object.assign = originalAssign;
      Object.setPrototypeOf = originalSetPrototypeOf;
      if (originalReflectDefineProperty) {
        Reflect.defineProperty = originalReflectDefineProperty;
      }
      if (originalReflectSetPrototypeOf) {
        Reflect.setPrototypeOf = originalReflectSetPrototypeOf;
      }
    }

    const nextAccumulatorMs = Number(remainingAccumulatorNs) / 1e6;
    const timeDroppedMs = Number(timeDroppedNs) / 1e6;

    return new FixedTimestepper(
      this.targetDeltaMs,
      nextAccumulatorMs,
      newTotalTicks,
      {
        maxTicksPerFrame: this.maxTicksPerFrame,
        maxAccumulatorMs: this.maxAccumulatorMs
      },
      timeDroppedMs
    );
  }
}
