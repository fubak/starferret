#!/usr/bin/env python3
"""
Simple procedural audio generator for Star Ferret (retro chiptune style).
Uses only stdlib: wave, math, struct, array.
Generates short WAV files suitable for Phaser (loopable music, short SFX).
Run: python3 scripts/gen_audio.py
Outputs to public/assets/audio/
"""

import wave
import math
import struct
import os

SAMPLE_RATE = 44100
BITS = 16
MAX_AMP = (1 << (BITS - 1)) - 1


def write_wav(filename, samples, sample_rate=SAMPLE_RATE):
    """Write mono 16-bit PCM WAV."""
    os.makedirs(os.path.dirname(filename), exist_ok=True)
    with wave.open(filename, "w") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sample_rate)
        wf.writeframes(
            b"".join(
                struct.pack("<h", int(max(-MAX_AMP, min(MAX_AMP, s)))) for s in samples
            )
        )


def sine_wave(freq, duration, sample_rate=SAMPLE_RATE, amp=0.8):
    n = int(duration * sample_rate)
    return [
        amp * MAX_AMP * math.sin(2 * math.pi * freq * i / sample_rate) for i in range(n)
    ]


def square_wave(freq, duration, sample_rate=SAMPLE_RATE, amp=0.7, duty=0.5):
    n = int(duration * sample_rate)
    period = sample_rate / freq
    samples = []
    for i in range(n):
        phase = (i % period) / period
        val = 1.0 if phase < duty else -1.0
        samples.append(amp * MAX_AMP * val)
    return samples


def noise(duration, sample_rate=SAMPLE_RATE, amp=0.6, lowpass=False):
    import random

    n = int(duration * sample_rate)
    samples = [random.uniform(-1, 1) * amp * MAX_AMP for _ in range(n)]
    if lowpass:
        # Very crude lowpass
        for i in range(1, len(samples)):
            samples[i] = 0.7 * samples[i] + 0.3 * samples[i - 1]
    return samples


def envelope(
    samples, attack=0.01, decay=0.1, sustain=0.7, release=0.2, sample_rate=SAMPLE_RATE
):
    n = len(samples)
    a = int(attack * sample_rate)
    d = int(decay * sample_rate)
    r = int(release * sample_rate)
    s_start = a + d
    s_end = n - r
    out = []
    for i, s in enumerate(samples):
        if i < a:
            e = i / a if a > 0 else 1.0
        elif i < s_start:
            e = 1.0 - (i - a) / d * (1 - sustain) if d > 0 else sustain
        elif i < s_end:
            e = sustain
        else:
            e = sustain * (1 - (i - s_end) / r) if r > 0 else 0
        out.append(s * e)
    return out


def mix(*tracks):
    if not tracks:
        return []
    max_len = max(len(t) for t in tracks)
    out = [0.0] * max_len
    for t in tracks:
        for i, v in enumerate(t):
            out[i] += v
    # Normalize lightly
    peak = max(abs(x) for x in out) or 1
    return [x * (0.9 / peak) for x in out]


def generate_music_border_orbit():
    """Orbital / refinery feel - steady, spacey C minor retro."""
    sr = SAMPLE_RATE
    bass = []
    bass_notes = [65.4, 73.4, 82.4, 65.4] * 4
    for note in bass_notes:
        bass.extend(square_wave(note, 0.25, sr, amp=0.5, duty=0.3))
    lead = []
    lead_notes = [261.6, 329.6, 392.0, 523.3, 392.0, 329.6] * 8
    for note in lead_notes:
        lead.extend(square_wave(note, 0.125, sr, amp=0.35, duty=0.4))
    pad = sine_wave(130.8, 8.0, sr, amp=0.25)
    noise_layer = noise(8.0, sr, amp=0.08, lowpass=True)
    music = mix(bass, lead, pad, noise_layer)
    fade = int(0.1 * sr)
    for i in range(fade):
        music[-i - 1] *= i / fade
    return music


def generate_music_glass_canyon():
    """Glass / crystal canyon - high, resonant, glassy arps."""
    sr = SAMPLE_RATE
    bass = []
    bass_notes = [82.4, 92.5, 103.8, 82.4] * 4  # higher
    for note in bass_notes:
        bass.extend(square_wave(note, 0.2, sr, amp=0.45, duty=0.25))
    lead = []
    lead_notes = [523.3, 659.3, 784.0, 1046.5] * 12  # bright high
    for note in lead_notes:
        lead.extend(sine_wave(note, 0.1, sr, amp=0.4))
    pad = sine_wave(261.6, 8.0, sr, amp=0.2)
    noise_layer = noise(8.0, sr, amp=0.05, lowpass=True)
    music = mix(bass, lead, pad, noise_layer)
    fade = int(0.08 * sr)
    for i in range(fade):
        music[-i - 1] *= i / fade
    return music


