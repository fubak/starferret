import Phaser from "phaser";
import { AssetKeys } from "../config/assetKeys";
import { DEPTH } from "../config/constants";

export type PanelVariant = "main" | "options";

export interface PanelFrameOptions {
  x: number;
  y: number;
  width: number;
  height: number;
  variant?: PanelVariant;
  depth?: number;
  alpha?: number;
}

const TEXTURE_BY_VARIANT: Record<PanelVariant, string> = {
  main: AssetKeys.UI.PanelMain,
  options: AssetKeys.UI.PanelOptions,
};

/** Sci-fi panel: optional RD texture + glow, fill, accent lines. */
export function createPanelFrame(scene: Phaser.Scene, opts: PanelFrameOptions): Phaser.GameObjects.GameObject[] {
  const { x, y, width, height } = opts;
  const variant = opts.variant ?? "main";
  const d = opts.depth ?? DEPTH.MENU + 1;
  const alpha = opts.alpha ?? 0.9;
  const objects: Phaser.GameObjects.GameObject[] = [];

  const glow = scene.add.rectangle(x, y, width + 10, height + 10, 0x15314a, 0.08).setDepth(d);
  objects.push(glow);

  const textureKey = TEXTURE_BY_VARIANT[variant];
  if (scene.textures.exists(textureKey)) {
    const panelImg = scene.add
      .image(x, y, textureKey)
      .setDisplaySize(width, height)
      .setAlpha(alpha * 0.92)
      .setDepth(d);
    objects.push(panelImg);
  } else {
    const bg = scene.add
      .rectangle(x, y, width, height, 0x071018, alpha)
      .setStrokeStyle(1, 0x35506b, 0.65)
      .setDepth(d);
    objects.push(bg);
  }

  const top = scene.add.rectangle(x, y - height * 0.5 + 8, width - 24, 3, 0x6cd9ff, 0.55).setDepth(d);
  const bottom = scene.add.rectangle(x, y + height * 0.5 - 8, width - 24, 2, 0xf3c969, 0.22).setDepth(d);
  objects.push(top, bottom);

  return objects;
}
