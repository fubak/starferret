import { SaveData, ShipDefinition, ShipEvolution } from "../utils/types";
import shipsData from "../../data/ships.json";

const ships: ShipDefinition[] =
  (shipsData as { ships: ShipDefinition[] }).ships ?? [];

export class EvolutionService {
  /** Return the current evolution tier for a ship (1 if not yet evolved). */
  static getShipTier(save: SaveData, shipId: string): number {
    return save.campaign.shipEvolutionTiers[shipId] ?? 1;
  }

  /** Get the evolution definition for a specific tier on a ship, if it exists. */
  static getEvolutionDef(shipDef: ShipDefinition, tier: number): ShipEvolution | undefined {
    if (!shipDef.evolutions) return undefined;
    return shipDef.evolutions.find((e) => e.tier === tier);
  }

  /** Check whether the player can afford the next evolution tier. */
  static canEvolve(save: SaveData, shipDef: ShipDefinition): boolean {
    if (!shipDef.evolutions || shipDef.evolutions.length === 0) return false;

    const currentTier = EvolutionService.getShipTier(save, shipDef.id);
    const nextEvo = shipDef.evolutions.find((e) => e.tier === currentTier + 1);
    if (!nextEvo) return false;

    const wallet = {
      salvage: save.campaign.salvage,
      crystals: save.campaign.crystals,
      dark_matter: save.campaign.darkMatter,
    };
    const balance = wallet[nextEvo.currency] ?? 0;
    return balance >= nextEvo.cost;
  }

  /**
   * Compute the accumulated stats for a ship at a given evolution tier.
   * Base stats + all tier bonuses up to and including the requested tier.
   */
  static getEvolvedStats(
    shipDef: ShipDefinition,
    tier: number,
  ): { hull: number; shield: number; armor: number; speed: number } {
    let hull = shipDef.baseHull;
    let shield = shipDef.baseShield;
    let armor = shipDef.baseArmor;
    let speed = shipDef.maxSpeed;

    if (shipDef.evolutions) {
      for (const evo of shipDef.evolutions) {
        if (evo.tier <= tier) {
          hull += evo.hullBonus;
          shield += evo.shieldBonus;
          armor += evo.armorBonus;
          speed += evo.speedBonus;
        }
      }
    }

    return { hull, shield, armor, speed };
  }

  /** Look up a ShipDefinition by id from the loaded ships data. */
  static getShipDef(shipId: string): ShipDefinition | undefined {
    return ships.find((s) => s.id === shipId);
  }
}
