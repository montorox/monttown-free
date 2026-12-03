// The little world: sky dome, outlined cream clouds, green hills, two rows of terraced houses with orange gable
// roofs and white-framed windows, a church spire, a water tower, waving flags, round trees and hedges, a road with
// a dashed line, a parking strip with white bays, the stage pavement and the plain lawn in front.
// Static geometry is built once; update(f) moves walkers, cars, flags and clouds as pure functions of f.
import * as THREE from "three";
import { gbox, box, sphere, cyl, cone, mat, gableRoof, outline, canvasTex, NAVY } from "./toon";
import { Character } from "./character";
import { FPS, hash } from "./anim";

export type FlagKind = "us" | "de" | "kr";
export type TownOpts = { lawnZ: number; flags: FlagKind[]; seed?: number; xMin?: number; xMax?: number };

const WALLS = ["#F6E7C8", "#F2D3B3", "#E9EEF2", "#F7DCCB", "#DDE9D2", "#F3E2A9", "#EBD6E6", "#D7E6EE"];
const ROOFS = ["#E8743B", "#EE8546", "#DD6A35", "#F0905A"];

const skyMat = () => new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { cLow: { value: new THREE.Color("#F3E6D0") }, cHigh: { value: new THREE.Color("#CFE3EE") } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 cLow; uniform vec3 cHigh; varying vec3 vP;
    void main(){ float t = smoothstep(0.0, 0.16, vP.y); gl_FragColor = vec4(mix(cLow, cHigh, t), 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }`,
});

const flagTexture = (k: FlagKind) => {
  const { cv, tex } = canvasTex(256, 160); const c = cv.getContext("2d")!;
  if (k === "de") { ["#1E1E24", "#D93A3A", "#F6C635"].forEach((col, i) => { c.fillStyle = col; c.fillRect(0, (i * 160) / 3, 256, 160 / 3 + 1); }); }
  else if (k === "us") {
    for (let i = 0; i < 7; i++) { c.fillStyle = i % 2 ? "#FFFFFF" : "#D9433F"; c.fillRect(0, (i * 160) / 7, 256, 160 / 7 + 1); }
    c.fillStyle = "#2F4B8C"; c.fillRect(0, 0, 110, 92); c.fillStyle = "#FFFFFF";
    for (let r = 0; r < 4; r++) for (let q = 0; q < 5; q++) { c.beginPath(); c.arc(14 + q * 21, 14 + r * 21, 4, 0, Math.PI * 2); c.fill(); }
  } else { c.fillStyle = "#FFFFFF"; c.fillRect(0, 0, 256, 160); c.fillStyle = "#D9433F"; c.beginPath(); c.arc(128, 80, 34, Math.PI, 0); c.fill(); c.fillStyle = "#2F4B8C"; c.beginPath(); c.arc(128, 80, 34, 0, Math.PI); c.fill(); }
  tex.needsUpdate = true; return tex;
};

export class Town {
  root = new THREE.Group();
  walkers: { c: Character; x0: number; v: number; z: number }[] = [];
  cars: { g: THREE.Group; x0: number; v: number }[] = [];
  flagMats: THREE.Material[] = []; flagObjs: { k: FlagKind; objs: THREE.Object3D[] }[] = []; flagUniforms: { value: number }[] = [];
  clouds: { g: THREE.Group; x0: number }[] = [];
  constructor(o: TownOpts) {
    const xMin = o.xMin ?? -90, xMax = o.xMax ?? 90, L = xMax - xMin, cx = (xMin + xMax) / 2;
    const R = this.root;
    const sky = new THREE.Mesh(new THREE.SphereGeometry(480, 32, 16), skyMat()); sky.renderOrder = -10; R.add(sky);
    // ground pieces (front to back)
    const flat = (w: number, d: number, z: number, color: string | THREE.Material, y = 0) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), typeof color === "string" ? mat(color, { roughness: 0.85 }) : color);
      m.rotation.x = -Math.PI / 2; m.position.set(cx, y, z); m.receiveShadow = true; R.add(m); return m;
    };
    const lawn = flat(L + 200, 120, o.lawnZ + 60, new THREE.MeshBasicMaterial({ color: "#A8C969", toneMapped: false, fog: false }), 0.001);
    lawn.receiveShadow = false;
    flat(L + 200, o.lawnZ + 3, (o.lawnZ - 3) / 2, "#E9E0D2", 0.0);              // stage pavement z -3..lawnZ
    // kerb between pavement and parking
    const kerb = box(L + 200, 0.16, 0.35, "#F4EEE4", 0.06); kerb.position.set(cx, 0.06, -3.05); R.add(kerb);
    flat(L + 200, 4, -5, "#CFCBC2", 0.0);                                       // parking z -3..-7
    for (let x = xMin; x <= xMax; x += 3.2) { const l = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 3.2), new THREE.MeshBasicMaterial({ color: "#FFFFFF" })); l.rotation.x = -Math.PI / 2; l.position.set(x, 0.012, -5.2); R.add(l); }
    flat(L + 200, 5, -9.5, "#A7ABBB", 0.0);                                     // road z -7..-12
    for (let x = xMin; x <= xMax; x += 3) { const l = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.18), new THREE.MeshBasicMaterial({ color: "#FFFFFF" })); l.rotation.x = -Math.PI / 2; l.position.set(x, 0.012, -9.5); R.add(l); }
    flat(L + 200, 2.6, -13.3, "#E6DCCB", 0.0);                                  // back pavement
    const kerb2 = box(L + 200, 0.14, 0.3, "#F4EEE4", 0.05); kerb2.position.set(cx, 0.05, -12.05); R.add(kerb2);
    flat(L + 400, 400, -214.6, "#A9CB6E", -0.01);                               // fields behind
    // hills
    for (let i = 0; i < 14; i++) {
      const h = sphere(1, "#9CC266", 28); const sx = 40 + hash(i * 3.1) * 50, sy = 10 + hash(i * 5.7) * 12;
      h.scale.set(sx, sy, 22); h.position.set(xMin - 60 + (i / 13) * (L + 120) + hash(i) * 10, -2, -120 - hash(i * 2.3) * 40);
      (h.material as THREE.MeshStandardMaterial).color.set(i % 2 ? "#9CC266" : "#8DB85C"); h.castShadow = false; R.add(h);
    }
    // houses: two rows of terraced houses
    let seed = o.seed ?? 1;
    const house = (x: number, z: number, w: number, h: number, wall: string, roof: string, rowDepth = 5) => {
      const g = new THREE.Group(); g.position.set(x, 0, z);
      const b = gbox(w, h, rowDepth, wall, 0.12, 0.08); b.position.y = h / 2; g.add(b);
      const r = gableRoof(w + 0.3, rowDepth + 0.5, h * 0.42, roof); r.position.y = h; g.add(r);
      const winM = mat("#BFDDEE", { roughness: 0.35 }), frameM = mat("#FFFFFF");
      const floors = h > 4.4 ? 2 : 1, cols = Math.max(1, Math.round(w / 1.9));
      for (let fl = 0; fl < floors; fl++) for (let q = 0; q < cols; q++) {
        const wx = -w / 2 + (w / cols) * (q + 0.5), wy = floors === 2 ? (fl === 0 ? h * 0.3 : h * 0.72) : h * 0.6;
        if (fl === 0 && q === Math.floor(cols / 2) && floors === 2) {
          const door = box(0.85, 1.7, 0.12, roof === ROOFS[0] ? "#5B7FB8" : "#6BA368", 0.06); door.position.set(wx, 0.85, rowDepth / 2 + 0.03); g.add(door);
          const df = box(1.05, 1.85, 0.08, frameM, 0.04); df.position.set(wx, 0.92, rowDepth / 2 + 0.0); g.add(df); continue;
        }
        const f = box(0.95, 1.05, 0.1, frameM, 0.04); f.position.set(wx, wy, rowDepth / 2 + 0.02); g.add(f);
        const wi = box(0.72, 0.82, 0.06, winM, 0.03); wi.position.set(wx, wy, rowDepth / 2 + 0.06); g.add(wi);
      }
      const ch = box(0.5, 1.0, 0.5, "#C9673F", 0.06); ch.position.set(w * 0.25, h + h * 0.3, -0.6); g.add(ch);
      R.add(g); return g;
    };
    for (const [row, z, hBase] of [[0, -30, 4.0], [1, -39, 5.4]] as const) {
      let x = xMin;
      while (x < xMax) {
        const w = 3.4 + hash(seed++) * 2.2, h = hBase + hash(seed++) * 1.6;
        if (hash(seed++) < 0.16 && row === 0) { // gap with a tree
          const t = this.tree(x + 1.8, z + 1, 1.2 + hash(seed) * 0.5); R.add(t); x += 3.6; continue;
        }
        house(x + w / 2, z, w, h, WALLS[Math.floor(hash(seed++) * WALLS.length)], ROOFS[Math.floor(hash(seed++) * ROOFS.length)]);
        x += w + (row === 1 ? 0.2 : 0.05);
      }
    }
    // church with a spire
    const church = new THREE.Group(); church.position.set(14, 0, -50);
    const nave = gbox(5, 6, 9, "#F4EBDD", 0.15); nave.position.y = 3; church.add(nave);
    const nr = gableRoof(5.4, 9.6, 2.6, "#D9673A"); nr.rotation.y = 0; nr.position.y = 6; church.add(nr);
    const tower = gbox(2.6, 10, 2.6, "#F4EBDD", 0.12); tower.position.set(0, 5, 5); church.add(tower);
    const sp = cone(2.0, 6, "#5E7FA8", 4); sp.rotation.y = Math.PI / 4; sp.position.set(0, 13, 5); church.add(sp);
    const clock = cyl(0.6, 0.6, 0.1, "#FFFFFF"); clock.rotation.x = Math.PI / 2; clock.position.set(0, 8.5, 6.33); church.add(clock);
    R.add(church);
    // water tower
    const wt = new THREE.Group(); wt.position.set(-20, 0, -54);
    for (const [lx, lz] of [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]]) { const leg = cyl(0.18, 0.22, 11, "#B9C2CC", 8); leg.position.set(lx, 5.5, lz); wt.add(leg); }
    const tank = cyl(3.2, 3.2, 4.2, "#DCE6EE", 28); tank.position.y = 13; wt.add(tank);
    const band = cyl(3.25, 3.25, 0.5, "#E8743B", 28); band.position.y = 12; wt.add(band);
    const cap = cyl(0.2, 3.5, 1.6, "#E8743B", 28); cap.position.y = 15.9; wt.add(cap);
    R.add(wt);
    // trees and hedges along the back pavement and between rows
    for (let x = xMin + 2; x < xMax; x += 7 + hash(x) * 6) { R.add(this.tree(x, -14.6, 0.9 + hash(x * 1.7) * 0.5)); }
    for (let x = xMin; x < xMax; x += 5.5) { const hd = gbox(3.8, 0.8, 0.9, "#6FA84C", 0.35, 0.12); hd.position.set(x + 1.5, 0.4, -15.1); R.add(hd); }
    for (let x = xMin + 4; x < xMax; x += 11) { R.add(this.tree(x + hash(x) * 4, -44 - hash(x * 3) * 6, 1.4 + hash(x * 2) * 0.6)); }
    for (let x = xMin + 3; x < xMax; x += 9 + hash(x * 5) * 7) { R.add(this.tree(x, -21 - hash(x * 9) * 4, 1.0 + hash(x * 4) * 0.4)); }
    // flags on poles at the back
    o.flags.forEach((k, i) => {
      for (let n = 0; n < 6; n++) {
        const fx = xMin + 10 + ((n * o.flags.length + i) * L) / (6 * o.flags.length) + 3;
        const pole = cyl(0.07, 0.07, 6.5, "#F4F4F4", 8); pole.position.set(fx, 3.25, -14.2); R.add(pole); const grp: THREE.Object3D[] = [pole];
        const ball = sphere(0.14, "#F6C635", 10); ball.position.set(fx, 6.55, -14.2); R.add(ball); grp.push(ball);
        const u = { value: 0 }; this.flagUniforms.push(u);
        const m = new THREE.MeshStandardMaterial({ map: flagTexture(k), roughness: 0.8, side: THREE.DoubleSide });
        m.onBeforeCompile = (sh) => {
          sh.uniforms.uT = u;
          sh.vertexShader = "uniform float uT;\n" + sh.vertexShader.replace("#include <begin_vertex>",
            "#include <begin_vertex>\nfloat k = (position.x + 0.8) / 1.6; transformed.z += sin(position.x * 3.2 - uT * 5.0 + " + (n + i * 3).toFixed(1) + ") * 0.16 * k; transformed.y += sin(position.x * 2.0 - uT * 4.0) * 0.04 * k;");
        };
        const fl = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.0, 16, 8), m); fl.position.set(fx + 0.82, 5.8, -14.2); fl.castShadow = true; R.add(fl); grp.push(fl); this.flagObjs.push({ k, objs: grp });
      }
    });
    // clouds: clusters of cream spheres with a dark outline
    const cloudM = new THREE.MeshToonMaterial({ color: "#F8E2CC", fog: false });
    for (let i = 0; i < 12; i++) {
      const g = new THREE.Group();
      const n = 4 + Math.floor(hash(i * 9) * 3);
      for (let j = 0; j < n; j++) {
        const r = 2.6 + hash(i * 7 + j) * 2.2; const m = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), cloudM);
        m.position.set((j - n / 2) * 3.4 + hash(j + i) * 1.4, hash(i + j * 3) * 3 - (j === 0 || j === n - 1 ? 1.5 : 0), hash(j * 5 + i) * 2); m.scale.y = 0.82;
        outline(m, 0.42); g.add(m);
      }
      const x0 = xMin - 80 + (i / 11) * (L + 160);
      g.position.set(x0, 27 + hash(i * 4.4) * 12, -200 - hash(i * 1.3) * 30); R.add(g); this.clouds.push({ g, x0 });
    }
    // parked cars and driving cars
    const carCols = ["#E85D5D", "#5DA9E8", "#F6C635", "#7BC67B", "#F29A5B", "#B18BE0"];
    for (let x = xMin + 3; x < xMax; x += 9.6 + hash(x) * 6.4) { if (hash(x * 3) < 0.45) { const c = this.car(carCols[Math.floor(hash(x) * 6)]); c.position.set(x, 0, -5.3); c.rotation.y = Math.PI / 2; R.add(c); } }
    for (let i = 0; i < 6; i++) {
      const c = this.car(carCols[i % 6]); const dir = i % 2 ? 1 : -1; c.position.z = dir > 0 ? -8.4 : -10.6; c.rotation.y = dir > 0 ? 0 : Math.PI; c.rotation.y += Math.PI / 2 * 0; R.add(c);
      this.cars.push({ g: c, x0: xMin + hash(i * 8) * L, v: dir * (4 + hash(i) * 2) });
    }
    // little people walking along the back pavement
    const shirts = ["#E85D5D", "#5DA9E8", "#F6C635", "#7BC67B", "#F29A5B", "#B18BE0", "#FF8FB1"];
    for (let i = 0; i < 14; i++) {
      const c = new Character({ id: `walker${i}`, kind: "person", body: shirts[i % 7], shirt: shirts[i % 7], hair: i % 3 ? "#4A3426" : "#E0B050", skin: ["#F2C9A0", "#C98E62", "#8D5A3B"][i % 3], seed: i * 31 });
      const dir = hash(i * 2.2) < 0.5 ? 1 : -1;
      R.add(c.root); this.walkers.push({ c, x0: xMin + hash(i * 6.1) * L, v: dir * (1.0 + hash(i) * 0.5), z: -12.9 - hash(i * 3.3) * 0.9 });
    }
    this.range = [xMin, xMax];
  }
  range: [number, number];
  tree(x: number, z: number, s = 1) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s);
    const tr = cyl(0.18, 0.25, 1.6, "#9A6A44", 10); tr.position.y = 0.8; g.add(tr);
    const greens = ["#6DB050", "#7DBE5A", "#5FA048"];
    const a = sphere(1.25, greens[Math.floor(hash(x + z) * 3)], 22); a.position.y = 2.4; g.add(a);
    const b = sphere(0.85, greens[Math.floor(hash(x * 2 + z) * 3)], 18); b.position.set(0.6, 3.1, 0.2); g.add(b);
    return g;
  }
  car(color: string) {
    const g = new THREE.Group();
    const b = gbox(3.2, 0.8, 1.6, color, 0.3, 0.1); b.position.y = 0.65; g.add(b);
    const cab = gbox(1.8, 0.7, 1.4, "#EAF4FA", 0.28, 0.05); cab.position.set(-0.15, 1.35, 0); g.add(cab);
    for (const [wx, wz] of [[-1, 0.75], [1, 0.75], [-1, -0.75], [1, -0.75]]) { const w = cyl(0.34, 0.34, 0.3, "#3A3F5C", 14); w.rotation.x = Math.PI / 2; w.position.set(wx, 0.34, wz); g.add(w); }
    return g;
  }
  setFlags(kinds?: FlagKind[]) { for (const g of this.flagObjs) { const v = !kinds || kinds.includes(g.k); for (const o of g.objs) o.visible = v; } }
  update(f: number) {
    const t = f / FPS, [a, b] = this.range, L = b - a;
    const wrap = (x: number) => a + ((((x - a) % L) + L) % L);
    for (const w of this.walkers) { const x = wrap(w.x0 + w.v * t); w.c.update({ x, z: w.z, yaw: w.v > 0 ? Math.PI / 2 : -Math.PI / 2, run: 0.45, arms: "run" }, f); }
    for (const c of this.cars) { c.g.position.x = wrap(c.x0 + c.v * t); c.g.rotation.y = c.v > 0 ? 0 : Math.PI; }
    for (const u of this.flagUniforms) u.value = t;
    for (const c of this.clouds) c.g.position.x = c.x0 + t * 0.6;
  }
}
