import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  MAX_POOL_SIZE,
  PoolManager,
  type PoolEntity,
} from "../../../src/game/core/PoolManager.ts";

class MockEntity implements PoolEntity {
  id: string;
  generation = 0;
  active = false;
  resetCalls = 0;

  constructor(id: string) {
    this.id = id;
  }

  reset(): void {
    this.resetCalls += 1;
  }
}

describe("PoolManager", () => {
  it("supports the spawn and despawn lifecycle while reusing objects", () => {
    let factoryCalls = 0;
    const pool = new PoolManager(
      () => new MockEntity(`entity-${factoryCalls++}`),
      1,
    );

    const entity = pool.spawn();

    assert.ok(entity);
    assert.equal(entity.active, true);
    assert.equal(pool.getActiveCount(), 1);

    pool.despawn(entity);

    assert.equal(entity.active, false);
    assert.equal(entity.resetCalls, 1);
    assert.equal(pool.getActiveCount(), 0);

    assert.equal(pool.spawn(), entity);
    assert.equal(factoryCalls, 1);
  });

  it("increments the generation whenever an entity is spawned", () => {
    const pool = new PoolManager(() => new MockEntity("reusable"), 1);

    const firstSpawn = pool.spawn();
    assert.ok(firstSpawn);
    const staleGeneration = firstSpawn.generation;

    pool.despawn(firstSpawn);
    const secondSpawn = pool.spawn();

    assert.ok(secondSpawn);
    assert.equal(secondSpawn, firstSpawn);
    assert.equal(secondSpawn.generation, staleGeneration + 1);
    assert.notEqual(secondSpawn.generation, staleGeneration);
  });

  it("returns null when the pool is exhausted", () => {
    let factoryCalls = 0;
    const pool = new PoolManager(
      () => new MockEntity(`entity-${factoryCalls++}`),
      2,
    );

    assert.ok(pool.spawn());
    assert.ok(pool.spawn());
    assert.equal(pool.spawn(), null);
    assert.equal(pool.getActiveCount(), 2);
    assert.equal(factoryCalls, 2);
  });

  it("resets an entity once per completed despawn", () => {
    const pool = new PoolManager(() => new MockEntity("reusable"), 1);

    const entity = pool.spawn();
    assert.ok(entity);
    pool.despawn(entity);
    pool.despawn(entity);

    assert.equal(entity.resetCalls, 1);

    const reused = pool.spawn();
    assert.ok(reused);
    pool.despawn(reused);

    assert.equal(entity.resetCalls, 2);
  });

  it("validates constructor inputs and caps retained pool capacity", () => {
    const invalidFactory = null as unknown as () => MockEntity;

    assert.throws(() => new PoolManager(invalidFactory, 1), TypeError);

    for (const size of [-1, 1.5, Number.MAX_SAFE_INTEGER, MAX_POOL_SIZE + 1]) {
      assert.throws(
        () => new PoolManager(() => new MockEntity("entity"), size),
        RangeError,
      );
    }

    const emptyPool = new PoolManager(() => new MockEntity("entity"), 0);
    assert.equal(emptyPool.spawn(), null);
  });

  it("rejects malformed factory return values", () => {
    const malformedEntities: unknown[] = [
      null,
      {},
      { id: "entity", generation: 0, active: false },
      { id: "entity", generation: -1, active: false, reset() {} },
      { id: "entity", generation: 0, active: "false", reset() {} },
      { id: 1, generation: 0, active: false, reset() {} },
      {
        id: "entity",
        generation: Number.MAX_SAFE_INTEGER,
        active: false,
        reset() {},
      },
    ];

    for (const malformed of malformedEntities) {
      const pool = new PoolManager(
        (() => malformed) as unknown as () => MockEntity,
        1,
      );
      assert.throws(() => pool.spawn(), TypeError);
      assert.equal(pool.getActiveCount(), 0);
    }
  });

  it("does not call reset on foreign or corrupted entities", () => {
    const pool = new PoolManager(() => new MockEntity("owned"), 1);
    const foreign = {
      id: "foreign",
      generation: 0,
      active: true,
    } as unknown as MockEntity;

    assert.doesNotThrow(() => pool.despawn(foreign));

    const entity = pool.spawn();
    assert.ok(entity);
    entity.reset = undefined as unknown as () => void;

    assert.doesNotThrow(() => pool.despawn(entity));
    assert.equal(entity.active, false);
    assert.equal(pool.getActiveCount(), 0);

    const replacement = pool.spawn();
    assert.ok(replacement);
    assert.notEqual(replacement, entity);
  });

  it("keeps retained storage bounded during long-running reuse", () => {
    let factoryCalls = 0;
    const pool = new PoolManager(
      () => new MockEntity(`entity-${factoryCalls++}`),
      1,
    );

    for (let index = 0; index < 10_000; index += 1) {
      const entity = pool.spawn();
      assert.ok(entity);
      pool.despawn(entity);
    }

    assert.equal(factoryCalls, 1);
    assert.equal(pool.getActiveCount(), 0);
  });

  it("retires an entity before its generation counter can overflow", () => {
    let factoryCalls = 0;
    const pool = new PoolManager(() => {
      const entity = new MockEntity(`entity-${factoryCalls++}`);
      if (factoryCalls === 1) {
        entity.generation = Number.MAX_SAFE_INTEGER - 1;
      }
      return entity;
    }, 1);

    const exhaustedEntity = pool.spawn();
    assert.ok(exhaustedEntity);
    assert.equal(exhaustedEntity.generation, Number.MAX_SAFE_INTEGER);

    pool.despawn(exhaustedEntity);
    const replacement = pool.spawn();

    assert.ok(replacement);
    assert.notEqual(replacement, exhaustedEntity);
    assert.equal(replacement.generation, 1);
    assert.equal(factoryCalls, 2);
  });
});
