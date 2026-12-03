"""Final audio master for a rendered MP4: measure, gain to -14 LUFS integrated, true-peak limit at -1 dBTP
(ffmpeg loudnorm, two-pass, linear when possible), copy the video stream untouched.
usage: python scripts/master.py in.mp4 out.mp4
"""
import sys, json, subprocess
src, dst = sys.argv[1], sys.argv[2]
p1 = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", src, "-af", "loudnorm=I=-14:TP=-1:LRA=11:print_format=json", "-f", "null", "-"], capture_output=True, text=True).stderr
m = json.loads(p1[p1.rindex("{"):p1.rindex("}") + 1])
af = (f"loudnorm=I=-14:TP=-1:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}"
      f":measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true:print_format=summary")
subprocess.run(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-i", src, "-c:v", "copy", "-af", af, "-ar", "48000", "-c:a", "aac", "-b:a", "256k", "-movflags", "+faststart", dst], check=True)
p3 = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", dst, "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr
I = [l for l in p3.splitlines() if l.strip().startswith("I:")][-1].split()[1]; P = [l for l in p3.splitlines() if "Peak:" in l][-1].split()[1]
print(f"{dst}: in {m['input_i']} LUFS / {m['input_tp']} dBTP -> {I} LUFS, peak {P} dBFS")
