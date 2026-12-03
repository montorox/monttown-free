---
name: monttown
description: Make a 3D toy-town business explainer Short (up to 3 minutes) from the user's topic and voice-over, in 9:16 AND 16:9 - a cute low-poly town where companies are chunky store characters with big faces, orange gloves and plain-text signs, bean-people staff and shoppers, price tags that tick, stamps and signs that slam in on the spoken word, a camera that makes a clear move every 2-3 seconds, 1-2 word captions on 9:16, an original synthesized music bed and sound effects, mastered to -14 LUFS. All code on the user's computer (Remotion + three.js), no image or video generator, no paid account. Use when the user says MontTown, "toy town video", "companies with faces", or asks for a 3D cartoon Short about a company, a price or how a business works. (MontTown Free; long form, maps, grey-out, the full prop kit, thumbnails and upload packaging are MontTown Pro.)
---

# MontTown Free

**Version 1.0.0** (3 December 2026). Shorts up to 3 minutes, in 9:16 and 16:9.

`<skill>` = this folder. The studio (where videos are made) is `$MONTTOWN_HOME`, else `~/MontTownStudio`. If it does not exist, run `bash <skill>/setup.sh` first (it installs everything and ends with `render ok`). Python in the studio = `.venv/bin/python`. Before rendering: `source .env.sh` in the studio.

Read `references/api.md` before writing shots and `references/craft.md` before planning. The sample `src/videos/costco/` ("Why Costco's hot dog is still $1.50", 42 s) is the pattern to copy: read its `short.ts` and `ch/` files first.

## Steps (stop where it says STOP)

1. **Topic and facts.** Business and price stories fit best: why something is so cheap, how a company makes money, a rivalry. Check every fact in two sources (or the company's own statement) and keep them in `audio/<slug>/sources.md`. Use full dates with the year.
2. **Script: STOP for approval.** 100-450 words (40 s to 3 min). Line 1 is a surprising fact or contrast, then a question. Every sentence must be something you can show. End on a question to the viewer. Also write `vo-script.txt` with numbers spelled the way they should be read ("a dollar fifty").
3. **Voice.** The user records it (phone or microphone) or makes it in any text-to-speech tool, and gives you the file(s). Put them in `audio/<slug>/`. Then:
   - `.venv/bin/python scripts/transcribe.py audio/<slug>/raw.words.json audio/<slug>/<file>` (word times)
   - `.venv/bin/python scripts/vo_prep.py audio/<slug>/raw.words.json public/audio/<slug>_short_vo.wav src/videos/<slug>/words_short.json audio/<slug>/<file>` (trims long pauses, levels the voice)
   - `.venv/bin/python scripts/diff_script.py src/videos/<slug>/words_short.json audio/<slug>/vo-script.txt` and fix misheard names in `FIXES` (`common.ts`). You do the editing; never ask the user to re-record for timing.
4. **Music:** `.venv/bin/python scripts/make_music.py <seconds+1> public/audio/<slug>_short_music.wav --seed <any number>` (a new tune per video, quiet under the voice).
5. **Start the video:** `.venv/bin/python scripts/new_video.py <slug> short` (writes the files and registers `<Slug>ShortV` and `<Slug>ShortW`).
6. **Shots.** Write the cast in `common.ts` and the shots in `ch/short_a.ts` (more groups for longer Shorts). Cues are the voice's own words: `c.cue("exact words")`.
7. **Check: STOP for approval.** `npx tsc --noEmit`, then pictures every 3 s in both shapes: `COMP=<Slug>ShortV node scripts/stills.mjs out/<slug>/v_ <frames> 0.3` (and `...ShortW`), tiled with `scripts/sheet.py`. Fix anything cropped, overlapping or unreadable, then show the user the two contact sheets. Silent test: could someone follow the story with the sound off?
8. **Render** both shapes: `npx remotion render src/index.ts <Slug>ShortV out/<slug>/raw-v.mp4 --gl=angle --crf=18`, the same for `W`, then `.venv/bin/python scripts/master.py out/<slug>/raw-v.mp4 out/<slug>/<slug>-9x16.mp4` (and 16x9). Report the loudness it prints.

## Rules
- Every video in 9:16 and 16:9. Captions are burned into 9:16; 16:9 has none, so the town fills the frame.
- Store names are plain text in colours that are not the brand's; no logos.
- Talk to the user in plain words, give one recommendation, and say honestly what you did not check (pictures are not a motion check).
- Over 3 minutes, the renderer shows a notice: long form (8+ minutes, built chapter by chapter) is MontTown Pro, with grey-out, maps, interiors, the full prop kit, thumbnails, covers, captions files and the Upload to Socials folder.
