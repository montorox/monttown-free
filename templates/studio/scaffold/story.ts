// __SLUG__ __PART__: the story is a list of chapter groups (ch/__PART___*.ts), each covering [from, to) frames exactly.
// Group starts are word cues from the voice (makeCuer). Add a group: write ch/__PART___b.ts, add a cue to BOUNDS, add it to groups.
import raw from "./words___PART__.json";
import { Story } from "../../engine/plan";
import { makeCuer, planFrom } from "../../engine/dsl";
import { CAST, loadWords } from "./common";
import { FPS } from "../../engine/anim";
import { ch___PART___a } from "./ch/__PART___a";

export const WORDS = loadWords(raw as { w: string; s: number; e: number }[]);
export const TOTAL = Math.round(WORDS[WORDS.length - 1].e * FPS) + 8;
const c = makeCuer(WORDS); void c;
export const BOUNDS = { a: 0, end: TOTAL + 1 };
const groups = [ch___PART___a(WORDS, BOUNDS.a, BOUNDS.end)];

export const story: Story = {
  id: "__SLUG__-__PART__", frames: TOTAL, town: { flags: ["us"] },
  sfx: groups.flatMap((g) => g.sfx), cast: [...CAST, ...groups.flatMap((g) => g.cast)], props: groups.flatMap((g) => g.props),
  plan: planFrom(groups.flatMap((g) => g.shots), TOTAL),
};
