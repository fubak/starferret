# Star Ferret Game Design

## Overview

- Working title: `Star Ferret`
- Genre: vertically-scrolling space shooter with light campaign progression
- Engine: Phaser `v3.90.0`
- Art source: Retro Diffusion for all visual assets
- Core fantasy: play a ferret ace pilot in a fast, neon-lit, retro-futurist homage to `1942` and `Galaga`-style vertical scrollers, with wave-based combat and boss spectacle
- Tone: heroic pulp sci-fi, arcade readable, lightly comedic squad chatter, original names and silhouettes only

## Design Pillars

1. Immediate arcade readability. Every hazard, pickup, projectile, and weak point must read clearly at 4x scale.
2. Classic vertical shooter energy with modern polish. Banter, squadron identity, barrel rolls, boss spectacle, and mission briefings stay; movement is vertical-scroller combat with auto-scrolling camera.
3. Retro art with modern rendering. Base assets stay low-res pixel art; lighting, particles, camera work, and hit feedback provide the modern finish.
4. Small enough to build once. The campaign is six authored missions with heavy system reuse.

## Legal / IP Guardrail

Use `Star Fox` as a tonal reference only. Do not reuse Nintendo names, logos, quotes, ship silhouettes, mission names, or UI layouts. All character names, factions, bosses, and symbols in this document are original.

## Player Fantasy

The player is `Captain Sable Voss`, a swaggering ferret interceptor pilot who leads a rapid-response squadron against the `Umber Crown Armada`. Sable is visually defined by:

- bright orange/rust fur
- narrow ferret muzzle and black nose
- confident grin
- compact, agile silhouette
- optional black aviator shades in key art and menu branding

## Core Loop

1. Enter `Main Menu`
2. Start or continue campaign
3. Watch a short mission briefing with portrait dialogue
4. Play a 7-10 minute mission
5. Earn score, medal rank, and salvage
6. Spend salvage on persistent upgrades
7. Unlock the next mission

## Controls

| Input | Action |
| --- | --- |
| `WASD` | Move ship (strafe left/right + limited vertical movement at 60% speed) |
| `Mouse` horizontal | Strafe ship left/right |
| `LMB` | Primary blaster (fires straight up) |
| `RMB` hold / release | Charge shot (fires straight up) |
| `Shift` | Barrel roll / dodge in movement direction |
| `Space` | Afterburner boost |
| `E` | Wing support ability |
| `Q` | Cycle support mode |
| `Esc` | Pause |
| `Enter` / click | Confirm menu item |

## Player Systems

### Ship Stats

- Hull: health once shields break
- Shield: regenerates after 4 seconds without damage
- Speed: base thrust and strafe speed
- Boost meter: consumed by afterburner, refills over time
- Charge meter: fills while holding `RMB`

### Weapons

- `Twin Blasters`
  - default fire
  - infinite ammo
  - slight spread upgrade path
- `Charge Cannon`
  - high burst damage
  - pierces light enemies after upgrade
- `Support Ability`
  - one active support slotted at a time
  - options: missile swarm, EMP pulse, drone turret

### Defense / Mobility

- Barrel roll grants a short invulnerability window and clears minor projectiles
- Boost increases speed, slightly widens camera lead, and intensifies engine VFX
- Collision with walls or large props deals chip damage and camera shake

## Progression

Persistent salvage is awarded after each mission. Upgrades are intentionally compact:

- Offense tree
  - blaster rate
  - charge shot size
  - charge shot pierce
  - missile swarm count
- Mobility tree
  - boost tank size
  - boost recharge
  - barrel roll cooldown
  - pickup magnet radius
- Defense tree
  - max shield
  - shield regen delay
  - hull plating
  - emergency heal drop chance

Total upgrade nodes: `12`

## Campaign Structure

### Mission 1: Border Orbit

- Theme: orbital defense above a refinery moon
- Goal: teach movement, aiming, dodge, pickups, and weak-point targeting
- Mid-mission set piece: escort a tanker through debris
- Boss: `Corsair Carrier`

