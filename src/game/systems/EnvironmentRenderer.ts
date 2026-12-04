import Phaser from "phaser";
import { CORRIDOR_HEIGHT, DEPTH } from "../config/constants";
import { AssetKeys } from "../config/assetKeys";

interface TerrainElement {
  worldY: number;
  x: number;
  w: number;
  h: number;
  variant: number;
  parallax: number;
  alpha: number;
  color: number;
  color2?: number;
  seed: number;
}

interface DecorativeProp {
  worldY: number;
  x: number;
  parallax: number;
  alpha: number;
  scale: number;
  rotation: number;
  tint: number;
  width: number;
  height: number;
  drift: number;
  key?: string;
  hero?: boolean;
  display?: Phaser.GameObjects.Image | Phaser.GameObjects.Rectangle;
}

interface AmbientParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: number;
  alpha: number;
  phase: number;
  life: number;
}

interface AmbientConfig {
  colors: number[];
  count: number;
  sizeMin: number;
  sizeMax: number;
  speedY: number;
  speedX: number;
  drift: number;
  glow: boolean;
}

const AMBIENT_CONFIGS: Record<string, AmbientConfig> = {
  border_orbit: { colors: [0x8899cc, 0x557799, 0xaabbdd], count: 18, sizeMin: 0.5, sizeMax: 2.0, speedY: -8, speedX: 2, drift: 0.8, glow: false },
  glass_canyon: { colors: [0x66ddff, 0x88eeff, 0xaaffff, 0xffffff], count: 22, sizeMin: 0.8, sizeMax: 2.5, speedY: -5, speedX: 4, drift: 1.2, glow: true },
  verdant_monolith: { colors: [0x66ff99, 0x44cc55, 0xaaff66, 0xffff88], count: 25, sizeMin: 1.0, sizeMax: 3.5, speedY: -12, speedX: 6, drift: 1.5, glow: true },
  nebula_graveyard: { colors: [0x9966ff, 0xcc88ff, 0x6644aa, 0xff6633], count: 20, sizeMin: 0.6, sizeMax: 2.8, speedY: 4, speedX: 3, drift: 1.0, glow: true },
  magma_hive: { colors: [0xff6622, 0xffaa44, 0xff4400, 0xffcc33], count: 28, sizeMin: 0.8, sizeMax: 3.0, speedY: -18, speedX: 5, drift: 0.6, glow: true },
  citadel_run: { colors: [0xff4444, 0xff6644, 0xffaa88, 0xffffff], count: 15, sizeMin: 0.5, sizeMax: 2.0, speedY: -6, speedX: 8, drift: 0.4, glow: false },
};

interface EnvironmentConfig {
  bgColor: string;
  generateTerrain: (viewW: number, worldH: number) => TerrainElement[];
  drawElement: (gfx: Phaser.GameObjects.Graphics, el: TerrainElement, sy: number, phase: number) => void;
  keepStars: boolean;
  starTint: number;
  fogColor?: number;
  fogAlpha?: number;
  propKeys: string[];
  heroPropKey?: string;
  propTint: number;
}

function seededRandom(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807 + 0) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function makeBorderOrbit(): EnvironmentConfig {
  return {
    bgColor: "#050818",
    starTint: 0xccccff,
    keepStars: true,
    propKeys: [AssetKeys.Props.Cargo, AssetKeys.Props.Debris, AssetKeys.Props.Wreckage, AssetKeys.Props.LaserGate],
    heroPropKey: AssetKeys.Props.Wreckage,
    propTint: 0x7f9cca,
    generateTerrain(viewW, worldH) {
      const rng = seededRandom(42);
      const els: TerrainElement[] = [];
      for (let y = 0; y < worldH; y += 220 + Math.floor(rng() * 180)) {
        const side = rng() > 0.5 ? 0 : 1;
        const w = 40 + rng() * 60;
        els.push({
          worldY: y,
          x: side === 0 ? -5 : viewW - w + 5,
          w,
          h: 8 + rng() * 12,
          variant: Math.floor(rng() * 3),
          parallax: 0.42 + rng() * 0.08,
          alpha: 0.55 + rng() * 0.3,
          color: 0x334466,
          color2: 0x556688,
          seed: rng() * 10000,
        });
      }
      for (let y = 0; y < worldH; y += 460 + Math.floor(rng() * 320)) {
        const side = rng() > 0.5 ? 0 : 1;
        els.push({
          worldY: y,
          x: side === 0 ? 5 + rng() * 20 : viewW - 10 - rng() * 20,
          w: 3,
          h: 60 + rng() * 80,
          variant: 10,
          parallax: 0.28,
          alpha: 0.4 + rng() * 0.2,
          color: 0x445566,
          seed: rng() * 10000,
        });
      }
      for (let y = 0; y < worldH; y += 180 + Math.floor(rng() * 260)) {
        els.push({
          worldY: y,
          x: rng() * viewW,
          w: 3,
          h: 3,
          variant: 20,
          parallax: 0.18,
          alpha: 0.8,
          color: rng() > 0.5 ? 0x44aaff : 0xff4444,
          seed: rng() * 10000,
        });
      }
      return els;
    },
    drawElement(gfx, el, sy, phase) {
      if (el.variant === 20) {
        const blink = Math.sin(phase * 3 + el.seed) > 0.3 ? 1 : 0.1;
        gfx.fillStyle(el.color, el.alpha * blink);
        gfx.fillCircle(el.x, sy, el.w);
      } else if (el.variant === 10) {
        gfx.fillStyle(el.color, el.alpha);
        gfx.fillRect(el.x, sy, el.w, el.h);
        gfx.fillStyle(0x88ccff, el.alpha * (Math.sin(phase * 2 + el.seed) * 0.5 + 0.5));
        gfx.fillCircle(el.x + 1.5, sy, 2);
      } else {
        gfx.fillStyle(el.color, el.alpha);
        gfx.fillRect(el.x, sy, el.w, el.h);
        gfx.fillStyle(el.color2 ?? el.color, el.alpha * 0.6);
        gfx.fillRect(el.x, sy, el.w, 2);
        if (el.variant === 1) {
          gfx.fillStyle(0x223344, el.alpha * 0.5);
          gfx.fillRect(el.x + el.w * 0.3, sy + 2, 1, el.h - 2);
          gfx.fillRect(el.x + el.w * 0.7, sy + 2, 1, el.h - 2);
        }
      }
    },
  };
}

