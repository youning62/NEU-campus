"""Procedural textures for the Curry Student Center Blender model (system python + Pillow; deterministic).
usage: python3 research/buildings/curry-student-center/textures.py
brick.png    : light grey modular brick, 512 x 480 px = 3.2 m x 3.2 m (48 courses of 66.7 mm, running bond)
concrete.png : light exposed-aggregate concrete / granite, 256 x 256 px = 2.0 m x 2.0 m
"""
import os, random
from PIL import Image, ImageDraw, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'tex'); os.makedirs(OUT, exist_ok=True)
rnd = random.Random(1965)

def hexc(h): return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))

# ---- brick: unit 0.2 m = 32 px wide, course 10 px (incl. 1 px mortar), running bond
W, H = 512, 480
im = Image.new('RGB', (W, H), hexc('#cfcdc7'))
d = ImageDraw.Draw(im)
base = hexc('#c0beb7')
for r in range(48):
    off = 16 if r % 2 else 0
    for c in range(-1, W // 32 + 1):
        x0 = c * 32 + off
        k = rnd.uniform(-9, 7)
        col = tuple(max(0, min(255, int(b + k + rnd.uniform(-2, 2)))) for b in base)
        d.rectangle([x0 + 1, r * 10 + 1, x0 + 31, r * 10 + 9], fill=col)
px = im.load()
for _ in range(9000):
    x, y = rnd.randrange(W), rnd.randrange(H)
    c = px[x, y]; k = rnd.randint(-10, 6)
    px[x, y] = tuple(max(0, min(255, v + k)) for v in c)
im = im.filter(ImageFilter.SMOOTH)
im.save(os.path.join(OUT, 'brick.png'))

# ---- concrete: speckled light aggregate, faint 0.8 m board joints
W = H = 256
im = Image.new('RGB', (W, H), hexc('#c6c2ba'))
px = im.load()
for y in range(H):
    for x in range(W):
        k = rnd.randint(-7, 7)
        if rnd.random() < 0.06: k -= rnd.randint(8, 22)
        if rnd.random() < 0.03: k += rnd.randint(6, 14)
        c = hexc('#c6c2ba'); px[x, y] = tuple(max(0, min(255, v + k)) for v in c)
d = ImageDraw.Draw(im)
for y in (0, 102, 204):
    d.line([(0, y), (W, y)], fill=hexc('#b9b5ad'))
im = im.filter(ImageFilter.SMOOTH)
im.save(os.path.join(OUT, 'concrete.png'))
print('textures ->', OUT)
