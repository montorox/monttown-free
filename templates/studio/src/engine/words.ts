// Clean up whisper output for captions and cues: merge split numbers ("2" ",600" -> "2,600"), fix names.
import { Word } from "./Overlay";
export const fixWords = (raw: Word[], fixes: Record<string, string> = {}): Word[] => {
  const out: Word[] = [];
  for (const w of raw) {
    const prev = out[out.length - 1];
    if (prev && /^[,.]\d/.test(w.w) && /\d$/.test(prev.w)) { prev.w += w.w; prev.e = w.e; continue; }
    if (prev && /^%/.test(w.w)) { prev.w += w.w; prev.e = w.e; continue; }
    const key = w.w.replace(/[.,!?;:]+$/, ""), tail = w.w.slice(key.length);
    out.push({ ...w, w: (fixes[key] ?? key) + tail });
  }
  return out;
};
