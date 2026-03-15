import Phaser from "phaser";
import { DEPTH, SPRITE_REF_WIDTH, SPEED_REF_WIDTH } from "../../config/constants";
import { EnemyDefinition } from "../../utils/types";
import { ProjectileManager } from "../../systems/ProjectileManager";

/**
 * Flight pattern state machine for enemy AI.
 * Each AI type uses a pattern that defines how the enemy moves through
 * waypoints, swoops, and attack runs while staying in the upper screen zone.
 */
interface FlightState {
  /** Current phase of the flight pattern */
  phase: "enter" | "sweep" | "attack" | "retreat" | "orbit" | "divebomb" | "dodge";
  /** Time this phase started */
  phaseStartedAt: number;
  /** Duration of current phase in ms */
  phaseDuration: number;
  /** Entry direction: -1 = left, 1 = right */
  entryDir: number;
  /** Base Y position for sine-wave patterns */
  baseY: number;
  /** Amplitude for oscillation patterns */
  amplitude: number;
  /** Frequency multiplier for sine patterns */
  frequency: number;
  /** Index in formation (affects timing offsets) */
  formationIndex: number;
}

export class EnemyShip extends Phaser.Physics.Arcade.Sprite {
  private static textureMap: Record<string, string> = {
    needle_drone: "ship_enemy_needle",
    pike_interceptor: "ship_enemy_pike",
    bramble_bomber: "ship_enemy_bramble",
    static_turret: "ship_enemy_turret",
    shard_sniper: "ship_enemy_sniper",
    scarab_swarm: "ship_enemy_scarab",
    crown_ace: "ship_enemy_crown",
    pulse_engineer: "ship_enemy_engineer",
  };

  definition!: EnemyDefinition;
  hull = 0;
  shield = 0;
  armor = 0;
  private lastFire = 0;
  private stunnedUntil = 0;
  private flight!: FlightState;
  private spawnTime = 0;
  private hitFlashUntil = 0;
  private engineerBuffCooldown = 0;
  private telegraphUntil = 0;
  private lastTelegraphAt = 0;
  private baseScale = 1;
  /** Temporary speed multiplier from engineer buff */
  speedMultiplier = 1;
  /** Temporary fire rate multiplier from engineer buff */
  fireRateMultiplier = 1;

  constructor(scene: Phaser.Scene, x: number, y: number, key = "ship_enemy_needle") {
    super(scene, x, y, key);
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setDepth(DEPTH.ENEMY);
    const spriteScale = Math.max(0.5, scene.scale.width / SPRITE_REF_WIDTH);
    this.setScale(spriteScale);
    this.baseScale = spriteScale;
    const hitRadius = 10 * spriteScale;
    (this.body as Phaser.Physics.Arcade.Body).setCircle(hitRadius, (this.width / 2) - hitRadius, (this.height / 2) - hitRadius);
  }

  initialize(definition: EnemyDefinition) {
    this.definition = definition;
    this.hull = definition.hull;
    this.shield = definition.shield;
    this.armor = definition.armor;
    this.setTexture(EnemyShip.textureMap[definition.id] ?? "ship_enemy_needle");
    (this.body as Phaser.Physics.Arcade.Body).setEnable(true);
    this.setActive(true).setVisible(true);
    this.setTint(0xffffff);
    this.spawnTime = this.scene.time.now;
    this.hitFlashUntil = 0;
    this.telegraphUntil = 0;
    this.lastTelegraphAt = 0;

    // Warp-in scale effect
    this.setScale(0.01);
    const spriteScale = Math.max(0.5, this.scene.scale.width / SPRITE_REF_WIDTH);
    this.scene.tweens.add({
      targets: this,
      scaleX: spriteScale,
      scaleY: spriteScale,
      duration: 200,
      ease: "Back.easeOut",
    });

    // Initialize flight pattern based on AI type
    this.flight = {
      phase: "enter",
      phaseStartedAt: this.scene.time.now,
      phaseDuration: 1200 + Math.random() * 600,
      entryDir: Math.random() > 0.5 ? 1 : -1,
      baseY: this.y,
      amplitude: 60 + Math.random() * 80,
      frequency: 0.8 + Math.random() * 0.6,
      formationIndex: 0,
    };
  }

  setFormationIndex(index: number) {
    this.flight.formationIndex = index;
  }

