# Star Ferret Implementation Bible

## Purpose

This document is meant to reduce implementation ambiguity so a weaker coding model can build the game without inventing architecture. Treat it as the execution source of truth.

Priority order when docs disagree:

1. `docs/starferret-combat-spec.md`
2. `docs/starferret-implementation-bible.md`
3. `docs/starferret-mission-spec.md`
4. `docs/starferret-art-pipeline.md`
5. `docs/starferret-game-design.md`

## Project Bootstrap

Use these commands:

```bash
npm create vite@latest . -- --template vanilla-ts
npm install phaser@3.90.0
npm install
```

Do not add React, Vue, ECS frameworks, or external state managers.

## Required Runtime Decisions

- renderer: `Phaser.WEBGL`
- physics: `Arcade Physics`
- language: `TypeScript`
- build tool: `Vite`
- save system: `localStorage`
- UI implementation: Phaser display objects only
- content format: JSON for mission, dialogue, enemies, bosses, upgrades

## Final File Layout

Create exactly this structure:

```text
src/
  assets/
    atlases/
    audio/
    fonts/
    images/
    tilemaps/
  data/
    dialogue/
      border_orbit.json
      glass_canyon.json
      verdant_monolith.json
      nebula_graveyard.json
      magma_hive.json
      citadel_run.json
    missions/
      border_orbit.json
      glass_canyon.json
      verdant_monolith.json
      nebula_graveyard.json
      magma_hive.json
      citadel_run.json
    enemies.json
    bosses.json
    upgrades.json
    pickups.json
    weapons.json
  game/
    config/
      assetKeys.ts
      constants.ts
      gameConfig.ts
      layers.ts
    entities/
      base/
        Actor.ts
        Damageable.ts
        Projectile.ts
      enemies/
        EnemyShip.ts
        Turret.ts
        Mine.ts
        Boss.ts
      pickups/
        Pickup.ts
      player/
        PlayerShip.ts
      props/
        HazardProp.ts
      projectiles/
        HomingMissile.ts
        HitscanTelegraph.ts
    scenes/
      BootScene.ts
      PreloadScene.ts
      MainMenuScene.ts
      BriefingScene.ts
      GameplayScene.ts
      PauseScene.ts
      ResultsScene.ts
      CreditsScene.ts
    systems/
      AudioService.ts
      CameraDirector.ts
      CollisionSystem.ts
      CombatSystem.ts
      FXSystem.ts
      InputService.ts
      MissionDirector.ts
      SaveService.ts
      SpawnSystem.ts
      UIBuilder.ts
    ui/
      DialoguePanel.ts
      HealthBar.ts
      HudSceneGraph.ts
      MissionBanner.ts
      PauseMenu.ts
      ResultsPanel.ts
    utils/
      math.ts
      storage.ts
      timers.ts
      types.ts
  main.ts
```

## Implementation Constraints

- one `GameplayScene` only; do not split combat into multiple active scenes
- keep service instances scene-local except `SaveService`
- no runtime dependency injection framework
- no asynchronous asset loading after `PreloadScene` starts gameplay
- no procedural generation beyond enemy wave timing randomness of `±250 ms` where noted

## Source Files and Responsibilities

### `assetKeys.ts`

- export every asset key as a constant string
- group by `ui`, `portraits`, `ships`, `bosses`, `vfx`, `audio`, `tilemaps`

### `constants.ts`

- world dimensions
- gameplay numeric defaults
- screen resolution
- z-depth constants
- save version

### `layers.ts`

Export numeric depth constants:

```ts
export const DEPTH = {
  BACKDROP_FAR: 0,
  BACKDROP_MID: 10,
  TILEMAP_GROUND: 20,
  PROPS_LOW: 30,
  ACTORS: 40,
  PROJECTILES: 50,
  PROPS_HIGH: 60,
  VFX: 70,
  HUD: 80,
  MENU: 90,
} as const;
```

### `PlayerShip.ts`

Responsibilities:

- movement
- aiming
- dodge state
- boost resource
- weapon ownership
- pickup collection
- damage handling

Internal state:

