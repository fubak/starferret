import Phaser from "phaser";
import { gameConfig } from "./game/config/gameConfig";

const game = new Phaser.Game(gameConfig);
// Expose for E2E / debugging (Playwright can reach via page.evaluate)
(window as any).__SF_GAME = game;
