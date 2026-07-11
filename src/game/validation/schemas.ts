import { z } from 'zod';

export const ObjectiveTypeSchema = z.enum([
  'kill_group',
  'survive',
  'destroy_target',
  'boss',
  'escort',
  'timer',
]);

export const ObjectiveSchema = z.object({
  id: z.string(),
  type: ObjectiveTypeSchema,
  target: z.string().optional(),
  count: z.number().optional(),
  durationMs: z.number().optional(),
});

export const SpawnSchema = z.object({
  enemyId: z.string(),
  count: z.number(),
  spawnPointIds: z.array(z.string()),
});

export const WaveSchema = z.object({
  id: z.string(),
  trigger: z.string(),
  timeMs: z.number().optional(),
  scrollDistance: z.number().optional(),
  spawns: z.array(SpawnSchema),
});

export const MissionSchema = z.object({
  id: z.string(),
  displayName: z.string(),
  tilemap: z.string().optional(),
  playerSpawn: z.string().optional(),
  bossId: z.string().optional(),
  bossTriggerScroll: z.number().optional(),
  bossTriggerZoneId: z.string().optional(),
  objectives: z.array(ObjectiveSchema),
  waves: z.array(WaveSchema),
});

export const EnemySchema = z.object({
  id: z.string(),
  type: z.string(),
  hull: z.number(),
  shield: z.number(),
  armor: z.number(),
  speed: z.number(),
  score: z.number(),
  ai: z.string(),
});

export const WeaponSchema = z.object({
  id: z.string(),
  fireIntervalMs: z.number().optional(),
  chargeTimeMs: z.number().optional(),
});

export const BossSchema = z.object({
  id: z.string(),
  hull: z.number(),
  shield: z.number(),
  weakPoints: z.array(z.string()),
});

export const PickupSchema = z.object({
  id: z.string(),
  value: z.number(),
});

export const UpgradeSchema = z.object({
  id: z.string(),
  cost: z.number(),
});

// Top-level schemas for the JSON files
export const EnemiesDataSchema = z.object({
  enemies: z.array(EnemySchema),
});

export const WeaponsDataSchema = z.object({
  weapons: z.array(WeaponSchema),
});

export const BossesDataSchema = z.object({
  bosses: z.array(BossSchema),
});

export const PickupsDataSchema = z.object({
  pickups: z.array(PickupSchema),
});

export const UpgradesDataSchema = z.object({
  upgrades: z.array(UpgradeSchema),
});

// Inferred types
export type ObjectiveType = z.infer<typeof ObjectiveTypeSchema>;
export type Objective = z.infer<typeof ObjectiveSchema>;
export type Spawn = z.infer<typeof SpawnSchema>;
export type Wave = z.infer<typeof WaveSchema>;
export type Mission = z.infer<typeof MissionSchema>;
export type Enemy = z.infer<typeof EnemySchema>;
export type Weapon = z.infer<typeof WeaponSchema>;
export type Boss = z.infer<typeof BossSchema>;
export type Pickup = z.infer<typeof PickupSchema>;
export type Upgrade = z.infer<typeof UpgradeSchema>;
