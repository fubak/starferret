import Phaser from "phaser";
import { CONTACT_DAMAGE_FALLBACK } from "../config/constants";
import { Boss } from "../entities/enemies/Boss";
import { EnemyShip } from "../entities/enemies/EnemyShip";
import { Pickup } from "../entities/pickups/Pickup";
import { PlayerShip } from "../entities/player/PlayerShip";
import { CombatSystem } from "./CombatSystem";
import { FXSystem } from "./FXSystem";
import { ProjectileManager } from "./ProjectileManager";

export class CollisionSystem {
  constructor(private scene: Phaser.Scene) {}

  wire(config: {
    player: PlayerShip;
    enemies: Phaser.Physics.Arcade.Group;
    pickups: Phaser.Physics.Arcade.Group;
    projectileManager: ProjectileManager;
    combat: CombatSystem;
    fxSystem: FXSystem;
    onEnemyKilled: (enemy: EnemyShip) => void;
    onPickup: (pickup: Pickup) => void;
    getBoss: () => Boss | null;
  }) {
    // Player projectile hits enemy
    this.scene.physics.add.overlap(config.projectileManager.groupRef, config.enemies, (projObj, enemyObj) => {
      const projectile = (projObj as Phaser.Physics.Arcade.Image).getData("projectile");
      if (!projectile || projectile.source !== "player") {
        return;
      }
      const enemy = enemyObj as EnemyShip;

      // Hit spark at collision point
      const hitX = (projectile.sprite.x + enemy.x) * 0.5;
      const hitY = (projectile.sprite.y + enemy.y) * 0.5;
      config.fxSystem.spawnHitSpark(hitX, hitY);

      const dead = config.combat.damageActor(enemy, "player", projectile.damage);
      projectile.pierce -= 1;
      if (projectile.pierce < 0) {
        config.projectileManager.recycle(projectile);
      }
      if (dead) {
        config.onEnemyKilled(enemy);
      }
    });

    // Enemy projectile hits player
    this.scene.physics.add.overlap(config.projectileManager.groupRef, config.player, (projObj) => {
      const projectile = (projObj as Phaser.Physics.Arcade.Image).getData("projectile");
      if (!projectile || projectile.source !== "enemy") {
        return;
      }

      // Hit spark and player damage flash
      config.fxSystem.spawnHitSpark(config.player.x, config.player.y);
      config.fxSystem.playerDamageFlash(config.player);

      config.projectileManager.recycle(projectile);
      config.combat.damagePlayer(config.player, projectile.damage);
    });

    // Player picks up item
    this.scene.physics.add.overlap(config.player, config.pickups, (_playerObj, pickupObj) => {
      const pickup = pickupObj as Pickup;
      pickup.disableBody(true, true);
      config.onPickup(pickup);
    });

    // Player contacts enemy (body collision)
    this.scene.physics.add.overlap(config.player, config.enemies, (_playerObj, enemyObj) => {
      const enemy = enemyObj as EnemyShip;

      // Hit spark at contact point
      const hitX = (config.player.x + enemy.x) * 0.5;
      const hitY = (config.player.y + enemy.y) * 0.5;
      config.fxSystem.spawnHitSpark(hitX, hitY);
      config.fxSystem.playerDamageFlash(config.player);

      const dead = config.combat.damagePlayer(config.player, enemy.definition?.contactDamage ?? CONTACT_DAMAGE_FALLBACK);
      if (!dead) {
        // Stronger knockback
        const angle = Phaser.Math.Angle.Between(enemy.x, enemy.y, config.player.x, config.player.y);
        const body = config.player.body as Phaser.Physics.Arcade.Body;
        body.setVelocity(Math.cos(angle) * 220, Math.sin(angle) * 220);
      }
    });

    // Manual distance-based collision check for all projectiles vs enemies + boss.
    // This catches hits even at low FPS when Phaser's overlap misses due to tunneling.
    this.scene.physics.world.on("worldstep", () => {
      const hitRadius = 40; // generous collision radius to prevent tunneling

      for (const projectile of config.projectileManager.activeProjectiles) {
        if (!projectile.alive) continue;

        if (projectile.source === "player") {
          // Check vs enemies
          config.enemies.children.each((entry) => {
            const enemy = entry as EnemyShip;
            if (!enemy.active || !projectile.alive) return;
            if (Phaser.Math.Distance.Between(projectile.sprite.x, projectile.sprite.y, enemy.x, enemy.y) < hitRadius) {
              config.fxSystem.spawnHitSpark(projectile.sprite.x, projectile.sprite.y);
              const dead = config.combat.damageActor(enemy, "player", projectile.damage);
              projectile.pierce -= 1;
              if (projectile.pierce < 0) {
                config.projectileManager.recycle(projectile);
              }
              if (dead) {
                config.onEnemyKilled(enemy);
              }
            }
          });

          // Check vs boss
          const boss = config.getBoss();
          if (boss && boss.active && projectile.alive) {
            const bossHitRadius = 100 * Math.max(0.5, this.scene.scale.width / 1920);
            if (Phaser.Math.Distance.Between(projectile.sprite.x, projectile.sprite.y, boss.x, boss.y) < bossHitRadius) {
              config.fxSystem.spawnHitSpark(projectile.sprite.x, projectile.sprite.y);
              const dead = config.combat.damageActor(boss, "player", projectile.damage);
              projectile.pierce -= 1;
              if (projectile.pierce < 0) {
                config.projectileManager.recycle(projectile);
              }
            }
          }
        } else {
          // Enemy projectile vs player
          if (Phaser.Math.Distance.Between(projectile.sprite.x, projectile.sprite.y, config.player.x, config.player.y) < hitRadius * 0.6) {
            config.fxSystem.spawnHitSpark(config.player.x, config.player.y);
            config.fxSystem.playerDamageFlash(config.player);
            config.projectileManager.recycle(projectile);
            config.combat.damagePlayer(config.player, projectile.damage);
          }
        }
      }
    });
  }
}
