// Look-development scene: framing check, all emotions, coins, signs. Not a video.
import { Story } from "../engine/plan";
import { Emotion } from "../engine/face";
import { coinBurst } from "../engine/props";
const EMOS: Emotion[] = ["neutral", "happy", "proud", "smug", "worried", "sad", "shocked", "angry", "sleeping"];
export const lookdev: Story = {
  id: "lookdev", frames: 300, town: { flags: ["us", "de"] },
  cast: [
    { id: "walmart", name: "BIGMART", body: "#5B9BE0", sign: "#2E5FA8", trim: "#24477E" },
    { id: "aldi", name: "SMALLSHOP", body: "#F7D46E", sign: "#24707E", trim: "#C6603A" },
    { id: "bean", kind: "person", body: "#E85D5D", shirt: "#E85D5D", hair: "#4A3426" },
    ...Array.from({ length: 4 }, (_, i) => ({ id: `mini${i}`, kind: "mini" as const, name: "SMALLSHOP", body: "#F4C64E", sign: "#1F4E8C" })),
  ],
  props: [{ id: "closed", kind: "board", text: "CLOSED" }],
  plan: (f) => {
    const emo = EMOS[Math.floor(f / 30) % EMOS.length];
    return {
      cam: { x: 0, k: f < 150 ? 1 : 0.9 },
      chars: {
        walmart: { x: -2.4, z: 0, emo, sweat: emo === "worried" ? 1 : 0, tear: emo === "sad" ? 1 : 0, arms: emo === "shocked" ? "up" : emo === "happy" ? "wave" : "rest", lookX: 0.8 },
        aldi: { x: 2.4, z: 0, emo: "smug", arms: "hips", lookX: -0.8 },
        bean: { x: 0, z: 1.2, emo: "happy" },
        ...Object.fromEntries([0, 1, 2, 3].map((i) => [`mini${i}`, { x: 6 + i * 2, z: -1.6, s: 1 }])),
      },
      coins: coinBurst(f, 60, [-2.4, 4.5, 0.5], 14, 3),
      props: { closed: { p: [2.4, 4.2, 1.3], rot: [0, 0, Math.sin(f / 8) * 0.1], s: 1 } },
      fx: [{ type: "sign", text: "-$1B", at: [-2.4, 5.6, 0], t0: 40, color: "#FF4A4A" }, { type: "qbox", at: [5, 6, 0], t0: 20 }],
    };
  },
};
