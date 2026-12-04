import Phaser from "phaser";
import { PlayerShip } from "../entities/player/PlayerShip";
import { EnemyShip } from "../entities/enemies/EnemyShip";
import { Pickup } from "../entities/pickups/Pickup";
import { CombatSystem } from "./CombatSystem";
import { FXSystem } from "./FXSystem";

export interface CollisionCallbacks {
  readonly onEnemyKilled: (enemy: EnemyShip) => void;
  readonly onPickupCollected: (pickup: Pickup) => void;
}

export class CollisionSystem {
  constructor(
    private scene: Phaser.Scene,
    private player: PlayerShip,
    private enemies: Phaser.Physics.Arcade.Group,
    private pickups: Phaser.Physics.Arcade.Group,
    private combatSystem: CombatSystem,
    private fx: FXSystem,
    private callbacks: CollisionCallbacks,
  ) {
    this.wireOverlaps();
  }

  private wireOverlaps() {
    const projectileGroup = this.combatSystem.getProjectileGroup();

    this.scene.physics.add.overlap(
      projectileGroup,
      this.enemies,
      (projectile, enemySprite) => {
        const enemy = enemySprite as unknown as EnemyShip;
        const proj = projectile as unknown as Phaser.Physics.Arcade.Image;
        const damage = proj.getData("damage") ?? 8;
        this.combatSystem.deactivateProjectile(proj);

        // FX: hit sparks at impact point
        this.fx.hitSparks(proj.x, proj.y);
        this.fx.damageFlash(enemy);

        const killed = enemy.takeDamage(damage);
        if (killed) {
          this.fx.enemyDeath(enemy.x, enemy.y);
          this.callbacks.onEnemyKilled(enemy);
        } else {
          this.fx.shake("hit");
        }
      },
    );

    this.scene.physics.add.overlap(
      this.player,
      this.pickups,
      (_playerSprite, pickupSprite) => {
        const pickup = pickupSprite as Pickup;
        // FX: pickup collection burst
        this.fx.pickupCollect(pickup.x, pickup.y);
        pickup.deactivatePickup();
        this.callbacks.onPickupCollected(pickup);
      },
    );
  }

  destroy() {
    // Phaser cleans up overlaps when the scene shuts down
  }
}
