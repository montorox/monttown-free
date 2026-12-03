"""Synthesise the cartoon SFX kit with numpy (no downloads, no accounts): pop, boing, whoosh, coins, slam, sparkle, step."""
import numpy as np, soundfile as sf
SR = 48000; rng = np.random.default_rng(7)
def env(n, a=0.004, r=0.1):
    t = np.arange(n) / SR; e = np.minimum(1, t / a) * np.exp(-t / r); return e
def tone(f0, f1, dur, r=0.08, shape="sine"):
    n = int(dur * SR); t = np.arange(n) / SR; f = np.geomspace(f0, f1, n); ph = 2 * np.pi * np.cumsum(f) / SR
    w = np.sin(ph) if shape == "sine" else np.sign(np.sin(ph)) * 0.4 + np.sin(ph) * 0.6
    return w * env(n, 0.002, r)
def lp(x, k=0.15):
    y = np.zeros_like(x); a = 0
    for i, v in enumerate(x): a += k * (v - a); y[i] = a
    return y
def mix(*xs):
    n = max(len(x) for x in xs); y = np.zeros(n)
    for x in xs: y[: len(x)] += x
    return y
def norm(x, db=-6): return x / (np.abs(x).max() + 1e-9) * 10 ** (db / 20)
def save(name, x, db=-6):
    x = np.concatenate([norm(x, db), np.zeros(int(0.05 * SR))]); sf.write(f"public/sfx/{name}.wav", x.astype(np.float32), SR)
save("pop", mix(tone(900, 260, 0.12, 0.035), 0.3 * tone(1800, 520, 0.08, 0.02)))
n = int(0.5 * SR); t = np.arange(n) / SR
save("boing", np.sin(2 * np.pi * (220 * t + 60 * np.sin(2 * np.pi * 9 * t) / (2 * np.pi * 9) * 6)) * env(n, 0.003, 0.18))
noise = rng.standard_normal(int(0.45 * SR)); sweep = np.sin(np.linspace(0, np.pi, len(noise)))
wh = np.zeros_like(noise); a = 0
for i, v in enumerate(noise): k = 0.02 + 0.25 * sweep[i]; a += k * (v - a); wh[i] = a
save("whoosh", wh * sweep ** 1.5, -9)
coins = np.zeros(int(0.9 * SR))
for j in range(9):
    st = int(rng.uniform(0, 0.6) * SR); f0 = rng.uniform(2600, 4200); c = mix(tone(f0, f0 * 0.98, 0.25, 0.06), 0.5 * tone(f0 * 1.5, f0 * 1.47, 0.2, 0.04))
    coins[st: st + len(c)] += c[: len(coins) - st] * rng.uniform(0.5, 1)
save("coins", coins, -8)
thud = tone(140, 50, 0.35, 0.12) + 0.6 * lp(rng.standard_normal(int(0.35 * SR)), 0.3) * env(int(0.35 * SR), 0.001, 0.05)
save("slam", thud, -4)
sp = np.zeros(int(0.8 * SR))
for j, f0 in enumerate([1568, 1976, 2349, 3136]):
    c = tone(f0, f0, 0.6, 0.18); st = int(j * 0.06 * SR); sp[st: st + len(c)] += c[: len(sp) - st]
save("sparkle", sp, -10)
save("step", tone(300, 120, 0.06, 0.02), -14)
save("tick", tone(2000, 1800, 0.03, 0.008), -12)
print("sfx ok")
