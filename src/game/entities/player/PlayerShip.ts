import Phaser from "phaser";
import { DIFFICULTY_MULTIPLIERS, DifficultyMultipliers, DODGE_VELOCITY_MULTIPLIER, MAX_CHARGE_MS, PLAYER_DEFAULTS, SPEED_REF_WIDTH } from "../../config/constants";
import { gameplaySpriteScale } from "../../config/spriteScale";
import { InputService } from "../../systems/InputService";
import { CombatSystem } from "../../systems/CombatSystem";
import { SaveService } from "../../systems/SaveService";
import { ModifiedDefaults, UpgradeService } from "../../systems/UpgradeService";
import { SaveData, ShipDefinition, ShipModifiers, StatusEffect, WingDefinition } from "../../utils/types";

export type SupportMode = "missile_swarm" | "emp_pulse" | "drone_turret";

export interface PlayerSnapshot {
  hull: number;
  maxHull: number;
  shield: number;
  maxShield: number;
  boost: number;
  maxBoost: number;
  supportMode: SupportMode;
  supportCooldownRemainingMs: number;
  chargeMs: number;
  isShieldRegenerating: boolean;
  isDodging: boolean;
  isBoosting: boolean;
}

/**
 * Fallback ShipDefinition that mirrors the original hardcoded PLAYER_DEFAULTS.
 * Used when no ShipDefinition is provided (backward compatibility).
 */
export const DEFAULT_SHIP_DEF: ShipDefinition = {
  id: "ship_player",
  displayName: "Ferret Mk-I",
  description: "Standard-issue interceptor. Balanced speed and firepower.",
  textureKey: "ship_player",
  baseHull: PLAYER_DEFAULTS.maxHull,
  baseShield: PLAYER_DEFAULTS.maxShield,
  baseArmor: PLAYER_DEFAULTS.armor,
  acceleration: PLAYER_DEFAULTS.acceleration,
  maxSpeed: PLAYER_DEFAULTS.maxSpeed,
  drag: PLAYER_DEFAULTS.drag,
  boostMax: PLAYER_DEFAULTS.boostMax,
  boostDrainPerSecond: PLAYER_DEFAULTS.boostDrainPerSecond,
  boostRegenPerSecond: PLAYER_DEFAULTS.boostRegenPerSecond,
  boostMultiplier: PLAYER_DEFAULTS.boostMultiplier,
  defaultWeaponId: "p_blast",
  hitboxRadius: 10,
  unlockCost: 0,
  unlockCurrency: "salvage",
} as const;

/** Resolve ship modifiers with defaults of 1.0 for any missing keys. */
function resolveModifiers(partial?: Partial<ShipModifiers>): ShipModifiers {
  return {
    fireRateMultiplier: partial?.fireRateMultiplier ?? 1,
    damageMultiplier: partial?.damageMultiplier ?? 1,
    shieldRegenMultiplier: partial?.shieldRegenMultiplier ?? 1,
    speedMultiplier: partial?.speedMultiplier ?? 1,
    pickupRadiusMultiplier: partial?.pickupRadiusMultiplier ?? 1,
  };
}

/** Merge two modifier sets multiplicatively. */
function mergeModifiers(a: ShipModifiers, b: Partial<ShipModifiers>): ShipModifiers {
  return {
    fireRateMultiplier: a.fireRateMultiplier * (b.fireRateMultiplier ?? 1),
    damageMultiplier: a.damageMultiplier * (b.damageMultiplier ?? 1),
    shieldRegenMultiplier: a.shieldRegenMultiplier * (b.shieldRegenMultiplier ?? 1),
    speedMultiplier: a.speedMultiplier * (b.speedMultiplier ?? 1),
    pickupRadiusMultiplier: a.pickupRadiusMultiplier * (b.pickupRadiusMultiplier ?? 1),
  };
}

export class PlayerShip extends Phaser.Physics.Arcade.Sprite {
  hull: number;
  maxHull: number;
  shield: number;
  maxShield: number;
  armor: number;
  boost: number;
  maxBoost: number;

