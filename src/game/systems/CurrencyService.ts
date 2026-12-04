import { CurrencyType, CurrencyWallet, SaveData } from "../utils/types";

const CURRENCY_SYMBOLS: Record<CurrencyType, string> = {
  salvage: "$",
  crystals: "\u{1F48E}",
  dark_matter: "\u26AB",
};

export class CurrencyService {
  /** Read the current wallet balances from save data (immutable copy). */
  static getWallet(save: SaveData): CurrencyWallet {
    return {
      salvage: save.campaign.salvage,
      crystals: save.campaign.crystals,
      dark_matter: save.campaign.darkMatter,
    };
  }

  /** Check whether the wallet has enough of the given currency. */
  static canAfford(save: SaveData, amount: number, currency: CurrencyType): boolean {
    const wallet = CurrencyService.getWallet(save);
    return wallet[currency] >= amount;
  }

  /** Format a currency amount for display, e.g. "$500", "💎150", "⚫25". */
  static formatCurrency(amount: number, currency: CurrencyType): string {
    const symbol = CURRENCY_SYMBOLS[currency] ?? "";
    return `${symbol}${amount}`;
  }
}