  updateAI(time: number, player: Phaser.GameObjects.Components.Transform, projectileManager: ProjectileManager) {
    if (!this.active || !this.definition || time < this.stunnedUntil) {
      return;
    }

    // Clear hit flash
    if (this.hitFlashUntil > 0 && time > this.hitFlashUntil) {
      this.setTint(0xffffff);
      this.hitFlashUntil = 0;
    }

    const body = this.body as Phaser.Physics.Arcade.Body;
    const speedScale = Math.max(1, this.scene.scale.width / SPEED_REF_WIDTH);
    const speed = this.definition.speed * speedScale * this.speedMultiplier;
    const elapsed = time - this.flight.phaseStartedAt;
    const phaseT = Math.min(1, elapsed / this.flight.phaseDuration);

    switch (this.definition.ai) {
      case "needle":
        this.updateNeedleAI(time, player, body, speed, elapsed, phaseT);
        break;
      case "pike":
        this.updatePikeAI(time, player, body, speed, elapsed, phaseT);
        break;
      case "bomber":
        this.updateBomberAI(time, player, body, speed, elapsed, phaseT);
        break;
      case "turret":
        this.updateTurretAI(time, player, body, speed);
        break;
      case "sniper":
        this.updateSniperAI(time, player, body, speed, elapsed, phaseT);
        break;
      case "swarm":
        this.updateSwarmAI(time, player, body, speed, elapsed);
        break;
      case "ace":
        this.updateAceAI(time, player, body, speed, elapsed, phaseT);
        break;
      case "engineer":
        this.updateEngineerAI(time, player, body, speed, elapsed, phaseT);
        break;
      default:
        body.setVelocity(0, speed * 0.5);
        break;
    }

    // Clamp enemy to visible camera viewport (keep on screen)
    const cam = this.scene.cameras.main;
    const maxY = cam.scrollY + cam.height * 0.55;
    if (this.y > maxY) {
      this.y = maxY;
      if (body.velocity.y > 0) body.setVelocityY(0);
    }
    // Allow enemies above viewport only during enter phase (spawning in)
    const minY = this.flight.phase === "enter"
      ? cam.scrollY - 200
      : cam.scrollY + 10;
    if (this.y < minY) {
      this.y = minY;
      if (body.velocity.y < 0) body.setVelocityY(0);
    }

    // Face direction of movement (or toward player for stationary types)
    // Per-sprite rotation offset based on which way the sprite faces at rotation 0:
    //   UP: +PI/2,  RIGHT: 0,  DOWN: -PI/2,  LEFT: +PI
    const rotOffsets: Record<string, number> = {
      needle: Math.PI / 2,    // faces UP
      pike: Math.PI,          // faces LEFT
      bomber: Math.PI / 2,    // faces UP
      turret: 0,              // faces RIGHT
      sniper: Math.PI / 2,    // faces UP
      swarm: -Math.PI / 2,    // faces DOWN
      ace: Math.PI / 2,       // faces UP
      engineer: Math.PI,      // faces LEFT
    };
    const offset = rotOffsets[this.definition.ai] ?? Math.PI / 2;

    if (this.definition.ai === "turret" || this.definition.ai === "sniper") {
      const toPlayer = new Phaser.Math.Vector2(player.x - this.x, player.y - this.y);
      this.rotation = Math.atan2(toPlayer.y, toPlayer.x) + offset;
    } else {
      const vx = body.velocity.x;
      const vy = body.velocity.y;
      if (Math.abs(vx) > 5 || Math.abs(vy) > 5) {
        this.rotation = Math.atan2(vy, vx) + offset;
      }
    }

    // Fire weapon — each AI type has a distinct spray pattern
    const effectiveFireInterval = (this.definition.fireIntervalMs ?? 1000) / this.fireRateMultiplier;
    const telegraphLead = this.definition.ai === "sniper" ? 520 : this.definition.ai === "bomber" ? 360 : this.definition.ai === "ace" ? 320 : 220;
    const readyForTelegraph = time - this.lastFire >= Math.max(120, effectiveFireInterval - telegraphLead);
    if (readyForTelegraph && time - this.lastTelegraphAt > Math.max(140, effectiveFireInterval * 0.45)) {
      const toPlayer = new Phaser.Math.Vector2(player.x - this.x, player.y - this.y);
      const aimAngle = Math.atan2(toPlayer.y, toPlayer.x);
      this.emitTelegraph(time, aimAngle);
    }
    if (this.definition.primaryProjectileId && time - this.lastFire >= effectiveFireInterval) {
      const toPlayer = new Phaser.Math.Vector2(player.x - this.x, player.y - this.y);
      const dist = toPlayer.length();
      const firingRange = 500 * speedScale;

      if (dist < firingRange) {
        this.lastFire = time;
        const aimAngle = Math.atan2(toPlayer.y, toPlayer.x);
        const pid = this.definition.primaryProjectileId;

        switch (this.definition.ai) {
          case "bomber":
            // Bombers drop mines
            this.emit("dropmine", { x: this.x, y: this.y });
            break;

          case "needle":
            // Single aimed shot (basic)
            projectileManager.fire({ id: pid, x: this.x, y: this.y, angle: aimAngle, source: "enemy" });
            break;

          case "pike":
            // 3-round burst with slight spread
            for (let i = 0; i < 3; i++) {
              const spread = (i - 1) * 0.12;
              projectileManager.fire({ id: pid, x: this.x, y: this.y, angle: aimAngle + spread, source: "enemy" });
            }
            break;

          case "turret":
            // 3-shot fan spread
            for (let i = 0; i < 3; i++) {
              const spread = (i - 1) * 0.22;
              projectileManager.fire({ id: pid, x: this.x, y: this.y, angle: aimAngle + spread, source: "enemy" });
            }
            break;

          case "sniper":
            // Single precise shot (no spread)
            projectileManager.fire({ id: pid, x: this.x, y: this.y, angle: aimAngle, source: "enemy" });
            break;

          case "swarm":
            // Fires straight down (doesn't aim well)
            projectileManager.fire({ id: pid, x: this.x, y: this.y, angle: Math.PI / 2 + Phaser.Math.FloatBetween(-0.2, 0.2), source: "enemy" });
            break;

          case "ace":
            // Double shot + aimed
            projectileManager.fire({ id: pid, x: this.x - 8, y: this.y, angle: aimAngle - 0.06, source: "enemy" });
            projectileManager.fire({ id: pid, x: this.x + 8, y: this.y, angle: aimAngle + 0.06, source: "enemy" });
            break;

          case "engineer":
            // 3-shot arc aimed loosely
            for (let i = 0; i < 3; i++) {
              const spread = (i - 1) * 0.25;
              projectileManager.fire({ id: pid, x: this.x, y: this.y, angle: aimAngle + spread, source: "enemy" });
            }
            break;

          default:
            projectileManager.fire({ id: pid, x: this.x, y: this.y, angle: aimAngle, source: "enemy" });
            break;
        }
      }
    }

    if (time < this.telegraphUntil) {
      const pulse = 0.7 + 0.3 * Math.sin(time * 0.04);
      const tint = this.definition.ai === "sniper" ? 0xff8888 : this.definition.ai === "engineer" ? 0x88ff88 : 0xffcc66;
      this.setTint(tint);
      this.setScale(this.baseScale * (1 + 0.04 * pulse));
    } else if (!this.hitFlashUntil) {
      this.setScale(this.baseScale);
    }
  }

