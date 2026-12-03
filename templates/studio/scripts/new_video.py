"""Start a new video from scaffold/: src/videos/<slug>/{common.ts, <part>.ts, ch/<part>_a.ts, ch/types.ts} and register
<Slug><Part>V / <Slug><Part>W compositions in src/Root.tsx. Needs the voice's words json at src/videos/<slug>/words_<part>.json
(scripts/transcribe.py) and audio at public/audio/<slug>_<part>_vo.wav (+ _music.wav from make_music.py).
usage: .venv/bin/python scripts/new_video.py <slug> <part>      e.g.  new_video.py costco long
"""
import sys, os, re, shutil
slug, part = sys.argv[1], sys.argv[2]
root = os.path.join(os.path.dirname(__file__), ".."); sc = os.path.join(root, "scaffold"); vd = os.path.join(root, "src", "videos", slug)
os.makedirs(os.path.join(vd, "ch"), exist_ok=True)
sub = lambda s: s.replace("__SLUG__", slug).replace("__PART__", part)
def put(src, dst, overwrite=False):
    if os.path.exists(dst) and not overwrite: print("kept", dst); return
    open(dst, "w").write(sub(open(os.path.join(sc, src)).read())); print("wrote", dst)
put("common.ts", os.path.join(vd, "common.ts")); put("story.ts", os.path.join(vd, f"{part}.ts"))
put("ch/group.ts", os.path.join(vd, "ch", f"{part}_a.ts")); put("ch/types.ts", os.path.join(vd, "ch", "types.ts"))
words = os.path.join(vd, f"words_{part}.json")
if not os.path.exists(words): open(words, "w").write('[{"w": "Hello.", "s": 0.0, "e": 3.0}]'); print("wrote placeholder", words)
Name = "".join(p.capitalize() for p in re.split(r"[^a-zA-Z0-9]", slug) if p) + part.capitalize(); v = Name[0].lower() + Name[1:]
rp = os.path.join(root, "src", "Root.tsx"); r = open(rp).read()
if f'id="{Name}V"' in r: print("Root already has", Name); sys.exit()
imp = f'import {{ story as {v}, WORDS as {v}W, TOTAL as {v}T }} from "./videos/{slug}/{part}";\nimport {{ colorOf as {v}C }} from "./videos/{slug}/common";\n'
comp = (f'const {Name}: React.FC = () => <Episode story={{{v}}} chunks={{chunkWords({v}W, {v}C)}} audio="audio/{slug}_{part}_vo.wav" music="audio/{slug}_{part}_music.wav" />;\n')
reg = (f'    <Composition id="{Name}V" component={{{Name}}} durationInFrames={{{v}T}} fps={{30}} width={{1080}} height={{1920}} />\n'
       f'    <Composition id="{Name}W" component={{{Name}}} durationInFrames={{{v}T}} fps={{30}} width={{1920}} height={{1080}} />\n')
r = r.replace("\nexport const Root", "\n" + comp + "\nexport const Root", 1).replace("  </>\n);", reg + "  </>\n);", 1)
last = [m.end() for m in re.finditer(r"^import [^\n]+\n", r, re.M)][-1]; r = r[:last] + imp + r[last:]
open(rp, "w").write(r); print(f"registered {Name}V / {Name}W in src/Root.tsx")
