// Prop check scene (not a video): two stores, a person, and every MontTown Free prop. setup.sh renders frame 60 as its test.
import { Story } from "../engine/plan";
import { planFrom } from "../engine/dsl";

export const kitdev: Story = {
  id: "kitdev", frames: 200, town: { flags: ["us"] },
  cast: [
    { id: "big", name: "BIGMART", body: "#5B9BE0", sign: "#2E5FA8", trim: "#24477E", roof: "#2C569A", door: "glass", w: 3.7, h: 3.0, d: 2.8 },
    { id: "small", name: "SMALLSHOP", body: "#F7E3B0", sign: "#24707E", trim: "#C6603A", roof: "#24707E", stripes: ["#F6C443", "#E8743B"], door: "glass", w: 2.9, h: 2.75, d: 2.3 },
    { id: "shopper", kind: "person", body: "#E85D5D", shirt: "#E85D5D", hair: "#4A3426" },
  ],
  props: [
    { id: "closed", kind: "board", text: "CLOSED", w: 2.1, h: 0.75 }, { id: "tag", kind: "post", text: "$1.50", color: "#FFD12E" },
    { id: "crate", kind: "crate", text: "450" }, { id: "cart", kind: "cart" }, { id: "truck", kind: "truck", text: "DELIVERY" },
  ],
  plan: planFrom([{ from: 0, to: 200, cam: [{ f: 0, x: 0, k: 1.5 }], pose: () => ({ focus: "small",
    chars: { big: { x: -4.5, z: 0, emo: "worried", sweat: 1 }, small: { x: 3.5, z: 0, emo: "happy", arms: "wave" }, shopper: { x: 0.5, z: 1.6, emo: "happy" } },
    props: { closed: { p: [-4.5, 2.4, 1.6] }, tag: { p: [1.2, 0, 1.2] }, crate: { p: [6.4, 0, 0.8] }, cart: { p: [-1.6, 0, 1.6] }, truck: { p: [9.5, 0, -1.5] } },
    fx: [{ type: "sign", text: "MONTTOWN", color: "#6EE87A", at: [0, 5.8, 0], t0: 0 }] }) }], 200),
};
