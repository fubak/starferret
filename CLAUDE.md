# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Star Ferret is a 2D top-down space shooter built with **Phaser 3** (v3.90+) and **TypeScript**, bundled with **Vite**. The game features a linear campaign of 6 missions with wave-based combat, boss fights, a scoring/rank system, and persistent save data via localStorage.

Human-oriented setup and testing: see [README.md](README.md).

## Commands

- `npm run dev` — Start Vite dev server with hot reload
- `npm run build` — Production build to `dist/`
- `npm run build:ci` — Validate assets then build (runs `rd:validate:strict` first)
- `npm run preview` — Preview the production build locally

### Asset Pipeline (Retro Diffusion)

Assets are AI-generated via Python scripts in `scripts/`. The pipeline uses `rd_manifest.json` as its source of truth.

- `npm run rd:generate:pass1` — Generate pass1 assets (core sprites)
- `npm run rd:generate:pass2` — Generate pass2 assets (backgrounds, effects)
- `npm run rd:generate:all` — Generate all assets
- `npm run rd:validate` — Check generated assets exist and are valid PNGs
- `npm run rd:validate:strict` — Strict validation (required before build:ci)
- `npm run rd:pack` — Pack assets for distribution

There are no tests configured in this project.

## Architecture

### Scene Flow

The game uses Phaser's scene system with this progression:

`BootScene → PreloadScene → MainMenuScene → ShipSelectScene → [EquipmentScene] → BriefingScene → GameplayScene → ResultsScene`

Survival: `MainMenuScene → ShipSelectScene (mode: survival) → SurvivalScene → ResultsScene`

- **PreloadScene** loads all assets from `assetRegistry.ts` and blocks on missing required assets
- **ShipSelectScene** / **EquipmentScene** — ship and loadout before campaign or survival
- **SurvivalScene** — endless waves (`GameSession.survivalMode`)
- **PauseScene** launches as an overlay on top of GameplayScene
- **CreditsScene** is accessible from the main menu

### UI and sprites

- **PanelFrame** (`src/game/ui/PanelFrame.ts`) — `menu_panel_main` / `menu_panel_options` textures on pause, results, and options overlays
- **MenuBackground** (`src/game/ui/MenuBackground.ts`) — shared menu starfield; respects `options.motionReduction`. Config: `gradient`, `starCount`, `nebula`, `nebulaAccent` (mission tint), `nebulaPreset` (`default` | `credits`). Call `destroy()` on scene shutdown.
- **spriteScale.ts** — gameplay ships target ~88px on-screen height at 1920×1080 (96px source art, `SPRITE_REF_WIDTH` 1920)
- Title font: **Exo 2** via `FONT_FAMILY_TITLE` in `constants.ts`
- Optional wing/item PNGs in `assetRegistry` (`required: false`); run `npm run rd:generate:pass1` after updating `rd_manifest.json`

### PlaySession (shared combat)

**PlaySession** (`src/game/systems/PlaySession.ts`) owns the shared combat loop for **GameplayScene** and **SurvivalScene**:

- **PickupService** — spawn/collect pickup rolls
- **BossCombatHandler** — campaign vs survival boss spawn, attacks, defeat
- **CombatEventBinder** — `CombatSystem` event wiring with scene hooks

Campaign-only logic (mission backdrop, `MissionDirector`, drones, zone objectives) stays in `GameplayScene`.

### Core Systems (src/game/systems/)

GameplayScene composes these systems (via PlaySession plus mission-specific code):

- **MissionDirector** — Loads mission JSON, manages objectives/waves/boss triggers, emits events (`missionstart`, `wavespawn`, `bossspawn`, `missioncomplete`)
- **CombatSystem** — Handles damage, scoring, combo kills, rank calculation (C/B/A/S). Emits `score`, `kill`, `emp`, `drone` events
- **SpawnSystem** — Spawns enemies from definitions at map spawn points
- **ProjectileManager** — Object pool for all projectiles (player and enemy)
- **CollisionSystem** — Wires up Phaser arcade physics overlaps between player, enemies, pickups, and projectiles
- **InputService** — Keyboard/pointer input abstraction
- **CameraDirector** — Camera follow and lerp
- **FXSystem** — Visual effects (explosions, EMP, low-health pulse)
- **UIBuilder / HudSceneGraph** — HUD construction and per-frame refresh
- **SaveService** — localStorage persistence with migration support (current `SAVE_VERSION = 4`)
- **GameSession** — Singleton holding transient cross-scene state (selected mission, last result)
- **GraphicsService** — DPR clamping and quality tier management
- **LayoutService** — Responsive resize hooks

### Entity Hierarchy

- **PlayerShip** — `Phaser.Physics.Arcade.Sprite`, handles movement/boost/dodge/shield regen/weapons
- **EnemyShip** — Pooled in arcade group, initialized from `EnemyDefinition`, has AI update loop
- **Boss** — Separate entity with weak points and phase transitions
- **Turret / Mine** — Specialized enemy variants
- **Pickup** — Pooled, types: hull, shield, boost, salvage, support, score
- **HomingMissile / HitscanTelegraph** — Specialized projectile behaviors

### Data-Driven Design

Game content is defined in JSON files under `src/data/`:

- `missions/*.json` — Mission definitions (objectives, waves, spawn entries, rewards)
- `dialogue/*.json` — Per-mission dialogue scripts
- `enemies.json` — Enemy stat blocks (hull, shield, AI type, projectile)
- `bosses.json` — Boss definitions with weak points
- `weapons.json` — Weapon definitions (primary, charge, support)
- `pickups.json` — Pickup types and values
- `upgrades.json` — Upgrade shop items

TypeScript interfaces for all data shapes are in `src/game/utils/types.ts`.

### Configuration

- `src/game/config/constants.ts` — Design dimensions (1920x1080), world size (4096x4096), player defaults, rank thresholds, mission order
- `src/game/config/assetKeys.ts` — String constants for texture keys
- `src/game/config/assetRegistry.ts` — Central registry mapping asset IDs to file paths; `REQUIRED_GROUPS` defines what must load
- `src/game/config/layers.ts` — Depth constants (BACKDROP=0..MENU=90)
- `src/data/maps/placeholderMaps.ts` — Map layout data (world bounds, spawn points, zones)

### Key Patterns

- Systems communicate via Phaser's `EventEmitter` pattern — MissionDirector and CombatSystem emit events that GameplayScene listens to and routes
- Enemies and pickups use **arcade group object pooling** (`maxSize` limits)
- Projectile definitions are centralized in `CombatSystem.ts` as `projectileDefinitions`
- The 6 missions run in fixed order defined by `MISSION_ORDER` in constants.ts
- Campaign progress (unlocks, ranks, salvage currency) persists via `SaveService` with automatic migration
