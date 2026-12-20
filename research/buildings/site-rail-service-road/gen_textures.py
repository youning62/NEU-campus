"""Procedural textures for site-rail-service-road + columbus-garage-footbridge (no photo pixels are used).
usage: python3 gen_textures.py <outdir>"""
import sys, os, random, math
from PIL import Image, ImageDraw, ImageFilter
out = sys.argv[1]; os.makedirs(out, exist_ok=True)
R = random.Random(7)

def speckle(im, n, cols, size=(1, 2)):
    d = ImageDraw.Draw(im, 'RGBA')
    W, H = im.size
    for _ in range(n):
        x, y = R.random() * W, R.random() * H; s = R.uniform(*size); c = R.choice(cols)
        d.rectangle([x, y, x + s, y + s], fill=c)

# 1 precast panels: tile 6 m x 6 m (512 px), joints every 1.5 m (h) and 3 m (v)
im = Image.new('RGB', (512, 512), (186, 187, 182)); speckle(im, 26000, [(150, 150, 146, 90), (215, 215, 210, 90), (120, 120, 118, 60)])
d = ImageDraw.Draw(im)
for k in range(5): y = int(k * 512 / 4); d.line([(0, y), (512, y)], fill=(120, 121, 118), width=3)
for k in range(3): x = int(k * 512 / 2); d.line([(x, 0), (x, 512)], fill=(120, 121, 118), width=3)
im.save(f'{out}/precast.png')

# 2 glass block: tile 1.6 x 1.6 m (256 px), 0.2 m blocks, dark steel frame every 0.8 m
im = Image.new('RGB', (256, 256), (150, 176, 168)); d = ImageDraw.Draw(im)
for i in range(8):
    for j in range(8):
        x, y = i * 32, j * 32; v = R.randint(-14, 14)
        d.rectangle([x + 2, y + 2, x + 29, y + 29], fill=(128 + v, 160 + v, 150 + v))
        d.rectangle([x + 8, y + 8, x + 23, y + 23], fill=(158 + v, 188 + v, 178 + v))
for k in range(0, 257, 32): d.line([(k, 0), (k, 256)], fill=(215, 220, 216), width=3); d.line([(0, k), (256, k)], fill=(215, 220, 216), width=3)
for k in (0, 128, 255): d.line([(k, 0), (k, 256)], fill=(70, 74, 74), width=5); d.line([(0, k), (256, k)], fill=(70, 74, 74), width=5)
im.save(f'{out}/glassblock.png')

