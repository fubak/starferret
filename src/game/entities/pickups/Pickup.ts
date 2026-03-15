import Phaser from "phaser";
import { SPRITE_REF_WIDTH } from "../../config/constants";

export interface PickupSpec {
  id: string;
  kind: "hull" | "shield" | "boost" | "salvage" | "support" | "score";
  value: number;
  lifetimeMs: number;
}

export class Pickup extends Phaser.Physics.Arcade.Sprite {
  spec!: PickupSpec;
  expiresAt = 0;
  private baseY = 0;

  private uiScale = 1;

  constructor(scene: Phaser.Scene, x: number, y: number, key: string) {
    super(scene, x, y, key);
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setDepth(30);
    this.uiScale = Math.max(0.5, scene.scale.width / SPRITE_REF_WIDTH);
    this.setScale(this.uiScale);
  }

  initialize(spec: PickupSpec) {
    this.spec = spec;
    const pickupTextures: Record<string, string> = {
      hull: "pickup_hull",
      shield: "pickup_shield",
      boost: "pickup_boost",
      salvage: "pickup_salvage",
      support: "pickup_support",
      score: "pickup_score",
    };
    this.setTexture(pickupTextures[spec.kind] ?? "pickup_salvage");
    this.expiresAt = this.scene.time.now + spec.lifetimeMs;
    this.setActive(true).setVisible(true);
    (this.body as Phaser.Physics.Arcade.Body).enable = true;
  }

  update(now: number) {
    if (now >= this.expiresAt) {
      this.disableBody(true, true);
      return;
    }
    const pulse = this.uiScale * (1 + Math.sin(now * 0.006) * 0.1);
    this.setScale(pulse);
  }
}
