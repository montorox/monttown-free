// Camera framing from the brief, solved for any format: camera height = ratio x distance, tilted down so the
// hero's base lands at feetY and the top of a 4.6 m hero at topY. In 9:16 at 36 deg this gives ~24 m / 4.4 m / 8.8 deg.
import { Layout } from "./layout";
const D = Math.PI / 180;
export type Framing = { d: number; h: number; pitch: number };
const yOf = (angBelow: number, pitch: number, halfF: number) => 0.5 + 0.5 * Math.tan(angBelow - pitch) / Math.tan(halfF);
export const solveFraming = (L: Layout, heroH = 4.6): Framing => {
  const halfF = (L.fov / 2) * D, r = L.camRatio;
  const alpha = Math.atan(r);
  const pitch = alpha - Math.atan((2 * L.feetY - 1) * Math.tan(halfF));
  let lo = 4, hi = 200;
  for (let i = 0; i < 60; i++) {
    const d = (lo + hi) / 2, h = r * d;
    const yt = yOf(Math.atan((h - heroH) / d), pitch, halfF);
    if (yt < L.topY) lo = d; else hi = d; // too tall on screen -> move back
  }
  const d = (lo + hi) / 2;
  return { d, h: r * d, pitch };
};
/** World z (in front of the feet line, toward camera) where the ground crosses screen fraction y. */
export const groundZAt = (L: Layout, fr: Framing, y: number) => {
  const halfF = (L.fov / 2) * D;
  const ang = fr.pitch + Math.atan((2 * y - 1) * Math.tan(halfF));
  return fr.d - fr.h / Math.tan(ang);
};
