import enemyData from "../../data/enemies.json";
import { EnemyShip } from "../entities/enemies/EnemyShip";
import { EnemyAI } from "../ai/EnemyAI";
import { WaveDefinition } from "../utils/types";
import { SeededRNG } from "../core/SeededRNG";

interface EnemyDef {
  id: string;
  hull: number;
  shield: number;
  armor: number;
  speed: number;
  score: number;
  ai: string;
}

export class SpawnSystem {
  constructor(private scene: Phaser.Scene, private enemyGroup: Phaser.Physics.Arcade.Group) {}

  spawnEnemy(enemyId: string, x: number, y: number): EnemyShip | null {
    const def = (enemyData as any).enemies.find((e: EnemyDef) => e.id === enemyId);
    if (!def) {
      console.warn("Unknown enemy:", enemyId);
      return null;
    }
    const textureKey =
      def.ai === "pike" || def.ai === "bomber" || def.ai === "sniper" ? "ship_enemy_pike" :
      def.ai === "turret" ? "ship_enemy_pike" : // placeholder, reuse
      "ship_enemy_needle";
    const enemy = this.enemyGroup.get(x, y, textureKey) as EnemyShip;
    if (!enemy) return null;
    enemy.setActive(true).setVisible(true);
    if (enemy.body) enemy.body.enable = true;
    enemy.hp = def.hull;
    enemy.ai = new EnemyAI(def.ai as "needle" | "pike", enemy);
    return enemy;
  }

  spawnWave(wave: WaveDefinition, scrollProgressOrTopY?: number, rng?: SeededRNG): void {
    // For vertical scroller: spawn near the current top of the camera (things come from "above")
    // scrollProgressOrTopY can be the current camera scrollY (negative or increasing upward progress)
    const topY = typeof scrollProgressOrTopY === "number" ? scrollProgressOrTopY - 80 : 40;

    // Use provided RNG or create a temporary one (will be replaced by proper seeded in caller)
    const random = rng ?? new SeededRNG(Date.now() % 100000); // temporary fallback

    const baseXPositions = [180, 380, 580, 780, 280, 680];

    let posIdx = 0;
    for (const spawn of wave.spawns) {
      for (let i = 0; i < spawn.count; i++) {
        const baseX = baseXPositions[posIdx % baseXPositions.length];
        // Use RNG for small horizontal jitter instead of Math.random
        const jitter = random.randomFloat(-28, 28);
        const x = baseX + jitter;
        const y = topY + (posIdx % 3) * 18; // slight vertical stagger so they don't overlap perfectly

        const enemy = this.spawnEnemy(spawn.enemyId, x, y);
        if (enemy && enemy.body) {
          // Give initial downward velocity so they approach the player band
          (enemy.body as Phaser.Physics.Arcade.Body).setVelocity(0, 75 + random.randomFloat(0, 35));
        }
        posIdx++;
      }
    }
  }
}
