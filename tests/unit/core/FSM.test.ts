import { describe, expect, it, vi } from "vitest";
import { FSM } from "../../../src/game/core/FSM";

type EnemyState = "idle" | "patrol" | "charge" | "retreat" | "dead";

const enemyConfig = {
  states: ["idle", "patrol", "charge", "retreat", "dead"] as const,
  initial: "idle" as EnemyState,
  transitions: {
    idle: { detect: "patrol", die: "dead" },
    patrol: { spot: "charge", flee: "retreat", die: "dead" },
    charge: { miss: "retreat", hit: "patrol", die: "dead" },
    retreat: { recover: "patrol", die: "dead" },
    dead: {},
  } satisfies Record<EnemyState, Record<string, EnemyState>>,
};

describe("FSM", () => {
  it("starts in the initial state", () => {
    const fsm = new FSM(enemyConfig);
    expect(fsm.currentState).toBe("idle");
  });

  it("performs valid state transitions", () => {
    const fsm = new FSM(enemyConfig);

    expect(fsm.trigger("detect")).toBe(true);
    expect(fsm.currentState).toBe("patrol");

    expect(fsm.trigger("spot")).toBe(true);
    expect(fsm.currentState).toBe("charge");

    expect(fsm.trigger("hit")).toBe(true);
    expect(fsm.currentState).toBe("patrol");
  });

  it("rejects invalid transitions", () => {
    const fsm = new FSM(enemyConfig);

    expect(fsm.trigger("spot")).toBe(false);
    expect(fsm.currentState).toBe("idle");

    fsm.trigger("detect");
    expect(fsm.trigger("recover")).toBe(false);
    expect(fsm.currentState).toBe("patrol");
  });

  it("calls exit before enter with correct from/to arguments", () => {
    const calls: string[] = [];
    const onExit = vi.fn((from: EnemyState, to: EnemyState) => {
      calls.push(`exit:${from}->${to}`);
    });
    const onEnter = vi.fn((from: EnemyState, to: EnemyState) => {
      calls.push(`enter:${from}->${to}`);
    });

    const fsm = new FSM({
      ...enemyConfig,
      onExit: { idle: onExit, patrol: onExit },
      onEnter: { patrol: onEnter, charge: onEnter },
    });

    fsm.trigger("detect");

    expect(onExit).toHaveBeenCalledOnce();
    expect(onExit).toHaveBeenCalledWith("idle", "patrol");
    expect(onEnter).toHaveBeenCalledOnce();
    expect(onEnter).toHaveBeenCalledWith("idle", "patrol");
    expect(calls).toEqual(["exit:idle->patrol", "enter:idle->patrol"]);
  });

  it("commits the state change between exit and enter handlers", () => {
    let stateDuringExit: EnemyState | undefined;
    let stateDuringEnter: EnemyState | undefined;

    const fsm = new FSM({
      ...enemyConfig,
      onExit: {
        idle: () => {
          stateDuringExit = fsm.currentState;
        },
      },
      onEnter: {
        patrol: () => {
          stateDuringEnter = fsm.currentState;
        },
      },
    });

    fsm.trigger("detect");

    expect(stateDuringExit).toBe("idle");
    expect(stateDuringEnter).toBe("patrol");
    expect(fsm.currentState).toBe("patrol");
  });

  it("does not call handlers when transition is rejected", () => {
    const onExit = vi.fn();
    const onEnter = vi.fn();

    const fsm = new FSM({
      ...enemyConfig,
      onExit: { idle: onExit },
      onEnter: { patrol: onEnter },
    });

    expect(fsm.trigger("spot")).toBe(false);
    expect(onExit).not.toHaveBeenCalled();
    expect(onEnter).not.toHaveBeenCalled();
  });

  it("reports canTrigger accurately", () => {
    const fsm = new FSM(enemyConfig);

    expect(fsm.canTrigger("detect")).toBe(true);
    expect(fsm.canTrigger("spot")).toBe(false);
    expect(fsm.canTrigger("unknown")).toBe(false);

    fsm.trigger("detect");

    expect(fsm.canTrigger("spot")).toBe(true);
    expect(fsm.canTrigger("detect")).toBe(false);
  });

  it("keeps handler maps immutable and isolated from config mutations", () => {
    const onEnter = vi.fn();
    const onExit = vi.fn();
    const onEnterHandlers: Partial<Record<EnemyState, (from: EnemyState, to: EnemyState) => void>> = {
      patrol: onEnter,
    };
    const onExitHandlers: Partial<Record<EnemyState, (from: EnemyState, to: EnemyState) => void>> = {
      idle: onExit,
    };
    const config = {
      ...enemyConfig,
      onEnter: onEnterHandlers,
      onExit: onExitHandlers,
    };

    const fsm = new FSM(config);
    const storedHandlers = (
      fsm as unknown as {
        onEnter: Record<string, (from: EnemyState, to: EnemyState) => void>;
        onExit: Record<string, (from: EnemyState, to: EnemyState) => void>;
      }
    );

    expect(Object.isFrozen(storedHandlers.onEnter)).toBe(true);
    expect(Object.isFrozen(storedHandlers.onExit)).toBe(true);

    const replacedOnEnter = vi.fn();
    const replacedOnExit = vi.fn();
    onEnterHandlers.patrol = replacedOnEnter;
    onExitHandlers.idle = replacedOnExit;
    onEnterHandlers.charge = vi.fn();

    fsm.trigger("detect");

    expect(onExit).toHaveBeenCalledOnce();
    expect(onEnter).toHaveBeenCalledOnce();
    expect(replacedOnEnter).not.toHaveBeenCalled();
    expect(replacedOnExit).not.toHaveBeenCalled();
  });

  it("aborts transition and preserves state when onExit throws", () => {
    const onEnter = vi.fn();
    const fsm = new FSM({
      ...enemyConfig,
      onExit: {
        idle: () => {
          throw new Error("exit failed");
        },
      },
      onEnter: { patrol: onEnter },
    });

    expect(fsm.trigger("detect")).toBe(false);
    expect(fsm.currentState).toBe("idle");
    expect(onEnter).not.toHaveBeenCalled();
  });

  it("rolls back state when onEnter throws", () => {
    const onExit = vi.fn();
    const fsm = new FSM({
      ...enemyConfig,
      onExit: { idle: onExit },
      onEnter: {
        patrol: () => {
          throw new Error("enter failed");
        },
      },
    });

    expect(fsm.trigger("detect")).toBe(false);
    expect(fsm.currentState).toBe("idle");
    expect(onExit).toHaveBeenCalledOnce();
  });

  it("freezes transition tables so runtime mutation fails", () => {
    const config = {
      states: ["a", "b"] as const,
      initial: "a" as "a" | "b",
      transitions: {
        a: { go: "b" },
        b: { back: "a" },
      },
    };

    const fsm = new FSM(config);
    const transitions = (fsm as unknown as { transitions: Record<string, Record<string, string>> })
      .transitions;

    expect(Object.isFrozen(transitions)).toBe(true);
    expect(Object.isFrozen(transitions.a)).toBe(true);

    expect(() => {
      transitions.a.go = "a";
    }).toThrow();
  });

  it("throws clear errors for invalid configuration", () => {
    expect(() =>
      new FSM({
        states: ["a", "b"],
        initial: "c" as "a",
        transitions: { a: {}, b: {} },
      }),
    ).toThrow('FSM: initial state "c" is not in states [a, b]');

    expect(() =>
      new FSM({
        states: ["a", "b"],
        initial: "a",
        transitions: { a: { go: "c" as "a" }, b: {} },
      }),
    ).toThrow('FSM: transition target state "c" for event "go" from "a" is not in states [a, b]');

    expect(() =>
      new FSM({
        states: ["a", "b"],
        initial: "a",
        transitions: { a: {}, b: {}, c: {} } as Record<"a" | "b", Record<string, "a" | "b">>,
      }),
    ).toThrow('FSM: transition source state "c" is not in states [a, b]');

    expect(() =>
      new FSM({
        states: ["a", "b"],
        initial: "a",
        transitions: { a: {} } as Record<"a" | "b", Record<string, "a" | "b">>,
      }),
    ).toThrow('FSM: missing transition map for state "b"');
  });
});