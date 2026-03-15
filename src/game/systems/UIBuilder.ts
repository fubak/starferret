import Phaser from "phaser";
import { HudSceneGraph, HudSnapshot } from "../ui/HudSceneGraph";

export class UIBuilder {
  private hud?: HudSceneGraph;

  constructor(private scene: Phaser.Scene) {}

  buildHUD() {
    if (!this.hud) {
      this.hud = new HudSceneGraph(this.scene);
    }
    return this.hud;
  }

  refreshHUD(snapshot: HudSnapshot) {
    this.hud?.refresh(snapshot);
  }
}
