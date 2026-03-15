export const LEGACY_GAME_WIDTH = 480;
export const LEGACY_GAME_HEIGHT = 270;

export const DESIGN_WIDTH = 1920;
export const DESIGN_HEIGHT = 1080;

export const MIN_DPR = 1;
export const MAX_DPR = 2;

export const WORLD_WIDTH = 4096;
export const WORLD_HEIGHT = 4096;

export const CORRIDOR_WIDTH = 480;
export const CORRIDOR_HEIGHT = 16384;
export const AUTO_SCROLL_SPEED = 60;

/**
 * Scaling reference widths.
 * SPRITE_REF_WIDTH  — denominator for visual sprite size (bigger = smaller sprites)
 * SPEED_REF_WIDTH   — denominator for velocities / scroll (keeps 480-era feel)
 */
export const SPRITE_REF_WIDTH = 1920;
export const SPEED_REF_WIDTH = 480;

export const SAVE_VERSION = 3;

export const COMBO_THRESHOLDS = [0, 5, 12, 20];
export const COMBO_WINDOW_MS = 4500;

export const CAMERA_LERP = 0.1;

export const MAX_CHARGE_MS = 1100;
export const BOSS_INITIAL_DELAY_MS = 1500;
export const BOSS_PHASE_THRESHOLDS = { phase2: 0.7, phase3: 0.35 } as const;
export const BOSS_ATTACK_INTERVALS = { phase1: 3500, phase2: 2800, phase3: 2200 } as const;

/** Per-boss attack interval overrides (multiplier applied to base BOSS_ATTACK_INTERVALS). */
export const BOSS_ATTACK_SPEED: Record<string, number> = {
  corsair_carrier: 1.0,
  razor_mole: 1.1,
  vine_sentinel: 0.9,
  wraith_frigate: 0.85,
  brood_furnace: 0.8,
  regent_dreadnought: 0.7,
};

/** Depth layer constants for consistent z-ordering. */
export const DEPTH = {
  STARFIELD_FAR: 0,
  STARFIELD_MID: 1,
  STARFIELD_NEAR: 2,
  ENGINE_TRAIL: 35,
  PLAYER: 40,
  ENEMY: 42,
  BOSS: 45,
  MUZZLE_FLASH: 55,
  GLOW_OVERLAY: 65,
  EXPLOSION: 70,
  FLOATING_TEXT: 80,
  HUD: 80,
  HUD_OVERLAY: 81,
  WARNING: 85,
  MENU: 90,
} as const;

/** Centralized color palette for UI elements. */
export const UI_COLORS = {
  GOLD: "#f3c969",
  TEAL: "#4fe3d6",
  TEAL_BRIGHT: "#6df5ff",
  WHITE: "#ffffff",
  GREY: "#888888",
  DARK_GREY: "#666666",
  DISABLED: "#444444",
  LIGHT_GREY: "#aaaaaa",
  RED: "#ff4444",
  ERROR_RED: "#ff7a7a",
  PURE_RED: "#ff0000",
  SUCCESS_GREEN: "#44aa66",
  YELLOW_BRIGHT: "#ffcc44",
  HEALTH_RED: 0xf35f5f,
  SHIELD_BLUE: 0x5fb8ff,
  BOOST_GREEN: 0x88d970,
  BOSS_ORANGE: 0xf36e3d,
} as const;

/** Centralized font sizes for UI consistency. */
export const FONT_SIZES = {
  XS: "14px",
  SM: "15px",
  SM_PLUS: "16px",
  MD: "18px",
  MD_PLUS: "20px",
  LG: "24px",
  LG_PLUS: "28px",
  XL: "36px",
  XL_PLUS: "42px",
  XXL: "52px",
  TITLE: "64px",
  HERO: "72px",
} as const;
export const DODGE_VELOCITY_MULTIPLIER = 7;
export const CONTACT_DAMAGE_FALLBACK = 6;
export const LOW_HEALTH_THRESHOLD = 25;
export const LOW_HEALTH_FLASH_COOLDOWN_MS = 1200;

export const PLAYER_DEFAULTS = {
  maxHull: 120,
  maxShield: 80,
  armor: 0,
  acceleration: 900,
  maxSpeed: 165,
  drag: 800,
  boostMax: 100,
  boostDrainPerSecond: 30,
  boostRegenPerSecond: 18,
  boostMultiplier: 1.7,
  dodgeDurationMs: 220,
  dodgeInvulnMs: 180,
  dodgeCooldownMs: 900,
  dodgeDistancePx: 70,
  shieldRegenDelayMs: 2000,
  shieldRegenPerSecond: 18,
  pickupMagnetRadius: 48,
} as const;

export const RANK_THRESHOLDS = {
  B: 5000,
  A: 9000,
  S: 13000,
} as const;

export const RANK_BONUS_SALVAGE = {
  C: 0,
  B: 20,
  A: 40,
  S: 70,
} as const;

export const MISSION_ORDER = [
  "border_orbit",
  "glass_canyon",
  "verdant_monolith",
  "nebula_graveyard",
  "magma_hive",
  "citadel_run",
] as const;

/** Per-mission stat multiplier for enemy HP/speed. Later missions are harder. */
export const MISSION_DIFFICULTY: Record<string, number> = {
  border_orbit: 1.0,
  glass_canyon: 1.1,
  verdant_monolith: 1.2,
  nebula_graveyard: 1.35,
  magma_hive: 1.5,
  citadel_run: 1.7,
} as const;

/** NG+ multiplier: each NG+ cycle adds 25% to mission difficulty. */
export const NG_PLUS_SCALING = 0.25;
