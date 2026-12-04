import { SaveData, SkinDefinition } from "../utils/types";
import skinsData from "../../data/skins.json";

const skins: SkinDefinition[] =
  (skinsData as { skins: SkinDefinition[] }).skins ?? [];

export class SkinService {
  /** Get all skin definitions available for a specific ship. */
  static getSkinsForShip(shipId: string): SkinDefinition[] {
    return skins.filter((s) => s.shipId === shipId);
  }

  /** Get the currently equipped skin for a ship, if any. */
  static getEquippedSkin(save: SaveData, shipId: string): SkinDefinition | undefined {
    const equippedId = save.campaign.equippedSkinId;
    if (!equippedId) return undefined;

    const skin = skins.find((s) => s.id === equippedId);
    if (!skin || skin.shipId !== shipId) return undefined;

    return skin;
  }

  /**
   * Get the trail color for a ship based on the equipped skin.
   * Falls back to the provided default color if no skin is equipped.
   */
  static getTrailColor(save: SaveData, shipId: string, defaultColor: number): number {
    const skin = SkinService.getEquippedSkin(save, shipId);
    return skin ? skin.trailColor : defaultColor;
  }
}
