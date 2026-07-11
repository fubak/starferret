# Star Ferret — Game Purpose and Design Goals

## Purpose

`Star Ferret` is an original-character browser game whose play structure recreates the
core appeal of `Star Fox 64`: fast third-person rail shooting, free-aim combat in depth,
squadron radio drama, score chasing, alternate routes, vehicle changes, and selected
360-degree arena battles.

The game is not meant to be a generic top-down shooter or a `1942` adaptation. The
player fantasy is piloting an agile combat craft through a cinematic path while enemies,
hazards, allies, and objectives move through a projected 3D field.

## Product Goals

1. **Immediate flight feel.** Movement, aiming, boost, brake, barrel roll, U-turn, and
   projectiles must read as depth-axis flight from the first encounter.
2. **Mechanical feature parity.** Rapid lasers, charged lock-on shots, area bombs,
   defensive rolls, boost/brake energy, wing damage, health recovery, weak-point bosses,
   rail missions, all-range encounters, and alternate vehicles all belong in the core loop.
3. **A squad, not a lone ship.** Three wingmates report threats, request rescues, retain
   health through a mission, and affect medals and route outcomes.
4. **Replayable campaign routing.** Fifteen missions form a branching graph. Optional
   objectives reveal harder routes; completed missions, scores, medals, and unlocks persist.
5. **Arcade mastery.** Hits, score chains, laser upgrades, intact wings, squad survival,
   route execution, and medal thresholds give each mission a repeatable mastery target.
6. **Original expression.** Star Ferret uses its own ferret crew, Umber Crown faction,
   ship silhouettes, mission names, dialogue, audio, art, and UI. Nintendo names, logos,
   character likenesses, quoted dialogue, level geometry, and extracted assets are not used.

## Core Loop

1. Choose an unlocked node on the campaign route map.
2. Read the mission briefing, vehicle, mode, optional route objective, and medal target.
3. Fly a rail route or enter an all-range arena.
4. Defeat formations, protect wingmates, collect upgrades, and clear the route condition.
5. Destroy boss armor nodes and expose its core.
6. Receive a mission complete/accomplished result, score, medal, and route unlocks.
7. Continue toward the Regent Core or replay a node for a higher score.

Training Flight runs a shortened guided version of Border Orbit with timed movement,
weapon, boost/brake, roll, and route-objective instruction. It does not alter campaign progress.

## Controls

| Input | Action |
| --- | --- |
| Mouse or `WASD` / arrows | Fly and move the aiming reticle |
| `LMB` or `Space` | Rapid laser |
| Hold/release `RMB` or `C` | Charge and release a lock-on shot |
| `B` | Smart bomb; damages all visible threats and clears hostile fire |
| `Shift` | Boost; consumes thrust gauge and increases route speed |
| `Ctrl` | Brake; consumes thrust gauge and slows the route |
| `Q` / `E` | Left/right barrel roll; brief invulnerability and projectile reflection |
| `X` | U-turn in all-range missions |
| `Esc` | Pause |

## Flight and Combat

### Perspective

World targets use lateral `x`, vertical `y`, and forward `z` coordinates. A deterministic
perspective projector converges distant targets on the horizon and scales them as they
approach. The player remains in the foreground while the reticle moves freely over the
combat volume and the craft follows with deliberate lag.

### Weapons

- Rapid laser: twin tracers, three upgrade levels, faster rate and higher damage at each level.
- Charged lock-on: larger acquisition radius and burst damage; a full charge splashes
  nearby targets. The submersible's charged sonar shot receives a damage bonus.
- Smart bomb: limited ammunition, full-screen damage, hostile projectile clear, camera flash.
- Bosses: two to five profile-specific armor nodes must be destroyed before the core can
  be targeted normally. Every boss changes movement and fire cadence in phase two.

### Defense and Damage

- Shield is the primary health pool.
- Left and right wings take localized damage and contribute to medal performance.
- Damaged wings reduce handling; a destroyed wing removes its laser barrel, reduces rapid
  damage, and drops campaign laser power to level I until another upgrade is collected.
