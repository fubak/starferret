# Star Ferret Combat, Projectile, and FX Spec

## Purpose

This document is the source of truth for combat implementation. If another planning document is vague, this file wins for:

- player stats
- weapon tuning
- projectile behavior
- missile logic
- pickups
- explosions
- visual effects
- boss combat scripting

If a value is missing, use the defaults in `Fallback Defaults` at the end of this file and do not invent a new system.

## Core Combat Rules

- Simulation target: `60 FPS`
- Damage uses integer values only
- Friendly fire: disabled for player weapons, enabled for some enemy splash hazards only
- Shields absorb damage before hull
- Armor is implemented as flat damage reduction, minimum `1` damage after reduction
- Invulnerability frames block all direct and splash damage
- Damage order:
  1. Check invulnerability
  2. Apply armor reduction
  3. Apply shield damage
  4. Spill remainder into hull
  5. Trigger hit FX and camera impulse
- Combo timer:
  - starts on first kill
  - refreshes to `3000 ms` on each additional kill
  - multiplier tiers: `x1`, `x2`, `x3`, `x4`
  - thresholds: `0`, `5`, `12`, `20` kills within the active combo window

## Player Ship Baseline

### `player_interceptor`

| Stat | Value |
| --- | ---: |
| Max hull | `120` |
| Max shield | `80` |
| Shield regen delay | `3000 ms` |
| Shield regen rate | `14 / sec` |
| Armor | `0` |
| Move acceleration | `900` |
| Max speed | `165` |
| Drag | `800` |
| Boost multiplier | `1.7x` |
| Boost max | `100` |
| Boost drain | `30 / sec` |
| Boost regen | `18 / sec` |
| Dodge duration | `220 ms` |
| Dodge invulnerability | `180 ms` |
| Dodge distance target | `70 px` |
| Dodge cooldown | `900 ms` |
| Pickup magnet radius | `48 px` |
| Collision chip damage | `6` |

### Player Hurtboxes

- Body hurtbox: `20x18`
- Shield visual radius: `18`
- Collision box should be smaller than sprite silhouette by `15-20%`
- Disable hurtbox during first `180 ms` of dodge

## Weapon System

The player always has:

- primary weapon: `Twin Blasters`
- secondary charged weapon: `Charge Cannon`
- support slot: one of three support abilities

### Weapon Slot Rules

- Primary can fire while moving, boosting, or while support ability is active
- Charge weapon locks primary fire while charge is held
- Support ability does not interrupt dodge
- Weapon switching is disabled; only support mode cycling is allowed

## Player Weapons

### `Twin Blasters`

Base behavior:

- alternating left / right muzzle fire
- auto-fire while `LMB` held
- straight projectile with minimal spread

| Property | Value |
| --- | ---: |
| Fire interval | `120 ms` |
| Damage | `8` |
| Projectile speed | `420` |
| Lifetime | `1100 ms` |
| Pierce | `0` |
| Crits | `none` |
| Muzzle flash size | `small` |
| Hit spark type | `laser_blue` |
| Recoil kickback | `0` |
| Spread | `4 deg` random cone |

Upgrade impacts:

- `blaster_rate_1`: fire interval `100 ms`

### `Charge Cannon`

Charge stages:

| Stage | Charge Time | Damage | Projectile Speed | Radius | Pierce | Splash Radius |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Tap fallback | `< 300 ms` | `12` | `360` | `6` | `0` | `0` |
| Stage 1 | `300 ms` | `28` | `340` | `10` | `1` | `16` |
| Stage 2 | `700 ms` | `52` | `320` | `14` | `2` | `24` |
| Stage 3 | `1100 ms` | `80` | `300` | `18` | `99` vs small enemies, `2` vs elites/boss parts | `36` |

Rules:

- maximum hold time: `1600 ms`
- release is instant on `RMB` up
- screen-center reticle glows brighter at each stage
- Stage 2 and Stage 3 generate charge aura particles
- Stage 3 emits a line flash and stronger camera kick

Upgrade impacts:

- `charge_size_1`: increase Stage 1-3 radius by `+2 px`
- `charge_pierce_1`: Stage 1 gains `+1` pierce, Stage 2 gains `+1` pierce

