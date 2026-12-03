// A character: a chunky building/object (rounded body + sign box + canvas face + stubby arms with orange gloves
// + little feet), or a tiny bean person. State is set every frame from pure functions (update()).
import * as THREE from "three";
import { gbox, box, sphere, mat, canvasTex, NAVY } from "./toon";
import { drawFace, drawSign, Emotion, FaceParams } from "./face";
import { blinkAt, breathe, FPS } from "./anim";

export type ArmPose = "rest" | "wave" | "up" | "out" | "point" | "hips" | "run" | "cover";
export type CharSpec = {
  id: string; name?: string; kind?: "store" | "person" | "mini";
  body: string; sign?: string; trim?: string;
  w?: number; h?: number; d?: number; // body size (store: w 2.9, h 3.4)
  shirt?: string; skin?: string; hair?: string; seed?: number;
  roof?: string; stripes?: string[]; door?: "glass" | "plain"; // store architecture: roof overhang, trim bands, entrance
  vest?: string; hat?: string; robe?: boolean; // person extras: work vest/apron colour, cap colour, long judge robe
};
export type CharState = {
  x: number; z: number; y?: number; yaw?: number; s?: number; sx?: number; sy?: number; visible?: boolean;
  emo?: Emotion; lookX?: number; lookY?: number; talk?: number; sweat?: number; tear?: number;
  arms?: ArmPose; armT?: number; lean?: number; run?: number; // run: 0..1 running gait amount
  splitL?: number; splitR?: number; // body halves offset (for "split in two")
};

const GLOVE = "#F28C28";

