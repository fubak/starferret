import { loadFromStorage, saveToStorage } from "../utils/storage";

interface SaveData {
  salvage: number;
}

const SAVE_KEY = "starferret_save";

export class SaveService {
  load(): SaveData {
    return loadFromStorage<SaveData>(SAVE_KEY) ?? { salvage: 0 };
  }

  addSalvage(amount: number) {
    const data = this.load();
    data.salvage += amount;
    saveToStorage(SAVE_KEY, data);
  }
}
