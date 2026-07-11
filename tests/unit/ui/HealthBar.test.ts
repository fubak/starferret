import { describe, expect, it, vi, beforeEach } from "vitest";
import Phaser from "phaser";
import { HealthBar } from "../../../src/game/ui/HealthBar";

vi.mock("phaser", () => ({
  default: {
    GameObjects: {
      Container: class {
        add = vi.fn();
        setScrollFactor = vi.fn();
        setDepth = vi.fn();
      },
    },
  },
}));

describe("HealthBar", () => {
  let mockGraphics: {
    clear: ReturnType<typeof vi.fn>;
    fillStyle: ReturnType<typeof vi.fn>;
    fillRect: ReturnType<typeof vi.fn>;
  };
  let fillRectCalls: Array<{ x: number; y: number; w: number; h: number }>;
  let mockScene: any;

  beforeEach(() => {
    fillRectCalls = [];
    mockGraphics = {
      clear: vi.fn(),
      fillStyle: vi.fn(),
      fillRect: vi.fn((x: number, y: number, w: number, h: number) => {
        fillRectCalls.push({ x, y, w, h });
      }),
    };
    const mockAdd = {
      graphics: vi.fn(() => mockGraphics),
      existing: vi.fn(),
    };
    mockScene = {
      add: mockAdd,
    };
  });

  it("renders correct fill widths for 50% hull and 50% shield on setValues (and ctor init)", () => {
    const bar = new HealthBar({
      scene: mockScene,
      x: 8,
      y: 254,
      width: 120,
      maxHull: 100,
      maxShield: 60,
    });

    // ctor calls setValues(100,60) => full bars
    expect(mockGraphics.clear).toHaveBeenCalled();
    // reset for explicit setValues test
    mockGraphics.clear.mockClear();
    fillRectCalls.length = 0;

    bar.setValues(50, 30);

    // 4 fillRect calls per setValues: hull-bg, hull-fill, shield-bg, shield-fill
    const rects = fillRectCalls.slice(-4);
    expect(rects[0]).toEqual({ x: 0, y: 0, w: 120, h: 6 }); // hull bg
    expect(rects[1]).toEqual({ x: 0, y: 0, w: 60, h: 6 }); // 50/100 * 120
    expect(rects[2]).toEqual({ x: 0, y: 8, w: 120, h: 4 }); // shield bg
    expect(rects[3]).toEqual({ x: 0, y: 8, w: 60, h: 4 }); // 30/60 * 120 = 60
  });

  it("clamps negative values to zero width (no bar)", () => {
    const bar = new HealthBar({
      scene: mockScene,
      x: 8,
      y: 254,
      width: 120,
      maxHull: 100,
      maxShield: 60,
    });
    fillRectCalls.length = 0;
    mockGraphics.clear.mockClear();

    bar.setValues(-10, -5);

    const rects = fillRectCalls.slice(-4);
    expect(rects[1].w).toBe(0); // hull fill
    expect(rects[3].w).toBe(0); // shield fill
  });

  it("clamps values above max to full width (no overflow)", () => {
    const bar = new HealthBar({
      scene: mockScene,
      x: 8,
      y: 254,
      width: 120,
      maxHull: 100,
      maxShield: 60,
    });
    fillRectCalls.length = 0;
    mockGraphics.clear.mockClear();

    bar.setValues(150, 90);

    const rects = fillRectCalls.slice(-4);
    expect(rects[1].w).toBe(120); // hull fill clamped
    expect(rects[3].w).toBe(120); // shield fill clamped
  });

  it("renders zero width for exact zero hull and shield", () => {
    const bar = new HealthBar({
      scene: mockScene,
      x: 8,
      y: 254,
      width: 120,
      maxHull: 100,
      maxShield: 60,
    });
    fillRectCalls.length = 0;
    mockGraphics.clear.mockClear();

    bar.setValues(0, 0);

    const rects = fillRectCalls.slice(-4);
    expect(rects[1].w).toBe(0);
    expect(rects[3].w).toBe(0);
  });

  it("setMaxValues updates internal max and re-renders current values clamped to new max; subsequent setValues use new max", () => {
    const bar = new HealthBar({
      scene: mockScene,
      x: 8,
      y: 254,
      width: 120,
      maxHull: 100,
      maxShield: 60,
    });
    // initial ctor rendered full; set a mid value first
    fillRectCalls.length = 0;
    mockGraphics.clear.mockClear();
    bar.setValues(50, 30); // 50% hull, 50% shield
    // now bump max (e.g. upgrade), currents unchanged -> proportions halve
    fillRectCalls.length = 0;
    mockGraphics.clear.mockClear();
    bar.setMaxValues(200, 120);
    let rects = fillRectCalls.slice(-4);
    // 50/200 *120 = 30 ; 30/120 *120 = 30
    expect(rects[1].w).toBe(30); // hull fill
    expect(rects[3].w).toBe(30); // shield fill

    // setValues now uses the updated max for proportion calc
    fillRectCalls.length = 0;
    mockGraphics.clear.mockClear();
    bar.setValues(100, 60);
    rects = fillRectCalls.slice(-4);
    // 100/200 *120=60 ; 60/120*120=60
    expect(rects[1].w).toBe(60);
    expect(rects[3].w).toBe(60);
  });
});