  readonly shipDef: ShipDefinition;
  readonly damageMultiplier: number;
  readonly speedMultiplier: number;

  /** Active status effects (for Phase 5 integration). */
  statusEffects: StatusEffect[] = [];

  private inputService!: InputService;
  private combatSystem!: CombatSystem;
  private upgradeDefaults: ModifiedDefaults;
  private difficultyMult: DifficultyMultipliers;
  private resolvedModifiers: ShipModifiers;

  private lastFire = 0;
  private dodgeUntil = 0;
  private dodgeCooldownUntil = 0;
  private invulnerableUntil = 0;
  private boostForwardUntil = 0;
  private boostForwardCooldownUntil = 0;
  private boostForwardTargetY = 0;
  private supportMode: SupportMode = "missile_swarm";
  private supportCooldownUntil = 0;
  private chargeStartedAt = 0;
  private chargeMs = 0;
  private lastDamageAt = 0;
  private prevShield = 0;
  private shieldWasZero = false;

  /** Brief invulnerability at mission start (ms). */
  private static readonly SPAWN_INVULN_MS = 2500;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    shipDef: ShipDefinition,
    inputService: InputService,
    combatSystem: CombatSystem,
    save: SaveData,
  );
  /**
   * Legacy constructor — loads save internally.
   * @deprecated Prefer the ShipDefinition-based constructor.
   */
  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    inputService: InputService,
    combatSystem: CombatSystem,
  );
  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    shipDefOrInput: ShipDefinition | InputService,
    inputOrCombat: InputService | CombatSystem,
    combatOrSave?: CombatSystem | SaveData,
    maybeSave?: SaveData,
  ) {
    // Determine which overload was called
    const isLegacy = typeof (shipDefOrInput as ShipDefinition).baseHull !== "number";

    let shipDef: ShipDefinition;
    let inputService: InputService;
    let combatSystem: CombatSystem;
    let save: SaveData;

    if (isLegacy) {
      // Legacy: (scene, x, y, inputService, combatSystem)
      shipDef = DEFAULT_SHIP_DEF;
      inputService = shipDefOrInput as InputService;
      combatSystem = inputOrCombat as CombatSystem;
      const saveService = new SaveService();
      save = saveService.load();
    } else {
      // New: (scene, x, y, shipDef, inputService, combatSystem, save)
      shipDef = shipDefOrInput as ShipDefinition;
      inputService = inputOrCombat as InputService;
      combatSystem = combatOrSave as CombatSystem;
      save = maybeSave as SaveData;
    }

    super(scene, x, y, shipDef.textureKey);
    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.shipDef = shipDef;
    this.inputService = inputService;
    this.combatSystem = combatSystem;

    // --- Compute base stats from ShipDefinition ---
    let baseHull = shipDef.baseHull;
    let baseShield = shipDef.baseShield;
    let baseArmor = shipDef.baseArmor;
    let baseSpeed = shipDef.maxSpeed;

    // Apply evolution tier bonuses (accumulate all tiers up to current)
    const currentTier = save.campaign.shipEvolutionTiers[shipDef.id] ?? 1;
    for (const evo of shipDef.evolutions ?? []) {
      if (evo.tier <= currentTier) {
        baseHull += evo.hullBonus;
        baseShield += evo.shieldBonus;
        baseArmor += evo.armorBonus;
        baseSpeed += evo.speedBonus;
      }
    }

    // Resolve ship modifiers (from ship definition)
    let modifiers = resolveModifiers(shipDef.modifiers);

    // Apply wing modifiers if equipped
    // NOTE: Wing definitions are looked up externally; we only apply
    // equippedWingId modifiers if a wing registry is available in scene data.
    const wingDefs = (scene.data?.get?.("wingDefs") as Record<string, WingDefinition> | undefined);
    if (save.campaign.equippedWingId && wingDefs) {
      const wing = wingDefs[save.campaign.equippedWingId];
      if (wing?.modifiers) {
        modifiers = mergeModifiers(modifiers, wing.modifiers);
      }
    }

    this.resolvedModifiers = modifiers;
    this.damageMultiplier = modifiers.damageMultiplier;
    this.speedMultiplier = modifiers.speedMultiplier;

    // --- Apply upgrade-modified stats ---
    const { defaults } = UpgradeService.getModifiedDefaults(save.campaign.purchasedUpgrades);
    const dm = DIFFICULTY_MULTIPLIERS[save.options.difficulty] ?? DIFFICULTY_MULTIPLIERS.normal;
    this.difficultyMult = dm;
    this.upgradeDefaults = defaults;

    // Hull: start from ship base, add upgrade delta, apply difficulty
    const upgradeHullDelta = defaults.maxHull - PLAYER_DEFAULTS.maxHull;
    this.maxHull = Math.floor((baseHull + upgradeHullDelta) * dm.playerHull);
    this.hull = this.maxHull;

    // Shield: start from ship base, add upgrade delta, apply difficulty + modifier
    const upgradeShieldDelta = defaults.maxShield - PLAYER_DEFAULTS.maxShield;
    this.maxShield = Math.floor((baseShield + upgradeShieldDelta) * dm.playerShield);
    this.shield = this.maxShield;

    // Armor: ship base + upgrade delta
    const upgradeArmorDelta = defaults.armor - PLAYER_DEFAULTS.armor;
    this.armor = baseArmor + upgradeArmorDelta;

    // Boost: use upgrade-modified values (ship definition supplies the base)
    const upgradeBoostDelta = defaults.boostMax - PLAYER_DEFAULTS.boostMax;
    this.maxBoost = shipDef.boostMax + upgradeBoostDelta;
    this.boost = this.maxBoost;

    // Scale sprites to match screen width
    const spriteScale = gameplaySpriteScale(scene.scale.width);
    this.setScale(spriteScale);
    const hitRadius = shipDef.hitboxRadius * spriteScale;
    (this.body as Phaser.Physics.Arcade.Body).setCircle(hitRadius, (this.width / 2) - hitRadius, (this.height / 2) - hitRadius);

    this.setDepth(40);
    this.setDrag(shipDef.drag, shipDef.drag);
    const speedScale = Math.max(1, scene.scale.width / SPEED_REF_WIDTH);
    const effectiveMaxSpeed = baseSpeed * modifiers.speedMultiplier;
    this.setMaxVelocity(effectiveMaxSpeed * speedScale, effectiveMaxSpeed * speedScale * 0.6);

    // Grant brief invulnerability at spawn
    this.invulnerableUntil = scene.time.now + PlayerShip.SPAWN_INVULN_MS;
  }

  update(time: number, deltaMs: number) {
    this.updateMovement(time, deltaMs);
    this.updateWeapons(time);
    this.updateRegen(deltaMs, time);
    this.updatePresentation(time);
  }

  private updateMovement(time: number, deltaMs: number) {
    const move = this.inputService.getMovement();
    const mouseActive = this.inputService.isMouseActive();

    // Ship always faces forward (upward) — no rotation
    this.setRotation(0);

    const speedScale = Math.max(1, this.scene.scale.width / SPEED_REF_WIDTH);
    const body = this.body as Phaser.Physics.Arcade.Body;

    // Dodge handling (SHIFT)
    if (this.inputService.dodgePressed() && time >= this.dodgeCooldownUntil) {
      this.dodgeCooldownUntil = time + this.upgradeDefaults.dodgeCooldownMs;
      this.dodgeUntil = time + PLAYER_DEFAULTS.dodgeDurationMs;
      this.invulnerableUntil = time + PLAYER_DEFAULTS.dodgeInvulnMs;
      const dodgeDir = move.x !== 0 ? move.x : -1;
      body.setVelocity(dodgeDir * (PLAYER_DEFAULTS.dodgeDistancePx * DODGE_VELOCITY_MULTIPLIER), 0);
    }
    if (time < this.dodgeUntil) {
      return;
    }

    // Forward boost (SPACE) — rush upward 25% of screen height
    if (this.inputService.boostForwardPressed() && time >= this.boostForwardCooldownUntil) {
      const cam = this.scene.cameras.main;
      const boostDist = cam.height * 0.25;
      this.boostForwardTargetY = this.y - boostDist;
      this.boostForwardUntil = time + 350;
      this.boostForwardCooldownUntil = time + 1200;
      this.invulnerableUntil = Math.max(this.invulnerableUntil, time + 300);
    }
    if (time < this.boostForwardUntil) {
      const dy = this.boostForwardTargetY - this.y;
      body.setVelocityY(dy * 12);
      body.setAccelerationY(0);
      // Still allow horizontal movement during boost
    } else if (this.boostForwardUntil > 0 && time >= this.boostForwardUntil) {
      // Boost finished — drift back down naturally
      this.boostForwardUntil = 0;
    }

    // Mouse: ship snaps to pointer X directly (zero lag)
    if (mouseActive && move.x === 0) {
      const targetX = this.inputService.getPointerWorldX();
      this.x = targetX;
      body.setVelocityX(0);
      body.setAccelerationX(0);
    } else {
      // Keyboard movement
      let accel = this.shipDef.acceleration * speedScale;
      const boosting = this.inputService.isBoostHeld() && this.boost > 0 && move.x !== 0;
      if (boosting) {
        accel *= this.shipDef.boostMultiplier;
        this.boost = Math.max(0, this.boost - this.shipDef.boostDrainPerSecond * (deltaMs / 1000));
      }
      if (move.x !== 0) {
        body.setAccelerationX(move.x * accel);
      } else {
        body.setAccelerationX(0);
      }
    }

    // Vertical: keyboard only
    const moveY = move.y * 0.6;
    let accelY = this.shipDef.acceleration * speedScale;
    const boostingY = this.inputService.isBoostHeld() && this.boost > 0 && moveY !== 0;
    if (boostingY) {
      accelY *= this.shipDef.boostMultiplier;
      this.boost = Math.max(0, this.boost - this.shipDef.boostDrainPerSecond * (deltaMs / 1000));
    }
    if (moveY !== 0) {
      body.setAccelerationY(moveY * accelY);
    } else {
      body.setAccelerationY(0);
    }
  }

  private updateWeapons(time: number) {
    if (this.inputService.cycleSupportPressed()) {
      this.supportMode = this.supportMode === "missile_swarm" ? "emp_pulse" : this.supportMode === "emp_pulse" ? "drone_turret" : "missile_swarm";
    }

    if (this.inputService.isChargeHeld()) {
      if (!this.chargeStartedAt) {
        this.chargeStartedAt = time;
      }
      this.chargeMs = Math.min(MAX_CHARGE_MS, time - this.chargeStartedAt);
    } else if (this.chargeStartedAt) {
      this.combatSystem.releaseChargeShot(this, this.chargeMs);
      this.chargeStartedAt = 0;
      this.chargeMs = 0;
    }

    if (!this.chargeStartedAt && this.inputService.isPrimaryFiring()) {
      this.firePrimary(time);
    }

    if (this.inputService.supportPressed() && time >= this.supportCooldownUntil) {
      this.supportCooldownUntil = time + this.combatSystem.castSupport(this, this.supportMode);
    }
  }

  private updateRegen(deltaMs: number, time: number) {
    // Boost regen — use upgrade-modified value with ship definition base
    const upgradeBoostRegenDelta = this.upgradeDefaults.boostRegenPerSecond - PLAYER_DEFAULTS.boostRegenPerSecond;
    const effectiveBoostRegen = this.shipDef.boostRegenPerSecond + upgradeBoostRegenDelta;
    if (this.boost < this.maxBoost) {
      this.boost = Math.min(this.maxBoost, this.boost + effectiveBoostRegen * (deltaMs / 1000));
    }

    // Shield regen — apply ship modifier + difficulty
    const shieldRegenRate = PLAYER_DEFAULTS.shieldRegenPerSecond * this.resolvedModifiers.shieldRegenMultiplier;
    if (time - this.lastDamageAt > this.upgradeDefaults.shieldRegenDelayMs && this.shield < this.maxShield) {
      this.shield = Math.min(this.maxShield, this.shield + shieldRegenRate * this.difficultyMult.playerShieldRegen * (deltaMs / 1000));
    }
  }

  private firePrimary(time: number) {
    // Apply fire rate modifier to weapon interval
    const baseInterval = this.combatSystem.weaponSystem.getFireInterval();
    const interval = Math.max(40, Math.floor(baseInterval * (1 / this.resolvedModifiers.fireRateMultiplier)));
    if (time - this.lastFire < interval) {
      return;
    }
    this.lastFire = time;
    this.combatSystem.firePlayerBlaster(this);
  }

  private updatePresentation(time: number) {
    if (time < this.dodgeUntil) {
      this.setAlpha(0.68);
      this.setTint(0x9fe8ff);
      return;
    }

    const lowHull = this.hull <= this.maxHull * 0.25;
    const charging = this.chargeMs > 0;
    const shieldActive = this.shield > 0;
    if (lowHull) {
      const pulse = 0.75 + 0.25 * Math.sin(time * 0.02);
      this.setAlpha(pulse);
      this.setTint(0xffaa88);
    } else if (charging) {
      this.setAlpha(1);
      this.setTint(this.chargeMs >= MAX_CHARGE_MS * 0.75 ? 0xffdd66 : 0x8ddcff);
    } else if (shieldActive) {
      this.setAlpha(1);
      this.setTint(0xffffff);
    } else {
      this.setAlpha(1);
      this.setTint(0xfff0f0);
    }
  }

  /** Grant permanent invulnerability (e.g. after boss defeat). */
  setInvulnerable() {
    this.invulnerableUntil = Number.MAX_SAFE_INTEGER;
  }

  applyDamage(amount: number): boolean {
    if (this.scene.time.now < this.invulnerableUntil) {
      return false;
    }

    this.lastDamageAt = this.scene.time.now;
    this.prevShield = this.shield;
    let incoming = Math.max(1, Math.floor(amount - this.armor));
    if (this.shield > 0) {
      const absorbed = Math.min(this.shield, incoming);
      this.shield -= absorbed;
      incoming -= absorbed;
    }
    if (incoming > 0) {
      this.hull -= incoming;
    }
    // Track shield break event
    if (this.prevShield > 0 && this.shield <= 0) {
      this.shieldWasZero = true;
    }
    return this.hull <= 0;
  }

  healHull(amount: number) {
    this.hull = Math.min(this.maxHull, this.hull + amount);
  }

  boostShield(amount: number) {
    this.shield = Math.min(this.maxShield, this.shield + amount);
  }

  refillBoost(amount: number) {
    this.boost = Math.min(this.maxBoost, this.boost + amount);
  }

  reduceSupportCooldown(ms: number) {
    this.supportCooldownUntil = Math.max(this.scene.time.now, this.supportCooldownUntil - ms);
  }

  getSnapshot(): PlayerSnapshot {
    const now = this.scene.time.now;
    return {
      hull: this.hull,
      maxHull: this.maxHull,
      shield: this.shield,
      maxShield: this.maxShield,
      boost: this.boost,
      maxBoost: this.maxBoost,
      supportMode: this.supportMode,
      supportCooldownRemainingMs: Math.max(0, this.supportCooldownUntil - now),
      chargeMs: this.chargeMs,
      isShieldRegenerating: now - this.lastDamageAt > this.upgradeDefaults.shieldRegenDelayMs && this.shield < this.maxShield,
      isDodging: now < this.dodgeUntil,
      isBoosting: now < this.boostForwardUntil,
    };
  }

  /** Returns true once if shield just broke (consumed on read). */
  consumeShieldBreak(): boolean {
    if (this.shieldWasZero) {
      this.shieldWasZero = false;
      return true;
    }
    return false;
  }

  /** Returns true if shield was absorbing damage in last hit. */
  hadShieldAbsorb(): boolean {
    return this.prevShield > 0 && this.shield < this.prevShield;
  }

  isDead() {
    return this.hull <= 0;
  }

  /** Effective pickup magnet radius (upgrade + ship modifier). */
  getPickupMagnetRadius(): number {
    return Math.floor(this.upgradeDefaults.pickupMagnetRadius * this.resolvedModifiers.pickupRadiusMultiplier);
  }
}
