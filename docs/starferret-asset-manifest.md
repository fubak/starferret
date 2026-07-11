# Star Ferret Asset Manifest

## Purpose

This file enumerates the concrete graphics needed to implement the game. Generate assets in this order and use these filenames exactly.

## Naming Rules

- all lowercase snake case
- PNG for static assets
- GIF or spritesheet PNG for animation outputs, then atlas-pack as needed
- transparent background for actors, pickups, VFX, and UI elements unless explicitly marked otherwise

## Branding and Menu

| Filename | Category | Size | Style | Transparent | Prompt |
| --- | --- | --- | --- | --- | --- |
| `title_star_ferret.png` | logo | `256x128` | `rd_pro__typography` | yes | `STAR FERRET title logo, retro pixel art sci-fi typography, metallic orange and silver letters, bold arcade readability, no watermark` |
| `menu_keyart_hero.png` | key art | `384x216` | `rd_pro__scifi` | no | `hero ferret pilot starfighter diving through glowing nebula canyon, retro pixel art, cinematic game key art, orange fur pilot theme` |
| `menu_panel_main.png` | UI panel | `256x256` | `rd_pro__ui_panel` | yes | `retro sci-fi menu panel with inset screen frame, orange teal and gunmetal palette, readable button zones` |
| `menu_panel_options.png` | UI panel | `256x256` | `rd_pro__ui_panel` | yes | `retro pixel art options panel, sliders and toggles style, orange teal gunmetal palette` |

## Portraits

| Filename | Size | Style | Prompt |
| --- | --- | --- | --- |
| `portrait_kite.png` | `128x128` | built-in image generation | `original amber-furred mustelid ace pilot, gunmetal helmet, orange pressure collar, 1990s console pixel-art radio portrait` |
| `portrait_mica.png` | `128x128` | built-in image generation | `original silver-gray ferret tactical pilot, compact helmet, cyan pressure collar, 1990s console pixel-art radio portrait` |
| `portrait_bramble.png` | `128x128` | built-in image generation | `original black-and-cream badger support pilot, reinforced helmet, green pressure collar, 1990s console pixel-art radio portrait` |
| `portrait_command.png` | `128x128` | built-in image generation | `original dark-brown ferret mission-control officer, headset, gold-trim uniform, 1990s console pixel-art radio portrait` |
| `portrait_sable_voss.png` | `192x192` | `rd_pro__default` | `anthropomorphic ferret ace pilot portrait bust, orange fur, narrow muzzle, black nose, confident grin, retro sci-fi flight suit, transparent background` |
| `portrait_rook.png` | `192x192` | `rd_pro__default` | `anthropomorphic ferret squad pilot portrait bust, darker brown fur, disciplined expression, retro sci-fi pilot jacket, transparent background` |
| `portrait_bram.png` | `192x192` | `rd_pro__default` | `anthropomorphic badger-like heavy pilot ally portrait bust, armored flight harness, reliable expression, transparent background` |
| `portrait_nova.png` | `192x192` | `rd_pro__default` | `anthropomorphic fox-like scout ally portrait bust, playful expression, sleek flight visor, transparent background` |
| `portrait_ops.png` | `192x192` | `rd_pro__default` | `support officer portrait bust, calm mission control vibe, retro sci-fi headset, transparent background` |
| `portrait_regent.png` | `192x192` | `rd_pro__default` | `villain commander portrait bust, cold aristocratic sci-fi armor, glowing teal accents, transparent background` |

## Player and Ally Ships

| Filename | Size | Style | Prompt |
| --- | --- | --- | --- |
| `ship_player_interceptor_rot8.png` | `80x80` | `animation__8_dir_rotation` | `agile ferret squadron interceptor, compact wings, twin engines, orange and gunmetal paint, glowing teal cockpit, readable 8 direction rotation sheet for a retro top-down shooter` |
| `ship_ally_rook_rot8.png` | `80x80` | `animation__8_dir_rotation` | `allied escort fighter, slightly heavier silhouette, blue accent paint, readable 8 direction rotation sheet for a retro top-down shooter` |
| `ship_ally_bram_rot8.png` | `80x80` | `animation__8_dir_rotation` | `allied heavy support fighter, broad nose and thicker wings, gunmetal and olive paint, readable 8 direction rotation sheet` |

## Standard Enemy Ships