```ts
type SupportMode = "missile_swarm" | "emp_pulse" | "drone_turret";

interface PlayerState {
  hull: number;
  shield: number;
  boost: number;
  dodgeCooldownMs: number;
  supportCooldownMs: number;
  supportMode: SupportMode;
  chargeMs: number;
  invulnerableUntil: number;
}
```

### `CombatSystem.ts`

Responsibilities:

- resolve hits
- spawn projectiles
- apply splash
- route death events
- own combo state

Required public methods:

```ts
firePlayerBlaster(player: PlayerShip): void;
releaseChargeShot(player: PlayerShip, chargeMs: number): void;
castSupport(player: PlayerShip): void;
damageActor(target: Damageable, source: DamageSource): void;
spawnExplosion(config: ExplosionRequest): void;
```

### `MissionDirector.ts`

Responsibilities:

- load mission definition JSON
- track objective completion
- schedule waves
- trigger dialogue
- enter checkpoints
- start and end boss fight

### `SpawnSystem.ts`

Responsibilities:

- resolve named spawn groups from mission JSON
- instantiate enemies and props
- apply variants

### `FXSystem.ts`

Responsibilities:

- hit sparks
- muzzle flashes
- explosion animation playback
- particle emitters
- dynamic lights
- shield hit rings

## Type Definitions

Use these interfaces verbatim or near-verbatim.

```ts
export interface WeaponDefinition {
  id: string;
  kind: "primary" | "charge" | "support";
  fireIntervalMs?: number;
  chargeStages?: ChargeStage[];
  projectileId?: string;
  cooldownMs?: number;
}

export interface ChargeStage {
  thresholdMs: number;
  projectileId: string;
  damage: number;
  splashRadius: number;
  pierce: number;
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
  telegraphMs?: number;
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
  primaryProjectileId?: string;
  fireIntervalMs?: number;
  lootTableId?: string;
}

export interface ObjectiveDefinition {
  id: string;
  type: "kill_group" | "survive" | "reach_zone" | "escort" | "destroy_target" | "boss";
  target?: string;
  count?: number;
  durationMs?: number;
  zoneId?: string;
}

export interface WaveDefinition {
  id: string;
  trigger: "time" | "objective" | "zone";
  timeMs?: number;
  objectiveId?: string;
  zoneId?: string;
  spawns: SpawnEntry[];
}

export interface SpawnEntry {
  enemyId: string;
  count: number;
  spawnPointIds: string[];
  delayBetweenMs?: number;
  eliteVariant?: boolean;
}

export interface MissionDefinition {
  id: string;
  displayName: string;
  tilemap: string;
  music: string;
  parallaxKeys: string[];
  playerSpawnId: string;
  checkpoints: string[];
  objectives: ObjectiveDefinition[];
  waves: WaveDefinition[];
  bossId: string;
  bossTriggerZoneId: string;
}

export interface SaveData {
  saveVersion: number;
  options: {
    masterVolume: number;
    musicVolume: number;
    sfxVolume: number;
    aimAssist: boolean;
    screenshake: boolean;
  };
  campaign: {
    unlockedMissionIds: string[];
    clearedMissionIds: string[];
    bestRanks: Record<string, string>;
    bestScores: Record<string, number>;
    salvage: number;
    purchasedUpgrades: string[];
  };
}
```

## Default Data Files

### `weapons.json`

Must contain:

- `twin_blaster`
- `charge_cannon`
- `missile_swarm`
- `emp_pulse`
- `drone_turret`

### `pickups.json`

Must contain:

- `health_small`
- `health_large`
- `shield_cell`
- `boost_orb`
- `salvage_small`
- `salvage_large`
- `support_charge`
- `score_star`

### `enemies.json`

Must contain:

- `needle_drone`
- `pike_interceptor`
- `bramble_bomber`
- `static_turret`
- `shard_sniper`
- `scarab_swarm`
- `crown_ace`
- `pulse_engineer`

### `bosses.json`

Must contain:

- `corsair_carrier`
- `razor_mole`
- `vine_sentinel`
- `wraith_frigate`
- `brood_furnace`
- `regent_dreadnought`

