import Phaser from "phaser";
import { DEPTH, FONT_SIZES, UI_COLORS } from "../config/constants";
import { gameplaySpriteScale } from "../config/spriteScale";
import { buildGraphicsOptions } from "./GraphicsService";
import { SaveService } from "./SaveService";

interface EngineTrailParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: number;
}

interface DebrisParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: number;
  rotation: number;
  spin: number;
}

interface WreckRemnant {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  width: number;
  height: number;
  color: number;
  rotation: number;
  spin: number;
}

interface WarningCue {
  type: "line" | "ring" | "lane" | "reticle";
  life: number;
  maxLife: number;
  color: number;
  x: number;
  y: number;
  x2?: number;
  y2?: number;
  radius?: number;
  width?: number;
  height?: number;
  text?: string;
}

export class FXSystem {
  private activeEffects: Phaser.GameObjects.Sprite[] = [];
  private maxActiveEffects: number;
  private lowHealthFlashCooldown = 0;
  private qualityTier: "high" | "medium" | "low";

  // Engine trail system
  private engineTrailGraphics: Phaser.GameObjects.Graphics;
  private engineParticles: EngineTrailParticle[] = [];
  private maxParticles: number;
  private debrisParticles: DebrisParticle[] = [];
  private wreckRemnants: WreckRemnant[] = [];
  private debrisGraphics: Phaser.GameObjects.Graphics;
  private warningGraphics: Phaser.GameObjects.Graphics;
  private warningCues: WarningCue[] = [];

  // Glow overlay for lighting effects
  private glowGraphics: Phaser.GameObjects.Graphics;

  constructor(private scene: Phaser.Scene) {
    const gfx = buildGraphicsOptions(new SaveService().load());
    this.qualityTier = gfx.qualityTier;
    this.maxActiveEffects = gfx.qualityTier === "high" ? 24 : gfx.qualityTier === "medium" ? 14 : 8;
    this.maxParticles = gfx.qualityTier === "high" ? 120 : gfx.qualityTier === "medium" ? 60 : 30;

    // Engine trail graphics (below ships)
    this.engineTrailGraphics = scene.add.graphics();
    this.engineTrailGraphics.setDepth(DEPTH.ENGINE_TRAIL);
    this.engineTrailGraphics.setBlendMode(Phaser.BlendModes.ADD);

    this.debrisGraphics = scene.add.graphics();
    this.debrisGraphics.setDepth(DEPTH.ENGINE_TRAIL + 1);

    this.warningGraphics = scene.add.graphics();
    this.warningGraphics.setDepth(DEPTH.WARNING - 1);
    this.warningGraphics.setScrollFactor(0);

    // Glow overlay (above ships, below UI)
    this.glowGraphics = scene.add.graphics();
    this.glowGraphics.setDepth(DEPTH.GLOW_OVERLAY);
    this.glowGraphics.setBlendMode(Phaser.BlendModes.ADD);

    if (!scene.anims.exists("anim_explosion")) {
      scene.anims.create({ key: "anim_explosion", frames: scene.anims.generateFrameNumbers("fx_explosion", { start: 0, end: 5 }), frameRate: 18, repeat: 0 });
      scene.anims.create({ key: "anim_hit_spark", frames: scene.anims.generateFrameNumbers("fx_hit_spark", { start: 0, end: 3 }), frameRate: 24, repeat: 0 });
      scene.anims.create({ key: "anim_muzzle_flash", frames: scene.anims.generateFrameNumbers("fx_muzzle_flash", { start: 0, end: 3 }), frameRate: 30, repeat: 0 });
    }
  }

  spawnEffect(key: string, x: number, y: number) {
    if (this.activeEffects.length >= this.maxActiveEffects) {
      const oldest = this.activeEffects.shift();
      oldest?.destroy();
    }

    const spriteScale = gameplaySpriteScale(this.scene.scale.width);
    const animKey = key.includes("explosion") ? "anim_explosion" : key.includes("emp") ? "anim_explosion" : "anim_hit_spark";
    const sprite = this.scene.add.sprite(x, y, key.includes("explosion") ? "fx_explosion" : "fx_hit_spark");
    sprite.setDepth(DEPTH.EXPLOSION).setBlendMode(Phaser.BlendModes.ADD);

    if (key.includes("explosion")) {
      sprite.setScale(1.5 * spriteScale);
      // Spawn explosion particles
      this.spawnExplosionParticles(x, y, 12);
    } else {
      sprite.setScale(spriteScale);
    }

    sprite.play(animKey);
    this.activeEffects.push(sprite);
    sprite.once("animationcomplete", () => {
      sprite.destroy();
      this.activeEffects = this.activeEffects.filter((entry) => entry !== sprite);
    });
  }

  /**
   * Spawn hit spark effect at a collision point with screen shake.
   */
  spawnHitSpark(x: number, y: number) {
    this.spawnEffect("hit_spark", x, y);
    // Small particles burst on hit
    for (let i = 0; i < 4; i++) {
      this.engineParticles.push({
        x,
        y,
        vx: Phaser.Math.FloatBetween(-80, 80),
        vy: Phaser.Math.FloatBetween(-80, 80),
        life: 200,
        maxLife: 200,
        size: 2 + Math.random() * 2,
        color: 0xffdd44,
      });
    }
  }

  /**
   * Spawn muzzle flash at firing position — procedural vertical flash.
   */
  spawnMuzzleFlash(x: number, y: number) {
    if (this.qualityTier === "low") return;

    const spriteScale = gameplaySpriteScale(this.scene.scale.width);
    const gfx = this.scene.add.graphics();
    gfx.setDepth(DEPTH.MUZZLE_FLASH).setBlendMode(Phaser.BlendModes.ADD);

    // Vertical flash line pointing upward from the ship
    const flashH = 18 * spriteScale;
    const flashW = 3 * spriteScale;
    gfx.fillStyle(0xffffff, 1);
    gfx.fillRect(x - flashW, y - flashH, flashW * 2, flashH);
    gfx.fillStyle(0x88ddff, 0.6);
    gfx.fillCircle(x, y - 2, 6 * spriteScale);

    this.scene.tweens.add({
      targets: gfx,
      alpha: 0,
      duration: 80,
      onComplete: () => gfx.destroy(),
    });
  }

