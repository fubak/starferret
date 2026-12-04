import { ShipDefinition } from "../utils/types";

/**
 * TransformationService manages the mid-battle ship transformation mechanic.
 *
 * When the transformation meter fills (from kills + combo), the player can
 * activate a temporary powered-up form with enhanced stats and a unique weapon.
 *
 * Phase 9 feature.
 */

/** Transformation meter fills from combat actions. */
export interface TransformationState {
  readonly meter: number;       // 0-100
  readonly maxMeter: number;    // 100
  readonly isTransformed: boolean;
  readonly remainingMs: number; // ms left in transformation
  readonly transformedShipId: string | null;
}

/** Per-ship transformation definition. */
export interface TransformationDef {
  readonly shipId: string;
  readonly transformedTextureKey: string;
  readonly durationMs: number;
  readonly hullMultiplier: number;
  readonly shieldMultiplier: number;
  readonly damageMultiplier: number;
  readonly speedMultiplier: number;
  readonly specialWeaponId: string;
  readonly meterCostPercent: number; // 100 = full meter consumed
}

const TRANSFORMATION_DEFS: readonly TransformationDef[] = [
  {
    shipId: "viper",
    transformedTextureKey: "ship_player", // reuse with tint
    durationMs: 8000,
    hullMultiplier: 1.5,
    shieldMultiplier: 2.0,
    damageMultiplier: 1.8,
    speedMultiplier: 1.3,
    specialWeaponId: "p_charge_3",
    meterCostPercent: 100,
  },
  {
    shipId: "hawk",
    transformedTextureKey: "ship_player",
    durationMs: 6000,
    hullMultiplier: 1.2,
    shieldMultiplier: 1.5,
    damageMultiplier: 2.5,
    speedMultiplier: 1.8,
    specialWeaponId: "p_arc",
    meterCostPercent: 100,
  },
  {
    shipId: "sentinel",
    transformedTextureKey: "ship_player",
    durationMs: 10000,
    hullMultiplier: 2.0,
    shieldMultiplier: 2.5,
    damageMultiplier: 1.4,
    speedMultiplier: 1.1,
    specialWeaponId: "p_nova",
    meterCostPercent: 100,
  },
];

/** Meter gain amounts per action. */
const METER_GAINS = {
  kill: 3,
  comboKill: 5,      // per combo tier
  bossPhaseHit: 8,
  perfectDodge: 4,   // dodge through a projectile
  chargeHit: 6,
} as const;

export class TransformationService {
  private meter = 0;
  private readonly maxMeter = 100;
  private isTransformed = false;
  private remainingMs = 0;
  private activeDef: TransformationDef | null = null;
  private readonly shipId: string;

  constructor(shipDef: ShipDefinition) {
    this.shipId = shipDef.id;
  }

  /** Add meter from a combat action. */
  addMeter(action: keyof typeof METER_GAINS, multiplier = 1): void {
    if (this.isTransformed) return;
    this.meter = Math.min(this.maxMeter, this.meter + METER_GAINS[action] * multiplier);
  }

  /** Check if transformation is ready. */
  isReady(): boolean {
    return !this.isTransformed && this.meter >= this.maxMeter;
  }

  /** Activate transformation. Returns the def if successful. */
  activate(): TransformationDef | null {
    if (!this.isReady()) return null;
    const def = TRANSFORMATION_DEFS.find((d) => d.shipId === this.shipId);
    if (!def) return null;

    this.meter -= (this.maxMeter * def.meterCostPercent) / 100;
    this.isTransformed = true;
    this.remainingMs = def.durationMs;
    this.activeDef = def;
    return def;
  }

  /** Update timer. Call each frame. */
  update(deltaMs: number): void {
    if (!this.isTransformed) return;
    this.remainingMs -= deltaMs;
    if (this.remainingMs <= 0) {
      this.isTransformed = false;
      this.remainingMs = 0;
      this.activeDef = null;
    }
  }

  /** Get current stat multipliers (1.0 if not transformed). */
  getMultipliers(): { hull: number; shield: number; damage: number; speed: number } {
    if (!this.isTransformed || !this.activeDef) {
      return { hull: 1, shield: 1, damage: 1, speed: 1 };
    }
    return {
      hull: this.activeDef.hullMultiplier,
      shield: this.activeDef.shieldMultiplier,
      damage: this.activeDef.damageMultiplier,
      speed: this.activeDef.speedMultiplier,
    };
  }

  /** Get current transformation state for HUD display. */
  getState(): TransformationState {
    return {
      meter: this.meter,
      maxMeter: this.maxMeter,
      isTransformed: this.isTransformed,
      remainingMs: this.remainingMs,
      transformedShipId: this.activeDef?.shipId ?? null,
    };
  }

  /** Get the def for a specific ship. */
  static getDefForShip(shipId: string): TransformationDef | undefined {
    return TRANSFORMATION_DEFS.find((d) => d.shipId === shipId);
  }
}
