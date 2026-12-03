// Frame layout per format. All fractions are of the frame height, measured from the top.
// 9:16 numbers come from the reference brief: hero base at 55 %, lawn from ~60 %, caption centred at 64 %,
// bottom 15 % kept empty for the app's buttons. 16:9 is our own: no burned captions (YouTube CC from the SRT),
// so the world fills the frame and only a thin lawn strip stays as the house signature.
export type Fmt = "v" | "w";
export type Layout = {
  fmt: Fmt; W: number; H: number;
  fov: number;        // vertical field of view, degrees
  feetY: number;      // where the hero's base sits
  topY: number;       // where the top of a 4.6 m hero sits (sets the camera distance)
  lawnY: number;      // where the lawn should start in the standard framing
  capY: number;       // caption centre
  capPx: number;      // caption font size for one or two short words
  capMaxW: number;    // caption max width as a fraction of the frame width
  camRatio: number;   // camera height / distance (0.185 in the brief)
};
export const LAYOUTS: Record<Fmt, Layout> = {
  v: { fmt: "v", W: 1080, H: 1920, fov: 36, feetY: 0.55, topY: 0.272, lawnY: 0.60, capY: 0.655, capPx: 118, capMaxW: 0.86, camRatio: 0.185 },
  w: { fmt: "w", W: 1920, H: 1080, fov: 30, feetY: 0.80, topY: 0.36, lawnY: 0.885, capY: 0.94, capPx: 104, capMaxW: 0.7, camRatio: 0.185 },
};
export const fmtFromSize = (w: number, h: number): Fmt => (w >= h ? "w" : "v");