  /**
   * Needle Drone: 1942-style formation entry from top of screen.
   * Flies in with formation offset, sweeps in a synchronized wave pattern,
   * then loops back up off-screen to re-enter.
   */
  private updateNeedleAI(time: number, _player: Phaser.GameObjects.Components.Transform, body: Phaser.Physics.Arcade.Body, speed: number, elapsed: number, phaseT: number) {
    const screenW = this.scene.scale.width;
    const cam = this.scene.cameras.main;
    const fi = this.flight.formationIndex;

    switch (this.flight.phase) {
      case "enter": {
        // Fly down into screen in formation (staggered by index)
        const formationX = screenW * 0.3 + (fi % 4) * (screenW * 0.12);
        const targetY = cam.scrollY + cam.height * 0.12 + (fi % 3) * 40;
        const dx = formationX - this.x;
        const dy = targetY - this.y;
        body.setVelocity(dx * 2, dy > 5 ? speed * 0.9 : 0);

        if (phaseT >= 1) {
          this.flight.phase = "sweep";
          this.flight.phaseStartedAt = time;
          this.flight.phaseDuration = 4000 + fi * 300;
          this.flight.baseY = this.y;
          this.flight.entryDir *= -1;
        }
        break;
      }
      case "sweep": {
        // Synchronized wave pattern — all needles move together
        const wavePhase = elapsed * 0.002 + fi * 0.4;
        const sweepX = Math.sin(wavePhase) * speed * 0.8;
        const bobY = Math.cos(wavePhase * 0.7) * speed * 0.15;
        body.setVelocity(sweepX, bobY);

        // Bounce off screen edges
        if (this.x < 50) body.setVelocityX(Math.abs(sweepX));
        if (this.x > screenW - 50) body.setVelocityX(-Math.abs(sweepX));

        if (phaseT >= 1) {
          // Loop back to sweep with new timing instead of retreating off-screen
          this.flight.phase = "sweep";
          this.flight.phaseStartedAt = time;
          this.flight.phaseDuration = 3500 + Math.random() * 1500;
          this.flight.entryDir *= -1;
        }
        break;
      }
    }
  }

