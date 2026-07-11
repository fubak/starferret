# Star Ferret — Technical Design

## Runtime

- Engine: Phaser 3.90
- Language: TypeScript 5.9
- Bundler: Vite 7
- Renderer: Phaser Canvas at 960×540, scaled with `FIT`
- Unit tests: Vitest
- Browser tests: Playwright
- Persistence: version-tolerant `localStorage` through `SaveService`

Canvas is intentional. The active game uses deterministic 2D perspective projection,
not GPU 3D, and Canvas works on headless/integrated environments where WebGL framebuffer
creation failed during browser verification.

## Scene Flow

```text
Boot → Preload → MainMenu → Briefing → Gameplay → Results
                         ↘ Credits      ↕ Pause
```

- `MainMenuScene`: full 15-node route graph and campaign entry.
- `BriefingScene`: mission, location, vehicle, mode, objective, medal target.
- `GameplayScene`: active rail/all-range simulation and HUD.
- `PauseScene`: resume, restart current mission, abort to route map.
- `ResultsScene`: score, hits, chain, medal, squad, route unlock, retry/continue.
- `BattleScene`: four-player wraparound arena and three VS rulesets.

## Perspective Model

`PerspectiveProjector` receives a rail-space point:

```ts
interface RailPoint { x: number; y: number; z: number }
```

- `x`: lateral offset from the route centre.
- `y`: vertical offset from the horizon.
- `z`: forward distance from the player.

Projection uses:

```text
scale = focalLength / (focalLength + z)
screenX = width / 2 + x × scale
screenY = horizonY + y × scale
```

The current camera is 960×540 with horizon `188` and focal length `300`. Targets are
sorted by derived depth, scaled from their projected distance, and hidden outside the
camera's supported z range.

## Rail Simulation

- Route progress advances at 160 units/second.
- Boost multiplies route speed by 1.75; brake multiplies by 0.55.
- Formations spawn at forward z values and approach by reducing z each fixed frame.
- Tunnel rings use the same projector, offset by route distance, to make forward motion
  visible even when the background is static.
- Targets that cross the near plane collide with the player in rail mode.

## All-Range Simulation

- Edge steering derives a yaw delta from horizontal reticle displacement.
- Arena rotation applies a 2D rotation to each root target's x/z coordinates.
- Contacts behind the player wrap through the arena rather than being destroyed.
- Radar maps x/z offsets to a circular screen-space scope and draws current heading.
- U-turn rotates heading by π, remaps contact depth, and grants a short invulnerability window.

## Combat Data

The gameplay scene currently holds lightweight runtime objects rather than Arcade Physics
sprites:

```ts
interface RailTarget {
  kind: "fighter" | "ace" | "beacon" | "boss" | "boss-part";
  x: number; y: number; z: number;
  vx: number; vy: number; speed: number;
  hp: number; maxHp: number; radius: number;
  display: Phaser.GameObjects.Image | Phaser.GameObjects.Arc;
}
```

Laser targeting compares the reticle to each projected target in screen space. The
closest valid target inside the larger of acquisition radius and projected target radius
wins. Boss cores are excluded while any child armor node remains.

Enemy projectiles use screen-space travel after being emitted from a projected target.
This keeps collision behavior predictable while the source target continues moving in z.

`RailBosses.ts` defines 15 boss profiles. Each profile owns geometry, core HP, armor-node
coordinates and durability, movement envelope, phase-two threshold/cadence, radio call,
and one of seven fire grammars: aimed, fan, burst, radial, spiral, lattice, or swarm.

`WingPerformance.ts` is the pure source of wing-dependent handling, active laser-barrel
offsets, rapid-fire damage multipliers, and first-break detection. `GameplayScene` consumes
the same result for flight and weapon behavior, preventing HUD/runtime drift.

Protect missions spawn a friendly `protected` rail target with independent integrity. It is
excluded from lock-on and smart bombs, appears cyan on all-range radar, takes deterministic
attrition when enemies fire, and supplies the route-objective result at mission completion.

## Audio Identity

Every mission has a distinct `musicKey`. Six original loops come from `gen_audio.py`; nine
additional deterministic loops come from `gen_mission_music.py`. Both pipelines generate
mono 16-bit PCM WAV assets with the same square-wave/sine/noise chiptune vocabulary, so the
campaign changes theme per node without changing its overall sonic identity.
Boss warning switches to a dedicated engagement loop; losing a craft restores the mission
route theme while the player restarts from the checkpoint.

## Vehicle Configuration

Mission data selects one of three vehicles:

- Interceptor: 200 shield, normal vertical range, 3 bombs.
- Skimmer: 260 shield, 22% damage reduction, narrow vertical range, 12% laser bonus, 2 bombs.
- Submersible: 220 shield, broad vertical range, 45% charge bonus, 4 bombs.

Each vehicle uses a separate transparent rear-view texture loaded by `PreloadScene`.

Expert difficulty is stored in the game registry for the active session. It applies a
0.75 shield multiplier, 1.3 enemy-health multiplier, 1.14 approach-speed multiplier,
1.35 incoming-damage multiplier, faster formation cadence, and 1.5 score multiplier.

## Campaign Data

`RailCampaign.ts` is the authoritative route graph. Every `RailMission` includes:

- stable ID and display/location names;
- rail or all-range mode;
- vehicle class;
- background and music keys;
- boss name and semantic color;
- route duration and medal hit threshold;
- briefing, optional objective, radio lines;
- zero, one, or two next-mission IDs.

Unit tests prove there are 15 unique IDs, all route edges resolve, and all three vehicle
classes are represented.

## Persistence

`SaveService` normalizes older/corrupt saves and stores:

- best score per mission;
- completed missions;
- unlocked missions;
- medals;
- expert unlock after 15 medals;
- audio volumes;
- legacy salvage/upgrades fields retained for save compatibility.

No mission completion claim should depend on legacy upgrade fields.

## Test Hooks

`window.__SF` exposes browser state and test-only progression controls used by Playwright:

- mission ID and mode;
- player position, shield, vehicle, and texture;
- projected target source coordinates;
- route progress;
- combat inventory/state;
- all-range yaw and U-turn cooldown.
- encounter profile/beat and physical hazard identity;
- wingmate health, visibility, rescue ownership, and campaign continuity;
- deterministic encounter, boss, craft-loss, and route-completion triggers.

`?test=1` auto-launches Border Orbit. `?test=<missionId>` auto-launches a named mission.
These routes still pass through MainMenu and Briefing so preload and scene lifecycle remain real.

`?battle=1` opens Battle mode for browser tests. `?training=1` opens the guided simulation.
`?difficulty=expert` selects Expert in test runs; normal users can toggle it from the route
map only after earning all medals.

The default `npm run e2e` suite stays bounded. `npm run e2e:campaign` enables a separate
12-minute-budget audit that flies the seven-node standard route with normal boost, fire,
roll, bomb, charged-lock, U-turn, Results, and Briefing inputs; it never calls progression
or boss-completion hooks.

## Known Architectural Debt

- Legacy vertical-scroller entities/systems remain in the repository because their unit tests
  still cover earlier modules; they are not instantiated by the active gameplay scene.
- `GameplayScene` owns too many responsibilities and should be decomposed into rail world,
  combat, squad, objective, boss, and HUD systems as mission-specific behavior grows.
- Ambient random formation generation is not seeded in the new rail scene yet; the three
  major set-piece thresholds per mission are data-authored in `RailEncounters.ts`.
- Bosses and objective conditions are data-selected but their runtime strategies still live
  inside the large gameplay scene rather than isolated scene collaborators.
