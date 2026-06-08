import { describe, it, expect, vi } from "vitest";
import { ResultsScene, ResultsData } from "../../../src/game/scenes/ResultsScene";

vi.mock("phaser", () => ({
  default: {
    Scene: class MockScene {
      scene: { settings: { data: any }; start: ReturnType<typeof vi.fn> };
      add: { text: ReturnType<typeof vi.fn> };
      constructor() {
        this.scene = { settings: { data: {} }, start: vi.fn() };
        this.add = { text: vi.fn() } as any;
      }
    },
  },
}));

describe("ResultsScene", () => {
  it("create() reads score/kills/combo/missionName from scene.settings.data and the return button triggers scene.start('MainMenu')", () => {
    const data: ResultsData = { score: 12345, kills: 42, combo: 7, missionName: "Border Orbit" };

    const scene = new ResultsScene() as ResultsScene & {
      scene: { settings: { data: any }; start: ReturnType<typeof vi.fn> };
      add: { text: ReturnType<typeof vi.fn> };
    };

    // Capture pointerup handlers keyed by button text
    const pointerUpHandlers: Record<string, () => void> = {};
    const makeTextMock = (content: string) => {
      const t: any = {
        setOrigin: vi.fn().mockReturnThis(),
        setInteractive: vi.fn().mockReturnThis(),
        on: vi.fn((event: string, handler: () => void) => {
          if (event === "pointerup") {
            pointerUpHandlers[content] = handler;
          }
          return t;
        }),
      };
      return t;
    };

    scene.add.text = vi.fn((x: number, y: number, text: string) => makeTextMock(text));

    // Provide data via the same path the scene reads
    scene.scene.settings.data = data;
    const startSpy = vi.fn();
    scene.scene.start = startSpy;

    scene.create();

    // Verify create() used the injected data values in rendered text
    const calls = (scene.add.text as any).mock.calls;
    const renderedTexts = calls.map((c: any[]) => c[2]);

    expect(renderedTexts).toContain("12345");
    expect(renderedTexts).toContain("42");
    expect(renderedTexts).toContain("7x");
    expect(renderedTexts).toContain("Border Orbit");
    expect(renderedTexts).toContain("MISSION COMPLETE");

    // Button text is rendered
    expect(renderedTexts).toContain("[ RETURN TO MENU ]");

    // Trigger the pointerup handler and verify navigation
    const returnHandler = pointerUpHandlers["[ RETURN TO MENU ]"];
    expect(returnHandler).toBeDefined();
    returnHandler();

    expect(startSpy).toHaveBeenCalledWith("MainMenu");
  });
});
