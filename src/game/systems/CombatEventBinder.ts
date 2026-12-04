import Phaser from "phaser";
import pickupsData from "../../data/pickups.json";
import { COMBO_THRESHOLDS } from "../config/constants";
import { EnemyShip } from "../entities/enemies/EnemyShip";
import { Pickup, PickupSpec } from "../entities/pickups/Pickup";
import { PlayerShip } from "../entities/player/PlayerShip";
import { CombatSystem } from "./CombatSystem";
import { FXSystem } from "./FXSystem";
import { PickupService } from "./PickupService";
import { ProjectileManager } from "./ProjectileManager";
import { SynthAudio } from "./SynthAudio";

const pickupDefs = (pickupsData as { pickups: PickupSpec[] }).pickups;

export interface CombatEventHooks {
  onKill?: (enemy: EnemyShip) => void;
  onPlayerDeath: () => void;
  onScore?: (stats: { score: number; comboKills: number }) => void;
  onDroneDrop?: (pos: { x: number; y: number }) => void;
  scoreMultiplier?: () => number;
}

export class CombatEventBinder {
  constructor(
    private readonly scene: Phaser.Scene,
    private readonly combatSystem: CombatSystem,
    private readonly projectileManager: ProjectileManager,
    private readonly enemies: Phaser.Physics.Arcade.Group,
    private readonly pickups: Phaser.Physics.Arcade.Group,
    private readonly player: PlayerShip,
    private readonly fxSystem: FXSystem,
    private readonly synthAudio: SynthAudio,
    private readonly pickupService: PickupService,
    private readonly getComboKills: () => number,
  ) {}

  wire(hooks: CombatEventHooks) {
    this.combatSystem.on("score", (stats: { score: number; comboKills: number }) => {
      const mult = hooks.scoreMultiplier?.() ?? 1;
      hooks.onScore?.({
        score: Math.floor(stats.score * mult),
        comboKills: stats.comboKills,
      });
    });

    this.combatSystem.on("kill", (enemy: EnemyShip) => {
      this.pickupService.spawnPickup(enemy.x, enemy.y);
      this.fxSystem.spawnExplosionForEnemy(enemy.x, enemy.y, enemy.definition?.ai ?? "needle");
      hooks.onKill?.(enemy);

      const comboKills = this.getComboKills();
      const killComboTier = 1 + COMBO_THRESHOLDS.filter((threshold) => comboKills >= threshold).length - 1;
      const killPoints = enemy.definition?.type === "boss" ? 2000 : (enemy.definition?.score ?? 100);
      const mult = hooks.scoreMultiplier?.() ?? 1;
      const totalPoints = Math.floor(killPoints * killComboTier * mult);
      const scoreColor = killComboTier >= 3 ? "#ffdd44" : killComboTier >= 2 ? "#88ffcc" : "#cccccc";
      this.fxSystem.spawnPickupText(enemy.x, enemy.y - 12, `+${totalPoints}`, scoreColor);

      const aiType = enemy.definition?.ai;
      if (aiType === "ace" || aiType === "engineer") {
        this.fxSystem.hitStop(40, 0.1);
      }
      this.synthAudio.play(aiType === "ace" || aiType === "engineer" ? "explosion_large" : "explosion_small");

      const stats = this.combatSystem.getStats();
      const comboTier = stats.comboKills >= 20 ? 4 : stats.comboKills >= 12 ? 3 : stats.comboKills >= 5 ? 2 : 0;
      if (comboTier >= 2) {
        this.fxSystem.spawnComboCelebration(enemy.x, enemy.y, stats.comboKills, comboTier);
        this.synthAudio.play("combo");
      }
    });

    this.combatSystem.on("fire", () => {
      this.fxSystem.spawnMuzzleFlash(this.player.x, this.player.y - 16);
      this.synthAudio.play("laser_fire");
    });

    this.combatSystem.on("emp", (emp: { x: number; y: number; radius: number; stunMs: number }) => {
      this.projectileManager.clearEnemyProjectiles();
      this.enemies.children.each((entry) => {
        const enemy = entry as EnemyShip;
        if (!enemy.active) return true;
        if (Phaser.Math.Distance.Between(emp.x, emp.y, enemy.x, enemy.y) <= emp.radius) {
          enemy.stun(emp.stunMs);
        }
        return true;
      });
      this.fxSystem.spawnEffect("emp", emp.x, emp.y);
      this.synthAudio.play("emp");
    });

    this.combatSystem.on("playerdamaged", (info: { amount: number; dead: boolean }) => {
      if (info.dead) {
        this.synthAudio.play("player_death");
        hooks.onPlayerDeath();
      } else {
        this.synthAudio.play("hit_player");
      }
    });

    this.combatSystem.on("emergencydrop", (pos: { x: number; y: number }) => {
      const pool = this.pickups.get(pos.x, pos.y, "pickup_salvage") as Pickup;
      if (pool) {
        const hullSpec = pickupDefs.find((p) => p.id === "health_small");
        if (hullSpec) {
          pool.initialize(hullSpec);
          this.fxSystem.spawnPickupText(pos.x, pos.y, "EMERGENCY!", "#ff4444");
        }
      }
    });

    this.combatSystem.on("drone", (pos: { x: number; y: number }) => {
      hooks.onDroneDrop?.(pos);
    });
  }
}
