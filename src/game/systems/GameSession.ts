export interface SessionState {
  readonly missionId: string;
  readonly score: number;
  readonly enemiesKilled: number;
  readonly shotsFired: number;
  readonly rank: string;
}

const INITIAL_STATE: SessionState = {
  missionId: "border_orbit",
  score: 0,
  enemiesKilled: 0,
  shotsFired: 0,
  rank: "D",
};

function calculateRank(score: number): string {
  if (score >= 5000) return "S";
  if (score >= 3000) return "A";
  if (score >= 1500) return "B";
  if (score >= 500) return "C";
  return "D";
}

export class GameSession {
  private static instance: GameSession | null = null;
  private state: SessionState = { ...INITIAL_STATE };

  static get(): GameSession {
    if (!GameSession.instance) {
      GameSession.instance = new GameSession();
    }
    return GameSession.instance;
  }

  startMission(missionId: string) {
    this.state = { ...INITIAL_STATE, missionId };
  }

  addScore(points: number) {
    this.state = {
      ...this.state,
      score: this.state.score + points,
      rank: calculateRank(this.state.score + points),
    };
  }

  recordKill() {
    this.state = {
      ...this.state,
      enemiesKilled: this.state.enemiesKilled + 1,
    };
  }

  recordShot() {
    this.state = {
      ...this.state,
      shotsFired: this.state.shotsFired + 1,
    };
  }

  getState(): SessionState {
    return this.state;
  }
}
