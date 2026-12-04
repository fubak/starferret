import { PLAYER_DEFAULTS } from "../config/constants";
import { CurrencyType } from "../utils/types";
import { SaveService } from "./SaveService";

export interface UpgradeEntry {
  id: string;
  cost: number;
  costCurrency: CurrencyType;
  displayName: string;
  description: string;
  tier: number;
  requires?: string; // prerequisite upgrade ID
}

const UPGRADE_CATALOG: UpgradeEntry[] = [
  // ---------------------------------------------------------------------------
  // Tier 1 — available immediately (salvage)
  // ---------------------------------------------------------------------------
  { id: "blaster_rate_1", cost: 50, costCurrency: "salvage", displayName: "Rapid Fire", description: "Blaster fire rate +15%", tier: 1 },
  { id: "boost_tank_1", cost: 60, costCurrency: "salvage", displayName: "Fuel Reserve", description: "Boost capacity +30%", tier: 1 },
  { id: "max_shield_1", cost: 70, costCurrency: "salvage", displayName: "Shield Capacitor", description: "Max shield +25", tier: 1 },
  { id: "charge_size_1", cost: 70, costCurrency: "salvage", displayName: "Charge Amplifier", description: "Charge damage +20%", tier: 1 },
  { id: "pickup_magnet_1", cost: 50, costCurrency: "salvage", displayName: "Tractor Beam", description: "Pickup range +60%", tier: 1 },
  { id: "emergency_drop_1", cost: 80, costCurrency: "salvage", displayName: "Emergency Protocol", description: "Drop hull on critical HP", tier: 1 },

  // ---------------------------------------------------------------------------
  // Tier 2 — requires a tier 1 upgrade (salvage)
  // ---------------------------------------------------------------------------
  { id: "charge_pierce_1", cost: 100, costCurrency: "salvage", displayName: "Piercing Charge", description: "Charge pierce +1", tier: 2, requires: "charge_size_1" },
  { id: "missile_count_1", cost: 90, costCurrency: "salvage", displayName: "Missile Rack", description: "Missile salvo +2", tier: 2, requires: "blaster_rate_1" },
  { id: "boost_regen_1", cost: 80, costCurrency: "salvage", displayName: "Fuel Recycler", description: "Boost regen +25%", tier: 2, requires: "boost_tank_1" },
  { id: "dodge_cooldown_1", cost: 90, costCurrency: "salvage", displayName: "Quick Thrusters", description: "Dodge cooldown -20%", tier: 2, requires: "boost_tank_1" },
  { id: "shield_regen_1", cost: 90, costCurrency: "salvage", displayName: "Shield Emitter", description: "Shield regen delay -500ms", tier: 2, requires: "max_shield_1" },
  { id: "hull_plating_1", cost: 100, costCurrency: "salvage", displayName: "Hull Plating", description: "Max hull +30, armor +1", tier: 2, requires: "emergency_drop_1" },
  { id: "blaster_rate_2", cost: 120, costCurrency: "salvage", displayName: "Rapid Fire II", description: "Fire rate +30% total", tier: 2, requires: "blaster_rate_1" },
  { id: "max_hull_1", cost: 100, costCurrency: "salvage", displayName: "Reinforced Frame", description: "Max hull +50", tier: 2, requires: "emergency_drop_1" },

  // ---------------------------------------------------------------------------
  // Tier 3 — requires a tier 2 upgrade (salvage)
  // ---------------------------------------------------------------------------
  { id: "charge_size_2", cost: 180, costCurrency: "salvage", displayName: "Charge Amplifier II", description: "Charge damage +50% total", tier: 3, requires: "charge_pierce_1" },
  { id: "missile_count_2", cost: 160, costCurrency: "salvage", displayName: "Missile Rack II", description: "Missile salvo +4 total", tier: 3, requires: "missile_count_1" },
  { id: "shield_regen_2", cost: 150, costCurrency: "salvage", displayName: "Shield Emitter II", description: "Shield regen delay -1000ms total", tier: 3, requires: "shield_regen_1" },
  { id: "hull_plating_2", cost: 170, costCurrency: "salvage", displayName: "Hull Plating II", description: "Max hull +60, armor +2 total", tier: 3, requires: "hull_plating_1" },
  { id: "dodge_cooldown_2", cost: 160, costCurrency: "salvage", displayName: "Quick Thrusters II", description: "Dodge cooldown -40% total", tier: 3, requires: "dodge_cooldown_1" },
  { id: "boost_regen_2", cost: 140, costCurrency: "salvage", displayName: "Fuel Recycler II", description: "Boost regen +50% total", tier: 3, requires: "boost_regen_1" },
  { id: "pickup_magnet_2", cost: 130, costCurrency: "salvage", displayName: "Tractor Beam II", description: "Pickup range +120% total", tier: 3, requires: "pickup_magnet_1" },
  { id: "salvage_bonus_1", cost: 140, costCurrency: "salvage", displayName: "Salvage Scanner", description: "+20% salvage from kills", tier: 3, requires: "pickup_magnet_1" },

  // ---------------------------------------------------------------------------
  // Tier 4 — requires a tier 3 upgrade (crystals)
  // ---------------------------------------------------------------------------
  { id: "overcharge_1", cost: 80, costCurrency: "crystals", displayName: "Overcharge", description: "All damage +15%", tier: 4, requires: "charge_size_2" },
  { id: "rapid_fire_3", cost: 90, costCurrency: "crystals", displayName: "Rapid Fire III", description: "Fire rate +45% total", tier: 4, requires: "blaster_rate_2" },
  { id: "fortress_1", cost: 100, costCurrency: "crystals", displayName: "Fortress Mode", description: "+3 armor, +20 shield, -10% speed", tier: 4, requires: "hull_plating_2" },
  { id: "ghost_dodge_1", cost: 90, costCurrency: "crystals", displayName: "Ghost Dodge", description: "Dodge grants 500ms invulnerability", tier: 4, requires: "dodge_cooldown_2" },
  { id: "vampire_rounds_1", cost: 100, costCurrency: "crystals", displayName: "Vampire Rounds", description: "3% lifesteal on hits", tier: 4, requires: "overcharge_1" },
  { id: "salvage_bonus_2", cost: 70, costCurrency: "crystals", displayName: "Salvage Scanner II", description: "+40% salvage total", tier: 4, requires: "salvage_bonus_1" },
];

