"""Contact sheet: tile stills with frame + time labels. usage: sheet.py out.jpg cols img1 img2 ..."""
import sys, re
from PIL import Image, ImageDraw, ImageFont
out, cols, files = sys.argv[1], int(sys.argv[2]), sys.argv[3:]
ims = [Image.open(f) for f in files]; w, h = ims[0].size
rows = (len(ims) + cols - 1) // cols
sheet = Image.new("RGB", (cols * w, rows * h), "white"); d = ImageDraw.Draw(sheet)
try: font = ImageFont.truetype("/System/Library/Fonts/Supplemental/Arial Bold.ttf", max(14, w // 18))
except Exception: font = ImageFont.load_default()
for i, (f, im) in enumerate(zip(files, ims)):
    x, y = (i % cols) * w, (i // cols) * h; sheet.paste(im, (x, y))
    fr = int(re.findall(r"(\d+)\.jpg$", f)[0]); d.rectangle([x, y, x + w // 3, y + w // 13], fill="black")
    d.text((x + 6, y + 2), f"{fr} | {fr/30:.1f}s", fill="white", font=font)
sheet.save(out, quality=85)
