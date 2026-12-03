"""Compare a transcript (words json) with the script text; print every mismatch with its time (retakes, misreads)."""
import json, re, sys, difflib
words = json.load(open(sys.argv[1])); script = open(sys.argv[2]).read()
norm = lambda s: re.sub(r"[^a-z0-9]", "", s.lower().replace("ü", "u"))
A = [norm(w["w"]) for w in words]; B = [norm(w) for w in script.split()]
A2 = [(a, i) for i, a in enumerate(A) if a]; B2 = [b for b in B if b]
sm = difflib.SequenceMatcher(a=[a for a, _ in A2], b=B2, autojunk=False)
for op, i1, i2, j1, j2 in sm.get_opcodes():
    if op == "equal": continue
    t = words[A2[i1][1]]["s"] if i1 < len(A2) else words[-1]["e"]
    print(f"{t:7.2f}s {op:8s} heard: {' '.join(a for a,_ in A2[i1:i2])!r:50} script: {' '.join(B2[j1:j2])!r}")
print("ratio", round(sm.ratio(), 3))
