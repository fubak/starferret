import Phaser from "phaser";
import { StatusEffect, StatusEffectType } from "../utils/types";

/** Diminishing returns window: re-applying the same type within this many ms reduces duration. */
const DIMINISH_WINDOW_MS = 2000;
/** Diminishing returns multiplier applied to duration on re-application. */
const DIMINISH_FACTOR = 0.7;

interface StatusTarget {
  x: number;
  y: number;
  statusEffects?: StatusEffect[];
}

export class StatusEffectManager {
  private scene: Phaser.Scene;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  /**
   * Apply a status effect to a target.
   * Handles diminishing returns: if the same effect type was applied within
   * the last 2s, the new duration is reduced to 70%.
   */
  apply(target: StatusTarget, effect: StatusEffect): void {
    if (!target.statusEffects) {
      target.statusEffects = [];
    }

    const now = this.scene.time.now;

    // Check for diminishing returns — same type applied recently.
    const existing = target.statusEffects.find(
      (e) => e.type === effect.type && now - e.appliedAt < DIMINISH_WINDOW_MS,
    );

    const adjustedDuration = existing
      ? Math.floor(effect.durationMs * DIMINISH_FACTOR)
      : effect.durationMs;

    // Remove the old effect of the same type (replace with new).
    const filtered = target.statusEffects.filter((e) => e.type !== effect.type);

    const newEffect: StatusEffect = {
      type: effect.type,
      durationMs: adjustedDuration,
      intensity: effect.intensity,
      source: effect.source,
      appliedAt: now,
    };

    target.statusEffects = [...filtered, newEffect];
  }

  /**
   * Tick all active status effects on every target.
   * Removes expired effects (immutably replaces the array).
   */
  update(deltaMs: number, targets: Iterable<StatusTarget>): void {
    for (const target of targets) {
      if (!target.statusEffects || target.statusEffects.length === 0) continue;

      const remaining = target.statusEffects.filter((e) => {
        const elapsed = this.scene.time.now - e.appliedAt;
        return elapsed < e.durationMs;
      });

      // Only reassign if something was removed.
      if (remaining.length !== target.statusEffects.length) {
        target.statusEffects = remaining;
      }
    }
  }

  /**
   * Get the speed multiplier for a target based on active slow/freeze effects.
   * Returns 1.0 if no slow effects, down to 0.5 at maximum slow.
   */
  getSpeedMultiplier(target: StatusTarget): number {
    if (!target.statusEffects || target.statusEffects.length === 0) return 1.0;

    let slowIntensity = 0;
    for (const e of target.statusEffects) {
      if (e.type === "slow" || e.type === "freeze") {
        slowIntensity = Math.max(slowIntensity, e.intensity);
      }
    }

    // Clamp between 0.5 and 1.0.
    return Math.max(0.5, 1.0 - slowIntensity);
  }

  /**
   * Get the damage multiplier for burn/corrode DOT.
   * Returns the total DOT intensity (0 if no burn/corrode).
   * Caller should apply this as damage-per-second to the target.
   */
  getDamageMultiplier(target: StatusTarget): number {
    if (!target.statusEffects || target.statusEffects.length === 0) return 0;

    let dotIntensity = 0;
    for (const e of target.statusEffects) {
      if (e.type === "burn" || e.type === "corrode") {
        dotIntensity += e.intensity;
      }
    }

    return dotIntensity;
  }

  /** Check if a target is currently stunned (emp or freeze with high intensity). */
  isStunned(target: StatusTarget): boolean {
    if (!target.statusEffects || target.statusEffects.length === 0) return false;

    return target.statusEffects.some(
      (e) => e.type === "emp" || (e.type === "freeze" && e.intensity >= 0.8),
    );
  }
}
