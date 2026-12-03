// Faces are drawn on a canvas texture on the front of each character (geometry faces look creepy up close).
// The texture is redrawn only when its parameters change.
export type Emotion = "neutral" | "happy" | "proud" | "smug" | "worried" | "sad" | "shocked" | "angry" | "sleeping";
export type FaceParams = {
  emo: Emotion; blink: number; lookX: number; lookY: number; talk: number;
  sweat: number; tear: number; // 0..1 visibility (tear also animates by phase)
  phase: number;               // seconds, for tear/sweat drip and zZz
};
const NAVY = "#1F2340";
export type FaceStyle = { door?: boolean; windows?: boolean; body: string; trim: string; eyeScale?: number; mini?: boolean; glass?: boolean };

const ellipse = (c: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, rot = 0) => {
  c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, Math.PI * 2);
};

/** Draw a full face into a canvas of size W x H (front of the body). Face sits in the upper ~62 %. */
export const drawFace = (cv: HTMLCanvasElement, p: FaceParams, st: FaceStyle) => {
  const c = cv.getContext("2d")!; const W = cv.width, H = cv.height;
  c.clearRect(0, 0, W, H);
  const lw = W * 0.018;
  // shop front details under the face: a door and two windows (white frames)
  if (st.glass && !st.mini) {
    // big glass double doors with a white frame and a soft diagonal glint
    const dw = W * 0.36, dh = H * 0.3, dx = W / 2 - dw / 2, dy = H - dh - H * 0.005;
    c.fillStyle = "#FFFFFF"; roundRect(c, dx - W * 0.02, dy - W * 0.02, dw + W * 0.04, dh + W * 0.03, W * 0.025); c.fill();
    const g = c.createLinearGradient(dx, dy, dx + dw, dy + dh); g.addColorStop(0, "#CFEAF7"); g.addColorStop(1, "#8FC4E3");
    c.fillStyle = g; c.fillRect(dx, dy, dw, dh);
    c.fillStyle = "rgba(255,255,255,0.45)"; c.beginPath(); c.moveTo(dx + dw * 0.1, dy + dh); c.lineTo(dx + dw * 0.32, dy); c.lineTo(dx + dw * 0.44, dy); c.lineTo(dx + dw * 0.22, dy + dh); c.fill();
    c.fillStyle = "#FFFFFF"; c.fillRect(W / 2 - W * 0.008, dy, W * 0.016, dh);
    c.fillStyle = st.trim; c.fillRect(W / 2 - W * 0.04, dy + dh * 0.5, W * 0.022, dh * 0.14); c.fillRect(W / 2 + W * 0.018, dy + dh * 0.5, W * 0.022, dh * 0.14);
  } else if (st.door !== false && !st.mini) {
    const dw = W * 0.2, dh = H * 0.24, dx = W / 2 - dw / 2, dy = H - dh - H * 0.015;
    c.fillStyle = st.trim; roundRect(c, dx, dy, dw, dh, W * 0.03); c.fill();
    c.fillStyle = "#FFFFFF"; roundRect(c, dx + dw * 0.12, dy + dh * 0.1, dw * 0.76, dh * 0.42, W * 0.02); c.fill();
    c.fillStyle = "#BFE0F0"; roundRect(c, dx + dw * 0.2, dy + dh * 0.16, dw * 0.6, dh * 0.3, W * 0.015); c.fill();
    c.fillStyle = "#FFD12E"; ellipse(c, dx + dw * 0.8, dy + dh * 0.66, W * 0.012, W * 0.012); c.fill();
    if (st.windows !== false) for (const sx of [-1, 1]) {
      const ww = W * 0.2, wh = H * 0.15, wx = W / 2 + sx * W * 0.27 - ww / 2, wy = H - dh - H * 0.015 + dh * 0.12;
      c.fillStyle = "#FFFFFF"; roundRect(c, wx, wy, ww, wh, W * 0.025); c.fill();
      c.fillStyle = "#BFE0F0"; roundRect(c, wx + ww * 0.1, wy + wh * 0.12, ww * 0.8, wh * 0.76, W * 0.015); c.fill();
      c.strokeStyle = "#FFFFFF"; c.lineWidth = W * 0.012; c.beginPath(); c.moveTo(wx + ww / 2, wy); c.lineTo(wx + ww / 2, wy + wh); c.stroke();
    }
  }
  const es = st.eyeScale ?? 1;
  const cy = H * (st.mini ? 0.42 : 0.33), ex = W * 0.2 * es, ry0 = W * 0.13 * es, rx0 = W * 0.1 * es;
  const e = p.emo;
  let ry = ry0, rx = rx0, pupil = 0.5;
  if (e === "shocked") { ry *= 1.18; rx *= 1.12; pupil = 0.32; }
  if (e === "smug" || e === "sleeping") ry *= 0.9;
  const lid = Math.max(p.blink, e === "smug" ? 0.42 : 0, e === "sad" ? 0.15 : 0, e === "angry" ? 0.2 : 0);
  for (const s of [-1, 1]) {
    const x = W / 2 + s * ex;
    if (e === "sleeping" || e === "proud" || lid > 0.92) {
      // closed: arc (happy ^ for proud, down arc for sleeping/blink)
      c.strokeStyle = NAVY; c.lineWidth = lw * 1.4; c.lineCap = "round"; c.beginPath();
      if (e === "proud") c.arc(x, cy + ry * 0.25, rx * 0.85, Math.PI * 1.15, Math.PI * 1.85);
      else c.arc(x, cy - ry * 0.25, rx * 0.85, Math.PI * 0.15, Math.PI * 0.85);
      c.stroke(); continue;
    }
    c.fillStyle = "#FFFFFF"; c.strokeStyle = NAVY; c.lineWidth = lw;
    ellipse(c, x, cy, rx, ry); c.fill(); c.stroke();
    // pupil + catchlight, clipped to the eye
    c.save(); ellipse(c, x, cy, rx - lw / 2, ry - lw / 2); c.clip();
    const pr = rx * pupil * 1.15, px = x + p.lookX * rx * 0.42, py = cy + p.lookY * ry * 0.35 + ry * 0.05;
    c.fillStyle = "#15182B"; ellipse(c, px, py, pr, pr * 1.18); c.fill();
    c.fillStyle = "#FFFFFF"; ellipse(c, px - pr * 0.35, py - pr * 0.45, pr * 0.38, pr * 0.38); c.fill();
    // eyelid (body colour) coming down for blink / smug / sad
    if (lid > 0.01) { c.fillStyle = st.body; c.fillRect(x - rx - 2, cy - ry - 2, rx * 2 + 4, (ry * 2 + 4) * lid); c.strokeStyle = NAVY; c.lineWidth = lw; c.beginPath(); c.moveTo(x - rx, cy - ry + ry * 2 * lid); c.lineTo(x + rx, cy - ry + ry * 2 * lid); c.stroke(); }
    c.restore();
  }
  // brows: short, tilt with mood. tilt>0 = inner end up (worried/sad), tilt<0 = inner down (angry)
  const browY = cy - ry - W * 0.06;
  const tilt = ({ neutral: 0, happy: 0.1, proud: -0.05, smug: 0, worried: 0.42, sad: 0.36, shocked: 0.15, angry: -0.5, sleeping: 0 } as Record<Emotion, number>)[e];
  const lift = ({ neutral: 0, happy: -0.04, proud: -0.02, smug: 0, worried: -0.02, sad: 0.02, shocked: -0.09, angry: 0.03, sleeping: 0.03 } as Record<Emotion, number>)[e] * H;
  c.strokeStyle = NAVY; c.lineWidth = lw * 1.9; c.lineCap = "round";
  for (const s of [-1, 1]) {
    const x = W / 2 + s * ex, bw = rx * 0.95;
    let t = tilt; if (e === "smug" && s === 1) t = -0.25; // one raised brow
    const yIn = browY + lift - t * W * 0.05, yOut = browY + lift + t * W * 0.05;
    c.beginPath(); c.moveTo(x - s * bw * 0.9, yIn); c.lineTo(x + s * bw * 0.9, yOut); c.stroke();
  }
  // mouth
  const my = cy + ry + W * 0.09, mw = W * 0.12;
  c.lineWidth = lw * 1.5; c.strokeStyle = NAVY; c.fillStyle = "#5A1F2E";
  const talk = p.talk;
  if (e === "happy" || e === "proud") {
    c.beginPath(); c.moveTo(W / 2 - mw, my); c.quadraticCurveTo(W / 2, my + mw * (1.35 + talk * 0.2), W / 2 + mw, my); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = "#FF7A8A"; c.save(); c.beginPath(); c.moveTo(W / 2 - mw, my); c.quadraticCurveTo(W / 2, my + mw * 1.35, W / 2 + mw, my); c.closePath(); c.clip(); ellipse(c, W / 2, my + mw * 0.85, mw * 0.5, mw * 0.32); c.fill(); c.restore();
  } else if (e === "shocked") {
    c.fillStyle = "#5A1F2E"; ellipse(c, W / 2, my + mw * 0.35, mw * 0.42, mw * (0.55 + talk * 0.1)); c.fill(); c.stroke();
  } else if (e === "sad" || e === "angry") {
    c.beginPath(); c.moveTo(W / 2 - mw * 0.8, my + mw * 0.45); c.quadraticCurveTo(W / 2, my - mw * 0.25, W / 2 + mw * 0.8, my + mw * 0.45); c.stroke();
  } else if (e === "worried") {
    c.beginPath(); c.moveTo(W / 2 - mw * 0.8, my + mw * 0.2);
    for (let i = 1; i <= 4; i++) c.lineTo(W / 2 - mw * 0.8 + (i * mw * 1.6) / 4, my + mw * 0.2 + (i % 2 ? -1 : 1) * mw * 0.12);
    c.stroke();
  } else if (e === "smug") {
    c.beginPath(); c.moveTo(W / 2 - mw * 0.7, my + mw * 0.15); c.quadraticCurveTo(W / 2 + mw * 0.1, my + mw * 0.45, W / 2 + mw * 0.85, my - mw * 0.12); c.stroke();
  } else if (e === "sleeping") {
    c.fillStyle = "#5A1F2E"; ellipse(c, W / 2, my + mw * 0.2, mw * 0.18, mw * 0.2); c.fill();
    c.fillStyle = NAVY; c.font = `${Math.round(W * 0.09)}px "Lilita One"`; const z = (p.phase % 1.5) / 1.5;
    c.globalAlpha = 1 - z; c.fillText("z", W * 0.74 + z * W * 0.06, cy - ry - z * H * 0.08); c.globalAlpha = 1;
  } else {
    if (talk > 0.05) { c.fillStyle = "#5A1F2E"; ellipse(c, W / 2, my + mw * 0.25, mw * 0.5, mw * 0.18 + talk * mw * 0.3); c.fill(); c.stroke(); }
    else { c.beginPath(); c.moveTo(W / 2 - mw * 0.6, my + mw * 0.05); c.quadraticCurveTo(W / 2, my + mw * 0.5, W / 2 + mw * 0.6, my + mw * 0.05); c.stroke(); }
  }
  // sweat drop (upper right of the face) and tears
  if (p.sweat > 0.01) {
    const d = (p.phase % 1.2) / 1.2, sx = W / 2 + ex + rx * 1.35, sy = cy - ry * 0.9 + d * H * 0.06, s = W * 0.055;
    c.globalAlpha = p.sweat; c.fillStyle = "#8FD3F4"; c.strokeStyle = NAVY; c.lineWidth = lw * 0.8;
    c.beginPath(); c.moveTo(sx, sy - s * 1.3); c.quadraticCurveTo(sx + s, sy, sx, sy + s * 0.6); c.quadraticCurveTo(sx - s, sy, sx, sy - s * 1.3); c.fill(); c.stroke();
    c.fillStyle = "#FFFFFF"; ellipse(c, sx - s * 0.25, sy - s * 0.1, s * 0.18, s * 0.25); c.fill(); c.globalAlpha = 1;
  }
  if (p.tear > 0.01) {
    c.globalAlpha = p.tear; c.fillStyle = "#7CC8F2";
    for (const s of [-1, 1]) {
      const x = W / 2 + s * ex, y0 = cy + ry * 0.7;
      c.fillRect(x - W * 0.018, y0, W * 0.036, H * 0.12 * Math.min(1, p.tear * 1.5));
      const dd = (p.phase % 0.8) / 0.8; ellipse(c, x, y0 + H * 0.12 + dd * H * 0.06, W * 0.03, W * 0.04); c.fill();
    }
    c.globalAlpha = 1;
  }
};

export const roundRect = (c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
};

/** Sign text: white bold display text, auto-fit, on a transparent canvas. */
export const drawSign = (cv: HTMLCanvasElement, text: string) => {
  const c = cv.getContext("2d")!; const W = cv.width, H = cv.height; c.clearRect(0, 0, W, H);
  let px = H * 0.72; c.font = `${px}px "Lilita One"`;
  const tw = c.measureText(text).width; if (tw > W * 0.86) { px *= (W * 0.86) / tw; c.font = `${px}px "Lilita One"`; }
  c.textAlign = "center"; c.textBaseline = "middle";
  c.fillStyle = "rgba(0,0,0,0.18)"; c.fillText(text, W / 2 + px * 0.04, H / 2 + px * 0.07);
  c.fillStyle = "#FFFFFF"; c.fillText(text, W / 2, H / 2 + px * 0.04);
};