def generate_music_verdant_monolith():
    """Verdant / jungle monolith - organic, mid-range, slightly warm."""
    sr = SAMPLE_RATE
    bass = []
    bass_notes = [55.0, 61.7, 73.4, 55.0] * 3
    for note in bass_notes:
        bass.extend(square_wave(note, 0.3, sr, amp=0.55, duty=0.35))
    lead = []
    lead_notes = [220.0, 277.2, 329.6, 392.0, 329.6, 277.2] * 6
    for note in lead_notes:
        lead.extend(square_wave(note, 0.15, sr, amp=0.3, duty=0.45))
    pad = sine_wave(110.0, 8.0, sr, amp=0.3)
    noise_layer = noise(8.0, sr, amp=0.06, lowpass=True)
    music = mix(bass, lead, pad, noise_layer)
    fade = int(0.12 * sr)
    for i in range(fade):
        music[-i - 1] *= i / fade
    return music


def generate_music_nebula_graveyard():
    """Nebula / graveyard - eerie, low drones, slow spooky."""
    sr = SAMPLE_RATE
    bass = []
    bass_notes = [49.0, 55.0, 61.7, 49.0] * 2
    for note in bass_notes:
        bass.extend(square_wave(note, 0.5, sr, amp=0.6, duty=0.2))
    lead = []
    lead_notes = [174.6, 196.0, 220.0, 174.6] * 4  # low mid
    for note in lead_notes:
        lead.extend(sine_wave(note, 0.25, sr, amp=0.25))
    pad = sine_wave(87.3, 8.0, sr, amp=0.35)
    noise_layer = noise(8.0, sr, amp=0.12, lowpass=True)
    music = mix(bass, lead, pad, noise_layer)
    fade = int(0.15 * sr)
    for i in range(fade):
        music[-i - 1] *= i / fade
    return music


def generate_music_magma_hive():
    """Magma / hive - aggressive, fast, fiery rhythm."""
    sr = SAMPLE_RATE
    bass = []
    bass_notes = [58.3, 65.4, 73.4, 58.3] * 6
    for note in bass_notes:
        bass.extend(square_wave(note, 0.18, sr, amp=0.65, duty=0.4))
    lead = []
    lead_notes = [293.7, 349.2, 392.0, 466.2] * 10
    for note in lead_notes:
        lead.extend(square_wave(note, 0.09, sr, amp=0.4, duty=0.25))
    pad = sine_wave(116.5, 8.0, sr, amp=0.2)
    noise_layer = noise(8.0, sr, amp=0.15, lowpass=False)
    music = mix(bass, lead, pad, noise_layer)
    fade = int(0.06 * sr)
    for i in range(fade):
        music[-i - 1] *= i / fade
    return music


def generate_music_citadel_run():
    """Citadel / fortress run - bold, marching, tense military."""
    sr = SAMPLE_RATE
    bass = []
    bass_notes = [61.7, 73.4, 82.4, 61.7] * 5
    for note in bass_notes:
        bass.extend(square_wave(note, 0.22, sr, amp=0.6, duty=0.35))
    lead = []
    lead_notes = [246.9, 293.7, 329.6, 392.0, 329.6, 293.7] * 7
    for note in lead_notes:
        lead.extend(square_wave(note, 0.11, sr, amp=0.38, duty=0.3))
    pad = sine_wave(123.5, 8.0, sr, amp=0.28)
    noise_layer = noise(8.0, sr, amp=0.07, lowpass=True)
    music = mix(bass, lead, pad, noise_layer)
    fade = int(0.09 * sr)
    for i in range(fade):
        music[-i - 1] *= i / fade
    return music


def generate_sfx_blaster():
    freqs = [880, 660]
    s = []
    for f in freqs:
        tone = square_wave(f, 0.06, amp=0.9, duty=0.2)
        s.extend(envelope(tone, attack=0.002, decay=0.01, sustain=0.3, release=0.04))
    return mix(s)


def generate_sfx_explosion():
    # Low noise burst + sine tail
    n = noise(0.25, amp=0.95, lowpass=True)
    tail = sine_wave(80, 0.4, amp=0.6)
    s = mix(n, tail)
    return envelope(s, attack=0.005, decay=0.05, sustain=0.4, release=0.35)


def generate_sfx_boost():
    # Rising whoosh
    s = []
    for i in range(int(0.4 * SAMPLE_RATE)):
        f = 200 + (i / (0.4 * SAMPLE_RATE)) * 600
        s.append(math.sin(2 * math.pi * f * i / SAMPLE_RATE) * 0.7 * MAX_AMP)
    n = noise(0.4, amp=0.3)
    return envelope(mix(s, n), attack=0.01, decay=0.1, sustain=0.6, release=0.2)


