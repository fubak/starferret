import Phaser from "phaser";
import { DEPTH } from "../config/layers";

export type ExplosionSize = "small" | "medium" | "large" | "boss";

interface ShakeConfig {
  readonly intensity: number;
  readonly duration: number;
}

const SHAKE: Record<string, ShakeConfig> = {
  hit: { intensity: 0.001, duration: 80 },
  kill: { intensity: 0.0015, duration: 120 },
  elite: { intensity: 0.0035, duration: 200 },
  bossPhase: { intensity: 0.005, duration: 400 },
  bossDeath: { intensity: 0.007, duration: 600 },
};

const EXPLOSION_CONFIG: Record<ExplosionSize, { count: number; speed: number; lifespan: number; scale: [number, number] }> = {
  small: { count: 6, speed: 40, lifespan: 300, scale: [0.4, 0.8] },
  medium: { count: 12, speed: 60, lifespan: 450, scale: [0.5, 1.2] },
  large: { count: 20, speed: 80, lifespan: 600, scale: [0.8, 1.6] },
  boss: { count: 30, speed: 100, lifespan: 800, scale: [1.0, 2.0] },
};

export class FXSystem {
  private scene: Phaser.Scene;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  /** Spawn an explosion at world coordinates */
  explosion(x: number, y: number, size: ExplosionSize = "medium") {
    const cfg = EXPLOSION_CONFIG[size];

    // Central flash
    this.flash(x, y, size === "boss" ? 2.5 : size === "large" ? 1.8 : 1.2);

    // Fire particles burst outward
    for (let i = 0; i < cfg.count; i++) {
      const angle = (Math.PI * 2 * i) / cfg.count + (Math.random() - 0.5) * 0.5;
      const speed = cfg.speed * (0.5 + Math.random() * 0.5);
      const particle = this.scene.add.image(x, y, "particle_fire")
        .setDepth(DEPTH.VFX)
        .setScale(cfg.scale[0] + Math.random() * (cfg.scale[1] - cfg.scale[0]))
        .setAlpha(0.9)
        .setBlendMode(Phaser.BlendModes.ADD);

      this.scene.tweens.add({
        targets: particle,
        x: x + Math.cos(angle) * speed,
        y: y + Math.sin(angle) * speed,
        alpha: 0,
        scaleX: particle.scaleX * 0.3,
        scaleY: particle.scaleY * 0.3,
        duration: cfg.lifespan * (0.7 + Math.random() * 0.6),
        ease: "Cubic.easeOut",
        onComplete: () => particle.destroy(),
      });
    }

    // Smoke trails (fewer, slower, linger longer)
    const smokeCount = Math.floor(cfg.count * 0.4);
    for (let i = 0; i < smokeCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const dist = cfg.speed * 0.3 * Math.random();
      const smoke = this.scene.add.image(x + Math.cos(angle) * 4, y + Math.sin(angle) * 4, "particle_smoke")
        .setDepth(DEPTH.VFX - 1)
        .setScale(0.6 + Math.random() * 0.8)
        .setAlpha(0.5);

      this.scene.tweens.add({
        targets: smoke,
        x: x + Math.cos(angle) * dist,
        y: y + Math.sin(angle) * dist - 10,
        alpha: 0,
        scaleX: smoke.scaleX * 2,
        scaleY: smoke.scaleY * 2,
        duration: cfg.lifespan * 1.5,
        ease: "Sine.easeOut",
        onComplete: () => smoke.destroy(),
      });
    }
  }

  /** Bright flash at a point */
  flash(x: number, y: number, scale = 1.0) {
    const f = this.scene.add.image(x, y, "particle_flash")
      .setDepth(DEPTH.VFX + 1)
      .setScale(scale)
      .setAlpha(1)
      .setBlendMode(Phaser.BlendModes.ADD);

    this.scene.tweens.add({
      targets: f,
      alpha: 0,
      scaleX: scale * 2,
      scaleY: scale * 2,
      duration: 150,
      ease: "Cubic.easeOut",
      onComplete: () => f.destroy(),
    });
  }

  /** Hit sparks at collision point */
  hitSparks(x: number, y: number, count = 4) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 20 + Math.random() * 30;
      const spark = this.scene.add.image(x, y, "particle_spark")
        .setDepth(DEPTH.VFX)
        .setScale(0.5 + Math.random() * 0.5)
        .setAlpha(1)
        .setBlendMode(Phaser.BlendModes.ADD);

