import { PlayerShip } from "../entities/player/PlayerShip";
import { EnemyShip } from "../entities/enemies/EnemyShip";
import { Pickup } from "../entities/pickups/Pickup";
import { ProjectileManager } from "./ProjectileManager";
import { MissionDirector } from "./MissionDirector";
import { SaveService } from "./SaveService";
import {
  PICKUP_HULL_REPAIR,
  PICKUP_SALVAGE,
  PICKUP_SHIELD_BOOST,
  PLAYER_CONTACT_DAMAGE,
} from "../config/constants";

export interface CollisionConfig {
  player: PlayerShip;
  enemies: Phaser.Physics.Arcade.Group;
  pickups: Phaser.Physics.Arcade.Group;
  projectileManager: ProjectileManager;
  missionDirector: MissionDirector;
  saveService: SaveService;
  onEnemyKilled?: (x: number, y: number) => void;
  onPickupCollected?: () => void;
}

export class CollisionSystem {
  constructor(private scene: Phaser.Scene, private config: CollisionConfig) {}

  register(): void {
    const { player, enemies, pickups, projectileManager, missionDirector, saveService } = this.config;
    const projGroup = projectileManager.groupRef;
    if (projGroup) {
      this.scene.physics.add.overlap(projGroup, enemies, (proj, enemySprite) => {
        const sprite = proj as Phaser.Physics.Arcade.Image;
        sprite.setActive(false).setVisible(false);
        (sprite.body as Phaser.Physics.Arcade.Body).stop();
        const enemy = enemySprite as EnemyShip;
        const damage = sprite.getData("damage");
        const killed = enemy.takeDamage(damage);
        if (killed) {
          missionDirector.incrementObjective("destroy_fighters", 1);
          if (this.config.onEnemyKilled) this.config.onEnemyKilled(enemy.x, enemy.y);
        }
      });
    }
    this.scene.physics.add.overlap(player, enemies, () => {
      player.takeDamage(PLAYER_CONTACT_DAMAGE);
    });
    this.scene.physics.add.overlap(player, pickups, (_, pickupSprite) => {
      const pickup = pickupSprite as Pickup;
      pickup.disableBody(true, true);
      if (typeof (pickup as any).apply === "function") {
        (pickup as any).apply(player);
      } else {
        player.healHull(PICKUP_HULL_REPAIR);
        player.boostShield(PICKUP_SHIELD_BOOST);
      }
      saveService.addSalvage(PICKUP_SALVAGE);
      if (this.config.onPickupCollected) this.config.onPickupCollected();
    });
  }
}