function makeGlassCanyon(): EnvironmentConfig {
  return {
    bgColor: "#081828",
    starTint: 0x88ccff,
    keepStars: true,
    fogColor: 0x102040,
    fogAlpha: 0.18,
    propKeys: [AssetKeys.Props.Crystal, AssetKeys.Props.Debris, AssetKeys.Props.Wreckage],
    heroPropKey: AssetKeys.Props.Crystal,
    propTint: 0x88ccff,
    generateTerrain(viewW, worldH) {
      const rng = seededRandom(137);
      const els: TerrainElement[] = [];
      for (let y = 0; y < worldH; y += 90 + Math.floor(rng() * 80)) {
        const leftW = 40 + rng() * 70;
        const rightW = 40 + rng() * 70;
        const h = 80 + rng() * 120;
        els.push({ worldY: y, x: 0, w: leftW, h, variant: 0, parallax: 0.55, alpha: 0.55 + rng() * 0.25, color: 0x2255cc, color2: 0x77bbff, seed: rng() * 10000 });
        els.push({ worldY: y + rng() * 60, x: viewW - rightW, w: rightW, h, variant: 0, parallax: 0.55, alpha: 0.55 + rng() * 0.25, color: 0x2255cc, color2: 0x77bbff, seed: rng() * 10000 });
      }
      for (let y = 0; y < worldH; y += 250 + Math.floor(rng() * 200)) {
        els.push({ worldY: y, x: 30 + rng() * (viewW - 60), w: 4 + rng() * 8, h: 15 + rng() * 25, variant: 1, parallax: 0.36, alpha: 0.4 + rng() * 0.2, color: 0x88ccff, seed: rng() * 10000 });
      }
      for (let y = 0; y < worldH; y += 200 + Math.floor(rng() * 150)) {
        const side = rng() > 0.5 ? 0 : 1;
        const w = 50 + rng() * 80;
        els.push({ worldY: y, x: side === 0 ? 0 : viewW - w, w, h: 150 + rng() * 100, variant: 2, parallax: 0.12, alpha: 0.2 + rng() * 0.12, color: 0x112244, seed: rng() * 10000 });
      }
      return els;
    },
    drawElement(gfx, el, sy) {
      if (el.variant === 1) {
        const cx = el.x + el.w / 2;
        gfx.fillStyle(el.color, el.alpha);
        gfx.beginPath();
        gfx.moveTo(cx, sy - el.h / 2);
        gfx.lineTo(cx + el.w / 2, sy);
        gfx.lineTo(cx, sy + el.h / 2);
        gfx.lineTo(cx - el.w / 2, sy);
        gfx.closePath();
        gfx.fillPath();
        gfx.lineStyle(1, 0xaaddff, el.alpha * 0.6);
        gfx.beginPath();
        gfx.moveTo(cx, sy - el.h / 2);
        gfx.lineTo(cx + el.w / 2, sy);
        gfx.closePath();
        gfx.strokePath();
      } else if (el.variant === 2) {
        gfx.fillStyle(el.color, el.alpha);
        gfx.fillRect(el.x, sy, el.w, el.h);
      } else {
        gfx.fillStyle(el.color, el.alpha);
        const segments = 5;
        const segH = el.h / segments;
        for (let i = 0; i < segments; i++) {
          const jitter = Math.sin(el.seed + i * 2.3) * 8;
          const sw = el.w + jitter;
          const sx = el.x < el.w ? el.x : el.x + el.w - sw;
          gfx.fillRect(sx, sy + i * segH, sw, segH + 1);
        }
        gfx.lineStyle(1, el.color2 ?? 0x77bbff, el.alpha * 0.4);
        gfx.beginPath();
        gfx.moveTo(el.x < el.w ? el.x + el.w : el.x, sy);
        gfx.lineTo(el.x < el.w ? el.x + el.w * 0.7 : el.x + el.w * 0.3, sy + el.h);
        gfx.closePath();
        gfx.strokePath();
      }
    },
  };
}

