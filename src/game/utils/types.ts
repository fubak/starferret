export type DamageSource = "player" | "enemy";

export interface FireConfig {
  readonly x: number;
  readonly y: number;
  readonly angle: number;
  readonly speed: number;
  readonly lifetime: number;
  readonly damage: number;
}

export interface SaveData {
  readonly salvage: number;
}

export interface EnemyDefinition {
  readonly id: string;
  readonly type: string;
  readonly hull: number;
  readonly shield: number;
  readonly armor: number;
  readonly speed: number;
  readonly score: number;
  readonly ai: string;
}

export interface WeaponDefinition {
  readonly id: string;
  readonly fireIntervalMs?: number;
  readonly chargeTimeMs?: number;
}

export interface PickupDefinition {
  readonly id: string;
  readonly value: number;
}

export interface BossDefinition {
  readonly id: string;
  readonly hull: number;
  readonly shield: number;
  readonly weakPoints: string[];
}

export interface ObjectiveDefinition {
  id: string;
  type: "kill_group" | "survive" | "destroy_target" | "boss" | "escort" | "timer";
  target?: string;
  count?: number;
  durationMs?: number;
}

export interface WaveDefinition {
  id: string;
  trigger: "time" | "objective" | "zone";
  timeMs?: number;
  objectiveId?: string;
  zoneId?: string;
  spawns: Array<{
    enemyId: string;
    count: number;
    spawnPointIds: string[];
  }>;
}

export interface MissionDefinition {
  id: string;
  displayName: string;
  tilemap: string;
  playerSpawn: string;
  bossId: string;
  bossTriggerZoneId: string;
  objectives: ObjectiveDefinition[];
  waves: WaveDefinition[];
}
