import { MISSION_ORDER } from "../config/constants";
import { MissionResult } from "../utils/types";

export interface SurvivalResult {
  readonly wave: number;
  readonly score: number;
  readonly kills: number;
  readonly damageTaken: number;
  readonly salvageEarned: number;
  readonly crystalsEarned: number;
}

class GameSessionState {
  selectedMissionId: string = MISSION_ORDER[0];
  lastResult: MissionResult | null = null;

  /** When set, ShipSelect routes to Survival instead of Briefing. */
  survivalMode = false;

  /** Last survival run result. */
  lastSurvivalResult: SurvivalResult | null = null;

  /** Active boosters for the current mission. */
  activeBoosterIds: string[] = [];
}

export const GameSession = new GameSessionState();
