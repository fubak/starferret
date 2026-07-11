import { loadFromStorage, saveToStorage } from "../utils/storage";

interface SaveData {
  salvage: number;
  purchasedUpgrades: string[]; // Phase 7 polish: for 12-upgrade POW-style progression
  bestScores?: Record<string, number>; // Phase 7+ C: persist medals/scores per mission
  volumes?: { master: number; music: number; sfx: number }; // Phase 7+ audio volume UI
  completedMissions?: string[];
  unlockedMissions?: string[];
  medals?: string[];
  expertUnlocked?: boolean;
  campaignLaserLevel?: number;
  campaignClears?: number;
}

const SAVE_KEY = "starferret_save";

export class SaveService {
  load(): SaveData {
    const raw = loadFromStorage<any>(SAVE_KEY);
    if (!raw) {
      const fresh: SaveData = { salvage: 0, purchasedUpgrades: [] };
      return fresh;
    }
    // Defensive normalization for old saves that pre-date purchasedUpgrades field (or corrupted data)
    const normalized: SaveData = {
      salvage: typeof raw.salvage === "number" ? raw.salvage : 0,
      purchasedUpgrades: Array.isArray(raw.purchasedUpgrades) ? raw.purchasedUpgrades : [],
      bestScores: raw.bestScores && typeof raw.bestScores === "object" ? raw.bestScores : {},
      volumes: raw.volumes && typeof raw.volumes === "object" ? {
        master: typeof raw.volumes.master === "number" ? raw.volumes.master : 1,
        music: typeof raw.volumes.music === "number" ? raw.volumes.music : 1,
        sfx: typeof raw.volumes.sfx === "number" ? raw.volumes.sfx : 1,
      } : { master: 1, music: 1, sfx: 1 },
      completedMissions: Array.isArray(raw.completedMissions) ? raw.completedMissions : [],
      unlockedMissions: Array.isArray(raw.unlockedMissions) ? raw.unlockedMissions : ["border_orbit"],
      medals: Array.isArray(raw.medals) ? raw.medals : [],
      expertUnlocked: raw.expertUnlocked === true,
      campaignLaserLevel: [1, 2, 3].includes(raw.campaignLaserLevel) ? raw.campaignLaserLevel : 1,
      campaignClears: typeof raw.campaignClears === "number" ? Math.max(0, Math.floor(raw.campaignClears)) : 0,
    };
    return normalized;
  }

  addSalvage(amount: number) {
    const data = this.load();
    data.salvage += amount;
    saveToStorage(SAVE_KEY, data);
  }

  // Phase 7 polish stub: add purchased upgrade (in full, called from Results purchase UI)
  purchaseUpgrade(upgradeId: string) {
    const data = this.load();
    if (!Array.isArray(data.purchasedUpgrades)) {
      data.purchasedUpgrades = [];
    }
    if (!data.purchasedUpgrades.includes(upgradeId)) {
      data.purchasedUpgrades.push(upgradeId);
      saveToStorage(SAVE_KEY, data);
    }
  }

  getPurchasedUpgrades(): string[] {
    const ups = this.load().purchasedUpgrades;
    return Array.isArray(ups) ? ups : [];
  }

  // Phase 7+ B: spend salvage for shop (returns success)
  spendSalvage(amount: number): boolean {
    const data = this.load();
    if (data.salvage >= amount) {
      data.salvage -= amount;
      saveToStorage(SAVE_KEY, data);
      return true;
    }
    return false;
  }

  // Phase 7+ C: update best score for mission if higher
  updateBestScore(missionName: string, score: number): boolean {
    const data = this.load();
    const current = data.bestScores?.[missionName] || 0;
    if (score > current) {
      data.bestScores = data.bestScores || {};
      data.bestScores[missionName] = score;
      saveToStorage(SAVE_KEY, data);
      return true;
    }
    return false;
  }

  // Phase 7+ : volume persistence for UI
  getVolumes(): { master: number; music: number; sfx: number } {
    const data = this.load();
    return data.volumes || { master: 1, music: 1, sfx: 1 };
  }

  setVolume(type: "master" | "music" | "sfx", volume: number) {
    const data = this.load();
    if (!data.volumes) {
      data.volumes = { master: 1, music: 1, sfx: 1 };
    }
    data.volumes[type] = Math.max(0, Math.min(1, volume));
    saveToStorage(SAVE_KEY, data);
  }

  getCampaignProgress(): {
    completed: string[];
    unlocked: string[];
    medals: string[];
    expertUnlocked: boolean;
    clears: number;
  } {
    const data = this.load();
    return {
      completed: data.completedMissions ?? [],
      unlocked: data.unlockedMissions ?? ["border_orbit"],
      medals: data.medals ?? [],
      expertUnlocked: data.expertUnlocked ?? false,
      clears: data.campaignClears ?? 0,
    };
  }

  completeMission(missionId: string, unlockedNext: string[], medal: boolean): void {
    const data = this.load();
    data.completedMissions = Array.from(new Set([...(data.completedMissions ?? []), missionId]));
    data.unlockedMissions = Array.from(new Set([...(data.unlockedMissions ?? ["border_orbit"]), ...unlockedNext]));
    if (medal) data.medals = Array.from(new Set([...(data.medals ?? []), missionId]));
    data.expertUnlocked = (data.medals?.length ?? 0) >= 15;
    saveToStorage(SAVE_KEY, data);
  }

  getCampaignLaserLevel(): number {
    return this.load().campaignLaserLevel ?? 1;
  }

  setCampaignLaserLevel(level: number): void {
    const data = this.load();
    data.campaignLaserLevel = Math.max(1, Math.min(3, Math.floor(level)));
    saveToStorage(SAVE_KEY, data);
  }

  recordCampaignClear(): void {
    const data = this.load();
    data.campaignClears = (data.campaignClears ?? 0) + 1;
    saveToStorage(SAVE_KEY, data);
  }
}