      this.scene.tweens.add({
        targets: spark,
        x: x + Math.cos(angle) * speed,
        y: y + Math.sin(angle) * speed,
        alpha: 0,
        duration: 150 + Math.random() * 100,
        ease: "Cubic.easeOut",
        onComplete: () => spark.destroy(),
      });
    }
  }

  /** Red damage flash on a sprite */
  damageFlash(target: Phaser.GameObjects.Sprite, durationMs = 100) {
    target.setTintFill(0xff3333);
    this.scene.time.delayedCall(durationMs, () => {
      target.clearTint();
    });
  }

  /** Screen shake */
  shake(preset: keyof typeof SHAKE = "hit") {
    const cfg = SHAKE[preset];
    this.scene.cameras.main.shake(cfg.duration, cfg.intensity);
  }

  /** Debris breakapart — spawns rotating chunks that fly outward and fade */
  spawnDebris(x: number, y: number, count = 4) {
    for (let i = 0; i < count; i++) {
      const chunkKey = `debris_${i % 4}`;
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const speed = 30 + Math.random() * 50;
      const chunk = this.scene.add.image(x, y, chunkKey)
        .setDepth(DEPTH.VFX)
        .setScale(0.8 + Math.random() * 0.4)
        .setAlpha(1);

      const rotSpeed = (Math.random() - 0.5) * 6;

      this.scene.tweens.add({
        targets: chunk,
        x: x + Math.cos(angle) * speed,
        y: y + Math.sin(angle) * speed + 15, // slight downward drift
        alpha: 0,
        rotation: rotSpeed,
        duration: 600 + Math.random() * 400,
        ease: "Cubic.easeOut",
        onComplete: () => chunk.destroy(),
      });
    }
  }

  /** Boss death choreography — staggered explosions over time, then final blast with debris */
  bossDeathSequence(x: number, y: number, width = 40, height = 40) {
    const stageCount = 8;
    const stageDuration = 200;

    // Staggered smaller explosions across the boss body
    for (let i = 0; i < stageCount; i++) {
      this.scene.time.delayedCall(i * stageDuration, () => {
        const ox = x + (Math.random() - 0.5) * width;
        const oy = y + (Math.random() - 0.5) * height;
        this.explosion(ox, oy, i < 4 ? "small" : "medium");
        this.shake("bossPhase");
        this.spawnDebris(ox, oy, 2);
      });
    }

    // Final massive explosion
    this.scene.time.delayedCall(stageCount * stageDuration, () => {
      this.explosion(x, y, "boss");
      this.shake("bossDeath");
      this.spawnDebris(x, y, 8);
      this.flash(x, y, 4);

      // Secondary ring of explosions
      for (let j = 0; j < 6; j++) {
        const angle = (Math.PI * 2 * j) / 6;
        this.scene.time.delayedCall(j * 80, () => {
          this.explosion(
            x + Math.cos(angle) * 25,
            y + Math.sin(angle) * 25,
            "medium",
          );
        });
      }
    });

    return (stageCount + 1) * stageDuration + 6 * 80;
  }

  /** Enemy death — explosion + debris + shake */
  enemyDeath(x: number, y: number, isBoss = false) {
    if (isBoss) {
      return this.bossDeathSequence(x, y);
    }
    this.explosion(x, y, "medium");
    this.spawnDebris(x, y, 4);
    this.shake("kill");
    return 0;
  }

  /** Floating pickup text that rises and fades */
  floatingText(x: number, y: number, text: string, color = "#44ff88") {
    const t = this.scene.add.text(x, y, text, {
      fontSize: "10px",
      color,
      fontStyle: "bold",
    })
      .setDepth(DEPTH.VFX + 2)
      .setOrigin(0.5);

    this.scene.tweens.add({
      targets: t,
      y: y - 20,
      alpha: 0,
      duration: 800,
      ease: "Cubic.easeOut",
      onComplete: () => t.destroy(),
    });
  }

  /** Pickup collection burst — bright flash + radial sparks */
  pickupCollect(x: number, y: number) {
    this.flash(x, y, 1.5);
    this.hitSparks(x, y, 6);
    this.floatingText(x, y - 8, "+SALVAGE");
  }

  destroy() {
    // Tweens and delayed calls are cleaned up by the scene
  }
}
