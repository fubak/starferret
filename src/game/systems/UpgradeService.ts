import { PLAYER_DEFAULTS } from "../config/constants";
import { SaveService } from "./SaveService";

export interface UpgradeEntry {
  id: string;
  cost: number;
  displayName: string;
  description: string;
  tier: number;
  requires?: string; // prerequisite upgrade ID
}

const UPGRADE_CATALOG: UpgradeEntry[] = [
  // Tier 1 — available immediately
  { id: "blaster_rate_1", cost: 50, displayName: "Rapid Fire", description: "Blaster fire rate +15%", tier: 1 },
  { id: "boost_tank_1", cost: 60, displayName: "Fuel Reserve", description: "Boost capacity +30%", tier: 1 },
  { id: "max_shield_1", cost: 70, displayName: "Shield Capacitor", description: "Max shield +25", tier: 1 },
  { id: "charge_size_1", cost: 70, displayName: "Charge Amplifier", description: "Charge damage +20%", tier: 1 },
  { id: "pickup_magnet_1", cost: 50, displayName: "Tractor Beam", description: "Pickup range +60%", tier: 1 },
  { id: "emergency_drop_1", cost: 80, displayName: "Emergency Protocol", description: "Drop hull on critical HP", tier: 1 },
  // Tier 2 — requires a tier 1 upgrade
  { id: "charge_pierce_1", cost: 100, displayName: "Piercing Charge", description: "Charge pierce +1", tier: 2, requires: "charge_size_1" },
  { id: "missile_count_1", cost: 90, displayName: "Missile Rack", description: "Missile salvo +2", tier: 2, requires: "blaster_rate_1" },
  { id: "boost_regen_1", cost: 80, displayName: "Fuel Recycler", description: "Boost regen +25%", tier: 2, requires: "boost_tank_1" },
  { id: "dodge_cooldown_1", cost: 90, displayName: "Quick Thrusters", description: "Dodge cooldown -20%", tier: 2, requires: "boost_tank_1" },
  { id: "shield_regen_1", cost: 90, displayName: "Shield Emitter", description: "Shield regen delay -500ms", tier: 2, requires: "max_shield_1" },
  { id: "hull_plating_1", cost: 100, displayName: "Hull Plating", description: "Max hull +30, armor +1", tier: 2, requires: "emergency_drop_1" },
];

export interface UpgradeMods {
  primaryIntervalMs: number;
  chargeDamageMultiplier: number;
  chargePierceBonus: number;
  missileCountBonus: number;
  emergencyDropEnabled: number;
}

export interface ModifiedDefaults {
  maxHull: number;
  maxShield: number;
  armor: number;
  boostMax: number;
  boostRegenPerSecond: number;
  dodgeCooldownMs: number;
  shieldRegenDelayMs: number;
  pickupMagnetRadius: number;
}

export class UpgradeService {
  static getCatalog(): UpgradeEntry[] {
    return UPGRADE_CATALOG;
  }

  static getModifiedDefaults(purchasedIds: string[]): { defaults: ModifiedDefaults; mods: UpgradeMods } {
    const defaults: ModifiedDefaults = {
      maxHull: PLAYER_DEFAULTS.maxHull,
      maxShield: PLAYER_DEFAULTS.maxShield,
      armor: PLAYER_DEFAULTS.armor,
      boostMax: PLAYER_DEFAULTS.boostMax,
      boostRegenPerSecond: PLAYER_DEFAULTS.boostRegenPerSecond,
      dodgeCooldownMs: PLAYER_DEFAULTS.dodgeCooldownMs,
      shieldRegenDelayMs: PLAYER_DEFAULTS.shieldRegenDelayMs,
      pickupMagnetRadius: PLAYER_DEFAULTS.pickupMagnetRadius,
    };

    const mods: UpgradeMods = {
      primaryIntervalMs: 120,
      chargeDamageMultiplier: 1,
      chargePierceBonus: 0,
      missileCountBonus: 0,
      emergencyDropEnabled: 0,
    };

    for (const id of purchasedIds) {
      switch (id) {
        case "blaster_rate_1":
          mods.primaryIntervalMs = Math.floor(120 * 0.85);
          break;
        case "charge_size_1":
          mods.chargeDamageMultiplier = 1.2;
          break;
        case "charge_pierce_1":
          mods.chargePierceBonus = 1;
          break;
        case "missile_count_1":
          mods.missileCountBonus = 2;
          break;
        case "boost_tank_1":
          defaults.boostMax = Math.floor(PLAYER_DEFAULTS.boostMax * 1.3);
          break;
        case "boost_regen_1":
          defaults.boostRegenPerSecond = Math.floor(PLAYER_DEFAULTS.boostRegenPerSecond * 1.25);
          break;
        case "dodge_cooldown_1":
          defaults.dodgeCooldownMs = Math.floor(PLAYER_DEFAULTS.dodgeCooldownMs * 0.8);
          break;
        case "pickup_magnet_1":
          defaults.pickupMagnetRadius = Math.floor(PLAYER_DEFAULTS.pickupMagnetRadius * 1.6);
          break;
        case "max_shield_1":
          defaults.maxShield = PLAYER_DEFAULTS.maxShield + 25;
          break;
        case "shield_regen_1":
          defaults.shieldRegenDelayMs = PLAYER_DEFAULTS.shieldRegenDelayMs - 500;
          break;
        case "hull_plating_1":
          defaults.maxHull = PLAYER_DEFAULTS.maxHull + 30;
          defaults.armor = PLAYER_DEFAULTS.armor + 1;
          break;
        case "emergency_drop_1":
          mods.emergencyDropEnabled = 1;
          break;
      }
    }

    return { defaults, mods };
  }

  static canAfford(saveService: SaveService, upgradeId: string): boolean {
    const save = saveService.load();
    const entry = UPGRADE_CATALOG.find((u) => u.id === upgradeId);
    if (!entry) return false;
    if (save.campaign.purchasedUpgrades.includes(upgradeId)) return false;
    if (entry.requires && !save.campaign.purchasedUpgrades.includes(entry.requires)) return false;
    return save.campaign.salvage >= entry.cost;
  }

  static purchase(saveService: SaveService, upgradeId: string): boolean {
    const entry = UPGRADE_CATALOG.find((u) => u.id === upgradeId);
    if (!entry) return false;
    return saveService.purchaseUpgrade(upgradeId, entry.cost);
  }
}
