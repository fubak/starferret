import Phaser from "phaser";
import { SaveService } from "../systems/SaveService";

interface BgStar {
  readonly x: number;
  readonly y: number;
  readonly size: number;
  readonly phase: number;
  readonly speed: number;
}

export interface NebulaAccent {
  readonly primary: number;
  readonly secondary: number;
}

export interface MenuBackgroundConfig {
  /** Top gradient colors (TL, TR, BL, BR). */
  gradient?: [number, number, number, number];
  starCount?: number;
  nebula?: boolean;
  /** Mission-tinted nebula blobs (Briefing). */
  nebulaAccent?: NebulaAccent;
  /** Credits-style dual-blob layout vs default menu layout. */
  nebulaPreset?: "default" | "credits";
}

const DEFAULT_GRADIENT: [number, number, number, number] = [0x0a0e1a, 0x0a0e1a, 0x0c1830, 0x0c1830];
const BRIEFING_GRADIENT: [number, number, number, number] = [0x020810, 0x020810, 0x0a1628, 0x0a1628];

/**
 * Procedural menu backdrop with optional motion reduction (static / twinkle-only stars).
 */
export class MenuBackground {
  private readonly objects: Phaser.GameObjects.GameObject[] = [];
  private starTimer?: Phaser.Time.TimerEvent;
  private nebulaTimer?: Phaser.Time.TimerEvent;
  private stars: BgStar[] = [];
  private starGfx?: Phaser.GameObjects.Graphics;
  private nebulaGfx?: Phaser.GameObjects.Graphics;
  private motionReduced = false;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly saveService: SaveService,
    private readonly config: MenuBackgroundConfig = {},
  ) {}

  build(w: number, h: number): Phaser.GameObjects.GameObject[] {
    this.destroy();

    const gradient = this.config.gradient ?? DEFAULT_GRADIENT;
    const bgGradient = this.scene.add.graphics().setDepth(0);
    bgGradient.fillGradientStyle(gradient[0], gradient[1], gradient[2], gradient[3], 1);
    bgGradient.fillRect(0, 0, w, h);
    this.objects.push(bgGradient);

    const count = this.config.starCount ?? 80;
    this.stars = [];
    for (let i = 0; i < count; i++) {
      this.stars.push({
        x: Math.random() * w,
        y: Math.random() * h,
        size: 0.3 + Math.random() * 1.2,
        phase: Math.random() * Math.PI * 2,
        speed: 2 + Math.random() * 10,
      });
    }

    this.starGfx = this.scene.add.graphics().setDepth(0.2);
    this.objects.push(this.starGfx);

    this.motionReduced = Boolean(this.saveService.load().options.motionReduction);
    this.startStarLoop(h);

    if (this.config.nebula !== false) {
      this.nebulaGfx = this.scene.add.graphics().setDepth(0.3).setBlendMode(Phaser.BlendModes.ADD);
      this.objects.push(this.nebulaGfx);
      if (!this.motionReduced) {
        this.startNebulaLoop(w, h);
      } else {
        this.drawNebulaStatic(w, h);
      }
    }

    return this.objects;
  }

  private startStarLoop(h: number) {
    if (this.motionReduced) {
      this.drawStarsStatic(h);
      this.starTimer = this.scene.time.addEvent({
        delay: 200,
        loop: true,
        callback: () => this.drawStarsTwinkleOnly(h),
      });
      return;
    }

    this.starTimer = this.scene.time.addEvent({
      delay: 33,
      loop: true,
      callback: () => this.drawStarsDrift(h),
    });
  }

  private drawStarsDrift(h: number) {
    if (!this.starGfx) return;
    this.starGfx.clear();
    const t = this.scene.time.now;
    for (const star of this.stars) {
      const y = (star.y + t * star.speed * 0.001) % h;
      this.paintStar(star, y, t);
    }
  }

  private drawStarsStatic(h: number) {
    if (!this.starGfx) return;
    this.starGfx.clear();
    const t = this.scene.time.now;
    for (const star of this.stars) {
      this.paintStar(star, star.y % h, t);
    }
  }

  private drawStarsTwinkleOnly(h: number) {
    if (!this.starGfx) return;
    this.starGfx.clear();
    const t = this.scene.time.now;
    for (const star of this.stars) {
      this.paintStar(star, star.y % h, t);
    }
  }

  private paintStar(star: BgStar, y: number, t: number) {
    if (!this.starGfx) return;
    const twinkle = 0.4 + 0.6 * Math.abs(Math.sin(t * 0.0015 + star.phase));
    const brightness = Math.floor(twinkle * 255);
    const blueBoost = this.config.nebulaPreset === "credits" ? 50 : 40;
    this.starGfx.fillStyle(
      Phaser.Display.Color.GetColor(brightness, brightness, Math.min(255, brightness + blueBoost)),
      twinkle * (this.config.nebulaPreset === "credits" ? 0.8 : 0.6),
    );
    this.starGfx.fillCircle(star.x, y, star.size);
  }

  private startNebulaLoop(w: number, h: number) {
    this.nebulaTimer = this.scene.time.addEvent({
      delay: 80,
      loop: true,
      callback: () => this.drawNebulaAnimated(w, h, this.scene.time.now * 0.0003),
    });
  }

  private drawNebulaAnimated(w: number, h: number, t: number) {
    if (!this.nebulaGfx) return;
    this.nebulaGfx.clear();
    const accent = this.config.nebulaAccent;
    const preset = this.config.nebulaPreset ?? "default";

    if (accent) {
      this.nebulaGfx.fillStyle(accent.primary, 0.05 + 0.02 * Math.sin(t));
      this.nebulaGfx.fillCircle(w * 0.75, h * 0.3, w * 0.25);
      this.nebulaGfx.fillStyle(accent.secondary, 0.03);
      this.nebulaGfx.fillCircle(w * 0.2, h * 0.7, w * 0.2);
      return;
    }

    if (preset === "credits") {
      const nx = w * 0.7 + Math.sin(t) * 30;
      const ny = h * 0.25 + Math.cos(t * 0.7) * 20;
      this.nebulaGfx.fillStyle(0x1a3a6a, 0.06);
      this.nebulaGfx.fillCircle(nx, ny, w * 0.3);
      this.nebulaGfx.fillStyle(0x2a1a4a, 0.04);
      this.nebulaGfx.fillCircle(nx - w * 0.15, ny + h * 0.1, w * 0.2);
      return;
    }

    this.nebulaGfx.fillStyle(0x1a3a6a, 0.05 + 0.02 * Math.sin(t));
    this.nebulaGfx.fillCircle(w * 0.75, h * 0.3, w * 0.22);
    this.nebulaGfx.fillStyle(0x2a1a4a, 0.03);
    this.nebulaGfx.fillCircle(w * 0.2, h * 0.65, w * 0.18);
  }

  private drawNebulaStatic(w: number, h: number) {
    if (!this.nebulaGfx) return;
    this.nebulaGfx.clear();
    const accent = this.config.nebulaAccent;
    const preset = this.config.nebulaPreset ?? "default";

    if (accent) {
      this.nebulaGfx.fillStyle(accent.primary, 0.05);
      this.nebulaGfx.fillCircle(w * 0.75, h * 0.3, w * 0.25);
      this.nebulaGfx.fillStyle(accent.secondary, 0.03);
      this.nebulaGfx.fillCircle(w * 0.2, h * 0.7, w * 0.2);
      return;
    }

    if (preset === "credits") {
      this.nebulaGfx.fillStyle(0x1a3a6a, 0.06);
      this.nebulaGfx.fillCircle(w * 0.7, h * 0.25, w * 0.3);
      this.nebulaGfx.fillStyle(0x2a1a4a, 0.04);
      this.nebulaGfx.fillCircle(w * 0.55, h * 0.35, w * 0.2);
      return;
    }

    this.nebulaGfx.fillStyle(0x1a3a6a, 0.05);
    this.nebulaGfx.fillCircle(w * 0.75, h * 0.3, w * 0.22);
    this.nebulaGfx.fillStyle(0x2a1a4a, 0.03);
    this.nebulaGfx.fillCircle(w * 0.2, h * 0.65, w * 0.18);
  }

  destroy() {
    this.starTimer?.destroy();
    this.nebulaTimer?.destroy();
    this.starTimer = undefined;
    this.nebulaTimer = undefined;
    this.objects.forEach((o) => o.destroy());
    this.objects.length = 0;
    this.starGfx = undefined;
    this.nebulaGfx = undefined;
  }
}

/** Shared briefing/credits gradient preset. */
export const MENU_DEEP_SPACE_GRADIENT = BRIEFING_GRADIENT;