  /**
   * Pike Interceptor: Fast diagonal sweep across the screen in formation.
   * Enters from one side, streaks across at high speed, loops off-screen
   * and returns from the opposite side.
   */
  private updatePikeAI(time: number, _player: Phaser.GameObjects.Components.Transform, body: Phaser.Physics.Arcade.Body, speed: number, elapsed: number, phaseT: number) {
    const screenW = this.scene.scale.width;
    const cam = this.scene.cameras.main;
    const fi = this.flight.formationIndex;

    switch (this.flight.phase) {
      case "enter": {
        // Diagonal entry from side, staggered by formation index
        const targetY = cam.scrollY + 80 + fi * 35;
        const dy = (targetY - this.y) * 2;
        body.setVelocity(this.flight.entryDir * speed * 1.2, dy);
        if (phaseT >= 1) {
          this.flight.phase = "sweep";
          this.flight.phaseStartedAt = time;
          this.flight.phaseDuration = 2000;
        }
        break;
      }
      case "sweep": {
        // Fast horizontal strafe across upper screen
        const bobY = Math.sin(elapsed * 0.003) * speed * 0.2;
        body.setVelocity(this.flight.entryDir * speed * 1.4, bobY);

        // Bounce off screen edges instead of flying off
        if (this.x < 40) {
          this.x = 40;
          this.flight.entryDir = 1;
        }
        if (this.x > screenW - 40) {
          this.x = screenW - 40;
          this.flight.entryDir = -1;
        }

        if (phaseT >= 1) {
          // Start new sweep in current direction
          this.flight.phase = "sweep";
          this.flight.phaseStartedAt = time;
          this.flight.phaseDuration = 1800 + Math.random() * 800;
        }
        break;
      }
    }
  }

  /**
   * Bomber: Slow horizontal patrol in the upper screen zone, dropping
   * mines as it passes. Doesn't dive — stays at a safe altitude.
   */
  private updateBomberAI(_time: number, _player: Phaser.GameObjects.Components.Transform, body: Phaser.Physics.Arcade.Body, speed: number, elapsed: number, _phaseT: number) {
    const screenW = this.scene.scale.width;
    // Slow horizontal zigzag with gentle vertical bob
    const zigzag = Math.sin(elapsed * 0.001 * this.flight.frequency) * speed * 0.7;
    const bob = Math.cos(elapsed * 0.0008) * speed * 0.1;
    body.setVelocity(zigzag, bob);

    // Bounce off screen edges
    if (this.x < 60 || this.x > screenW - 60) {
      this.flight.frequency *= -1;
    }
  }

  /**
   * Turret: Stationary, rotates to track the player. No movement.
   */
  private updateTurretAI(_time: number, _player: Phaser.GameObjects.Components.Transform, body: Phaser.Physics.Arcade.Body, _speed: number) {
    body.setVelocity(0, 0);
  }

