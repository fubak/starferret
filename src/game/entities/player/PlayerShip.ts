import Phaser from "phaser";
import { InputService } from "../../systems/InputService";
import { CombatSystem } from "../../systems/CombatSystem";
import { DamageCalculator } from "../../simulation/DamageCalculator";
import { PLAYER_DAMAGE_COOLDOWN_MS } from "../../config/constants";
import { ChargeCannon } from "../../weapons/ChargeCannon";
import { SeededRNG } from "../../core/SeededRNG";
import { AudioService } from "../../systems/AudioService";

const ACCELERATION = 1800;
const MAX_SPEED = 330;
const SHIP_DISPLAY_PX = 96;

function isDynamicBody(
  body: Phaser.Types.Physics.Arcade.GameObjectWithBody["body"] | null,
): body is Phaser.Physics.Arcade.Body {
  return body instanceof Phaser.Physics.Arcade.Body;
}

export class PlayerShip extends Phaser.Physics.Arcade.Sprite {
  private chargeCannon!: ChargeCannon;
  private dead = false;
  private lastDamageAt = Number.NEGATIVE_INFINITY;
  private rollUntil = 0;
  private isRollingVisual = false;
  private rng = new SeededRNG(42); // fixed seed for deterministic roll visual twitch (polish cleanup)
  private lastLowHealth = 0;
  hull = 100;
  shield = 60;
  armor = 0;
  maxHull = 100;
  maxShield = 60;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    private inputService: InputService,
    private combatSystem: CombatSystem,
    private audioService?: AudioService,
  ) {
    super(scene, x, y, "ship_player");
    scene.add.existing(this);
    scene.physics.add.existing(this);

    if (!isDynamicBody(this.body)) {
      throw new Error("PlayerShip requires a dynamic Arcade Physics body");
    }

    // Scale the 1024×1024 source down to SHIP_DISPLAY_PX display size.
    // setCircle offsets must use displayWidth, not frame width, to stay centered.
    this.setDisplaySize(SHIP_DISPLAY_PX, SHIP_DISPLAY_PX);
    const r = 30;
    const off = SHIP_DISPLAY_PX / 2 - r;
    this.body.setCircle(r, off, off);
    this.setDepth(40);
    this.setDrag(800, 800);
    this.setMaxVelocity(MAX_SPEED, MAX_SPEED);
    this.chargeCannon = new ChargeCannon(
      this.scene,
      this.combatSystem.projectileManager,
    );

    this.emitStatsUpdate();
  }

  update(time: number, _delta: number) {
    const body = this.body;
    if (!isDynamicBody(body)) {
      return;
    }

    if (this.dead) {
      body.setAcceleration(0, 0);
      body.setVelocity(0, 0);
      return;
    }

    // Vertical scroller hybrid controls (Phase 1+)
    // Horizontal: mouse-driven target (InputService pointer gives world X)
    const pointer = this.inputService.getPointer();
    const targetX = pointer.x;

    // Gentle horizontal acceleration toward mouse X (clamping happens in GameplayScene + margins)
    const dx = targetX - this.x;
    const horizAccel = Phaser.Math.Clamp(dx * 8, -ACCELERATION, ACCELERATION);
    body.setAcceleration(horizAccel, 0); // no free Y accel in vertical mode

    // Keep some drag so it feels responsive but not snappy
    body.setDrag(600, 800);

    // Face mostly "up" the screen (forward) with light banking based on horizontal velocity
    // Phase 7+: use banked sprite variants for stronger visual tilt in vertical scroller (plus subtle rotation)
    const vx = body.velocity.x;
    const bank = Phaser.Math.Clamp(vx / 420, -0.35, 0.35);
    this.setRotation(-Math.PI / 2 + bank * 0.5); // reduced rotation, rely on sprite
    if (bank > 0.15) {
      this.setTexture("ship_player_bank_right");
    } else if (bank < -0.15) {
      this.setTexture("ship_player_bank_left");
    } else {
      this.setTexture("ship_player");
    }

    // Barrel roll / loop (Shift) - short invuln + visual + small horizontal twitch
    const now = this.scene.time.now;
    if (this.inputService.isRolling() && now > this.rollUntil) {
      this.rollUntil = now + 220; // per original dodge duration
      this.isRollingVisual = true;
      // Small "loop" twitch in current horizontal direction or deterministic lane escape (using rng for polish cleanup)
      const twitch = (vx > 0 ? 1 : vx < 0 ? -1 : (this.rng.random() > 0.5 ? 1 : -1)) * 140;
      body.setVelocity(body.velocity.x + twitch, body.velocity.y - 40);
      this.setTint(0xffe066);
      this.scene.time.delayedCall(180, () => {
        if (!this.dead && this.active) {
          this.clearTint();
          this.isRollingVisual = false;
        }
      });
    }

    const firing = this.inputService.isFiring();
    if (firing) {
      if (!this.chargeCannon.isCharging) {
        this.chargeCannon.startCharge();
        if (this.audioService) {
          this.audioService.playSfx("sfx_charge");
        } else {
          (this.scene as any).sound.play("sfx_charge");
        }
      }
      this.chargeCannon.update(_delta);
    } else if (this.chargeCannon.isCharging) {
      // Straight forward only (classic 1942 style, per clarification). No mouse bias.
      const fireAngle = -Math.PI / 2;
      this.chargeCannon.fire(this.x, this.y, fireAngle);
      if (this.audioService) {
        this.audioService.playSfx("sfx_blaster");
      } else {
        (this.scene as any).sound.play("sfx_blaster");
      }
    }

    // Low health warning loop (continuous beep when critical)
    if (this.hull < 30 && now - this.lastLowHealth > 800) {
      if (this.audioService) {
        this.audioService.playSfx("sfx_low_health");
      } else {
        (this.scene as any).sound.play("sfx_low_health");
      }
      this.lastLowHealth = now;
    }
  }

  takeDamage(amount: number): boolean {
    if (this.dead) {
      return true;
    }

    if (this.isInvulnerable()) {
      return false;
    }

    const result = DamageCalculator.applyDamage(this, amount);
    const now = this.scene.time.now;
    if (
      result.damageDealt > 0 &&
      now - this.lastDamageAt < PLAYER_DAMAGE_COOLDOWN_MS
    ) {
      return false;
    }

    this.shield = result.newShield;
    this.hull = result.newHull;

    if (result.damageDealt > 0) {
      this.lastDamageAt = now;
      this.showDamageFeedback();
      if (this.audioService) {
        this.audioService.playSfx("sfx_player_damage");
      } else {
        (this.scene as any).sound.play("sfx_hit");
      }
      const nowTime = this.scene.time.now;
      if (this.hull < 30 && nowTime - this.lastLowHealth > 800) {
        if (this.audioService) {
          this.audioService.playSfx("sfx_low_health");
        } else {
          (this.scene as any).sound.play("sfx_low_health");
        }
        this.lastLowHealth = nowTime;
      }
    }

    if (result.killed) {
      this.dead = true;
      const body = this.body;
      if (isDynamicBody(body)) {
        body.setAcceleration(0, 0);
        body.setVelocity(0, 0);
        body.enable = false;
      }
      this.emit("player-death", this);
    }

    this.emitStatsUpdate();
    return result.killed;
  }

  healHull(amount: number) {
    if (this.dead) {
      return;
    }
    this.hull = Math.min(this.maxHull, this.hull + amount);
    this.emitStatsUpdate();
  }

  boostShield(amount: number) {
    if (this.dead) {
      return;
    }
    this.shield = Math.min(this.maxShield, this.shield + amount);
    this.emitStatsUpdate();
  }

  private showDamageFeedback() {
    this.setTint(0xff0000);
    this.scene.time.delayedCall(100, () => {
      if (!this.dead && this.active) {
        this.clearTint();
      }
    });
  }

  emitStatsUpdate(): void {
    const game = this.scene?.game;
    if (game?.events) {
      game.events.emit("player-stats-update", {
        hull: this.hull,
        shield: this.shield,
        maxHull: this.maxHull,
        maxShield: this.maxShield,
      });
    }
  }

  // Vertical scroller helpers
  isInvulnerable(): boolean {
    return this.scene.time.now < this.rollUntil || this.scene.time.now - this.lastDamageAt < 180;
  }

  get isBoosting(): boolean {
    return this.inputService.isBoosting();
  }

  // Phase 7 polish: basic upgrade application (maps from data/upgrades.json; called on spawn)
  applyUpgrades(purchased?: string[] | null) {
    if (!Array.isArray(purchased)) {
      return;
    }
    purchased.forEach((id) => {
      if (id === "hull_plating_1") {
        this.maxHull = Math.max(this.maxHull, 120);
        this.armor = Math.max(this.armor, 1);
      } else if (id === "max_shield_1") {
        this.maxShield = Math.max(this.maxShield, 80);
      } else if (id === "shield_regen_1") {
        this.maxShield = Math.max(this.maxShield, 90);
      } else if (id === "boost_tank_1") {
        // demo: longer effective boost via player logic (input handles duration)
        this.maxHull = Math.max(this.maxHull, 105);
      } else if (id === "pickup_magnet_1" || id === "emergency_drop_1") {
        this.armor = Math.max(this.armor, 1);
      } else if (id === "charge_pierce_1") {
        this.armor = Math.max(this.armor, 2); // demo: effective vs armored
      }
      // others (blaster_rate, charge_size, missile, dodge, boost_regen, hull) stubbed or stat mapped for demo
    });
    this.hull = this.maxHull; // refresh for demo
    this.shield = this.maxShield;
  }
}
