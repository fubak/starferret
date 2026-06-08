import { describe, expect, it, vi } from "vitest";

vi.mock("phaser", () => {
  class Container {
    scene: any;
    x: number;
    y: number;
    visible = true;
    constructor(scene: any, x: number, y: number) {
      this.scene = scene;
      this.x = x;
      this.y = y;
    }
    add(items: any[]) { return this; }
    setScrollFactor(factor: number) { return this; }
    setDepth(depth: number) { return this; }
    setY(y: number) { this.y = y; return this; }
    setVisible(visible: boolean) { 
      this.visible = visible; 
      return this; 
    }
  }

  return {
    default: {
      GameObjects: {
        Container,
      },
    },
  };
});

import { DialoguePanel, DialogueLine } from "../../../src/game/ui/DialoguePanel";

describe("DialoguePanel", () => {
  it("show(lines) sets visible=true and displays first line text", () => {
    const mockRectangle = {
      setScrollFactor: vi.fn().mockReturnThis(),
    };
    const mockSpeakerText = {
      setText: vi.fn().mockReturnThis(),
    };
    const mockBodyText = {
      setText: vi.fn().mockReturnThis(),
    };

    let textCallCount = 0;
    const mockScene = {
      add: {
        rectangle: vi.fn().mockReturnValue(mockRectangle),
        text: vi.fn().mockImplementation(() => {
          textCallCount++;
          return textCallCount === 1 ? mockSpeakerText : mockBodyText;
        }),
        existing: vi.fn(),
      },
      input: {
        once: vi.fn(),
      },
    };

    const panel = new DialoguePanel(mockScene as any);
    
    // Initial state set in constructor should be invisible
    expect(panel.visible).toBe(false);

    const lines: DialogueLine[] = [
      { speakerId: "ops", text: "Captain Sable, enemy incoming fighters at vector 3." },
      { speakerId: "sable", text: "Copy that, locking torpedoes on the first wave." }
    ];

    panel.show(lines);

    expect(panel.visible).toBe(true);
    expect(mockSpeakerText.setText).toHaveBeenCalledWith("OPS:");
    expect(mockBodyText.setText).toHaveBeenCalledWith("Captain Sable, enemy incoming fighters at vector 3.");
    expect(mockScene.input.once).toHaveBeenCalledWith("pointerup", expect.any(Function));
  });
});
