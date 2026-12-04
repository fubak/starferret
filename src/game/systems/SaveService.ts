import { DIFFICULTY_MULTIPLIERS, DifficultyMultipliers, MISSION_ORDER, SAVE_VERSION } from "../config/constants";
import { CurrencyType, DifficultyLevel, SaveData } from "../utils/types";
import { loadFromStorage, saveToStorage } from "../utils/storage";

const SAVE_KEY = "starferret_save";

const defaultSave = (): SaveData => ({
  saveVersion: SAVE_VERSION,
  options: {
    masterVolume: 0.8,
    musicVolume: 0.7,
    sfxVolume: 0.8,
    aimAssist: false,
    screenshake: true,
    displayQuality: "high",
    uiScale: "auto",
    fullscreenPreferred: false,
    motionReduction: false,
    difficulty: "normal" as DifficultyLevel,
  },
  campaign: {
    unlockedMissionIds: [MISSION_ORDER[0]],
    clearedMissionIds: [],
    bestRanks: {},
    bestScores: {},
    salvage: 0,
    crystals: 0,
    darkMatter: 0,
    purchasedUpgrades: [],
    unlockedShipIds: ["viper"],
    selectedShipId: "viper",
    shipEvolutionTiers: {},
    unlockedDroneIds: [],
    equippedDroneIds: [],
    unlockedWingIds: [],
    equippedWingId: "",
    unlockedExpertItemIds: [],
    equippedExpertItemId: "",
    unlockedSkinIds: [],
    equippedSkinId: "",
    rank: 1,
    xp: 0,
    totalKills: 0,
    totalMissionsCleared: 0,
    survivalHighWave: 0,
    survivalHighScore: 0,
    ngPlusLevel: 0,
    revivals: 0,
  },
});

// ---------------------------------------------------------------------------
// Currency key mapping
// ---------------------------------------------------------------------------

const CURRENCY_KEY: Record<CurrencyType, keyof SaveData["campaign"]> = {
  salvage: "salvage",
  crystals: "crystals",
  dark_matter: "darkMatter",
};

// ---------------------------------------------------------------------------
// Versioned migrations
// ---------------------------------------------------------------------------

type RawSave = Record<string, unknown>;

function migrateV1toV2(data: RawSave): RawSave {
  // V1 saves stored salvage at root level with no campaign object
  const salvage = typeof data.salvage === "number" ? Math.max(0, Math.floor(data.salvage)) : 0;
  const seed = defaultSave();
  return {
    ...data,
    saveVersion: 2,
    options: {
      ...seed.options,
      ...(typeof data.options === "object" && data.options !== null ? data.options : {}),
    },
    campaign: {
      ...seed.campaign,
      salvage,
    },
  };
}

function migrateV2toV3(data: RawSave): RawSave {
  // V2 had campaign but lacked ngPlusLevel and possibly other fields
  const seed = defaultSave();
  const rawCampaign = (typeof data.campaign === "object" && data.campaign !== null
    ? data.campaign
    : {}) as Record<string, unknown>;

  const unlockedMissions = Array.isArray(rawCampaign.unlockedMissionIds)
    ? Array.from(new Set((rawCampaign.unlockedMissionIds as string[]).filter(Boolean)))
    : seed.campaign.unlockedMissionIds;
  const clearedMissions = Array.isArray(rawCampaign.clearedMissionIds)
    ? Array.from(new Set((rawCampaign.clearedMissionIds as string[]).filter(Boolean)))
    : seed.campaign.clearedMissionIds;

  return {
    ...data,
    saveVersion: 3,
    options: {
      ...seed.options,
      ...(typeof data.options === "object" && data.options !== null ? data.options : {}),
    },
    campaign: {
      ...seed.campaign,
      ...rawCampaign,
      unlockedMissionIds: unlockedMissions.length > 0 ? unlockedMissions : [MISSION_ORDER[0]],
      clearedMissionIds: clearedMissions,
      ngPlusLevel: typeof rawCampaign.ngPlusLevel === "number" ? rawCampaign.ngPlusLevel : 0,
    },
  };
}

