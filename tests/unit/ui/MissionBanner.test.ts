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
});