- Barrel rolls grant a short invulnerability window and clear nearby enemy shots.
- Skimmer armor reduces incoming damage; vehicle shield totals differ.
- Falling to zero shield consumes a craft and deploys a replacement with base lasers;
  the replacement restarts from the last checkpoint. Losing the final craft ends the mission.

### Squadron

- `Kite`, `Mica`, and `Bramble` fly visible support craft and fire non-finishing support lasers.
- Squadron health and downed absence carry through consecutive missions in a campaign run.
- Radio calls communicate mission context, danger, system state, and rescue requests.
- Rescue pressure periodically spawns an ace owned by the threatened wingmate; destroying
  that ace explicitly restores the same pilot's health.
- Medals require the mission hit threshold and all three wingmates surviving.

## Mission Modes

### 3D Scroll / Rail

- The route advances continuously through projected space.
- Boost and brake change route speed.
- Enemy formations approach from the horizon and can collide with the player.
- Route beacons act as optional conditions for hard-path unlocks.

### All-Range

- Moving the reticle toward the screen edges rotates the arena around the player.
- Contacts can wrap behind the player and re-enter the forward view.
- A circular radar shows player heading, enemies, and boss position.
- `X` performs a 180-degree U-turn with a short invulnerability window.

## Vehicles

| Vehicle | Role | Mechanical identity |
| --- | --- | --- |
| Interceptor | Default air/space craft | Balanced shield, full vertical freedom, three bombs |
| Assault skimmer | Ground-route vehicle | 260 shield, reduced incoming damage, limited vertical travel, two bombs |
| Combat submersible | Underwater vehicle | 220 shield, wider vertical travel, stronger charge/sonar shot, four bombs |

## Campaign

The route graph contains fifteen playable mission definitions:

1. Border Orbit
2. Shard Belt
3. Verdant Monolith
4. Frost Relay
5. Titan Wastes
6. Glass Canyon
7. Orbital Ambush
8. Magma Hive
9. Abyssal Bloom
10. Polluted Meridian
11. Broken Foundry
12. Nebula Graveyard
13. Crown Defense Grid
14. Citadel Run
15. Regent Core

Not every mission appears in a single campaign run. Standard and accomplished outcomes
unlock different edges, and the route converges on one of the two final approaches before
Regent Core.

## Presentation Direction

- Full-bleed mission art beneath code-native perspective geometry.
- Void/dark instrument canvas, sharp white telemetry, compact uppercase monospace labels.
- Orange/gold only for route objectives, warnings, medals, and critical boss information.
- Cyan for shields, lock-on state, radar, and active flight systems.
- Original colorful vehicle and environment art provides warmth against the technical HUD.
- No rounded dashboard cards, generic gradients, or detached menu chrome.

## Battle Mode

Four local pilots share one wraparound arena. The mode-select screen supports:

- Point Match: first pilot to 10 hits;
- Battle Royal: three lives, last active pilot wins;
- Time Battle: highest score after 90 seconds.

P1 uses WASD/Space, P2 arrows/Enter, P3 IJKL/O, and P4 TFGH/Y.

## Expert Difficulty

All 15 medals unlock Expert. Expert reduces vehicle shields to 75%, increases enemy
health and approach speed, accelerates formations, raises incoming damage, and awards a
1.5× score premium.

## Definition of Done

Completion of the full rewrite requires authoritative evidence for all of the following:

- fifteen reachable and completable missions across the campaign graph;
- rail and all-range flight modes with distinct handling;
- interceptor, skimmer, and submersible visuals and mechanics;
- laser levels, charge lock, bombs, boost, brake, rolls, U-turns, shield and wing damage;
- squad rescue/state, mission radio, route conditions, boss weak points, score and medals;
- menu, briefing, pause, results, retry, credits, persistent route progress and expert unlock;
- mission-specific encounters/objectives and a full beginning-to-ending campaign path;
- guided training, medal-gated Expert behavior, and all three four-player battle modes;
- passing type, unit, build, and browser tests plus visual inspection of representative states.

This document defines the target. `docs/progress.md` records what current evidence has
actually proven; it must not claim completion simply because a narrower automated test passes.