### Mission 2: Glass Canyon

- Theme: orange crystal canyon run
- Goal: tighter navigation and turret clearing
- Mid-mission set piece: collapsing bridge rocks
- Boss: `Razor Mole`

### Mission 3: Verdant Monolith

- Theme: alien jungle ruins with bioluminescent overgrowth
- Goal: area denial enemies and ambush packs
- Mid-mission set piece: shield generator shutdown
- Boss: `Vine Sentinel`

### Mission 4: Nebula Graveyard

- Theme: haunted debris field and wrecked fleet hulks
- Goal: minefields, snipers, low-visibility lighting
- Mid-mission set piece: black-box salvage recovery
- Boss: `Wraith Frigate`

### Mission 5: Magma Hive

- Theme: volcanic biomechanical planet surface
- Goal: heat vents, moving hazards, enemy swarms
- Mid-mission set piece: reactor vent purge
- Boss: `Brood Furnace`

### Mission 6: Citadel Run

- Theme: fortress approach, trench interior, final core chamber
- Goal: multi-phase siege with short checkpoint splits
- Mid-mission set piece: shield gate breach
- Final boss: `Regent Dreadnought`

## Enemy Roster

### Standard Enemies

- `Needle Drone`: fast, low health, direct rush pattern
- `Pike Interceptor`: medium speed strafing fighter
- `Bramble Bomber`: slow ship that drops mines
- `Static Turret`: ground or wall unit with telegraphed beam
- `Shard Sniper`: low fire rate, high damage, laser telegraph
- `Scarab Swarm`: weak pack enemy used in hive and ruin levels

### Elite Enemies

- `Crown Ace`: aggressive duelist with dodge behavior
- `Pulse Engineer`: support ship that buffs nearby enemies

### Boss Design Rules

- every boss has `2-3` readable weak points
- every boss has one movement phase and one bullet-pattern phase
- every boss uses destructible sub-components before final core damage
- every boss introduces one mechanic already seen in the mission

## Scoring and Rewards

Score comes from:

- enemy kills
- weak-point destruction
- combo timer upkeep
- mission objectives
- no-damage sections
- pilot rescues / optional salvage crates

Post-mission rank:

- `C`, `B`, `A`, `S`

Rewards:

- salvage currency
- medal stamp
- mission best-time
- mission best-score

## Menu and UX Flow

### Front-End Flow

1. Splash / boot
2. Main menu
3. Campaign select
4. Options
5. Credits

### Pause Flow

1. Resume
2. Restart checkpoint
3. Options
4. Quit to menu

### HUD

- top-left: hull, shield, boost
- top-right: score, combo, mission objective
- bottom-left: support cooldown and weapon status
- bottom-right: minimap / threat radar
- center: crosshair, charge reticle, boss warning text

## Audio Direction

Music direction:

- FM-synth and chiptune hybrid
- mission tracks at `130-160 BPM`
- boss layers add percussion and bass aggression
- menu uses slower heroic synthwave theme

Sound effect direction:

- crunchy laser transients
- warm shield impact tone
- layered explosion with low sub hit
- clean UI bleeps
- short radio-filtered portrait dialogue stingers

Minimum audio list:

- `8` music tracks
- `24+` SFX
- `6` short radio cue stingers

## Definition of Done

The design is complete when the build includes:

- six playable missions and six bosses
- keyboard + mouse controls exactly as defined above
- main menu, options, pause, results, and credits screens
- persistent upgrades and save data
- full retro art set generated through Retro Diffusion
- music and sound effects integrated through Phaser audio
- modern VFX layer: lights, particles, camera shake, flashes, and shield/boost feedback

Implementation note:

- for concrete build details, do not infer from this file alone; pair it with `docs/starferret-implementation-bible.md`, `docs/starferret-combat-spec.md`, and `docs/starferret-mission-spec.md`
