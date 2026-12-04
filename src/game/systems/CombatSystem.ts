import Phaser from "phaser";
import { PlayerShip } from "../entities/player/PlayerShip";
import { ProjectileManager } from "./ProjectileManager";

export type CombatEvent = {
  fire: [shotCount: number];
};

export class CombatSystem extends Phaser.Events.EventEmitter {
  private shotCount = 0;

  constructor(
    private scene: Phaser.Scene,
    private projectileManager: ProjectileManager,
  ) {
    super();
  }

  firePlayerBlaster(player: PlayerShip, _time: number) {
    const angle = player.rotation - Math.PI / 2;
    this.projectileManager.fire({
      x: player.x,
      y: player.y,
      angle,
      speed: 420,
      lifetime: 1100,
      damage: 8,
    });
    this.shotCount += 1;
    this.emit("fire", this.shotCount);
  }

  getProjectileGroup(): Phaser.Physics.Arcade.Group {
    return this.projectileManager.groupRef;
  }

  deactivateProjectile(projectile: Phaser.GameObjects.GameObject) {
    this.projectileManager.deactivate(projectile);
  }

  destroy() {
    this.removeAllListeners();
    this.projectileManager.destroy();
  }
}
