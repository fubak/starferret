import Phaser from "phaser";
import { DODGE_VELOCITY_MULTIPLIER, MAX_CHARGE_MS, PLAYER_DEFAULTS, SPRITE_REF_WIDTH, SPEED_REF_WIDTH } from "../../config/constants";
import { InputService } from "../../systems/InputService";
import { CombatSystem } from "../../systems/CombatSystem";
import { SaveService } from "../../systems/SaveService";
import { ModifiedDefaults, UpgradeService } from "../../systems/UpgradeService";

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

export class PlayerShip extends Phaser.Physics.Arcade.Sprite {
  hull: number;
  maxHull: number;
  shield: number;
  maxShield: number;
  armor: number;
  boost: number;
  maxBoost: number;
  private upgradeDefaults: ModifiedDefaults;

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
    private inputService: InputService,
    private combatSystem: CombatSystem
  ) {
    super(scene, x, y, "ship_player");
    scene.add.existing(this);
    scene.physics.add.existing(this);

    // Apply upgrade-modified stats
    const save = new SaveService().load();
    const { defaults } = UpgradeService.getModifiedDefaults(save.campaign.purchasedUpgrades);
    this.upgradeDefaults = defaults;
    this.maxHull = defaults.maxHull;
    this.hull = defaults.maxHull;
    this.maxShield = defaults.maxShield;
    this.shield = defaults.maxShield;
    this.armor = defaults.armor;
    this.maxBoost = defaults.boostMax;
    this.boost = defaults.boostMax;

    // Scale sprites to match screen width
    const spriteScale = Math.max(0.5, scene.scale.width / SPRITE_REF_WIDTH);
    this.setScale(spriteScale);
    const hitRadius = 10 * spriteScale;
    (this.body as Phaser.Physics.Arcade.Body).setCircle(hitRadius, (this.width / 2) - hitRadius, (this.height / 2) - hitRadius);

    this.setDepth(40);
    this.setDrag(PLAYER_DEFAULTS.drag, PLAYER_DEFAULTS.drag);
    const speedScale = Math.max(1, scene.scale.width / SPEED_REF_WIDTH);
    this.setMaxVelocity(PLAYER_DEFAULTS.maxSpeed * speedScale, PLAYER_DEFAULTS.maxSpeed * speedScale * 0.6);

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
      let accel = PLAYER_DEFAULTS.acceleration * speedScale;
      const boosting = this.inputService.isBoostHeld() && this.boost > 0 && move.x !== 0;
      if (boosting) {
        accel *= PLAYER_DEFAULTS.boostMultiplier;
        this.boost = Math.max(0, this.boost - PLAYER_DEFAULTS.boostDrainPerSecond * (deltaMs / 1000));
      }
      if (move.x !== 0) {
        body.setAccelerationX(move.x * accel);
      } else {
        body.setAccelerationX(0);
      }
    }

    // Vertical: keyboard only
    const moveY = move.y * 0.6;
    let accelY = PLAYER_DEFAULTS.acceleration * speedScale;
    const boostingY = this.inputService.isBoostHeld() && this.boost > 0 && moveY !== 0;
    if (boostingY) {
      accelY *= PLAYER_DEFAULTS.boostMultiplier;
      this.boost = Math.max(0, this.boost - PLAYER_DEFAULTS.boostDrainPerSecond * (deltaMs / 1000));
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
    if (this.boost < this.maxBoost) {
      this.boost = Math.min(this.maxBoost, this.boost + this.upgradeDefaults.boostRegenPerSecond * (deltaMs / 1000));
    }
    if (time - this.lastDamageAt > this.upgradeDefaults.shieldRegenDelayMs && this.shield < this.maxShield) {
      this.shield = Math.min(this.maxShield, this.shield + PLAYER_DEFAULTS.shieldRegenPerSecond * (deltaMs / 1000));
    }
  }

  private firePrimary(time: number) {
    if (time - this.lastFire < this.combatSystem.primaryIntervalMs) {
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
}
