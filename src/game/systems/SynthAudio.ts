import { SaveService } from "./SaveService";

/**
 * Synthesized audio system using Web Audio API.
 * Generates all SFX procedurally — no external audio files needed.
 */

type SfxId =
  | "laser_fire"
  | "charge_fire"
  | "missile_fire"
  | "hit_enemy"
  | "hit_player"
  | "shield_hit"
  | "shield_break"
  | "explosion_small"
  | "explosion_large"
  | "pickup"
  | "combo"
  | "boss_warning"
  | "boss_phase"
  | "player_death"
  | "emp"
  | "dodge"
  | "menu_select"
  | "menu_hover";

interface SfxConfig {
  generate: (ctx: AudioContext, dest: AudioNode) => void;
}

// ─── Sound generators ─────────────────────────────────────────────────────────

function noise(ctx: AudioContext, duration: number, gain: number, dest: AudioNode) {
  const buffer = ctx.createBuffer(1, ctx.sampleRate * duration, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) {
    data[i] = (Math.random() * 2 - 1) * gain;
  }
  const source = ctx.createBufferSource();
  source.buffer = buffer;

  const env = ctx.createGain();
  env.gain.setValueAtTime(gain, ctx.currentTime);
  env.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

  source.connect(env).connect(dest);
  source.start();
}

function tone(
  ctx: AudioContext,
  freq: number,
  duration: number,
  gain: number,
  dest: AudioNode,
  type: OscillatorType = "sine",
  freqEnd?: number
) {
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  if (freqEnd !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), ctx.currentTime + duration);
  }

  const env = ctx.createGain();
  env.gain.setValueAtTime(gain, ctx.currentTime);
  env.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

  osc.connect(env).connect(dest);
  osc.start();
  osc.stop(ctx.currentTime + duration);
}

// ─── SFX Definitions ──────────────────────────────────────────────────────────

const SFX_DEFS: Record<SfxId, SfxConfig> = {
  laser_fire: {
    generate(ctx, dest) {
      tone(ctx, 880, 0.08, 0.15, dest, "square", 440);
      tone(ctx, 1200, 0.05, 0.08, dest, "sine", 600);
    },
  },
  charge_fire: {
    generate(ctx, dest) {
      tone(ctx, 200, 0.3, 0.2, dest, "sawtooth", 80);
      tone(ctx, 400, 0.2, 0.15, dest, "sine", 100);
      noise(ctx, 0.15, 0.1, dest);
    },
  },
  missile_fire: {
    generate(ctx, dest) {
      tone(ctx, 150, 0.2, 0.15, dest, "sawtooth", 60);
      noise(ctx, 0.3, 0.08, dest);
    },
  },
  hit_enemy: {
    generate(ctx, dest) {
      tone(ctx, 300, 0.06, 0.12, dest, "square", 150);
      noise(ctx, 0.04, 0.08, dest);
    },
  },
  hit_player: {
    generate(ctx, dest) {
      tone(ctx, 200, 0.12, 0.2, dest, "sawtooth", 60);
      noise(ctx, 0.08, 0.15, dest);
    },
  },
  shield_hit: {
    generate(ctx, dest) {
      tone(ctx, 600, 0.1, 0.12, dest, "sine", 1200);
      tone(ctx, 800, 0.08, 0.08, dest, "sine", 400);
    },
  },
  shield_break: {
    generate(ctx, dest) {
      tone(ctx, 800, 0.3, 0.2, dest, "sine", 100);
      noise(ctx, 0.2, 0.15, dest);
      tone(ctx, 1200, 0.15, 0.1, dest, "square", 200);
    },
  },
  explosion_small: {
    generate(ctx, dest) {
      noise(ctx, 0.3, 0.2, dest);
      tone(ctx, 100, 0.2, 0.15, dest, "sine", 30);
    },
  },
  explosion_large: {
    generate(ctx, dest) {
      noise(ctx, 0.6, 0.25, dest);
      tone(ctx, 60, 0.4, 0.2, dest, "sine", 20);
      tone(ctx, 120, 0.3, 0.12, dest, "sawtooth", 30);
    },
  },
  pickup: {
    generate(ctx, dest) {
      tone(ctx, 600, 0.05, 0.1, dest, "sine");
      tone(ctx, 900, 0.05, 0.1, dest, "sine");
      // Delayed higher tone for "chime" feel
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(1200, ctx.currentTime + 0.05);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0, ctx.currentTime);
      env.gain.setValueAtTime(0.08, ctx.currentTime + 0.05);
      env.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15);
      osc.connect(env).connect(dest);
      osc.start();
      osc.stop(ctx.currentTime + 0.15);
    },
  },
  combo: {
    generate(ctx, dest) {
      tone(ctx, 500, 0.08, 0.1, dest, "sine", 800);
      tone(ctx, 700, 0.08, 0.08, dest, "sine", 1100);
    },
  },
  boss_warning: {
    generate(ctx, dest) {
      tone(ctx, 100, 0.5, 0.2, dest, "sawtooth", 80);
      tone(ctx, 200, 0.3, 0.15, dest, "square", 100);
    },
  },
  boss_phase: {
    generate(ctx, dest) {
      tone(ctx, 150, 0.4, 0.2, dest, "sawtooth", 50);
      noise(ctx, 0.3, 0.15, dest);
      tone(ctx, 300, 0.2, 0.1, dest, "sine", 100);
    },
  },
  player_death: {
    generate(ctx, dest) {
      noise(ctx, 0.8, 0.3, dest);
      tone(ctx, 80, 0.6, 0.25, dest, "sine", 20);
      tone(ctx, 200, 0.4, 0.15, dest, "sawtooth", 40);
    },
  },
  emp: {
    generate(ctx, dest) {
      tone(ctx, 1000, 0.2, 0.15, dest, "sine", 200);
      tone(ctx, 600, 0.3, 0.1, dest, "sine", 100);
      noise(ctx, 0.15, 0.08, dest);
    },
  },
  dodge: {
    generate(ctx, dest) {
      tone(ctx, 400, 0.1, 0.08, dest, "sine", 800);
      noise(ctx, 0.05, 0.06, dest);
    },
  },
  menu_select: {
    generate(ctx, dest) {
      tone(ctx, 800, 0.08, 0.08, dest, "sine", 1200);
    },
  },
  menu_hover: {
    generate(ctx, dest) {
      tone(ctx, 600, 0.04, 0.04, dest, "sine", 700);
    },
  },
};

