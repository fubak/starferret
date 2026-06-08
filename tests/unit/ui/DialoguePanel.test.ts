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
        off: vi.fn(),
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

  it("advances dialogue lines on pointerup and hides when reaching the end", () => {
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
    let registeredCallback: any = null;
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
        off: vi.fn(),
        once: vi.fn().mockImplementation((event, callback) => {
          if (event === "pointerup") {
            registeredCallback = callback;
          }
        }),
      },
    };

    const panel = new DialoguePanel(mockScene as any);

    const lines: DialogueLine[] = [
      { speakerId: "ops", text: "Line 1" },
      { speakerId: "sable", text: "Line 2" }
    ];

    panel.show(lines);

    expect(panel.visible).toBe(true);
    expect(mockSpeakerText.setText).toHaveBeenCalledWith("OPS:");
    expect(mockBodyText.setText).toHaveBeenCalledWith("Line 1");
    expect(mockScene.input.once).toHaveBeenCalledWith("pointerup", expect.any(Function));

    // Now, advance to next line
    const firstCallback = registeredCallback;
    expect(firstCallback).not.toBeNull();
    registeredCallback = null;

    // Reset mocks for text setting verification
    mockSpeakerText.setText.mockClear();
    mockBodyText.setText.mockClear();
    mockScene.input.once.mockClear();

    firstCallback!();

    expect(mockSpeakerText.setText).toHaveBeenCalledWith("SABLE:");
    expect(mockBodyText.setText).toHaveBeenCalledWith("Line 2");
    expect(mockScene.input.once).toHaveBeenCalledWith("pointerup", expect.any(Function));

    // Now, advance past the end
    const secondCallback = registeredCallback;
    expect(secondCallback).not.toBeNull();
    registeredCallback = null;

    secondCallback!();

    expect(panel.visible).toBe(false);
    expect(mockScene.input.off).toHaveBeenCalledWith("pointerup");
  });

  it("show() calls scene.input.off('pointerup') to prevent dangling listeners", () => {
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
        off: vi.fn(),
        once: vi.fn(),
      },
    };

    const panel = new DialoguePanel(mockScene as any);

    const lines: DialogueLine[] = [
      { speakerId: "ops", text: "Line 1" }
    ];

    panel.show(lines);

    expect(mockScene.input.off).toHaveBeenCalledWith("pointerup");
    expect(mockScene.input.once).toHaveBeenCalledWith("pointerup", expect.any(Function));
  });

  it("show([]) does not register pointerup listener and panel.visible remains false", () => {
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
        off: vi.fn(),
        once: vi.fn(),
      },
    };

    const panel = new DialoguePanel(mockScene as any);
    panel.show([]);

    expect(panel.visible).toBe(false);
    expect(mockScene.input.once).not.toHaveBeenCalled();
    expect(mockScene.input.off).toHaveBeenCalledWith("pointerup");
  });

  it("show(lines) sets speakerText to empty string if speakerId is omitted", () => {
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
        off: vi.fn(),
        once: vi.fn(),
      },
    };

    const panel = new DialoguePanel(mockScene as any);
    
    const lines: DialogueLine[] = [
      { text: "Narrator text without speaker" }
    ];

    panel.show(lines);

    expect(panel.visible).toBe(true);
    expect(mockSpeakerText.setText).toHaveBeenCalledWith("");
    expect(mockBodyText.setText).toHaveBeenCalledWith("Narrator text without speaker");
  });
});
