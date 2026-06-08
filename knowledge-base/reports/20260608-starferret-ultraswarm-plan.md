# Starferret Ultraswarm Plan

**Date:** 2026-06-08  
**Project:** starferret — Phaser 3 + TypeScript + Vite pixel-art shmup (480×270, pixelArt:true)  
**Gate:** `npm run build && npx vitest run` (114 tests passing at plan time)

---

## Summary

Starferret has a working core: PlayerShip with ChargeCannon (4-stage hold-to-charge), EnemyAI (needle/pike FSM), PoolManager, MissionDirector (6 missions), CombatSystem, InputService, and FixedTimestepper. The remaining gaps fall into four categories: art assets (none exist beyond ship_player), core gameplay systems (spawn, collision, FX, pickups), HUD/UI scenes, and meta-scenes (main menu, briefing, audio, wave sequencing, score). This plan covers 13 CLI tasks across 5 sequential phases, structured to avoid file conflicts and be safe for parallel ultraswarm execution.

A separate cleanup task (T-SEC) removes security theater from FixedTimestepper — the hardening has a real closure-bypass hole, breaks under minification, and has no legitimate purpose given first-party-only callers.

---

## Task Table

### Phase 0 — Sequential Prerequisites (run T0 + T-SEC in parallel)

| ID | Task | CLI | Risk | Files |
|----|------|-----|------|-------|
| T0 | Generate 5 sprites via grok image_gen: `ship_enemy_pike` (32×32 top-down pixel art), `pickup_health` (16×16), `pickup_shield` (16×16), `pickup_boost` (16×16), `bg_stars` (480×270 tiled starfield). Save to `public/assets/sprites/` with exact filenames. | grok | routine | `public/assets/sprites/*.png` |
| T-SEC | Strip FixedTimestepper security theater: remove vm sandbox, regex callback scan, and global method mutation. Delete `tests/security/security.test.ts`. Gate must pass after. | grok | routine | `src/game/core/FixedTimestepper.ts`, `tests/security/security.test.ts` |

Gate must pass before Phase 1 begins.

---

### Phase 1 — Core Systems (parallel, after Phase 0)

| ID | Task | CLI | Risk | Files |
|----|------|-----|------|-------|
| T1+T2 | **SpawnSystem + CollisionSystem (merged):** Implement `SpawnSystem` (data-driven from `enemies.json`, replaces `GameplayScene.spawnWave()`) and `CollisionSystem` (extract all `physics.add.overlap` calls from GameplayScene into a service). Both tasks touch `GameplayScene.ts` — merged to prevent conflicts. | grok | **high** | `src/game/systems/SpawnSystem.ts` (new), `src/game/systems/CollisionSystem.ts` (new), `src/game/scenes/GameplayScene.ts` |
| T3 | **FXSystem:** Particle emitters for explosion and hit effects. New file, no shared conflicts. | agy | routine | `src/game/systems/FXSystem.ts` (new) |
| T4 | **Pickup entities:** `health_small`, `shield_cell`, `boost_orb` — entities that call `PlayerShip.healHull()` / `boostShield()` on contact. API already exists. | grok | routine | `src/game/entities/pickups/` (new) |

---

### Phase 2 — HUD & UI (parallel, after Phase 1)

| ID | Task | CLI | Risk | Files |
|----|------|-----|------|-------|
| T5 | **HealthBar + HudSceneGraph:** New Phaser HUD scene rendering health/shield bars. | gemini | routine | `src/game/scenes/HudScene.ts` (new) |
| T6 | **PauseMenu + ResultsPanel:** Pause scene (ESC already wired in GameplayScene) and end-of-mission results panel. | gemini | routine | `src/game/scenes/PauseScene.ts` (modify), `src/game/scenes/ResultsScene.ts` (new) |
| T7 | **UIBuilder:** Remove inline HUD wiring from `GameplayScene.create()` and launch HudScene instead. Must run after T1+T2 so GameplayScene is stable. | grok | **high** | `src/game/scenes/GameplayScene.ts`, `src/game/ui/UIBuilder.ts` (new) |
| T8 | **MissionBanner + DialoguePanel:** Banner/dialogue components that read MissionDirector events. | agy | routine | `src/game/ui/MissionBanner.ts` (new), `src/game/ui/DialoguePanel.ts` (new) |

---

### Phase 3+4 — Scenes, Audio & Data (parallel, after Phase 2)

| ID | Task | CLI | Risk | Files |
|----|------|-----|------|-------|
| T9 | **PreloadScene:** Load real asset files produced by T0. Must reference exact keys matching Phase 0 filenames. | grok | routine | `src/game/scenes/PreloadScene.ts` |
| T10 | **MainMenuScene + BriefingScene:** Title screen and pre-mission briefing. Reads MissionDirector data. | gemini | routine | `src/game/scenes/MainMenuScene.ts` (new), `src/game/scenes/BriefingScene.ts` (new) |
| T11 | **AudioService:** Phaser.Sound wrapper. Must implement graceful no-op when a key is missing — never call `this.sound.play(key)` without checking `this.sound.get(key)` first. | agy | routine | `src/game/systems/AudioService.ts` (new) |
| T12 | **Wave system:** Wire `MissionDirector.loadMission → mission.waves[] → SpawnSystem`. Depends on SpawnSystem from T1+T2 and MissionDirector event interface. | grok | **high** | `src/game/systems/MissionDirector.ts`, `src/game/systems/SpawnSystem.ts` |
| T13 | **ScoreTracker:** Score accumulation with combo multiplier. Integrates with MissionDirector kill events. | grok | routine | `src/game/systems/ScoreTracker.ts` (new) |