## Scene Flow

Use this exact transition graph:

```text
Boot -> Preload -> MainMenu
MainMenu -> Briefing
Briefing -> Gameplay
Gameplay -> Pause
Pause -> Gameplay
Gameplay -> Results
Results -> Briefing (next mission) or MainMenu
MainMenu -> Credits
Credits -> MainMenu
```

## Main Menu Requirements

Menu items:

1. `Start Campaign`
2. `Mission Select`
3. `Options`
4. `Credits`

Background behavior:

- animated menu key art with drifting stars
- player ship idles at lower-right with engine flicker
- title logo at top-center

## HUD Requirements

Must display:

- hull bar
- shield bar
- boost bar
- support mode icon
- support cooldown radial
- score
- combo meter
- objective text
- boss health bar when active
- crosshair
- charge ring

## Gameplay Update Order

Per-frame order:

1. Poll input
2. Update player state
3. Update AI state machines
4. Advance projectiles
5. Resolve collisions
6. Apply combat results and deaths
7. Advance mission director
8. Update camera
9. Update FX and lights
10. Update HUD text and bars

Do not change this order unless debugging forces it.

## Map Authoring Rules

- tile size: `32x32`
- map world size target: `4096x4096`
- use named object layers in Tiled
- every spawn point and trigger must have a stable string name
- every mission must have `3` checkpoints:
  - opening
  - mid-mission
  - pre-boss

Required object groups:

- `spawns`
- `checkpoints`
- `zones`
- `lights`
- `props`

Required zone names:

- `start_zone`
- `mid_zone`
- `boss_zone`

## Save and Progression Rules

- unlock mission `n+1` after mission `n` clear
- mission select shows locked missions grayed out
- salvage awarded immediately in `ResultsScene`
- purchased upgrades persist permanently
- no respec system

Upgrade costs:

| Upgrade ID | Cost |
| --- | ---: |
| `blaster_rate_1` | `50` |
| `charge_size_1` | `70` |
| `charge_pierce_1` | `100` |
| `missile_count_1` | `90` |
| `boost_tank_1` | `60` |
| `boost_regen_1` | `80` |
| `dodge_cooldown_1` | `90` |
| `pickup_magnet_1` | `50` |
| `max_shield_1` | `70` |
| `shield_regen_1` | `90` |
| `hull_plating_1` | `100` |
| `emergency_drop_1` | `80` |

## Medal Thresholds

Use these rank cutoffs:

| Rank | Score Threshold | Damage Taken Modifier |
| --- | ---: | --- |
| `C` | mission complete | none |
| `B` | `5000` | none |
| `A` | `9000` | under `120` total damage |
| `S` | `13000` | under `70` total damage and objective bonus complete |

## Dialogue Rules

- no voice acting required
- use portrait slide-in panel
- each mission gets:
  - intro exchange `4-6` lines
  - mid-mission exchange `2-4` lines
  - boss intro `2-3` lines
  - victory line `1-2` lines

Dialogue line structure:

```json
{
  "speakerId": "sable",
  "portraitKey": "portrait_sable_voss",
  "text": "Target lock. Let's break their line before they know what hit them.",
  "radio": true
}
```

## Asset Loading Rules

- load atlases with normal maps where available
- load audio by category
- fail preload loudly if any required mission asset is missing
- no lazy loading of boss assets

## Coding Rules for a Weaker Model

- prefer plain classes and composition over inheritance chains deeper than two levels
- one responsibility per file
- keep constructors light; heavy setup goes in `create()` or dedicated `init()` methods
- never hard-code tuning values in scene files; read from data or constants
- do not build an editor; consume JSON and Tiled maps only
- do not implement networking, cloud save, achievements, or analytics

## Acceptance Checklist

Implementation is acceptable only if:

- all six missions load and complete
- all six bosses execute all three phases
- support abilities work exactly as defined
- HUD reflects live state every frame
- results screen awards salvage and rank
- options persist across reload
- campaign progression persists across reload
- no placeholder art remains in the final pass