function makeVerdantMonolith(): EnvironmentConfig {
  return {
    bgColor: "#041a08",
    starTint: 0x88ffaa,
    keepStars: false,
    fogColor: 0x0a2810,
    fogAlpha: 0.25,
    propKeys: [AssetKeys.Props.Vine, AssetKeys.Props.Debris, AssetKeys.Props.Wreckage],
    heroPropKey: AssetKeys.Props.Vine,
    propTint: 0x72df88,
    generateTerrain(viewW, worldH) {
      const rng = seededRandom(271);
      const els: TerrainElement[] = [];
      for (let y = 0; y < worldH; y += 60 + Math.floor(rng() * 80)) {
        const side = rng() > 0.5 ? 0 : 1;
        const w = 25 + rng() * 45;
        els.push({ worldY: y, x: side === 0 ? 0 : viewW - w, w, h: 60 + rng() * 100, variant: 0, parallax: 0.45, alpha: 0.5 + rng() * 0.25, color: 0x1a7030, color2: 0x44cc55, seed: rng() * 10000 });
      }
      for (let y = 0; y < worldH; y += 150 + Math.floor(rng() * 200)) {
        els.push({ worldY: y, x: 20 + rng() * (viewW - 40), w: 3 + rng() * 4, h: 3 + rng() * 4, variant: 1, parallax: 0.25, alpha: 0.6 + rng() * 0.3, color: rng() > 0.5 ? 0x44ff88 : 0x88ffcc, seed: rng() * 10000 });
      }
      for (let y = 0; y < worldH; y += 600 + Math.floor(rng() * 400)) {
        const cx = rng() > 0.5 ? viewW * 0.15 : viewW * 0.85;
        els.push({ worldY: y, x: cx, w: 40 + rng() * 60, h: 200 + rng() * 200, variant: 2, parallax: 0.1, alpha: 0.18 + rng() * 0.12, color: 0x0d3018, seed: rng() * 10000 });
      }
      for (let y = 0; y < worldH; y += 40 + Math.floor(rng() * 60)) {
        els.push({ worldY: y, x: rng() * viewW, w: 1.5 + rng() * 2, h: 1.5, variant: 3, parallax: 0.3 + rng() * 0.2, alpha: 0.3 + rng() * 0.25, color: 0x66ff99, seed: rng() * 10000 });
      }
      return els;
    },
    drawElement(gfx, el, sy, phase) {
      if (el.variant === 1) {
        const pulse = 0.6 + 0.4 * Math.sin(phase * 2 + el.seed);
        gfx.fillStyle(el.color, el.alpha * pulse);
        gfx.fillCircle(el.x, sy, el.w);
        gfx.fillStyle(el.color, el.alpha * pulse * 0.2);
        gfx.fillCircle(el.x, sy, el.w * 2.5);
      } else if (el.variant === 2) {
        gfx.fillStyle(el.color, el.alpha);
        const halfW = el.w / 2;
        for (let i = 0; i < 4; i++) {
          const t = i / 3;
          const bulge = Math.sin(t * Math.PI) * 0.3 + 0.7;
          gfx.fillEllipse(el.x, sy + t * el.h, halfW * bulge * 2, el.h / 3);
        }
      } else if (el.variant === 3) {
        const drift = Math.sin(phase + el.seed) * 3;
        gfx.fillStyle(el.color, el.alpha);
        gfx.fillCircle(el.x + drift, sy, el.w);
      } else {
        gfx.fillStyle(el.color, el.alpha);
        const isLeft = el.x < el.w + 5;
        const segments = 6;
        const segH = el.h / segments;
        for (let i = 0; i < segments; i++) {
          const curve = Math.sin(el.seed + i * 1.5) * 10;
          const sw = el.w * (0.6 + 0.4 * Math.sin(el.seed + i));
          const sx = isLeft ? el.x + curve : el.x + el.w - sw + curve;
          gfx.fillRect(sx, sy + i * segH, sw, segH + 1);
        }
        gfx.fillStyle(el.color2 ?? 0x44cc55, el.alpha * 0.7);
        const tipX = el.x + el.w * 0.5 + Math.sin(el.seed) * 5;
        gfx.fillCircle(tipX, sy + el.h, 4);
      }
    },
  };
}