### Support Ability: `Missile Swarm`

Activation:

- press `E` when support mode is `missile_swarm`
- cooldown starts immediately on cast

| Property | Value |
| --- | ---: |
| Cooldown | `14000 ms` |
| Missile count | `6` |
| Launch cadence | `90 ms` between missiles |
| Direct hit damage | `20` |
| Explosion damage | `12` |
| Explosion radius | `26` |
| Initial speed | `120` |
| Max speed | `250` |
| Turn rate | `220 deg / sec` |
| Acquire radius | `320 px` |
| Life time | `2200 ms` |

Rules:

- select nearest untargeted enemy in front `180 deg` arc first
- if fewer than six targets exist, allow duplicate targeting
- missiles prefer boss weak points over boss hull
- missiles leave a smoke trail and orange exhaust light

Upgrade impacts:

- `missile_count_1`: missile count `8`

### Support Ability: `EMP Pulse`

| Property | Value |
| --- | ---: |
| Cooldown | `18000 ms` |
| Cast delay | `250 ms` |
| Radius | `110 px` |
| Damage | `18` |
| Stun duration | `1500 ms` |
| Boss stun multiplier | `0.35x` duration |
| Projectile clear radius | `140 px` |

Rules:

- clears mines and standard enemy projectiles
- interrupts elite support casts
- only slows bosses that are marked `emp_resistant`

### Support Ability: `Drone Turret`

| Property | Value |
| --- | ---: |
| Cooldown | `16000 ms` |
| Lifetime | `8000 ms` |
| HP | `40` |
| Fire interval | `180 ms` |
| Damage per shot | `5` |
| Range | `220 px` |
| Rotation speed | `360 deg / sec` |

Rules:

- spawns `28 px` behind the player
- hovers in place
- targets nearest enemy in range
- can be damaged and destroyed

## Projectile Catalog

All projectiles must be pooled. No projectile class may allocate per-frame objects.

### Player Projectile Definitions

| ID | Source | Hitbox | Speed | Lifetime | Damage | Behavior |
| --- | --- | --- | ---: | ---: | ---: | --- |
| `p_blast` | Twin Blasters | `4x4` | `420` | `1100 ms` | `8` | straight |
| `p_charge_0` | Charge tap | `6x6` | `360` | `1200 ms` | `12` | straight |
| `p_charge_1` | Charge stage 1 | `10x10` | `340` | `1300 ms` | `28` | straight + splash |
| `p_charge_2` | Charge stage 2 | `14x14` | `320` | `1400 ms` | `52` | straight + splash + pierce |
| `p_charge_3` | Charge stage 3 | `18x18` | `300` | `1500 ms` | `80` | straight + large splash + heavy pierce |
| `p_missile` | Missile Swarm | `8x8` | `120-250` | `2200 ms` | `20+12 splash` | homing |
| `p_drone_bolt` | Drone Turret | `4x4` | `360` | `1000 ms` | `5` | straight |

### Enemy Projectile Definitions

| ID | User | Hitbox | Speed | Lifetime | Damage | Behavior |
| --- | --- | --- | ---: | ---: | ---: | --- |
| `e_laser_red` | drones / fighters | `4x4` | `260` | `1400 ms` | `9` | straight |
| `e_burst_red` | ace pilots | `4x4` | `290` | `1200 ms` | `7` | 3-round burst |
| `e_bomb_orb` | bombers | `8x8` | `140` | `1700 ms` | `18` | arc-lite drift then explode |
| `e_sniper_beam` | snipers | `12x2` ray | instant | `700 ms telegraph` | `24` | telegraph then hitscan |
| `e_turret_plasma` | turrets | `6x6` | `210` | `1800 ms` | `12` | straight |
| `e_mine_shard` | mines | `4x4` | `180` | `900 ms` | `8` | radial burst after mine pop |
| `e_boss_flak` | bosses | `6x6` | `200` | `1500 ms` | `10` | spread |
| `e_boss_lance` | bosses | `10x3` ray | instant | `900 ms telegraph` | `30` | beam |
| `e_flame_glob` | Magma Hive boss | `10x10` | `150` | `1600 ms` | `14 + DOT zone` | lobbed |

