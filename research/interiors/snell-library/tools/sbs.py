"""photo | game side by side, each fitted (cover-crop) to 960x540. usage: sbs.py photo game out [label_photo] [label_game]"""
import sys
from PIL import Image, ImageDraw
def fit(p):
    im = Image.open(p).convert('RGB'); W, H = 960, 540; r = max(W / im.width, H / im.height)
    im = im.resize((round(im.width * r), round(im.height * r)), Image.LANCZOS)
    x, y = (im.width - W) // 2, (im.height - H) // 2; return im.crop((x, y, x + W, y + H))
a, b = fit(sys.argv[1]), fit(sys.argv[2]); out = Image.new('RGB', (1920, 540)); out.paste(a, (0, 0)); out.paste(b, (960, 0))
d = ImageDraw.Draw(out)
for x, t in [(8, sys.argv[4] if len(sys.argv) > 4 else 'photo'), (968, sys.argv[5] if len(sys.argv) > 5 else 'game')]:
    d.rectangle([x - 4, 4, x + 8 + 7 * len(t), 22], fill=(0, 0, 0)); d.text((x, 8), t, fill=(255, 255, 255))
out.save(sys.argv[3]); print(sys.argv[3])
