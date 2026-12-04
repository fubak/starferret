import Phaser from "phaser";
import { BOSS_ATTACK_INTERVALS, BOSS_ATTACK_SPEED, BOSS_INITIAL_DELAY_MS, BOSS_PHASE_THRESHOLDS, DEPTH } from "../../config/constants";
import { gameplaySpriteScale } from "../../config/spriteScale";
import { BossDefinition } from "../../utils/types";

interface WeakPointState {
  id: string;
  hp: number;
}

export class Boss extends Phaser.Physics.Arcade.Sprite {
  private static textureMap: Record<string, string> = {
    corsair_carrier: "boss_corsair_carrier",
    razor_mole: "boss_razor_mole",
    vine_sentinel: "boss_vine_sentinel",
    wraith_frigate: "boss_wraith_frigate",
    brood_furnace: "boss_brood_furnace",
    regent_dreadnought: "boss_regent_dreadnought",
  };

  /** Per-boss rotation offset: converts native sprite facing to atan2 convention. */
  private static rotOffsetMap: Record<string, number> = {
    corsair_carrier: Math.PI / 2,     // sprite faces UP
    razor_mole: Math.PI / 2,          // sprite faces UP (drill at top)
    vine_sentinel: 0,                 // radially symmetric
    wraith_frigate: Math.PI / 2,      // sprite faces UP (engines at bottom)
    brood_furnace: Math.PI / 2,       // sprite faces UP
    regent_dreadnought: Math.PI,      // sprite faces LEFT (bridge on left)
  };