function makeNebulaGraveyard(): EnvironmentConfig {
  return {
    bgColor: "#0c0618",
    starTint: 0xcc99ff,
    keepStars: true,
    fogColor: 0x200830,
    fogAlpha: 0.18,
    propKeys: [AssetKeys.Props.Wreckage, AssetKeys.Props.Debris, AssetKeys.Props.Cargo],
    heroPropKey: AssetKeys.Props.Wreckage,
    propTint: 0xb08cff,
    generateTerrain(viewW, worldH) {
      const rng = seededRandom(313);
      const els: TerrainElement[] = [];
      for (let y = 0; y < worldH; y += 400 + Math.floor(rng() * 300)) {
        const side = rng() > 0.5 ? 0 : 1;
        const w = 30 + rng() * 50;
        els.push({ worldY: y, x: side === 0 ? rng() * 20 : viewW - w - rng() * 20, w, h: 20 + rng() * 40, variant: 0, parallax: 0.4, alpha: 0.45 + rng() * 0.2, color: 0x3a2a40, color2: 0x554466, seed: rng() * 10000 });
      }
      for (let y = 0; y < worldH; y += 150 + Math.floor(rng() * 120)) {
        els.push({ worldY: y, x: rng() * viewW, w: 3 + rng() * 8, h: 3 + rng() * 8, variant: 1, parallax: 0.3 + rng() * 0.2, alpha: 0.3 + rng() * 0.2, color: 0x443355, seed: rng() * 10000 });
      }
      for (let y = 0; y < worldH; y += 500 + Math.floor(rng() * 400)) {
        els.push({ worldY: y, x: rng() * viewW, w: 80 + rng() * 120, h: 60 + rng() * 80, variant: 2, parallax: 0.1, alpha: 0.12 + rng() * 0.1, color: rng() > 0.5 ? 0x6633aa : 0x9944cc, seed: rng() * 10000 });
      }
      for (let y = 0; y < worldH; y += 350 + Math.floor(rng() * 250)) {
        const side = rng() > 0.5 ? 0 : 1;
        els.push({ worldY: y, x: side === 0 ? rng() * 30 : viewW - rng() * 30, w: 2, h: 2, variant: 3, parallax: 0.35, alpha: 0.7, color: 0xff6633, seed: rng() * 10000 });
      }
      return els;
    },
    drawElement(gfx, el, sy, phase) {
      if (el.variant === 1) {
        const angle = phase * 0.5 + el.seed;
        gfx.fillStyle(el.color, el.alpha);
        const ox = Math.cos(angle) * 2;
        const oy = Math.sin(angle) * 2;
        gfx.fillRect(el.x + ox, sy + oy, el.w, el.h);
      } else if (el.variant === 2) {
        gfx.fillStyle(el.color, el.alpha);
        for (let i = 0; i < 5; i++) {
          const ox = Math.sin(el.seed + i * 1.7) * el.w * 0.3;
          const oy = Math.cos(el.seed + i * 2.1) * el.h * 0.3;
          const r = (el.w + el.h) * 0.2 + Math.sin(el.seed + i) * 10;
          gfx.fillCircle(el.x + ox, sy + oy, r);
        }
      } else if (el.variant === 3) {
        const flicker = Math.sin(phase * 4 + el.seed) > 0 ? 1 : 0.15;
        gfx.fillStyle(el.color, el.alpha * flicker);
        gfx.fillCircle(el.x, sy, el.w);
      } else {
        gfx.fillStyle(el.color, el.alpha);
        gfx.fillRect(el.x, sy, el.w, el.h);
        gfx.fillStyle(0x1a0a20, el.alpha * 0.8);
        gfx.fillRect(el.x + el.w * 0.2, sy + el.h * 0.3, el.w * 0.15, el.h * 0.4);
        gfx.fillRect(el.x + el.w * 0.6, sy + el.h * 0.1, el.w * 0.1, el.h * 0.5);
        gfx.fillStyle(el.color2 ?? el.color, el.alpha * 0.5);
        gfx.fillRect(el.x, sy, el.w, 2);
      }
    },
  };
}

