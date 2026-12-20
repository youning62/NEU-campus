"""Procedural textures for the Curry east lane (no photo pixels): brick pavers, asphalt, concrete, gravel, canopy signs.
Writes research/buildings/site-curry-east/tex/*.png"""
import os, random
from PIL import Image, ImageDraw, ImageFont, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, 'tex'); os.makedirs(OUT, exist_ok=True)
R = random.Random(11)

def brick():
    # 1024 px = 2.4 m: running-bond clay pavers 0.2 x 0.1 m (photos: dark red / brown mix, grey sand joints)
    S = 1024; im = Image.new('RGB', (S, S), (122, 112, 100)); d = ImageDraw.Draw(im)
    px = S / 2.4; bw, bh, j = 0.2 * px, 0.1 * px, 0.008 * px
    cols = [(128, 58, 46), (139, 66, 52), (118, 52, 44), (146, 74, 58), (108, 48, 42), (132, 70, 60), (100, 50, 46), (150, 82, 66)]
    rows = round(S / bh)
    for r in range(rows):
        off = (r % 2) * bw / 2
        n = round(S / bw) + 1
        for k in range(-1, n):
            x0 = k * bw + off; y0 = r * bh
            c = R.choice(cols); v = R.randint(-10, 10)
            d.rectangle([x0 + j, y0 + j, x0 + bw - j, y0 + bh - j], fill=(c[0] + v, c[1] + v // 2, c[2] + v // 2))
    for _ in range(9000):
        x, y = R.randrange(S), R.randrange(S); v = R.randint(-18, 18)
        p = im.getpixel((x, y)); im.putpixel((x, y), tuple(max(0, min(255, q + v)) for q in p))
    im.filter(ImageFilter.GaussianBlur(0.6)).save(os.path.join(OUT, 'brick.png'))

def noise_tex(name, base, amp, n, S=512, blur=0.8, speck=None):
    im = Image.new('RGB', (S, S), base); px = im.load()
    for y in range(S):
        for x in range(S):
            v = R.randint(-amp, amp); px[x, y] = tuple(max(0, min(255, c + v)) for c in base)
    if speck:
        d = ImageDraw.Draw(im)
        for _ in range(n):
            x, y = R.randrange(S), R.randrange(S); r = R.uniform(0.6, speck); c = R.randint(-40, 40)
            d.ellipse([x - r, y - r, x + r, y + r], fill=tuple(max(0, min(255, q + c)) for q in base))
    im = im.filter(ImageFilter.GaussianBlur(blur)); im.save(os.path.join(OUT, name))

def asphalt():
    noise_tex('asphalt.png', (64, 65, 67), 14, 6000, speck=1.6, blur=0.7)
    im = Image.open(os.path.join(OUT, 'asphalt.png')); d = ImageDraw.Draw(im)
    for _ in range(6):   # a few sealed cracks
        x, y = R.randrange(512), R.randrange(512); pts = [(x, y)]
        for _ in range(12): x += R.randint(-30, 30); y += R.randint(-30, 30); pts.append((x, y))
        d.line(pts, fill=(38, 38, 40), width=2)
    im.save(os.path.join(OUT, 'asphalt.png'))

def concrete():
    noise_tex('concrete.png', (182, 178, 170), 9, 3000, speck=1.2, blur=1.0)
    im = Image.open(os.path.join(OUT, 'concrete.png')); d = ImageDraw.Draw(im)
    for k in (0, 256): d.line([(k, 0), (k, 512)], fill=(120, 118, 112), width=2); d.line([(0, k), (512, k)], fill=(120, 118, 112), width=2)
    for _ in range(40):   # rust / dirt stains (photo cur1 ramp)
        x, y = R.randrange(512), R.randrange(512); r = R.randint(4, 22)
        d.ellipse([x - r, y - r // 2, x + r, y + r // 2], fill=(150, 128, 104))
    im.filter(ImageFilter.GaussianBlur(1.5)).save(os.path.join(OUT, 'concrete.png'))

def gravel():
    S = 512; im = Image.new('RGB', (S, S), (150, 146, 138)); d = ImageDraw.Draw(im)
    for _ in range(14000):
        x, y = R.randrange(S), R.randrange(S); r = R.uniform(1, 3.2); g = R.randint(110, 205)
        d.ellipse([x - r, y - r, x + r, y + r], fill=(g, g - 4, g - 10))
    im.save(os.path.join(OUT, 'gravel.png'))

def signs():
    # 2048 x 256: row 0 'Northeastern University' (canopy north fascia), row 1 'John and Marcia Curry Student Center'
    W, H = 2048, 256; im = Image.new('RGB', (W, H), (92, 80, 72)); d = ImageDraw.Draw(im)
    f = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf', 72)
    for i, t in enumerate(['Northeastern University', 'John and Marcia Curry Student Center']):
        bb = d.textbbox((0, 0), t, font=f); w = bb[2] - bb[0]
        d.text(((W - w) / 2, i * 128 + 22), t, font=f, fill=(236, 232, 222))
    im.save(os.path.join(OUT, 'signs.png'))

brick(); asphalt(); concrete(); gravel(); signs(); print('ok', os.listdir(OUT))

import sys; sys.path.insert(0, HERE)
from plan import PAL, PAL_KEYS
im = Image.new('RGB', (256, 256), (255, 0, 255)); d = ImageDraw.Draw(im)
for i, k in enumerate(PAL_KEYS):
    c = PAL[k]; x, y = (i % 16) * 16, (i // 16) * 16
    d.rectangle([x, y, x + 15, y + 15], fill=tuple(int(c[j:j + 2], 16) for j in (1, 3, 5)))
im.save(os.path.join(OUT, 'palette.png')); print('palette', len(PAL_KEYS))
