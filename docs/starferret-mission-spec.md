# Star Ferret — Mission Specification

`src/game/rail/RailCampaign.ts` is authoritative for identifiers, route edges, modes,
vehicles, durations, medal targets, briefings, radio, backgrounds, music, and boss names.

## Route Graph

```text
Border Orbit
├─ Shard Belt ─┬─ Frost Relay → Titan Wastes → Broken Foundry
│              └─ Orbital Ambush → Nebula Graveyard
└─ Verdant Monolith ─┬─ Glass Canyon ─┬─ Magma Hive → Polluted Meridian
                     │                └─ Abyssal Bloom → Polluted Meridian
                     └─ Orbital Ambush

Polluted Meridian ─┬─ Broken Foundry → Crown Defense Grid ─┐
                   └─ Nebula Graveyard ─┬─ Crown Defense Grid ─┤
                                       └─ Citadel Run ─────────┤
                                                               ↓
                                                         Regent Core
```

The first `next` entry is the standard route. The second is unlocked by an accomplished
outcome. A normal run visits only part of the 15-mission graph.

## Mission Matrix

| # | Mission | Mode | Vehicle | Encounter profile | Boss | Authored objective target |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Border Orbit | Rail | Interceptor | Blockade Run | Corsair Carrier | Four route beacons |
| 2 | Shard Belt | Rail | Interceptor | Shard Storm | Crusher Array | Navigation gates, wings intact |
| 3 | Verdant Monolith | All-range | Interceptor | Living Basin | Vine Sentinel | Rescue every wingmate |
| 4 | Frost Relay | All-range | Interceptor | Whiteout | Mimic Squadron | Protect relay, identify ace |
| 5 | Titan Wastes | Rail | Skimmer | Ruin Chase | Bone Golem | Three distress capsules |
| 6 | Glass Canyon | Rail | Interceptor | Crystal Gauntlet | Razor Mole | Crystal gates, wings intact |
| 7 | Orbital Ambush | All-range | Interceptor | Perimeter Siege | Saucer Prime | Protect outpost integrity |
| 8 | Magma Hive | Rail | Interceptor | Caldera Descent | Brood Furnace | Cooling vents |
| 9 | Abyssal Bloom | Rail | Submersible | Sonar Descent | Pearl Leviathan | Charged-sonar samples |
| 10 | Polluted Meridian | Rail | Interceptor | Low-Altitude Raid | Tidal Refinery | Searchlights |
| 11 | Broken Foundry | Rail | Skimmer | Foundry Express | Iron Centipede | Eight track switches |
| 12 | Nebula Graveyard | Rail | Interceptor | Ghost Convoy | Wraith Frigate | Five signal buoys |
| 13 | Crown Defense Grid | All-range | Interceptor | Pylon Breach | Grid Sentinel | Six shield pylons |
| 14 | Citadel Run | Rail | Interceptor | Trench Assault | Regent Dreadnought | Squad and wings intact |
| 15 | Regent Core | All-range | Interceptor | Throne Illusion | Umber Regent | Identify the true core |

## Shared Mission Contract

Every mission must eventually provide:

1. short title/briefing sequence;
2. at least three authored formation or hazard beats;
3. at least one wingmate rescue opportunity;
4. an optional condition with visible progress and explicit success/failure feedback;
5. checkpoint/recovery beat;
6. boss introduction, distinct attack grammar, destructible armor, exposed core phase;
7. complete/accomplished result, score, medal evaluation, and valid next-route unlock.

## Current Implementation Status

Every mission now selects a unique three-beat encounter profile from
`src/game/rail/RailEncounters.ts`. Each beat has an authored formation, physical hazard
set, timing threshold, and radio call. Objectives use their listed destroy, collect,
rescue, protect, survive, or charged-shot rules. Bosses select distinct movement, fire,
visibility, silhouette, armor layout, core durability, and phase-two behavior from 15
profiles in `src/game/rail/RailBosses.ts` and seven projectile grammars.

Protect missions spawn a physical allied structure with radar presence and live integrity;
enemy fire, not squad HUD health, drives their fifty-percent route condition. Craft loss
restarts at the midpoint checkpoint while preserving earned objective progress.

The remaining proof gap is full-duration browser playthrough coverage for complete routes;
the node/boss smoke suite proves launch and boss initialization but not every naturally
timed beat or every possible route outcome.
