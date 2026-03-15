import { MISSION_ORDER } from "../config/constants";
import { MissionResult } from "../utils/types";

class GameSessionState {
  selectedMissionId = MISSION_ORDER[0];
  lastResult: MissionResult | null = null;
}

export const GameSession = new GameSessionState();
