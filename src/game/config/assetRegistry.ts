import { AssetRegistryKey } from "../utils/types";

export interface AssetEntry {
  id: string;
  category: AssetRegistryKey;
  key: string;
  path: string;
  required: boolean;
  quality?: "high" | "medium" | "low";
  spritesheet?: { frameWidth: number; frameHeight: number };
}

const image = (id: string, category: AssetRegistryKey, key: string, path: string, required = true): AssetEntry => ({
  id,
  category,
  key,
  path,
  required,
});

const sheet = (id: string, category: AssetRegistryKey, key: string, path: string, frameWidth: number, frameHeight: number, required = true): AssetEntry => ({
  id,
  category,
  key,
  path,
  required,
  spritesheet: { frameWidth, frameHeight },
});

export const ASSET_ENTRIES: AssetEntry[] = [
  // Branding
  image("branding.title", "branding", "title_star_ferret", "assets/images/branding/title_star_ferret.png"),
  image("branding.menu_keyart", "branding", "menu_keyart_hero", "assets/images/branding/menu_keyart_hero.png"),
  image("branding.sable_hero", "branding", "branding_sable_hero", "assets/images/branding/branding_sable_hero.png", false),

  // UI
  image("ui.panel_main", "ui", "menu_panel_main", "assets/images/ui/menu_panel_main.png"),
  image("ui.panel_options", "ui", "menu_panel_options", "assets/images/ui/menu_panel_options.png"),
  image("ui.crosshair", "ui", "ui_crosshair", "assets/images/ui/ui_crosshair.png"),

  // Portraits
  image("portrait.sable", "portraits", "portrait_sable_voss", "assets/images/portraits/portrait_sable_voss.png"),
  image("portrait.rook", "portraits", "portrait_rook", "assets/images/portraits/portrait_rook.png"),
  image("portrait.bram", "portraits", "portrait_bram", "assets/images/portraits/portrait_bram.png"),
  image("portrait.nova", "portraits", "portrait_nova", "assets/images/portraits/portrait_nova.png"),
  image("portrait.ops", "portraits", "portrait_ops", "assets/images/portraits/portrait_ops.png"),
  image("portrait.regent", "portraits", "portrait_regent", "assets/images/portraits/portrait_regent.png"),

  // Ships — single top-down sprites, no spritesheets
  image("ship.player", "ships", "ship_player", "assets/images/ships/ship_player.png"),
  image("ship.hawk", "ships", "ship_hawk", "assets/images/ships/ship_hawk.png"),
  image("ship.sentinel", "ships", "ship_sentinel", "assets/images/ships/ship_sentinel.png"),
  image("ship.needle", "ships", "ship_enemy_needle", "assets/images/ships/ship_enemy_needle.png"),
  image("ship.pike", "ships", "ship_enemy_pike", "assets/images/ships/ship_enemy_pike.png"),
  image("ship.bramble", "ships", "ship_enemy_bramble", "assets/images/ships/ship_enemy_bramble.png"),
  image("ship.turret", "ships", "ship_enemy_turret", "assets/images/ships/ship_enemy_turret.png"),
  image("ship.sniper", "ships", "ship_enemy_sniper", "assets/images/ships/ship_enemy_sniper.png"),
  image("ship.scarab", "ships", "ship_enemy_scarab", "assets/images/ships/ship_enemy_scarab.png"),
  image("ship.crown", "ships", "ship_enemy_crown", "assets/images/ships/ship_enemy_crown.png"),
  image("ship.engineer", "ships", "ship_enemy_engineer", "assets/images/ships/ship_enemy_engineer.png"),
  image("ship.mine", "ships", "ship_enemy_mine", "assets/images/ships/ship_enemy_mine.png"),

  // Bosses — one per mission
  image("boss.corsair", "bosses", "boss_corsair_carrier", "assets/images/bosses/boss_corsair_carrier.png"),
  image("boss.razor", "bosses", "boss_razor_mole", "assets/images/bosses/boss_razor_mole.png"),
  image("boss.vine", "bosses", "boss_vine_sentinel", "assets/images/bosses/boss_vine_sentinel.png"),
  image("boss.wraith", "bosses", "boss_wraith_frigate", "assets/images/bosses/boss_wraith_frigate.png"),
  image("boss.brood", "bosses", "boss_brood_furnace", "assets/images/bosses/boss_brood_furnace.png"),
  image("boss.regent", "bosses", "boss_regent_dreadnought", "assets/images/bosses/boss_regent_dreadnought.png"),
  image("boss.weakpoint", "bosses", "boss_weakpoint", "assets/images/bosses/boss_weakpoint.png"),

  // Projectiles — distinct per type
  image("proj.blast", "projectiles", "proj_player_blast", "assets/images/projectiles/proj_player_blast.png"),
  image("proj.charge", "projectiles", "proj_player_charge", "assets/images/projectiles/proj_player_charge.png"),
  image("proj.missile", "projectiles", "proj_player_missile", "assets/images/projectiles/proj_player_missile.png"),
  image("proj.drone", "projectiles", "proj_drone_bolt", "assets/images/projectiles/proj_drone_bolt.png"),
  image("proj.enemy_laser", "projectiles", "proj_enemy_laser", "assets/images/projectiles/proj_enemy_laser.png"),
  image("proj.enemy_plasma", "projectiles", "proj_enemy_plasma", "assets/images/projectiles/proj_enemy_plasma.png"),
  image("proj.enemy_bomb", "projectiles", "proj_enemy_bomb", "assets/images/projectiles/proj_enemy_bomb.png"),
  image("proj.boss_flak", "projectiles", "proj_boss_flak", "assets/images/projectiles/proj_boss_flak.png"),
  image("proj.sniper", "projectiles", "proj_sniper_beam", "assets/images/projectiles/proj_sniper_beam.png"),
  image("proj.boss_lance", "projectiles", "proj_boss_lance", "assets/images/projectiles/proj_boss_lance.png"),
  image("proj.flame_glob", "projectiles", "proj_flame_glob", "assets/images/projectiles/proj_flame_glob.png"),
  image("proj.mine_shard", "projectiles", "proj_mine_shard", "assets/images/projectiles/proj_mine_shard.png"),
  image("proj.spiral_orb", "projectiles", "proj_spiral_orb", "assets/images/projectiles/proj_spiral_orb.png"),
  image("proj.support_drone", "projectiles", "support_drone_sprite", "assets/images/projectiles/support_drone.png"),

  // Pickups — one per type
  image("pickup.hull", "pickups", "pickup_hull", "assets/images/pickups/pickup_hull.png"),
  image("pickup.shield", "pickups", "pickup_shield", "assets/images/pickups/pickup_shield.png"),
  image("pickup.boost", "pickups", "pickup_boost", "assets/images/pickups/pickup_boost.png"),
  image("pickup.salvage", "pickups", "pickup_salvage", "assets/images/pickups/pickup_salvage.png"),
  image("pickup.support", "pickups", "pickup_support", "assets/images/pickups/pickup_support.png"),
  image("pickup.score", "pickups", "pickup_score", "assets/images/pickups/pickup_score.png"),
  image("pickup.weapon_up", "pickups", "pickup_weapon_up", "assets/images/pickups/pickup_weapon_up.png"),
  image("pickup.fireball", "pickups", "pickup_fireball", "assets/images/pickups/pickup_fireball.png"),

  // Props / hazards
  image("prop.debris", "props", "prop_debris_chunk", "assets/images/props/prop_debris_chunk.png", false),
  image("prop.crystal", "props", "prop_crystal_shard", "assets/images/props/prop_crystal_shard.png", false),
  image("prop.vine", "props", "prop_vine_tendril", "assets/images/props/prop_vine_tendril.png", false),
  image("prop.cargo", "props", "prop_cargo_container", "assets/images/props/prop_cargo_container.png", false),
  image("prop.lava_vent", "props", "prop_lava_vent", "assets/images/props/prop_lava_vent.png", false),
  image("prop.laser_gate", "props", "prop_laser_gate", "assets/images/props/prop_laser_gate.png", false),
  image("prop.wreckage", "props", "prop_wreckage_hull", "assets/images/props/prop_wreckage_hull.png", false),

  // FX spritesheets (frame sizes match RD generation at 96px minimum)
  sheet("fx.explosion", "fx", "fx_explosion", "assets/images/fx/fx_explosion.png", 64, 64),
  sheet("fx.explosion_small", "fx", "fx_explosion_small", "assets/images/fx/fx_explosion_small.png", 96, 96),
  sheet("fx.explosion_large", "fx", "fx_explosion_large", "assets/images/fx/fx_explosion_large.png", 96, 96),
  sheet("fx.explosion_boss", "fx", "fx_explosion_boss", "assets/images/fx/fx_explosion_boss.png", 128, 128),
  sheet("fx.hit_spark", "fx", "fx_hit_spark", "assets/images/fx/fx_hit_spark.png", 96, 96),
  sheet("fx.muzzle_flash", "fx", "fx_muzzle_flash", "assets/images/fx/fx_muzzle_flash.png", 96, 96),
  sheet("fx.shield_hit", "fx", "fx_shield_hit", "assets/images/fx/fx_shield_hit.png", 96, 96),
  sheet("fx.emp_ring", "fx", "fx_emp_ring", "assets/images/fx/fx_emp_ring.png", 96, 96),
  sheet("fx.charge_aura", "fx", "fx_charge_aura", "assets/images/fx/fx_charge_aura.png", 96, 96),

  // UI icons
  image("ui.icon_blaster", "ui", "ui_icon_blaster", "assets/images/ui/ui_icon_blaster.png"),
  image("ui.icon_charge", "ui", "ui_icon_charge", "assets/images/ui/ui_icon_charge.png"),
  image("ui.icon_missile", "ui", "ui_icon_missile", "assets/images/ui/ui_icon_missile.png"),
  image("ui.icon_emp", "ui", "ui_icon_emp", "assets/images/ui/ui_icon_emp.png"),
  image("ui.icon_drone", "ui", "ui_icon_drone", "assets/images/ui/ui_icon_drone.png"),
  image("ui.icon_boost", "ui", "ui_icon_boost", "assets/images/ui/ui_icon_boost.png"),
  image("ui.icon_shield", "ui", "ui_icon_shield", "assets/images/ui/ui_icon_shield.png"),
  image("ui.icon_hull", "ui", "ui_icon_hull", "assets/images/ui/ui_icon_hull.png"),

  // Equipment wings (optional — generate via rd:generate:pass1)
  image("wing.scout", "ui", "wing_scout_wings", "assets/images/wings/wing_scout_wings.png", false),
  image("wing.assault", "ui", "wing_assault_wings", "assets/images/wings/wing_assault_wings.png", false),
  image("wing.guardian", "ui", "wing_guardian_wings", "assets/images/wings/wing_guardian_wings.png", false),
  image("wing.stealth", "ui", "wing_stealth_wings", "assets/images/wings/wing_stealth_wings.png", false),
  image("wing.overcharge", "ui", "wing_overcharge_wings", "assets/images/wings/wing_overcharge_wings.png", false),
  image("wing.titan", "ui", "wing_titan_wings", "assets/images/wings/wing_titan_wings.png", false),

  // Expert items (optional)
  image("item.shield_generator", "ui", "item_shield_generator", "assets/images/items/item_shield_generator.png", false),
  image("item.chrono_device", "ui", "item_chrono_device", "assets/images/items/item_chrono_device.png", false),
  image("item.damage_amplifier", "ui", "item_damage_amplifier", "assets/images/items/item_damage_amplifier.png", false),
  image("item.phase_shift", "ui", "item_phase_shift", "assets/images/items/item_phase_shift.png", false),
  image("item.repair_nanites", "ui", "item_repair_nanites", "assets/images/items/item_repair_nanites.png", false),
  image("item.emp_grenade", "ui", "item_emp_grenade", "assets/images/items/item_emp_grenade.png", false),
  image("item.mirror_shield", "ui", "item_mirror_shield", "assets/images/items/item_mirror_shield.png", false),
  image("item.overdrive_core", "ui", "item_overdrive_core", "assets/images/items/item_overdrive_core.png", false),

  // Backgrounds
  image("bg.border.far", "backgrounds", "bg_border_orbit_far", "assets/images/backgrounds/bg_border_orbit_far.png"),
  image("bg.border.mid", "backgrounds", "bg_border_orbit_mid", "assets/images/backgrounds/bg_border_orbit_mid.png"),
  image("bg.border.near", "backgrounds", "bg_border_orbit_near", "assets/images/backgrounds/bg_border_orbit_near.png"),
  image("bg.glass.far", "backgrounds", "bg_glass_canyon_far", "assets/images/backgrounds/bg_glass_canyon_far.png"),
  image("bg.glass.mid", "backgrounds", "bg_glass_canyon_mid", "assets/images/backgrounds/bg_glass_canyon_mid.png"),
  image("bg.glass.near", "backgrounds", "bg_glass_canyon_near", "assets/images/backgrounds/bg_glass_canyon_near.png"),
  image("bg.verdant.far", "backgrounds", "bg_verdant_monolith_far", "assets/images/backgrounds/bg_verdant_monolith_far.png"),
  image("bg.verdant.mid", "backgrounds", "bg_verdant_monolith_mid", "assets/images/backgrounds/bg_verdant_monolith_mid.png"),
  image("bg.verdant.near", "backgrounds", "bg_verdant_monolith_near", "assets/images/backgrounds/bg_verdant_monolith_near.png"),
  image("bg.nebula.far", "backgrounds", "bg_nebula_graveyard_far", "assets/images/backgrounds/bg_nebula_graveyard_far.png"),
  image("bg.nebula.mid", "backgrounds", "bg_nebula_graveyard_mid", "assets/images/backgrounds/bg_nebula_graveyard_mid.png"),
  image("bg.nebula.near", "backgrounds", "bg_nebula_graveyard_near", "assets/images/backgrounds/bg_nebula_graveyard_near.png"),
  image("bg.magma.far", "backgrounds", "bg_magma_hive_far", "assets/images/backgrounds/bg_magma_hive_far.png"),
  image("bg.magma.mid", "backgrounds", "bg_magma_hive_mid", "assets/images/backgrounds/bg_magma_hive_mid.png"),
  image("bg.magma.near", "backgrounds", "bg_magma_hive_near", "assets/images/backgrounds/bg_magma_hive_near.png"),
  image("bg.citadel.far", "backgrounds", "bg_citadel_run_far", "assets/images/backgrounds/bg_citadel_run_far.png"),
  image("bg.citadel.mid", "backgrounds", "bg_citadel_run_mid", "assets/images/backgrounds/bg_citadel_run_mid.png"),
  image("bg.citadel.near", "backgrounds", "bg_citadel_run_near", "assets/images/backgrounds/bg_citadel_run_near.png"),
];

export const REQUIRED_GROUPS: AssetRegistryKey[] = [
  "branding",
  "ui",
  "portraits",
  "ships",
  "bosses",
  "projectiles",
  "backgrounds",
  "pickups",
  "fx",
];
