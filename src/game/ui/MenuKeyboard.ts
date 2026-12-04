import Phaser from "phaser";
import { UI_COLORS } from "../config/constants";

export interface MenuKeyboardItem {
  readonly label: string;
  readonly onActivate: () => void;
  /** Text object created by the scene (updated on highlight). */
  text: Phaser.GameObjects.Text;
  /** Optional selection indicator beside the item. */
  indicator?: Phaser.GameObjects.Rectangle;
}

export interface MenuKeyboardBindings {
  readonly items: MenuKeyboardItem[];
  readonly onBack?: () => void;
  readonly baseColor?: string;
}

/**
 * Vertical menu navigation: Up/Down highlight, Enter activate, Esc back.
 * Call `unbind` before rebuilding menu items.
 */
export class MenuKeyboard {
  private selectedIndex = 0;
  private keyHandlers: Array<{ event: string; fn: () => void }> = [];

  bind(scene: Phaser.Scene, bindings: MenuKeyboardBindings) {
    this.unbind(scene);
    const { items, onBack, baseColor = UI_COLORS.WHITE } = bindings;
    if (!items.length) return;

    this.selectedIndex = 0;
    this.applyHighlight(items, baseColor);

    const kb = scene.input.keyboard;
    if (!kb) return;

    const add = (event: string, fn: () => void) => {
      const wrapped = () => fn();
      kb.on(event, wrapped);
      this.keyHandlers.push({ event, fn: wrapped });
    };

    add("keydown-UP", () => {
      this.selectedIndex = (this.selectedIndex - 1 + items.length) % items.length;
      this.applyHighlight(items, baseColor);
    });

    add("keydown-DOWN", () => {
      this.selectedIndex = (this.selectedIndex + 1) % items.length;
      this.applyHighlight(items, baseColor);
    });

    add("keydown-ENTER", () => {
      items[this.selectedIndex]?.onActivate();
    });

    if (onBack) {
      add("keydown-ESC", onBack);
    }
  }

  private applyHighlight(items: MenuKeyboardItem[], baseColor: string) {
    items.forEach((item, i) => {
      const active = i === this.selectedIndex;
      item.text.setColor(active ? UI_COLORS.TEAL_BRIGHT : baseColor);
      item.text.setScale(active ? 1.04 : 1);
      if (item.indicator) {
        item.indicator.setAlpha(active ? 0.9 : 0);
      }
    });
  }

  unbind(scene: Phaser.Scene) {
    const kb = scene.input.keyboard;
    if (kb) {
      for (const { event, fn } of this.keyHandlers) {
        kb.off(event, fn);
      }
    }
    this.keyHandlers = [];
  }
}