  /**
   * Add engine trail particles behind a ship.
   */
  emitEngineTrail(x: number, y: number, color: number = 0x4488ff, intensity: number = 1) {
    if (this.engineParticles.length >= this.maxParticles) return;

    const count = this.qualityTier === "high" ? 2 : 1;
    for (let i = 0; i < count; i++) {
      this.engineParticles.push({
        x: x + Phaser.Math.FloatBetween(-3, 3),
        y: y + Phaser.Math.FloatBetween(0, 5),
        vx: Phaser.Math.FloatBetween(-12, 12),
        vy: Phaser.Math.FloatBetween(15, 40) * intensity,
        life: 300 + Math.random() * 200,
        maxLife: 500,
        size: (2 + Math.random() * 3) * intensity,
        color,
      });
    }
  }

  /**
   * Emit enemy engine trail (red/orange).
   */
  emitEnemyEngineTrail(x: number, y: number) {
    this.emitEngineTrail(x, y - 8, 0xff4422, 0.6);
  }

  private spawnExplosionParticles(x: number, y: number, count: number) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 / count) * i + Phaser.Math.FloatBetween(-0.3, 0.3);
      const speed = 40 + Math.random() * 100;
      this.engineParticles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 400 + Math.random() * 300,
        maxLife: 700,
        size: 3 + Math.random() * 4,
        color: Math.random() > 0.5 ? 0xff6622 : 0xffcc22,
      });
    }
  }

  /**
   * Update particle systems and render engine trails + glow effects.
   */
  updateParticles(deltaMs: number, playerX: number, playerY: number, projectiles: { x: number; y: number; color?: number }[]) {
    // Update particles
    this.engineTrailGraphics.clear();
    this.debrisGraphics.clear();
    this.warningGraphics.clear();
    this.glowGraphics.clear();

    // Update and render engine trail particles
    for (let i = this.engineParticles.length - 1; i >= 0; i--) {
      const p = this.engineParticles[i];
      p.life -= deltaMs;
      if (p.life <= 0) {
        this.engineParticles.splice(i, 1);
        continue;
      }

      p.x += p.vx * (deltaMs / 1000);
      p.y += p.vy * (deltaMs / 1000);
      p.vx *= 0.96;
      p.vy *= 0.96;

      const lifeRatio = p.life / p.maxLife;
      const alpha = lifeRatio * 0.7;
      const size = p.size * (0.3 + lifeRatio * 0.7);

      this.engineTrailGraphics.fillStyle(p.color, alpha);
      this.engineTrailGraphics.fillCircle(p.x, p.y, size);
    }

    for (let i = this.debrisParticles.length - 1; i >= 0; i--) {
      const p = this.debrisParticles[i];
      p.life -= deltaMs;
      if (p.life <= 0) {
        this.debrisParticles.splice(i, 1);
        continue;
      }
      p.x += p.vx * (deltaMs / 1000);
      p.y += p.vy * (deltaMs / 1000);
      p.rotation += p.spin * (deltaMs / 1000);
      p.vx *= 0.985;
      p.vy *= 0.985;
      const lifeRatio = p.life / p.maxLife;
      this.debrisGraphics.save();
      this.debrisGraphics.translateCanvas(p.x, p.y);
      this.debrisGraphics.rotateCanvas(p.rotation);
      this.debrisGraphics.fillStyle(p.color, 0.25 + lifeRatio * 0.55);
      this.debrisGraphics.fillRect(-p.size, -p.size * 0.4, p.size * 2, p.size * 0.8);
      this.debrisGraphics.restore();
    }

    for (let i = this.wreckRemnants.length - 1; i >= 0; i--) {
      const wreck = this.wreckRemnants[i];
      wreck.life -= deltaMs;
      if (wreck.life <= 0) {
        this.wreckRemnants.splice(i, 1);
        continue;
      }
      wreck.x += wreck.vx * (deltaMs / 1000);
      wreck.y += wreck.vy * (deltaMs / 1000);
      wreck.rotation += wreck.spin * (deltaMs / 1000);
      const alpha = Phaser.Math.Clamp(wreck.life / wreck.maxLife, 0, 1) * 0.5;
      this.debrisGraphics.save();
      this.debrisGraphics.translateCanvas(wreck.x, wreck.y);
      this.debrisGraphics.rotateCanvas(wreck.rotation);
      this.debrisGraphics.fillStyle(wreck.color, alpha);
      this.debrisGraphics.fillRoundedRect(-wreck.width * 0.5, -wreck.height * 0.5, wreck.width, wreck.height, 3);
      this.debrisGraphics.lineStyle(1, 0xffffff, alpha * 0.25);
      this.debrisGraphics.strokeRect(-wreck.width * 0.45, -wreck.height * 0.3, wreck.width * 0.5, wreck.height * 0.16);
      this.debrisGraphics.restore();
    }

    // Player engine glow
    this.glowGraphics.fillStyle(0x4488ff, 0.15);
    this.glowGraphics.fillCircle(playerX, playerY + 12, 18);
    this.glowGraphics.fillStyle(0x88ccff, 0.08);
    this.glowGraphics.fillCircle(playerX, playerY + 14, 28);

    // Projectile glow effects — multi-layer for visibility
    const now = this.scene.time.now;
    for (const proj of projectiles) {
      const glowColor = proj.color ?? 0x44aaff;
      const pulse = 0.85 + 0.15 * Math.sin(now * 0.012 + proj.x * 0.1);

      // Outer soft glow (large radius, low alpha)
      this.glowGraphics.fillStyle(glowColor, 0.08 * pulse);
      this.glowGraphics.fillCircle(proj.x, proj.y, 18);

      // Mid glow
      this.glowGraphics.fillStyle(glowColor, 0.18 * pulse);
      this.glowGraphics.fillCircle(proj.x, proj.y, 10);

      // Inner bright core (white-hot center)
      if (this.qualityTier !== "low") {
        this.glowGraphics.fillStyle(0xffffff, 0.35 * pulse);
        this.glowGraphics.fillCircle(proj.x, proj.y, 4);
      }
    }

    for (let i = this.warningCues.length - 1; i >= 0; i--) {
      const cue = this.warningCues[i];
      cue.life -= deltaMs;
      if (cue.life <= 0) {
        this.warningCues.splice(i, 1);
        continue;
      }

      const alpha = Phaser.Math.Clamp(cue.life / cue.maxLife, 0, 1);
      switch (cue.type) {
        case "line":
          this.warningGraphics.lineStyle(2, cue.color, 0.2 + alpha * 0.6);
          this.warningGraphics.beginPath();
          this.warningGraphics.moveTo(cue.x, cue.y);
          this.warningGraphics.lineTo(cue.x2 ?? cue.x, cue.y2 ?? cue.y);
          this.warningGraphics.strokePath();
          break;
        case "ring":
          this.warningGraphics.lineStyle(2, cue.color, 0.18 + alpha * 0.5);
          this.warningGraphics.strokeCircle(cue.x, cue.y, cue.radius ?? 16);
          break;
        case "lane":
          this.warningGraphics.fillStyle(cue.color, 0.08 + alpha * 0.12);
          this.warningGraphics.fillRect(
            cue.x - (cue.width ?? 80) * 0.5,
            cue.y - (cue.height ?? 120) * 0.5,
            cue.width ?? 80,
            cue.height ?? 120
          );
          this.warningGraphics.lineStyle(2, cue.color, 0.2 + alpha * 0.5);
          this.warningGraphics.strokeRect(
            cue.x - (cue.width ?? 80) * 0.5,
            cue.y - (cue.height ?? 120) * 0.5,
            cue.width ?? 80,
            cue.height ?? 120
          );
          break;
        case "reticle":
          this.warningGraphics.lineStyle(2, cue.color, 0.2 + alpha * 0.6);
          this.warningGraphics.strokeCircle(cue.x, cue.y, cue.radius ?? 22);
          this.warningGraphics.lineBetween(cue.x - 18, cue.y, cue.x - 8, cue.y);
          this.warningGraphics.lineBetween(cue.x + 8, cue.y, cue.x + 18, cue.y);
          this.warningGraphics.lineBetween(cue.x, cue.y - 18, cue.x, cue.y - 8);
          this.warningGraphics.lineBetween(cue.x, cue.y + 8, cue.x, cue.y + 18);
          if (cue.text) {
            const fontSize = this.qualityTier === "high" ? "14px" : "12px";
            const text = this.scene.add.text(cue.x, cue.y - (cue.radius ?? 22) - 14, cue.text, {
              fontSize,
              color: "#ffcc66",
              stroke: "#000000",
              strokeThickness: 3,
            }).setOrigin(0.5).setDepth(DEPTH.WARNING);
            this.scene.tweens.add({
              targets: text,
              alpha: 0,
              duration: cue.life,
              onComplete: () => text.destroy(),
            });
            cue.text = undefined;
          }
          break;
      }
    }
  }

  spawnExplosionForEnemy(x: number, y: number, enemyType: string) {
    let particleCount: number;
    let scale: number;
    let shakeDuration: number;
    let shakeIntensity: number;

    switch (enemyType) {
      case "swarm":
        particleCount = 6;
        scale = 0.8;
        shakeDuration = 0;
        shakeIntensity = 0;
        break;
      case "needle":
      case "pike":
        particleCount = 10;
        scale = 1.0;
        shakeDuration = 50;
        shakeIntensity = 0.001;
        break;
      case "bomber":
      case "turret":
      case "sniper":
        particleCount = 16;
        scale = 1.3;
        shakeDuration = 100;
        shakeIntensity = 0.0015;
        break;
      case "ace":
      case "engineer":
        particleCount = 24;
        scale = 1.6;
        shakeDuration = 120;
        shakeIntensity = 0.0035;
        break;
      default:
        particleCount = 12;
        scale = 1.0;
        shakeDuration = 80;
        shakeIntensity = 0.001;
    }

    // Spawn explosion effect
    this.spawnEffect("explosion", x, y);
    // Scale the explosion sprite
    const lastEffect = this.activeEffects[this.activeEffects.length - 1];
    if (lastEffect) {
      const spriteScale = gameplaySpriteScale(this.scene.scale.width);
      lastEffect.setScale(scale * spriteScale);
    }

    // Spawn particles
    this.spawnExplosionParticles(x, y, particleCount);

    // Screen shake
    if (shakeDuration > 0 && shakeIntensity > 0) {
      this.scene.cameras.main.shake(shakeDuration, shakeIntensity);
    }

    this.spawnEnemyAftermath(x, y, enemyType);
  }

  spawnEnemyAftermath(x: number, y: number, enemyType: string) {
    const colorMap: Record<string, number> = {
      swarm: 0xa85c44,
      needle: 0x99bbff,
      pike: 0xffaa55,
      bomber: 0xff7744,
      turret: 0xcc6677,
      sniper: 0xb68cff,
      ace: 0xffdd66,
      engineer: 0x88ff88,
    };
    const countMap: Record<string, number> = {
      swarm: 3,
      needle: 5,
      pike: 6,
      bomber: 8,
      turret: 7,
      sniper: 7,
      ace: 10,
      engineer: 9,
    };

    const debrisCount = countMap[enemyType] ?? 6;
    this.spawnDebrisBurst(x, y, debrisCount, colorMap[enemyType] ?? 0xff8844, enemyType === "ace" || enemyType === "engineer");
    this.spawnWreckRemnant(x, y, enemyType === "ace" || enemyType === "engineer");
  }

  spawnDebrisBurst(x: number, y: number, count: number, color: number, heavy = false) {
    const speedBase = heavy ? 120 : 80;
    for (let i = 0; i < count; i++) {
      const angle = Phaser.Math.FloatBetween(-Math.PI, Math.PI);
      const speed = speedBase + Math.random() * (heavy ? 90 : 55);
      this.debrisParticles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 450 + Math.random() * (heavy ? 550 : 250),
        maxLife: 700,
        size: (heavy ? 4 : 2.5) + Math.random() * 3,
        color,
        rotation: Math.random() * Math.PI * 2,
        spin: Phaser.Math.FloatBetween(-8, 8),
      });
    }
  }

  spawnWreckRemnant(x: number, y: number, heavy = false) {
    this.wreckRemnants.push({
      x,
      y,
      vx: Phaser.Math.FloatBetween(-18, 18),
      vy: Phaser.Math.FloatBetween(20, 48),
      life: heavy ? 1600 : 950,
      maxLife: heavy ? 1600 : 950,
      width: heavy ? 26 : 18,
      height: heavy ? 14 : 10,
      color: heavy ? 0x774433 : 0x553322,
      rotation: Phaser.Math.FloatBetween(-0.6, 0.6),
      spin: Phaser.Math.FloatBetween(-0.7, 0.7),
    });
  }

  spawnArmorScrape(x: number, y: number) {
    this.spawnDebrisBurst(x, y, this.qualityTier === "high" ? 6 : 4, 0xffbb77);
  }

  spawnWeakpointBurst(x: number, y: number) {
    this.spawnDebrisBurst(x, y, this.qualityTier === "high" ? 10 : 6, 0xff5544, true);
    this.warnReticle(x, y, 26, 500, 0xff7744);
  }

  warnSniperLine(x1: number, y1: number, x2: number, y2: number, durationMs = 500) {
    this.warningCues.push({
      type: "line",
      life: durationMs,
      maxLife: durationMs,
      color: 0xff6666,
      x: x1,
      y: y1,
      x2,
      y2,
    });
  }

  warnLane(x: number, y: number, width: number, height: number, durationMs = 550, color = 0xff8844) {
    this.warningCues.push({
      type: "lane",
      life: durationMs,
      maxLife: durationMs,
      color,
      x,
      y,
      width,
      height,
    });
  }

  warnRing(x: number, y: number, radius: number, durationMs = 500, color = 0x66ddff) {
    this.warningCues.push({
      type: "ring",
      life: durationMs,
      maxLife: durationMs,
      color,
      x,
      y,
      radius,
    });
  }

  warnReticle(x: number, y: number, radius: number, durationMs = 500, color = 0xffcc66, text?: string) {
    this.warningCues.push({
      type: "reticle",
      life: durationMs,
      maxLife: durationMs,
      color,
      x,
      y,
      radius,
      text,
    });
  }

  /**
   * Returns the total duration (ms) of the boss death sequence.
   * Callers can use this to delay scene transitions.
   */
  get bossDeathDurationMs(): number {
    return 4200;
  }

  spawnBossDeathSequence(x: number, y: number, width: number, height: number) {
    const halfW = width * 0.45;
    const halfH = height * 0.45;
    const spriteScale = gameplaySpriteScale(this.scene.scale.width);
    const cam = this.scene.cameras.main;

    // Phase 1: Internal explosions (0–1800ms) — 12 staggered blasts, accelerating
    for (let i = 0; i < 12; i++) {
      const delay = i * 150;
      this.scene.time.delayedCall(delay, () => {
        const ex = x + Phaser.Math.FloatBetween(-halfW, halfW);
        const ey = y + Phaser.Math.FloatBetween(-halfH, halfH);
        this.spawnEffect("explosion", ex, ey);
        this.spawnExplosionParticles(ex, ey, 6 + i);
        cam.shake(80 + i * 15, 0.002 + i * 0.0008);
      });
    }

    // Phase 2: Hull breakapart (1800ms) — chunks fly off in all directions
    this.scene.time.delayedCall(1800, () => {
      // Spawn large wreck chunks (the ship breaking apart)
      const chunkCount = this.qualityTier === "high" ? 8 : 5;
      for (let i = 0; i < chunkCount; i++) {
        const angle = (Math.PI * 2 / chunkCount) * i + Phaser.Math.FloatBetween(-0.3, 0.3);
        const dist = 10 + Math.random() * 20;
        this.wreckRemnants.push({
          x: x + Math.cos(angle) * dist,
          y: y + Math.sin(angle) * dist,
          vx: Math.cos(angle) * (60 + Math.random() * 80),
          vy: Math.sin(angle) * (60 + Math.random() * 80),
          life: 2400,
          maxLife: 2400,
          width: 18 + Math.random() * 22,
          height: 10 + Math.random() * 14,
          color: Math.random() > 0.5 ? 0x886644 : 0x665533,
          rotation: Math.random() * Math.PI * 2,
          spin: Phaser.Math.FloatBetween(-2.5, 2.5),
        });
      }

      // Heavy debris shower
      this.spawnDebrisBurst(x, y, this.qualityTier === "high" ? 28 : 18, 0xff8844, true);
      this.spawnDebrisBurst(x, y, this.qualityTier === "high" ? 16 : 10, 0xffcc66, true);

      // Secondary explosions on each chunk
      for (let j = 0; j < 4; j++) {
        this.scene.time.delayedCall(j * 100, () => {
          const ex = x + Phaser.Math.FloatBetween(-halfW * 0.8, halfW * 0.8);
          const ey = y + Phaser.Math.FloatBetween(-halfH * 0.8, halfH * 0.8);
          this.spawnEffect("explosion", ex, ey);
          this.spawnExplosionParticles(ex, ey, 10);
        });
      }

      cam.shake(300, 0.008);
    });

    // Phase 3: Chain detonation (2400–3400ms) — rapid fire explosions spreading outward
    for (let i = 0; i < 8; i++) {
      const delay = 2400 + i * 120;
      this.scene.time.delayedCall(delay, () => {
        const spreadFactor = 1 + i * 0.15;
        const ex = x + Phaser.Math.FloatBetween(-halfW * spreadFactor, halfW * spreadFactor);
        const ey = y + Phaser.Math.FloatBetween(-halfH * spreadFactor, halfH * spreadFactor);
        this.spawnEffect("explosion", ex, ey);
        const lastEffect = this.activeEffects[this.activeEffects.length - 1];
        if (lastEffect) {
          lastEffect.setScale((1.2 + i * 0.2) * spriteScale);
        }
        this.spawnExplosionParticles(ex, ey, 8);
        cam.shake(60, 0.003 + i * 0.0005);
      });
    }

    // Phase 4: Final mega explosion (3600ms) — massive blast with screen whiteout
    this.scene.time.delayedCall(3600, () => {
      // Screen flash: white → orange
      cam.flash(400, 255, 255, 255, false);
      this.scene.time.delayedCall(400, () => {
        cam.flash(300, 255, 140, 40, false);
      });

      // Triple-scale central explosion
      this.spawnEffect("explosion", x, y);
      const lastEffect = this.activeEffects[this.activeEffects.length - 1];
      if (lastEffect) {
        lastEffect.setScale(4.0 * spriteScale);
      }

      // Massive particle burst
      this.spawnExplosionParticles(x, y, this.qualityTier === "high" ? 48 : 30);

      // Final heavy shake
      cam.shake(600, 0.018);

      // Ring of outward-flying fire particles
      const ringCount = this.qualityTier === "high" ? 24 : 14;
      for (let i = 0; i < ringCount; i++) {
        const angle = (Math.PI * 2 / ringCount) * i;
        const speed = 120 + Math.random() * 100;
        this.engineParticles.push({
          x, y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 800,
          maxLife: 800,
          size: 5 + Math.random() * 5,
          color: Math.random() > 0.3 ? 0xff6622 : 0xffdd44,
        });
      }
    });
  }

  /**
   * Render a pulsing glow halo around a pickup to make it stand out.
   * Call each frame for every active pickup.
   */
  renderPickupGlow(x: number, y: number, kind: string, time: number) {
    if (this.qualityTier === "low") return;

    const colorMap: Record<string, number> = {
      hull: 0xff5555,
      shield: 0x5fb8ff,
      boost: 0x88d970,
      salvage: 0xf3c969,
      support: 0xb68cff,
      score: 0xffdd44,
    };
    const color = colorMap[kind] ?? 0xf3c969;
    const pulse = 0.7 + 0.3 * Math.sin(time * 0.005);
    const bigPulse = 0.6 + 0.4 * Math.sin(time * 0.003);

    // Outer beacon glow (large, faint — visible from far away)
    this.glowGraphics.fillStyle(color, 0.06 * bigPulse);
    this.glowGraphics.fillCircle(x, y, 36);

    // Mid glow ring
    this.glowGraphics.fillStyle(color, 0.14 * pulse);
    this.glowGraphics.fillCircle(x, y, 18);

    // Inner bright core
    this.glowGraphics.fillStyle(0xffffff, 0.2 * pulse);
    this.glowGraphics.fillCircle(x, y, 6);

    // Orbiting sparkle (high quality only)
    if (this.qualityTier === "high") {
      const sparkAngle = time * 0.004;
      const sx = x + Math.cos(sparkAngle) * 14;
      const sy = y + Math.sin(sparkAngle) * 14;
      this.glowGraphics.fillStyle(0xffffff, 0.3 * pulse);
      this.glowGraphics.fillCircle(sx, sy, 2);
    }
  }

  /**
   * Render ambient environment light — subtle colored glow pools on the glow layer.
   * Call once per frame with a list of light sources.
   */
  renderAmbientLights(lights: ReadonlyArray<{ x: number; y: number; radius: number; color: number; alpha: number }>) {
    if (this.qualityTier === "low") return;

    for (const light of lights) {
      // Two-layer soft radial glow
      this.glowGraphics.fillStyle(light.color, light.alpha * 0.4);
      this.glowGraphics.fillCircle(light.x, light.y, light.radius);
      this.glowGraphics.fillStyle(light.color, light.alpha * 0.8);
      this.glowGraphics.fillCircle(light.x, light.y, light.radius * 0.4);
    }
  }

  spawnPickupText(x: number, y: number, text: string, color: string) {
    const textObj = this.scene.add.text(x, y, text, {
      fontSize: "18px",
      fontStyle: "bold",
      color: color,
      stroke: "#000000",
      strokeThickness: 3,
    });
    textObj.setOrigin(0.5).setDepth(DEPTH.FLOATING_TEXT);

    this.scene.tweens.add({
      targets: textObj,
      y: y - 50,
      alpha: 0,
      duration: 800,
      ease: "Power2",
      onComplete: () => textObj.destroy(),
    });
  }

  spawnDamageNumber(x: number, y: number, amount: number, isCritical: boolean = false) {
    const color = isCritical ? "#ffdd44" : "#ff6666";
    const size = isCritical ? "22px" : "16px";
    const textObj = this.scene.add.text(x + Phaser.Math.FloatBetween(-10, 10), y, `${Math.floor(amount)}`, {
      fontSize: size,
      fontStyle: "bold",
      color: color,
      stroke: "#000000",
      strokeThickness: 2,
    });
    textObj.setOrigin(0.5).setDepth(DEPTH.FLOATING_TEXT);

    this.scene.tweens.add({
      targets: textObj,
      y: y - 40,
      alpha: 0,
      duration: 600,
      ease: "Power2",
      onComplete: () => textObj.destroy(),
    });
  }

  renderChargeAura(x: number, y: number, chargeRatio: number) {
    if (this.qualityTier === "low" || chargeRatio <= 0) return;
    const radius = 12 + chargeRatio * 24;
    const alpha = 0.08 + chargeRatio * 0.18;
    const color = chargeRatio >= 0.9 ? 0xffdd44 : chargeRatio >= 0.5 ? 0x44ddff : 0x4488ff;
    this.glowGraphics.fillStyle(color, alpha);
    this.glowGraphics.fillCircle(x, y, radius);
    // Outer ring
    this.glowGraphics.lineStyle(1.5, color, alpha * 0.7);
    this.glowGraphics.strokeCircle(x, y, radius + 6);
  }

  renderShieldRegenGlow(x: number, y: number, isRegenerating: boolean) {
    if (!isRegenerating || this.qualityTier === "low") return;
    const pulse = 0.5 + 0.5 * Math.sin(this.scene.time.now * 0.005);
    this.glowGraphics.fillStyle(0x5fb8ff, 0.06 + pulse * 0.06);
    this.glowGraphics.fillCircle(x, y, 22 + pulse * 6);
  }

  /**
   * Renders a persistent shield bubble around the player that visually represents
   * current shield strength. The bubble shrinks, fades, and loses arc segments
   * as the shield depletes.
   */
  renderShieldBubble(x: number, y: number, shield: number, maxShield: number) {
    if (maxShield <= 0 || shield <= 0) return;

    const ratio = shield / maxShield;
    const now = this.scene.time.now;

    // Shield bubble radius — noticeably larger than the ship sprite (~48px at scale)
    // Full → 52px, depleted → 32px
    const baseRadius = 32 + ratio * 20;
    // Gentle breathing pulse
    const breathe = 1 + 0.04 * Math.sin(now * 0.003);
    const radius = baseRadius * breathe;

    // Base alpha — clearly visible at full shield (full → 0.38, critical → 0.12)
    const baseAlpha = 0.12 + ratio * 0.26;

    // Color shifts from bright cyan to dim blue as shield depletes
    const highColor = 0x5fb8ff;   // healthy cyan
    const lowColor = 0x3366aa;    // depleted blue
    const color = ratio > 0.5 ? highColor : lowColor;

    if (this.qualityTier === "low") {
      // Low quality: simple ring + faint fill
      this.glowGraphics.fillStyle(color, baseAlpha * 0.15);
      this.glowGraphics.fillCircle(x, y, radius * 0.8);
      this.glowGraphics.lineStyle(2, color, baseAlpha * 0.9);
      this.glowGraphics.strokeCircle(x, y, radius);
      return;
    }

    // === Inner soft glow fill — larger and brighter ===
    this.glowGraphics.fillStyle(color, baseAlpha * 0.2);
    this.glowGraphics.fillCircle(x, y, radius * 0.85);
    // Brighter core
    this.glowGraphics.fillStyle(0xaaddff, baseAlpha * 0.08);
    this.glowGraphics.fillCircle(x, y, radius * 0.5);

    // === Segmented arc ring — segments disappear as shield depletes ===
    const totalSegments = 8;
    const visibleSegments = Math.max(1, Math.ceil(totalSegments * ratio));
    const segmentArc = (Math.PI * 2) / totalSegments;
    const gapArc = segmentArc * 0.12; // narrower gaps = more visible arcs
    const rotationOffset = now * 0.0008; // slow rotation

    for (let i = 0; i < visibleSegments; i++) {
      const startAngle = rotationOffset + i * segmentArc + gapArc * 0.5;
      const endAngle = startAngle + segmentArc - gapArc;

      // Segments near the depletion boundary flicker
      const isEdgeSegment = i === visibleSegments - 1 && ratio < 0.9;
      const flickerAlpha = isEdgeSegment
        ? baseAlpha * (0.4 + 0.6 * Math.abs(Math.sin(now * 0.012 + i)))
        : baseAlpha;

      // Draw arc segment — thicker lines for visibility
      this.glowGraphics.lineStyle(
        ratio > 0.5 ? 2.5 : 2,
        color,
        flickerAlpha
      );
      this.glowGraphics.beginPath();
      this.glowGraphics.arc(x, y, radius, startAngle, endAngle, false);
      this.glowGraphics.strokePath();
    }

    // === Outer halo — visible on medium+ quality ===
    if (ratio > 0.3) {
      const haloPulse = 0.5 + 0.5 * Math.sin(now * 0.004 + 1.5);
      this.glowGraphics.lineStyle(1.5, highColor, baseAlpha * 0.35 * haloPulse);
      this.glowGraphics.strokeCircle(x, y, radius + 5);
    }

    // === Critical shield warning — flashing red-tinged inner ring ===
    if (ratio <= 0.25) {
      const critFlash = 0.5 + 0.5 * Math.sin(now * 0.015);
      this.glowGraphics.lineStyle(2, 0xff6666, 0.18 * critFlash);
      this.glowGraphics.strokeCircle(x, y, radius - 3);
    }

    // === Highlight sparkle nodes at segment junctions (high quality) ===
    if (this.qualityTier === "high" && ratio > 0.2) {
      for (let i = 0; i < visibleSegments; i++) {
        const sparkAngle = rotationOffset + i * segmentArc;
        const sx = x + Math.cos(sparkAngle) * radius;
        const sy = y + Math.sin(sparkAngle) * radius;
        const sparkAlpha = baseAlpha * 0.7 * (0.5 + 0.5 * Math.sin(now * 0.006 + i * 2));
        this.glowGraphics.fillStyle(0xffffff, sparkAlpha);
        this.glowGraphics.fillCircle(sx, sy, 2);
      }
    }
  }

  renderBossWeakPoints(bossX: number, bossY: number, weakPoints: { id: string; hp: number }[], bossWidth: number) {
    if (this.qualityTier === "low") return;
    const count = weakPoints.length;
    if (count === 0) return;

    const now = this.scene.time.now;
    const radius = bossWidth * 0.3;

    weakPoints.forEach((wp, i) => {
      if (wp.hp <= 0) return;
      const angle = (Math.PI * 2 / count) * i + now * 0.001;
      const wx = bossX + Math.cos(angle) * radius;
      const wy = bossY + Math.sin(angle) * radius;
      const pulse = 0.6 + 0.4 * Math.sin(now * 0.008 + i);

      // Red pulsing diamond marker
      this.glowGraphics.fillStyle(0xff4444, 0.25 * pulse);
      this.glowGraphics.fillCircle(wx, wy, 8);
      this.glowGraphics.lineStyle(1.5, 0xff6666, 0.5 * pulse);
      this.glowGraphics.strokeCircle(wx, wy, 12);
    });
  }

  playBossWarning(onComplete: () => void) {
    const cam = this.scene.cameras.main;
    const cx = cam.scrollX + cam.width / 2;
    const cy = cam.scrollY + cam.height * 0.4;

    const warningText = this.scene.add.text(cx, cy, "WARNING", {
      fontSize: FONT_SIZES.TITLE,
      fontStyle: "bold",
      color: UI_COLORS.PURE_RED,
      stroke: "#000000",
      strokeThickness: 6,
    });
    warningText.setOrigin(0.5).setDepth(DEPTH.WARNING);

    // Flash 6 times over 2000ms
    this.scene.tweens.add({
      targets: warningText,
      alpha: { from: 1.0, to: 0.3 },
      duration: 167,
      yoyo: true,
      repeat: 5,
    });

    // Sustained shake
    cam.shake(2000, 0.01);

    // Clean up and callback
    this.scene.time.delayedCall(2000, () => {
      warningText.destroy();
      onComplete();
    });
  }

  /**
   * Boss phase transition VFX — flash + "PHASE X" text warning.
   */
  playBossPhaseTransition(bossX: number, bossY: number, phase: number) {
    // Screen flash (white for phase 2, red for phase 3)
    const flashColor = phase === 3 ? [255, 60, 40] : [200, 200, 255];
    this.scene.cameras.main.flash(250, flashColor[0], flashColor[1], flashColor[2], false);

    // "PHASE X" text overlay
    const cam = this.scene.cameras.main;
    const cx = cam.scrollX + cam.width / 2;
    const cy = cam.scrollY + cam.height * 0.35;
    const label = this.scene.add.text(cx, cy, `PHASE ${phase}`, {
      fontSize: "48px",
      fontStyle: "bold",
      color: phase === 3 ? UI_COLORS.RED : UI_COLORS.YELLOW_BRIGHT,
      stroke: "#000000",
      strokeThickness: 5,
    });
    label.setOrigin(0.5).setDepth(DEPTH.WARNING).setAlpha(0);

    // Fade in, hold, fade out
    this.scene.tweens.add({
      targets: label,
      alpha: { from: 0, to: 1 },
      y: cy - 20,
      duration: 300,
      ease: "Power2",
      onComplete: () => {
        this.scene.time.delayedCall(800, () => {
          this.scene.tweens.add({
            targets: label,
            alpha: 0,
            y: cy - 50,
            duration: 400,
            onComplete: () => label.destroy(),
          });
        });
      },
    });

    // Burst particles around boss
    for (let i = 0; i < 16; i++) {
      const angle = (Math.PI * 2 / 16) * i;
      const speed = 80 + Math.random() * 60;
      this.engineParticles.push({
        x: bossX,
        y: bossY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 500,
        maxLife: 500,
        size: 3 + Math.random() * 3,
        color: phase === 3 ? 0xff4444 : 0xffcc44,
      });
    }
  }

  /**
   * Enhanced engineer support pulse — expanding ring with inner sparkles.
   */
  renderEngineerPulse(x: number, y: number, radius: number) {
    if (this.qualityTier === "low") return;

    // Outer expanding ring
    const ring = this.scene.add.graphics();
    ring.setDepth(DEPTH.GLOW_OVERLAY);
    ring.lineStyle(2.5, 0x44ff44, 0.5);
    ring.strokeCircle(x, y, 8);
    ring.fillStyle(0x44ff44, 0.08);
    ring.fillCircle(x, y, 8);

    this.scene.tweens.add({
      targets: { r: 8 },
      r: radius,
      duration: 600,
      ease: "Cubic.easeOut",
      onUpdate: (_tween, target) => {
        ring.clear();
        const alpha = 0.5 * (1 - target.r / radius);
        ring.lineStyle(2.5, 0x44ff44, alpha);
        ring.strokeCircle(x, y, target.r);
        ring.fillStyle(0x44ff44, alpha * 0.15);
        ring.fillCircle(x, y, target.r);
      },
      onComplete: () => ring.destroy(),
    });

    // Inner sparkle particles
    if (this.qualityTier === "high") {
      for (let i = 0; i < 8; i++) {
        const angle = (Math.PI * 2 / 8) * i + Math.random() * 0.3;
        const dist = 20 + Math.random() * 30;
        this.engineParticles.push({
          x: x + Math.cos(angle) * dist,
          y: y + Math.sin(angle) * dist,
          vx: Math.cos(angle) * 40,
          vy: Math.sin(angle) * 40,
          life: 400,
          maxLife: 400,
          size: 2 + Math.random() * 2,
          color: 0x88ff88,
        });
      }
    }
  }

  /**
   * Hit stop — brief time-slow for dramatic kills.
   * Duration in ms, timeScale 0-1 (0 = frozen, 1 = normal).
   */
  hitStop(durationMs: number, timeScale: number = 0.1) {
    this.scene.time.timeScale = timeScale;
    this.scene.physics.world.timeScale = 1 / Math.max(0.01, timeScale);
    this.scene.time.delayedCall(durationMs * timeScale, () => {
      this.scene.time.timeScale = 1;
      this.scene.physics.world.timeScale = 1;
    });
  }

  /**
   * Combo celebration — visual popup when hitting combo milestones.
   */
  spawnComboCelebration(x: number, y: number, comboKills: number, tier: number) {
    const labels: Record<number, { text: string; color: string; size: string }> = {
      2: { text: "DOUBLE KILL!", color: "#ffcc44", size: "20px" },
      3: { text: "COMBO x3!", color: "#ff8844", size: "24px" },
      4: { text: "RAMPAGE x4!", color: "#ff4444", size: "30px" },
    };
    const info = labels[tier] ?? { text: `COMBO x${tier}!`, color: "#ff2222", size: "30px" };

    const cam = this.scene.cameras.main;
    const cx = cam.scrollX + cam.width / 2;
    const cy = cam.scrollY + cam.height * 0.28;

    const text = this.scene.add.text(cx, cy, info.text, {
      fontSize: info.size,
      fontStyle: "bold",
      color: info.color,
      stroke: "#000000",
      strokeThickness: 4,
    });
    text.setOrigin(0.5).setDepth(DEPTH.WARNING).setAlpha(0);

    this.scene.tweens.add({
      targets: text,
      alpha: { from: 0, to: 1 },
      scaleX: { from: 1.5, to: 1 },
      scaleY: { from: 1.5, to: 1 },
      duration: 200,
      ease: "Back.easeOut",
      onComplete: () => {
        this.scene.time.delayedCall(600, () => {
          this.scene.tweens.add({
            targets: text,
            alpha: 0,
            y: cy - 30,
            duration: 300,
            onComplete: () => text.destroy(),
          });
        });
      },
    });

    // Radial particle burst for high combos
    if (tier >= 3) {
      for (let i = 0; i < 12; i++) {
        const angle = (Math.PI * 2 / 12) * i;
        this.engineParticles.push({
          x, y,
          vx: Math.cos(angle) * 90,
          vy: Math.sin(angle) * 90,
          life: 350, maxLife: 350,
          size: 3 + Math.random() * 2,
          color: tier >= 4 ? 0xff4444 : 0xffcc44,
        });
      }
    }
  }

  /**
   * Player death cinematic — dramatic explosion + slow-mo + screen effects.
   */
  playPlayerDeath(x: number, y: number, onComplete: () => void) {
    // Hit stop — brief freeze
    this.hitStop(400, 0.05);

    // Multiple explosions
    for (let i = 0; i < 6; i++) {
      this.scene.time.delayedCall(i * 120, () => {
        const ex = x + Phaser.Math.FloatBetween(-30, 30);
        const ey = y + Phaser.Math.FloatBetween(-30, 30);
        this.spawnEffect("explosion", ex, ey);
        this.spawnExplosionParticles(ex, ey, 10);
      });
    }

    // Screen flash white then red
    this.scene.cameras.main.flash(300, 255, 255, 255, false);
    this.scene.time.delayedCall(300, () => {
      this.scene.cameras.main.flash(500, 255, 40, 40, false);
    });

    // Heavy shake
    this.scene.cameras.main.shake(800, 0.015);

    // "DESTROYED" text
    const cam = this.scene.cameras.main;
    const cx = cam.scrollX + cam.width / 2;
    const cy = cam.scrollY + cam.height * 0.4;
    const text = this.scene.add.text(cx, cy, "DESTROYED", {
      fontSize: "52px",
      fontStyle: "bold",
      color: "#ff4444",
      stroke: "#000000",
      strokeThickness: 6,
    });
    text.setOrigin(0.5).setDepth(DEPTH.WARNING).setAlpha(0);

    this.scene.time.delayedCall(500, () => {
      this.scene.tweens.add({
        targets: text,
        alpha: { from: 0, to: 1 },
        duration: 400,
      });
    });

    // Fade out and callback
    this.scene.time.delayedCall(2000, () => {
      this.scene.cameras.main.fadeOut(800, 0, 0, 0);
      this.scene.cameras.main.once("camerafadeoutcomplete", () => {
        text.destroy();
        onComplete();
      });
    });
  }

  lowHealthPulse(active: boolean, time: number) {
    if (!active || time < this.lowHealthFlashCooldown) {
      return;
    }
    this.lowHealthFlashCooldown = time + 1200;
    this.scene.cameras.main.flash(80, 255, 40, 40, false);
  }

  renderSupportModeState(x: number, y: number, mode: "missile_swarm" | "emp_pulse" | "drone_turret", isReady: boolean) {
    if (this.qualityTier === "low") {
      return;
    }
    const alpha = isReady ? 0.18 : 0.09;
    if (mode === "missile_swarm") {
      this.glowGraphics.fillStyle(0xffb84d, alpha);
      this.glowGraphics.fillCircle(x - 10, y + 6, 7);
      this.glowGraphics.fillCircle(x + 10, y + 6, 7);
    } else if (mode === "emp_pulse") {
      this.glowGraphics.lineStyle(1.5, 0x66ddff, alpha * 1.2);
      this.glowGraphics.strokeCircle(x, y, 18);
    } else {
      this.glowGraphics.fillStyle(0x8cffd4, alpha);
      this.glowGraphics.fillCircle(x + 18, y - 8, 8);
    }
  }

  renderCriticalDamageSmoke(x: number, y: number, active: boolean) {
    if (!active) {
      return;
    }
    if (Math.random() < 0.55) {
      this.engineParticles.push({
        x: x + Phaser.Math.FloatBetween(-6, 6),
        y: y + Phaser.Math.FloatBetween(-4, 8),
        vx: Phaser.Math.FloatBetween(-10, 10),
        vy: Phaser.Math.FloatBetween(-16, -8),
        life: 450,
        maxLife: 450,
        size: 4 + Math.random() * 4,
        color: Math.random() > 0.5 ? 0x555555 : 0xaa6644,
      });
    }
    this.glowGraphics.fillStyle(0xff5533, 0.08);
    this.glowGraphics.fillCircle(x, y, 20);
  }

  /**
   * Player damage flash — brief white tint on the player sprite.
   */
  playerDamageFlash(player: Phaser.GameObjects.Sprite) {
    player.setTint(0xff6666);
    this.scene.time.delayedCall(100, () => {
      if (player.active) player.setTint(0xffffff);
    });
  }

  /**
   * Dodge activation visual — brief cyan shimmer burst + afterimage.
   */
  spawnDodgeFlash(x: number, y: number, dirX: number) {
    if (this.qualityTier === "low") return;

    // Afterimage at dodge origin
    this.glowGraphics.fillStyle(0x88ddff, 0.25);
    this.glowGraphics.fillCircle(x, y, 16);

    // Directional streak particles
    const count = this.qualityTier === "high" ? 8 : 4;
    for (let i = 0; i < count; i++) {
      this.engineParticles.push({
        x: x + Phaser.Math.FloatBetween(-6, 6),
        y: y + Phaser.Math.FloatBetween(-8, 8),
        vx: -dirX * (60 + Math.random() * 40),
        vy: Phaser.Math.FloatBetween(-20, 20),
        life: 250,
        maxLife: 250,
        size: 2 + Math.random() * 2,
        color: 0x88ddff,
      });
    }
  }

  /**
   * Enhanced boost trail — brighter, wider particles during forward boost.
   */
  emitBoostTrail(x: number, y: number) {
    if (this.engineParticles.length >= this.maxParticles) return;

    const count = this.qualityTier === "high" ? 4 : 2;
    for (let i = 0; i < count; i++) {
      this.engineParticles.push({
        x: x + Phaser.Math.FloatBetween(-8, 8),
        y: y + Phaser.Math.FloatBetween(0, 10),
        vx: Phaser.Math.FloatBetween(-25, 25),
        vy: 50 + Math.random() * 60,
        life: 400 + Math.random() * 200,
        maxLife: 600,
        size: 4 + Math.random() * 4,
        color: Math.random() > 0.4 ? 0x44ccff : 0xffffff,
      });
    }

    // Boost glow (rendered on glowGraphics, cleared each frame)
    if (this.qualityTier !== "low") {
      this.glowGraphics.fillStyle(0x44ccff, 0.2);
      this.glowGraphics.fillCircle(x, y + 16, 22);
      this.glowGraphics.fillStyle(0xffffff, 0.1);
      this.glowGraphics.fillCircle(x, y + 20, 14);
    }
  }

  /**
   * Shield hit flash — blue burst at impact point when shield absorbs damage.
   */
  spawnShieldHitFlash(x: number, y: number) {
    // Blue hit particles radiating from impact
    const count = this.qualityTier === "high" ? 8 : this.qualityTier === "medium" ? 5 : 3;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 / count) * i + Phaser.Math.FloatBetween(-0.3, 0.3);
      this.engineParticles.push({
        x,
        y,
        vx: Math.cos(angle) * (50 + Math.random() * 40),
        vy: Math.sin(angle) * (50 + Math.random() * 40),
        life: 200,
        maxLife: 200,
        size: 2 + Math.random() * 2,
        color: 0x5fb8ff,
      });
    }

    // Brief blue flash on glow layer
    if (this.qualityTier !== "low") {
      this.glowGraphics.fillStyle(0x5fb8ff, 0.3);
      this.glowGraphics.fillCircle(x, y, 20);
    }
  }

  /**
   * Shield break effect — dramatic blue shard burst when shield depletes to 0.
   */
  spawnShieldBreak(x: number, y: number) {
    // Camera flash (blue tint)
    this.scene.cameras.main.flash(150, 80, 140, 255, false);

    // Ring of shard-like particles
    const count = this.qualityTier === "high" ? 16 : 10;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 / count) * i;
      const speed = 80 + Math.random() * 80;
      this.engineParticles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 500,
        maxLife: 500,
        size: 3 + Math.random() * 3,
        color: Math.random() > 0.3 ? 0x5fb8ff : 0xaaddff,
      });
    }
  }

  /**
   * Shield full recharge flash — brief pulse when shield reaches max.
   */
  spawnShieldFullFlash(x: number, y: number) {
    if (this.qualityTier === "low") return;

    // Expanding cyan ring
    const ring = this.scene.add.graphics();
    ring.setDepth(DEPTH.GLOW_OVERLAY).setBlendMode(Phaser.BlendModes.ADD);
    ring.lineStyle(2, 0x5fb8ff, 0.6);
    ring.strokeCircle(x, y, 10);

    this.scene.tweens.add({
      targets: { r: 10 },
      r: 40,
      duration: 400,
      ease: "Cubic.easeOut",
      onUpdate: (_tween, target) => {
        ring.clear();
        const alpha = 0.6 * (1 - target.r / 40);
        ring.lineStyle(2, 0x5fb8ff, alpha);
        ring.strokeCircle(x, y, target.r);
      },
      onComplete: () => ring.destroy(),
    });
  }
}
