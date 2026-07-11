export const GAME_WIDTH = 480;
export const GAME_HEIGHT = 270;
export const SAVE_VERSION = 1;
export const COMBO_THRESHOLDS = [0, 5, 12, 20];
export const CAMERA_LERP = 0.1;

// Vertical scroller constants (Phase 1+)
export const SCROLL_SPEED = 165; // tuned for 1942 vertical balance/polish (Phase 7); lower for more readable patterns
export const MAX_ACTIVE_ENEMIES = 22; // performance cap for 60fps (Phase 7)
export const PLAY_BAND_TOP_FRAC = 0.62; // player target band starts at this fraction of screen height from top
export const PLAY_BAND_HEIGHT_FRAC = 0.22;
export const PLAY_MARGIN_X = 72; // minimum distance from left/right edges for the player

export const PLAYER_BLASTER_DAMAGE = 8;
export const PLAYER_CONTACT_DAMAGE = 10;
export const PLAYER_DAMAGE_COOLDOWN_MS = 500;
export const PICKUP_HULL_REPAIR = 10;
export const PICKUP_SHIELD_BOOST = 6;
export const PICKUP_SALVAGE = 12;
