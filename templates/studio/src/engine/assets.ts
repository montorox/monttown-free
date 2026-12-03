// Load-once assets held behind delayRender: the Lilita One font (canvas text needs it on frame 1) and the
// CC0 'park' HDRI from @pmndrs/assets (image-based light).
import * as THREE from "three";
import { EXRLoader } from "three/examples/jsm/loaders/EXRLoader.js";
import { staticFile, delayRender, continueRender } from "remotion";
import { useEffect, useState } from "react";
// @ts-ignore - data-URL module
import parkUrl from "@pmndrs/assets/hdri/park.exr.js";

let fontP: Promise<void> | null = null;
export const loadFont = () => (fontP ??= (async () => {
  const ff = new FontFace("Lilita One", `url(${staticFile("fonts/LilitaOne-Regular.ttf")})`);
  await ff.load(); (document.fonts as unknown as { add: (f: FontFace) => void }).add(ff); await document.fonts.ready;
})());
let hdrP: Promise<THREE.DataTexture> | null = null;
export const loadHdri = () => (hdrP ??= new EXRLoader().loadAsync(parkUrl as string).then((t) => { t.mapping = THREE.EquirectangularReflectionMapping; return t; }));

export const useAssets = () => {
  const [ready, setReady] = useState<THREE.DataTexture | null>(null);
  const [h] = useState(() => delayRender("bentife assets", { timeoutInMilliseconds: 120000 }));
  useEffect(() => { Promise.all([loadFont(), loadHdri()]).then(([, hdr]) => { setReady(hdr); continueRender(h); }); }, [h]);
  return ready;
};