  /**
   * Sniper: Drifts to a vantage point in the upper screen zone, holds
   * position to fire long-range shots, then repositions laterally.
   */
  private updateSniperAI(time: number, _player: Phaser.GameObjects.Components.Transform, body: Phaser.Physics.Arcade.Body, speed: number, elapsed: number, phaseT: number) {
    const cam = this.scene.cameras.main;
    const screenW = this.scene.scale.width;

    switch (this.flight.phase) {
      case "enter": {
        // Drift to a holding position in upper zone (faster approach)
        const holdX = screenW * (0.15 + (this.flight.formationIndex % 3) * 0.3);
        const holdY = cam.scrollY + cam.height * 0.15 + (this.flight.formationIndex % 2) * 40;
        const dx = holdX - this.x;
        const dy = holdY - this.y;
        body.setVelocity(dx * 1.2, dy * 1.2);

        if (phaseT >= 1) {
          this.flight.phase = "attack";
          this.flight.phaseStartedAt = time;
          this.flight.phaseDuration = 5000 + Math.random() * 2000;
        }
        break;
      }
      case "attack": {
        // Hold position with slight drift — longer attack window
        body.setVelocity(Math.sin(elapsed * 0.001) * 15, Math.cos(elapsed * 0.0008) * 10);

        if (phaseT >= 1) {
          this.flight.phase = "retreat";
          this.flight.phaseStartedAt = time;
          this.flight.phaseDuration = 800;
        }
        break;
      }
      case "retreat": {
        // Quick lateral reposition (faster, shorter)
        body.setVelocity(this.flight.entryDir * speed * 1.2, -speed * 0.2);
        this.flight.entryDir *= -1;
        if (this.x < 40 || this.x > screenW - 40) {
          this.flight.entryDir *= -1;
        }
        if (phaseT >= 1) {
          this.flight.phase = "attack";
          this.flight.phaseStartedAt = time;
          this.flight.phaseDuration = 4500 + Math.random() * 1500;
        }
        break;
      }
    }
  }

  /**
   * Swarm (Scarab): Tight formation orbit in the upper screen zone.
   * Multiple scarabs orbit together in a ring pattern, creating a
   * rotating cloud of enemies that's hard to pick off.
   */
  private updateSwarmAI(_time: number, _player: Phaser.GameObjects.Components.Transform, body: Phaser.Physics.Arcade.Body, speed: number, elapsed: number) {
    const cam = this.scene.cameras.main;
    const screenW = this.scene.scale.width;
    const fi = this.flight.formationIndex;
    const groupSize = 5;

    const orbitRadius = 80 + Math.sin(elapsed * 0.0015) * 25;
    const orbitSpeed = 0.0035;
    const angle = elapsed * orbitSpeed + fi * (Math.PI * 2 / groupSize);

    // Orbit center slowly drifts across the upper screen
    const driftX = screenW * 0.5 + Math.sin(elapsed * 0.0006) * screenW * 0.25;
    const centerY = cam.scrollY + cam.height * 0.25;
    const targetX = driftX + Math.cos(angle) * orbitRadius;
    const targetY = centerY + Math.sin(angle) * orbitRadius * 0.5;

    const dx = targetX - this.x;
    const dy = targetY - this.y;
    const dist = Math.sqrt(dx * dx + dy * dy);

    if (dist > 5) {
      body.setVelocity((dx / dist) * speed * 1.3, (dy / dist) * speed * 1.3);
    }
  }

