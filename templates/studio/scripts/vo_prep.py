"""Voice prep: join parts, trim pauses measured on the audio (not from word gaps), remap word times, level to
-14 LUFS with measured gain + a true-peak-ish limiter, measure again.
usage: .venv/bin/python scripts/vo_prep.py <words.raw.json> <out.wav> <out_words.json> part1.wav [part2.wav ...]
Pauses longer than MAXP are shortened to KEEP (inside real silence only); lead-in trimmed so the voice starts at once."""
import json, sys
import numpy as np, soundfile as sf, pyloudnorm as pyln
from scipy.ndimage import minimum_filter1d
MAXP, KEEP, FADE, TARGET, CEIL = 0.35, 0.26, 0.012, -14.0, 10 ** (-1.2 / 20)
wj, out_wav, out_words, parts = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4:]
xs = []; sr = None
for p in parts:
    x, r = sf.read(p, dtype="float32"); sr = sr or r; assert r == sr; xs.append(x if x.ndim == 1 else x.mean(1))
x = np.concatenate(xs)
# envelope: 10 ms RMS in dB
hop = int(sr * 0.01); n = len(x) // hop
rms = np.sqrt(np.mean(x[: n * hop].reshape(n, hop) ** 2, axis=1) + 1e-12); db = 20 * np.log10(rms)
floor = np.percentile(db, 8); speech = np.percentile(db, 70)
thr = max(floor + 12, speech - 27)  # breaths count as pause
quiet = db < thr
print(f"noise floor {floor:.1f} dB, speech {speech:.1f} dB, silence threshold {thr:.1f} dB")
# silence runs
runs = []; i = 0
while i < n:
    if quiet[i]:
        j = i
        while j < n and quiet[j]: j += 1
        runs.append((i * 0.01, j * 0.01)); i = j
    else: i += 1
dur = len(x) / sr
cuts = []  # (start, end) of audio to remove
for a, b in runs:
    if a <= 0.001: cuts.append((0.0, max(0.0, b - 0.04))); continue           # lead-in
    if b >= dur - 0.011: cuts.append((a + 0.25, dur)); continue               # tail
    if b - a > MAXP: cuts.append((a + KEEP / 2, b - KEEP / 2))
cuts = [(a, b) for a, b in cuts if b - a > 0.02]
# build output with short crossfades at each cut
segs = []; prev = 0.0
for a, b in cuts: segs.append((prev, a)); prev = b
segs.append((prev, dur))
fl = int(FADE * sr); pieces = []
for k, (a, b) in enumerate(segs):
    s = x[int(a * sr): int(b * sr)].copy()
    if len(s) == 0: continue
    if k > 0 and len(s) > fl: s[:fl] *= np.linspace(0, 1, fl)
    if k < len(segs) - 1 and len(s) > fl: s[-fl:] *= np.linspace(1, 0, fl)
    pieces.append(s)
y = np.concatenate(pieces)
def remap(t):
    shift = 0.0
    for a, b in cuts:
        if t >= b: shift += b - a
        elif t > a: return a - shift
    return t - shift
words = json.load(open(wj))
ow = [{"w": w["w"], "s": round(max(0, remap(w["s"])), 3), "e": round(max(0, remap(w["e"])), 3)} for w in words]
# loudness: measured gain + limiter, iterate
meter = pyln.Meter(sr)
def limit(z):
    need = np.minimum(1.0, CEIL / np.maximum(np.abs(z), 1e-9))
    look = int(sr * 0.004); g = minimum_filter1d(need, size=2 * look + 1)
    # smooth release (one-pole) going forward, instant attack (already looked ahead)
    a = np.exp(-1 / (sr * 0.06)); out = np.empty_like(g); cur = 1.0
    for idx in range(0, len(g), 256):
        blk = g[idx: idx + 256]; m = blk.min()
        cur = m if m < cur else cur * a ** 256 + (1 - a ** 256) * min(1.0, m)
        out[idx: idx + 256] = np.minimum(blk, cur)
    return z * out
z = y.copy()
for it in range(4):
    L = meter.integrated_loudness(z); print(f"pass {it}: {L:.2f} LUFS")
    if abs(L - TARGET) < 0.15 and np.abs(z).max() <= CEIL * 1.001: break
    z = limit(z * 10 ** ((TARGET - L) / 20))
L = meter.integrated_loudness(z)
sf.write(out_wav, z, sr, subtype="PCM_24")
json.dump(ow, open(out_words, "w"))
gaps = [ow[i + 1]["s"] - ow[i]["e"] for i in range(len(ow) - 1)]
print(f"in {dur:.2f}s -> out {len(z)/sr:.2f}s, {len(cuts)} cuts, final {L:.2f} LUFS, peak {20*np.log10(np.abs(z).max()):.2f} dBFS, max word gap {max(gaps):.2f}s (word gaps overstate pauses after numbers)")
# measure the longest pause on the output audio itself
h2 = int(sr * 0.01); n2 = len(z) // h2
d2 = 20 * np.log10(np.sqrt(np.mean(z[: n2 * h2].reshape(n2, h2) ** 2, axis=1) + 1e-12))
q2 = d2 < (thr + (TARGET - L) * 0 + 20 * np.log10(10 ** ((L - meter.integrated_loudness(y)) / 20)))
best = cur = 0
for v in q2[5:-30]:
    cur = cur + 1 if v else 0; best = max(best, cur)
print(f"longest pause on the audio: {best * 0.01:.2f}s")
