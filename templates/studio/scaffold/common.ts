// __SLUG__: cast, caption colours and transcript fixes. Brand stores get plain-text names and colours that are NOT the
// real brand's (no logos). Store specs: body/sign/trim/roof colours, stripes, w/h/d size; people: kind "person".
import { CharSpec } from "../../engine/character";
import { fixWords } from "../../engine/words";
import { Word, COLORS } from "../../engine/Overlay";

// whisper mishearings of names: "Heard": "Right"
export const FIXES: Record<string, string> = {};
export const loadWords = (raw: Word[]) => fixWords(raw, FIXES);

export const CAST: CharSpec[] = [
  { id: "hero", name: "HERO", body: "#F7E3B0", sign: "#24707E", trim: "#C6603A", roof: "#24707E", stripes: ["#F6C443", "#E8743B"], door: "glass", w: 2.9, h: 2.75, d: 2.3 },
  { id: "rival", name: "RIVAL", body: "#5B9BE0", sign: "#2E5FA8", trim: "#24477E", roof: "#2C569A", door: "glass", w: 3.7, h: 3.0, d: 2.8 },
];

// caption colours: yellow names/numbers, red losses/danger, green wins/growth (edit the name list per video)
const YEL = /^(hero|rival)$/i;
const RED = /^(lost|lose|loss|failed|closed|never|no|cost|war|left)$/i;
const GRN = /^(won|win|grew|cheap|cheaper|growth|new|beat)$/i;
export const colorOf = (w: string) => {
  const c = w.replace(/[^\p{L}\p{N}'$%,.-]/gu, "").replace(/[.,]+$/, "");
  if (/\d/.test(c) || /^\$/.test(c) || YEL.test(c)) return COLORS.y;
  if (RED.test(c)) return COLORS.r; if (GRN.test(c)) return COLORS.g; return undefined;
};