function makeMagmaHive(): EnvironmentConfig {
  return {
    bgColor: "#1a0808",
    starTint: 0xff9966,
    keepStars: false,
    fogColor: 0x301008,
    fogAlpha: 0.28,
    propKeys: [AssetKeys.Props.LavaVent, AssetKeys.Props.Debris, AssetKeys.Props.Wreckage],
    heroPropKey: AssetKeys.Props.LavaVent,
    propTint: 0xff8a48,
    generateTerrain(viewW, worldH) {
      const rng = seededRandom(439);
      const els: TerrainElement[] = [];
      for (let y = 0; y < worldH; y += 90 + Math.floor(rng() * 80)) {
        const leftW = 40 + rng() * 70;
        const rightW = 40 + rng() * 70;
        const h = 60 + rng() * 80;
        els.push({ worldY: y, x: 0, w: leftW, h, variant: 0, parallax: 0.5, alpha: 0.6 + rng() * 0.25, color: 0x4a2010, color2: 0x6a3515, seed: rng() * 10000 });
        els.push({ worldY: y + rng() * 40, x: viewW - rightW, w: rightW, h, variant: 0, parallax: 0.5, alpha: 0.6 + rng() * 0.25, color: 0x4a2010, color2: 0x6a3515, seed: rng() * 10000 });
      }
      for (let y = 0; y < worldH; y += 300 + Math.floor(rng() * 250)) {
        const w = viewW * (0.3 + rng() * 0.4);
        const startX = rng() * (viewW - w);
        els.push({ worldY: y, x: startX, w, h: 4 + rng() * 6, variant: 1, parallax: 0.2, alpha: 0.55 + rng() * 0.3, color: 0xff5500, color2: 0xffbb33, seed: rng() * 10000 });
      }
      for (let y = 0; y < worldH; y += 30 + Math.floor(rng() * 50)) {
        els.push({ worldY: y, x: rng() * viewW, w: 1.5 + rng() * 2, h: 1.5, variant: 2, parallax: 0.35 + rng() * 0.2, alpha: 0.5 + rng() * 0.4, color: rng() > 0.4 ? 0xff6622 : 0xffaa44, seed: rng() * 10000 });
      }
      for (let y = 0; y < worldH; y += 400 + Math.floor(rng() * 300)) {
        const side = rng() > 0.5 ? 0 : 1;
        els.push({ worldY: y, x: side === 0 ? rng() * 30 : viewW - rng() * 30, w: 2, h: 30 + rng() * 50, variant: 3, parallax: 0.45, alpha: 0.7 + rng() * 0.3, color: 0xff3300, seed: rng() * 10000 });
      }
      return els;
    },
    drawElement(gfx, el, sy, phase) {
      if (el.variant === 1) {
        const pulse = 0.7 + 0.3 * Math.sin(phase * 1.5 + el.seed);
        gfx.fillStyle(el.color, el.alpha * pulse);
        gfx.fillRect(el.x, sy, el.w, el.h);
        gfx.fillStyle(el.color2 ?? 0xffbb33, el.alpha * pulse * 0.5);
        gfx.fillRect(el.x + 2, sy + 1, el.w - 4, el.h - 2);
      } else if (el.variant === 2) {
        const drift = Math.sin(phase * 2 + el.seed) * 4;
        const flicker = 0.5 + 0.5 * Math.sin(phase * 5 + el.seed * 3);
        gfx.fillStyle(el.color, el.alpha * flicker);
        gfx.fillCircle(el.x + drift, sy, el.w);
      } else if (el.variant === 3) {
        const pulse = 0.6 + 0.4 * Math.sin(phase * 1.2 + el.seed);
        gfx.lineStyle(2, el.color, el.alpha * pulse);
        gfx.beginPath();
        gfx.moveTo(el.x, sy);
        for (let i = 1; i <= 4; i++) {
          gfx.lineTo(el.x + Math.sin(el.seed + i * 2) * 6, sy + (i / 4) * el.h);
        }
        gfx.strokePath();
      } else {
        gfx.fillStyle(el.color, el.alpha);
        const segH = el.h / 4;
        for (let i = 0; i < 4; i++) {
          const jitter = Math.sin(el.seed + i * 1.8) * 6;
          const sw = el.w + jitter;
          const isLeft = el.x < el.w + 5;
          const sx = isLeft ? el.x : el.x + el.w - sw;
          gfx.fillRect(sx, sy + i * segH, sw, segH + 1);
        }
        gfx.fillStyle(el.color2 ?? el.color, el.alpha * 0.4);
        const isLeft = el.x < el.w + 5;
        gfx.fillRect(isLeft ? el.x + el.w - 3 : el.x, sy, 3, el.h);
      }
    },
  };
}

