// Soft toy materials and primitive builders: rounded bevelled boxes with a gentle vertical gradient,
// high-roughness standard materials, inverted-hull outlines for clouds.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export const NAVY = "#1F2340";
export const mat = (color: string, opts: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.72, metalness: 0, ...opts });
export const gradMat = (opts: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
  new THREE.MeshStandardMaterial({ color: "#ffffff", vertexColors: true, roughness: 0.7, metalness: 0, ...opts });

/** Vertex-colour gradient along y: bottom a bit darker, top a bit lighter. */
export const gradientize = (g: THREE.BufferGeometry, color: string, amount = 0.14) => {
  g.computeBoundingBox(); const bb = g.boundingBox!; const pos = g.attributes.position as THREE.BufferAttribute;
  const base = new THREE.Color(color), lo = base.clone().offsetHSL(0, 0, -amount), hi = base.clone().offsetHSL(0, -0.02, amount * 0.5);
  const cols = new Float32Array(pos.count * 3), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const t = (pos.getY(i) - bb.min.y) / Math.max(1e-6, bb.max.y - bb.min.y);
    c.copy(lo).lerp(hi, t); cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b;
  }
  g.setAttribute("color", new THREE.BufferAttribute(cols, 3));
  return g;
};

const geoCache = new Map<string, THREE.BufferGeometry>();
export const rbox = (w: number, h: number, d: number, r = 0.18, seg = 4) => {
  const k = `${w.toFixed(3)}|${h.toFixed(3)}|${d.toFixed(3)}|${r}|${seg}`;
  let g = geoCache.get(k); if (!g) { g = new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001)); geoCache.set(k, g); }
  return g;
};
/** Rounded box mesh with its own gradient colours. */
export const gbox = (w: number, h: number, d: number, color: string, r = 0.18, amount = 0.12) => {
  const g = gradientize(new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001)), color, amount);
  const m = new THREE.Mesh(g, gradMat()); m.castShadow = true; m.receiveShadow = true; return m;
};
export const box = (w: number, h: number, d: number, color: string | THREE.Material, r = 0.12) => {
  const m = new THREE.Mesh(rbox(w, h, d, r), typeof color === "string" ? mat(color) : color);
  m.castShadow = true; m.receiveShadow = true; return m;
};
export const sphere = (r: number, color: string | THREE.Material, seg = 24) => {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.round(seg * 0.7)), typeof color === "string" ? mat(color) : color);
  m.castShadow = true; m.receiveShadow = true; return m;
};
export const cyl = (rt: number, rb: number, h: number, color: string | THREE.Material, seg = 20) => {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), typeof color === "string" ? mat(color) : color);
  m.castShadow = true; m.receiveShadow = true; return m;
};
export const cone = (r: number, h: number, color: string, seg = 4) => {
  const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, seg), mat(color)); m.castShadow = true; m.receiveShadow = true; return m;
};
/** Inverted-hull outline (dark navy) around a mesh. */
export const outline = (m: THREE.Mesh, thickness = 0.06, color = NAVY) => {
  const o = new THREE.Mesh(m.geometry, new THREE.MeshBasicMaterial({ color, side: THREE.BackSide, fog: false }));
  const s = m.geometry.boundingSphere ?? (m.geometry.computeBoundingSphere(), m.geometry.boundingSphere!);
  const k = 1 + thickness / Math.max(0.01, s.radius); o.scale.setScalar(k); m.add(o); return o;
};
/** Gable roof: a triangular prism along x, overhanging. */
export const gableRoof = (w: number, d: number, h: number, color: string) => {
  const s = new THREE.Shape(); s.moveTo(-d / 2, 0); s.lineTo(0, h); s.lineTo(d / 2, 0); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 });
  g.translate(0, 0, -w / 2); g.rotateY(Math.PI / 2);
  gradientize(g, color, 0.1);
  const m = new THREE.Mesh(g, gradMat()); m.castShadow = true; m.receiveShadow = true; return m;
};
export const canvasTex = (w: number, h: number) => {
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return { cv, tex: t };
};
