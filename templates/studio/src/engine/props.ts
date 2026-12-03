// Scene props: a pool of gold coins (physics-like arcs with bounces), hanging boards ("CLOSED"), etc.
import * as THREE from "three";
import { box, mat, canvasTex } from "./toon";
import { PropSpec, PropState, CoinState, Vec } from "./plan";
import { FPS, hash } from "./anim";

export class CoinPool {
  mesh: THREE.InstancedMesh; n: number; m4 = new THREE.Matrix4(); q = new THREE.Quaternion(); e = new THREE.Euler();
  constructor(n = 80) {
    this.n = n;
    const g = new THREE.CylinderGeometry(0.32, 0.32, 0.08, 24); g.rotateX(Math.PI / 2);
    this.mesh = new THREE.InstancedMesh(g, mat("#F6C635", { roughness: 0.35, metalness: 0.3, emissive: "#6b4a00", emissiveIntensity: 0.15 }), n);
    this.mesh.castShadow = true; this.mesh.frustumCulled = false; this.mesh.count = 0;
  }
  update(coins: CoinState[]) {
    const n = Math.min(this.n, coins.length); this.mesh.count = n;
    for (let i = 0; i < n; i++) {
      const c = coins[i]; this.e.set(c.rot * 0.7, c.rot, 0); this.q.setFromEuler(this.e);
      this.m4.compose(new THREE.Vector3(...c.p), this.q, new THREE.Vector3(c.s, c.s, c.s)); this.mesh.setMatrixAt(i, this.m4);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
/** Coins bursting from a point: arcs under gravity, bounce on the ground with damping. */
export const coinBurst = (f: number, at: number, o: Vec, n = 14, seed = 1, spread = 1, dirX = 0): CoinState[] => {
  const t = (f - at) / FPS; if (t < 0 || t > 3.2) return [];
  const out: CoinState[] = [];
  for (let i = 0; i < n; i++) {
    const a = hash(seed * 17 + i) * Math.PI * 2, sp = (2 + hash(seed + i * 3) * 3) * spread;
    let vx = Math.cos(a) * sp + dirX, vz = Math.abs(Math.sin(a)) * sp * 0.6 + 0.5, vy = 6 + hash(i * 7 + seed) * 4;
    let x = o[0], y = o[1], z = o[2], tt = t, rest = 0.42, g = 18;
    // analytic bounces
    for (let b = 0; b < 4; b++) {
      const tHit = (vy + Math.sqrt(vy * vy + 2 * g * y)) / g;
      if (tt < tHit) { x += vx * tt; z += vz * tt; y = y + vy * tt - 0.5 * g * tt * tt; tt = -1; break; }
      x += vx * tHit; z += vz * tHit; y = 0.04; tt -= tHit; vy = (vy - g * tHit) * -rest; vx *= 0.6; vz *= 0.6;
    }
    if (tt >= 0) y = 0.04;
    const fade = t > 2.6 ? Math.max(0, 1 - (t - 2.6) / 0.6) : 1;
    out.push({ p: [x, Math.max(0.04, y), z], rot: t * (6 + i), s: fade });
  }
  return out;
};

export class Board {
  g = new THREE.Group(); pivot = new THREE.Group();
  constructor(s: PropSpec) {
    const w = s.w ?? 2.6, h = s.h ?? 0.9; s = { ...s, text: s.text ?? "" };
    this.g.add(this.pivot);
    const b = box(w, h, 0.16, s.color ?? "#C0392B", 0.08); b.position.y = -h / 2 - 0.5; this.pivot.add(b);
    for (const sx of [-1, 1]) { const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.6), mat("#5b4636")); rope.position.set(sx * w * 0.35, -0.25, 0); rope.rotation.z = sx * 0.3; this.pivot.add(rope); }
    const { cv, tex } = canvasTex(512, Math.round((512 * h) / w)); const c = cv.getContext("2d")!;
    c.font = `${cv.height * 0.66}px "Lilita One"`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#FFFFFF"; c.fillText(s.text!, cv.width / 2, cv.height * 0.54); tex.needsUpdate = true;
    const tp = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.92, h * 0.86), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false }));
    tp.position.set(0, -h / 2 - 0.5, 0.09); this.pivot.add(tp);
  }
  update(st?: PropState) {
    if (!st || st.visible === false || (st.s ?? 1) <= 0.001) { this.g.visible = false; return; }
    this.g.visible = true; this.g.position.set(...st.p); this.g.scale.setScalar(st.s ?? 1);
    const r = st.rot ?? [0, 0, 0]; this.pivot.rotation.set(r[0], r[1], r[2]);
  }
}
