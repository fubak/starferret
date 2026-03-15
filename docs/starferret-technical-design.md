# Star Ferret Technical Design

## Stack

- Phaser `3.90.0` for runtime and rendering
- TypeScript for gameplay code
- Vite for dev server and production bundling
- Phaser Arcade Physics for movement and collisions
- local JSON / TS config files for all mission, enemy, dialogue, and upgrade data

Rationale:

- Phaser `3.90.0` is the current stable download target on `phaser.io/download/stable`
- Arcade Physics is enough for a vertical-scrolling shooter and keeps implementation fast
- Data-driven spawn points and wave definitions make the six missions configurable without a map editor

Implementation note:

- use `docs/starferret-implementation-bible.md` for exact file layout and schemas
- use `docs/starferret-combat-spec.md` for all numeric combat tuning

## Resolution and Rendering Baseline

- Internal resolution: `1920x1080` (`DESIGN_WIDTH` / `DESIGN_HEIGHT`)
- Display scaling: `Phaser.Scale.RESIZE` — canvas matches browser window size
- `pixelArt: false`
- `antialias: true`
- `roundPixels: false`
- `resolution: clampDpr(devicePixelRatio)`
- No camera zoom — full screen width is the play area (zoom = 1)
- target framerate: `60 FPS`
- Physics: `fixedStep: true`, `fps: 60` for consistent collision at any framerate

Use this Phaser config baseline:

```ts
const currentDpr = clampDpr(window.devicePixelRatio || 1);

export const gameConfig: Phaser.Types.Core.GameConfig = {
  type: Phaser.WEBGL,
  width: DESIGN_WIDTH,
  height: DESIGN_HEIGHT,
  parent: "game-container",
  backgroundColor: "#05070b",
  disableVisibilityChange: true,
  fps: {
    forceSetTimeOut: true,
  },
  pixelArt: false,
  antialias: true,
  roundPixels: false,
  resolution: currentDpr,
  scale: {
    mode: Phaser.Scale.RESIZE,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  physics: {
    default: "arcade",
    arcade: {
      debug: false,
      fixedStep: true,
      fps: 60,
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

- procedural starfield backgrounds (3 parallax layers)
- data-driven spawn points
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

- Phase-based flight state machines in `EnemyShip.ts`
- States: `enter`, `sweep`, `attack`, `retreat`, `orbit`, `divebomb`
- 8 distinct AI types: `needle`, `pike`, `bomber`, `turret`, `sniper`, `swarm`, `ace`, `engineer`
- No behavior trees; state machines are faster to implement for this scope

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

Each mission uses procedural starfield backgrounds (3 parallax layers of Graphics objects) with an optional far-layer nebula overlay at 12% alpha. Spawn points, zones, and world bounds are data-driven from `src/data/maps/placeholderMaps.ts`.

Map data uses a 480px reference width; X positions are scaled at runtime via `scale.width / 480`.

Depth rules:

- dynamic actors sort by `y`
- projectiles render above world but below HUD
- depth constants defined in `src/game/config/layers.ts` (BACKDROP=0 through MENU=90)

## Movement Model

Vertical-scroller with auto-scrolling camera. Player ship always faces up, strafes horizontally. Vertical movement is limited to 60% of max speed. No mouse aim rotation -- all player projectiles fire straight up.

- Camera auto-scrolls vertically (scrollY decreases over time), player clamped to viewport bounds
- Split scaling: `spriteScale = width / SPRITE_REF_WIDTH(900)` for visuals, `speedScale = width / SPEED_REF_WIDTH(480)` for velocities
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

- camera auto-scrolls vertically (scrollY decreases over time), player clamped to viewport bounds
- follow player with `0.08-0.12` lerp on horizontal axis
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
- ship movement remains accurate after resize
- save survives reload
- mission checkpoints restore objective state correctly
- no mission exceeds `16 ms` average frame time on a mid-tier laptop
- all bosses telegraph high-damage attacks for at least `500 ms`
