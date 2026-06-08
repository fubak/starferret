import enemyData from "../../data/enemies.json";
import { EnemyShip } from "../entities/enemies/EnemyShip";
import { EnemyAI } from "../ai/EnemyAI";
import { WaveDefinition } from "../utils/types";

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
    const textureKey = def.ai === "pike" ? "ship_enemy_pike" : "ship_enemy_needle";
    const enemy = this.enemyGroup.get(x, y, textureKey) as EnemyShip;
    if (!enemy) return null;
    enemy.setActive(true).setVisible(true);
    if (enemy.body) enemy.body.enable = true;
    enemy.hp = def.hull;
    enemy.ai = new EnemyAI(def.ai as "needle" | "pike", enemy);
    return enemy;
  }

  spawnWave(wave: WaveDefinition, fallbackPositions?: { x: number; y: number }[]): void {
    const defaults =
      fallbackPositions || [
        { x: 80, y: 40 },
        { x: 360, y: 40 },
        { x: 200, y: 20 },
        { x: 120, y: 15 },
        { x: 300, y: 15 },
        { x: 240, y: 10 },
      ];
    let posIdx = 0;
    for (const spawn of wave.spawns) {
      for (let i = 0; i < spawn.count; i++) {
        const pos = defaults[posIdx % defaults.length];
        this.spawnEnemy(spawn.enemyId, pos.x + (Math.random() * 40 - 20), pos.y);
        posIdx++;
      }
    }
  }
}
