import Phaser from "phaser";
import { SaveService } from "../systems/SaveService";
import { AudioService } from "../systems/AudioService";

export class PreloadScene extends Phaser.Scene {
  constructor() {
    super("Preload");
  }

  preload() {
    const bar = this.add.graphics();
    this.load.on("progress", (v: number) => {
      bar.clear();
      bar.fillStyle(0x4fe3d6);
      bar.fillRect(160, 254, Math.floor(640 * v), 32);
    });

    this.load.image("bg_stars", "assets/sprites/bg_stars.png");
    this.load.image("ship_player", "assets/sprites/ship_player.png");
    this.load.image("ship_player_hd", "assets/sprites/ship_player_hd.png");
    this.load.image("ship_player_bank_left", "assets/sprites/ship_player_bank_left.png");
    this.load.image("ship_player_bank_right", "assets/sprites/ship_player_bank_right.png");
    this.load.image("ship_enemy_needle", "assets/sprites/ship_enemy_needle.png");
    this.load.image("ship_enemy_rail", "assets/sprites/ship_enemy_rail.png");
    this.load.image("vehicle_skimmer", "assets/sprites/vehicle_skimmer.png");
    this.load.image("vehicle_submersible", "assets/sprites/vehicle_submersible.png");
    this.load.image("portrait_kite", "assets/sprites/portrait_kite.png");
    this.load.image("portrait_mica", "assets/sprites/portrait_mica.png");
    this.load.image("portrait_bramble", "assets/sprites/portrait_bramble.png");
    this.load.image("portrait_command", "assets/sprites/portrait_command.png");
    this.load.image("ship_enemy_pike", "assets/sprites/ship_enemy_pike.png");
    this.load.image("proj_blaster", "assets/sprites/proj_blaster.png");
    this.load.image("pickup_health", "assets/sprites/pickup_health.png");
    this.load.image("pickup_shield", "assets/sprites/pickup_shield.png");
    this.load.image("pickup_boost", "assets/sprites/pickup_boost.png");
    // Phase 7+ parallax for border_orbit (example; expand for all missions)
    this.load.image("bg_border_orbit_far", "assets/sprites/bg_border_orbit_far.png");
    this.load.image("bg_border_orbit_mid", "assets/sprites/bg_border_orbit_mid.png");
    this.load.image("bg_border_orbit_near", "assets/sprites/bg_border_orbit_near.png");
    this.load.image("bg_glass_canyon_far", "assets/sprites/bg_glass_canyon_far.png");
    this.load.image("bg_glass_canyon_mid", "assets/sprites/bg_glass_canyon_mid.png");
    this.load.image("bg_glass_canyon_near", "assets/sprites/bg_glass_canyon_near.png");
    this.load.image("bg_verdant_monolith_far", "assets/sprites/bg_verdant_monolith_far.png");
    this.load.image("bg_verdant_monolith_mid", "assets/sprites/bg_verdant_monolith_mid.png");
    this.load.image("bg_verdant_monolith_near", "assets/sprites/bg_verdant_monolith_near.png");
    this.load.image("bg_abyssal_bloom", "assets/sprites/bg_abyssal_bloom.png");
    this.load.image("bg_frost_relay", "assets/sprites/bg_frost_relay.png");
    this.load.image("bg_titan_wastes", "assets/sprites/bg_titan_wastes.png");
    this.load.image("bg_polluted_meridian", "assets/sprites/bg_polluted_meridian.png");
    this.load.image("bg_nebula_graveyard_far", "assets/sprites/bg_nebula_graveyard_far.png");
    this.load.image("bg_nebula_graveyard_mid", "assets/sprites/bg_nebula_graveyard_mid.png");
    this.load.image("bg_nebula_graveyard_near", "assets/sprites/bg_nebula_graveyard_near.png");
    // Phase 7+ remaining mission parallax (citadel fortress, magma volcanic)
    this.load.image("bg_citadel_run_far", "assets/sprites/bg_citadel_run_far.png");
    this.load.image("bg_citadel_run_mid", "assets/sprites/bg_citadel_run_mid.png");
    this.load.image("bg_citadel_run_near", "assets/sprites/bg_citadel_run_near.png");
    this.load.image("bg_magma_hive_far", "assets/sprites/bg_magma_hive_far.png");
    this.load.image("bg_magma_hive_mid", "assets/sprites/bg_magma_hive_mid.png");
    this.load.image("bg_magma_hive_near", "assets/sprites/bg_magma_hive_near.png");
    this.load.image("ship_enemy_needle_bank_left", "assets/sprites/ship_enemy_needle_bank_left.png");
    this.load.image("ship_enemy_pike_bank_right", "assets/sprites/ship_enemy_pike_bank_right.png");
    // Phase 7+ boss and vfx textures
    this.load.image("boss_corsair_carrier", "assets/sprites/boss_corsair_carrier.png");
    this.load.image("boss_razor_mole", "assets/sprites/boss_razor_mole.png");
    this.load.image("boss_vine_sentinel", "assets/sprites/boss_vine_sentinel.png");
    this.load.image("boss_wraith_frigate", "assets/sprites/boss_wraith_frigate.png");
    this.load.image("boss_brood_furnace", "assets/sprites/boss_brood_furnace.png");
    this.load.image("boss_regent_dreadnought", "assets/sprites/boss_regent_dreadnought.png");
    // Phase 7+ boss weak point parts (for destruction visuals per combat-spec)
    this.load.image("boss_corsair_port_cannon", "assets/sprites/boss_corsair_port_cannon.png");
    this.load.image("boss_corsair_starboard_cannon", "assets/sprites/boss_corsair_starboard_cannon.png");
    this.load.image("boss_razor_drill_nose", "assets/sprites/boss_razor_drill_nose.png");
    this.load.image("boss_razor_crystal_sac", "assets/sprites/boss_razor_crystal_sac.png");
    this.load.image("boss_vine_heart_pod", "assets/sprites/boss_vine_heart_pod.png");
    this.load.image("boss_wraith_cloak_emitter", "assets/sprites/boss_wraith_cloak_emitter.png");
    this.load.image("boss_brood_furnace_vent", "assets/sprites/boss_brood_furnace_vent.png");
    this.load.image("boss_regent_engine_pod", "assets/sprites/boss_regent_engine_pod.png");
    this.load.image("vfx_explosion", "assets/sprites/vfx_explosion.png");
    this.load.image("vfx_muzzle", "assets/sprites/vfx_muzzle.png");
    this.load.image("vfx_trail", "assets/sprites/vfx_trail.png");
    this.load.image("vfx_spark", "assets/sprites/vfx_spark.png");
    this.load.image("vfx_charge_aura", "assets/sprites/vfx_charge_aura.png");
    this.load.image("vfx_roar_flash", "assets/sprites/vfx_roar_flash.png");
    this.load.image("hazard_debris", "assets/sprites/hazard_debris.png");
    this.load.image("hazard_lava_vent", "assets/sprites/hazard_lava_vent.png");
    this.load.image("hazard_crystal_shard", "assets/sprites/hazard_crystal_shard.png");
    this.load.image("hazard_space_mine", "assets/sprites/hazard_space_mine.png");
    this.load.image("proj_enemy_laser", "assets/sprites/proj_enemy_laser.png");
    this.load.image("proj_enemy_bomb", "assets/sprites/proj_enemy_bomb.png");
    this.load.image("proj_enemy_flame", "assets/sprites/proj_enemy_flame.png");

    // Real generated retro chiptune audio (procedural WAVs via scripts/gen_audio.py - 8-bit style)
    // Per-mission music variations (themed loops)
    this.load.audio("music_border_orbit", "assets/audio/music_border_orbit.wav");
    this.load.audio("music_glass_canyon", "assets/audio/music_glass_canyon.wav");
    this.load.audio("music_verdant_monolith", "assets/audio/music_verdant_monolith.wav");
    this.load.audio("music_nebula_graveyard", "assets/audio/music_nebula_graveyard.wav");
    this.load.audio("music_magma_hive", "assets/audio/music_magma_hive.wav");
    this.load.audio("music_citadel_run", "assets/audio/music_citadel_run.wav");
    this.load.audio("music_shard_belt", "assets/audio/music_shard_belt.wav");
    this.load.audio("music_frost_relay", "assets/audio/music_frost_relay.wav");
    this.load.audio("music_titan_wastes", "assets/audio/music_titan_wastes.wav");
    this.load.audio("music_orbital_ambush", "assets/audio/music_orbital_ambush.wav");
    this.load.audio("music_abyssal_bloom", "assets/audio/music_abyssal_bloom.wav");
    this.load.audio("music_polluted_meridian", "assets/audio/music_polluted_meridian.wav");
    this.load.audio("music_broken_foundry", "assets/audio/music_broken_foundry.wav");
    this.load.audio("music_crown_defense_grid", "assets/audio/music_crown_defense_grid.wav");
    this.load.audio("music_regent_core", "assets/audio/music_regent_core.wav");
    this.load.audio("music_boss_engagement", "assets/audio/music_boss_engagement.wav");
    // SFX
    this.load.audio("sfx_blaster", "assets/audio/sfx_blaster.wav");
    this.load.audio("sfx_explosion", "assets/audio/sfx_explosion.wav");
    this.load.audio("sfx_boost", "assets/audio/sfx_boost.wav");
    this.load.audio("sfx_charge", "assets/audio/sfx_charge.wav");
    this.load.audio("sfx_hit", "assets/audio/sfx_hit.wav");
    this.load.audio("sfx_pickup", "assets/audio/sfx_pickup.wav");
    this.load.audio("sfx_laser", "assets/audio/sfx_laser.wav");
    this.load.audio("sfx_menu_click", "assets/audio/sfx_menu_click.wav");
    this.load.audio("sfx_player_damage", "assets/audio/sfx_player_damage.wav");
    this.load.audio("sfx_boss_roar", "assets/audio/sfx_boss_roar.wav");
    this.load.audio("sfx_objective", "assets/audio/sfx_objective.wav");
    this.load.audio("sfx_hover", "assets/audio/sfx_hover.wav");
    this.load.audio("sfx_low_health", "assets/audio/sfx_low_health.wav");
  }

  create() {
    // Create AudioService early so volumes and SFX are available from MainMenu onward
    const audioService = new AudioService(this);
    this.game.registry.set('audioService', audioService);

    // Apply persisted volumes early (from save)
    const saveService = new SaveService();
    const vols = saveService.getVolumes();
    audioService.setMasterVolume(vols.master);
    audioService.setMusicVolume(vols.music);
    audioService.setSfxVolume(vols.sfx);

    this.scene.start("MainMenu");
  }
}