export interface UpgradeMods {
  primaryIntervalMs: number;
  chargeDamageMultiplier: number;
  chargePierceBonus: number;
  missileCountBonus: number;
  emergencyDropEnabled: number;
  damageMultiplier: number;
  salvageMultiplier: number;
  lifestealPercent: number;
  dodgeInvulnMs: number;
  armorBonus: number;
  speedMultiplier: number;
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
      damageMultiplier: 1.0,
      salvageMultiplier: 1.0,
      lifestealPercent: 0,
      dodgeInvulnMs: PLAYER_DEFAULTS.dodgeInvulnMs,
      armorBonus: 0,
      speedMultiplier: 1.0,
    };

    for (const id of purchasedIds) {
      switch (id) {
        // -----------------------------------------------------------------
        // Tier 1
        // -----------------------------------------------------------------
        case "blaster_rate_1":
          mods.primaryIntervalMs = Math.floor(120 * 0.85);
          break;
        case "charge_size_1":
          mods.chargeDamageMultiplier = 1.2;
          break;
        case "boost_tank_1":
          defaults.boostMax = Math.floor(PLAYER_DEFAULTS.boostMax * 1.3);
          break;
        case "max_shield_1":
          defaults.maxShield = PLAYER_DEFAULTS.maxShield + 25;
          break;
        case "pickup_magnet_1":
          defaults.pickupMagnetRadius = Math.floor(PLAYER_DEFAULTS.pickupMagnetRadius * 1.6);
          break;
        case "emergency_drop_1":
          mods.emergencyDropEnabled = 1;
          break;

        // -----------------------------------------------------------------
        // Tier 2
        // -----------------------------------------------------------------
        case "charge_pierce_1":
          mods.chargePierceBonus = 1;
          break;
        case "missile_count_1":
          mods.missileCountBonus = 2;
          break;
        case "boost_regen_1":
          defaults.boostRegenPerSecond = Math.floor(PLAYER_DEFAULTS.boostRegenPerSecond * 1.25);
          break;
        case "dodge_cooldown_1":
          defaults.dodgeCooldownMs = Math.floor(PLAYER_DEFAULTS.dodgeCooldownMs * 0.8);
          break;
        case "shield_regen_1":
          defaults.shieldRegenDelayMs = PLAYER_DEFAULTS.shieldRegenDelayMs - 500;
          break;
        case "hull_plating_1":
          defaults.maxHull = PLAYER_DEFAULTS.maxHull + 30;
          defaults.armor = PLAYER_DEFAULTS.armor + 1;
          break;
        case "blaster_rate_2":
          mods.primaryIntervalMs = Math.floor(120 * 0.70);
          break;
        case "max_hull_1":
          defaults.maxHull = PLAYER_DEFAULTS.maxHull + 50;
          break;

        // -----------------------------------------------------------------
        // Tier 3
        // -----------------------------------------------------------------
        case "charge_size_2":
          mods.chargeDamageMultiplier = 1.5;
          break;
        case "missile_count_2":
          mods.missileCountBonus = 4;
          break;
        case "shield_regen_2":
          defaults.shieldRegenDelayMs = PLAYER_DEFAULTS.shieldRegenDelayMs - 1000;
          break;
        case "hull_plating_2":
          defaults.maxHull = PLAYER_DEFAULTS.maxHull + 60;
          defaults.armor = PLAYER_DEFAULTS.armor + 2;
          break;
        case "dodge_cooldown_2":
          defaults.dodgeCooldownMs = Math.floor(PLAYER_DEFAULTS.dodgeCooldownMs * 0.6);
          break;
        case "boost_regen_2":
          defaults.boostRegenPerSecond = Math.floor(PLAYER_DEFAULTS.boostRegenPerSecond * 1.5);
          break;
        case "pickup_magnet_2":
          defaults.pickupMagnetRadius = Math.floor(PLAYER_DEFAULTS.pickupMagnetRadius * 2.2);
          break;
        case "salvage_bonus_1":
          mods.salvageMultiplier = 1.2;
          break;

        // -----------------------------------------------------------------
        // Tier 4
        // -----------------------------------------------------------------
        case "overcharge_1":
          mods.damageMultiplier = 1.15;
          break;
        case "rapid_fire_3":
          mods.primaryIntervalMs = Math.floor(120 * 0.55);
          break;
        case "fortress_1":
          mods.armorBonus = 3;
          defaults.maxShield = defaults.maxShield + 20;
          mods.speedMultiplier = 0.9;
          break;
        case "ghost_dodge_1":
          mods.dodgeInvulnMs = 500;
          break;
        case "vampire_rounds_1":
          mods.lifestealPercent = 3;
          break;
        case "salvage_bonus_2":
          mods.salvageMultiplier = 1.4;
          break;
      }
    }

    // Apply stacking armor bonus from fortress on top of plating
    defaults.armor += mods.armorBonus;

    return { defaults, mods };
  }

  static canAfford(saveService: SaveService, upgradeId: string): boolean {
    const save = saveService.load();
    const entry = UPGRADE_CATALOG.find((u) => u.id === upgradeId);
    if (!entry) return false;
    if (save.campaign.purchasedUpgrades.includes(upgradeId)) return false;
    if (entry.requires && !save.campaign.purchasedUpgrades.includes(entry.requires)) return false;

    if (entry.costCurrency === "crystals") {
      return save.campaign.crystals >= entry.cost;
    }
    return save.campaign.salvage >= entry.cost;
  }

  static purchase(saveService: SaveService, upgradeId: string): boolean {
    const entry = UPGRADE_CATALOG.find((u) => u.id === upgradeId);
    if (!entry) return false;

    if (entry.costCurrency === "crystals") {
      // Crystal upgrades: spend crystals first, then register the upgrade (0 salvage cost)
      if (!saveService.spendCurrency(entry.cost, "crystals")) {
        return false;
      }
      // purchaseUpgrade with cost 0 skips salvage spending but records the upgrade
      saveService.purchaseUpgrade(upgradeId, 0);
      return true;
    }

    // Salvage upgrades: purchaseUpgrade handles both spending and recording
    return saveService.purchaseUpgrade(upgradeId, entry.cost);
  }
}
