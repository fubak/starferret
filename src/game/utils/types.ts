export type DamageSource = "player" | "enemy" | "environment";

export type QualityTier = "high" | "medium" | "low";
export type UIScaleMode = "auto" | "compact" | "comfortable";

export interface GraphicsOptions {
  qualityTier: QualityTier;
  targetDpr: number;
  maxLights: number;
  postFxEnabled: boolean;
  uiScaleMode: UIScaleMode;
  fullscreenPreferred: boolean;
  motionReduction: boolean;
}

export type AssetRegistryKey =
  | "ships"
  | "bosses"
  | "vfx"
  | "fx"
  | "ui"
  | "backgrounds"
  | "pickups"
  | "projectiles"
  | "portraits"
  | "branding"
  | "props";

export interface GeneratedAssetRecord {
  id: string;
  category: AssetRegistryKey;
  path: string;
  width: number;
  height: number;
  prompt: string;
  style: string;
  seed?: number;
  version: string;
  hasAlpha: boolean;
}

export interface ChargeStage {
  thresholdMs: number;
  projectileId: string;
  damage: number;
  splashRadius: number;
  pierce: number;
  radius?: number;
  speed?: number;
  lifetimeMs?: number;
}

export interface WeaponDefinition {
  id: string;
  kind: "primary" | "charge" | "support";
  fireIntervalMs?: number;
  cooldownMs?: number;
  projectileId?: string;
  chargeStages?: ChargeStage[];
}

export interface ProjectileDefinition {
  id: string;
  friendly: boolean;
  speed: number;
  lifetimeMs: number;
  hitbox: { w: number; h: number };
  damage: number;
  splashRadius: number;
  pierce: number;
  homing: boolean;
  maxSpeed?: number;
  turnRateDeg?: number;
  armingMs?: number;
}

export interface ExplosionDefinition {
  id: string;
  radius: number;
  damage: number;
  durationMs: number;
  lightRadius: number;
  particleCount: number;
}

export interface EnemyDefinition {
  id: string;
  type: "fighter" | "turret" | "mine" | "boss";
  hull: number;
  shield: number;
  armor: number;
  speed: number;
  score: number;
  ai: string;
  fireIntervalMs?: number;
  primaryProjectileId?: string;
  contactDamage?: number;
  lootTableId?: string;
}

export interface BossDefinition {
  id: string;
  hull: number;
  shield: number;
  armor: number;
  weakPoints: Array<{
    id: string;
    hp: number;
  }>;
}

export interface ObjectiveDefinition {
  id: string;
  type: "kill_group" | "survive" | "reach_zone" | "escort" | "destroy_target" | "boss" | "timer";
  target?: string;
  count?: number;
  durationMs?: number;
  zoneId?: string;
  optional?: boolean;
}

export interface SpawnEntry {
  enemyId: string;
  count: number;
  spawnPointIds: string[];
  delayBetweenMs?: number;
  eliteVariant?: boolean;
}

export interface WaveDefinition {
  id: string;
  trigger: "time" | "objective" | "zone";
  timeMs?: number;
  objectiveId?: string;
  zoneId?: string;
  spawns: SpawnEntry[];
}

export interface MissionDefinition {
  id: string;
  displayName: string;
  tilemap: string;
  music: string;
  parallaxKeys: string[];
  playerSpawnId: string;
  checkpoints: string[];
  bossId: string;
  bossTriggerZoneId: string;
  clearReward: number;
  optionalReward: number;
  objectives: ObjectiveDefinition[];
  waves: WaveDefinition[];
}

export interface MissionResult {
  missionId: string;
  score: number;
  kills: number;
  damageTaken: number;
  optionalCompleted: boolean;
  rank: "C" | "B" | "A" | "S";
  salvageEarned: number;
  shotsFired?: number;
  accuracy?: number;
  maxCombo?: number;
}

export interface ObjectiveStatus {
  id: string;
  name: string;
  completed: boolean;
  optional: boolean;
  progress: number;
  target?: number;
  type: ObjectiveDefinition["type"];
  raw: ObjectiveDefinition;
}

export interface SaveData {
  saveVersion: number;
  options: {
    masterVolume: number;
    musicVolume: number;
    sfxVolume: number;
    aimAssist: boolean;
    screenshake: boolean;
    displayQuality: QualityTier;
    uiScale: UIScaleMode;
    fullscreenPreferred: boolean;
    motionReduction: boolean;
  };
  campaign: {
    unlockedMissionIds: string[];
    clearedMissionIds: string[];
    bestRanks: Record<string, string>;
    bestScores: Record<string, number>;
    salvage: number;
    purchasedUpgrades: string[];
    ngPlusLevel: number;
  };
}