## Projectile Behavior Types

Each projectile has a behavior type that determines its movement pattern:

### `straight`

Default. Travels in a fixed direction at constant speed. Used by: `p_blast`, `p_charge_0`-`p_charge_3`, `p_drone_bolt`, `e_laser_red`, `e_turret_plasma`.

### `burst`

Fires a rapid 3-round volley with 80ms between shots, slight spread per shot. Used by: `e_burst_red`.

### `homing`

Steers toward nearest target using angular interpolation. Arming delay of 120ms before tracking activates. Used by: `p_missile`.

### `arc_explode`

Travels in a slight downward arc with drift. After 70% of lifetime, detonates dealing splash damage in a radius. Used by: `e_bomb_orb`.

### `telegraph_hitscan`

Displays a visible laser line for the telegraph duration, then fires an instant-hit beam along that line. Used by: `e_sniper_beam`, `e_boss_lance`.

### `radial_burst`

On activation (typically mine detonation), spawns N projectiles in an evenly-spaced ring pattern. Used by: `e_mine_shard`.

### `spread`

Fires N projectiles simultaneously in a fan pattern with even angular spacing. Used by: `e_boss_flak`.

### `spiral`

Fires projectiles at angles that rotate over time based on elapsed phase time, creating a spinning radial pattern. Used by boss phase 2+ attacks.

### `lobbed`

Travels in a slow arc toward a target position. On impact, creates a lingering damage zone for 2000ms. Used by: `e_flame_glob`.

## Missile and Homing Logic

Use this exact homing model:

1. Missile spawns facing player aim direction.
2. For first `120 ms`, travel straight with no steering.
3. After arming delay, turn toward target.
4. Use angular interpolation, not instant rotation.
5. If target dies, reacquire once.
6. If no target exists, continue straight.
7. On impact or expiry, detonate.

Pseudo-logic:

```ts
angleDelta = Phaser.Math.Angle.Wrap(targetAngle - missile.rotation);
maxTurn = degToRad(turnRate) * dt;
missile.rotation += Phaser.Math.Clamp(angleDelta, -maxTurn, maxTurn);
speed = Phaser.Math.Linear(speed, maxSpeed, 0.06);
velocity = scene.physics.velocityFromRotation(missile.rotation, speed);
```

## Enemy Stat Blocks

### Standard

| Enemy | Hull | Shield | Armor | Move Speed | Contact Damage | Score |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `Needle Drone` | `18` | `0` | `0` | `120` | `8` | `100` |
| `Pike Interceptor` | `28` | `10` | `0` | `145` | `10` | `180` |
| `Bramble Bomber` | `42` | `0` | `1` | `70` | `12` | `220` |
| `Static Turret` | `55` | `0` | `2` | `0` | `0` | `240` |
| `Shard Sniper` | `24` | `0` | `0` | `55` | `0` | `260` |
| `Scarab Swarm` | `10` | `0` | `0` | `160` | `5` | `60` |

### Elite

| Enemy | Hull | Shield | Armor | Move Speed | Score |
| --- | ---: | ---: | ---: | ---: | ---: |
| `Crown Ace` | `90` | `30` | `1` | `170` | `750` |
| `Pulse Engineer` | `70` | `20` | `1` | `110` | `600` |

## Enemy AI Behaviors

### `Needle Drone`

- enters fast from off-screen
- aims directly at player
- fires every `850 ms`
- retreats if within `40 px`

### `Pike Interceptor`

- strafes in a shallow orbit around the player
- fires three-shot burst every `1400 ms`
- dodge chance: `25%` when hit by charge shot telegraph

### `Bramble Bomber`

- slow forward drift
- drops a mine every `2200 ms`
- launches `e_bomb_orb` every `2800 ms`

### `Static Turret`

- rotates to face player at `180 deg / sec`
- fires plasma every `900 ms`
- upgraded variants use beam attack every `4500 ms`

### `Shard Sniper`

- telegraph laser line for `700 ms`
- fire hitscan beam
- reposition every `5000 ms` if mobile variant

### `Crown Ace`

- loop:
  - strafe `2200 ms`
  - burst fire
  - dodge dash
  - short taunt delay

### `Pulse Engineer`