---

## Dependency Chain

```
Phase 0:  T0 ─┬─ (parallel) ─── T-SEC
              │
              └──────────────────────────────────────────────────────────────┐
                                                                              ▼
Phase 1:  T1+T2 (merged) ─┬─ (parallel) ─── T3
                           └─ (parallel) ─── T4
                                             │
                                             └──────────────────────────────┐
                                                                             ▼
Phase 2:  T5 ─┬─ (parallel) ─── T6
              ├─ (parallel) ─── T7  ← depends on T1+T2 being stable
              └─ (parallel) ─── T8
                                │
                                └────────────────────────────────────────────┐
                                                                              ▼
Phase 3+4: T9 ─┬─ (parallel) ─── T10
               ├─ (parallel) ─── T11
               ├─ (parallel) ─── T12  ← depends on T1+T2 (SpawnSystem)
               └─ (parallel) ─── T13
```

Total: **13 CLI tasks** (T1+T2 counts as one merged task).

---

## Top 3 Risks

### 1. T1+T2 GameplayScene conflict (critical)
T1 (SpawnSystem extraction) and T2 (CollisionSystem extraction) both modify `GameplayScene.ts`. If run as separate tasks by two CLIs, they produce conflicting diffs with no clean merge path. **This merge is non-negotiable.** A single CLI must handle both extractions in one pass.

### 2. T0 sprite path / format mismatch
grok image_gen produces PNGs, but `PreloadScene` (T9) must reference them by exact key names. If grok saves to the wrong path or uses wrong filenames, T9 loads broken assets silently — Phaser won't throw until the key is used at runtime. The T0 prompt must specify:
- Output directory: `public/assets/sprites/`
- Exact filenames: `ship_enemy_pike.png`, `pickup_health.png`, `pickup_shield.png`, `pickup_boost.png`, `bg_stars.png`
- Dimensions as described above

### 3. T11 AudioService crashing on missing keys
Phaser.Sound throws if `this.sound.play('key')` is called on an unloaded key. Since no audio files exist yet, any scene that triggers audio will crash the game silently if T11 doesn't guard every call. The T11 prompt must explicitly require: check `this.sound.get(key)` before `play(key)`; no-op if the sound is not loaded.

---

## Gate Advice

The gate (`npm run build && npx vitest run`) catches TypeScript compilation errors and unit logic regressions. It **does not** catch:
- Broken Phaser scene wiring (e.g., wrong scene key, missing scene in config)
- Missing or miskeyed asset references (Phaser fails at runtime, not build time)
- Scene lifecycle bugs (onCreate/update called in wrong order)

**Mitigations per task:**
- **High-risk tasks (T1+T2, T7, T12):** Prompt must require `npx tsc --noEmit` after changes and at least one new unit test exercising the new system's public interface.
- **T9 (PreloadScene):** Add a unit test that asserts expected asset keys are present in the loader config — testable without a browser.
- **Post-swarm:** A manual smoke-test in the browser is required to verify scene wiring end-to-end. The gate is necessary but not sufficient.

---

## Challenger Notes — FixedTimestepper Security Theater

The existing `FixedTimestepper` security hardening (`vm.runInNewContext` sandbox, regex-based callback scanning, global `Object.defineProperty`/`Reflect` mutation) has three concrete problems:

1. **Closure bypass:** Outer-scope bindings evade the regex scan entirely. `const p = process; const cb = (d, c) => p.env` has no blocked keyword in the function body.
2. **Minification breaks it in production:** Vite/esbuild renames `process` to single-letter identifiers. The regex `/\bprocess\b/` misses minified output — security degrades to zero in the shipped game.
3. **No legitimate attack surface:** The only callers of `FixedTimestepper.step()` are first-party (`GameplayScene.update`). There is no untrusted code injection path. The hardening protects against a threat that doesn't exist.

**Action (T-SEC):** Remove all security hardening from `FixedTimestepper.ts`, restore it to a clean accumulator. Delete `tests/security/security.test.ts`.

---

## Working Systems (reference)

| System | File | Status |
|--------|------|--------|
| PlayerShip | `src/game/entities/player/PlayerShip.ts` | Complete |
| ChargeCannon | `src/game/weapons/ChargeCannon.ts` | Complete (4-stage, 0/300/700/1100ms) |
| EnemyAI (needle/pike) | `src/game/ai/EnemyAI.ts` | Complete |
| PoolManager | `src/game/core/PoolManager.ts` | Complete |
| MissionDirector | `src/game/systems/MissionDirector.ts` | Complete (6 missions loaded) |
| CombatSystem | `src/game/systems/CombatSystem.ts` | Complete |
| InputService | `src/game/systems/InputService.ts` | Complete |
| FixedTimestepper | `src/game/core/FixedTimestepper.ts` | Complete (pending T-SEC cleanup) |
