# Star Ferret Technical Design

## Stack

- Phaser `3.90.0` for runtime and rendering
- TypeScript for gameplay code
- Vite for dev server and production bundling
- Phaser Arcade Physics for movement and collisions
- Tiled for mission layout authoring
- local JSON / TS config files for all mission, enemy, dialogue, and upgrade data

Rationale:

- Phaser `3.90.0` is the current stable download target on `phaser.io/download/stable`
- Arcade Physics is enough for a top-down shooter and keeps implementation fast
- Tiled removes level-shape ambiguity and makes the six missions data-driven

Implementation note:

- use `docs/starferret-implementation-bible.md` for exact file layout and schemas
- use `docs/starferret-combat-spec.md` for all numeric combat tuning

## Resolution and Rendering Baseline

- Internal resolution: `480x270`
- Display scaling: integer-friendly `FIT`
- `pixelArt: true`
- `antialias: false`
- world camera zoom: `2.5`
- target framerate: `60 FPS`

Use this Phaser config baseline:

```ts
export const gameConfig: Phaser.Types.Core.GameConfig = {
  type: Phaser.WEBGL,
  width: 480,
  height: 270,
  backgroundColor: "#05070b",
  pixelArt: true,
  antialias: false,
  roundPixels: true,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  physics: {
    default: "arcade",
    arcade: {
      debug: false,
    },
  },
  scene: [
    BootScene,
    PreloadScene,
    MainMenuScene,
    BriefingScene,
    GameplayScene,
    PauseScene,
    ResultsScene,
    CreditsScene,
  ],
};
```

## Scene Graph

### BootScene

- load bitmap font used by preload UI
- initialize save data and options
- detect WebGL support and fail fast if missing

### PreloadScene

- load atlases, tilesets, audio, dialogue data
- show progress bar and mission tip text

### MainMenuScene

- animated key art background
- start / continue / options / credits
- keyboard and mouse navigation

### BriefingScene

- mission card
- portrait dialogue
- objective list
- launch button

### GameplayScene

- tilemap and object layers
- parallax skybox layers
- combat systems
- HUD overlay
- mission director

### PauseScene

- modal overlay on top of gameplay
- options and restart checkpoint

### ResultsScene

- score tally
- medal rank
- salvage gain
- upgrade purchase entry point

## High-Level Systems

### `SaveService`

- persists options, campaign progression, medals, upgrades
- storage medium: `localStorage`
- version the save with `saveVersion`

### `InputService`

- maps keyboard and pointer state into a single `PlayerCommand`
- handles edge-triggered actions for dodge, pause, support activation

### `AudioService`

- buses: `master`, `music`, `sfx`, `ui`
- applies saved volume settings
- ducks music during critical dialogue and boss intros

### `AssetRegistry`

- centralized string IDs for textures, audio, and tilemaps
- avoids hard-coded asset names across scenes

### `EntityFactory`

- spawns player, enemies, bosses, pickups, hazards, and props
- applies texture keys, hitboxes, health values, and AI components from data

### `CombatSystem`

- projectile spawning
- hit registration
- damage, shield, invulnerability, and death flow
- combo timer refresh

### `MissionDirector`

- owns objective state
- wave timing
- dialogue triggers
- boss intro and outro flow
- checkpoint serialization

### `AISystem`

- lightweight finite state machines
- states: `idle`, `patrol`, `strafe`, `charge`, `retreat`, `support`, `dead`
- no behavior trees; state machines are faster to implement for this scope

### `FXSystem`

- particles
- additive flashes
- shield ripples
- camera shake / flash
- dynamic light registration

## Data-Driven Content

All gameplay tuning should live in data files:

- `src/data/missions/*.json`
- `src/data/enemies.json`
- `src/data/bosses.json`
- `src/data/upgrades.json`
- `src/data/dialogue/*.json`

Example mission shape:

```json
{
  "id": "glass_canyon",
  "tilemap": "glass_canyon_map",
  "music": "music_glass_canyon",
  "backgroundLayers": ["bg_canyon_far", "bg_canyon_mid", "bg_canyon_near"],
  "playerSpawn": { "x": 160, "y": 220 },
  "objectives": [
    { "id": "destroy_turrets", "type": "kill_group", "target": "canyon_turret", "count": 8 },
    { "id": "survive_collapse", "type": "timer", "durationMs": 45000 },
    { "id": "kill_boss", "type": "boss", "target": "razor_mole" }
  ],
  "waves": [
    { "timeMs": 3000, "spawnGroup": "wave_a" },
    { "timeMs": 12000, "spawnGroup": "wave_b" }
  ],
  "bossTrigger": { "type": "enter_zone", "zoneId": "boss_arena" }
}
```

## World Construction

Each mission uses one Tiled map with these layers:

- `ground`
- `detail`
- `collision`
- `props_low`
- `props_high`
- `spawn_points`
- `objective_zones`
- `checkpoint_zones`
- `light_anchors`

Depth rules:

- dynamic actors sort by `y`
- props on `props_high` render above actors
- projectiles render above world but below HUD

## Movement Model

The game is visually isometric but mechanically top-down.

- Player motion is screen-plane `x/y`
- Facing follows mouse aim
- Ship sprite uses nearest 8-direction frame selection
- Velocity uses acceleration and damping, not immediate set velocity

Recommended tuning:

- max speed: `165`
- acceleration: `900`
- drag: `800`
- dodge duration: `220 ms`
- dodge cooldown: `900 ms`
- boost multiplier: `1.7x`

## Combat Rules

- player and enemies both use pooled projectile objects
- every damage event emits:
  - hit spark
  - light flash
  - camera impulse if magnitude is high enough
- shields absorb damage first
- boss weak points have separate hurtboxes and health pools

## Camera and Modern FX

### Camera

- follow player with `0.08-0.12` lerp
- look-ahead toward mouse aim
- temporary boss framing during intros
- shake on collisions, boss slams, and large kills

### Lighting

- WebGL renderer only
- use Phaser `Light2D` on:
  - player engines
  - charge shots
  - boss cores
  - pickups
  - explosions
- derive normal maps from final sprite alpha in an offline build step

### Special Effects

- additive particles for thrusters and impacts
- shield ripple sprites on hit
- short chromatic flash on charge-shot release
- warp gate distortion with masked animated sprite overlay
- color tint pulse on low health

## UI Implementation

- keep HUD in Phaser, not DOM
- use bitmap font for gameplay readability
- use one dedicated HUD container anchored to camera scroll
- options UI may use standard text + generated pixel panels

## Audio Implementation

- load music as looping tracks
- trigger boss intro sting before boss loop
- use positional attenuation only for large world events; otherwise keep mix simple
- add separate UI click and confirm sounds

## Folder Structure

```text
src/
  assets/
    atlases/
    audio/
    images/
    tilemaps/
  data/
    dialogue/
    missions/
    bosses.json
    enemies.json
    upgrades.json
  game/
    entities/
    scenes/
    systems/
    ui/
    utils/
  main.ts
```

## Performance Rules

- pool projectiles, pickups, particles, and damage numbers
- keep active enemies under `40` on screen
- keep dynamic lights under `12` at once
- cap large particle bursts on low-quality mode
- atlas-pack small props and UI icons to reduce draw calls

## QA Checklist

- keyboard-only menu navigation works
- mouse aim remains accurate after resize
- save survives reload
- mission checkpoints restore objective state correctly
- no mission exceeds `16 ms` average frame time on a mid-tier laptop
- all bosses telegraph high-damage attacks for at least `500 ms`
