# Star Ferret Mission Spec

## Purpose

This document turns the campaign into concrete mission content. Use it to build mission JSON, Tiled maps, dialogue, checkpoints, wave groups, and boss intros.

Global mission rules:

- mission length target: `7-10` minutes
- each mission has `3` checkpoints
- each mission has one optional objective for extra salvage
- each mission ends with one boss arena

## Mission 1: Border Orbit

### Identity

- ID: `border_orbit`
- Display name: `Border Orbit`
- Tile theme: refinery platform in low orbit
- Background stack:
  - `bg_border_orbit_far`
  - `bg_border_orbit_mid`
  - `bg_border_orbit_near`
- Music: `music_border_orbit`
- World size: `4096x4096`

### Objectives

1. Destroy `10` incoming fighters
2. Escort one tanker through debris field
3. Destroy `Corsair Carrier`

Optional objective:

- rescue `3` stranded engineers for `+150` salvage

### Checkpoints

- `cp_opening_platform`
- `cp_debris_lane`
- `cp_pre_boss_dock`

### Enemy Plan

- opening wave: `6` Needle Drones + `2` Pike Interceptors
- wave 2: `4` turrets on dock perimeter + `4` drones
- escort phase: `3` timed fighter waves, each `5` enemies
- pre-boss gauntlet: `2` Bramble Bombers + `4` interceptors

### Hazards

- drifting debris chunks
- electrified cargo rails
- moving refinery arms

### Boss Arena

- wide circular dock
- sparse cover pylons
- top-left and top-right fighter launch points

## Mission 2: Glass Canyon

### Identity

- ID: `glass_canyon`
- Display name: `Glass Canyon`
- Tile theme: orange crystal canyon
- Background stack:
  - `bg_glass_canyon_far`
  - `bg_glass_canyon_mid`
  - `bg_glass_canyon_near`
- Music: `music_glass_canyon`
- World size: `4096x4096`

### Objectives

1. Clear canyon turrets
2. Survive crystal collapse section
3. Destroy `Razor Mole`

Optional objective:

- destroy `8` crystal growths for `+100` salvage

### Checkpoints

- `cp_canyon_gate`
- `cp_crystal_bridge`
- `cp_burrow_arena`

### Enemy Plan

- opening: `4` turrets + `4` drones
- mid canyon: `6` interceptors + `2` snipers on cliffs
- collapse section: infinite small waves for `45` seconds, cap active enemies at `8`
- pre-boss: `2` Bramble Bombers + `2` turrets

### Hazards

- falling crystal shards
- narrow rock corridors
- reflective crystal that briefly obscures projectile color

### Boss Arena

- oval pit
- four crystal pillars used as line-of-sight blockers
- burrow tunnels at cardinal directions

## Mission 3: Verdant Monolith

### Identity

- ID: `verdant_monolith`
- Display name: `Verdant Monolith`
- Tile theme: alien jungle ruins
- Background stack:
  - `bg_verdant_monolith_far`
  - `bg_verdant_monolith_mid`
  - `bg_verdant_monolith_near`
- Music: `music_verdant_monolith`
- World size: `4096x4096`

### Objectives

1. Disable two overgrowth towers
2. Defend the relay while scan completes
3. Destroy `Vine Sentinel`

Optional objective:

- collect `5` ancient data caches for `+140` salvage

### Checkpoints

- `cp_ruin_entry`
- `cp_scan_circle`
- `cp_heart_grove`

### Enemy Plan

- opening ambush: `8` Scarab Swarm
- tower one: `3` turrets + `4` drones
- tower two: `1` Pulse Engineer + `4` interceptors
- relay defense: `60` second survival with alternating swarm and bomber entries

### Hazards

- slowing spore clouds
- vine lashes from wall props
- destructible cocoon pods that release swarm units

### Boss Arena

- circular grove with broken pillars
- center heart tree object
- outer ring of root cover

## Mission 4: Nebula Graveyard

### Identity

