import Phaser from "phaser";
import enemiesData from "../../data/enemies.json";
import { placeholderMaps } from "../../data/maps/placeholderMaps";
import { DifficultyMultipliers, MISSION_DIFFICULTY, NG_PLUS_SCALING } from "../config/constants";
import { gameplaySpriteScale } from "../config/spriteScale";
import { SaveService } from "./SaveService";
import { EnemyShip } from "../entities/enemies/EnemyShip";
import { EnemyDefinition, MissionDefinition } from "../utils/types";

const enemyDefs = (enemiesData as { enemies: EnemyDefinition[] }).enemies;
const enemyMap = Object.fromEntries(enemyDefs.map((enemy) => [enemy.id, enemy])) as Record<string, EnemyDefinition>;

/** Map data uses 480px reference width; scale X to actual screen width. */
const MAP_REF_WIDTH = 480;

/** Chance for a non-boss enemy to spawn as an elite variant. */
const ELITE_CHANCE = 0.2;

export class SpawnSystem {
  private missionId: string;
  private ngPlusMultiplier: number;
  private difficultyMult: DifficultyMultipliers;

  constructor(private scene: Phaser.Scene, private enemies: Phaser.Physics.Arcade.Group, missionId: string) {
    this.missionId = missionId;
    const saveService = new SaveService();
    const ngLevel = saveService.load().campaign.ngPlusLevel ?? 0;
    this.ngPlusMultiplier = 1 + ngLevel * NG_PLUS_SCALING;
    this.difficultyMult = saveService.getDifficultyMultipliers();
  }

  spawnEnemy(enemyId: string, x: number, y: number, forceElite = false): EnemyShip | null {
    const enemy = this.enemies.get(x, y, "ship_enemy_needle") as EnemyShip;
    if (!enemy) {
      return null;
    }

    const baseDef = enemyMap[enemyId] ?? enemyMap.needle_drone;

    // Apply per-mission difficulty scaling + player-chosen difficulty
    const missionScale = (MISSION_DIFFICULTY[this.missionId] ?? 1) * this.ngPlusMultiplier;
    const dm = this.difficultyMult;
    const scaledDef: EnemyDefinition = {
      ...baseDef,
      hull: Math.floor(baseDef.hull * missionScale * dm.enemyHull),
      shield: Math.floor(baseDef.shield * missionScale * dm.enemyShield),
      speed: Math.floor(baseDef.speed * (1 + (missionScale - 1) * 0.5) * dm.enemySpeed),
      fireIntervalMs: baseDef.fireIntervalMs ? Math.floor(baseDef.fireIntervalMs * dm.enemyFireRate) : baseDef.fireIntervalMs,
    };

    const isElite = forceElite || (scaledDef.type !== "boss" && Math.random() < ELITE_CHANCE);

    if (isElite) {
      // Elite variant: +30% hull/shield/speed, 1.5x score, gold tint
      const eliteDef: EnemyDefinition = {
        ...scaledDef,
        hull: Math.floor(scaledDef.hull * 1.3),
        shield: Math.floor(scaledDef.shield * 1.3),
        speed: Math.floor(scaledDef.speed * 1.3),
        score: Math.floor(scaledDef.score * 1.5),
      };
      enemy.initialize(eliteDef);
      const spriteScale = gameplaySpriteScale(this.scene.scale.width);
      enemy.setScale(spriteScale * 1.15);
      enemy.setTint(0xffdd44);
    } else {
      enemy.initialize(scaledDef);
    }
    return enemy;
  }

  spawnWaveFromMission(mission: MissionDefinition, waveId: string): EnemyShip[] {
    const wave = mission.waves.find((candidate) => candidate.id === waveId);
    if (!wave) {
      return [];
    }
    const map = placeholderMaps[mission.id];
    if (!map) {
      return [];
    }

    const spawned: EnemyShip[] = [];
    const cameraTop = this.scene.cameras.main.scrollY;
    const xScale = this.scene.scale.width / MAP_REF_WIDTH;
    for (const entry of wave.spawns) {
      const adjustedCount = Math.max(1, Math.round(entry.count * this.difficultyMult.enemySpawnCount));
      for (let i = 0; i < adjustedCount; i += 1) {
        const spawnKey = entry.spawnPointIds[i % entry.spawnPointIds.length];
        const pt = map.spawnPoints[spawnKey] ?? map.spawnPoints.spawn_north;
        // Spawn enemies well above the current camera viewport for reaction time
        const spawnY = cameraTop - 200 + Phaser.Math.Between(-30, 30);
        const spawnX = pt.x * xScale + Phaser.Math.Between(-12, 12);
        const enemy = this.spawnEnemy(entry.enemyId, spawnX, spawnY);
        if (enemy) {
          spawned.push(enemy);
        }
      }
    }

    return spawned;
  }

  spawnAtPoint(missionId: string, spawnId: string, enemyId: string): EnemyShip | null {
    const map = placeholderMaps[missionId];
    const pt = map?.spawnPoints[spawnId];
    if (!pt) {
      return null;
    }
    const xScale = this.scene.scale.width / MAP_REF_WIDTH;
    return this.spawnEnemy(enemyId, pt.x * xScale, pt.y);
  }

  getEnemyDefinition(enemyId: string) {
    return enemyMap[enemyId] ?? null;
  }
}