function migrateV3toV4(data: RawSave): RawSave {
  // V3 -> V4: add new Phase 1-10 campaign fields with defaults
  const seed = defaultSave();
  const rawCampaign = (typeof data.campaign === "object" && data.campaign !== null
    ? data.campaign
    : {}) as Record<string, unknown>;

  return {
    ...data,
    saveVersion: 4,
    campaign: {
      ...seed.campaign,
      ...rawCampaign,
      crystals: typeof rawCampaign.crystals === "number" ? rawCampaign.crystals : 0,
      darkMatter: typeof rawCampaign.darkMatter === "number" ? rawCampaign.darkMatter : 0,
      unlockedShipIds: Array.isArray(rawCampaign.unlockedShipIds)
        ? rawCampaign.unlockedShipIds
        : seed.campaign.unlockedShipIds,
      selectedShipId: typeof rawCampaign.selectedShipId === "string"
        ? rawCampaign.selectedShipId
        : seed.campaign.selectedShipId,
      shipEvolutionTiers: typeof rawCampaign.shipEvolutionTiers === "object" && rawCampaign.shipEvolutionTiers !== null
        ? rawCampaign.shipEvolutionTiers
        : seed.campaign.shipEvolutionTiers,
      unlockedDroneIds: Array.isArray(rawCampaign.unlockedDroneIds)
        ? rawCampaign.unlockedDroneIds
        : seed.campaign.unlockedDroneIds,
      equippedDroneIds: Array.isArray(rawCampaign.equippedDroneIds)
        ? rawCampaign.equippedDroneIds
        : seed.campaign.equippedDroneIds,
      unlockedWingIds: Array.isArray(rawCampaign.unlockedWingIds)
        ? rawCampaign.unlockedWingIds
        : seed.campaign.unlockedWingIds,
      equippedWingId: typeof rawCampaign.equippedWingId === "string"
        ? rawCampaign.equippedWingId
        : seed.campaign.equippedWingId,
      unlockedExpertItemIds: Array.isArray(rawCampaign.unlockedExpertItemIds)
        ? rawCampaign.unlockedExpertItemIds
        : seed.campaign.unlockedExpertItemIds,
      equippedExpertItemId: typeof rawCampaign.equippedExpertItemId === "string"
        ? rawCampaign.equippedExpertItemId
        : seed.campaign.equippedExpertItemId,
      unlockedSkinIds: Array.isArray(rawCampaign.unlockedSkinIds)
        ? rawCampaign.unlockedSkinIds
        : seed.campaign.unlockedSkinIds,
      equippedSkinId: typeof rawCampaign.equippedSkinId === "string"
        ? rawCampaign.equippedSkinId
        : seed.campaign.equippedSkinId,
      rank: typeof rawCampaign.rank === "number" ? rawCampaign.rank : 1,
      xp: typeof rawCampaign.xp === "number" ? rawCampaign.xp : 0,
      totalKills: typeof rawCampaign.totalKills === "number" ? rawCampaign.totalKills : 0,
      totalMissionsCleared: typeof rawCampaign.totalMissionsCleared === "number"
        ? rawCampaign.totalMissionsCleared
        : 0,
      survivalHighWave: typeof rawCampaign.survivalHighWave === "number" ? rawCampaign.survivalHighWave : 0,
      survivalHighScore: typeof rawCampaign.survivalHighScore === "number" ? rawCampaign.survivalHighScore : 0,
      revivals: typeof rawCampaign.revivals === "number" ? rawCampaign.revivals : 0,
    },
  };
}

function applyMigrations(raw: RawSave): SaveData {
  let data = { ...raw };
  const version = typeof data.saveVersion === "number" ? data.saveVersion : 1;

  if (version < 2) {
    data = migrateV1toV2(data);
  }
  if (version < 3) {
    data = migrateV2toV3(data);
  }
  if (version < 4) {
    data = migrateV3toV4(data);
  }

  // Always backfill missing campaign fields from defaults (handles partial saves)
  const seed = defaultSave();
  const rawCampaign = (typeof data.campaign === "object" && data.campaign !== null
    ? data.campaign
    : {}) as Record<string, unknown>;
  data = {
    ...data,
    saveVersion: SAVE_VERSION,
    campaign: { ...seed.campaign, ...rawCampaign },
  };

  return data as unknown as SaveData;
}

