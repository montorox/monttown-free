// Pure-function animation helpers: everything here depends only on the frame number.
export const FPS = 30;
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const easeInOut = (t: number) => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
export const easeOut = (t: number) => 1 - Math.pow(1 - clamp(t), 3);
export const easeIn = (t: number) => Math.pow(clamp(t), 3);
export const easeOutBack = (t: number, s = 1.70158) => { t = clamp(t) - 1; return t * t * ((s + 1) * t + s) + 1; };
export const prog = (f: number, start: number, dur: number) => clamp((f - start) / Math.max(1, dur));
/** Appear pop: 0 -> 108 % -> 100 % (0.12 s up, 0.08 s settle). Returns scale. */
export const popIn = (f: number, at: number) => {
  const t = (f - at) / FPS;
  if (t <= 0) return 0;
  if (t < 0.12) return lerp(0, 1.08, easeOut(t / 0.12));
  if (t < 0.2) return lerp(1.08, 1, easeInOut((t - 0.12) / 0.08));
  return 1;
};
/** Squash-and-stretch accent on an existing object: 95 % -> 108 % -> 100 % over 0.18 s. Returns [sx, sy]. */
export const squash = (f: number, at: number): [number, number] => {
  const t = (f - at) / FPS;
  if (t < 0 || t > 0.18) return [1, 1];
  let y: number;
  if (t < 0.05) y = lerp(1, 0.95, t / 0.05);
  else if (t < 0.11) y = lerp(0.95, 1.08, easeOut((t - 0.05) / 0.06));
  else y = lerp(1.08, 1, easeInOut((t - 0.11) / 0.07));
  return [1 / Math.sqrt(y), y];
};
/** Damped spring toward 1 after an arrival (overshoot), t in seconds. */
export const overshoot = (t: number, freq = 2.4, damp = 5.5) => (t <= 0 ? 0 : 1 - Math.exp(-damp * t) * Math.cos(freq * 2 * Math.PI * t));
/** Deterministic hash -> [0,1). */
export const hash = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
/** Blink amount 0..1 for a seed: blinks every 2-4 s, each 0.15 s long. */
export const blinkAt = (f: number, seed: number) => {
  const t = f / FPS; let tb = hash(seed) * 2;
  for (let i = 0; i < 400 && tb < t + 1; i++) {
    const d = t - tb;
    if (d >= 0 && d < 0.15) return Math.sin((d / 0.15) * Math.PI);
    tb += 2 + hash(seed * 13 + i) * 2;
  }
  return 0;
};
/** Breathing: a 2 % squash every 1.5 s. Returns [sx, sy]. */
export const breathe = (f: number, seed: number): [number, number] => {
  const p = Math.sin(((f / FPS) / 1.5) * 2 * Math.PI + seed * 2.1);
  return [1 - 0.008 * p, 1 + 0.02 * p];
};
/** Keyframed value with easing between keys. keys: [frame, value][] sorted. */
export const keys1 = (f: number, k: [number, number][], ease = easeInOut) => {
  if (f <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) if (f <= k[i][0]) {
    const [f0, v0] = k[i - 1], [f1, v1] = k[i];
    return lerp(v0, v1, ease((f - f0) / Math.max(1, f1 - f0)));
  }
  return k[k.length - 1][1];
};
