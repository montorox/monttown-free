// Group "__PART___a" of __SLUG__ __PART__. Every cast/prop id here starts with "__PART___a_". Each shot: { from, to, flags, cam keys, pose(f) }.
// Write each shot's comment as VERB + PARTNER/PROP + WHAT CHANGES before its code (silent test: story readable with sound off).
import { ChapterFn } from "./types";
import { CharState } from "../../../engine/character";
import { makeCuer, Shot, emo, step, scaleTrack } from "../../../engine/dsl";

export const ch___PART___a: ChapterFn = (words, from, to) => {
  const c = makeCuer(words); void c;           // c.cue("exact words") -> frame of the first word of the next match
  const X = 0;                                   // town x for this group (town spans about -78..78)
  const shots: Shot[] = [
    // HERO pops in and waves -> a sign with the first number slams down
    { from, to, flags: ["us"], cam: [{ f: from, x: X, k: 1.3 }, { f: from + 30, dur: 30, x: X, k: 0.8 }],
      pose: (f) => ({ focus: "hero",
        chars: { hero: { x: X, z: 0, s: scaleTrack(f, from + 4), emo: emo(f, [[from, "happy"]]), arms: step(f, [[from + 10, "wave"]], undefined) } } as Record<string, CharState>,
        fx: [{ type: "sign", text: "HELLO", color: "#FFD12E", at: [X, 5.7, 0], t0: from + 20, t1: to }] }) },
  ];
  const sfx = [{ f: from + 4, name: "pop", vol: 0.4 }, { f: from + 20, name: "slam", vol: 0.45 }];
  return { shots, sfx, props: [], cast: [] };
};
