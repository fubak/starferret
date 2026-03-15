import Phaser from "phaser";

export interface SafeZone {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export const getSafeZone = (scene: Phaser.Scene, margin = 24): SafeZone => {
  const width = scene.scale.width;
  const height = scene.scale.height;
  return {
    left: margin,
    top: margin,
    right: width - margin,
    bottom: height - margin,
  };
};

export const anchorTopLeft = (scene: Phaser.Scene, xOffset = 0, yOffset = 0, margin = 24) => {
  const safe = getSafeZone(scene, margin);
  return { x: safe.left + xOffset, y: safe.top + yOffset };
};

export const anchorTopRight = (scene: Phaser.Scene, xOffset = 0, yOffset = 0, margin = 24) => {
  const safe = getSafeZone(scene, margin);
  return { x: safe.right + xOffset, y: safe.top + yOffset };
};

export const anchorBottomCenter = (scene: Phaser.Scene, yOffset = 0, margin = 24) => {
  const safe = getSafeZone(scene, margin);
  return { x: scene.scale.width * 0.5, y: safe.bottom + yOffset };
};

export const attachResize = (scene: Phaser.Scene, onResize: () => void) => {
  scene.scale.on("resize", onResize);
  scene.events.once("shutdown", () => {
    scene.scale.off("resize", onResize);
  });
};