// ─── Music generator (simple ambient drone) ──────────────────────────────────

interface MusicState {
  oscillators: OscillatorNode[];
  gains: GainNode[];
  lfo: OscillatorNode | null;
}

function createAmbientMusic(
  ctx: AudioContext,
  dest: AudioNode,
  baseFreq: number,
  color: "warm" | "cold" | "dark" | "bright"
): MusicState {
  const freqs: Record<string, number[]> = {
    warm: [baseFreq, baseFreq * 1.5, baseFreq * 2],
    cold: [baseFreq, baseFreq * 1.26, baseFreq * 1.58],
    dark: [baseFreq, baseFreq * 1.19, baseFreq * 1.41],
    bright: [baseFreq, baseFreq * 1.33, baseFreq * 2, baseFreq * 2.67],
  };

  const oscFreqs = freqs[color] ?? freqs.warm;
  const oscillators: OscillatorNode[] = [];
  const gains: GainNode[] = [];

  for (const freq of oscFreqs) {
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, ctx.currentTime);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.02, ctx.currentTime);

    osc.connect(gain).connect(dest);
    osc.start();
    oscillators.push(osc);
    gains.push(gain);
  }

  // LFO for subtle volume modulation
  const lfo = ctx.createOscillator();
  lfo.type = "sine";
  lfo.frequency.setValueAtTime(0.15, ctx.currentTime);
  const lfoGain = ctx.createGain();
  lfoGain.gain.setValueAtTime(0.008, ctx.currentTime);
  lfo.connect(lfoGain);
  for (const g of gains) {
    lfoGain.connect(g.gain);
  }
  lfo.start();

  return { oscillators, gains, lfo };
}

// ─── Mission music configs ────────────────────────────────────────────────────

const MISSION_MUSIC: Record<string, { baseFreq: number; color: "warm" | "cold" | "dark" | "bright" }> = {
  border_orbit: { baseFreq: 55, color: "cold" },
  glass_canyon: { baseFreq: 62, color: "bright" },
  verdant_monolith: { baseFreq: 49, color: "warm" },
  nebula_graveyard: { baseFreq: 46, color: "dark" },
  magma_hive: { baseFreq: 41, color: "dark" },
  citadel_run: { baseFreq: 55, color: "bright" },
};

// ─── Public API ───────────────────────────────────────────────────────────────

export class SynthAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private musicState: MusicState | null = null;
  private saveService: SaveService;
  private lastPlayTime: Record<string, number> = {};

  constructor(saveService: SaveService) {
    this.saveService = saveService;
  }

  /** Initialize audio context (must be called from user gesture). */
  init() {
    if (this.ctx) return;
    try {
      this.ctx = new AudioContext();
      this.masterGain = this.ctx.createGain();
      this.masterGain.connect(this.ctx.destination);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.connect(this.masterGain);

      this.musicGain = this.ctx.createGain();
      this.musicGain.connect(this.masterGain);

      this.applyVolumes();
    } catch {
      // Web Audio not available
    }
  }

  private applyVolumes() {
    if (!this.masterGain || !this.sfxGain || !this.musicGain) return;
    const save = this.saveService.load();
    this.masterGain.gain.setValueAtTime(save.options.masterVolume, this.ctx!.currentTime);
    this.sfxGain.gain.setValueAtTime(save.options.sfxVolume, this.ctx!.currentTime);
    this.musicGain.gain.setValueAtTime(save.options.musicVolume, this.ctx!.currentTime);
  }

  /** Play a synthesized SFX. Debounces rapid-fire sounds to 30ms. */
  play(id: SfxId) {
    if (!this.ctx || !this.sfxGain) return;
    if (this.ctx.state === "suspended") {
      this.ctx.resume();
    }

    const now = performance.now();
    const last = this.lastPlayTime[id] ?? 0;
    if (now - last < 30) return;
    this.lastPlayTime[id] = now;

    const def = SFX_DEFS[id];
    if (def) {
      def.generate(this.ctx, this.sfxGain);
    }
  }

  /** Start ambient music for a mission. */
  startMusic(missionId: string) {
    this.stopMusic();
    if (!this.ctx || !this.musicGain) return;
    if (this.ctx.state === "suspended") {
      this.ctx.resume();
    }

    const config = MISSION_MUSIC[missionId] ?? MISSION_MUSIC.border_orbit;
    this.musicState = createAmbientMusic(this.ctx, this.musicGain, config.baseFreq, config.color);
  }

  /** Stop music. */
  stopMusic() {
    if (!this.musicState) return;
    for (const osc of this.musicState.oscillators) {
      try { osc.stop(); } catch { /* already stopped */ }
    }
    if (this.musicState.lfo) {
      try { this.musicState.lfo.stop(); } catch { /* already stopped */ }
    }
    this.musicState = null;
  }

  /** Update volume from save options. */
  updateVolumes() {
    this.applyVolumes();
  }

  destroy() {
    this.stopMusic();
    if (this.ctx) {
      this.ctx.close();
      this.ctx = null;
    }
  }
}
