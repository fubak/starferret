import Phaser from "phaser";
import { PauseMenu } from "../ui/PauseMenu";

export class PauseScene extends Phaser.Scene {
  constructor() {
    super("Pause");
  }

  create() {
    const menu = new PauseMenu(
      this,
      () => {
        this.scene.stop();
        this.scene.resume("Gameplay");
      },
      () => {
        this.scene.stop("Gameplay");
        this.scene.start("MainMenu");
      }
    );
    menu.open();

    this.input.keyboard?.once("keydown-ESC", () => {
      this.scene.stop();
      this.scene.resume("Gameplay");
    });
  }
}
