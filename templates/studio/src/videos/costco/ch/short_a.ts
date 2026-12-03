// Group "short_a" of costco short (MontTown FREE sample): the whole Short. Free features only: store/person
// characters, props board/post/crate/cart/truck, fx sign/stamp/label/qbox/sparkle/speed, coins.
import { ChapterFn } from "./types";
import { CharState } from "../../../engine/character";
import { PropSpec } from "../../../engine/plan";
import { makeCuer, Shot, emo, step, scaleTrack, travel, accent } from "../../../engine/dsl";
import { coinBurst } from "../../../engine/props";

const Y = "#FFD12E", R = "#FF4A4A", G = "#6EE87A";
const PROPS: PropSpec[] = [
  { id: "sa_tag", kind: "post", text: "$1.50", color: Y, w: 1.9, h: 0.85, postH: 1.5 },
  { id: "sa_dog", kind: "crate", text: "HOT DOG", w: 1.1, h: 0.6 },
  { id: "sa_soda", kind: "crate", text: "SODA", w: 0.7, h: 0.9 },
  { id: "sa_rent", kind: "post", text: "RENT", color: "#FFFFFF", w: 1.9, h: 0.8, postH: 1.2 },
  { id: "sa_gas", kind: "post", text: "GAS", color: "#FFFFFF", w: 1.9, h: 0.8, postH: 1.2 },
  { id: "sa_cost", kind: "post", text: "MAKING IT", color: "#FFFFFF", w: 2.3, h: 0.8, postH: 1.2 },
  { id: "sa_tag2", kind: "post", text: "$1.50", color: Y, w: 1.9, h: 0.85, postH: 1.2 },
  { id: "sa_truck", kind: "truck", text: "HOT DOG PLANT", color: "#2F8F5B" },
  ...[0, 1, 2, 3, 4, 5].map((i) => ({ id: `sa_cr${i}`, kind: "crate" as const, text: "HOT DOGS", w: 1.0, h: 0.7 })),
  { id: "sa_low", kind: "post", text: "COST", color: "#FFFFFF", w: 1.9, h: 0.8, postH: 1.3 },
  { id: "sa_mem", kind: "post", text: "MEMBERS", color: G, w: 2.4, h: 0.85, postH: 2.2 },
  { id: "sa_cart", kind: "cart" },
  { id: "sa_tag3", kind: "post", text: "$1.50", color: Y, w: 1.9, h: 0.85, postH: 1.5 },
];

