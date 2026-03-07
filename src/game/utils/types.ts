export type DamageSource = "player" | "enemy";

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
