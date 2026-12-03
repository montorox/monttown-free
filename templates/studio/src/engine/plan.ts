// What a story returns for one frame: pure data, used by both the 3D stage and the HTML overlay.
import * as THREE from "three";
import { CharState, CharSpec } from "./character";
import { Layout } from "./layout";
import { solveFraming } from "./framing";
import { FPS } from "./anim";
import { TownOpts } from "./town";

export type Cam = { x: number; z?: number; k?: number; yaw?: number; dy?: number; lift?: number };
export type Vec = [number, number, number];
export type Fx2D =
  | { type: "sign"; text: string; color?: string; at: Vec; t0: number; t1?: number; tilt?: number; size?: number }
  | { type: "speed"; at: Vec; t0: number; dur?: number; color?: string }
  | { type: "qbox"; at: Vec; t0: number; t1?: number }
  | { type: "sparkle"; at: Vec; t0: number; dur?: number }
  | { type: "stamp"; text: string; at: Vec; t0: number; t1?: number; color?: string }
  | { type: "label"; text: string; at: Vec; t0: number; t1?: number; color?: string; size?: number };   // MontTown Pro adds card (documents with stamps), bubble (speech) and rewind (time jumps)
export type CoinState = { p: Vec; rot: number; s: number };
export type PropState = { visible?: boolean; p: Vec; rot?: Vec; s?: number; text?: string;
  v?: number; n?: number };
export type PropKind = "board" | "post" | "crate" | "cart" | "truck";   // MontTown Pro adds map, shelf, receipt, calendar, moneybag, carton, desk, doorway, room
export type PropSpec = { id: string; kind: PropKind; text?: string; color?: string; fg?: string; w?: number; h?: number;
  noPost?: boolean; postH?: number };
export type Plan = { grade?: number; cam: Cam; flags?: ("us" | "de" | "kr")[]; chars: Record<string, CharState>; props?: Record<string, PropState>; coins?: CoinState[]; fx?: Fx2D[]; black?: boolean };
export type Story = {
  id: string; frames: number; town: Omit<TownOpts, "lawnZ">; cast: CharSpec[]; props?: PropSpec[];
  plan: (f: number, L: Layout) => Plan;
  sfx?: { f: number; name: string; vol?: number }[];
};

const TOP_CU = { v: 0.17, w: 0.13 } as const;
/** Camera pose for a Cam: scaled around the focus point's feet so the lawn line stays put. */
export const camPose = (c: Cam, L: Layout, f: number) => {
  const fr = solveFraming(L); const k0 = c.k ?? 1, yaw = c.yaw ?? 0;
  // 16:9 sees ~2.6x wider than 9:16 at the same distance: tighten the wide shots there so the cast doesn't get tiny
  const k = L.fmt === "w" && k0 > 1.3 ? 1.3 + (k0 - 1.3) * 0.72 : k0;
  const t = f / FPS; const driftX = Math.sin(t * 0.45) * 0.05, driftY = Math.sin(t * 0.33 + 1) * 0.03;
  const fz = c.z ?? 0, d = fr.d * k;
  // close-ups (k < 1): the camera also drops a little (heroic angle) and tilts up so the top of a 4.6 m hero
  // stays near TOP_CU of the frame: sky always shows above the sign, and the face fills the frame.
  const cu = Math.max(0, Math.min(1, (1 - k) / 0.45));
  const h = fr.h * k * (1 - 0.25 * cu) + (c.lift ?? 0);
  let pitch = fr.pitch;
  if (k < 1) {
    const halfF = (L.fov / 2) * Math.PI / 180, yTop = L.topY + (TOP_CU[L.fmt] - L.topY) * cu;
    const beta = Math.atan((h - 4.6) / d);
    pitch = beta - Math.atan((2 * yTop - 1) * Math.tan(halfF));
  }
  pitch += c.dy ?? 0;
  const pos = new THREE.Vector3(c.x + Math.sin(yaw) * d + driftX, h + driftY, fz + Math.cos(yaw) * d);
  const dir = new THREE.Vector3(-Math.sin(yaw) * Math.cos(pitch), -Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
  return { pos, dir, fov: L.fov };
};
export const applyCam = (cam: THREE.PerspectiveCamera, c: Cam, L: Layout, f: number) => {
  const p = camPose(c, L, f); cam.position.copy(p.pos); cam.fov = p.fov; cam.aspect = L.W / L.H; cam.near = 0.3; cam.far = 1200;
  cam.up.set(0, 1, 0); cam.lookAt(p.pos.clone().add(p.dir)); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
};
const _cam = new THREE.PerspectiveCamera(); const _v = new THREE.Vector3();
/** Project a world point to screen pixels for the overlay. */
export const project = (c: Cam, L: Layout, f: number, p: Vec) => {
  applyCam(_cam, c, L, f); _v.set(p[0], p[1], p[2]).project(_cam);
  return { x: (_v.x * 0.5 + 0.5) * L.W, y: (-_v.y * 0.5 + 0.5) * L.H, behind: _v.z > 1 };
};
