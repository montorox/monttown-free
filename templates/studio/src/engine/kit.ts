// The prop kit: data you can see. Every prop is a soft toy object in the world (same materials and light as
// the cast), placed and driven per frame from PropState. Dynamic parts (map dots, shelf boxes, price text,
// receipt length, calendar page) are pure functions of the state, so any frame renders on its own.
import * as THREE from "three";
import { box, gbox, mat, sphere, cyl, canvasTex, NAVY } from "./toon";
import { PropSpec, PropState } from "./plan";
import { hash, clamp, easeOutBack, FPS } from "./anim";

export interface PropObj { g: THREE.Group; update(st: PropState | undefined, f: number): void }

/** Base: visibility, position, uniform scale (with pop), rotation. Subclasses fill `body` and override `live`. */
abstract class Base implements PropObj {
  g = new THREE.Group(); body = new THREE.Group();
  constructor() { this.g.add(this.body); }
  live(_st: PropState, _f: number) {}
  update(st: PropState | undefined, f: number) {
    if (!st || st.visible === false || (st.s ?? 1) <= 0.001) { this.g.visible = false; return; }
    this.g.visible = true; this.g.position.set(...st.p); this.g.scale.setScalar(st.s ?? 1);
    const r = st.rot ?? [0, 0, 0]; this.body.rotation.set(r[0], r[1], r[2]);
    this.live(st, f);
  }
}

const font = (px: number) => `${px}px "Lilita One"`;
const textPlane = (w: number, h: number, px = 512) => {
  const { cv, tex } = canvasTex(px, Math.max(16, Math.round((px * h) / w)));
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false }));
  return { m, cv, tex };
};
const drawCentered = (cv: HTMLCanvasElement, text: string, color = "#FFFFFF", stroke = NAVY, fill?: string, scale = 0.62) => {
  const c = cv.getContext("2d")!; c.clearRect(0, 0, cv.width, cv.height);
  if (fill) { c.fillStyle = fill; c.fillRect(0, 0, cv.width, cv.height); }
  let px = cv.height * scale; c.font = font(px);
  const w = c.measureText(text).width; if (w > cv.width * 0.9) { px *= (cv.width * 0.9) / w; c.font = font(px); }
  c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round";
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = px * 0.16; c.strokeText(text, cv.width / 2, cv.height * 0.54); }
  c.fillStyle = color; c.fillText(text, cv.width / 2, cv.height * 0.54);
};

export type MapLayer = { color: string; n: number; seed?: number; t0: number; per?: number; r?: number; pin?: boolean; pts?: [number, number][]; spread?: number };
const inPoly = (x: number, y: number, ring: number[][]) => {
  let ins = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if (((yi > y) !== (yj > y)) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) ins = !ins;
  }
  return ins;
};


// ---------- CART: a shopping cart (wire basket from thin bars, four wheels, a handle) ----------
class Cart extends Base {
  constructor(s: PropSpec) {
    super();
    const c = s.color ?? "#C9D3DC", red = "#E85A4F";
    const base = box(1.3, 0.06, 0.8, c, 0.02); base.position.y = 0.75; this.body.add(base);
    for (const [w, h, d, x, y, z] of [[1.3, 0.6, 0.05, 0, 1.05, 0.38], [1.3, 0.6, 0.05, 0, 1.05, -0.38], [0.05, 0.6, 0.8, 0.63, 1.05, 0], [0.05, 0.6, 0.8, -0.63, 1.05, 0]] as const) {
      const p = box(w, h, d, new THREE.MeshStandardMaterial({ color: c, roughness: 0.4, metalness: 0.5, transparent: true, opacity: 0.55 }), 0.02); p.position.set(x, y, z); this.body.add(p);
      const rim = box(w === 0.05 ? 0.07 : 1.34, 0.07, d === 0.05 ? 0.07 : 0.84, c, 0.02); rim.position.set(x, 1.36, z); this.body.add(rim);
    }
    const handle = cyl(0.05, 0.05, 0.9, red); handle.rotation.x = Math.PI / 2; handle.position.set(-0.8, 1.45, 0); this.body.add(handle);
    for (const [x, z] of [[0.5, 0.3], [0.5, -0.3], [-0.5, 0.3], [-0.5, -0.3]]) {
      const leg = cyl(0.03, 0.03, 0.6, c); leg.position.set(x, 0.45, z); this.body.add(leg);
      const wh = cyl(0.11, 0.11, 0.08, NAVY, 14); wh.rotation.x = Math.PI / 2; wh.position.set(x, 0.11, z); this.body.add(wh);
    }
  }
}

