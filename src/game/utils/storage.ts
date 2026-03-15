export const saveToStorage = (key: string, value: unknown) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.warn(`[StarFerret] Failed to save "${key}" to localStorage:`, err);
  }
};

export const loadFromStorage = <T>(key: string): T | null => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch (err) {
    console.warn(`[StarFerret] Failed to load "${key}" from localStorage:`, err);
    return null;
  }
};
