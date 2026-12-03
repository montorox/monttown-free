"""Original bouncy toy-town music bed, synthesised with numpy (no samples, no licences).
Bass-led: plucky bass on the root/fifth, soft kick on 1 and 3, marimba chords on the off-beats, shaker 8ths, and a
simple marimba melody in B sections. 112 BPM, C major, I-V-vi-IV / vi-IV-I-V. Levelled to sit ~26 dB under a -14 LUFS voice-over (quiet, so the voice always leads).
usage: python scripts/make_music.py <seconds> <out.wav> [--seed N] [--lufs -32]
"""
import sys, argparse, numpy as np, soundfile as sf, pyloudnorm as pyln
from scipy.signal import butter, sosfilt

SR = 48000
ap = argparse.ArgumentParser(); ap.add_argument("secs", type=float); ap.add_argument("out")
ap.add_argument("--seed", type=int, default=3); ap.add_argument("--lufs", type=float, default=-40.0); ap.add_argument("--bpm", type=float, default=112)
a = ap.parse_args(); rng = np.random.default_rng(a.seed)
BEAT = 60 / a.bpm; BAR = 4 * BEAT; N = int((a.secs + 2) * SR); out = np.zeros((N, 2))
midi = lambda m: 440 * 2 ** ((m - 69) / 12)

def add(x, t0, pan=0.0, g=1.0):
    i = int(t0 * SR); j = min(N, i + len(x))
    if i >= N or j <= i: return
    out[i:j, 0] += x[: j - i] * g * (1 - max(0, pan)); out[i:j, 1] += x[: j - i] * g * (1 + min(0, pan))

def bass(m, dur):
    n = int(dur * SR); t = np.arange(n) / SR; f = midi(m)
    w = np.sin(2 * np.pi * f * t) + 0.35 * np.sin(4 * np.pi * f * t) + 0.12 * np.sign(np.sin(2 * np.pi * f * t))
    e = np.minimum(1, t / 0.004) * np.exp(-t / 0.22) * np.minimum(1, (dur - t) / 0.02).clip(0)
    return sosfilt(butter(2, 900, fs=SR, output="sos"), w * e)

def marimba(m, dur=0.5, br=1.0):
    n = int(dur * SR); t = np.arange(n) / SR; f = midi(m)
    w = np.sin(2 * np.pi * f * t) * np.exp(-t / (0.16 * br)) + 0.25 * np.sin(2 * np.pi * f * 3.93 * t) * np.exp(-t / 0.03)
    return w * np.minimum(1, t / 0.002)

def kick():
    n = int(0.25 * SR); t = np.arange(n) / SR; f = 50 + 90 * np.exp(-t / 0.03)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.09)

def shaker(acc):
    n = int(0.07 * SR); x = rng.standard_normal(n) * np.exp(-np.arange(n) / SR / 0.018)
    return sosfilt(butter(2, [5000, 11000], btype="band", fs=SR, output="sos"), x) * acc

def snap():
    n = int(0.12 * SR); t = np.arange(n) / SR
    return sosfilt(butter(2, [1200, 6000], btype="band", fs=SR, output="sos"), rng.standard_normal(n)) * np.exp(-t / 0.035)

# chords as (root midi, triad offsets)
A = [(48, (0, 4, 7)), (43, (0, 4, 7)), (45, (0, 3, 7)), (41, (0, 4, 7))]      # C G Am F
B = [(45, (0, 3, 7)), (41, (0, 4, 7)), (48, (0, 4, 7)), (43, (0, 4, 7))]      # Am F C G
MEL = [[76, None, 79, 76, 74, None, 72, None], [74, None, 71, 74, 79, None, None, None],
       [72, None, 76, 72, 69, None, 72, 74], [72, None, 69, None, 72, None, None, None]]
K = KICK = kick(); SN = snap()
bars = int(np.ceil(a.secs / BAR)) + 1
for b in range(bars):
    t0 = b * BAR; sec = (b // 8) % 4                      # 8-bar sections: A, A', B, A''  (B has melody)
    prog = B if sec == 2 else A; root, tri = prog[b % 4]
    intro = b < 2
    # bass: root on 1, octave pop on the "and" of 2, fifth on 3, walk-up on 4 every 4th bar
    pat = [(0, root, .45), (1.5, root + 12, .3), (2, root + 7, .45), (3, root, .4)]
    if b % 4 == 3: pat[-1:] = [(3, root + 4, .22), (3.5, root + 5, .22)]
    if not intro:
        for bt, m, d in pat: add(bass(m - 12 + 12, d * BEAT * 2), t0 + bt * BEAT, 0, 0.55)
        for bt in (0, 2): add(K, t0 + bt * BEAT, 0, 0.5)
        for bt in (1, 3): add(SN, t0 + bt * BEAT, 0.1, 0.18)
    # shaker 8ths with swing-ish accent
    for k in range(8): add(shaker(0.9 if k % 2 else 0.5), t0 + k * BEAT / 2 + (0.02 if k % 2 else 0), 0.35, 0.10)
    # marimba off-beat chord stabs
    for bt in (0.5, 1.5, 2.5, 3.5):
        for o in tri: add(marimba(root + 12 + o, 0.35, 0.8), t0 + bt * BEAT, -0.3, 0.11)
    # melody in B section, and a little 2-note answer at the end of every 4 bars elsewhere
    if sec == 2:
        for k, m in enumerate(MEL[b % 4]):
            if m: add(marimba(m, 0.6, 1.4), t0 + k * BEAT / 2, 0.2, 0.17)
    elif b % 4 == 3 and not intro:
        add(marimba(79, 0.4), t0 + 3 * BEAT, 0.25, 0.12); add(marimba(84, 0.6), t0 + 3.5 * BEAT, 0.25, 0.12)

out = out[: int(a.secs * SR)]
# fades: 1 s in, 2.5 s out
n = len(out); fi = int(1.0 * SR); fo = int(2.5 * SR)
out[:fi] *= np.linspace(0, 1, fi)[:, None]; out[-fo:] *= np.linspace(1, 0, fo)[:, None]
# warm it: gentle low-pass to stay out of the voice's presence range
out = sosfilt(butter(2, 7000, fs=SR, output="sos"), out, axis=0)
meter = pyln.Meter(SR); lu = meter.integrated_loudness(out)
out *= 10 ** ((a.lufs - lu) / 20)
print(f"music {a.secs:.1f}s  {lu:.1f} -> {meter.integrated_loudness(out):.1f} LUFS  peak {20*np.log10(np.abs(out).max()):.1f} dBFS")
sf.write(a.out, out.astype(np.float32), SR)
