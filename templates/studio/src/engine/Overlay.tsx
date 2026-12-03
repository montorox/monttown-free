// HTML layer on top of the canvas: captions (one or two words, Lilita One, white with a 7 px navy outline and a
// hard drop shadow, each word popping on its own start time) and the 2D gags (number signs, speed-line bursts,
// question boxes, sparkles, stamps), anchored to world points projected through the same camera.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Layout } from "./layout";
import { Plan, project, Fx2D, Vec } from "./plan";
import { FPS, clamp, easeOut, lerp, easeOutBack, hash } from "./anim";

export type Word = { w: string; s: number; e: number };
export type Chunk = { words: (Word & { color?: string })[]; s: number; e: number };
export const COLORS = { y: "#FFD12E", r: "#FF4A4A", g: "#6EE87A" } as const;
const NAVY = "#1F2340";

/** Split words into captions of one or two words (break after punctuation, keep short pairs). */
export const chunkWords = (words: Word[], colorOf: (w: string, i: number) => string | undefined, maxChars = 13): Chunk[] => {
  const out: Chunk[] = []; let cur: Chunk | null = null;
  words.forEach((w, i) => {
    const clean = w.w.replace(/^[\s"“]+|[\s"”]+$/g, "");
    const item = { ...w, w: clean, color: colorOf(clean, i) };
    const prevPunct = cur && /[.,!?;:…]$/.test(cur.words[cur.words.length - 1].w);
    const gap = cur ? w.s - cur.e : 0;
    if (!cur || cur.words.length >= 2 || prevPunct || gap > 0.3 || (cur.words[0].w.length + clean.length + 1) > maxChars) {
      cur = { words: [item], s: w.s, e: w.e }; out.push(cur);
    } else { cur.words.push(item); cur.e = w.e; }
  });
  for (let i = 0; i < out.length; i++) out[i].e = i + 1 < out.length ? Math.min(out[i + 1].s, out[i].e + 0.6) : out[i].e + 0.5;
  return out;
};

const popScale = (t: number) => (t <= 0 ? 0 : t < 0.07 ? lerp(0.7, 1.08, easeOut(t / 0.07)) : t < 0.12 ? lerp(1.08, 1, (t - 0.07) / 0.05) : 1);

