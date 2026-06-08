import { WaveDefinition } from "../utils/types";
import { SpawnSystem } from "./SpawnSystem";

export class WaveScheduler {
  private elapsed = 0;
  private dispatched = new Set<string>();

  constructor(
    private scene: Phaser.Scene,
    private waves: WaveDefinition[],
    private spawnSystem: SpawnSystem,
  ) {}

  update(delta: number) {
    this.elapsed += delta;
    for (const wave of this.waves) {
      if (this.dispatched.has(wave.id)) {
        continue;
      }
      if (wave.trigger === "time" && wave.timeMs !== undefined && this.elapsed >= wave.timeMs) {
        this.spawnSystem.spawnWave(wave);
        this.dispatched.add(wave.id);
      }
    }
  }

  reset() {
    this.elapsed = 0;
    this.dispatched.clear();
  }
}
