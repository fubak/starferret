# Starferret — Gap Analysis & Ultraswarm Plan
**Date:** 2026-06-08  
**Build status:** ✅ clean (0 type errors, 114 tests passing)

---

## Gap Inventory

### A. Assets — Nothing Real Exists
All textures are procedurally generated triangles/circles in BootScene. No `public/` directory.

| Missing | Notes |
|---------|-------|
| `ship_enemy_pike` | Pike variant uses needle texture — wrong |
| `pickup_health`, `pickup_shield`, `pickup_boost` | GameplayScene hardcodes `"ui_panel"` (invalid key) |
| Star field background | No background at all |
| `music_border_orbit` | AudioService stubs silence |
| `font_main` | AssetKeys defined but never loaded |

**Approach:** Grok CLI `image_gen` tool generates 32×32 pixel art PNGs saved to `public/sprites/`.

---

### B. Systems — 6 Stubs

| File | Current | What's Needed |
|------|---------|---------------|
| `SpawnSystem.ts` | `console.log("Spawn", id)` | Read `enemies.json`, create EnemyShip with correct hull/shield/armor/speed per enemy type |
| `CollisionSystem.ts` | empty `handle()` | Move physics.add.overlap calls from GameplayScene here; takes enemies/pickups/projectiles groups |
| `FXSystem.ts` | empty `spawnEffect()` | Phaser particle emitter — explosion on enemy kill, hit spark on projectile impact |
| `AudioService.ts` | `console.log` | `Phaser.Sound` integration: `playMusic(key, loop)`, `playSFX(key)`, `stopMusic()`, `setVolume(v)` |
| `CameraDirector.ts` | empty `update()` | Screen shake on player damage event; wraps camera.shake(); `update()` ticks lerp target |
| `UIBuilder.ts` | empty `buildHUD()` | Build HUD game objects: health bar, salvage text, objective list, mission title |

---

### C. UI Components — 6 Stubs

| File | What's Needed |
|------|---------------|
| `HealthBar.ts` | Phaser.Graphics segmented bar: hull (orange) + shield (cyan) segments; `update(hull, maxHull, shield, maxShield)` |
| `HudSceneGraph.ts` | Composites HealthBar + objective text + salvage text at `DEPTH.HUD`; `refresh(playerState, objectives, salvage)` |
| `MissionBanner.ts` | Slide-in Phaser text that displays mission name for 2.5s then fades |
| `DialoguePanel.ts` | Typewriter panel: slide up from bottom, iterate `lines[]` with advance-on-click |
| `PauseMenu.ts` | Phaser scene with Resume/Quit buttons, dark overlay, keyboard ESC support |
| `ResultsPanel.ts` | Score panel: kills, salvage, objective check-list, Retry/Menu buttons |

---

### D. Scenes — 5 Text-Only Stubs

| Scene | What's Needed |
|-------|---------------|
| `PreloadScene.ts` | Real `preload()`: load all sprites from `public/sprites/`, audio, progress bar |
| `MainMenuScene.ts` | Styled menu: game title, Start/Credits, uses proper depth/color from constants |
| `BriefingScene.ts` | Show mission data: name, objectives list from `MissionDirector.loadMission()`, Enter to launch |
| `ResultsScene.ts` | Receive score/kills data, show `ResultsPanel`, Retry/Menu buttons |
| `CreditsScene.ts` | Scrolling tween credits list |

---

### E. Data-Driven Gaps (Code Logic)

| Issue | File | Fix |
|-------|------|-----|
| `enemy.hp = 20` hardcoded | `GameplayScene.spawnEnemy()` | Read `enemies.json` — needle_drone hp=18, pike_interceptor hp=28+10shield |
| `spawnPickup()` uses `"ui_panel"` texture | `GameplayScene.spawnPickup()` | Use pickup type → sprite key map; distinguish health/shield/boost effects |
| EnemyShip ignores speed, armor, score | `EnemyShip.ts` | Accept `EnemyData` config object; `body.setMaxVelocity(data.speed)` |
| Wave JSON never loaded | `GameplayScene.spawnWave()` | Use mission `waves[]` data via MissionDirector instead of hardcoded positions |
| No kill score / combo tracking | missing | Use `COMBO_THRESHOLDS` from constants; emit score events for HUD + ResultsScene |

---