- ID: `nebula_graveyard`
- Display name: `Nebula Graveyard`
- Tile theme: fleet wreckage in blue-purple nebula
- Background stack:
  - `bg_nebula_graveyard_far`
  - `bg_nebula_graveyard_mid`
  - `bg_nebula_graveyard_near`
- Music: `music_nebula_graveyard`
- World size: `4096x4096`

### Objectives

1. Recover three black boxes
2. Survive minefield crossing
3. Destroy `Wraith Frigate`

Optional objective:

- destroy `12` cloaked mines for `+160` salvage

### Checkpoints

- `cp_wreck_entry`
- `cp_minefield`
- `cp_ghost_drydock`

### Enemy Plan

- opening: `4` interceptors + `2` snipers
- black-box sites: mixed waves with one elite ace appearing at site three
- minefield crossing: small drone trickle every `8` seconds
- pre-boss: `1` Crown Ace + `4` interceptors

### Hazards

- drifting mines
- low-visibility nebula clouds
- wrecked hulls with tight corridors

### Boss Arena

- dead shipyard slab
- broken capital-ship ribs as cover
- cloaking flicker lights at arena edges

## Mission 5: Magma Hive

### Identity

- ID: `magma_hive`
- Display name: `Magma Hive`
- Tile theme: volcanic biomechanical hive
- Background stack:
  - `bg_magma_hive_far`
  - `bg_magma_hive_mid`
  - `bg_magma_hive_near`
- Music: `music_magma_hive`
- World size: `4096x4096`

### Objectives

1. Destroy two brood nests
2. Vent reactor pressure
3. Destroy `Brood Furnace`

Optional objective:

- seal `4` lava leaks for `+150` salvage

### Checkpoints

- `cp_hive_entry`
- `cp_reactor_lift`
- `cp_furnace_chamber`

### Enemy Plan

- opening: Scarab rush `x10`
- nest one: `2` bombers + `6` swarm units
- nest two: `1` Pulse Engineer + `2` turrets + `4` interceptors
- reactor vent: `50` second survival with swarm cap `12`

### Hazards

- lava vent eruptions
- heat shimmer distortion
- corrosive brood sludge pools

### Boss Arena

- square chamber with lava channels
- four vent pillars around center
- outer walk ring for kiting

## Mission 6: Citadel Run

### Identity

- ID: `citadel_run`
- Display name: `Citadel Run`
- Tile theme: fortress trench and command core
- Background stack:
  - `bg_citadel_run_far`
  - `bg_citadel_run_mid`
  - `bg_citadel_run_near`
- Music: `music_citadel_run`
- World size: `4096x4096`

### Objectives

1. Break the outer shield gate
2. Destroy three command relays
3. Destroy `Regent Dreadnought`

Optional objective:

- finish trench section under `150` seconds for `+200` salvage

### Checkpoints

- `cp_outer_wall`
- `cp_relay_ring`
- `cp_command_core`

### Enemy Plan

- opening trench: turret gauntlet with `8` turrets and `6` fighters
- relay ring: alternating ace and engineer encounters
- final approach: `2` Bramble Bombers + `1` Crown Ace + `6` interceptors

### Hazards

- laser gate sweeps
- collapsing trench panels
- command core shockwave emitters

### Boss Arena

- large rectangular command bay
- four outer cover pillars
- rear wall command core socket

## Salvage Rewards

Base salvage by mission:

| Mission | Clear Reward | Optional Reward |
| --- | ---: | ---: |
| Border Orbit | `80` | `150` |
| Glass Canyon | `90` | `100` |
| Verdant Monolith | `100` | `140` |
| Nebula Graveyard | `110` | `160` |
| Magma Hive | `120` | `150` |
| Citadel Run | `150` | `200` |

Rank bonus salvage:

- `B`: `+20`
- `A`: `+40`
- `S`: `+70`

## Dialogue Cast

Use these core speaker IDs:

- `sable`
- `rook`
- `bram`
- `nova`
- `regent`
- `ops`

Roles:

- `sable`: player ferret ace
- `rook`: steady second pilot
- `bram`: heavy support pilot
- `nova`: fast-talking scout
- `regent`: antagonist commander
- `ops`: mission control
