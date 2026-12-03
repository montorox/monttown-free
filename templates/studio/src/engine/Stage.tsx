// The 3D layer: one continuous little world. Lighting is the same in every shot (this is what makes it look
// like a soft toy and not a flat WebGL demo): park HDRI at ~0.6, warm key from the upper left with 2048 soft
// shadows fitted tightly around the stage, soft rim from behind, a camera fill so faces always read, N8AO contact
// shadows, light bloom (0.25), neutral tone mapping and a light fog toward the horizon.
import React, { useMemo } from "react";
import * as THREE from "three";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer, N8AO, Bloom, ToneMapping } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import { useCurrentFrame } from "remotion";
import { Layout } from "./layout";
import { Town } from "./town";
import { Character } from "./character";
import { CoinPool, Board } from "./props";
import { makeProp, PropObj } from "./kit";
import { Story, applyCam, Plan } from "./plan";
import { solveFraming, groundZAt } from "./framing";

export const lawnZFor = (L: Layout) => groundZAt(L, solveFraming(L), L.lawnY);

class World {
  root = new THREE.Group(); town: Town; chars = new Map<string, Character>(); boards = new Map<string, Board | PropObj>(); coins = new CoinPool(90);
  key: THREE.DirectionalLight; rim: THREE.DirectionalLight; fill: THREE.DirectionalLight; hemi: THREE.HemisphereLight;
  constructor(story: Story, L: Layout) {
    this.town = new Town({ ...story.town, lawnZ: lawnZFor(L) }); this.root.add(this.town.root);
    for (const s of story.cast) { const c = new Character(s); this.chars.set(s.id, c); this.root.add(c.root); }
    for (const p of story.props ?? []) { const b = p.kind === "board" ? new Board(p) : makeProp(p); if (!b) continue; this.boards.set(p.id, b); this.root.add(b.g); }
    this.root.add(this.coins.mesh);
    this.key = new THREE.DirectionalLight("#FFF1DC", 2.1); this.key.castShadow = true;
    const sc = this.key.shadow; sc.mapSize.set(2048, 2048); sc.bias = -0.0004; sc.normalBias = 0.03; sc.radius = 6; sc.blurSamples = 16;
    const oc = sc.camera as THREE.OrthographicCamera; oc.left = -15; oc.right = 15; oc.top = 12; oc.bottom = -12; oc.near = 1; oc.far = 80;
    this.root.add(this.key, this.key.target);
    this.rim = new THREE.DirectionalLight("#FFE6C8", 0.9); this.root.add(this.rim, this.rim.target);
    this.fill = new THREE.DirectionalLight("#FFFFFF", 0.45); this.root.add(this.fill, this.fill.target);
    this.hemi = new THREE.HemisphereLight("#EAF2F8", "#C8D9A8", 0.25); this.root.add(this.hemi);
  }
  apply(p: Plan, f: number, cam: THREE.PerspectiveCamera) {
    this.town.update(f); this.town.setFlags(p.flags);
    for (const [id, c] of this.chars) { const st = p.chars[id]; if (st) c.update(st, f); else c.root.visible = false; }
    for (const [id, b] of this.boards) b.update(p.props?.[id], f);
    this.coins.update(p.coins ?? []);
    // lights follow the camera's focus so the shadow camera stays tight around the stage
    const fx = p.cam.x, fz = p.cam.z ?? 0, k = Math.max(0.6, p.cam.k ?? 1);
    this.key.position.set(fx - 14, 22, fz + 14); this.key.target.position.set(fx, 0, fz - 3);
    const oc = this.key.shadow.camera as THREE.OrthographicCamera; const ext = 15 * k;
    if (oc.right !== ext) { oc.left = -ext; oc.right = ext; oc.top = 12 * k; oc.bottom = -12 * k; oc.updateProjectionMatrix(); }
    this.rim.position.set(fx + 6, 10, fz - 22); this.rim.target.position.set(fx, 1.5, fz);
    this.fill.position.copy(cam.position); this.fill.target.position.set(fx, 2, fz);
  }
}

const Inner: React.FC<{ story: Story; L: Layout; hdr: THREE.DataTexture }> = ({ story, L, hdr }) => {
  const f = useCurrentFrame();
  const { camera, scene } = useThree();
  const world = useMemo(() => new World(story, L), [story, L]);
  useMemo(() => {
    scene.environment = hdr; scene.environmentIntensity = 0.6; scene.background = null;
    scene.fog = new THREE.Fog("#F3E6D0", 70, 260);
  }, [scene, hdr]);
  const cam = camera as THREE.PerspectiveCamera;
  const plan = story.plan(f, L);
  applyCam(cam, plan.cam, L, f);
  world.apply(plan, f, cam);
  return (
    <>
      <primitive object={world.root} dispose={null} />
      <EffectComposer multisampling={4} enableNormalPass={false}>
        <N8AO aoRadius={1.6} distanceFalloff={0.8} intensity={1.8} color="#2a2340" quality="high" halfRes={false} />
        <Bloom intensity={0.25} luminanceThreshold={0.85} luminanceSmoothing={0.25} mipmapBlur />
        <ToneMapping mode={ToneMappingMode.NEUTRAL} />
      </EffectComposer>
    </>
  );
};

export const Stage: React.FC<{ story: Story; L: Layout; hdr: THREE.DataTexture }> = ({ story, L, hdr }) => (
  <ThreeCanvas width={L.W} height={L.H} shadows={{ type: THREE.PCFSoftShadowMap }}
    gl={{ antialias: false, stencil: false, powerPreference: "high-performance" }} camera={{ fov: L.fov, near: 0.3, far: 1200 }}>
    <Inner story={story} L={L} hdr={hdr} />
  </ThreeCanvas>
);
