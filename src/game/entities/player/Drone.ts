import Phaser from "phaser";
import { DEPTH } from "../../config/constants";
import { gameplaySpriteScale } from "../../config/spriteScale";
import { DroneDefinition } from "../../utils/types";
import { ProjectileManager } from "../../systems/ProjectileManager";

/** Radius of the orbit circle around the owner. */
const ORBIT_RADIUS = 40;

/** Lerp factor for smoothly following the owner. */
const FOLLOW_LERP = 0.15;

/** Maximum range (px) at which the drone will engage a target. */
const ENGAGE_RANGE = 300;

/** Vertical bob amplitude (px). */
const BOB_AMPLITUDE = 3;

/** Vertical bob frequency (radians per ms). */
const BOB_FREQUENCY = 0.003;

/** Depth layer for drones — above enemies, below player. */
const DRONE_DEPTH = DEPTH.PLAYER - 1;

export class Drone extends Phaser.Physics.Arcade.Sprite {
  private readonly droneDef: DroneDefinition;
  private readonly owner: Phaser.GameObjects.Components.Transform;
  private readonly formationAngle: number;
  private lastFire = 0;

  /** Current smooth position targets (before bob). */
  private targetX: number;
  private targetY: number;

  constructor(
    scene: Phaser.Scene,
    owner: Phaser.GameObjects.Components.Transform,
    droneDef: DroneDefinition,
    formationIndex: number,
  ) {
    super(scene, owner.x, owner.y, droneDef.textureKey);
    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.droneDef = droneDef;
    this.owner = owner;

    // Formation angle: index 0 = left (-90 deg), index 1 = right (+90 deg), etc.
    this.formationAngle = formationIndex === 0
      ? -Math.PI / 2
      : formationIndex === 1
        ? Math.PI / 2
        : (Math.PI * 2 * formationIndex) / Math.max(1, formationIndex + 1);

    // Compute initial position from formation offset
    this.targetX = owner.x + Math.cos(this.formationAngle) * ORBIT_RADIUS;
    this.targetY = owner.y + Math.sin(this.formationAngle) * ORBIT_RADIUS;
    this.setPosition(this.targetX, this.targetY);

    // Scale sprite
    const spriteScale = gameplaySpriteScale(scene.scale.width) * 0.7;
    this.setScale(spriteScale);

    // Depth: below player, above enemies
    this.setDepth(DRONE_DEPTH);

    // Semi-transparent glow
    this.setAlpha(0.85);
    this.setBlendMode(Phaser.BlendModes.ADD);

    // Disable gravity if applicable
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
  }

  update(
    time: number,
    deltaMs: number,
    projectileManager: ProjectileManager,
    nearestEnemy?: Phaser.GameObjects.Components.Transform,
  ) {
    this.updatePosition(time, deltaMs);
    this.updateCombat(time, projectileManager, nearestEnemy);
  }

  private updatePosition(time: number, _deltaMs: number) {
    // Desired position: orbit offset relative to owner
    const desiredX = this.owner.x + Math.cos(this.formationAngle) * ORBIT_RADIUS + (this.droneDef.formationOffset?.x ?? 0);
    const desiredY = this.owner.y + Math.sin(this.formationAngle) * ORBIT_RADIUS + (this.droneDef.formationOffset?.y ?? 0);

    // Smooth follow with lerp
    this.targetX = Phaser.Math.Linear(this.targetX, desiredX, FOLLOW_LERP);
    this.targetY = Phaser.Math.Linear(this.targetY, desiredY, FOLLOW_LERP);

    // Subtle vertical bob animation
    const bob = Math.sin(time * BOB_FREQUENCY) * BOB_AMPLITUDE;

    this.setPosition(this.targetX, this.targetY + bob);

    // Face upward (same as player)
    this.setRotation(0);
  }

  private updateCombat(
    time: number,
    projectileManager: ProjectileManager,
    nearestEnemy?: Phaser.GameObjects.Components.Transform,
  ) {
    if (!nearestEnemy) {
      return;
    }

    const dx = nearestEnemy.x - this.x;
    const dy = nearestEnemy.y - this.y;
    const dist = Math.sqrt(dx * dx + dy * dy);

    if (dist <= ENGAGE_RANGE) {
      this.fireAtTarget(time, nearestEnemy, projectileManager);
    }
  }

  private fireAtTarget(
    time: number,
    target: Phaser.GameObjects.Components.Transform,
    projectileManager: ProjectileManager,
  ) {
    if (time - this.lastFire < this.droneDef.fireIntervalMs) {
      return;
    }
    this.lastFire = time;

    const dx = target.x - this.x;
    const dy = target.y - this.y;
    const angle = Math.atan2(dy, dx);

    const proj = projectileManager.fire({
      id: this.droneDef.projectileId,
      x: this.x,
      y: this.y,
      angle,
      damage: this.droneDef.damage,
      source: "player",
    });

    // Subtle tint on drone bolt
    if (proj) {
      proj.sprite.setTint(0x88ddff);
    }
  }
}
