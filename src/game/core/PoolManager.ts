export interface PoolEntity {
  id: string;
  generation: number;
  active: boolean;
  reset(): void;
}

/**
 * Prevents callers from configuring a pool large enough to retain an
 * unreasonable number of objects. Entities are still allocated lazily.
 */
export const MAX_POOL_SIZE = 100_000;

export class PoolManager<T extends PoolEntity> {
  private readonly available: T[] = [];
  private readonly activeEntities = new Set<T>();
  private readonly entities = new Set<T>();

  private readonly factory: () => T;
  private readonly maxSize: number;

  constructor(factory: () => T, maxSize: number) {
    if (typeof factory !== "function") {
      throw new TypeError("PoolManager factory must be a function");
    }

    if (!Number.isSafeInteger(maxSize) || maxSize < 0 || maxSize > MAX_POOL_SIZE) {
      throw new RangeError(
        `PoolManager maxSize must be a safe integer between 0 and ${MAX_POOL_SIZE}`,
      );
    }

    this.factory = factory;
    this.maxSize = maxSize;
  }

  spawn(): T | null {
    const entity = this.acquireEntity();

    if (entity === null) {
      return null;
    }

    entity.generation += 1;
    entity.active = true;
    this.activeEntities.add(entity);

    return entity;
  }

  despawn(entity: T): void {
    if (!this.activeEntities.delete(entity)) {
      return;
    }

    if (!this.isPoolEntity(entity)) {
      this.deactivate(entity);
      this.retire(entity);
      return;
    }

    entity.active = false;

    try {
      entity.reset();
    } catch (error) {
      this.retire(entity);
      throw error;
    }

    if (this.isReusable(entity)) {
      this.available.push(entity);
    } else {
      this.retire(entity);
    }
  }

  getActiveCount(): number {
    return this.activeEntities.size;
  }

  private acquireEntity(): T | null {
    while (this.available.length > 0) {
      const entity = this.available.pop()!;

      if (this.isReusable(entity) && entity.generation < Number.MAX_SAFE_INTEGER) {
        return entity;
      }

      this.retire(entity);
    }

    return this.createEntity();
  }

  private createEntity(): T | null {
    if (this.entities.size >= this.maxSize) {
      return null;
    }

    const entity: unknown = this.factory();

    if (
      !this.isPoolEntity(entity) ||
      entity.active ||
      entity.generation >= Number.MAX_SAFE_INTEGER
    ) {
      throw new TypeError(
        "PoolManager factory must return an inactive PoolEntity with an incrementable generation",
      );
    }

    if (this.entities.has(entity as T)) {
      throw new TypeError("PoolManager factory must return a new entity");
    }

    const typedEntity = entity as T;
    this.entities.add(typedEntity);
    return typedEntity;
  }

  private isReusable(entity: unknown): entity is T {
    return this.isPoolEntity(entity) && !entity.active && this.entities.has(entity as T);
  }

  private isPoolEntity(entity: unknown): entity is PoolEntity {
    if (typeof entity !== "object" || entity === null) {
      return false;
    }

    const candidate = entity as Partial<PoolEntity>;

    return (
      typeof candidate.id === "string" &&
      Number.isSafeInteger(candidate.generation) &&
      (candidate.generation ?? -1) >= 0 &&
      typeof candidate.active === "boolean" &&
      typeof candidate.reset === "function"
    );
  }

  private deactivate(entity: unknown): void {
    if (typeof entity !== "object" || entity === null) {
      return;
    }

    try {
      (entity as Partial<PoolEntity>).active = false;
    } catch {
      // A corrupted entity is retired even if its active property is read-only.
    }
  }

  private retire(entity: T): void {
    this.entities.delete(entity);
  }
}
