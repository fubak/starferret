import { describe, expect, it, vi } from "vitest";
import { ResultsData, ResultsScene } from "../../../src/game/scenes/ResultsScene";

vi.stubGlobal("localStorage", {
  getItem: vi.fn(() => null),
  setItem: vi.fn(),
  removeItem: vi.fn(),
});

vi.mock("phaser", () => ({
  default: {
    Scene: class MockScene {
      scene = { settings: { data: {} as unknown }, start: vi.fn() };
      add: Record<string, ReturnType<typeof vi.fn>> = {};
    },
  },
}));

function chain() {
  const value: any = {
    setDisplaySize: vi.fn().mockReturnThis(),
    setTint: vi.fn().mockReturnThis(),
    setOrigin: vi.fn().mockReturnThis(),
    setStrokeStyle: vi.fn().mockReturnThis(),
    setInteractive: vi.fn().mockReturnThis(),
    on: vi.fn().mockReturnThis(),
  };
  return value;
}

describe("ResultsScene", () => {
  it("renders mission results and returns to the route map", () => {
    const data: ResultsData = {
      score: 12345,
      kills: 42,
      combo: 7,
      missionName: "BORDER ORBIT",
      missionId: "border_orbit",
      hardRoute: false,
      medal: false,
      nextMissions: ["glass_canyon"],
    };
    const scene = new ResultsScene() as any;
    const rendered: string[] = [];
    const pointerUps: Array<() => void> = [];
    scene.add = {
      image: vi.fn(() => chain()),
      text: vi.fn((_x: number, _y: number, content: string) => {
        rendered.push(content);
        return chain();
      }),
      rectangle: vi.fn(() => {
        const value = chain();
        value.on = vi.fn((event: string, callback: () => void) => {
          if (event === "pointerup") pointerUps.push(callback);
          return value;
        });
        return value;
      }),
    };
    scene.scene.settings.data = data;
    scene.scene.start = vi.fn();
    scene.game = { registry: { get: vi.fn(() => undefined) } };

    scene.create();

    expect(rendered).toContain("MISSION COMPLETE");
    expect(rendered).toContain("BORDER ORBIT");
    expect(rendered).toContain("042");
    expect(rendered).toContain("0012345");
    expect(rendered).toContain("×7");
    expect(rendered).toContain("RETURN TO ROUTE MAP");

    pointerUps[pointerUps.length - 1]?.();
    expect(scene.scene.start).toHaveBeenCalledWith("MainMenu");
  });
});