function makeCitadelRun(): EnvironmentConfig {
  return {
    bgColor: "#0c0410",
    starTint: 0xffaa88,
    keepStars: true,
    fogColor: 0x180c10,
    fogAlpha: 0.15,
    propKeys: [AssetKeys.Props.LaserGate, AssetKeys.Props.Wreckage, AssetKeys.Props.Cargo, AssetKeys.Props.Debris],
    heroPropKey: AssetKeys.Props.LaserGate,
    propTint: 0xff8f74,
    generateTerrain(viewW, worldH) {
      const rng = seededRandom(557);
      const els: TerrainElement[] = [];
      for (let y = 0; y < worldH; y += 90 + Math.floor(rng() * 80)) {
        const leftW = 40 + rng() * 70;
        const rightW = 40 + rng() * 70;
        const h = 80 + rng() * 40;
        els.push({ worldY: y, x: 0, w: leftW, h, variant: 0, parallax: 0.45, alpha: 0.5 + rng() * 0.25, color: 0x3a2040, color2: 0x5a3060, seed: rng() * 10000 });
        els.push({ worldY: y, x: viewW - rightW, w: rightW, h, variant: 0, parallax: 0.45, alpha: 0.5 + rng() * 0.25, color: 0x3a2040, color2: 0x5a3060, seed: rng() * 10000 });
      }
      for (let y = 0; y < worldH; y += 500 + Math.floor(rng() * 400)) {
        const side = rng() > 0.5 ? 0 : 1;
        els.push({ worldY: y, x: side === 0 ? 10 + rng() * 15 : viewW - 15 - rng() * 10, w: 2, h: 100 + rng() * 150, variant: 1, parallax: 0.4, alpha: 0.65 + rng() * 0.3, color: 0xff6644, color2: 0xffaa88, seed: rng() * 10000 });
      }
      for (let y = 0; y < worldH; y += 700 + Math.floor(rng() * 500)) {
        const side = rng() > 0.5 ? 0 : 1;
        const w = 30 + rng() * 40;
        els.push({ worldY: y, x: side === 0 ? 0 : viewW - w, w, h: 12 + rng() * 8, variant: 2, parallax: 0.4, alpha: 0.55 + rng() * 0.2, color: 0x3a2030, color2: 0xff4444, seed: rng() * 10000 });
      }
      for (let y = 0; y < worldH; y += 250 + Math.floor(rng() * 200)) {
        const side = rng() > 0.5 ? 0 : 1;
        const w = 60 + rng() * 80;
        els.push({ worldY: y, x: side === 0 ? 0 : viewW - w, w, h: 100 + rng() * 80, variant: 3, parallax: 0.15, alpha: 0.15 + rng() * 0.1, color: 0x1a0c1a, seed: rng() * 10000 });
      }
      return els;
    },
    drawElement(gfx, el, sy, phase) {
      if (el.variant === 1) {
        const pulse = 0.6 + 0.4 * Math.sin(phase * 2 + el.seed);
        gfx.lineStyle(2, el.color, el.alpha * pulse);
        gfx.beginPath();
        gfx.moveTo(el.x, sy);
        gfx.lineTo(el.x, sy + el.h);
        gfx.strokePath();
        const flowY = (phase * 40 + el.seed * 100) % el.h;
        gfx.fillStyle(el.color2 ?? el.color, el.alpha * pulse);
        gfx.fillCircle(el.x, sy + flowY, 3);
      } else if (el.variant === 2) {
        gfx.fillStyle(el.color, el.alpha);
        gfx.fillRect(el.x, sy, el.w, el.h);
        const blink = Math.sin(phase * 3 + el.seed) > 0 ? 0.8 : 0.2;
        gfx.fillStyle(el.color2 ?? 0xff4444, el.alpha * blink);
        gfx.fillCircle(el.x + el.w * 0.5, sy + el.h * 0.5, 2);
      } else if (el.variant === 3) {
        gfx.fillStyle(el.color, el.alpha);
        gfx.fillRect(el.x, sy, el.w, el.h);
        gfx.fillStyle(0x0a0510, el.alpha * 0.5);
        for (let ly = 0; ly < el.h; ly += 25) {
          gfx.fillRect(el.x, sy + ly, el.w, 1);
        }
        for (let lx = 0; lx < el.w; lx += 20) {
          gfx.fillRect(el.x + lx, sy, 1, el.h);
        }
      } else {
        gfx.fillStyle(el.color, el.alpha);
        gfx.fillRect(el.x, sy, el.w, el.h);
        gfx.fillStyle(el.color2 ?? el.color, el.alpha * 0.4);
        const isLeft = el.x < el.w + 5;
        const edgeX = isLeft ? el.x + el.w - 2 : el.x;
        gfx.fillRect(edgeX, sy, 2, el.h);
        gfx.fillStyle(0x100810, el.alpha * 0.6);
        gfx.fillRect(el.x, sy + el.h - 1, el.w, 1);
      }
    },
  };
}

const ENVIRONMENT_CONFIGS: Record<string, () => EnvironmentConfig> = {
  border_orbit: makeBorderOrbit,
  glass_canyon: makeGlassCanyon,
  verdant_monolith: makeVerdantMonolith,
  nebula_graveyard: makeNebulaGraveyard,
  magma_hive: makeMagmaHive,
  citadel_run: makeCitadelRun,
};