export class Character {
  spec: Required<Pick<CharSpec, "id" | "kind" | "body">> & CharSpec;
  root = new THREE.Group(); rig = new THREE.Group(); bodyG = new THREE.Group();
  armL = new THREE.Group(); armR = new THREE.Group(); footL!: THREE.Object3D; footR!: THREE.Object3D;
  faceCv!: HTMLCanvasElement; faceTex!: THREE.CanvasTexture; faceKey = "";
  height = 0; bodyW = 0; bodyH = 0; footH = 0; seed: number;
  constructor(spec: CharSpec) {
    this.spec = { kind: "store", ...spec } as Character["spec"];
    this.seed = spec.seed ?? Array.from(spec.id).reduce((a, c) => a + c.charCodeAt(0), 0);
    this.root.add(this.rig); this.rig.add(this.bodyG);
    if (this.spec.kind === "person") this.buildPerson(); else this.buildStore();
    // grey-out: every material of this character mixes its final colour toward luminance by uGrey
    this.root.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (!m || !(o as THREE.Mesh).isMesh) return;
      m.onBeforeCompile = (sh) => {
        sh.uniforms.uGrey = this.greyU;
        sh.fragmentShader = "uniform float uGrey;\n" + sh.fragmentShader.replace(/}\s*$/, "  gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(dot(gl_FragColor.rgb, vec3(0.3, 0.59, 0.11))) * 0.92, uGrey);\n}");
      };
      m.customProgramCacheKey = () => "grey";
    });
  }
  greyU = { value: 0 };
  private buildStore() {
    const s = this.spec, mini = s.kind === "mini";
    const w = s.w ?? (mini ? 1.6 : 2.9), h = s.h ?? (mini ? 1.5 : 3.4), d = s.d ?? (mini ? 1.3 : 2.3);
    const fh = mini ? 0.0 : 0.22; this.footH = fh; this.bodyW = w; this.bodyH = h;
    const body = gbox(w, h, d, s.body, Math.min(0.32, w * 0.12), 0.12); body.position.y = fh + h / 2; this.bodyG.add(body);
    // face
    const cw = 512, ch = Math.round((512 * h) / w); const { cv, tex } = canvasTex(cw, ch);
    this.faceCv = cv; this.faceTex = tex;
    const fp = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.92, h * 0.92), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.75, polygonOffset: true, polygonOffsetFactor: -2 }));
    fp.position.set(0, fh + h / 2, d / 2 + 0.012); this.bodyG.add(fp);
    // store architecture: an overhanging roof slab and coloured trim bands under it, so it reads as a shop
    let roofH = 0;
    if (s.roof) {
      roofH = mini ? 0.16 : 0.32;
      const rf = gbox(w + (mini ? 0.16 : 0.34), roofH, d + (mini ? 0.16 : 0.34), s.roof, roofH * 0.4, 0.08); rf.position.y = fh + h - 0.02 + roofH / 2; this.bodyG.add(rf);
      (s.stripes ?? []).forEach((col, i) => {
        const bh = mini ? 0.06 : 0.11; const b = box(w * 0.995, bh, 0.05, col, bh * 0.4);
        b.position.set(0, fh + h - 0.06 - bh / 2 - i * bh, d / 2 + 0.02); b.castShadow = false; this.bodyG.add(b);
      });
    }
    // sign box with the name (plain text, never a logo)
    const sh = mini ? 0.5 : 1.0;
    if (s.sign) {
      const sg = gbox(w * 0.9, sh, d * 0.7, s.sign, Math.min(0.2, sh * 0.3), 0.1); sg.position.y = fh + h + roofH + 0.04 + sh / 2; this.bodyG.add(sg);
      if (s.name) {
        const { cv: scv, tex: st } = canvasTex(1024, Math.round((1024 * sh) / (w * 0.9)));
        drawSign(scv, s.name); st.needsUpdate = true;
        const tp = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.85, sh * 0.9), new THREE.MeshBasicMaterial({ map: st, transparent: true, toneMapped: false }));
        tp.position.set(0, sg.position.y, (d * 0.7) / 2 + 0.012); this.bodyG.add(tp);
      }
    }
    this.height = fh + h + roofH + (s.sign ? sh + 0.04 : 0);
    // arms: shoulders on the body's sides, short and stubby, never floating
    if (!mini) {
      for (const [g, side] of [[this.armL, -1], [this.armR, 1]] as const) {
        g.position.set(side * (w / 2 - 0.02), fh + h * 0.42, 0.1);
        const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.42, 6, 12), mat(s.body)); arm.position.y = -0.3; arm.castShadow = true; g.add(arm);
        const glove = sphere(0.27, GLOVE); glove.position.y = -0.66; g.add(glove);
        const thumb = sphere(0.11, GLOVE, 12); thumb.position.set(0, -0.56, 0.2); g.add(thumb);
        const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.07, 8, 18), mat("#FFFFFF")); cuff.rotation.x = Math.PI / 2; cuff.position.y = -0.45; g.add(cuff);
        this.bodyG.add(g);
      }
      const feet: THREE.Object3D[] = [];
      for (const side of [-1, 1]) { const f = box(0.62, 0.3, 0.8, "#3A3F5C", 0.13); f.position.set(side * w * 0.24, 0.13, 0.12); this.rig.add(f); feet.push(f); }
      [this.footL, this.footR] = feet;
    }
  }
  private buildPerson() {
    // a chunky bean person: big round head with a store-style face, capsule body, mitten hands, optional vest/cap/robe
    const s = this.spec; const skin = s.skin ?? "#F2C9A0"; const shirt = s.shirt ?? s.body;
    const bodyM = new THREE.Mesh(new THREE.CapsuleGeometry(0.36, s.robe ? 0.75 : 0.5, 8, 16), mat(shirt)); bodyM.position.y = s.robe ? 0.82 : 0.74; bodyM.castShadow = true; this.bodyG.add(bodyM);
    if (s.vest) { const v = new THREE.Mesh(new THREE.CapsuleGeometry(0.375, 0.32, 8, 16, ), mat(s.vest)); v.position.y = 0.86; v.scale.set(1, 1, 1.02); this.bodyG.add(v); }
    const head = sphere(0.5, skin, 28); head.position.y = 1.72; this.bodyG.add(head);
    if (s.hair) { const hair = new THREE.Mesh(new THREE.SphereGeometry(0.515, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.42), mat(s.hair)); hair.position.y = 1.74; hair.rotation.x = -0.35; this.bodyG.add(hair); }
    if (s.hat) { const cap = new THREE.Mesh(new THREE.SphereGeometry(0.53, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.4), mat(s.hat)); cap.position.y = 1.78; this.bodyG.add(cap);
      const brim = box(0.6, 0.06, 0.4, s.hat, 0.03); brim.position.set(0, 2.0, 0.45); this.bodyG.add(brim); }
    const { cv, tex } = canvasTex(256, 256); this.faceCv = cv; this.faceTex = tex;
    const fp = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.72), new THREE.MeshBasicMaterial({ map: tex, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 }));
    fp.position.set(0, 1.66, 0.47); this.bodyG.add(fp);
    for (const [g, side] of [[this.armL, -1], [this.armR, 1]] as const) {
      g.position.set(side * 0.36, 1.08, 0); const a = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.32, 4, 8), mat(shirt)); a.position.y = -0.22; g.add(a);
      const hand = sphere(0.15, GLOVE, 12); hand.position.y = -0.48; g.add(hand); this.bodyG.add(g);
    }
    const feet: THREE.Object3D[] = [];
    for (const side of [-1, 1]) { const f = box(0.2, 0.3, 0.32, "#3A3F5C", 0.08); f.position.set(side * 0.16, 0.15, 0.04); this.bodyG.add(f); feet.push(f); }
    [this.footL, this.footR] = feet; this.height = 2.25; this.bodyW = 0.9; this.bodyH = 2.25;
  }
  update(st: CharState, f: number) {
    const s = this.spec; const vis = st.visible !== false && (st.s ?? 1) > 0.001;
    this.root.visible = vis; if (!vis) return;
    this.greyU.value = 0; // grey-out (a failing store drains to grey) is a MontTown Pro feature
    const t = f / FPS, run = st.run ?? 0;
    const hop = run > 0 ? Math.abs(Math.sin(t * Math.PI * 4)) * 0.35 * run : 0;
    this.root.position.set(st.x, (st.y ?? 0) + hop, st.z); this.root.rotation.y = st.yaw ?? 0;
    const [bx, by] = breathe(f, this.seed); const sc = st.s ?? 1;
    this.rig.scale.set(sc * bx * (st.sx ?? 1), sc * by * (st.sy ?? 1), sc * bx * (st.sx ?? 1));
    this.rig.rotation.z = st.lean ?? 0;
    // arms
    const pose = st.arms ?? (run > 0 ? "run" : "rest"); const at = st.armT ?? t;
    const ang = (p: ArmPose, side: number): [number, number] => {
      switch (p) {
        case "wave": return side > 0 ? [2.5 + Math.sin(at * 12) * 0.35, 0] : [0.35, 0];
        case "up": return [2.6 + Math.sin(at * 9 + side) * 0.08, 0];
        case "out": return [1.25, 0];
        case "point": return side > 0 ? [1.55, 0] : [0.3, 0];
        case "hips": return [0.75, -0.6];
        case "cover": return [2.3, -0.8];
        case "run": return [0.5 + Math.sin(at * Math.PI * 4 + (side > 0 ? 0 : Math.PI)) * 0.5, 0];
        default: return [0.32 + Math.sin(at * 2 + side) * 0.03, 0];
      }
    };
    for (const [g, side] of [[this.armL, -1], [this.armR, 1]] as const) { const [z, x] = ang(pose, side); g.rotation.set(x, 0, side * z); }
    if (this.footL && s.kind !== "person") {
      const ph = Math.sin(t * Math.PI * 4) * run;
      this.footL.position.y = 0.13 + Math.max(0, ph) * 0.25; this.footR.position.y = 0.13 + Math.max(0, -ph) * 0.25;
      this.footL.position.z = 0.12 + ph * 0.25; this.footR.position.z = 0.12 - ph * 0.25;
    } else if (this.footL) {
      const ph = Math.sin(t * Math.PI * 4) * (run || 0);
      this.footL.position.z = ph * 0.15; this.footR.position.z = -ph * 0.15;
    }
    // face
    const fp: FaceParams = {
      emo: st.emo ?? "neutral", blink: st.emo === "sleeping" ? 1 : blinkAt(f, this.seed),
      lookX: st.lookX ?? 0, lookY: st.lookY ?? 0, talk: st.talk ?? 0, sweat: st.sweat ?? 0, tear: st.tear ?? 0, phase: t,
    };
    const animated = fp.sweat > 0 || fp.tear > 0 || fp.emo === "sleeping";
    const key = `${fp.emo}|${fp.blink.toFixed(2)}|${fp.lookX.toFixed(2)}|${fp.lookY.toFixed(2)}|${fp.talk.toFixed(2)}|${fp.sweat.toFixed(2)}|${fp.tear.toFixed(2)}|${animated ? t.toFixed(3) : ""}`;
    if (key !== this.faceKey) {
      this.faceKey = key;
      if (s.kind === "person") drawPersonFace(this.faceCv, fp);
      else drawFace(this.faceCv, fp, { body: s.body, trim: s.trim ?? NAVY, mini: s.kind === "mini", glass: s.door === "glass" });
      this.faceTex.needsUpdate = true;
    }
  }
}