// ---------- TRUCK: a box truck with a plain text label on its side ----------
class Truck extends Base {
  constructor(s: PropSpec) {
    super();
    const cab = gbox(1.4, 1.5, 1.9, s.color ?? "#E8743B", 0.25); cab.position.set(2.0, 1.15, 0); this.body.add(cab);
    const win = box(0.05, 0.6, 1.5, "#BFE3F2", 0.04); win.position.set(2.71, 1.45, 0); this.body.add(win);
    const cargo = gbox(3.4, 2.3, 2.1, "#F4EBDD", 0.2, 0.06); cargo.position.set(-0.4, 1.55, 0); this.body.add(cargo);
    for (const x of [1.9, -1.4, 0.2]) for (const z of [1.0, -1.0]) { const w = cyl(0.42, 0.42, 0.3, NAVY, 18); w.rotation.x = Math.PI / 2; w.position.set(x, 0.42, z); this.body.add(w); }
    if (s.text) { const { m, cv, tex } = textPlane(3.0, 1.0, 768); drawCentered(cv, s.text, "#FFFFFF", NAVY, undefined, 0.7); tex.needsUpdate = true; m.position.set(-0.4, 1.6, 1.06); this.body.add(m); }
  }
}

// ---------- POST SIGN: a board on a stake with dynamic text (price tags, "BELOW COST", "NO", "NORD"...) ----------
class PostSign extends Base {
  cv: HTMLCanvasElement; tex: THREE.CanvasTexture; key = ""; bg: string; fg: string;
  constructor(s: PropSpec) {
    super();
    const w = s.w ?? 2.4, h = s.h ?? 1.0; this.bg = s.color ?? "#FFFFFF"; this.fg = s.fg ?? NAVY;
    if (!s.noPost) { const post = cyl(0.08, 0.1, s.postH ?? 1.6, "#8A6A4E"); post.position.y = (s.postH ?? 1.6) / 2; this.body.add(post); }
    const y = (s.noPost ? 0 : (s.postH ?? 1.6)) + h / 2;
    const b = gbox(w, h, 0.16, this.bg, 0.1, 0.05); b.position.y = y; this.body.add(b);
    const { m, cv, tex } = textPlane(w * 0.92, h * 0.82, 768); m.position.set(0, y, 0.09); this.body.add(m); this.cv = cv; this.tex = tex;
    this.set(s.text ?? "");
  }
  set(t: string) { if (t === this.key) return; this.key = t; drawCentered(this.cv, t, this.fg, this.fg === NAVY ? "" : NAVY, undefined, 0.66); this.tex.needsUpdate = true; }
  live(st: PropState) { if (st.text !== undefined) this.set(st.text); }
}



// ---------- small objects ----------
class Crate extends Base {
  constructor(s: PropSpec) {
    super(); const w = s.w ?? 0.9, h = s.h ?? 0.7;
    const b = gbox(w, h, w * 0.8, s.color ?? "#C99A63", 0.05, 0.08); b.position.y = h / 2; this.body.add(b);
    const tape = box(w * 1.01, 0.08, w * 0.15, "#E6D3A8", 0.01); tape.position.y = h; this.body.add(tape);
    if (s.text) { const { m, cv, tex } = textPlane(w * 0.8, h * 0.45, 256); drawCentered(cv, s.text, NAVY, "", undefined, 0.6); tex.needsUpdate = true; m.position.set(0, h * 0.5, w * 0.4 + 0.01); this.body.add(m); }
  }
}
/** A doorway (office / revolving door) frame with a plain sign over it. */
/** A plain office/hall room backdrop: floor + back wall + side wall, for interior gags (court, office, store inside). */


export const makeProp = (s: PropSpec): PropObj | null => {
  switch (s.kind) {
    case "cart": return new Cart(s);
    case "truck": return new Truck(s);
    case "post": return new PostSign(s);
    case "crate": return new Crate(s);
    default: return null;
  }
};
