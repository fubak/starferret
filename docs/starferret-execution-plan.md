# Star Ferret Execution Plan

## Goal

Build the full game in one implementation pass with no unresolved design decisions. This document is the execution order.

Authoritative companion docs:

- `docs/starferret-combat-spec.md`
- `docs/starferret-implementation-bible.md`
- `docs/starferret-mission-spec.md`
- `docs/starferret-asset-manifest.md`

## Phase 1: Project Bootstrap

1. Initialize a Vite + TypeScript project.
2. Install Phaser `3.90.0`.
3. Create the scene skeletons from the technical design.
4. Add static folders for atlases, tilemaps, audio, and JSON data.
5. Implement `SaveService`, `InputService`, and `AudioService` first so front-end flow is stable from the start.

Exit criteria:

- app boots to `MainMenuScene`
- resize and pixel scaling work correctly
- options persist in `localStorage`

## Phase 2: Combat Sandbox

1. Implement player ship movement, aim, blaster fire, charge shot, boost, and barrel roll.
2. Add pooled projectiles and basic collision layers.
3. Build the HUD shell with placeholder bars and crosshair.
4. Implement one standard enemy and one turret enemy.
5. Add hit sparks, explosions, camera shake, and shield logic.

Exit criteria:

- a graybox map supports 60 FPS combat with at least `20` enemies on screen
- controls feel locked and match the GDD

## Phase 3: Data-Driven Mission Layer

1. Implement mission JSON loading.
2. Build the `MissionDirector` with wave timers, objective tracking, and checkpoint state.
3. Add dialogue trigger support and portrait popups.
4. Create the results screen and salvage reward flow.
5. Implement the `12` upgrades exactly as listed in the GDD.

Exit criteria:

- one mission can be completed end-to-end from briefing to rewards
- restarting from checkpoint restores objective and boss state

## Phase 4: Asset Production

1. Run `python3 scripts/estimate_rd_costs.py`.
2. Create the RD Pro ferret style.
3. Generate assets in the order defined in `docs/starferret-art-pipeline.md`.
4. Clean transparency, pivots, and atlas packing after each category.
5. Generate normal maps from approved gameplay sprites.

Exit criteria:

- all asset filenames follow the naming convention
- no gameplay sprite ships without a documented pivot
- first mission is fully art-complete

## Phase 5: Full Campaign Assembly

1. Build all six Tiled maps.
2. Add enemy wave sets and spawn groups per mission.
3. Implement six boss scripts and weak-point layouts.
4. Add optional salvage crates and rescue side objectives.
5. Tune mission length to `7-10` minutes each.

Exit criteria:

- campaign is playable start to finish
- every mission has at least one unique set piece and one unique hazard

## Phase 6: Front-End and Audio Polish

1. Replace placeholder menu visuals with final key art and UI panels.
2. Integrate music loops, boss intros, UI SFX, and combat SFX.
3. Add pause menu, credits screen, and game-over flow.
4. Tune low-health effects, boss warnings, and support ability feedback.

Exit criteria:

- menu, pause, and results screens are final-art complete
- volume sliders affect live playback without reload

## Phase 7: Final QA and Balance

1. Run a full difficulty pass on all missions.
2. Verify medal thresholds and salvage curve.
3. Cap active lights, particles, and projectiles for performance stability.
4. Test keyboard and mouse controls at multiple window sizes.
5. Validate save migration with a bumped `saveVersion`.

Exit criteria:

- full campaign clear from a fresh save
- no blocker bugs in collision, save/load, or boss logic
- stable `60 FPS` on the target machine

## Work Breakdown by File Area

### Core code

- `src/game/scenes/*`
- `src/game/systems/*`
- `src/game/entities/*`

### Data

- `src/data/missions/*`
- `src/data/dialogue/*`
- `src/data/enemies.json`
- `src/data/bosses.json`
- `src/data/upgrades.json`

### Assets

- `src/assets/images/*`
- `src/assets/atlases/*`
- `src/assets/tilemaps/*`
- `src/assets/audio/*`

## Non-Negotiable Acceptance Criteria

- Phaser runtime only; no engine swap
- all graphics sourced from Retro Diffusion outputs
- keyboard and mouse both supported throughout the game
- music and SFX integrated before final QA
- six missions, six bosses, persistent upgrades, and full menu flow present in the first shipping build
