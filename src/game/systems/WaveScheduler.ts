import { WaveDefinition } from "../utils/types";
import { SpawnSystem } from "./SpawnSystem";
import { SeededRNG } from "../core/SeededRNG";

export class WaveScheduler {
  private elapsed = 0;
  private scrollProgress = 0;
  private dispatched = new Set<string>();

  constructor(
    private scene: Phaser.Scene,
    private waves: WaveDefinition[],
    private spawnSystem: SpawnSystem,
    private rng?: SeededRNG,
  ) {}

  update(delta: number, scrollProgress?: number) {
    this.elapsed += delta;
    if (scrollProgress !== undefined) {
      this.scrollProgress = scrollProgress;
    }

    for (const wave of this.waves) {
      if (this.dispatched.has(wave.id)) {
        continue;
      }

      if (wave.trigger === "time" && wave.timeMs !== undefined && this.elapsed >= wave.timeMs) {
        this.spawnSystem.spawnWave(wave, this.scrollProgress, this.rng);
        this.dispatched.add(wave.id);
      }

      if (wave.trigger === "scroll" && wave.scrollDistance !== undefined && this.scrollProgress >= wave.scrollDistance) {
        this.spawnSystem.spawnWave(wave, this.scrollProgress, this.rng);
        this.dispatched.add(wave.id);
      }
    }
  }

  reset() {
    this.elapsed = 0;
    this.scrollProgress = 0;
    this.dispatched.clear();
  }
}
