import Phaser from "phaser";
import { DESIGN_HEIGHT, DESIGN_WIDTH } from "./constants";
import { clampDpr } from "../systems/GraphicsService";
import { BootScene } from "../scenes/BootScene";
import { PreloadScene } from "../scenes/PreloadScene";
import { MainMenuScene } from "../scenes/MainMenuScene";
import { BriefingScene } from "../scenes/BriefingScene";
import { GameplayScene } from "../scenes/GameplayScene";
import { PauseScene } from "../scenes/PauseScene";
import { ResultsScene } from "../scenes/ResultsScene";
import { UpgradeShopScene } from "../scenes/UpgradeShopScene";
import { CreditsScene } from "../scenes/CreditsScene";

const currentDpr = clampDpr(window.devicePixelRatio || 1);

export const gameConfig: Phaser.Types.Core.GameConfig = {
  type: Phaser.WEBGL,
  width: DESIGN_WIDTH,
  height: DESIGN_HEIGHT,
  parent: "game-container",
  backgroundColor: "#05070b",
  disableVisibilityChange: true,
  fps: {
    forceSetTimeOut: true,
  },
  pixelArt: false,
  antialias: true,
  roundPixels: false,
  resolution: currentDpr,
  scale: {
    mode: Phaser.Scale.RESIZE,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  physics: {
    default: "arcade",
    arcade: {
      debug: false,
      fixedStep: true,
      fps: 60,
    },
  },
  scene: [
    BootScene,
    PreloadScene,
    MainMenuScene,
    BriefingScene,
    GameplayScene,
    PauseScene,
    ResultsScene,
    UpgradeShopScene,
    CreditsScene,
  ],
};