| Filename | Size | Style | Prompt |
| --- | --- | --- | --- |
| `ship_enemy_needle_drone_rot8.png` | `80x80` | `animation__8_dir_rotation` | `small hostile drone fighter, sharp triangular body, red cockpit light, readable 8 direction rotation sheet` |
| `ship_enemy_pike_interceptor_rot8.png` | `80x80` | `animation__8_dir_rotation` | `enemy interceptor with swept wings and red engine trails, readable 8 direction rotation sheet` |
| `ship_enemy_bramble_bomber_rot8.png` | `80x80` | `animation__8_dir_rotation` | `enemy bomber with heavy bomb pods and armored hull, readable 8 direction rotation sheet` |
| `ship_enemy_crown_ace_rot8.png` | `80x80` | `animation__8_dir_rotation` | `elite enemy ace fighter with crown-like wing silhouette and aggressive shape language, readable 8 direction rotation sheet` |
| `ship_enemy_pulse_engineer_rot8.png` | `80x80` | `animation__8_dir_rotation` | `support ship with dish emitters and energy coils, readable 8 direction rotation sheet` |

## Bosses

| Filename | Size | Style | Transparent | Prompt |
| --- | --- | --- | --- | --- |
| `boss_corsair_carrier.png` | `192x192` | `rd_pro__isometric` | yes | `large retro pixel art carrier boss ship for top-down shooter, side cannons, central vent core, glowing weak points, transparent background` |
| `boss_razor_mole.png` | `192x192` | `rd_pro__isometric` | yes | `burrowing biomechanical drill boss with crystal sacs and armored shell, transparent background` |
| `boss_vine_sentinel.png` | `192x192` | `rd_pro__isometric` | yes | `alien plant mech boss with tendril nodes and exposed heart pod, transparent background` |
| `boss_wraith_frigate.png` | `192x192` | `rd_pro__isometric` | yes | `ghostly stealth frigate boss, cloak emitters, sharp bridge core, transparent background` |
| `boss_brood_furnace.png` | `192x192` | `rd_pro__isometric` | yes | `volcanic hive furnace boss, glowing vents, molten core, transparent background` |
| `boss_regent_dreadnought.png` | `192x192` | `rd_pro__isometric` | yes | `massive command dreadnought boss with engine pods, shield spines, and command core, transparent background` |

## Mission Backgrounds

| Filename | Size | Style | Prompt |
| --- | --- | --- | --- |
| `bg_frost_relay.png` | `960x540` | built-in image generation | `alien polar relay basin in a violent whiteout, ice cliffs, damaged communications spire, cyan aurora, original 1990s console-inspired pixel art, clear central flight corridor` |
| `bg_titan_wastes.png` | `960x540` | built-in image generation | `forbidden ochre desert world, colossal fossil arches, alien ruins, ground batteries, original 1990s console-inspired pixel art, central skimmer route` |
| `bg_polluted_meridian.png` | `960x540` | built-in image generation | `poisoned tropical ocean, luminous toxic water, drowned resort towers, refinery platforms and searchlights, original 1990s console-inspired pixel art` |
| `bg_border_orbit_far.png` | `384x216` | `rd_plus__environment` | `orbital planet horizon, distant stars and refinery moon, retro pixel art background layer` |
| `bg_border_orbit_mid.png` | `384x216` | `rd_plus__environment` | `mid-distance orbital structures and cargo lanes, retro pixel art parallax layer` |
| `bg_border_orbit_near.png` | `384x216` | `rd_plus__environment` | `near debris and antenna silhouettes for orbital refinery mission, retro pixel art parallax layer` |
| `bg_glass_canyon_far.png` | `384x216` | `rd_plus__environment` | `distant orange canyon mesas under alien sky, retro pixel art background layer` |
| `bg_glass_canyon_mid.png` | `384x216` | `rd_plus__environment` | `mid-distance crystal canyon walls and arches, retro pixel art parallax layer` |
| `bg_glass_canyon_near.png` | `384x216` | `rd_plus__environment` | `foreground crystal spires and rock silhouettes, retro pixel art parallax layer` |
| `bg_verdant_monolith_far.png` | `384x216` | `rd_plus__environment` | `alien jungle canopy and huge monolith on horizon, retro pixel art background layer` |
| `bg_verdant_monolith_mid.png` | `384x216` | `rd_plus__environment` | `ruin towers and bioluminescent foliage, retro pixel art parallax layer` |
| `bg_verdant_monolith_near.png` | `384x216` | `rd_plus__environment` | `foreground vines and broken stone silhouettes, retro pixel art parallax layer` |
| `bg_nebula_graveyard_far.png` | `384x216` | `rd_plus__environment` | `blue nebula clouds and distant stars, retro pixel art background layer` |
| `bg_nebula_graveyard_mid.png` | `384x216` | `rd_plus__environment` | `wrecked cruisers and floating debris mid layer, retro pixel art parallax background` |
| `bg_nebula_graveyard_near.png` | `384x216` | `rd_plus__environment` | `foreground ship ribs and mine silhouettes, retro pixel art parallax layer` |
| `bg_magma_hive_far.png` | `384x216` | `rd_plus__environment` | `volcanic horizon and ash clouds, retro pixel art background layer` |
| `bg_magma_hive_mid.png` | `384x216` | `rd_plus__environment` | `molten vents and hive towers, retro pixel art parallax layer` |
| `bg_magma_hive_near.png` | `384x216` | `rd_plus__environment` | `foreground lava channels and brood silhouettes, retro pixel art parallax layer` |
| `bg_citadel_run_far.png` | `384x216` | `rd_plus__environment` | `fortress skyline and distant stars, retro pixel art background layer` |
| `bg_citadel_run_mid.png` | `384x216` | `rd_plus__environment` | `command towers and shield gates mid layer, retro pixel art parallax layer` |
| `bg_citadel_run_near.png` | `384x216` | `rd_plus__environment` | `foreground trench walls and antennas, retro pixel art parallax layer` |

