import { SPRITE_REF_WIDTH } from "./constants";

/** Native ship sprite height in source PNGs (see rd_manifest ships). */
export const SHIP_SOURCE_HEIGHT = 96;

/** Target on-screen ship height at 1920×1080 before boss/elite multipliers. */
export const TARGET_SHIP_SCREEN_HEIGHT = 88;

/**
 * Gameplay sprite scale for ships, projectiles, pickups, FX tied to viewport width.
 * At 1920px wide: 96px source → ~88px on screen.
 */
export function gameplaySpriteScale(viewportWidth: number): number {
  const base = Math.max(0.5, viewportWidth / SPRITE_REF_WIDTH);
  return base * (TARGET_SHIP_SCREEN_HEIGHT / SHIP_SOURCE_HEIGHT);
}

/** Main-menu decorative ship — matches gameplay apparent size at this viewport width. */
export function menuDecorShipScale(viewportWidth: number): number {
  const targetH = TARGET_SHIP_SCREEN_HEIGHT * (viewportWidth / SPRITE_REF_WIDTH);
  return targetH / SHIP_SOURCE_HEIGHT;
}