- stays behind frontline enemies
- emits support pulse every `5000 ms`
- support pulse grants nearby enemies:
  - `+20%` move speed
  - `+15%` fire rate
  - shield refresh `+8`

## Pickups

| Pickup | Effect | Value | Lifetime |
| --- | --- | ---: | ---: |
| `health_small` | hull restore | `20` | `8000 ms` |
| `health_large` | hull restore | `45` | `8000 ms` |
| `shield_cell` | shield restore | `25` | `8000 ms` |
| `boost_orb` | boost restore | `35` | `8000 ms` |
| `salvage_small` | currency | `10` | `10000 ms` |
| `salvage_large` | currency | `25` | `10000 ms` |
| `support_charge` | reduce active support cooldown | `3000 ms` | `8000 ms` |
| `score_star` | bonus score | `500` | `6000 ms` |

Drop rules:

- standard enemies: `12%` pickup chance
- elites: `100%` one guaranteed pickup
- bosses: drop three salvage clusters and one health pickup

Weighted drop table for standard enemies:

- salvage small: `35`
- shield cell: `25`
- health small: `20`
- boost orb: `10`
- score star: `7`
- support charge: `3`

## Pickup Feedback

On collection, spawn floating text above the player:

- Color-coded per pickup type (red=hull, blue=shield, yellow=boost, green=support, gold=salvage, white=score)
- Text content: "+20 HULL", "+25 SHIELD", etc.
- Animation: rise 50px upward over 800ms while fading from alpha 1.0 to 0.0
- Font: 18px bold, with 2px black stroke for readability

## Exact Upgrade Effects

These are the only `12` persistent upgrades in the game.

| Upgrade ID | Effect |
| --- | --- |
| `blaster_rate_1` | Twin Blaster fire interval `120 ms -> 100 ms` |
| `charge_size_1` | Charge shot radius `+2 px` on stages 1-3 |
| `charge_pierce_1` | Charge shot pierce `+1` on stages 1 and 2 |
| `missile_count_1` | Missile Swarm count `6 -> 8` |
| `boost_tank_1` | Boost max `100 -> 125` |
| `boost_regen_1` | Boost regen `18 / sec -> 24 / sec` |
| `dodge_cooldown_1` | Dodge cooldown `900 ms -> 700 ms` |
| `pickup_magnet_1` | Pickup magnet radius `48 px -> 72 px` |
| `max_shield_1` | Max shield `80 -> 100` |
| `shield_regen_1` | Shield regen delay `3000 ms -> 2200 ms` |
| `hull_plating_1` | Max hull `120 -> 150` and armor `+1` |
| `emergency_drop_1` | First time hull falls below `25` in a mission, spawn one `health_small` pickup near player |

## Damage Feedback and Screen Feedback

### Camera Shake

| Event | Duration | Intensity |
| --- | ---: | ---: |
| Blaster hit on enemy | `50 ms` | `0.001` |
| Player hit light | `80 ms` | `0.002` |
| Charge shot release stage 2 | `70 ms` | `0.0015` |
| Charge shot release stage 3 | `120 ms` | `0.003` |
| Missile explosion | `90 ms` | `0.0025` |
| Enemy kill (standard) | `100 ms` | `0.0015` |
| Elite kill | `120 ms` | `0.0035` |
| Boss weak point destroyed | `180 ms` | `0.005` |
| Boss phase change | `280 ms` | `0.007` |
| Player collision with wall | `70 ms` | `0.002` |

### Hit Stop

Use sprite-local pause, not full scene freeze:

- blaster hit on standard enemy: `20 ms`
- charge stage 2 hit: `35 ms`
- charge stage 3 hit: `50 ms`
- boss weak point break: `70 ms`

## Explosions

All explosions can optionally deal splash damage. Splash damage should be applied once only.