### F. Orphaned Code (Can Delete)

- `CombatSystem.firePlayerBlaster()` — ChargeCannon replaced it; method is dead
- `AssetKeys.Audio.Music`, `AssetKeys.Images.Placeholder` — never loaded
- `Actor.ts`, `Damageable.ts` base classes — empty, nothing extends them

---

## Ultraswarm Execution Plan

**Gate (all tasks):** `npm run build && npx vitest run` — must pass 114 tests, 0 type errors.  
**Agent pool:** grok + gemini as primary pair; judge selects winner; 3-lens adversarial QA.  
**Max attempts per task:** 5.

---

### Phase 0 — Asset Generation (grok image_gen, runs in parallel with Phase 1)

**T0: Pixel Art Sprites via Grok**  
Grok agent generates the following PNGs using its `image_gen` tool, saves to `public/sprites/`:

| Key | Dimensions | Description |
|-----|-----------|-------------|
| `ship_enemy_pike.png` | 32×32 | Orange-red elongated interceptor triangle, slightly different shape from needle |
| `pickup_health.png` | 16×16 | Green cross / medkit on dark background |
| `pickup_shield.png` | 16×16 | Cyan hexagonal shield cell |
| `pickup_boost.png` | 16×16 | Gold orb / energy boost |
| `bg_stars.png` | 480×270 | Deep space star field, dark navy with scattered white/teal dots |

Then update `BootScene.ts`: remove procedural generation for any keys that now have real sprites; load them in `PreloadScene` via `this.load.image()`.

---

### Phase 1 — Core Systems (4 tasks in parallel)

**T1: SpawnSystem — Data-Driven Enemy Creation**  
- Import `enemies.json`
- `SpawnSystem.spawnEnemy(scene, group, enemyId, x, y)`:  
  - Look up enemy config by `enemyId`
  - Set `enemy.hp = config.hull`, `enemy.shield = config.shield ?? 0`, `enemy.armor = config.armor ?? 0`
  - Set `enemy.scoreValue = config.score`
  - Set `body.setMaxVelocity(config.speed)`
  - Set `enemy.ai = new EnemyAI(config.ai, enemy)`
- Update `GameplayScene.spawnEnemy()` to call `SpawnSystem.spawnEnemy()` instead of hardcoding
- Update `EnemyShip` to accept optional `shield`, `armor`, `scoreValue` fields
- Tests: unit test SpawnSystem with mock group; verify needle hp=18, pike hp=28 shield=10

**T2: CollisionSystem — Extract & Centralize**  
- `CollisionSystem` accepts `(scene, enemies, pickups, projectileGroup, player)`
- `handle()` sets up all `physics.add.overlap()` calls (projectile→enemy, player→enemy, player→pickup)
- Callbacks remain in GameplayScene as lambdas passed to CollisionSystem constructor
- Remove the inline overlap setup from `GameplayScene.create()`
- Tests: mock Phaser scene; verify overlap callbacks fire on intersection

**T3: FXSystem — Particle Effects**  
- `FXSystem(scene)` constructor creates a reusable `Phaser.GameObjects.Particles.ParticleEmitter`
- `spawnEffect(key, x, y)` where key is `"explosion"` | `"hit"` | `"engine"`
  - `"explosion"`: burst of 12 orange/yellow particles, 200ms lifetime, radius 20
  - `"hit"`: 4 white sparks, 80ms lifetime  
- Wire into GameplayScene: call `fxSystem.spawnEffect("explosion", enemy.x, enemy.y)` on kill
- Wire into PlayerShip: `"hit"` on `takeDamage()` if `damageDealt > 0`
- Tests: mock Phaser scene; verify `spawnEffect` calls don't throw; particle count

**T4: Pickup System — Type-Aware**  
- Add `PickupType = "health_small" | "shield_cell" | "boost_orb"` enum/type
- `Pickup` gains `pickupType: PickupType` field set in constructor
- Add `src/game/config/pickupSprites.ts`: map `PickupType → texture key` (for when sprites load)
- `GameplayScene.spawnPickup(x, y)`: randomly pick type from `pickups.json`, use `pickup.pickupType` to route:
  - `health_small` → `healHull(20)`
  - `shield_cell` → `boostShield(25)`  
  - `boost_orb` → `healHull(5)` + `boostShield(10)` + extra salvage
