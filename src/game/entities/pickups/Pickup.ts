import Phaser from "phaser";
import { DEPTH, SPEED_REF_WIDTH } from "../../config/constants";
import { gameplaySpriteScale } from "../../config/spriteScale";

export interface PickupSpec {
  id: string;
  kind: "hull" | "shield" | "boost" | "salvage" | "support" | "score" | "weapon";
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
  weapon: 0xff66aa,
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
    this.uiScale = gameplaySpriteScale(scene.scale.width);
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
      weapon: "pickup_weapon_up",
    };
    this.setTexture(pickupTextures[spec.kind] ?? "pickup_salvage");
    this.setTint(PICKUP_TINTS[spec.kind] ?? 0xffffff);
    this.expiresAt = this.scene.time.now + spec.lifetimeMs;
    this.setActive(true).setVisible(true);
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.enable = true;
    body.setAllowGravity(false);
    // Drift downward toward the player so pickups don't get stuck at the top
    const speedScale = Math.max(1, this.scene.scale.width / SPEED_REF_WIDTH);
    const fallSpeed = 40 * speedScale;
    body.setVelocity(
      Phaser.Math.Between(-15, 15) * speedScale, // slight horizontal drift
      fallSpeed,
    );
    body.setDrag(8 * speedScale, 0); // slow horizontal drift over time
  }

  update(now: number) {
    if (now >= this.expiresAt) {
      this.disableBody(true, true);
      return;
    }

    const isWeapon = this.spec.kind === "weapon";

    // Stronger bob + pulse to draw the eye; weapon pickups pulse faster & bigger
    const pulseSpeed = isWeapon ? 0.01 : 0.006;
    const pulseAmount = isWeapon ? 0.3 : 0.18;
    const pulse = this.uiScale * (1 + Math.sin(now * pulseSpeed) * pulseAmount);
    this.setScale(pulse);

    // Weapon pickups cycle through bright tints to stand out
    if (isWeapon) {
      const t = (now * 0.003) % 1;
      const r = Math.floor(255 * (0.8 + 0.2 * Math.sin(t * Math.PI * 2)));
      const g = Math.floor(255 * (0.4 + 0.3 * Math.sin(t * Math.PI * 2 + 2)));
      const b = Math.floor(255 * (0.7 + 0.3 * Math.sin(t * Math.PI * 2 + 4)));
      this.setTint(Phaser.Display.Color.GetColor(r, g, b));
    }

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
