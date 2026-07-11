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
  trigger: "time" | "objective" | "zone" | "scroll";
  timeMs?: number;
  objectiveId?: string;
  zoneId?: string;
  scrollDistance?: number; // for trigger === "scroll": distance scrolled when this wave should spawn
  spawns: Array<{
    enemyId: string;
    count: number;
    spawnPointIds: string[];
  }>;
}

export interface MissionDefinition {
  id: string;
  displayName: string;
  tilemap?: string;
  playerSpawn?: string;
  bossId?: string;
  bossTriggerScroll?: number;
  bossTriggerZoneId?: string;
  objectives: ObjectiveDefinition[];
  waves: WaveDefinition[];
}
