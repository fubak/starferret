import Phaser from "phaser";
import { GameSession } from "../systems/GameSession";

export class ResultsScene extends Phaser.Scene {
  constructor() {
    super("Results");
  }

  create() {
    const state = GameSession.get().getState();

    this.add.text(20, 20, "Mission Complete", { fontSize: "24px", color: "#f3c969" });
    this.add.text(20, 60, `Score: ${state.score}`, { fontSize: "16px", color: "#ffffff" });
    this.add.text(20, 82, `Rank: ${state.rank}`, { fontSize: "16px", color: "#4fe3d6" });
    this.add.text(20, 104, `Enemies Destroyed: ${state.enemiesKilled}`, { fontSize: "14px", color: "#cccccc" });
    this.add.text(20, 124, `Shots Fired: ${state.shotsFired}`, { fontSize: "14px", color: "#cccccc" });

    this.add
      .text(20, 170, "Return to Menu", { fontSize: "16px", color: "#ffffff" })
      .setInteractive()
      .on("pointerup", () => this.scene.start("MainMenu"));
  }
}