## Tilesets

| Filename | Size | Style | Prompt |
| --- | --- | --- | --- |
| `tileset_border_orbit.png` | `32x32` tile size | `rd_tile__tileset_advanced` | `inside grey refinery metal and hazard strip floor, outside dark hull plating and panel seams` |
| `tileset_glass_canyon.png` | `32x32` tile size | `rd_tile__tileset_advanced` | `inside orange dusty canyon floor with crystal veins, outside rough cliff edge and fractured crystal walls` |
| `tileset_verdant_monolith.png` | `32x32` tile size | `rd_tile__tileset_advanced` | `inside worn stone ruin floor with moss, outside dense alien vegetation and root creep` |
| `tileset_nebula_graveyard.png` | `32x32` tile size | `rd_tile__tileset_advanced` | `inside wrecked ship metal decking, outside void debris and broken hull textures` |
| `tileset_magma_hive.png` | `32x32` tile size | `rd_tile__tileset_advanced` | `inside biomechanical hive floor with molten seams, outside volcanic crust and lava edge textures` |

## Large Scene Objects

| Filename | Size | Style | Prompt |
| --- | --- | --- | --- |
| `prop_canyon_arch.png` | `192x192` | `rd_tile__scene_object` | `large canyon stone arch for top-down shooter, readable silhouette, transparent background` |
| `prop_crystal_cluster_large.png` | `192x192` | `rd_tile__scene_object` | `large orange crystal cluster, transparent background` |
| `prop_ruin_gate.png` | `192x192` | `rd_tile__scene_object` | `alien ruin gate with glowing glyphs, transparent background` |
| `prop_reactor_vent.png` | `192x192` | `rd_tile__scene_object` | `industrial reactor vent structure, transparent background` |
| `prop_wrecked_hull.png` | `192x192` | `rd_tile__scene_object` | `wrecked starship hull section for cover, transparent background` |
| `prop_hive_pod.png` | `192x192` | `rd_tile__scene_object` | `alien brood pod structure, transparent background` |
| `prop_fortress_spine.png` | `192x192` | `rd_tile__scene_object` | `fortress command spine pylon, transparent background` |
| `prop_lava_fountain.png` | `192x192` | `rd_tile__scene_object` | `lava vent fountain prop, transparent background` |
| `prop_refinery_tank.png` | `192x192` | `rd_tile__scene_object` | `orbital refinery fuel tank prop, transparent background` |
| `prop_signal_tower.png` | `192x192` | `rd_tile__scene_object` | `signal tower with dish array, transparent background` |
| `prop_monolith_statue.png` | `192x192` | `rd_tile__scene_object` | `alien monolith statue, transparent background` |
| `prop_shield_gate.png` | `192x192` | `rd_tile__scene_object` | `fortress shield gate emitter, transparent background` |

## Prop Sheets

| Filename | Size | Style | Prompt |
| --- | --- | --- | --- |
| `sheet_props_refinery.png` | `256x256` | `rd_fast__game_asset` | `retro pixel art asset sheet with refinery crates pylons hazard barrels and antennas on simple background` |
| `sheet_props_canyon.png` | `256x256` | `rd_fast__game_asset` | `retro pixel art asset sheet with rocks crystal shards warning beacons and cliff props on simple background` |
| `sheet_props_ruin.png` | `256x256` | `rd_fast__game_asset` | `retro pixel art asset sheet with ruin columns stone blocks roots and glyph pylons on simple background` |
| `sheet_props_hive.png` | `256x256` | `rd_fast__game_asset` | `retro pixel art asset sheet with hive sacs vents carapace debris and lava crust props on simple background` |

## Pickups and Projectiles

