import Phaser from "phaser";
import { DEPTH, SPRITE_REF_WIDTH } from "../../config/constants";

export interface PickupSpec {
  id: string;
  kind: "hull" | "shield" | "boost" | "salvage" | "support" | "score";
  value: number;
  lifetimeMs: number;
}

/** Tint colors per pickup kind — makes each type instantly recognizable. */
const PICKUP_TINTS: Record<string, number> = {
  hull: 0xff8888,
  shield: 0x88ccff,
  boost: 0xaaff88,
  salvage: 0xffdd88,
  support: 0xcc99ff,
  score: 0xffff88,
};

export class Pickup extends Phaser.Physics.Arcade.Sprite {
  spec!: PickupSpec;
  expiresAt = 0;

  private uiScale = 1;

  constructor(scene: Phaser.Scene, x: number, y: number, key: string) {
    super(scene, x, y, key);
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setDepth(DEPTH.GLOW_OVERLAY - 1);
    this.uiScale = Math.max(0.5, scene.scale.width / SPRITE_REF_WIDTH);
    this.setScale(this.uiScale);
    this.setBlendMode(Phaser.BlendModes.ADD);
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
    this.setTint(PICKUP_TINTS[spec.kind] ?? 0xffffff);
    this.expiresAt = this.scene.time.now + spec.lifetimeMs;
    this.setActive(true).setVisible(true);
    (this.body as Phaser.Physics.Arcade.Body).enable = true;
  }

  update(now: number) {
    if (now >= this.expiresAt) {
      this.disableBody(true, true);
      return;
    }
    // Stronger bob + pulse to draw the eye
    const pulse = this.uiScale * (1 + Math.sin(now * 0.006) * 0.18);
    this.setScale(pulse);

    // Expiry blink warning (last 1.5s)
    const timeLeft = this.expiresAt - now;
    if (timeLeft < 1500) {
      const blink = Math.sin(now * 0.02) > 0;
      this.setAlpha(blink ? 1 : 0.3);
    } else {
      this.setAlpha(1);
    }
  }
}
