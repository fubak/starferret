export type DamageSource = "player" | "enemy" | "environment";

export type DifficultyLevel = "easy" | "normal" | "hard";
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

// ---------------------------------------------------------------------------
// Ship Definitions (Phase 1)
// ---------------------------------------------------------------------------

export interface ShipDefinition {
  readonly id: string;
  readonly displayName: string;
  readonly description: string;
  readonly textureKey: string;
  readonly baseHull: number;
  readonly baseShield: number;
  readonly baseArmor: number;
  readonly acceleration: number;
  readonly maxSpeed: number;
  readonly drag: number;
  readonly boostMax: number;
  readonly boostDrainPerSecond: number;
  readonly boostRegenPerSecond: number;
  readonly boostMultiplier: number;
  readonly defaultWeaponId: string;
  readonly hitboxRadius: number;
  readonly specialAbility?: string;
  /** Ship-specific stat modifiers applied multiplicatively. */
  readonly modifiers?: Partial<ShipModifiers>;
  /** Evolution tiers — each tier upgrades base stats. */
  readonly evolutions?: readonly ShipEvolution[];
  /** Cost to unlock (0 = free / starter ship). */
  readonly unlockCost: number;
  /** Currency used for unlock. */
  readonly unlockCurrency: CurrencyType;
}

export interface ShipModifiers {
  readonly fireRateMultiplier: number;
  readonly damageMultiplier: number;
  readonly shieldRegenMultiplier: number;
  readonly speedMultiplier: number;
  readonly pickupRadiusMultiplier: number;
}

export interface ShipEvolution {
  readonly tier: number;
  readonly displayName: string;
  readonly textureKey: string;
  readonly hullBonus: number;
  readonly shieldBonus: number;
  readonly armorBonus: number;
  readonly speedBonus: number;
  readonly specialUpgrade?: string;
  readonly cost: number;
  readonly currency: CurrencyType;
}

// ---------------------------------------------------------------------------
// Currency System (Phase 2)
// ---------------------------------------------------------------------------

export type CurrencyType = "salvage" | "crystals" | "dark_matter";

export interface CurrencyWallet {
  readonly salvage: number;
  readonly crystals: number;
  readonly dark_matter: number;
}

// ---------------------------------------------------------------------------
// Drone Wingmen (Phase 3)
// ---------------------------------------------------------------------------

export interface DroneDefinition {
  readonly id: string;
  readonly displayName: string;
  readonly description: string;
  readonly textureKey: string;
  readonly projectileId: string;
  readonly fireIntervalMs: number;
  readonly damage: number;
  readonly formationOffset: { readonly x: number; readonly y: number };
  readonly unlockCost: number;
  readonly unlockCurrency: CurrencyType;
}

// ---------------------------------------------------------------------------
// Wings & Expert Items (Phase 6)
// ---------------------------------------------------------------------------

export interface WingDefinition {
  readonly id: string;
  readonly displayName: string;
  readonly description: string;
  readonly textureKey: string;
  readonly modifiers: Partial<ShipModifiers>;
  readonly passiveEffect?: string;
  readonly cost: number;
  readonly currency: CurrencyType;
}

export interface ExpertItemDefinition {
  readonly id: string;
  readonly displayName: string;
  readonly description: string;
  readonly textureKey: string;
  readonly cooldownMs: number;
  readonly effectType: "shield_burst" | "time_slow" | "damage_aura" | "teleport" | "heal_pulse" | "emp_nova" | "projectile_reflect" | "overdrive";
  readonly effectValue: number;
  readonly effectDurationMs: number;
  readonly cost: number;
  readonly currency: CurrencyType;
}

// ---------------------------------------------------------------------------
// Boosters (Phase 8)
// ---------------------------------------------------------------------------

export interface BoosterDefinition {
  readonly id: string;
  readonly displayName: string;
  readonly description: string;
  readonly effectType: "hull_up" | "shield_up" | "damage_up" | "speed_up" | "salvage_up" | "xp_up";
  readonly effectMultiplier: number;
  readonly durationMs: number;
  readonly cost: number;
  readonly currency: CurrencyType;
}

// ---------------------------------------------------------------------------
// Skins (Phase 9)
// ---------------------------------------------------------------------------

export interface SkinDefinition {
  readonly id: string;
  readonly displayName: string;
  readonly shipId: string;
  readonly textureKey: string;
  readonly trailColor: number;
  readonly cost: number;
  readonly currency: CurrencyType;
}

// ---------------------------------------------------------------------------
// Status Effects (Phase 5)
// ---------------------------------------------------------------------------

export type StatusEffectType = "slow" | "burn" | "emp" | "corrode" | "freeze" | "mark";

export interface StatusEffect {
  readonly type: StatusEffectType;
  readonly durationMs: number;
  readonly intensity: number;
  readonly source: DamageSource;
  appliedAt: number;
}

// ---------------------------------------------------------------------------
// Rank System (Phase 4)
// ---------------------------------------------------------------------------

export interface RankDefinition {
  readonly rank: number;
  readonly displayName: string;
  readonly xpRequired: number;
  readonly rewards: readonly RankReward[];
}

export interface RankReward {
  readonly type: "currency" | "upgrade_slot" | "ship_unlock" | "drone_unlock" | "wing_unlock" | "title";
  readonly value: string | number;
}

// ---------------------------------------------------------------------------
// Survival Mode (Phase 7)
// ---------------------------------------------------------------------------

export interface SurvivalWaveConfig {
  readonly waveNumber: number;
  readonly enemyBudget: number;
  readonly allowedEnemyIds: readonly string[];
  readonly bossEveryN: number;
  readonly speedMultiplier: number;
  readonly hullMultiplier: number;
}

// ---------------------------------------------------------------------------
// Save Data (expanded for all phases)
// ---------------------------------------------------------------------------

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
    difficulty: DifficultyLevel;
  };
  campaign: {
    unlockedMissionIds: string[];
    clearedMissionIds: string[];
    bestRanks: Record<string, string>;
    bestScores: Record<string, number>;
    salvage: number;
    crystals: number;
    darkMatter: number;
    purchasedUpgrades: string[];
    unlockedShipIds: string[];
    selectedShipId: string;
    shipEvolutionTiers: Record<string, number>;
    unlockedDroneIds: string[];
    equippedDroneIds: string[];
    unlockedWingIds: string[];
    equippedWingId: string;
    unlockedExpertItemIds: string[];
    equippedExpertItemId: string;
    unlockedSkinIds: string[];
    equippedSkinId: string;
    rank: number;
    xp: number;
    totalKills: number;
    totalMissionsCleared: number;
    survivalHighWave: number;
    survivalHighScore: number;
    ngPlusLevel: number;
    revivals: number;
  };
}
