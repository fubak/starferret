import Phaser from "phaser";
import { PLAYER_BLASTER_DAMAGE } from "../config/constants";
import { PlayerShip } from "../entities/player/PlayerShip";
import { ProjectileManager } from "./ProjectileManager";

interface FireConfig {
  x: number;
  y: number;
  angle: number;
  speed: number;
  lifetime: number;
  damage: number;
}

export class CombatSystem extends Phaser.Events.EventEmitter {
  private shotCount = 0;

  constructor(private scene: Phaser.Scene, public projectileManager: ProjectileManager) {
    super();
  }

  firePlayerBlaster(player: PlayerShip, time: number) {
    const angle = player.rotation - Math.PI / 2;
    this.projectileManager.fire({
      x: player.x,
      y: player.y,
      angle,
      speed: 420,
      lifetime: 1100,
      damage: PLAYER_BLASTER_DAMAGE,
    });
    this.shotCount += 1;
    this.emit("fire", this.shotCount);
  }
}
