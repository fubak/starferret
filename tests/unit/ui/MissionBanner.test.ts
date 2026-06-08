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

import { MissionBanner } from "../../../src/game/ui/MissionBanner";

describe("MissionBanner", () => {
  it("show() calls scene.tweens.add with banner position animations", () => {
    const mockRectangle = {
      setScrollFactor: vi.fn().mockReturnThis(),
    };
    const mockText = {
      setOrigin: vi.fn().mockReturnThis(),
      setScrollFactor: vi.fn().mockReturnThis(),
      setText: vi.fn().mockReturnThis(),
    };
    const mockScene = {
      add: {
        rectangle: vi.fn().mockReturnValue(mockRectangle),
        text: vi.fn().mockReturnValue(mockText),
        existing: vi.fn(),
      },
      tweens: {
        killTweensOf: vi.fn(),
        add: vi.fn(),
      },
      time: {
        delayedCall: vi.fn(),
      },
    };

    const banner = new MissionBanner(mockScene as any);

    banner.show("Mission 1: Border Orbit");

    expect(mockText.setText).toHaveBeenCalledWith("Mission 1: Border Orbit");
    expect(mockScene.tweens.add).toHaveBeenCalledOnce();
    expect(mockScene.tweens.add).toHaveBeenCalledWith(
      expect.objectContaining({
        targets: banner,
        y: 24,
        duration: 300,
        ease: "Power2",
      })
    );
  });

  it("exercises the exit animation sequence via onComplete and delayedCall", () => {
    const mockRectangle = {
      setScrollFactor: vi.fn().mockReturnThis(),
    };
    const mockText = {
      setOrigin: vi.fn().mockReturnThis(),
      setScrollFactor: vi.fn().mockReturnThis(),
      setText: vi.fn().mockReturnThis(),
    };
    
    let tweenConfig: any = null;
    const mockScene = {
      add: {
        rectangle: vi.fn().mockReturnValue(mockRectangle),
        text: vi.fn().mockReturnValue(mockText),
        existing: vi.fn(),
      },
      tweens: {
        killTweensOf: vi.fn(),
        add: vi.fn().mockImplementation((config) => {
          tweenConfig = config;
        }),
      },
      time: {
        delayedCall: vi.fn(),
      },
    };

    const banner = new MissionBanner(mockScene as any);
    banner.show("Test Mission");

    expect(mockScene.tweens.add).toHaveBeenCalledOnce();
    expect(tweenConfig).not.toBeNull();
    expect(tweenConfig.onComplete).toBeTypeOf("function");

    // Call the onComplete callback of the first tween
    tweenConfig.onComplete();

    // Verify scene.time.delayedCall was called with 2000ms delay and a callback function
    expect(mockScene.time.delayedCall).toHaveBeenCalledWith(2000, expect.any(Function));

    // Reset the mock scene.tweens.add to see if a second tween is added
    mockScene.tweens.add.mockReset();
    let secondTweenConfig: any = null;
    mockScene.tweens.add.mockImplementation((config) => {
      secondTweenConfig = config;
    });

    // Capture the callback passed to delayedCall and invoke it
    const delayedCallback = mockScene.time.delayedCall.mock.calls[0][1];
    delayedCallback();

    // Verify that invoking the delayed call callback fires a second tween with y: -40
    expect(mockScene.tweens.add).toHaveBeenCalledOnce();
    expect(secondTweenConfig).not.toBeNull();
    expect(secondTweenConfig.targets).toBe(banner);
    expect(secondTweenConfig.y).toBe(-40);
    expect(secondTweenConfig.duration).toBe(300);
    expect(secondTweenConfig.ease).toBe("Power2");
  });

  it("show() calls scene.tweens.killTweensOf to cancel in-flight tweens", () => {
    const mockRectangle = {
      setScrollFactor: vi.fn().mockReturnThis(),
    };
    const mockText = {
      setOrigin: vi.fn().mockReturnThis(),
      setScrollFactor: vi.fn().mockReturnThis(),
      setText: vi.fn().mockReturnThis(),
    };
    const mockScene = {
      add: {
        rectangle: vi.fn().mockReturnValue(mockRectangle),
        text: vi.fn().mockReturnValue(mockText),
        existing: vi.fn(),
      },
      tweens: {
        killTweensOf: vi.fn(),
        add: vi.fn(),
      },
      time: {
        delayedCall: vi.fn(),
      },
    };

    const banner = new MissionBanner(mockScene as any);
    banner.show("Test Mission");

    expect(mockScene.tweens.killTweensOf).toHaveBeenCalledWith(banner);
  });
});
