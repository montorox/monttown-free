# MontTown engine (Free) — studio `src/engine/`

Every frame is a pure function of the frame number: `story.plan(f, L)` returns the camera, the cast's poses, props and 2D effects. Any frame renders on its own, so checking pictures is fast and exact.

## Story and shots
```ts
Story = { id, frames, town: { flags: ("us"|"de"|"kr")[] }, cast: CharSpec[], props?: PropSpec[], plan, sfx?: { f, name, vol }[] }
Shot  = { from, to, flags?, cam: CamKey[], black?: number, pose: (f) => { chars, focus?, fx?, coins?, props? } }
plan  = planFrom(shots, TOTAL)      // shots cover [0, TOTAL) with no gaps; black = cut to black from that frame
```
- **Cues come from the voice:** `const c = makeCuer(words); c.cue("exact words")` = frame of the first word of the next match (call them in script order). `c.endOf(phrase)` = end of the last word; `c.peek(phrase)` looks ahead. A missing phrase stops with the word index.
- A group file is `(words, from, to) => { shots, sfx, props, cast }`; every id in a group starts with its prefix (`a_`), so groups never collide.
- Helpers: `kf(f, [[frame, value]])` eased keys; `step(f, [[frame, value]], default)`; `emo(f, [[frame, "happy"]])`; `travel(f, a, b, x0, x1)` -> `{ x, run, yaw }`; `scaleTrack(f, at, [[frame, scale]])` pop-in and size changes; `accent(f, [frames])` squash on beats; `sec(s)`; `coinBurst(f, at, [x,y,z], n, spread, life)` (`props.ts`).

## Camera `CamKey = { f, dur?, x, z?, k?, yaw?, lift?, dy? }`
- `x` = town x to centre on. `k` = distance (1 = standard framing; **0.62-0.8 close-up**, the camera drops and tilts up so sky stays above the sign; **1.6-2.1 wide reveal**). 16:9 tightens wide shots automatically.
- `yaw` ±0.1-0.3 orbits for two-shots; `lift` raises the camera; `dy` tilts.
- A key is reached AT its frame; the move starts `dur` frames earlier (default 30, pans at least 24). Land the arrival on the word.

## Cast
- Store: `{ id, name, body, sign, trim, roof, stripes: [..], door: "glass", w, h, d }`. `kind: "mini"` = small copies for counts and crowds. `kind: "person"`: `{ body, shirt, skin, hair, vest, hat }`.
- State: `x, z, y, yaw, s` (0 hidden), `sx/sy` squash, `emo`, `lookX/lookY`, `talk`, `sweat`, `tear`, `arms`, `lean`, `run`, `splitL/splitR` (store splits in two).
- Emotions: neutral, happy, proud, smug, worried, sad, shocked, angry, sleeping. Arms: rest, wave, up, out, point, hips, run, cover.
- Prefer `lookX` over turning a store (`yaw`) in close-ups.

## Props (declare in `props`, drive per frame in `pose().props[id] = { p: [x,y,z], s?, rot?, visible?, text? }`)
| kind | spec | per frame |
|---|---|---|
| board | text, w, h (hanging sign: CLOSED) | p, rot (swing) |
| post | text, color, fg, w, h, postH, noPost | text (price tags that tick: "$1.00" -> "$1.50") |
| crate | text, w, h | |
| cart | | |
| truck | text (side label) | |

## 2D effects (`fx`, anchored to a world point `at`)
sign (big word or number: color, tilt, size), stamp (rubber stamp), label (small text), qbox (? box), sparkle, speed lines. `t0`/`t1` = on/off frames.

## Town, formats, sound
- The town spans x ≈ -78..78 (houses, flags, trees, road, moving cars and walkers). Give each scene its own x.
- 9:16: hero base at 55 %, captions at 65 %, bottom kept clear for app buttons. 16:9: the world fills the frame, no captions.
- Captions: 1-2 words, yellow names/numbers, red losses, green wins (`colorOf` in the video's `common.ts`).
- Sound effects in `public/sfx/`: pop, boing, whoosh, coins, slam, sparkle, step, tick.
