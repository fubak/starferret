export type FSMConfig<T extends string> = {
  states: readonly T[];
  initial: T;
  transitions: Record<T, Record<string, T>>;
  onEnter?: Partial<Record<T, (from: T, to: T) => void>>;
  onExit?: Partial<Record<T, (from: T, to: T) => void>>;
};

function deepFreeze<T>(value: T): T {
  if (value === null || typeof value !== "object") {
    return value;
  }

  Object.freeze(value);

  for (const key of Object.keys(value)) {
    const child = (value as Record<string, unknown>)[key];
    if (child !== null && typeof child === "object" && !Object.isFrozen(child)) {
      deepFreeze(child);
    }
  }

  return value;
}

function copyHandlerMap<T extends string>(
  handlers?: Partial<Record<T, (from: T, to: T) => void>>,
): Readonly<Partial<Record<T, (from: T, to: T) => void>>> {
  if (!handlers) {
    return Object.freeze({});
  }

  return Object.freeze({ ...handlers });
}

function validateConfig<T extends string>(config: FSMConfig<T>): void {
  const stateSet = new Set(config.states);

  if (!stateSet.has(config.initial)) {
    throw new Error(
      `FSM: initial state "${config.initial}" is not in states [${config.states.join(", ")}]`,
    );
  }

  for (const state of config.states) {
    if (!(state in config.transitions)) {
      throw new Error(
        `FSM: missing transition map for state "${state}". Every state must define a transitions entry.`,
      );
    }
  }

  for (const from of Object.keys(config.transitions) as T[]) {
    if (!stateSet.has(from)) {
      throw new Error(
        `FSM: transition source state "${from}" is not in states [${config.states.join(", ")}]`,
      );
    }

    const events = config.transitions[from];
    for (const [event, to] of Object.entries(events) as [string, T][]) {
      if (!stateSet.has(to)) {
        throw new Error(
          `FSM: transition target state "${to}" for event "${event}" from "${from}" is not in states [${config.states.join(", ")}]`,
        );
      }
    }
  }
}

export class FSM<T extends string> {
  private _currentState: T;
  private readonly transitions: Readonly<Record<T, Readonly<Record<string, T>>>>;
  private readonly onEnter: Readonly<Partial<Record<T, (from: T, to: T) => void>>>;
  private readonly onExit: Readonly<Partial<Record<T, (from: T, to: T) => void>>>;

  constructor(config: FSMConfig<T>) {
    validateConfig(config);

    this._currentState = config.initial;
    this.transitions = deepFreeze(structuredClone(config.transitions));
    this.onEnter = copyHandlerMap(config.onEnter);
    this.onExit = copyHandlerMap(config.onExit);
  }

  get currentState(): T {
    return this._currentState;
  }

  canTrigger(event: string): boolean {
    const from = this._currentState;
    const events = this.transitions[from];
    return event in events;
  }

  trigger(event: string): boolean {
    const from = this._currentState;
    const events = this.transitions[from];
    const to = events[event];

    if (to === undefined) {
      return false;
    }

    try {
      this.onExit[from]?.(from, to);
    } catch {
      return false;
    }

    this._currentState = to;

    try {
      this.onEnter[to]?.(from, to);
    } catch {
      this._currentState = from;
      return false;
    }

    return true;
  }
}