| Explosion ID | Radius | Damage | Light Radius | Particle Count | Duration | Used For |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| `exp_small` | `18` | `0` | `24` | `8` | `220 ms` | drone/swarm death |
| `exp_missile` | `26` | `12` | `32` | `12` | `280 ms` | missile impact |
| `exp_medium` | `34` | `16` | `40` | `18` | `340 ms` | fighter/interceptor/bomber death |
| `exp_large` | `48` | `24` | `54` | `28` | `420 ms` | elite (ace/engineer) death |
| `exp_boss_weakpoint` | `64` | `30` | `70` | `40` | `520 ms` | boss weak point break |
| `exp_player_death` | `58` | `0` | `64` | `34` | `600 ms` | player death |
| `exp_boss_death` | `72` | `0` | `80` | `50` | `1600 ms` | boss death (see below) |

`exp_boss_death` sequence: 8 staggered explosions over 1600ms at random offsets around boss position, each triggering screen shake. Final triple explosion with heavy shake (`280 ms`, `0.007`).

Explosion rules:

- only `exp_missile`, `exp_medium`, `exp_large`, and `exp_boss_weakpoint` do damage
- boss hull is immune to friendly splash unless hit through an exposed weak point
- standard enemies caught in player splash grant combo credit to the player

## FX Catalog

### Muzzle FX

| FX ID | Use | Duration | Blend |
| --- | --- | ---: | --- |
| `fx_muzzle_small_blue` | twin blaster | `60 ms` | additive |
| `fx_muzzle_charge_1` | stage 1 release | `90 ms` | additive |
| `fx_muzzle_charge_2` | stage 2 release | `120 ms` | additive |
| `fx_muzzle_charge_3` | stage 3 release | `160 ms` | additive |
| `fx_muzzle_enemy_red` | enemy lasers | `70 ms` | additive |

### Impact FX

| FX ID | Use | Duration |
| --- | --- | ---: |
| `fx_hit_laser_blue` | player blaster hit | `90 ms` |
| `fx_hit_plasma_red` | enemy shot hit | `100 ms` |
| `fx_hit_shield` | any shield hit | `140 ms` |
| `fx_hit_armor` | armored hit deflection | `100 ms` |
| `fx_hit_weakpoint` | boss weakpoint | `180 ms` |

### Persistent FX

| FX ID | Use | Notes |
| --- | --- | --- |
| `fx_engine_player_idle` | player engines | 2 small looping emitters |
| `fx_engine_player_boost` | boosting | brighter and longer trails |
| `fx_missile_trail` | missiles | smoke + ember |
| `fx_charge_aura_2` | stage 2 charge | orbiting sparks |
| `fx_charge_aura_3` | stage 3 charge | stronger aura + light pulse |
| `fx_pickup_sparkle` | pickups | slow upward glitter |
| `fx_emp_ring` | EMP pulse | expanding translucent ring |
| `fx_low_health_alarm` | player low HP | subtle red corner vignette in HUD |

## Lighting Rules

- only use dynamic lights on:
  - player engines
  - charge shots
  - missile exhaust
  - pickups
  - boss cores
  - large explosions
- maximum simultaneous lights: `12`
- light fade:
  - hit sparks: `80-140 ms`
  - explosions: match explosion duration
  - engines: constant while active

## Boss Warning Sequence

When the boss trigger activates:

1. Display "WARNING" text at screen center, flashing red (alpha oscillates 1.0 to 0.3, 6 cycles over 2000ms)
2. Camera shake: 2000ms at intensity 0.01
3. After warning, boss tweens into view from off-screen top over 1500ms
4. Boss is invulnerable during entry animation
5. Boss health bar appears after entry completes

## Boss Combat Specs

All bosses use:

- boss hull
- `2-3` weak points
- phase transitions at `70%` and `35%` total boss health
- short invulnerable transition windows only while moving to the next scripted state

### Mission 1 Boss: `Corsair Carrier`

| Stat | Value |
| --- | ---: |
| Hull | `500` |
| Shield | `120` |
| Armor | `2` |
| Weak points | port cannon `90`, starboard cannon `90`, vent core `180` |

Pattern loop:

1. Launch `4` Needle Drones
2. Broadside volley: `8` flak shots
3. Sweep across arena
4. Open vent core for `5000 ms`
5. At `35%`, add sniper escort drones

### Mission 2 Boss: `Razor Mole`

| Stat | Value |
| --- | ---: |
| Hull | `540` |
| Shield | `0` |
| Armor | `3` |
| Weak points | drill nose `120`, crystal sacs x2 `80` |