export const Captions: React.FC<{ chunks: Chunk[]; L: Layout; hideBefore?: number }> = ({ chunks, L }) => {
  const f = useCurrentFrame(); const t = f / FPS;
  const ch = chunks.find((c) => t >= c.s && t < c.e); if (!ch) return null;
  const strip = (w: string) => w.replace(/[.,!?;:…]+$/g, "").replace(/^[“"]/, "");
  const text = ch.words.map((w) => strip(w.w)).join(" ");
  // shrink long words so a line never runs off the frame (~0.55 em per char in Lilita One)
  let px = L.capPx; const longest = Math.max(...ch.words.map((w) => strip(w.w).length));
  const maxW = L.W * L.capMaxW; const est = (n: number) => n * px * 0.56;
  const oneLine = est(text.length) <= maxW;
  if (!oneLine) { if (est(longest) > maxW) px = maxW / (longest * 0.56); }
  const stroke = Math.round(px * 0.06 * (L.capPx / 118) * 7 / 7);
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 0, right: 0, top: L.H * L.capY, transform: "translateY(-50%)", display: "flex", flexWrap: "wrap", justifyContent: "center", gap: `0 ${px * 0.28}px`, padding: `0 ${L.W * (1 - L.capMaxW) / 2}px`, textAlign: "center" }}>
        {ch.words.map((w, i) => {
          const s = popScale(t - w.s);
          return (
            <span key={i} style={{ display: "inline-block", fontFamily: "Lilita One", fontSize: px, lineHeight: 1.05, color: w.color ?? "#FFFFFF",
              WebkitTextStroke: `${Math.max(7, stroke) * 2}px ${NAVY}`, paintOrder: "stroke fill", textShadow: `0 ${px * 0.07}px 0 ${NAVY}`,
              transform: `scale(${s})`, opacity: s > 0 ? 1 : 0, letterSpacing: px * 0.01 }}>{strip(w.w).toUpperCase()}</span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

const Burst: React.FC<{ x: number; y: number; p: number; size: number; color: string }> = ({ x, y, p, size, color }) => {
  const n = 14; const r0 = size * (0.35 + p * 0.5), r1 = size * (0.55 + p * 0.85);
  return (
    <svg style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }} width={1} height={1}>
      {Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2 + 0.2; const w = (i % 2 ? 0.6 : 1);
        return <line key={i} x1={x + Math.cos(a) * r0} y1={y + Math.sin(a) * r0} x2={x + Math.cos(a) * r1 * w + Math.cos(a) * r0 * (1 - w)} y2={y + Math.sin(a) * r1 * w + Math.sin(a) * r0 * (1 - w)}
          stroke={color} strokeWidth={size * 0.05 * (1 - p * 0.6)} strokeLinecap="round" opacity={1 - p} />; })}
    </svg>
  );
};

export const FxLayer: React.FC<{ plan: Plan; L: Layout }> = ({ plan, L }) => {
  const f = useCurrentFrame(); const u = L.H / 1920 * (L.fmt === "w" ? 1.55 : 1);
  return (
    <AbsoluteFill>
      {(plan.fx ?? []).map((fx: Fx2D, i) => {
        if (f < fx.t0) return null;
        const scr = (fx as { scr?: [number, number] }).scr;
        const p = scr ? { x: scr[0] * L.W, y: scr[1] * L.H, behind: false } : project(plan.cam, L, f, (fx as { at: Vec }).at); if (p.behind) return null;
        const t = (f - fx.t0) / FPS;
        if (fx.type === "speed") { const dur = fx.dur ?? 0.45; if (t > dur) return null; return <Burst key={i} x={p.x} y={p.y} p={t / dur} size={360 * u} color={fx.color ?? "#FFFFFF"} />; }
        if (fx.type === "sparkle") { const dur = fx.dur ?? 0.8; if (t > dur) return null; const q = t / dur;
          return <div key={i}>{[0, 1, 2, 3].map((j) => { const a = j * 1.7 + 0.4, r = 120 * u * (0.5 + q), s = (1 - q) * 60 * u * (j % 2 ? 0.7 : 1);
            return <svg key={j} width={s * 2} height={s * 2} style={{ position: "absolute", left: p.x + Math.cos(a) * r - s, top: p.y + Math.sin(a) * r - s }} viewBox="-1 -1 2 2"><path d="M0,-1 Q0.12,-0.12 1,0 Q0.12,0.12 0,1 Q-0.12,0.12 -1,0 Q-0.12,-0.12 0,-1Z" fill="#FFF6B0" stroke={NAVY} strokeWidth={0.08} /></svg>; })}</div>; }
        if (fx.t1 !== undefined && f > fx.t1 + 6) return null;
        const out = fx.t1 !== undefined ? clamp((f - fx.t1) / 6) : 0;
        if (fx.type === "sign" || fx.type === "stamp" || fx.type === "label") {
          const size = (fx.type === "label" ? (fx.size ?? 70) : (fx as { size?: number }).size ?? 120) * u;
          const sl = fx.type === "label" ? easeOutBack(clamp(t / 0.2)) : t < 0.1 ? lerp(1.9, 0.92, easeOut(t / 0.1)) : t < 0.18 ? lerp(0.92, 1, (t - 0.1) / 0.08) : 1;
          const shake = fx.type !== "label" && t < 0.25 ? Math.sin(t * 90) * (0.25 - t) * 30 : 0;
          const bg = fx.type === "label" ? "transparent" : fx.color ?? "#FF4A4A";
          const tilt = fx.type === "sign" ? (fx.tilt ?? -7) : fx.type === "stamp" ? -12 : 0;
          return <div key={i} style={{ position: "absolute", left: p.x + shake, top: p.y, transform: `translate(-50%,-50%) rotate(${tilt}deg) scale(${sl * (1 - out)})`,
            fontFamily: "Lilita One", fontSize: size, color: fx.type === "label" ? (fx.color ?? "#FFFFFF") : "#FFFFFF", background: bg,
            padding: fx.type === "label" ? 0 : `${size * 0.08}px ${size * 0.28}px`, borderRadius: size * 0.22,
            border: fx.type === "label" ? "none" : `${size * 0.07}px solid ${NAVY}`, boxShadow: fx.type === "label" ? "none" : `0 ${size * 0.09}px 0 ${NAVY}`,
            WebkitTextStroke: `${size * 0.1}px ${NAVY}`, paintOrder: "stroke fill", whiteSpace: "nowrap", lineHeight: 1.1 }}>{fx.text}</div>;
        }
        if (fx.type === "qbox") {
          const s = 150 * u * easeOutBack(clamp(t / 0.22)) * (1 - out); const bob = Math.sin(t * 5) * 10 * u;
          return <div key={i} style={{ position: "absolute", left: p.x - s / 2, top: p.y - s / 2 + bob, width: s, height: s, background: "#FFD12E", border: `${s * 0.06}px solid ${NAVY}`,
            borderRadius: s * 0.16, boxShadow: `0 ${s * 0.08}px 0 ${NAVY}`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "Lilita One", fontSize: s * 0.75,
            color: "#FFFFFF", WebkitTextStroke: `${s * 0.06}px ${NAVY}`, paintOrder: "stroke fill", transform: `rotate(${Math.sin(t * 3) * 6}deg)` }}>?</div>;
        }
        return null;
      })}
    </AbsoluteFill>
  );
};