  /**
   * Ace (Crown): Elite enemy with dramatic 1942-style attack runs.
   * Swoops in from the top with a big arc, orbits in the upper zone,
   * makes a fast diving pass, then peels away and loops back.
   */
  private updateAceAI(time: number, player: Phaser.GameObjects.Components.Transform, body: Phaser.Physics.Arcade.Body, speed: number, elapsed: number, phaseT: number) {
    const screenW = this.scene.scale.width;
    const cam = this.scene.cameras.main;

    switch (this.flight.phase) {
      case "enter": {
        // Swooping arc entry toward upper zone
        const targetY = cam.scrollY + cam.height * 0.18;
        const dy = targetY - this.y;
        const curve = Math.sin(phaseT * Math.PI);
        body.setVelocity(
          this.flight.entryDir * speed * curve * 1.5,
          dy > 5 ? speed * 0.7 : 0
        );
        if (phaseT >= 1) {
          this.flight.phase = "orbit";
          this.flight.phaseStartedAt = time;
          this.flight.phaseDuration = 3000;
        }
        break;
      }
      case "orbit": {
        // Wide figure-8 in the upper screen zone
        const orbitAngle = elapsed * 0.0018;
        const centerX = screenW * 0.5;
        const centerY = cam.scrollY + cam.height * 0.22;
        const targetX = centerX + Math.sin(orbitAngle) * screenW * 0.28;
        const targetY = centerY + Math.sin(orbitAngle * 2) * 60;
        const dx = targetX - this.x;
        const dy = targetY - this.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist > 10) {
          body.setVelocity((dx / dist) * speed, (dy / dist) * speed);
        }

        // Clamp horizontally
        if (this.x < 40) this.x = 40;
        if (this.x > screenW - 40) this.x = screenW - 40;

        if (phaseT >= 1) {
          this.flight.phase = "divebomb";
          this.flight.phaseStartedAt = time;
          this.flight.phaseDuration = 800;
          this.flight.entryDir = player.x > this.x ? 1 : -1;
        }
        break;
      }
      case "divebomb": {
        // Fast diving pass toward player's X position, limited depth
        const dx = player.x - this.x;
        body.setVelocity(dx * 1.5, speed * 1.2);
        if (phaseT >= 1) {
          this.flight.phase = "dodge";
          this.flight.phaseStartedAt = time;
          this.flight.phaseDuration = 400;
          this.flight.entryDir = this.x < screenW * 0.5 ? 1 : -1;
        }
        break;
      }
      case "dodge": {
        // Quick lateral dodge dash, then return to orbit
        body.setVelocity(this.flight.entryDir * speed * 2.0, -speed * 0.8);

        // Bounce off screen edges
        if (this.x < 40) { this.x = 40; this.flight.entryDir = 1; }
        if (this.x > screenW - 40) { this.x = screenW - 40; this.flight.entryDir = -1; }

        if (phaseT >= 1) {
          // Return to orbit instead of retreating off-screen
          this.flight.phase = "orbit";
          this.flight.phaseStartedAt = time;
          this.flight.phaseDuration = 2500 + Math.random() * 1000;
        }
        break;
      }
    }
  }

  /**
   * Engineer: Stays back from combat, moves in slow figure-8 patterns.
   * Periodically emits a support pulse that buffs nearby allies.
   */
  private updateEngineerAI(time: number, _player: Phaser.GameObjects.Components.Transform, body: Phaser.Physics.Arcade.Body, speed: number, elapsed: number, phaseT: number) {
    // Figure-8 patrol pattern
    const t = elapsed * 0.001 * this.flight.frequency;
    const fig8X = Math.sin(t) * this.flight.amplitude;
    const fig8Y = Math.sin(t * 2) * this.flight.amplitude * 0.4;

    body.setVelocity(fig8X * 1.5, speed * 0.3 + fig8Y);

    // Screen edge bouncing
    if (this.x < 30 || this.x > this.scene.scale.width - 30) {
      this.flight.frequency *= -1;
    }

    // Emit support pulse every 5 seconds
    if (time >= this.engineerBuffCooldown) {
      this.engineerBuffCooldown = time + 5000;
      this.emit("supportpulse", { x: this.x, y: this.y, radius: 180 });
    }
  }

  applyDamage(amount: number): boolean {
    let incoming = Math.max(1, Math.floor(amount - this.armor));
    if (this.shield > 0) {
      const absorbed = Math.min(this.shield, incoming);
      this.shield -= absorbed;
      incoming -= absorbed;
    }
    if (incoming > 0) {
      this.hull -= incoming;
    }

    // Hit flash effect
    this.setTint(0xff4444);
    this.hitFlashUntil = this.scene.time.now + 80;

    if (this.hull <= 0) {
      this.destroy();
      return true;
    }
    return false;
  }

  stun(ms: number) {
    this.stunnedUntil = this.scene.time.now + ms;
  }

  private emitTelegraph(time: number, aimAngle: number) {
    this.lastTelegraphAt = time;
    this.telegraphUntil = time + (this.definition.ai === "sniper" ? 520 : 260);
    const type =
      this.definition.ai === "sniper"
        ? "sniper"
        : this.definition.ai === "bomber"
        ? "bomber"
        : this.definition.ai === "engineer"
        ? "engineer"
        : this.definition.ai === "ace"
        ? "ace"
        : "shot";
    this.emit("telegraph", { type, x: this.x, y: this.y, angle: aimAngle });
  }

}
