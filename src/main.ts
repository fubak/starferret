import Phaser from "phaser";
import { gameConfig } from "./game/config/gameConfig";

// Destroy previous instance on Vite HMR to avoid double-boot issues
if ((window as any).__game) {
  (window as any).__game.destroy(true);
}

const game = new Phaser.Game(gameConfig);
(window as any).__game = game;