| Filename | Size | Style | Prompt |
| --- | --- | --- | --- |
| `icon_pickup_health_small.png` | `64x64` | `rd_plus__topdown_item` | `retro pixel art small repair pickup, top-down, transparent background` |
| `icon_pickup_health_large.png` | `64x64` | `rd_plus__topdown_item` | `retro pixel art large repair canister pickup, top-down, transparent background` |
| `icon_pickup_shield_cell.png` | `64x64` | `rd_plus__topdown_item` | `retro pixel art shield battery pickup, top-down, transparent background` |
| `icon_pickup_boost_orb.png` | `64x64` | `rd_plus__topdown_item` | `retro pixel art glowing boost orb pickup, top-down, transparent background` |
| `icon_pickup_salvage_small.png` | `64x64` | `rd_plus__topdown_item` | `retro pixel art small salvage scrap pickup, top-down, transparent background` |
| `icon_pickup_salvage_large.png` | `64x64` | `rd_plus__topdown_item` | `retro pixel art large salvage crate pickup, top-down, transparent background` |
| `icon_projectile_missile.png` | `64x64` | `rd_plus__topdown_item` | `retro pixel art homing missile top-down projectile sprite, transparent background` |
| `icon_projectile_mine.png` | `64x64` | `rd_plus__topdown_item` | `retro pixel art enemy mine top-down sprite, transparent background` |
| `icon_projectile_charge_core.png` | `64x64` | `rd_plus__topdown_item` | `retro pixel art glowing charge cannon projectile, transparent background` |
| `icon_support_drone.png` | `64x64` | `rd_plus__topdown_item` | `retro pixel art deployable support drone top-down sprite, transparent background` |
| `icon_objective_warning.png` | `64x64` | `rd_plus__skill_icon` | `retro pixel art warning triangle objective icon, transparent background` |
| `icon_hud_boost.png` | `64x64` | `rd_plus__skill_icon` | `retro pixel art boost icon, transparent background` |

## HUD Icons

| Filename | Size | Style | Prompt |
| --- | --- | --- | --- |
| `ui_icon_blaster.png` | `64x64` | `rd_plus__skill_icon` | `retro pixel art blaster icon, transparent background` |
| `ui_icon_charge.png` | `64x64` | `rd_plus__skill_icon` | `retro pixel art charge shot icon, transparent background` |
| `ui_icon_missile_swarm.png` | `64x64` | `rd_plus__skill_icon` | `retro pixel art missile swarm icon, transparent background` |
| `ui_icon_emp_pulse.png` | `64x64` | `rd_plus__skill_icon` | `retro pixel art EMP pulse icon, transparent background` |
| `ui_icon_drone_turret.png` | `64x64` | `rd_plus__skill_icon` | `retro pixel art support drone icon, transparent background` |
| `ui_icon_shield.png` | `64x64` | `rd_plus__skill_icon` | `retro pixel art shield icon, transparent background` |
| `ui_icon_hull.png` | `64x64` | `rd_plus__skill_icon` | `retro pixel art hull integrity icon, transparent background` |
| `ui_icon_salvage.png` | `64x64` | `rd_plus__skill_icon` | `retro pixel art salvage currency icon, transparent background` |
| `ui_icon_combo.png` | `64x64` | `rd_plus__skill_icon` | `retro pixel art combo/star icon, transparent background` |
| `ui_icon_boss_warning.png` | `64x64` | `rd_plus__skill_icon` | `retro pixel art boss alert icon, transparent background` |

## FX Animations

| Filename | Size | Style | Prompt |
| --- | --- | --- | --- |
| `vfx_explosion_small.png` | `64x64` | `animation__vfx` | `small retro pixel art explosion animation sheet with transparent background` |
| `vfx_explosion_medium.png` | `64x64` | `animation__vfx` | `medium retro pixel art explosion animation sheet with transparent background` |
| `vfx_explosion_large.png` | `64x64` | `animation__vfx` | `large retro pixel art explosion animation sheet with transparent background` |
| `vfx_shield_hit.png` | `64x64` | `animation__vfx` | `retro pixel art shield impact ripple animation sheet, transparent background` |
| `vfx_muzzle_blast_blue.png` | `64x64` | `animation__vfx` | `retro pixel art blue muzzle flash animation sheet, transparent background` |
| `vfx_muzzle_charge.png` | `64x64` | `animation__vfx` | `retro pixel art charge shot release flash animation sheet, transparent background` |
| `vfx_missile_trail.png` | `64x64` | `animation__vfx` | `retro pixel art missile smoke and ember trail animation sheet, transparent background` |
| `vfx_emp_ring.png` | `64x64` | `animation__vfx` | `retro pixel art EMP pulse ring animation sheet, transparent background` |
| `vfx_pickup_sparkle.png` | `64x64` | `animation__vfx` | `retro pixel art pickup sparkle animation sheet, transparent background` |
| `vfx_engine_boost.png` | `64x64` | `animation__vfx` | `retro pixel art engine boost flame animation sheet, transparent background` |

## Notes

- For all `animation__8_dir_rotation` assets, expect cost estimation fallback until the API `check_cost` issue is fixed.
- Pack portrait, ship, boss, pickup, HUD, and VFX assets into atlases after generation.