// ---------------------------------------------------------------------------
// SaveService
// ---------------------------------------------------------------------------

export class SaveService {
  load(): SaveData {
    const raw = loadFromStorage<RawSave>(SAVE_KEY);
    if (!raw) {
      const seed = defaultSave();
      this.save(seed);
      return seed;
    }

    const migrated = applyMigrations(raw);
    this.save(migrated);
    return migrated;
  }

  save(data: SaveData) {
    saveToStorage(SAVE_KEY, data);
  }

  update(updater: (current: SaveData) => SaveData): SaveData {
    const next = updater(this.load());
    this.save(next);
    return next;
  }

  // -----------------------------------------------------------------------
  // Options
  // -----------------------------------------------------------------------

  setOption<K extends keyof SaveData["options"]>(key: K, value: SaveData["options"][K]) {
    this.update((save) => ({
      ...save,
      options: { ...save.options, [key]: value },
    }));
  }

  // -----------------------------------------------------------------------
  // Currency — salvage
  // -----------------------------------------------------------------------

  addSalvage(amount: number) {
    this.update((save) => ({
      ...save,
      campaign: {
        ...save.campaign,
        salvage: save.campaign.salvage + Math.max(0, Math.floor(amount)),
      },
    }));
  }

  spendSalvage(amount: number): boolean {
    const cost = Math.max(0, Math.floor(amount));
    let success = false;
    this.update((save) => {
      if (save.campaign.salvage < cost) {
        return save;
      }
      success = true;
      return {
        ...save,
        campaign: { ...save.campaign, salvage: save.campaign.salvage - cost },
      };
    });
    return success;
  }

  // -----------------------------------------------------------------------
  // Currency — crystals
  // -----------------------------------------------------------------------

  addCrystals(amount: number) {
    this.update((save) => ({
      ...save,
      campaign: {
        ...save.campaign,
        crystals: save.campaign.crystals + Math.max(0, Math.floor(amount)),
      },
    }));
  }

  spendCrystals(amount: number): boolean {
    const cost = Math.max(0, Math.floor(amount));
    let success = false;
    this.update((save) => {
      if (save.campaign.crystals < cost) {
        return save;
      }
      success = true;
      return {
        ...save,
        campaign: { ...save.campaign, crystals: save.campaign.crystals - cost },
      };
    });
    return success;
  }

  // -----------------------------------------------------------------------
  // Currency — dark matter
  // -----------------------------------------------------------------------

  addDarkMatter(amount: number) {
    this.update((save) => ({
      ...save,
      campaign: {
        ...save.campaign,
        darkMatter: save.campaign.darkMatter + Math.max(0, Math.floor(amount)),
      },
    }));
  }

  spendDarkMatter(amount: number): boolean {
    const cost = Math.max(0, Math.floor(amount));
    let success = false;
    this.update((save) => {
      if (save.campaign.darkMatter < cost) {
        return save;
      }
      success = true;
      return {
        ...save,
        campaign: { ...save.campaign, darkMatter: save.campaign.darkMatter - cost },
      };
    });
    return success;
  }

  // -----------------------------------------------------------------------
  // Generic currency helpers
  // -----------------------------------------------------------------------

  spendCurrency(amount: number, currency: CurrencyType): boolean {
    switch (currency) {
      case "salvage":
        return this.spendSalvage(amount);
      case "crystals":
        return this.spendCrystals(amount);
      case "dark_matter":
        return this.spendDarkMatter(amount);
      default:
        return false;
    }
  }

  private addCurrency(amount: number, currency: CurrencyType) {
    switch (currency) {
      case "salvage":
        this.addSalvage(amount);
        break;
      case "crystals":
        this.addCrystals(amount);
        break;
      case "dark_matter":
        this.addDarkMatter(amount);
        break;
    }
  }

  getCurrencyBalance(currency: CurrencyType): number {
    const save = this.load();
    const key = CURRENCY_KEY[currency];
    return save.campaign[key] as number;
  }

  // -----------------------------------------------------------------------
  // Mission progression
  // -----------------------------------------------------------------------