const drawPersonFace = (cv: HTMLCanvasElement, p: FaceParams) => {
  const c = cv.getContext("2d")!; const W = cv.width; c.clearRect(0, 0, W, W);
  const eyeY = W * 0.42, ex = W * 0.2;
  for (const s of [-1, 1]) {
    const x = W / 2 + s * ex;
    if (p.blink > 0.6 || p.emo === "sleeping") { c.strokeStyle = NAVY; c.lineWidth = W * 0.03; c.lineCap = "round"; c.beginPath(); c.arc(x, eyeY, W * 0.06, Math.PI * 0.15, Math.PI * 0.85); c.stroke(); continue; }
    const big = p.emo === "shocked" ? 1.3 : 1;
    c.fillStyle = "#FFFFFF"; c.strokeStyle = NAVY; c.lineWidth = W * 0.02; c.beginPath(); c.ellipse(x, eyeY, W * 0.115 * big, W * 0.135 * big, 0, 0, Math.PI * 2); c.fill(); c.stroke();
    c.fillStyle = NAVY; c.beginPath(); c.ellipse(x + p.lookX * W * 0.04, eyeY + W * 0.015, W * 0.06, W * 0.075, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = "#FFFFFF"; c.beginPath(); c.arc(x + p.lookX * W * 0.03 + W * 0.015, eyeY - W * 0.015, W * 0.014, 0, Math.PI * 2); c.fill();
    // brows
    const tilt = p.emo === "angry" ? 0.35 : p.emo === "worried" || p.emo === "sad" ? -0.35 : 0;
    c.strokeStyle = NAVY; c.lineWidth = W * 0.028; c.lineCap = "round"; c.beginPath();
    c.moveTo(x - W * 0.06, eyeY - W * 0.15 + s * tilt * W * 0.04 * -1); c.lineTo(x + W * 0.06, eyeY - W * 0.15 + s * tilt * W * 0.04); c.stroke();
  }
  c.fillStyle = "rgba(255,120,120,0.35)"; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(W / 2 + s * W * 0.28, W * 0.6, W * 0.06, W * 0.035, 0, 0, Math.PI * 2); c.fill(); }
  c.strokeStyle = NAVY; c.lineWidth = W * 0.03; c.lineCap = "round"; c.beginPath();
  if (p.emo === "sad" || p.emo === "worried" || p.emo === "angry") c.arc(W / 2, W * 0.74, W * 0.08, Math.PI * 1.15, Math.PI * 1.85);
  else if (p.emo === "shocked") { c.fillStyle = NAVY; c.ellipse(W / 2, W * 0.67, W * 0.05, W * 0.065, 0, 0, Math.PI * 2); c.fill(); }
  else if (p.emo === "happy" || p.emo === "proud") { c.fillStyle = NAVY; c.arc(W / 2, W * 0.6, W * 0.1, 0.1, Math.PI - 0.1); c.closePath(); c.fill(); }
  else c.arc(W / 2, W * 0.58, W * 0.08, Math.PI * 0.2, Math.PI * 0.8);
  c.stroke();
  if (p.sweat > 0) { c.fillStyle = "#7FD3FF"; c.strokeStyle = NAVY; c.lineWidth = W * 0.012; const y = W * 0.3 + ((p.phase * 0.6) % 1) * W * 0.12; c.beginPath(); c.moveTo(W * 0.82, y - W * 0.06); c.quadraticCurveTo(W * 0.88, y + W * 0.02, W * 0.82, y + W * 0.03); c.quadraticCurveTo(W * 0.76, y + W * 0.02, W * 0.82, y - W * 0.06); c.fill(); c.stroke(); }
};
