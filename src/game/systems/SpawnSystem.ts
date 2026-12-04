import Phaser from "phaser";
import { EnemyShip, EnemyStats } from "../entities/enemies/EnemyShip";
import { Pickup } from "../entities/pickups/Pickup";
import { GAME_WIDTH } from "../config/constants";
import enemyData from "../../data/enemies.json";
import { EnemyDefinition } from "../utils/types";

const enemyLookup: ReadonlyMap<string, EnemyStats> = new Map(
  (enemyData.enemies as EnemyDefinition[]).map((e) => [
    e.id,
    { id: e.id, hull: e.hull, shield: e.shield, speed: e.speed, score: e.score, ai: e.ai },
  ]),
);

const DEFAULT_STATS: EnemyStats = {
  id: "needle_drone",
  hull: 18,
  shield: 0,
  speed: 120,
  score: 100,
  ai: "needle",
};

export class SpawnSystem {
  private enemies: Phaser.Physics.Arcade.Group;
  private pickups: Phaser.Physics.Arcade.Group;
  private waveTimer: Phaser.Time.TimerEvent | null = null;

  constructor(
    private scene: Phaser.Scene,
    enemies: Phaser.Physics.Arcade.Group,
    pickups: Phaser.Physics.Arcade.Group,
  ) {
    this.enemies = enemies;
    this.pickups = pickups;
  }

  spawnEnemy(x: number, y: number, enemyId = "needle_drone") {
    const stats = enemyLookup.get(enemyId) ?? DEFAULT_STATS;
    const enemy = this.enemies.get(x, y, "ship_enemy_needle") as EnemyShip;
    if (!enemy) {
      return null;
    }
    enemy.resetEnemy(x, y, stats);
    return enemy;
  }

  spawnPickup(x: number, y: number) {
    const pickup = this.pickups.get(x, y, "pickup_item") as Pickup;
    if (!pickup) {
      return null;
    }
    pickup.activatePickup(x, y);
    return pickup;
  }

  startWaveLoop(intervalMs = 4000) {
    const positions = [
      { x: 80, y: 40 },
      { x: 360, y: 40 },
      { x: 200, y: 20 },
    ];
    positions.forEach((pos) => this.spawnEnemy(pos.x, pos.y));

    this.waveTimer = this.scene.time.addEvent({
      delay: intervalMs,
      loop: true,
      callback: () => {
        this.spawnEnemy(50 + Math.random() * (GAME_WIDTH - 100), 10);
      },
    });
  }

  destroy() {
    if (this.waveTimer) {
      this.waveTimer.destroy();
      this.waveTimer = null;
    }
  }
}
