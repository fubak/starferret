import Phaser from "phaser";
import { BootScene } from "../scenes/BootScene";
import { PreloadScene } from "../scenes/PreloadScene";
import { MainMenuScene } from "../scenes/MainMenuScene";
import { BriefingScene } from "../scenes/BriefingScene";
import { GameplayScene } from "../scenes/GameplayScene";
import { PauseScene } from "../scenes/PauseScene";
import { ResultsScene } from "../scenes/ResultsScene";
import { CreditsScene } from "../scenes/CreditsScene";
import { HudScene } from "../scenes/HudScene";
import { BattleScene } from "../scenes/BattleScene";

export const gameConfig: Phaser.Types.Core.GameConfig = {
  // Canvas is deliberate: the rail renderer is 2D perspective projection and
  // Canvas avoids WebGL framebuffer failures on integrated/headless GPUs.
  type: Phaser.CANVAS,
  width: 960,
  height: 540,
  parent: "game-container",
  backgroundColor: "#05070b",
  pixelArt: true,
  antialias: false,
  roundPixels: true,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  physics: {
    default: "arcade",
    arcade: {
      debug: false,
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
    CreditsScene,
    HudScene,
    BattleScene,
  ],
};