def generate_sfx_charge():
    # Charging hum, rising pitch
    s = []
    dur = 0.5
    n = int(dur * SAMPLE_RATE)
    for i in range(n):
        f = 120 + (i / n) * 400
        val = math.sin(2 * math.pi * f * i / SAMPLE_RATE) * 0.6
        s.append(val * MAX_AMP)
    return envelope(s, attack=0.05, decay=0.05, sustain=0.8, release=0.1)


def generate_sfx_hit():
    n = noise(0.08, amp=0.9)
    return envelope(n, attack=0.001, decay=0.02, sustain=0.2, release=0.05)


def generate_sfx_pickup():
    tones = [1200, 1500, 1800]
    s = []
    for f in tones:
        t = sine_wave(f, 0.04, amp=0.5)
        s.extend(envelope(t, attack=0.001, decay=0.005, sustain=0.4, release=0.03))
    return mix(s)


def generate_sfx_laser():
    """Sharp high laser for wraith/snipers."""
    s = []
    for f in [1200, 1400]:
        tone = square_wave(f, 0.05, amp=0.8, duty=0.1)
        s.extend(envelope(tone, attack=0.001, decay=0.005, sustain=0.2, release=0.03))
    n = noise(0.06, amp=0.4, lowpass=True)
    return mix(s, n)


def generate_sfx_menu_click():
    """Short UI click for menus."""
    t = square_wave(1200, 0.03, amp=0.6, duty=0.2)
    return envelope(t, attack=0.001, decay=0.005, sustain=0.1, release=0.02)


def generate_sfx_player_damage():
    """Dull thud for player hit, distinct from enemy hit."""
    n = noise(0.1, amp=0.7, lowpass=True)
    low = sine_wave(120, 0.12, amp=0.5)
    return envelope(mix(n, low), attack=0.005, decay=0.02, sustain=0.3, release=0.08)


def generate_sfx_boss_roar():
    """Low menacing for boss phase or spawn."""
    n = noise(0.3, amp=0.8, lowpass=True)
    low = sine_wave(60, 0.4, amp=0.5)
    return envelope(mix(n, low), attack=0.01, decay=0.05, sustain=0.5, release=0.2)


def generate_sfx_objective():
    """Positive chime for objective complete or pickup chain."""
    tones = [800, 1000, 1200]
    s = []
    for f in tones:
        t = sine_wave(f, 0.08, amp=0.5)
        s.extend(envelope(t, attack=0.001, decay=0.01, sustain=0.3, release=0.05))
    return mix(s)


def generate_sfx_hover():
    """Soft hover tone for menu/UI elements."""
    t = sine_wave(600, 0.04, amp=0.3)
    return envelope(t, attack=0.002, decay=0.01, sustain=0.2, release=0.02)


def generate_sfx_low_health():
    """Warning beep for low player health."""
    t = square_wave(300, 0.15, amp=0.6, duty=0.3)
    return envelope(t, attack=0.01, decay=0.05, sustain=0.4, release=0.1)


def main():
    out_dir = "public/assets/audio"
    files = {
        "music_border_orbit.wav": generate_music_border_orbit(),
        "music_glass_canyon.wav": generate_music_glass_canyon(),
        "music_verdant_monolith.wav": generate_music_verdant_monolith(),
        "music_nebula_graveyard.wav": generate_music_nebula_graveyard(),
        "music_magma_hive.wav": generate_music_magma_hive(),
        "music_citadel_run.wav": generate_music_citadel_run(),
        "sfx_blaster.wav": generate_sfx_blaster(),
        "sfx_explosion.wav": generate_sfx_explosion(),
        "sfx_boost.wav": generate_sfx_boost(),
        "sfx_charge.wav": generate_sfx_charge(),
        "sfx_hit.wav": generate_sfx_hit(),
        "sfx_pickup.wav": generate_sfx_pickup(),
        "sfx_laser.wav": generate_sfx_laser(),
        "sfx_menu_click.wav": generate_sfx_menu_click(),
        "sfx_player_damage.wav": generate_sfx_player_damage(),
        "sfx_boss_roar.wav": generate_sfx_boss_roar(),
        "sfx_objective.wav": generate_sfx_objective(),
        "sfx_hover.wav": generate_sfx_hover(),
        "sfx_low_health.wav": generate_sfx_low_health(),
    }
    for name, samples in files.items():
        path = os.path.join(out_dir, name)
        write_wav(path, samples)
        print(f"Generated {path} ({len(samples)/SAMPLE_RATE:.2f}s)")
    print(
        "All audio variations created. Update PreloadScene + code to use per-mission music."
    )


if __name__ == "__main__":
    main()
