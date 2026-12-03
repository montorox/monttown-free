"""Transcribe audio files with faster-whisper large-v3-turbo (int8, CPU) and word timestamps.
usage: .venv/bin/python scripts/transcribe.py out.json in1.wav [in2.wav ...]  (files are treated as consecutive)"""
import json, sys, subprocess
import numpy as np
from faster_whisper import WhisperModel
out, ins = sys.argv[1], sys.argv[2:]
m = WhisperModel("mobiuslabsgmbh/faster-whisper-large-v3-turbo", device="cpu", compute_type="int8")
words, offset = [], 0.0
for p in ins:
    dur = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", p]).decode())
    audio = np.frombuffer(subprocess.check_output(["ffmpeg", "-v", "error", "-i", p, "-ac", "1", "-ar", "16000", "-f", "f32le", "-"]), np.float32)
    segs, _ = m.transcribe(audio, language="en", word_timestamps=True, vad_filter=False, beam_size=5, condition_on_previous_text=False)
    for s in segs:
        for w in s.words:
            words.append({"w": w.word.strip(), "s": round(w.start + offset, 3), "e": round(w.end + offset, 3), "p": round(w.probability, 3)})
    offset += dur
    print(p, "done", len(words), flush=True)
json.dump(words, open(out, "w"), indent=0)