  recordMissionClear(missionId: string, score: number, rank: "C" | "B" | "A" | "S") {
    this.update((save) => {
      const clearedMissionIds = save.campaign.clearedMissionIds.includes(missionId)
        ? save.campaign.clearedMissionIds
        : [...save.campaign.clearedMissionIds, missionId];

      const bestScores = {
        ...save.campaign.bestScores,
        [missionId]: Math.max(save.campaign.bestScores[missionId] ?? 0, score),
      };

      const rankOrder = ["C", "B", "A", "S"] as const;
      const prevRank = (save.campaign.bestRanks[missionId] ?? "C") as (typeof rankOrder)[number];
      const bestRanks = rankOrder.indexOf(rank) > rankOrder.indexOf(prevRank)
        ? { ...save.campaign.bestRanks, [missionId]: rank }
        : save.campaign.bestRanks;

      const index = MISSION_ORDER.indexOf(missionId as (typeof MISSION_ORDER)[number]);
      let unlockedMissionIds = save.campaign.unlockedMissionIds;
      if (index >= 0 && index + 1 < MISSION_ORDER.length) {
        const nextMission = MISSION_ORDER[index + 1];
        if (!unlockedMissionIds.includes(nextMission)) {
          unlockedMissionIds = [...unlockedMissionIds, nextMission];
        }
      }

      return {
        ...save,
        campaign: {
          ...save.campaign,
          clearedMissionIds,
          bestScores,
          bestRanks,
          unlockedMissionIds,
          totalMissionsCleared: save.campaign.totalMissionsCleared + 1,
        },
      };
    });
  }

  purchaseUpgrade(id: string, cost: number): boolean {
    if (!this.spendSalvage(cost)) {
      return false;
    }
    this.update((save) => {
      if (save.campaign.purchasedUpgrades.includes(id)) {
        return save;
      }
      return {
        ...save,
        campaign: {
          ...save.campaign,
          purchasedUpgrades: [...save.campaign.purchasedUpgrades, id],
        },
      };
    });
    return true;
  }

  startNewGamePlus() {
    this.update((save) => ({
      ...save,
      campaign: {
        ...save.campaign,
        ngPlusLevel: (save.campaign.ngPlusLevel ?? 0) + 1,
        unlockedMissionIds: [MISSION_ORDER[0]],
        clearedMissionIds: [],
        bestRanks: {},
        bestScores: {},
        // Keep salvage, crystals, darkMatter, upgrades, unlocks
      },
    }));
  }

  // -----------------------------------------------------------------------
  // Equipment — ships
  // -----------------------------------------------------------------------

  selectShip(id: string) {
    this.update((save) => ({
      ...save,
      campaign: { ...save.campaign, selectedShipId: id },
    }));
  }

  unlockShip(id: string, cost: number, currency: CurrencyType): boolean {
    if (!this.spendCurrency(cost, currency)) {
      return false;
    }
    this.update((save) => {
      if (save.campaign.unlockedShipIds.includes(id)) {
        return save;
      }
      return {
        ...save,
        campaign: {
          ...save.campaign,
          unlockedShipIds: [...save.campaign.unlockedShipIds, id],
        },
      };
    });
    return true;
  }

  evolveShip(shipId: string, tier: number, cost: number, currency: CurrencyType): boolean {
    if (!this.spendCurrency(cost, currency)) {
      return false;
    }
    this.update((save) => ({
      ...save,
      campaign: {
        ...save.campaign,
        shipEvolutionTiers: { ...save.campaign.shipEvolutionTiers, [shipId]: tier },
      },
    }));
    return true;
  }

  // -----------------------------------------------------------------------
  // Equipment — drones
  // -----------------------------------------------------------------------

  unlockDrone(id: string, cost: number, currency: CurrencyType): boolean {
    if (!this.spendCurrency(cost, currency)) {
      return false;
    }
    this.update((save) => {
      if (save.campaign.unlockedDroneIds.includes(id)) {
        return save;
      }
      return {
        ...save,
        campaign: {
          ...save.campaign,
          unlockedDroneIds: [...save.campaign.unlockedDroneIds, id],
        },
      };
    });
    return true;
  }

