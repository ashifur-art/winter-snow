"""Synthesizes the three original ambient loops in public/audio (no third-party samples).

Usage: python3 scripts/generate_audio.py   (needs numpy and ffmpeg)
"""
import subprocess
from pathlib import Path
import numpy as np

SR = 32000
OUT = Path(__file__).resolve().parent.parent / "public" / "audio"


def freq(midi):
    return 440.0 * 2 ** ((midi - 69) / 12)


def add(buf, start, mono, pan):
    """Mix into the stereo loop, wrapping past the end so the loop is seamless."""
    idx = (np.arange(len(mono)) + int(start * SR)) % len(buf)
    np.add.at(buf[:, 0], idx, mono * np.cos(pan * np.pi / 2))
    np.add.at(buf[:, 1], idx, mono * np.sin(pan * np.pi / 2))


def pad(midi, dur):
    t = np.arange(int(dur * SR)) / SR
    env = np.sin(np.pi * t / dur) ** 1.5
    f = freq(midi)
    wave = sum(np.sin(2 * np.pi * f * d * t) for d in (0.997, 1.0, 1.003)) / 3
    wave += 0.18 * np.sin(2 * np.pi * f * 2.001 * t)
    return wave * env


def bell(midi, dur=4.0):
    t = np.arange(int(dur * SR)) / SR
    f = freq(midi)
    wave = sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-t * d)
               for r, a, d in ((1, 1, 1.3), (2.76, 0.35, 2.6), (5.4, 0.12, 4.5)))
    return wave * np.minimum(1, t / 0.008) * np.minimum(1, (dur - t) / 0.3)


def track(name, chords, chord_len, bell_every, bell_gain, seed):
    rng = np.random.default_rng(seed)
    total = chord_len * len(chords)
    buf = np.zeros((int(total * SR), 2))
    for i, chord in enumerate(chords):
        for j, note in enumerate(chord):
            add(buf, i * chord_len - 2, pad(note, chord_len + 4) * (0.16 if j else 0.22), 0.2 + 0.6 * (j / len(chord)))
    t = 0.0
    while t < total:
        chord = chords[int(t // chord_len)]
        note = int(rng.choice(chord[1:])) + 24
        for k, gain in enumerate((1.0, 0.4, 0.18)):  # soft echoes
            add(buf, t + k * 0.55, bell(note) * bell_gain * gain, rng.uniform(0.15, 0.85))
        t += bell_every * float(rng.choice([0.5, 1, 1, 1.5]))
    # filtered wind, made periodic in the frequency domain
    f = np.fft.rfftfreq(len(buf), 1 / SR)
    shape = np.exp(-((f - 420) / 320) ** 2)
    swell = 0.6 + 0.4 * np.sin(2 * np.pi * np.arange(len(buf)) / len(buf) * 3)
    for c in range(2):
        wind = np.fft.irfft(shape * np.exp(2j * np.pi * rng.random(len(f))), len(buf))
        buf[:, c] += wind / np.abs(wind).max() * 0.05 * swell
    buf *= 0.7 / np.abs(buf).max()
    pcm = (buf * 32767).astype("<i2").tobytes()
    OUT.mkdir(parents=True, exist_ok=True)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "s16le", "-ar", str(SR), "-ac", "2", "-i", "-",
                    "-b:a", "112k", str(OUT / f"{name}.mp3")], input=pcm, check=True)


track("frozen-dawn", [[38, 57, 62, 66], [35, 54, 59, 62], [31, 55, 59, 62], [33, 52, 57, 61]], 12, 2.4, 0.11, 1)
track("aurora-drift", [[33, 52, 57, 60], [29, 53, 57, 60], [36, 55, 60, 64], [31, 50, 55, 59]], 13, 3.6, 0.08, 2)
track("crystal-garden", [[40, 59, 64, 68], [37, 56, 61, 64], [33, 57, 61, 64], [35, 54, 59, 63]], 10, 1.25, 0.12, 3)