- Tests: unit test pickup routing; mock PlayerShip methods

---

### Phase 2 — HUD & UI (4 tasks in parallel, after Phase 1 or concurrent)

**T5: HealthBar + HudSceneGraph**  
- `HealthBar(scene, x, y, width)`:
  - Phaser.Graphics: hull bar (orange, full width), shield bar (cyan, overlaid semi-transparent)
  - `update(hull, maxHull, shield, maxShield)`: redraws bar fills
  - `setDepth(DEPTH.HUD)`
- `HudSceneGraph(scene)`:
  - Constructs: HealthBar at (8, 245), salvage text at (8, 258), no objective list (that stays inline in GameplayScene)
  - `refresh(hull, maxHull, shield, maxShield, salvage)`: calls `healthBar.update()`, updates text
- Wire into GameplayScene: create `HudSceneGraph`, call `refresh()` after player takes damage or picks up
- Tests: unit test HealthBar draw math; mock Phaser.Graphics

**T6: PauseMenu + ResultsPanel**  
- `PauseMenu(scene)`:
  - Dark semi-transparent rectangle overlay
  - "PAUSED" text
  - "Resume" and "Quit to Menu" text buttons (setInteractive)
  - `open()`: sets visible true, registers ESC to resume
  - `close()`: hides, resumes parent scene
- Replace `PauseScene.ts` with a proper scene that instantiates `PauseMenu`
- `ResultsPanel(scene)`:
  - Shows kills, salvage, objectives completed, elapsed time
  - "Retry" → restart Gameplay, "Menu" → MainMenu
  - `show(data: ResultsData)` where `ResultsData = { kills, salvage, objectives, timeMs }`
- Tests: unit test with mock scene; verify button event wiring

**T7: UIBuilder**  
- `UIBuilder(scene)`:
  - `buildHUD()`: creates mission title text, objective text group, salvage text — wires to MissionDirector events
  - Returns `HudHandles = { missionTitle, objectiveTexts, salvageText }` or applies to scene directly
  - Replaces the inline HUD creation code in `GameplayScene.create()`
- GameplayScene refactor: call `this.uiBuilder = new UIBuilder(this)`, `this.uiBuilder.buildHUD()`
- Tests: unit test UIBuilder with mock scene; verify text objects created at correct positions

**T8: MissionBanner + DialoguePanel**  
- `MissionBanner(scene)`:
  - Text starts off-screen above (y = -30), tweens to y=20 over 400ms
  - After 2.5s, tweens back up and destroys
  - `show(text)` triggers animation
- `DialoguePanel(scene)`:
  - Panel slides up from bottom; dark bg rectangle + text
  - `show(lines)`: starts at line[0], shows with typewriter effect (per-char tween)
  - Click/Space to advance; last line → panel slides down and hides
- Wire `MissionBanner` into MissionDirector `"missionstart"` event in GameplayScene
- Tests: mock Phaser scene tweens; verify `show()` doesn't throw

---

### Phase 3 — Scenes & Audio (3 tasks in parallel)

**T9: PreloadScene — Real Asset Loading**  
- `preload()` loads all assets from `public/sprites/`:
  - `this.load.image("ship_enemy_pike", "sprites/ship_enemy_pike.png")`
  - `this.load.image("pickup_health", "sprites/pickup_health.png")` etc.
  - If `public/sprites/` doesn't exist yet, guard with try/catch fallback to procedural
- Progress bar: `this.load.on("progress", callback)` → Phaser.Graphics fill
- `create()` → `this.scene.start("MainMenu")`
- Tests: mock Phaser loader; verify all AssetKeys are loaded

**T10: MainMenuScene + BriefingScene**  
- `MainMenuScene`:
  - "STAR FERRET" title in `#f3c969` at size 36, centered at (240, 80)
  - "[ START CAMPAIGN ]" button at (240, 160), teal hover color
  - "[ CREDITS ]" button at (240, 190)
  - Background rectangle fill `#0a0e14`
- `BriefingScene`:
  - Loads mission data via `MissionDirector.loadMission("border_orbit")`
  - Displays `mission.displayName`, lists `objectives[].name`
  - "LAUNCH" button triggers `this.scene.start("Gameplay")`
- Tests: mock scene; verify button wiring and text content