  equipDrone(id: string) {
    this.update((save) => {
      if (save.campaign.equippedDroneIds.includes(id)) {
        return save;
      }
      return {
        ...save,
        campaign: {
          ...save.campaign,
          equippedDroneIds: [...save.campaign.equippedDroneIds, id],
        },
      };
    });
  }

  unequipDrone(id: string) {
    this.update((save) => ({
      ...save,
      campaign: {
        ...save.campaign,
        equippedDroneIds: save.campaign.equippedDroneIds.filter((d) => d !== id),
      },
    }));
  }

  // -----------------------------------------------------------------------
  // Equipment — wings
  // -----------------------------------------------------------------------

  unlockWing(id: string, cost: number, currency: CurrencyType): boolean {
    if (!this.spendCurrency(cost, currency)) {
      return false;
    }
    this.update((save) => {
      if (save.campaign.unlockedWingIds.includes(id)) {
        return save;
      }
      return {
        ...save,
        campaign: {
          ...save.campaign,
          unlockedWingIds: [...save.campaign.unlockedWingIds, id],
        },
      };
    });
    return true;
  }

  equipWing(id: string) {
    this.update((save) => ({
      ...save,
      campaign: { ...save.campaign, equippedWingId: id },
    }));
  }

  // -----------------------------------------------------------------------
  // Equipment — expert items
  // -----------------------------------------------------------------------

  unlockExpertItem(id: string, cost: number, currency: CurrencyType): boolean {
    if (!this.spendCurrency(cost, currency)) {
      return false;
    }
    this.update((save) => {
      if (save.campaign.unlockedExpertItemIds.includes(id)) {
        return save;
      }
      return {
        ...save,
        campaign: {
          ...save.campaign,
          unlockedExpertItemIds: [...save.campaign.unlockedExpertItemIds, id],
        },
      };
    });
    return true;
  }

  equipExpertItem(id: string) {
    this.update((save) => ({
      ...save,
      campaign: { ...save.campaign, equippedExpertItemId: id },
    }));
  }

  // -----------------------------------------------------------------------
  // Equipment — skins
  // -----------------------------------------------------------------------

  unlockSkin(id: string, cost: number, currency: CurrencyType): boolean {
    if (!this.spendCurrency(cost, currency)) {
      return false;
    }
    this.update((save) => {
      if (save.campaign.unlockedSkinIds.includes(id)) {
        return save;
      }
      return {
        ...save,
        campaign: {
          ...save.campaign,
          unlockedSkinIds: [...save.campaign.unlockedSkinIds, id],
        },
      };
    });
    return true;
  }

  equipSkin(id: string) {
    this.update((save) => ({
      ...save,
      campaign: { ...save.campaign, equippedSkinId: id },
    }));
  }

  // -----------------------------------------------------------------------
  // Progression — XP & rank
  // -----------------------------------------------------------------------

  addXp(amount: number) {
    this.update((save) => ({
      ...save,
      campaign: {
        ...save.campaign,
        xp: save.campaign.xp + Math.max(0, Math.floor(amount)),
      },
    }));
  }

  getRank(): number {
    return this.load().campaign.rank;
  }

  // -----------------------------------------------------------------------
  // Progression — stats
  // -----------------------------------------------------------------------

  incrementTotalKills(count: number) {
    this.update((save) => ({
      ...save,
      campaign: {
        ...save.campaign,
        totalKills: save.campaign.totalKills + Math.max(0, Math.floor(count)),
      },
    }));
  }

  recordSurvivalScore(wave: number, score: number) {
    this.update((save) => ({
      ...save,
      campaign: {
        ...save.campaign,
        survivalHighWave: Math.max(save.campaign.survivalHighWave, wave),
        survivalHighScore: Math.max(save.campaign.survivalHighScore, score),
      },
    }));
  }

  // -----------------------------------------------------------------------
  // Difficulty
  // -----------------------------------------------------------------------

  getDifficultyMultipliers(): DifficultyMultipliers {
    const difficulty = this.load().options.difficulty ?? "normal";
    return DIFFICULTY_MULTIPLIERS[difficulty] ?? DIFFICULTY_MULTIPLIERS.normal;
  }

  // -----------------------------------------------------------------------
  // Reset
  // -----------------------------------------------------------------------

  reset() {
    this.save(defaultSave());
  }
}
