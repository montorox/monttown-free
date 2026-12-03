// Story-writing helpers. A shot is data: its frame range, camera keys, the cast's poses and the gags, all
// pure functions of the frame. Cues come from the voice's word times, never from guesses.
import { CharState } from "./character";
import { Emotion } from "./face";
import { Cam, Fx2D, CoinState, PropState, Plan } from "./plan";
import { FPS, easeInOut, lerp, popIn, squash, overshoot, clamp, easeOut } from "./anim";
import { Word } from "./Overlay";

const norm = (s: string) => s.toLowerCase().replace(/[’']/g, "").replace(/[^a-z0-9]/g, "");
/** Sequential cue finder: cue("marched into") returns the frame of the first word of the next match. */
export const makeCuer = (words: Word[], start = 0) => {
  const W = words.map((w) => norm(w.w)); let pos = start;
  const find = (phrase: string, from: number) => {
    const P = phrase.split(/\s+/).map(norm).filter(Boolean);
    for (let i = from; i < W.length; i++) {
      // allow a whisper split like "2" ",600": join tokens greedily
      let j = i, k = 0;
      while (k < P.length && j < W.length) {
        if (W[j] === P[k]) { j++; k++; continue; }
        let acc = W[j], jj = j + 1;
        while (acc.length < P[k].length && jj < W.length) acc += W[jj++];
        if (acc === P[k]) { j = jj; k++; continue; }
        break;
      }
      if (k === P.length) return { i, end: j - 1 };
    }
    throw new Error(`cue not found: "${phrase}" after word ${from} (${words[from]?.w})`);
  };
  const cue = (phrase: string, which: "s" | "e" = "s") => { const r = find(phrase, pos); pos = r.i + 1; return Math.round((which === "s" ? words[r.i].s : words[r.end].e) * FPS); };
  const peek = (phrase: string) => Math.round(words[find(phrase, pos).i].s * FPS);
  const endOf = (phrase: string) => { const r = find(phrase, pos); pos = r.end + 1; return Math.round(words[r.end].e * FPS); };
  return { cue, peek, endOf, at: () => pos, index: (phrase: string) => find(phrase, pos).i };
};

/** Keyframed number with ease-in-out between keys (holds outside). */
export const kf = (f: number, keys: [number, number][]) => {
  if (f <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (f <= keys[i][0]) {
    const [a, va] = keys[i - 1], [b, vb] = keys[i]; return lerp(va, vb, easeInOut((f - a) / Math.max(1, b - a)));
  }
  return keys[keys.length - 1][1];
};
/** Camera keys: each key is reached at its frame; moves start `dur` frames before. Pans/trucks >= 24 frames
 *  (0.8 s, faster strobes without motion blur); pure push-ins/pull-backs may be as quick as 18 (0.6 s). */
export type CamKey = { f: number; dur?: number } & Cam;
export const camAt = (f: number, keys: CamKey[]): Cam => {
  let cur: Cam = keys[0];
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i], pan = Math.abs((k.x ?? 0) - (cur.x ?? 0)) > 0.3 || Math.abs((k.yaw ?? 0) - (cur.yaw ?? 0)) > 0.05;
    const dur = Math.max(pan ? 24 : 18, k.dur ?? 30), s = k.f - dur;
    if (f <= s) break;
    const t = easeInOut((f - s) / dur), prev = cur;
    const L = (a?: number, b?: number, d = 0) => lerp(a ?? d, b ?? d, t);
    cur = { x: L(prev.x, k.x), z: L(prev.z, k.z), k: L(prev.k, k.k, 1), yaw: L(prev.yaw, k.yaw), dy: L(prev.dy, k.dy), lift: L(prev.lift, k.lift) };
    if (f < k.f) return cur;
    cur = k;
  }
  return cur;
};
/** Step value: last [frame, value] at or before f. */
export const step = <T,>(f: number, list: [number, T][], dflt: T): T => { let v = dflt; for (const [a, x] of list) if (f >= a) v = x; return v; };
export const emo = (f: number, list: [number, Emotion][], d: Emotion = "neutral") => step(f, list, d);
/** Walk/run from x0 to x1 between frames a and b; returns { x, run }. */
export const travel = (f: number, a: number, b: number, x0: number, x1: number) => {
  const t = clamp((f - a) / Math.max(1, b - a)); const moving = f > a && f < b;
  return { x: lerp(x0, x1, easeInOut(t)), run: moving ? 1 : 0, yaw: moving ? (x1 > x0 ? 0.35 : -0.35) : 0 };
};
/** Scale track: pops in at `at`, grows/shrinks with overshoot at given frames. */
export const scaleTrack = (f: number, at: number, changes: [number, number][] = [], base = 1) => {
  if (f < at) return 0;
  let val = base, cur = base;
  for (const [fa, to] of changes) { if (f < fa) break; const o = overshoot((f - fa) / FPS, 2.0, 6); val = cur + (to - cur) * o; cur = to; }
  return val * popIn(f, at);
};
export const accent = (f: number, ats: number[]): [number, number] => {
  let r: [number, number] = [1, 1];
  for (const a of ats) { const q = squash(f, a); if (q[1] !== 1) r = q; }
  return r;
};
/** Make every character look toward the focus character (or the camera if it is the focus). */
export const lookAll = (chars: Record<string, CharState>, focus?: string) => {
  const fc = focus ? chars[focus] : undefined;
  for (const [id, c] of Object.entries(chars)) {
    if (c.lookX !== undefined) continue;
    if (!fc || id === focus) { c.lookX = 0; continue; }
    c.lookX = clamp((fc.x - c.x) / 4, -1, 1);
  }
  return chars;
};
export type Shot = { from: number; to: number; flags?: Plan["flags"]; cam: CamKey[]; black?: number; // black: frame from which the shot cuts to black
  pose: (f: number) => { chars: Record<string, CharState>; focus?: string; fx?: Fx2D[]; coins?: CoinState[]; props?: Record<string, PropState> } };
export const planFrom = (shots: Shot[], total: number) => (f: number): Plan => {
  const sh = shots.find((s) => f >= s.from && f < s.to) ?? shots[shots.length - 1];
  if (f >= total - 0 || (sh.black !== undefined && f >= sh.black)) return { cam: sh.cam[0], chars: {}, black: true };
  const p = sh.pose(f);
  return { cam: camAt(f, sh.cam), flags: sh.flags, chars: lookAll(p.chars, p.focus), fx: p.fx, coins: p.coins, props: p.props };
};
export const sec = (s: number) => Math.round(s * FPS);
export { easeOut, lerp, clamp, popIn };
