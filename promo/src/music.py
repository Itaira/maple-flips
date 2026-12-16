"""Synthesizes an original, upbeat chiptune bed for the promo. Usage: python3 music.py <seconds> <out.wav>"""
import sys, wave
import numpy as np

SR = 48000
BPM = 118
BEAT = 60 / BPM
DUR = float(sys.argv[1]) if len(sys.argv) > 1 else 70
OUT = sys.argv[2] if len(sys.argv) > 2 else "music.wav"
N = int(SR * DUR)
rng = np.random.default_rng(7)

def hz(m): return 440 * 2 ** ((m - 69) / 12)

def pulse(f, n, duty=0.25):
    t = np.arange(n) / SR
    ph = (t * f) % 1
    return np.where(ph < duty, 1.0, -1.0)

def tri(f, n):
    t = np.arange(n) / SR
    return 2 * np.abs(2 * ((t * f) % 1) - 1) - 1

def env(n, a=0.004, d=0.08, s=0.55, r=0.05):
    e = np.ones(n) * s
    ai, di, ri = int(a * SR), int(d * SR), int(r * SR)
    e[:ai] = np.linspace(0, 1, ai) if ai else 1
    e[ai:ai + di] = np.linspace(1, s, len(e[ai:ai + di]))
    if ri and n > ri: e[-ri:] *= np.linspace(1, 0, ri)
    return e

mix = np.zeros(N)
def add(sig, start_s, gain):
    i = int(start_s * SR)
    if i >= N: return
    j = min(N, i + len(sig))
    mix[i:j] += sig[: j - i] * gain

# I–V–vi–IV in D major, one chord per bar (4 beats).
CHORDS = [(62, [62, 66, 69]), (69, [69, 73, 76]), (71, [71, 74, 78]), (67, [67, 71, 74])]
# Lead melody per 4-bar phrase, as (beat offset, midi, beats). Two variations alternate.
MEL_A = [(0, 78, .5), (.5, 81, .5), (1, 78, .5), (1.5, 76, .5), (2, 74, 1), (3, 76, 1),
         (4, 76, .5), (4.5, 78, .5), (5, 81, 1), (6, 85, 1.5), (7.5, 83, .5),
         (8, 83, .5), (8.5, 81, .5), (9, 78, 1), (10, 81, .5), (10.5, 78, .5), (11, 74, 1),
         (12, 79, .5), (12.5, 78, .5), (13, 76, .5), (13.5, 74, .5), (14, 76, 2)]
MEL_B = [(0, 81, .75), (.75, 78, .75), (1.5, 81, .5), (2, 86, 1.5), (3.5, 85, .5),
         (4, 85, .5), (4.5, 83, .5), (5, 81, .5), (5.5, 83, .5), (6, 85, 2),
         (8, 86, .5), (8.5, 85, .5), (9, 83, .5), (9.5, 81, .5), (10, 78, 1), (11, 81, 1),
         (12, 83, .75), (12.75, 81, .75), (13.5, 79, .5), (14, 78, .5), (14.5, 76, .5), (15, 74, 1)]

bars = int(DUR / (4 * BEAT)) + 1
for bar in range(bars):
    t0 = bar * 4 * BEAT
    root, tones = CHORDS[bar % 4]
    # Arpeggio: 16ths, quiet, always on.
    for k in range(16):
        m = tones[[0, 1, 2, 1][k % 4]] + (12 if k % 8 >= 4 else 0)
        n = int(BEAT / 4 * SR)
        add(pulse(hz(m), n, 0.125) * env(n, d=0.05, s=0.25, r=0.02), t0 + k * BEAT / 4, 0.045)
    # Bass: triangle, eighths with an octave bounce, from bar 1.
    if bar >= 1:
        for k in range(8):
            m = root - 24 + (12 if k % 2 else 0)
            n = int(BEAT / 2 * SR * 0.9)
            add(tri(hz(m), n) * env(n, d=0.1, s=0.7, r=0.03), t0 + k * BEAT / 2, 0.22)
    # Drums from bar 2.
    if bar >= 2:
        for k in range(4):
            kt = t0 + k * BEAT
            if k in (0, 2) or (k == 3 and bar % 2):
                n = int(0.16 * SR); t = np.arange(n) / SR
                f = 50 + 120 * np.exp(-t * 35)
                add(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 18), kt + (BEAT / 2 if k == 3 else 0), 0.42)
            if k in (1, 3):
                n = int(0.14 * SR); t = np.arange(n) / SR
                add(rng.uniform(-1, 1, n) * np.exp(-t * 26) * 0.8 + np.sin(2 * np.pi * 190 * t) * np.exp(-t * 30) * 0.4, kt, 0.2)
            for h in (0, 0.5):
                n = int(0.04 * SR); t = np.arange(n) / SR
                w = rng.uniform(-1, 1, n); w = np.diff(np.concatenate([[0], w]))  # crude high-pass
                add(w * np.exp(-t * 90), kt + h * BEAT, 0.07)
    # Lead from bar 4, in 4-bar phrases.
    if bar >= 4 and bar % 4 == 0:
        mel = MEL_A if (bar // 4) % 2 else MEL_B
        for b, m, ln in mel:
            n = int(ln * BEAT * SR * 0.92); t = np.arange(n) / SR
            vib = 1 + 0.004 * np.sin(2 * np.pi * 5.5 * t) * np.clip(t * 4, 0, 1)
            ph = np.cumsum(hz(m) * vib) / SR % 1
            sig = np.where(ph < 0.25, 1.0, -1.0) * env(n, d=0.12, s=0.6, r=0.06)
            add(sig, t0 + b * BEAT, 0.075)
            add(sig, t0 + b * BEAT + 0.75 * BEAT, 0.022)  # echo

# Soften the square edges (one-pole low-pass), gentle limiter, fades.
from scipy.signal import lfilter
a = 0.38; y = lfilter([a], [1, -(1 - a)], mix)
y = np.tanh(y * 1.6) / np.tanh(1.6)
y *= 0.82 / max(1e-6, np.abs(y).max())
fi, fo = int(0.3 * SR), int(3.0 * SR)
y[:fi] *= np.linspace(0, 1, fi); y[-fo:] *= np.linspace(1, 0, fo) ** 1.5
pcm = (np.repeat(y[:, None], 2, axis=1) * 32767).astype(np.int16)
with wave.open(OUT, "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
print(f"wrote {OUT} ({DUR:.1f}s)")