  hull = 1;
  maxHull = 1;
  shield = 0;
  armor = 0;
  phase = 1;
  weakPoints: WeakPointState[] = [];
  private bossId = "";
  private nextAttackAt = 0;
  private attackSpeedMult = 1;
  private uniqueAbilityCooldown = 0;
  private cloaked = false;
  private telegraphFiredAt = 0;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, "boss_corsair_carrier");
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setDepth(DEPTH.BOSS);
    const spriteScale = gameplaySpriteScale(scene.scale.width);
    this.setScale(2 * spriteScale);
    const body = this.body as Phaser.Physics.Arcade.Body;
    const hitRadius = 80 * spriteScale;
    body.setCircle(hitRadius, (this.width / 2) - hitRadius, (this.height / 2) - hitRadius);
    body.setAllowGravity(false);
    body.setImmovable(true);
  }

  initialize(def: BossDefinition) {
    this.bossId = def.id;
    this.hull = def.hull;
    this.maxHull = def.hull;
    this.shield = def.shield;
    this.armor = def.armor;
    this.phase = 1;
    this.cloaked = false;
    this.weakPoints = def.weakPoints.map((wp) => ({ id: wp.id, hp: wp.hp }));
    const textureKey = Boss.textureMap[def.id] ?? "boss_corsair_carrier";
    if (this.scene.textures.exists(textureKey)) {
      this.setTexture(textureKey);
    }
    this.attackSpeedMult = BOSS_ATTACK_SPEED[def.id] ?? 1;
    this.setActive(true).setVisible(true);
    (this.body as Phaser.Physics.Arcade.Body).enable = true;
    this.nextAttackAt = this.scene.time.now + BOSS_INITIAL_DELAY_MS;
    this.uniqueAbilityCooldown = this.scene.time.now + 5000;
    this.telegraphFiredAt = 0;
  }

  updatePattern(time: number, player: Phaser.GameObjects.Components.Transform): boolean {
    if (!this.active) {
      return false;
    }
    const angle = Phaser.Math.Angle.Between(this.x, this.y, player.x, player.y);
    const rotOffset = Boss.rotOffsetMap[this.bossId] ?? Math.PI / 2;
    this.setRotation(angle + rotOffset);

    const ratio = this.hull / this.maxHull;
    const desiredPhase = ratio <= BOSS_PHASE_THRESHOLDS.phase3 ? 3 : ratio <= BOSS_PHASE_THRESHOLDS.phase2 ? 2 : 1;
    const transitioned = desiredPhase !== this.phase;
    this.phase = desiredPhase;

    // Visual feedback: tint based on HP percentage
    if (ratio > 0.7) {
      this.setTint(0xffffff);
    } else if (ratio > 0.35) {
      this.setTint(0xff8800);
    } else {
      this.setTint(0xff4444);
    }

    const telegraphLead = this.phase === 3 ? 700 : this.phase === 2 ? 550 : 420;
    if (time + telegraphLead >= this.nextAttackAt && time - this.telegraphFiredAt > 350) {
      this.telegraphFiredAt = time;
      this.emit("telegraph", {
        type: this.phase === 1 ? "lance" : this.phase === 2 ? "burst" : "swarm",
        x: this.x,
        y: this.y,
        angle,
        radius: 70 + this.phase * 12,
      });
    }

    if (time >= this.nextAttackAt) {
      const baseInterval = this.phase === 1 ? BOSS_ATTACK_INTERVALS.phase1 : this.phase === 2 ? BOSS_ATTACK_INTERVALS.phase2 : BOSS_ATTACK_INTERVALS.phase3;
      this.nextAttackAt = time + Math.floor(baseInterval * this.attackSpeedMult);
      this.emit("bossattack", { phase: this.phase, angle });
    }

    // --- Unique boss ability ---
    this.updateUniqueAbility(time);

    return transitioned;
  }

  private updateUniqueAbility(time: number) {
    if (time < this.uniqueAbilityCooldown) return;

    switch (this.bossId) {
      case "corsair_carrier":
        // Launch Fighters: spawn 2 needle drones
        this.uniqueAbilityCooldown = time + 10000;
        this.emit("spawnfighters", { x: this.x, y: this.y, count: 2, enemyId: "needle_drone" });
        break;

      case "razor_mole":
        // Burrow Charge: vanish then dash
        this.uniqueAbilityCooldown = time + 8000;
        this.setAlpha(0.15);
        this.cloaked = true;
        this.scene.time.delayedCall(1500, () => {
          if (!this.active) return;
          this.setAlpha(1);
          this.cloaked = false;
          this.emit("burrowcharge", { x: this.x, y: this.y });
        });
        break;

      case "vine_sentinel":
        // Regeneration: heal 2 HP per second
        this.uniqueAbilityCooldown = time + 1000;
        if (this.hull > this.maxHull * 0.5 && this.hull < this.maxHull) {
          this.hull = Math.min(this.maxHull, this.hull + 2);
        }
        break;

      case "wraith_frigate":
        // Phase Cloak: go semi-transparent periodically
        this.uniqueAbilityCooldown = time + 12000;
        this.setAlpha(0.3);
        this.cloaked = true;
        this.scene.time.delayedCall(3000, () => {
          if (!this.active) return;
          this.setAlpha(1);
          this.cloaked = false;
        });
        break;

      case "brood_furnace":
        // Flame Trail: emit flame projectiles
        this.uniqueAbilityCooldown = time + 6000;
        this.emit("flametrail", { x: this.x, y: this.y });
        break;

      case "regent_dreadnought":
        // Rotating Shield: regenerate shield
        this.uniqueAbilityCooldown = time + 1000;
        if (this.shield < 100) {
          this.shield = Math.min(100, this.shield + 5);
        }
        break;
    }
  }

  applyDamage(amount: number, weakPointId?: string): boolean {
    if (weakPointId) {
      const weak = this.weakPoints.find((wp) => wp.id === weakPointId && wp.hp > 0);
      if (weak) {
        weak.hp -= amount;
        if (weak.hp <= 0) {
          this.emit("weakpointdestroyed", weak.id);
        }
      }
    }

    let incoming = Math.max(1, Math.floor(amount - this.armor));
    // Wraith cloak: 50% damage reduction
    if (this.cloaked) {
      incoming = Math.floor(incoming * 0.5);
    }
    // Regent shield damage reduction
    if (this.bossId === "regent_dreadnought" && this.shield > 0) {
      incoming = Math.floor(incoming * 0.5);
    }
    if (this.shield > 0) {
      const absorbed = Math.min(this.shield, incoming);
      this.shield -= absorbed;
      incoming -= absorbed;
    }
    if (incoming > 0) {
      this.hull -= incoming;
    }

    return this.hull <= 0;
  }

  getWeakPointRatio() {
    const total = this.weakPoints.length;
    const alive = this.weakPoints.filter((wp) => wp.hp > 0).length;
    return total === 0 ? 0 : alive / total;
  }
}
