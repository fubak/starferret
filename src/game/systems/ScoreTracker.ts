const COMBO_THRESHOLDS: [number, number][] = [
  [20, 5],
  [12, 3],
  [5, 2],
  [0, 1],
];

const COMBO_RESET_MS = 3000;

export class ScoreTracker {
  private score = 0;
  private combo = 0;
  private lastKillTime = Number.NEGATIVE_INFINITY;

  addKill(basePoints: number, now: number) {
    if (now - this.lastKillTime > COMBO_RESET_MS) {
      this.combo = 0;
    }
    this.combo += 1;
    this.lastKillTime = now;
    this.score += basePoints * this.getMultiplier();
  }

  getMultiplier(): number {
    for (const [threshold, mult] of COMBO_THRESHOLDS) {
      if (this.combo >= threshold) {
        return mult;
      }
    }
    return 1;
  }

  getScore(): number {
    return this.score;
  }

  getCombo(): number {
    return this.combo;
  }

  reset() {
    this.score = 0;
    this.combo = 0;
    this.lastKillTime = Number.NEGATIVE_INFINITY;
  }
}
