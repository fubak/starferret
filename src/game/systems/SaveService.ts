import { MISSION_ORDER, SAVE_VERSION } from "../config/constants";
import { SaveData } from "../utils/types";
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
  },
  campaign: {
    unlockedMissionIds: [MISSION_ORDER[0]],
    clearedMissionIds: [],
    bestRanks: {},
    bestScores: {},
    salvage: 0,
    purchasedUpgrades: [],
    ngPlusLevel: 0,
  },
});

export class SaveService {
  load(): SaveData {
    const raw = loadFromStorage<Partial<SaveData> & { salvage?: number }>(SAVE_KEY);
    if (!raw) {
      const seed = defaultSave();
      this.save(seed);
      return seed;
    }

    const migrated = this.migrate(raw);
    this.save(migrated);
    return migrated;
  }

  save(data: SaveData) {
    saveToStorage(SAVE_KEY, data);
  }

  update(updater: (current: SaveData) => SaveData) {
    const next = updater(this.load());
    this.save(next);
    return next;
  }

  addSalvage(amount: number) {
    this.update((save) => {
      save.campaign.salvage += Math.max(0, Math.floor(amount));
      return save;
    });
  }

  spendSalvage(amount: number): boolean {
    const cost = Math.max(0, Math.floor(amount));
    let success = false;
    this.update((save) => {
      if (save.campaign.salvage < cost) {
        return save;
      }
      save.campaign.salvage -= cost;
      success = true;
      return save;
    });
    return success;
  }

  setOption<K extends keyof SaveData["options"]>(key: K, value: SaveData["options"][K]) {
    this.update((save) => {
      save.options[key] = value;
      return save;
    });
  }

  recordMissionClear(missionId: string, score: number, rank: "C" | "B" | "A" | "S") {
    this.update((save) => {
      if (!save.campaign.clearedMissionIds.includes(missionId)) {
        save.campaign.clearedMissionIds.push(missionId);
      }
      const best = save.campaign.bestScores[missionId] ?? 0;
      save.campaign.bestScores[missionId] = Math.max(best, score);
      const rankOrder = ["C", "B", "A", "S"] as const;
      const prevRank = (save.campaign.bestRanks[missionId] ?? "C") as (typeof rankOrder)[number];
      if (rankOrder.indexOf(rank) > rankOrder.indexOf(prevRank)) {
        save.campaign.bestRanks[missionId] = rank;
      }

      const index = MISSION_ORDER.indexOf(missionId as (typeof MISSION_ORDER)[number]);
      if (index >= 0 && index + 1 < MISSION_ORDER.length) {
        const nextMission = MISSION_ORDER[index + 1];
        if (!save.campaign.unlockedMissionIds.includes(nextMission)) {
          save.campaign.unlockedMissionIds.push(nextMission);
        }
      }
      return save;
    });
  }

  purchaseUpgrade(id: string, cost: number): boolean {
    if (!this.spendSalvage(cost)) {
      return false;
    }
    this.update((save) => {
      if (!save.campaign.purchasedUpgrades.includes(id)) {
        save.campaign.purchasedUpgrades.push(id);
      }
      return save;
    });
    return true;
  }

  startNewGamePlus() {
    this.update((save) => {
      const ngLevel = (save.campaign.ngPlusLevel ?? 0) + 1;
      return {
        ...save,
        campaign: {
          ...save.campaign,
          ngPlusLevel: ngLevel,
          unlockedMissionIds: [MISSION_ORDER[0]],
          clearedMissionIds: [],
          bestRanks: {},
          bestScores: {},
          // Keep salvage and upgrades
        },
      };
    });
  }

  reset() {
    this.save(defaultSave());
  }

  private migrate(raw: Partial<SaveData> & { salvage?: number }): SaveData {
    const seed = defaultSave();

    if (typeof raw.salvage === "number" && !raw.campaign) {
      seed.campaign.salvage = Math.max(0, Math.floor(raw.salvage));
      return seed;
    }

    const merged: SaveData = {
      saveVersion: SAVE_VERSION,
      options: {
        ...seed.options,
        ...(raw.options ?? {}),
      },
      campaign: {
        ...seed.campaign,
        ...(raw.campaign ?? {}),
        unlockedMissionIds: Array.from(
          new Set((raw.campaign?.unlockedMissionIds ?? seed.campaign.unlockedMissionIds).filter(Boolean))
        ),
        clearedMissionIds: Array.from(
          new Set((raw.campaign?.clearedMissionIds ?? seed.campaign.clearedMissionIds).filter(Boolean))
        ),
      },
    };

    if (!merged.campaign.unlockedMissionIds.length) {
      merged.campaign.unlockedMissionIds = [MISSION_ORDER[0]];
    }

    return merged;
  }
}
