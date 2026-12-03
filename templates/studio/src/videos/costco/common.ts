// costco (MontTown free sample): cast, caption colours and transcript fixes. Plain-text store name in colours that are
// NOT the real brand's (no logos). Only free-edition features are used in this video.
import { CharSpec } from "../../engine/character";
import { fixWords } from "../../engine/words";
import { Word, COLORS } from "../../engine/Overlay";

export const FIXES: Record<string, string> = { Senegal: "Sinegal", senegal: "Sinegal" };
export const loadWords = (raw: Word[]) => fixWords(raw, FIXES); // fixWords also joins "$1" ".50" -> "$1.50"

const STAFF = "#2F8F5B";
export const CAST: CharSpec[] = [
  { id: "costco", name: "COSTCO", body: "#F3E7C9", sign: "#2F8F5B", trim: "#E0A33A", roof: "#2F8F5B", stripes: ["#E0A33A", "#F6D27A"], door: "glass", w: 3.8, h: 3.1, d: 2.9 },
  { id: "vendor", kind: "person", body: "#F4F1EA", shirt: "#F4F1EA", vest: STAFF, hat: STAFF, skin: "#E8B98F" },
  { id: "boss", kind: "person", body: "#3D5A80", shirt: "#3D5A80", hair: "#3B2A20", skin: "#F2C9A0" },
  { id: "founder", kind: "person", body: "#7A4E33", shirt: "#7A4E33", hair: "#EDEDED", skin: "#EBC199" },
  { id: "you", kind: "person", body: "#E85D5D", shirt: "#E85D5D", hair: "#2B1E16", skin: "#C68A5E" },
  ...["#6EC6FF", "#F78FB3", "#C792EA", "#F2A65A", "#3FA34D", "#4A90C2"].map((c, i) => ({ id: `m${i}`, kind: "person" as const, body: c, shirt: c,
    hair: ["#3A2A1E", "#1E1A18", "#B5651D", "#2B2B2B", "#C9A26B", "#4A3426"][i], skin: ["#F0C8A0", "#8C5A3C", "#F2D0B0", "#C98E6A", "#E0B48A", "#F2C9A0"][i] })),
  ...[0, 1, 2].map((i) => ({ id: `mid${i}`, kind: "person" as const, body: "#8A8F99", shirt: "#8A8F99", hat: "#5A5F69", skin: ["#F2C9A0", "#C98E6A", "#E8B98F"][i] })),
];

// caption colours: yellow names/numbers, red costs/rises, green wins/cheap
const YEL = /^(costco|costco's|sinegal|jim|1980s)$/i;
const RED = /^(rent|gas|expensive|no|lose|up|raise)$/i;
const GRN = /^(cheap|lower|keep|fewer|renewing|members|membership|profit)$/i;
export const colorOf = (w: string) => {
  const c = w.replace(/[^\p{L}\p{N}'$%,.-]/gu, "").replace(/[.,]+$/, "");
  if (/\d/.test(c) || /^\$/.test(c) || YEL.test(c)) return COLORS.y;
  if (RED.test(c)) return COLORS.r; if (GRN.test(c)) return COLORS.g; return undefined;
};