**T11: AudioService — Phaser.Sound Integration**  
- `AudioService(scene)`:
  - `playMusic(key, loop = true)`: `scene.sound.add(key, { loop }).play()`, stores ref
  - `stopMusic()`: fade out 500ms via `scene.tweens.add` on volume, then stop
  - `playSFX(key)`: `scene.sound.play(key)` (no-op if key not loaded — guard with try/catch)
  - `setMasterVolume(v)`: `scene.sound.setVolume(v)`
- BootScene or GameplayScene: instantiate AudioService, call `playMusic("music_border_orbit")` after scene loads
- Tests: mock `scene.sound`; verify playMusic/stopMusic call the right Phaser sound APIs

---

### Phase 4 — Data & Score (2 tasks, can run concurrently with Phase 3)

**T12: Wave System from Mission JSON**  
- `MissionDirector` processes `mission.waves[]`:
  - `wave.trigger === "time"`: `scene.time.delayedCall(wave.timeMs, () => this.emit("wave", wave))`
  - Emit `"wave"` event with wave data
- `GameplayScene` listens on `missionDirector.on("wave", wave => spawnWave(wave))`
- `spawnWave(wave)`: iterate `wave.spawns[]`, call `SpawnSystem.spawnEnemy(enemyId, count, spawnPointIds)`
- Remove hardcoded `spawnWave()` from GameplayScene
- Tests: unit test MissionDirector wave scheduling with fake timers

**T13: Score & Combo System**  
- Add `ScoreTracker` class:
  - `addKill(scoreValue)`: increments kill count, updates combo, applies `COMBO_THRESHOLDS` multiplier
  - `comboMultiplier`: 1x / 1.5x / 2x / 3x based on `COMBO_THRESHOLDS = [0, 5, 12, 20]`
  - Combo resets after 3s without kill
  - `getSnapshot()`: returns `{ kills, score, salvage, comboMultiplier }`
- Wire into GameplayScene: `scoreTracker.addKill(enemy.scoreValue)` on kill
- Pass `scoreTracker.getSnapshot()` to ResultsScene via `scene.data` or registry
- Tests: unit test combo thresholds; verify multiplier steps

---

## Grok Image Generation Prompt Templates

Use these exact prompts when calling `grok` with `image_gen`:

```
ship_enemy_pike:
"32x32 pixel art, dark space game, enemy interceptor spacecraft, elongated arrowhead shape, 
sharp angular wings, red-orange color with dark maroon outline, facing upward, 
transparent background, retro arcade style"

pickup_health:
"16x16 pixel art, video game health pickup icon, green medical cross on nearly black background, 
bright lime green outline, glowing effect, retro arcade style, transparent background"

pickup_shield:
"16x16 pixel art, video game shield recharge pickup, cyan hexagonal shape, 
electric blue inner glow, dark background, retro shmup style, transparent background"

pickup_boost:
"16x16 pixel art, energy boost orb pickup, gold/yellow glowing sphere, 
bright amber center, dark space background, retro arcade collectible, transparent background"

bg_stars:
"480x270 pixel art, deep space star field background, very dark navy/black background,
scattered small white and pale cyan stars, varied brightness levels, 
2-3 slightly larger bright stars with cross-shaped lens flare, no planets or ships"
```

---

## Verification Matrix

Every task must pass before merge:
```bash
npm run build     # tsc --noEmit + vite build — 0 type errors
npx vitest run    # 114+ tests passing (count increases as new tests added)
```

Tasks that add new classes must also add unit tests covering:
- Happy path
- Error/edge case (invalid input, empty groups)
- The game logic invariant the code enforces

---

## Suggested Launch Order

```
Parallel batch 1 (can all run at same time):
  T0  grok image_gen sprites
  T1  SpawnSystem
  T2  CollisionSystem  
  T3  FXSystem
  T4  Pickup types

Parallel batch 2 (after T1+T4 merge):
  T5  HealthBar + HudSceneGraph
  T6  PauseMenu + ResultsPanel
  T7  UIBuilder
  T8  MissionBanner + DialoguePanel

Parallel batch 3 (concurrent with batch 2):
  T9  PreloadScene
  T10 MainMenuScene + BriefingScene
  T11 AudioService
  T12 Wave system
  T13 Score/combo
```

Estimated total: 3 parallel waves, ~45-60 minutes wall clock.
