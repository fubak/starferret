import Phaser from "phaser";
import { HealthBar } from "../ui/HealthBar";

export class HudScene extends Phaser.Scene {
  private healthBar!: HealthBar;

  constructor() {
    super("Hud");
  }

  create(): void {
    this.healthBar = new HealthBar({
      scene: this,
      x: 16,
      y: 508,
      width: 240,
      maxHull: 100,
      maxShield: 60,
    });
    this.game.events.on(
      "player-stats-update",
      (stats: { hull: number; shield: number; maxHull: number; maxShield: number }) => {
        this.healthBar.setMaxValues(stats.maxHull, stats.maxShield);
        this.healthBar.setValues(stats.hull, stats.shield);
      },
      this,
    );
  }

  shutdown(): void {
    this.game.events.off("player-stats-update", undefined, this);
    // @ts-expect-error - shutdown is a Phaser lifecycle hook present at runtime on Scene but not declared for super call in types
    super.shutdown();
  }
}