const BANDS = [
  { min: 0, max: 0.12, depth: DEPTH.STARFIELD_NEAR + 1 },
  { min: 0.12, max: 0.22, depth: DEPTH.STARFIELD_NEAR + 2 },
  { min: 0.22, max: 0.35, depth: DEPTH.STARFIELD_NEAR + 3 },
  { min: 0.35, max: 0.5, depth: DEPTH.STARFIELD_NEAR + 4 },
  { min: 0.5, max: 1.0, depth: DEPTH.STARFIELD_NEAR + 5 },
] as const;

export class EnvironmentRenderer {
  private config: EnvironmentConfig;
  private elements: TerrainElement[] = [];
  private decorativeProps: DecorativeProp[] = [];
  private gfxLayers: Phaser.GameObjects.Graphics[] = [];
  private fogOverlay: Phaser.GameObjects.Graphics | null = null;
  private ambientGfx: Phaser.GameObjects.Graphics | null = null;
  private ambientParticles: AmbientParticle[] = [];
  private ambientConfig: AmbientConfig;
  private missionId: string;

  constructor(private scene: Phaser.Scene, missionId: string) {
    const factory = ENVIRONMENT_CONFIGS[missionId] ?? ENVIRONMENT_CONFIGS.border_orbit;
    this.config = factory();
    this.missionId = missionId;
    this.ambientConfig = AMBIENT_CONFIGS[missionId] ?? AMBIENT_CONFIGS.border_orbit;
  }

  get bgColor(): string {
    return this.config.bgColor;
  }

  get starTint(): number {
    return this.config.starTint;
  }

  get keepStars(): boolean {
    return this.config.keepStars;
  }

  create() {
    const viewW = this.scene.scale.width;
    this.elements = this.config.generateTerrain(viewW, CORRIDOR_HEIGHT);

    for (const band of BANDS) {
      const gfx = this.scene.add.graphics();
      gfx.setScrollFactor(0);
      gfx.setDepth(band.depth);
      this.gfxLayers.push(gfx);
    }

    if (this.config.fogColor !== undefined) {
      this.fogOverlay = this.scene.add.graphics();
      this.fogOverlay.setScrollFactor(0);
      this.fogOverlay.setDepth(DEPTH.STARFIELD_NEAR + 1);
    }

    this.decorativeProps = this.buildDecorativeProps(viewW, CORRIDOR_HEIGHT);

    // Ambient biome particles
    this.ambientGfx = this.scene.add.graphics();
    this.ambientGfx.setScrollFactor(0);
    this.ambientGfx.setDepth(DEPTH.STARFIELD_NEAR + 3);
    if (this.ambientConfig.glow) {
      this.ambientGfx.setBlendMode(Phaser.BlendModes.ADD);
    }
    const h = this.scene.scale.height;
    for (let i = 0; i < this.ambientConfig.count; i++) {
      this.ambientParticles.push({
        x: Math.random() * viewW,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * this.ambientConfig.speedX,
        vy: this.ambientConfig.speedY * (0.5 + Math.random() * 0.5),
        size: this.ambientConfig.sizeMin + Math.random() * (this.ambientConfig.sizeMax - this.ambientConfig.sizeMin),
        color: this.ambientConfig.colors[Math.floor(Math.random() * this.ambientConfig.colors.length)],
        alpha: 0.2 + Math.random() * 0.5,
        phase: Math.random() * Math.PI * 2,
        life: 0,
      });
    }
  }

