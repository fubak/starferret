# Rewrite Progress

Last verified: 2026-07-11

## Proven Current State

- The former vertical `1942` gameplay scene has been replaced by a perspective-projected
  third-person rail shooter.
- `PerspectiveProjector` maps world `x/y/z` positions into screen coordinates and scale.
- Rapid laser, charged lock-on, smart bomb, boost, brake, barrel roll, shield damage,
  separate wing integrity, score chains, laser upgrades, weak-point bosses, route beacons,
  radio calls, wingmate health, and rescue pressure are active in the gameplay scene.
- All-range missions rotate the arena from edge steering, wrap contacts, render a radar,
  and support a high-energy U-turn.
- The campaign data contains 15 unique mission IDs, valid route edges, rail/all-range
  modes, three vehicle classes, mission briefings, medal thresholds, bosses, and objectives.
- Every mission selects a unique encounter profile with three authored formation/hazard
  beats (45 total), physical collision/damage, timing thresholds, and radio direction.
- Route map, mission briefing, pause, failure/retry, results, medal, standard/hard route,
  and persistent unlock flows are implemented.
- Mission rules now distinguish destruction, fly-through collection, rescue, protect,
  survive, and charge-only objectives; their progress drives accomplished routes.
- Shield/gold rings, laser upgrades, bomb pickups, wing repair, and a midpoint repair
  checkpoint are physical fly-through objects in projected depth.
- All 15 bosses select unique profiles from `RailBosses.ts`: distinct silhouettes, 2–5
  armor-node layouts, core durability, motion envelopes, phase thresholds, phase-two radio,
  and seven implemented projectile grammars.
- Four-player local Battle mode implements Point Match, Battle Royal, and Time Battle.
- Training Flight is a shortened guided simulation. Expert difficulty applies real
  shield, enemy-health, speed, cadence, damage, and score modifiers after 15 medals.
- Players have three craft lives with in-mission replacement deployment; laser level
  carries between campaign missions and resets on craft or wing loss. Craft loss rolls
  route state back to the last physical checkpoint (soft checkpoint at 43% route).
- Wing damage now reduces lateral handling and rapid-laser barrels/damage; repair restores
  flight performance without restoring the lost weapon upgrade.
- Protect objectives now use a physical allied structure, cyan radar contact, hostile-fire
  attrition, live integrity HUD, and a real fifty-percent accomplished threshold.
- Wingmates are visible formation craft, fire support lasers, own named rescue threats,
  and carry health/downed absence state into consecutive missions in a campaign run.
- Radio calls use four original pixel-art squad/command portraits.
- Regent Core records persistent campaign clears and hands off from Results to an original
  animated epilogue before returning to the route map.
- Original transparent rear-view assets exist for interceptor enemies, assault skimmer,
  and combat submersible. The player interceptor uses the existing original Star Ferret ship.
- The renderer is fixed to Phaser Canvas because the rail effects are 2D projection and
  headless/integrated WebGL produced unsupported framebuffer failures.
- All-range contacts no longer stack forever: off-axis pass-throughs do not tax shield,
  wave contacts re-approach once then despawn, ambient spawn density is capped, and
  fighter fire is slightly slower in all-range.
- Cloak bosses use phase-based targetability independent of hit-flash alpha so the core
  cannot become permanently untargetable.
- Rapid-fire acquisition widens during boss fights so armor nodes can be finished.

## Verification Evidence

- `npm run type-check`: passed.
- `npm test`: 144 tests passed across 21 files.
- `npm run build`: passed as part of the Playwright web server startup.
- `npm run e2e`: 19 active integrated tests passed together (one long-form audit is opt-in).
- `npm run e2e:campaign` (`FULL_CAMPAIGN=1`): **passed** — natural-input seven-mission standard
  route (Border Orbit → Shard Belt → Frost Relay → Titan Wastes → Broken Foundry →
  Crown Defense Grid → Regent Core) completed without progression/boss skip hooks,
  persisted unlocks/campaign clear, and reached the ending Credits scene (~7 minutes).
- Focused browser checks subsequently passed for checkpoint rollback, wing degradation,
  physical protect integrity, all-node initialization, and the campaign ending handoff.
- Captured visual states:
  - `test-results/rail-menu.png`
  - `test-results/rail-combat.png`
  - `test-results/all-range.png`
  - `test-results/skimmer.png`
  - `test-results/submersible.png`
  - `test-results/boss-encounter.png`
  - `test-results/results.png`
  - `test-results/battle-mode.png`
  - `test-results/authored-encounter.png`
  - `test-results/campaign-cleared.png`
  - `test-results/campaign-ending.png`
  - `test-results/natural-campaign-ending.png`
- The rail and all-range frames were visually inspected for hierarchy, perspective,
  vehicle silhouette, radar/HUD legibility, mission art, and reference-lock drift.

## Not Yet Proven / Remaining Work

- Battle Point Match has movement/fire coverage; Royal and Time selection/state are covered,
  but automated tests do not yet play either mode to a natural winner.
- Environment reuse has been reduced with dedicated Abyssal Bloom, Frost Relay, Titan Wastes,
  and Polluted Meridian art, but several remaining nodes still share background families.
- A dedicated in-game portrait screenshot is still optional.

## Completion Status

The requested Star Fox 64-style rewrite is **functionally complete against the definition of
done in `starferret-game-design.md` for the campaign path**: fifteen missions, rail and
all-range modes, three vehicles, core combat loop, squad/radio, bosses, menus, training,
Expert modifiers, and battle mode entry are implemented and regression-tested. The full
standard route is now proven with ordinary natural input end-to-end.

Remaining polish (Battle Royal/Time natural winners, additional environment uniqueness)
does not block the core replica claim, but is still open for higher fidelity.
