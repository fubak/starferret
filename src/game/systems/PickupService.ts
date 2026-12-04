import Phaser from "phaser";
import pickupsData from "../../data/pickups.json";
import { Pickup, PickupSpec } from "../entities/pickups/Pickup";
import { PlayerShip } from "../entities/player/PlayerShip";
import { CombatSystem } from "./CombatSystem";
import { FXSystem } from "./FXSystem";
import { SaveService } from "./SaveService";
import { SynthAudio } from "./SynthAudio";

const pickupDefs = (pickupsData as { pickups: PickupSpec[] }).pickups;

export class PickupService {
  constructor(
    private readonly scene: Phaser.Scene,
    private readonly pickups: Phaser.Physics.Arcade.Group,
    private readonly player: PlayerShip,
    private readonly combatSystem: CombatSystem,
    private readonly saveService: SaveService,
    private readonly fxSystem: FXSystem,
    private readonly synthAudio: SynthAudio,
    private readonly getScore: () => number,
    private readonly setScore: (score: number) => void,
    private readonly scoreMultiplier?: () => number,
  ) {}

  spawnPickup(x: number, y: number) {
    const pool = this.pickups.get(x, y, "pickup_salvage") as Pickup;
    if (!pool) {
      return;
    }

    const roll = Phaser.Math.Between(1, 100);
    const spec =
      roll <= 25
        ? pickupDefs.find((p) => p.id === "salvage_small")
        : roll <= 45
        ? pickupDefs.find((p) => p.id === "shield_cell")
        : roll <= 60
        ? pickupDefs.find((p) => p.id === "health_small")
        : roll <= 72
        ? pickupDefs.find((p) => p.id === "boost_orb")
        : roll <= 80
        ? pickupDefs.find((p) => p.id === "score_star")
        : roll <= 85
        ? pickupDefs.find((p) => p.id === "support_charge")
        : pickupDefs.find((p) => p.id === "weapon_upgrade");

    if (!spec) {
      return;
    }

    pool.initialize(spec);
  }

  collectPickup(pickup: Pickup) {
    this.synthAudio.play("pickup");
    const pickupColors: Record<string, string> = {
      hull: "#ff4444",
      shield: "#4488ff",
      boost: "#ffcc00",
      support: "#44ff44",
      salvage: "#ffd700",
      score: "#ffffff",
      weapon: "#ff66aa",
    };
    const kind = pickup.spec.kind;
    const value = pickup.spec.value;
    const mult = this.scoreMultiplier?.() ?? 1;

    if (kind === "weapon") {
      const ws = this.combatSystem.weaponSystem;
      const upgraded = ws.upgradeWeapon();
      if (upgraded) {
        const weaponName = ws.getDisplayName();
        const lvl = ws.getLevel();
        this.fxSystem.spawnPickupText(pickup.x, pickup.y, `${weaponName} LV${lvl}`, pickupColors.weapon);
        this.scene.cameras.main.shake(60, 0.001);
        this.player.setTint(0xffffff);
        this.scene.time.delayedCall(120, () => this.player.clearTint());
      } else {
        ws.cycleWeapon();
        const newName = ws.getDisplayName();
        this.fxSystem.spawnPickupText(pickup.x, pickup.y, `NEW: ${newName}!`, "#44ffcc");
        this.scene.cameras.main.shake(80, 0.002);
        this.player.setTint(0x44ffcc);
        this.scene.time.delayedCall(200, () => this.player.clearTint());
      }
      return;
    }

    const label =
      kind === "salvage" ? `+${value} SALVAGE` : kind === "score" ? `+${value} SCORE` : `+${value} ${kind.toUpperCase()}`;
    this.fxSystem.spawnPickupText(pickup.x, pickup.y, label, pickupColors[kind] ?? "#ffffff");

    switch (kind) {
      case "hull":
        this.player.healHull(value);
        break;
      case "shield":
        this.player.boostShield(value);
        break;
      case "boost":
        this.player.refillBoost(value);
        break;
      case "salvage":
        this.saveService.addSalvage(value);
        break;
      case "support":
        this.player.reduceSupportCooldown(value);
        break;
      case "score":
        this.setScore(this.getScore() + Math.floor(value * mult));
        break;
      default:
        break;
    }
  }

  updatePickups(now: number) {
    this.pickups.children.each((entry) => {
      const pickup = entry as Pickup;
      if (pickup.active) {
        pickup.update(now);
        this.fxSystem.renderPickupGlow(pickup.x, pickup.y, pickup.spec?.kind ?? "salvage", now);
      }
      return true;
    });
  }
}
