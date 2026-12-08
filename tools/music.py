"""Original background music synthesized with numpy: no samples, no licences, no copyright claims.

make_track(seconds, bpm, root_midi, mood, seed, path) writes a 48 kHz stereo WAV whose bar grid
starts at t=0, so a video that loops also loops musically.
"""
import wave
import numpy as np

SR = 48000

PROGS = {  # chord roots as semitones from the key root (minor keys)
    "energetic": [0, 8, 3, 10],   # i - VI - III - VII
    "dark": [0, 0, 8, 7],         # i - i - VI - V
    "chill": [0, 5, 8, 3],
}


def midi_hz(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def env(n, a, d, sus=0.0):
    t = np.arange(n) / SR
    e = np.where(t < a, t / max(a, 1e-4), np.exp(-(t - a) / max(d, 1e-4)))
    return np.maximum(e, sus * (t >= a))


def lowpass(x, alpha):
    # one-pole low-pass, vectorised via cumulative trick in chunks
    y = np.empty_like(x)
    acc = 0.0
    for i in range(0, len(x), 4096):
        seg = x[i:i + 4096]
        out = np.empty_like(seg)
        for j, v in enumerate(seg):
            acc += alpha * (v - acc)
            out[j] = acc
        y[i:i + 4096] = out
    return y


def kick(n):
    t = np.arange(n) / SR
    f = 50 + 110 * np.exp(-t * 28)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 9)


def clap(n, rng):
    t = np.arange(n) / SR
    noise = rng.uniform(-1, 1, n)
    burst = sum(np.exp(-np.maximum(t - k * 0.011, 0) * 60) * (t >= k * 0.011) for k in range(3))
    return noise * burst * 0.5


def hat(n, rng):
    t = np.arange(n) / SR
    noise = rng.uniform(-1, 1, n)
    noise = noise - np.concatenate([[0], noise[:-1]])  # crude high-pass
    return noise * np.exp(-t * 70) * 0.35


def saw(freq, n, detune=0.0):
    t = np.arange(n) / SR
    out = np.zeros(n)
    for d in (-detune, 0, detune):
        ph = (t * freq * (1 + d)) % 1.0
        out += 2 * ph - 1
    return out / 3


def make_track(seconds, bpm, root, mood, seed, path):
    rng = np.random.default_rng(seed)
    n = int(seconds * SR) + SR
    L = np.zeros(n)
    R = np.zeros(n)
    beat = 60.0 / bpm
    bar = beat * 4
    prog = PROGS.get(mood, PROGS["energetic"])
    nbars = int(np.ceil(n / SR / bar))

    def add(sig, start, gl=1.0, gr=1.0):
        i = int(start * SR)
        if i >= n:
            return
        sig = sig[: n - i]
        L[i:i + len(sig)] += sig * gl
        R[i:i + len(sig)] += sig * gr

    k, c, h = kick(int(0.5 * SR)), clap(int(0.3 * SR), rng), hat(int(0.08 * SR), rng)
    for b in range(nbars):
        t0 = b * bar
        chord_root = root + prog[b % len(prog)]
        # drums
        kicks = [0, 2.5] if b % 2 == 0 else [0, 1.75, 2.5]
        for kb in kicks:
            add(k * 0.9, t0 + kb * beat)
        for cb in (1, 3):
            add(c * 0.55, t0 + cb * beat, 0.9, 1.0)
        for i8 in range(8):
            vel = 0.55 if i8 % 2 else 0.85
            add(h * vel, t0 + i8 * beat / 2 + (0.01 if i8 % 2 else 0), 0.7, 1.0)
        # sub bass on 8ths following the chord root
        for i8 in range(8):
            if i8 in (1, 5):
                continue
            nb = int(beat / 2 * SR * 0.9)
            tt = np.arange(nb) / SR
            f = midi_hz(chord_root - 24)
            bass = np.sin(2 * np.pi * f * tt) + 0.25 * np.sin(4 * np.pi * f * tt)
            add(bass * env(nb, 0.005, 0.18, 0.4) * 0.45, t0 + i8 * beat / 2)
        # pad chord (minor triad + 7th), whole bar
        nb = int(bar * SR)
        pad = np.zeros(nb)
        for iv in (0, 3, 7, 10):
            pad += saw(midi_hz(chord_root + iv), nb, 0.004)
        pad = pad * env(nb, 0.08, 3.0, 0.6) * 0.09
        add(pad, t0, 1.0, 0.85)
        # arpeggio pluck on 16ths, sparse
        for i16 in range(16):
            if rng.random() < 0.55:
                continue
            note = chord_root + 12 + [0, 3, 7, 10, 12][rng.integers(0, 5)]
            nb2 = int(0.18 * SR)
            tt = np.arange(nb2) / SR
            pl = np.sign(np.sin(2 * np.pi * midi_hz(note) * tt)) * env(nb2, 0.002, 0.07) * 0.06
            add(pl, t0 + i16 * beat / 4, 0.6 if i16 % 2 else 1.0, 1.0 if i16 % 2 else 0.6)

    L = lowpass(L, 0.35)
    R = lowpass(R, 0.35)
    st = np.stack([L, R], axis=1)[: int(seconds * SR)]
    st = np.tanh(st * 1.2)  # soft clip / glue
    st /= max(1e-6, np.abs(st).max()) / 0.8
    # short fades so the loop point never clicks
    f = int(0.02 * SR)
    st[:f] *= np.linspace(0, 1, f)[:, None]
    st[-f:] *= np.linspace(1, 0, f)[:, None]
    pcm = (st * 32767).astype("<i2")
    with wave.open(path, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())


if __name__ == "__main__":
    import sys
    make_track(float(sys.argv[2]) if len(sys.argv) > 2 else 20, 112, 57, "energetic", 1, sys.argv[1])
