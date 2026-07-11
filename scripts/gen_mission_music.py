#!/usr/bin/env python3
"""Generate the nine additional deterministic mission loops without rewriting existing audio."""

import math
import os
import random

from gen_audio import SAMPLE_RATE, mix, noise, sine_wave, square_wave, write_wav


def compose(bass_notes, lead_notes, beat, lead_step, pad_note, noise_amp, duty, seed):
    random.seed(seed)
    duration = 8.0
    bass = []
    while len(bass) < int(duration * SAMPLE_RATE):
        for note in bass_notes:
            bass.extend(square_wave(note, beat, amp=0.52, duty=duty))
    lead = []
    while len(lead) < int(duration * SAMPLE_RATE):
        for note in lead_notes:
            lead.extend(square_wave(note, lead_step, amp=0.32, duty=max(0.18, duty - 0.08)))
    pulse = []
    for index in range(int(duration * SAMPLE_RATE)):
        phase = index / SAMPLE_RATE
        pulse.append(math.sin(2 * math.pi * pad_note * phase + math.sin(phase * 2.1) * 0.18) * 0.22 * 32767)
    track = mix(
        bass[: int(duration * SAMPLE_RATE)],
        lead[: int(duration * SAMPLE_RATE)],
        pulse,
        noise(duration, amp=noise_amp, lowpass=True),
    )[: int(duration * SAMPLE_RATE)]
    fade = int(0.08 * SAMPLE_RATE)
    for index in range(fade):
        track[-index - 1] *= index / fade
    return track


THEMES = {
    "music_boss_engagement.wav": ([43.7, 55.0, 65.4, 87.3], [174.6, 220.0, 261.6, 349.2, 523.3], .12, .06, 87.3, .16, .19, 7),
    "music_shard_belt.wav": ([49.0, 55.0, 65.4, 73.4], [196.0, 246.9, 293.7, 392.0, 329.6], .20, .10, 98.0, .11, .24, 11),
    "music_frost_relay.wav": ([73.4, 82.4, 98.0, 110.0], [587.3, 698.5, 880.0, 1046.5, 784.0], .25, .125, 146.8, .045, .18, 17),
    "music_titan_wastes.wav": ([55.0, 65.4, 82.4, 73.4], [220.0, 261.6, 329.6, 392.0, 349.2], .32, .16, 110.0, .08, .38, 23),
    "music_orbital_ambush.wav": ([65.4, 82.4, 98.0, 123.5], [329.6, 392.0, 493.9, 659.3], .16, .08, 130.8, .09, .28, 29),
    "music_abyssal_bloom.wav": ([41.2, 49.0, 55.0, 61.7], [164.8, 196.0, 246.9, 220.0], .40, .20, 82.4, .12, .46, 31),
    "music_polluted_meridian.wav": ([58.3, 69.3, 77.8, 92.5], [233.1, 277.2, 349.2, 415.3], .24, .12, 116.5, .10, .31, 37),
    "music_broken_foundry.wav": ([61.7, 73.4, 92.5, 110.0], [246.9, 311.1, 370.0, 493.9], .14, .07, 123.5, .13, .22, 41),
    "music_crown_defense_grid.wav": ([69.3, 82.4, 103.8, 123.5], [277.2, 349.2, 415.3, 554.4], .18, .09, 138.6, .07, .26, 43),
    "music_regent_core.wav": ([46.2, 58.3, 69.3, 92.5], [185.0, 233.1, 311.1, 466.2, 622.3], .20, .10, 92.5, .14, .20, 47),
}


def main():
    out_dir = "public/assets/audio"
    os.makedirs(out_dir, exist_ok=True)
    for filename, args in THEMES.items():
        samples = compose(*args)
        path = os.path.join(out_dir, filename)
        write_wav(path, samples)
        print(f"Generated {path} ({len(samples) / SAMPLE_RATE:.2f}s)")


if __name__ == "__main__":
    main()
