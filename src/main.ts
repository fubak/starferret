import Phaser from "phaser";
import { gameConfig } from "./game/config/gameConfig";

const game = new Phaser.Game(gameConfig);

// Expose for debugging
(window as unknown as Record<string, unknown>).__game = game;
