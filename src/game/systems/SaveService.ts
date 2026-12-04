import { loadFromStorage, saveToStorage } from "../utils/storage";
import { SaveData } from "../utils/types";

const SAVE_KEY = "starferret_save";

const DEFAULT_SAVE: SaveData = { salvage: 0 };

function validateSave(raw: unknown): SaveData {
  if (
    raw !== null &&
    typeof raw === "object" &&
    "salvage" in (raw as Record<string, unknown>) &&
    typeof (raw as Record<string, unknown>).salvage === "number" &&
    Number.isFinite((raw as Record<string, unknown>).salvage)
  ) {
    return { salvage: Math.max(0, (raw as SaveData).salvage) };
  }
  return { ...DEFAULT_SAVE };
}

export class SaveService {
  load(): SaveData {
    const raw = loadFromStorage<unknown>(SAVE_KEY);
    return raw !== null ? validateSave(raw) : { ...DEFAULT_SAVE };
  }

  addSalvage(amount: number) {
    if (!Number.isFinite(amount) || amount < 0) {
      return;
    }
    const data = this.load();
    saveToStorage(SAVE_KEY, { salvage: data.salvage + amount });
  }
}