export const ch_short_a: ChapterFn = (words, from, to) => {
  const c = makeCuer(words);
  const k = {
    dog: c.cue("hot dog"), soda: c.cue("soda"), p1: c.cue("$1.50"), in80: c.cue("In the 1980s"), p2: c.cue("$1.50 too"),
    rent: c.cue("Rent went up"), gas: c.cue("Gas went up"), even: c.cue("Even the hot dog"), exp: c.cue("expensive"),
    why: c.cue("So why won't"), change: c.cue("change the price"), story: c.cue("The story goes"), boss: c.cue("A boss once"),
    founder: c.cue("co-founder"), raise: c.cue("raise it"), no: c.cue("said no"), find: c.cue("Find another way"),
    did: c.cue("So Costco did"), built: c.cue("built its own"), plants: c.cue("plants"), fewer: c.cue("Fewer middlemen"),
    lower: c.cue("Lower cost"), trick: c.cue("And here's the trick"), isnt: c.cue("isn't really"), sells: c.cue("sells"),
    you: c.cue("You are"), big: c.cue("A big part"), fees: c.cue("membership fees"), cheap: c.cue("A cheap lunch"),
    back: c.cue("coming back"), renew: c.cue("renewing"), lose: c.cue("Lose a little"), keep: c.cue("Keep a member"),
    years: c.cue("for years"), would: c.cue("So, would you"), more: c.cue("pay more"), same: c.cue("stayed the same"),
  };
  const A = -20, B = 8, C = 34, D = 58, E = -46;
  const shots: Shot[] = [
    // HOOK: the vendor holds the stand; a $1.50 tag slams onto its post, HOT DOG + SODA pop up next to it
    { from, to: k.in80, flags: ["us"], cam: [{ f: from, x: A - 2.0, k: 0.72 }, { f: k.p1 + 2, dur: 24, x: A + 0.3, k: 1.2 }],
      pose: (f) => ({ focus: "vendor",
        chars: { costco: { x: A + 2.6, z: -0.8, s: 1, emo: "proud", arms: step(f, [[k.p1, "up"]], "rest") },
                 vendor: { x: A - 2.2, z: 0.6, s: 1.15, emo: emo(f, [[0, "happy"], [k.p1, "proud"]]), arms: step(f, [[k.dog, "out"], [k.p1, "point"]], "wave") } } as Record<string, CharState>,
        props: { sa_tag: { p: [A - 0.1, 0, 1.1], s: 1.15 }, sa_dog: { p: [A - 0.7, 0, 1.9], s: scaleTrack(f, Math.max(0, k.dog - 4)) },
                 sa_soda: { p: [A + 0.4, 0, 1.9], s: scaleTrack(f, k.soda) } },
        fx: [{ type: "sparkle", at: [A, 3.2, 1], t0: k.p1 }] }) },
    // 1980s: pull back wide, a "1980s" sign drops, the tag stays the same, vendor shrugs (hips)
    { from: k.in80, to: k.rent, flags: ["us"], cam: [{ f: k.in80, x: A + 0.3, k: 1.2 }, { f: k.p2, dur: 26, x: A + 0.3, k: 1.32 }],
      pose: (f) => ({ focus: "vendor",
        chars: { costco: { x: A + 2.6, z: -0.8, s: 1, emo: "smug" }, vendor: { x: A - 2.2, z: 0.6, s: 1.15, emo: "smug", arms: step(f, [[k.p2, "hips"]], "rest") } } as Record<string, CharState>,
        props: { sa_tag: { p: [A - 0.1, 0, 1.1], s: 1.15 }, sa_dog: { p: [A - 0.7, 0, 1.9] }, sa_soda: { p: [A + 0.4, 0, 1.9] } },
        fx: [{ type: "sign", text: "1980s", color: "#FFFFFF", at: [A - 0.1, 5.4, 0], t0: k.in80 + 4, tilt: -5 }, { type: "label", text: "SAME PRICE", at: [A - 0.1, 0.6, 1.6], t0: k.p2 + 4, color: Y }] }) },
    // RISING COSTS: RENT, GAS, MAKING IT posts turn red and grow on their words; the $1.50 tag beside them doesn't move
    { from: k.rent, to: k.why, flags: ["us"], cam: [{ f: k.rent, x: B - 3.6, k: 0.9 }, { f: k.gas, dur: 20, x: B - 0.8, k: 0.9 }, { f: k.exp, dur: 22, x: B + 1.0, k: 1.05 }],
      pose: (f) => {
        const up = (at: number, base: string) => f >= at ? base + " ▲" : base;
        const sz = (at: number) => scaleTrack(f, Math.max(from, at - 6), [[at, 1.3]], 1.1);
        return { focus: "vendor",
          chars: { vendor: { x: B + 4.2, z: 1.0, s: 1.05, emo: emo(f, [[0, "worried"], [k.exp, "shocked"]]), sweat: f > k.gas ? 1 : 0, arms: step(f, [[k.exp, "cover"]], "rest") } } as Record<string, CharState>,
          props: { sa_rent: { p: [B - 3.6, 0, 0.6], s: sz(k.rent), text: up(k.rent, "RENT") }, sa_gas: { p: [B - 0.8, 0, 0.6], s: sz(k.gas), text: up(k.gas, "GAS") },
                   sa_cost: { p: [B + 2.2, 0, 0.6], s: sz(k.even), text: up(k.exp, "MAKING IT") }, sa_tag2: { p: [B + 1.2, 0, 2.2], s: f >= k.exp ? 1 : 0 } },
          fx: [{ type: "stamp", text: "UP", at: [B - 3.6, 3.4, 0.6], t0: k.rent + 6, color: R }, { type: "stamp", text: "UP", at: [B - 0.8, 3.4, 0.6], t0: k.gas + 6, color: R },
               { type: "stamp", text: "UP", at: [B + 2.2, 3.4, 0.6], t0: k.exp + 6, color: R }] };
      } },
    // WHY: Costco close-up, it smirks; a ? box over it; a shopper scratches their head (point) beside it
    { from: k.why, to: k.story, flags: ["us"], cam: [{ f: k.why, x: A + 2.2, k: 1.15 }, { f: k.change, dur: 22, x: A + 2.6, k: 0.7 }],
      pose: (f) => ({ focus: "costco",
        chars: { costco: { x: A + 3.4, z: -0.6, s: 1, emo: emo(f, [[0, "smug"], [k.change, "proud"]]), arms: "hips", sx: accent(f, [k.change])[0], sy: accent(f, [k.change])[1] },
                 you: { x: A - 0.2, z: 1.0, s: 1.1, emo: "worried", arms: "point", lookX: 1 } } as Record<string, CharState>,
        props: { sa_tag: { p: [A + 1.2, 0, 1.6], s: 0.9 } },
        fx: [{ type: "qbox", at: [A + 3.4, 6.5, 0], t0: k.why + 6 }] }) },
    // THE BOSS ASKS: the boss walks up to the white-haired co-founder, points at the tag and lifts it; on "said no" the
    // co-founder frowns, a NO stamp slams, the tag drops back; "find another way" he points off right
    { from: k.story, to: k.did, flags: ["us"], cam: [{ f: k.story, x: C, k: 1.05 }, { f: k.founder + 4, dur: 24, x: C + 0.6, k: 0.95 }, { f: k.no, dur: 18, x: C + 1.4, k: 0.72 }, { f: k.find + 6, dur: 22, x: C + 0.8, k: 1.05 }],
      pose: (f) => {
        const bt = travel(f, k.story, k.boss + 10, C - 5, C - 1.0);
        const lift = f >= k.raise && f < k.no ? Math.min(1, (f - k.raise) / 10) * 1.2 : 0;
        const shake = f >= k.no && f < k.no + 24 ? Math.sin((f - k.no) * 0.9) * 0.5 : 0;
        return { focus: f < k.founder ? "boss" : "founder",
          chars: { boss: { x: bt.x, z: 0.6, s: 1.1, run: bt.run, yaw: bt.yaw, emo: emo(f, [[0, "neutral"], [k.raise, "happy"], [k.no, "shocked"]]), arms: step(f, [[k.boss + 10, "point"], [k.raise, "up"], [k.no, "rest"]], "rest") },
                   founder: { x: C + 2.4, z: 0.6, s: 1.15, yaw: shake, emo: emo(f, [[0, "neutral"], [k.raise, "worried"], [k.no, "angry"], [k.find, "smug"]]), arms: step(f, [[k.no, "out"], [k.find, "point"]], "hips"), lookX: f >= k.find ? 1 : undefined } } as Record<string, CharState>,
          props: { sa_tag: { p: [C + 0.6, lift, 1.2], s: f >= k.boss - 4 ? 1 : 0, text: lift > 0.5 ? "$1.50 ▲?" : "$1.50" } },
          fx: [{ type: "label", text: "CO-FOUNDER", at: [C + 2.4, 3.4, 0.6], t0: k.founder, t1: k.no, color: Y }, { type: "stamp", text: "NO", at: [C + 1.6, 4.2, 0.6], t0: k.no, t1: k.find + 20, color: R },
               { type: "sign", text: "ANOTHER WAY →", color: G, at: [C + 1.4, 5.4, 0], t0: k.find + 6 }] };
      } },
    // OWN PLANT: a HOT DOG PLANT truck rolls in, crates of hot dogs stack up; three grey middlemen pop away one by one;
    // a COST post turns green with a down arrow
    { from: k.did, to: k.trick, flags: ["us"], cam: [{ f: k.did, x: D - 1.2, k: 1.25 }, { f: k.plants, dur: 22, x: D - 0.5, k: 1.1 }, { f: k.fewer + 4, dur: 20, x: D + 2.5, k: 1.15 }, { f: k.lower, dur: 18, x: D + 2.2, k: 0.85 }],
      pose: (f) => {
        const tr = travel(f, k.did, k.built + 6, D - 14, D - 2.6);
        const chars: Record<string, CharState> = {};
        [0, 1, 2].forEach((i) => { const gone = k.fewer + 6 + i * 6; chars[`mid${i}`] = { x: D + 1.2 + i * 1.5, z: 0.4, s: f < gone ? scaleTrack(f, k.did + 6 + i * 3) : 0, emo: "smug", arms: "hips" }; });
        const props: Record<string, { p: [number, number, number]; s?: number; text?: string; visible?: boolean }> = { sa_truck: { p: [tr.x, 0, 0.6 + Math.abs(Math.sin(f * 0.9)) * 0.04 * tr.run] } };
        for (let i = 0; i < 6; i++) props[`sa_cr${i}`] = { p: [D - 0.6 + (i % 3) * 1.05, Math.floor(i / 3) * 0.72, 1.4], s: scaleTrack(f, k.plants + i * 4) };
        props.sa_low = { p: [D + 3.4, 0, 1.1], s: scaleTrack(f, k.lower - 4), text: f >= k.lower + 4 ? "COST ▼" : "COST" };
        return { focus: "mid1", chars, props,
          fx: [{ type: "speed", at: [D - 6, 1.2, 0.6], t0: k.did + 4 }, { type: "stamp", text: "GONE", at: [D + 2.7, 3.2, 0.4], t0: k.fewer + 16, t1: k.lower, color: R },
               { type: "sign", text: "LOWER COST", color: G, at: [D + 3.4, 4.6, 0.6], t0: k.lower + 4, tilt: 6 }] };
      } },
    // THE TRICK: back at the store; the HOT DOG crate gets a NOT IT stamp; on "You are" the camera pushes to the shopper,
    // who points at themself (up) under a YOU sign
    { from: k.trick, to: k.big, flags: ["us"], cam: [{ f: k.trick, x: A + 0.3, k: 1.3 }, { f: k.isnt + 4, dur: 20, x: A - 0.5, k: 1.15 }, { f: k.you + 2, dur: 18, x: A - 2.6, k: 0.7 }],
      pose: (f) => ({ focus: f < k.you ? "costco" : "you",
        chars: { costco: { x: A + 2.6, z: -0.6, s: 1, emo: emo(f, [[0, "smug"], [k.you, "happy"]]), arms: step(f, [[k.you, "point"]], "hips"), lookX: f >= k.you ? -1 : undefined },
                 you: { x: A - 2.6, z: 1.0, s: 1.15, emo: emo(f, [[0, "neutral"], [k.you, "shocked"]]), arms: step(f, [[k.you, "up"]], "rest"), sx: accent(f, [k.you])[0], sy: accent(f, [k.you])[1] } } as Record<string, CharState>,
        props: { sa_dog: { p: [A - 0.6, 0, 1.4], s: 1.3 } },
        fx: [{ type: "stamp", text: "NOT IT", at: [A - 0.6, 1.4, 1.5], t0: k.isnt + 4, t1: k.you, color: R }, { type: "sign", text: "YOU", color: Y, at: [A - 2.6, 4.2, 1], t0: k.you + 4, tilt: -6 }] }) },
    // FEES: a line of members walks past the MEMBERS post into Costco; coins burst from each into the store on "fees"
    { from: k.big, to: k.cheap, flags: ["us"], cam: [{ f: k.big, x: E + 2, k: 1.1 }, { f: k.fees, dur: 22, x: E + 3.5, k: 1.0 }],
      pose: (f) => {
        const chars: Record<string, CharState> = { costco: { x: E + 6.5, z: -0.8, s: 1.05, emo: emo(f, [[0, "happy"], [k.fees, "proud"]]), arms: step(f, [[k.fees, "up"]], "out") } };
        [0, 1, 2, 3].forEach((i) => { const t = travel(f, k.big + i * 8, k.fees + 10 + i * 8, E - 5 + i * 1.6, E + 1.5 + i * 1.6); chars[`m${i}`] = { x: t.x, z: 1.2, s: 1, run: t.run, yaw: t.yaw, emo: "happy" }; });
        return { focus: "costco", chars, props: { sa_mem: { p: [E + 3.2, 0, -0.2], s: scaleTrack(f, k.big) } },
          coins: [0, 1, 2, 3].flatMap((i) => coinBurst(f, k.fees + i * 4, [E + 1.5 + i * 1.6, 2.4, 1.2], 6, i + 2, 0.6, 2.2)),
          fx: [{ type: "sign", text: "MEMBERSHIP FEES", color: G, at: [E + 4.5, 6.0, 0], t0: k.fees, tilt: -4 }] };
      } },
    // COMING BACK: members run back in from the right with carts; RENEWED stamps pop over each, year after year
    { from: k.cheap, to: k.lose, flags: ["us"], cam: [{ f: k.cheap, x: A - 1, k: 1.0 }, { f: k.back, dur: 20, x: A + 0.5, k: 1.1, yaw: 0.12 }, { f: k.renew + 4, dur: 22, x: A + 1, k: 1.15 }],
      pose: (f) => {
        const chars: Record<string, CharState> = { costco: { x: A - 2.8, z: -0.6, s: 1, emo: "happy", arms: "wave" },
          vendor: { x: A + 0.2, z: 0.8, s: 1.05, emo: "happy", arms: "point" } };
        [0, 1, 2, 3, 4].forEach((i) => { const t = travel(f, k.back - 8 + i * 6, k.renew + 4 + i * 6, A + 9 + i * 1.4, A + 1.6 + i * 1.3); chars[`m${i}`] = { x: t.x, z: 1.3, s: 1, run: t.run, yaw: t.yaw, emo: "happy" }; });
        return { focus: "vendor", chars, props: { sa_tag: { p: [A - 0.8, 0, 1.3] }, sa_dog: { p: [A - 1.0, 1.6, 1.4] }, sa_cart: { p: [A + 2.2, 0, 1.9], s: 0.9 } },
          fx: [{ type: "label", text: "CHEAP LUNCH", at: [A - 0.8, 3.5, 1.3], t0: k.cheap + 4, color: Y },
               ...[0, 1, 2].map((i) => ({ type: "stamp" as const, text: ["RENEWED", "RENEWED x2", "RENEWED x3"][i], at: [A + 0.7, 4.4, 1.3] as [number, number, number], t0: k.renew + i * 12, t1: i < 2 ? k.renew + i * 12 + 10 : undefined, color: G }))] };
      } },
    // THE DEAL: left, the hot dog tag spits out one coin (a small minus); right, a member stands under +YEARS and sparkles
    { from: k.lose, to: k.would, flags: ["us"], cam: [{ f: k.lose, x: B - 1.6, k: 0.9 }, { f: k.keep, dur: 20, x: B + 1.6, k: 0.9 }, { f: k.years + 6, dur: 20, x: B, k: 1.1 }],
      pose: (f) => ({ focus: f < k.keep ? "vendor" : "m4",
        chars: { vendor: { x: B - 2.4, z: 0.6, s: 1.05, emo: emo(f, [[0, "worried"], [k.keep, "happy"]]), arms: "out" },
                 m4: { x: B + 2.4, z: 0.6, s: scaleTrack(f, k.keep - 6, [[k.years, 1.2]]), emo: "proud", arms: "up" } } as Record<string, CharState>,
        props: { sa_tag2: { p: [B - 0.8, 0, 1.2] } },
        coins: coinBurst(f, k.lose + 6, [B - 0.8, 2.4, 1.4], 2, 9, 0.5),
        fx: [{ type: "sign", text: "−A LITTLE", color: R, at: [B - 1.6, 4.0, 0.6], t0: k.lose + 4, tilt: -6, size: 95 }, { type: "sign", text: "+YEARS", color: G, at: [B + 1.8, 5.5, 0.6], t0: k.years, tilt: 6 },
             { type: "sparkle", at: [B + 2.4, 2.6, 0.8], t0: k.years }] }) },
    // THE QUESTION: the shopper stares at the tag; on "pay more" the tag flips to $?.?? and a ? box pops over them
    { from: k.would, to, flags: ["us"], cam: [{ f: k.would, x: A - 0.6, k: 1.1 }, { f: k.more + 4, dur: 22, x: A - 1.0, k: 0.75 }],
      pose: (f) => ({ focus: "you",
        chars: { you: { x: A - 2.2, z: 0.9, s: 1.15, emo: emo(f, [[0, "neutral"], [k.more, "worried"], [k.same, "shocked"]]), arms: step(f, [[k.more, "cover"]], "rest"), lookX: 1 },
                 costco: { x: A + 2.0, z: -2.6, s: 1, emo: "smug", arms: "hips" } } as Record<string, CharState>,
        props: { sa_tag3: { p: [A - 0.3, 0, 1.2], s: 1.15, text: f >= k.more ? "$?.??" : "$1.50" } },
        fx: [{ type: "qbox", at: [A - 2.2, 4.6, 0.9], t0: k.more + 6 }] }) },
  ];
  const sfx = [
    { f: from + 2, name: "whoosh", vol: 0.3 }, { f: k.dog, name: "pop", vol: 0.4 }, { f: k.soda, name: "pop", vol: 0.4 }, { f: k.p1, name: "slam", vol: 0.5 }, { f: k.p1, name: "sparkle", vol: 0.3 },
    { f: k.in80 + 4, name: "slam", vol: 0.4 }, { f: k.p2 + 4, name: "tick", vol: 0.4 },
    { f: k.rent + 6, name: "slam", vol: 0.4 }, { f: k.gas + 6, name: "slam", vol: 0.4 }, { f: k.exp + 6, name: "slam", vol: 0.45 }, { f: k.exp, name: "boing", vol: 0.35 },
    { f: k.why + 6, name: "pop", vol: 0.4 }, { f: k.story, name: "whoosh", vol: 0.3 }, { f: k.boss, name: "step", vol: 0.35 }, { f: k.raise, name: "boing", vol: 0.35 },
    { f: k.no, name: "slam", vol: 0.6 }, { f: k.find + 6, name: "pop", vol: 0.4 }, { f: k.did + 4, name: "whoosh", vol: 0.4 },
    ...[0, 1, 2, 3, 4, 5].map((i) => ({ f: k.plants + i * 4, name: "pop", vol: 0.28 })), ...[0, 1, 2].map((i) => ({ f: k.fewer + 6 + i * 6, name: "pop", vol: 0.35 })),
    { f: k.lower + 4, name: "sparkle", vol: 0.4 }, { f: k.isnt + 4, name: "slam", vol: 0.45 }, { f: k.you, name: "boing", vol: 0.45 },
    { f: k.fees, name: "coins", vol: 0.5 }, { f: k.back, name: "step", vol: 0.3 }, ...[0, 1, 2].map((i) => ({ f: k.renew + i * 12, name: "slam", vol: 0.3 })),
    { f: k.lose + 6, name: "coins", vol: 0.3 }, { f: k.years, name: "sparkle", vol: 0.4 }, { f: k.more, name: "tick", vol: 0.4 }, { f: k.more + 6, name: "pop", vol: 0.4 },
  ];
  return { shots, sfx, props: PROPS, cast: [] };
};
