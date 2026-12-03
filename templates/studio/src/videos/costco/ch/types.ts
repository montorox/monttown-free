// One chapter group of the long form: its shots (covering [from, to) exactly), SFX, and its own cast and props.
// IDs of cast and props MUST start with the group's prefix (e.g. "a_greeter") so groups never collide.
import { Shot } from "../../../engine/dsl";
import { PropSpec, Story } from "../../../engine/plan";
import { CharSpec } from "../../../engine/character";
import { Word } from "../../../engine/Overlay";
export type Chapter = { shots: Shot[]; sfx: NonNullable<Story["sfx"]>; props: PropSpec[]; cast: CharSpec[] };
export type ChapterFn = (words: Word[], from: number, to: number) => Chapter;
