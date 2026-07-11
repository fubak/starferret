import { describe, expect, it } from "vitest";
import { getWingPerformance, wingJustBroke } from "../../../src/game/rail/WingPerformance";

describe("wing performance", () => {
  it("keeps full handling and twin lasers while both wings are intact", () => {
    expect(getWingPerformance(100, 100)).toEqual({
      handling: 1,
      barrelOffsets: [-28, 28],
      rapidDamageMultiplier: 1,
    });
  });

  it("degrades smoothly according to the worse wing", () => {
    expect(getWingPerformance(50, 90).handling).toBeCloseTo(0.775);
    expect(getWingPerformance(0, 100).handling).toBe(0.55);
    expect(getWingPerformance(-20, 200).handling).toBe(0.55);
  });

  it("uses only the surviving barrel and reduced damage after a break", () => {
    expect(getWingPerformance(0, 80)).toMatchObject({ barrelOffsets: [28], rapidDamageMultiplier: 0.62 });
    expect(getWingPerformance(70, 0)).toMatchObject({ barrelOffsets: [-28], rapidDamageMultiplier: 0.62 });
  });

  it("retains an emergency emitter if both wings are destroyed", () => {
    expect(getWingPerformance(0, 0)).toMatchObject({ barrelOffsets: [0], rapidDamageMultiplier: 0.4 });
  });

  it("detects only the first transition to a broken wing", () => {
    expect(wingJustBroke(1, 0)).toBe(true);
    expect(wingJustBroke(0, 0)).toBe(false);
    expect(wingJustBroke(20, 10)).toBe(false);
  });
});