Pattern loop:

1. Burrow invulnerable travel `1800 ms`
2. Emerge with crystal shard radial burst
3. Drill charge across arena
4. Expose rear crystal sacs during recovery
5. At `35%`, leave hazard crystal patches

### Mission 3 Boss: `Vine Sentinel`

| Stat | Value |
| --- | ---: |
| Hull | `560` |
| Shield | `80` |
| Armor | `1` |
| Weak points | heart pod `200`, tendril nodes x2 `75` |

Pattern loop:

1. Spawn Scarab Swarm packs
2. Lash line attack telegraph `900 ms`
3. Seed pod lob attacks
4. Open heart pod after both tendril nodes are destroyed

### Mission 4 Boss: `Wraith Frigate`

| Stat | Value |
| --- | ---: |
| Hull | `620` |
| Shield | `150` |
| Armor | `2` |
| Weak points | cloak emitters x2 `90`, bridge core `210` |

Pattern loop:

1. Cloak and reposition
2. Fire triple sniper beam sweep
3. Decloak near debris and spawn interceptors
4. Bridge core vulnerable for `4200 ms` after both emitters are down

### Mission 5 Boss: `Brood Furnace`

| Stat | Value |
| --- | ---: |
| Hull | `660` |
| Shield | `0` |
| Armor | `3` |
| Weak points | furnace vents x2 `100`, brood core `240` |

Pattern loop:

1. Flame glob barrage
2. Summon Scarab Swarm `x8`
3. Vent purge line attack
4. Furnace vents open while overheating

### Mission 6 Boss: `Regent Dreadnought`

| Stat | Value |
| --- | ---: |
| Hull | `900` |
| Shield | `200` |
| Armor | `3` |
| Weak points | engine pods x2 `120`, shield spine x2 `120`, command core `320` |

Pattern loop:

1. Engine pod chase barrage
2. Shield spine beam lattice
3. Summon ace escorts
4. Command core opens for `5000 ms`
5. At `15%`, desperation attack with dense bullet ring every `1400 ms`

## Boss Phase Transition Rules

- on transition:
  - stop incoming wave spawns
  - clear non-boss enemy bullets after `300 ms`
  - play boss roar / mechanical cue
  - apply `exp_boss_weakpoint` if a weak point breaks
- transition duration:
  - phase 1 to 2: `1800 ms`
  - phase 2 to 3: `2200 ms`

## Boss Bullet Patterns

Bosses use escalating attack patterns across phases:

### Phase 1 -- Spread volleys

- Fire 5-8 projectiles in a fan arc toward the player
- Fire interval: 1800-2200ms

### Phase 2 -- Homing + Spread

- Alternate between fan volleys and 3 homing projectiles
- Fire interval decreases to 1400-1700ms
- Homing projectiles use angular interpolation (220 deg/sec turn rate)

### Phase 3 -- Spiral + Rain

- Primary attack: rotating spiral pattern (10 projectiles, angle = phaseTime * 0.025 + i * 2PI/10)
- Secondary attack: random-position rain of 5-8 projectiles from boss width
- Fire interval: 1000-1300ms

## Pool Sizes

Use these initial pool counts:

| Pool | Count |
| --- | ---: |
| Player blaster shots | `48` |
| Charge shots | `8` |
| Missiles | `16` |
| Drone bolts | `24` |
| Enemy shots small | `96` |
| Enemy bombs / globs | `24` |
| Mines | `20` |
| Pickups | `32` |
| Small explosions | `20` |
| Medium / large explosions | `12` |
| Hit sparks | `40` |

## Sound Triggers

Use one-shot SFX hooks for:

- blaster fire
- charge stage up
- charge release
- missile launch
- missile explosion
- shield hit
- hull hit
- pickup collect
- enemy death small
- elite death
- boss phase change
- UI hover / confirm / cancel

## Fallback Defaults

If the implementation model hits an unspecified case, use:

- projectile speed: `260`
- projectile lifetime: `1200 ms`
- standard enemy contact damage: `8`
- small explosion duration: `240 ms`
- pickup lifetime: `8000 ms`
- elite cooldowns: `4000 ms`
- boss vulnerable window: `4500 ms`