# 3 fluted retaining wall: u = 3 m, v = 0..4.6 m (bottom = row 511). flutes 0.3 m from 0.35 m to 3.45 m, smooth band above
im = Image.new('RGB', (512, 512), (146, 143, 134)); d = ImageDraw.Draw(im)
py = lambda y: int(511 - y / 4.6 * 511)
for i in range(10):
    x0 = i * 51.2
    for k in range(51):
        t = k / 51.0; sh = int(34 * math.cos(t * 2 * math.pi))  # rounded rib shading
        d.line([(x0 + k, py(3.45)), (x0 + k, py(0.35))], fill=(146 + sh // 2, 143 + sh // 2, 134 + sh // 2))
    d.line([(x0, py(3.45)), (x0, py(0.35))], fill=(92, 90, 84), width=2)
d.line([(0, py(3.45)), (512, py(3.45))], fill=(105, 102, 96), width=4)
d.line([(0, py(0.35)), (512, py(0.35))], fill=(110, 108, 100), width=3)
d.line([(0, py(4.0)), (512, py(4.0))], fill=(118, 115, 108), width=2)
speckle(im, 30000, [(100, 98, 92, 70), (180, 178, 170, 60)])
st = Image.new('RGBA', (512, 512), (0, 0, 0, 0)); sd = ImageDraw.Draw(st)
for _ in range(90):
    x = R.random() * 512; y0 = R.uniform(0, 120); L = R.uniform(60, 400); w = R.uniform(2, 14)
    sd.rectangle([x, y0, x + w, y0 + L], fill=(48, 50, 40, R.randint(25, 60)))
st = st.filter(ImageFilter.GaussianBlur(3)); im = Image.alpha_composite(im.convert('RGBA'), st).convert('RGB')
im.save(f'{out}/fluted.png')

# 4 ivy (RGBA, alpha-masked): hanging strands, 4 m x 4 m tile (512 px)
im = Image.new('RGBA', (512, 512), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
greens = [(52, 92, 38), (70, 118, 46), (88, 140, 58), (40, 74, 30), (104, 150, 66)]
greens = [(c[0] - 8, c[1] - 14, c[2] - 6) for c in greens[:2]] + greens  # darker under-layer first
for layer in range(2):
  for _ in range(46 if layer == 0 else 40):
    x = R.uniform(0, 512); y = R.uniform(-20, 140); L = R.uniform(180, 520); dx = R.uniform(-0.3, 0.3)
    n = int(L / 5)
    for k in range(n):
        y += 5; x += dx * 5 + R.uniform(-2, 2)
        if y > 511: break
        for _ in range(3):
            r = R.uniform(5, 11) * (1.0 + 0.6 * max(0, 1 - y / 512)); ox, oy = R.uniform(-13, 13), R.uniform(-6, 6); c = R.choice(greens[:4] if layer == 0 else greens[2:])
            d.polygon([(x + ox, y + oy - r), (x + ox + r, y + oy), (x + ox, y + oy + r * 0.8), (x + ox - r, y + oy)], fill=c + (255,))
im.save(f'{out}/ivy.png')

# 5 mural (stylised impression: black linework, fanned petals, saturated palette), 16 m x 4 m (1024 x 256)
K = 4
W, H = 1024 * K, 256 * K
im = Image.new('RGB', (W, H), (120, 118, 190)); d = ImageDraw.Draw(im)
pal = [(222, 92, 96), (150, 132, 214), (240, 240, 236), (66, 186, 196), (150, 206, 70), (246, 204, 60), (236, 128, 168), (96, 110, 200), (240, 150, 70)]
for _ in range(70):  # fans of petals
    cx, cy = R.uniform(-40 * K, W + 40 * K), R.uniform(-30 * K, H + 30 * K); r = R.uniform(30, 110) * K; a0 = R.uniform(0, 6.28); span = R.uniform(1.2, 3.2)
    m = R.randint(4, 9); c = R.choice(pal)
    for k in range(m):
        t0 = a0 + span * k / m; t1 = a0 + span * (k + 1) / m
        pts = [(cx, cy)] + [(cx + r * math.cos(t0 + (t1 - t0) * q / 6), cy + r * math.sin(t0 + (t1 - t0) * q / 6)) for q in range(7)]
        cc = tuple(max(0, min(255, v + R.randint(-25, 25))) for v in (c if k % 2 else R.choice(pal)))
        d.polygon(pts, fill=cc)
        d.line(pts[1:] + [(cx, cy), pts[1]], fill=(12, 12, 14), width=2 * K)
for _ in range(26):  # bold flowing black curves
    x, y = R.uniform(0, W), R.uniform(0, H); ang = R.uniform(0, 6.28); pts = []
    for k in range(40): ang += R.uniform(-0.25, 0.25); x += 8 * K * math.cos(ang); y += 8 * K * math.sin(ang); pts.append((x, y))
    d.line(pts, fill=(10, 10, 12), width=R.randint(4, 9) * K, joint='curve')
for _ in range(10):  # eyes
    cx, cy, r = R.uniform(0, W), R.uniform(30 * K, H - 30 * K), R.uniform(8, 16) * K
    d.ellipse([cx - r * 2, cy - r, cx + r * 2, cy + r], fill=(245, 245, 240), outline=(10, 10, 12), width=4 * K)
    d.ellipse([cx - r * 0.6, cy - r * 0.6, cx + r * 0.6, cy + r * 0.6], fill=(236, 190, 40), outline=(10, 10, 12), width=3 * K)
im = im.resize((2048, 512), Image.LANCZOS)
im.save(f'{out}/mural.png')

# 6 chain-link / welded mesh screen (RGBA), 0.5 m tile (128 px)
im = Image.new('RGBA', (128, 128), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
for k in range(-128, 256, 16):
    d.line([(k, 0), (k + 128, 128)], fill=(78, 82, 80, 255), width=4); d.line([(k + 128, 0), (k, 128)], fill=(78, 82, 80, 255), width=4)
im.save(f'{out}/mesh.png')

# 7 dry-stack stone, 2 m x 1 m (512 x 256)
im = Image.new('RGB', (512, 256), (70, 62, 52)); d = ImageDraw.Draw(im)
y = 0
while y < 256:
    h = R.randint(14, 30); x = -R.randint(0, 40)
    while x < 512:
        w = R.randint(40, 120); v = R.randint(-22, 22); base = R.choice([(168, 150, 120), (150, 132, 104), (176, 164, 140), (140, 128, 112), (160, 140, 110)])
        d.rectangle([x + 2, y + 2, x + w - 2, y + h - 2], fill=tuple(c + v for c in base)); x += w
    y += h
speckle(im, 8000, [(90, 80, 70, 80), (200, 190, 170, 60)])
im.save(f'{out}/stone.png')
print('ok')