  update(time: number) {
    const cam = this.scene.cameras.main;
    const viewH = cam.height;
    const viewW = cam.width;
    const camY = cam.scrollY;
    const phase = time / 1000;

    for (const gfx of this.gfxLayers) {
      gfx.clear();
    }

    if (this.fogOverlay && this.config.fogColor !== undefined) {
      this.fogOverlay.clear();
      this.fogOverlay.fillStyle(this.config.fogColor, this.config.fogAlpha ?? 0.1);
      this.fogOverlay.fillRect(0, 0, viewW, viewH);
    }

    const margin = 220;
    for (const el of this.elements) {
      const screenY = el.worldY - camY * el.parallax;
      if (screenY + el.h < -margin || screenY > viewH + margin) {
        continue;
      }

      let layerIdx = BANDS.length - 1;
      for (let i = 0; i < BANDS.length; i++) {
        if (el.parallax >= BANDS[i].min && el.parallax < BANDS[i].max) {
          layerIdx = i;
          break;
        }
      }

      this.config.drawElement(this.gfxLayers[layerIdx], el, screenY, phase);
    }

    // Render ambient biome particles
    if (this.ambientGfx) {
      this.ambientGfx.clear();
      for (const p of this.ambientParticles) {
        const drift = Math.sin(phase * this.ambientConfig.drift + p.phase) * 15;
        p.x += p.vx * 0.016;
        p.y += p.vy * 0.016;
        // Wrap around screen edges
        if (p.y < -10) p.y = viewH + 10;
        if (p.y > viewH + 10) p.y = -10;
        if (p.x < -10) p.x = viewW + 10;
        if (p.x > viewW + 10) p.x = -10;
        const twinkle = 0.5 + 0.5 * Math.sin(phase * 2.5 + p.phase);
        this.ambientGfx.fillStyle(p.color, p.alpha * twinkle);
        this.ambientGfx.fillCircle(p.x + drift, p.y, p.size);
        // Add soft glow ring for glowing biomes
        if (this.ambientConfig.glow && p.size > 1.5) {
          this.ambientGfx.fillStyle(p.color, p.alpha * twinkle * 0.2);
          this.ambientGfx.fillCircle(p.x + drift, p.y, p.size * 2.5);
        }
      }
    }

    for (const prop of this.decorativeProps) {
      const y = prop.worldY - camY * prop.parallax;
      const x = prop.x + Math.sin(phase * 0.5 + prop.worldY * 0.0008) * prop.drift;
      const visible = y > -260 && y < viewH + 260;
      prop.display?.setVisible(visible);
      if (!visible || !prop.display) {
        continue;
      }

      prop.display.setPosition(x, y);
      prop.display.setRotation(prop.rotation + Math.sin(phase * 0.3 + prop.worldY * 0.0004) * 0.03);
      prop.display.setAlpha(prop.alpha * (prop.hero ? 1 : 0.75 + 0.25 * Math.sin(phase * 0.6 + prop.worldY * 0.001)));

      if (prop.display instanceof Phaser.GameObjects.Image) {
        prop.display.setScale(prop.scale);
      } else {
        prop.display.setSize(prop.width * prop.scale, prop.height * prop.scale);
      }
    }
  }

  destroy() {
    for (const gfx of this.gfxLayers) {
      gfx.destroy();
    }
    this.fogOverlay?.destroy();
    this.ambientGfx?.destroy();
    for (const prop of this.decorativeProps) {
      prop.display?.destroy();
    }
    this.gfxLayers = [];
    this.elements = [];
    this.decorativeProps = [];
    this.ambientParticles = [];
  }

  private buildDecorativeProps(viewW: number, worldH: number): DecorativeProp[] {
    const rng = seededRandom(viewW + worldH + this.config.propTint);
    const props: DecorativeProp[] = [];
    const step = 760;

    for (let y = 500; y < worldH - 800; y += step) {
      const edge = rng() > 0.5 ? 0.12 : 0.88;
      const key = this.config.propKeys[Math.floor(rng() * this.config.propKeys.length)];
      props.push(this.createProp({
        worldY: y + rng() * 220,
        x: viewW * edge + (rng() - 0.5) * 70,
        parallax: 0.4 + rng() * 0.3,
        alpha: 0.25 + rng() * 0.25,
        scale: 0.7 + rng() * 0.5,
        rotation: Phaser.Math.FloatBetween(-0.25, 0.25),
        tint: this.config.propTint,
        width: 80 + rng() * 80,
        height: 90 + rng() * 120,
        drift: 4 + rng() * 8,
        key,
      }));
    }

    for (let y = 1200; y < worldH - 1800; y += 3200) {
      props.push(this.createProp({
        worldY: y + rng() * 400,
        x: viewW * (0.2 + rng() * 0.6),
        parallax: 0.12 + rng() * 0.08,
        alpha: 0.14 + rng() * 0.08,
        scale: 1.7 + rng() * 1.1,
        rotation: Phaser.Math.FloatBetween(-0.2, 0.2),
        tint: this.config.propTint,
        width: 200 + rng() * 120,
        height: 180 + rng() * 140,
        drift: 10 + rng() * 10,
        key: this.config.heroPropKey,
        hero: true,
      }));
    }

    return props;
  }

  private createProp(prop: DecorativeProp): DecorativeProp {
    if (prop.key && this.scene.textures.exists(prop.key)) {
      const img = this.scene.add.image(prop.x, -1000, prop.key)
        .setDepth(prop.hero ? DEPTH.STARFIELD_NEAR + 2 : DEPTH.STARFIELD_NEAR + 5)
        .setScrollFactor(0)
        .setAlpha(prop.alpha)
        .setTint(prop.tint)
        .setBlendMode(prop.hero ? Phaser.BlendModes.NORMAL : Phaser.BlendModes.SCREEN);
      prop.display = img;
      return prop;
    }

    const fallback = this.scene.add.rectangle(prop.x, -1000, prop.width, prop.height, prop.tint, prop.alpha)
      .setDepth(prop.hero ? DEPTH.STARFIELD_NEAR + 2 : DEPTH.STARFIELD_NEAR + 5)
      .setScrollFactor(0);
    prop.display = fallback;
    return prop;
  }
}
