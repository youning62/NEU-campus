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

# 4 ivy atlas (RGBA, alpha-masked), 8 m wide (1024 px, wraps horizontally) x three 4.6 m bands (512 px each), stacked
#   top band (v 2/3..1) dense curtain with a ragged top and holes (rug7/rug8), middle (v 1/3..2/3) moderate (rug5),
#   bottom (v 0..1/3) sparse climbing strands + ground clumps (rug6). Ivy leaves: small 3-5 lobed shapes, no photo pixels.
def ivy_band(mode, seed):
    RB = random.Random(seed)
    im = Image.new('RGBA', (1024, 512), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    G = [(34, 66, 26), (46, 84, 32), (58, 100, 40), (72, 116, 48), (88, 132, 58), (40, 76, 30)]
    py = lambda y: 511 - y / 4.6 * 511
    def leaf(x, y, r, col):
        ang = RB.uniform(-0.5, 0.5) + math.pi / 2
        pts = []
        lob = RB.choice((3, 5))
        for k in range(lob * 2):
            t = ang + 2 * math.pi * k / (lob * 2)
            rr = r if k % 2 == 0 else r * 0.55
            pts.append((x + rr * math.cos(t), y - rr * math.sin(t)))
        for dx in (-1024, 0, 1024):
            d.polygon([(px + dx, pyy) for px, pyy in pts], fill=col + (255,))
    def stem(x, y_top, y_bot=0.0, dens=1.0, spread=10):
        y = y_bot
        while y < y_top:
            x += RB.uniform(-0.05, 0.05) * 128
            y += 0.04
            for dx in (-1024, 0, 1024):
                d.ellipse([x + dx - 1, py(y) - 1, x + dx + 1, py(y) + 1], fill=(70, 58, 40, 255))
            if RB.random() < 0.55 * dens:
                for _ in range(RB.randint(1, 3)):
                    leaf(x + RB.uniform(-spread, spread), py(y) + RB.uniform(-4, 4), RB.uniform(4.5, 8.0), RB.choice(G))
        return x
    def clump(x, w, h, n):
        for _ in range(n):
            u = RB.uniform(-1, 1); yy = abs(RB.gauss(0, h / 2.2))
            if yy > h * (1 - u * u) + 0.05: continue
            leaf(x + u * w / 2, py(yy), RB.uniform(5, 9), RB.choice(G))
    if mode == 'sparse':
        for _ in range(16):     # ground clumps along the foot (rug6: knee-high tufts, bare in between)
            clump(RB.uniform(0, 1024), RB.uniform(40, 120), RB.uniform(0.25, 0.9), 260)
        for _ in range(9):      # long single strands up the flutes, a few reaching the coping
            top = RB.choice([RB.uniform(1.0, 2.4), RB.uniform(2.2, 3.6), RB.uniform(3.4, 4.3)])
            stem(RB.uniform(0, 1024), top, RB.uniform(0.0, 0.5), dens=RB.uniform(0.7, 1.4), spread=RB.uniform(6, 14))
        for _ in range(4):      # strands hanging from the top
            x = RB.uniform(0, 1024); y = 4.5
            stem(x, 4.5, RB.uniform(2.5, 3.8), dens=1.2, spread=12)
    elif mode == 'moderate':
        for _ in range(26):
            clump(RB.uniform(0, 1024), RB.uniform(60, 180), RB.uniform(0.4, 1.8), 520)
        for _ in range(22):
            stem(RB.uniform(0, 1024), RB.uniform(1.5, 4.5), RB.uniform(0.0, 0.8), dens=RB.uniform(1.2, 2.2), spread=RB.uniform(10, 22))
    else:  # dense curtain: ragged top edge, a few bare windows, uneven hem
        xs = list(range(0, 1024, 6))
        top = []; v = 4.3
        for x in xs:
            v += RB.uniform(-0.09, 0.09); v = max(3.6, min(4.6, v)); top.append(v)
        hem = []; v = 0.0
        for x in xs:
            v += RB.uniform(-0.06, 0.06); v = max(0.0, min(0.6, v)); hem.append(v)
        holes = [(RB.uniform(0, 1024), RB.uniform(0.9, 3.2), RB.uniform(18, 60), RB.uniform(0.2, 0.7)) for _ in range(9)]
        for _ in range(26000):
            k = RB.randrange(len(xs)); x = xs[k] + RB.uniform(-3, 3); y = RB.uniform(hem[k], top[k])
            if any(abs(x - hx) < hw and abs(y - hy) < hh for hx, hy, hw, hh in holes) and RB.random() < 0.9: continue
            leaf(x, py(y), RB.uniform(5, 9), RB.choice(G))
        for _ in range(14):    # strands draping below the hem of the curtain top / over the coping
            stem(RB.uniform(0, 1024), 4.6, RB.uniform(2.0, 3.4), dens=1.5, spread=14)
    return im
sheet = Image.new('RGBA', (1024, 1536), (0, 0, 0, 0))
for k, mode in enumerate(('dense', 'moderate', 'sparse')):
    sheet.paste(ivy_band(mode, 30 + k), (0, k * 512))
# colour-bleed into the transparent texels (no dark fringes once mip-mapped)
a = sheet.split()[3]; base = sheet.copy()
for _ in range(4):
    base = Image.composite(base, base.filter(ImageFilter.MaxFilter(5)), base.split()[3])
r_, g_, b_, _ = base.split(); Image.merge('RGBA', (r_, g_, b_, a)).quantize(48, method=Image.Quantize.FASTOCTREE).save(f'{out}/ivy.png', optimize=True)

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
# variant for the ramp's OUTER (road-side) face + NE end, seen from the Robinson lane (rob6/rob7): a stylised impression
# only (not a copy): mauve / pink ground, big black-outlined arches and rounded panels in teal, lilac, blue and yellow
R2 = random.Random(23)
im2 = Image.new('RGB', (W, H), (214, 150, 182)); d2 = ImageDraw.Draw(im2)
pal2 = [(222, 140, 176), (196, 120, 190), (150, 132, 214), (88, 190, 196), (70, 110, 200), (240, 214, 120), (236, 168, 200), (120, 200, 170), (176, 96, 150)]
for _ in range(40):                                     # soft colour fields
    x, y = R2.uniform(0, W), R2.uniform(0, H); r = R2.uniform(40, 140) * K
    d2.ellipse([x - r, y - r * 0.7, x + r, y + r * 0.7], fill=R2.choice(pal2))
cx = 0
while cx < W:                                           # arches (the photo's dominant motif, re-drawn freely)
    w = R2.uniform(120, 260) * K; base = H + R2.uniform(0, 40) * K
    for ring in range(R2.randint(3, 6)):
        rr = w / 2 * (1 - ring * 0.16)
        if rr < 10 * K: break
        d2.ellipse([cx + w / 2 - rr, base - rr * 1.5, cx + w / 2 + rr, base + rr * 1.5], fill=R2.choice(pal2), outline=(14, 12, 18), width=4 * K)
    cx += w * R2.uniform(0.7, 1.05)
for _ in range(34):                                     # petal fans / rounded panels
    x, y = R2.uniform(0, W), R2.uniform(0, H); r = R2.uniform(20, 70) * K; a0 = R2.uniform(0, 6.28); m = R2.randint(3, 7)
    for k in range(m):
        t0, t1 = a0 + 2.4 * k / m, a0 + 2.4 * (k + 1) / m
        pts = [(x, y)] + [(x + r * math.cos(t0 + (t1 - t0) * q / 5), y + r * math.sin(t0 + (t1 - t0) * q / 5)) for q in range(6)]
        d2.polygon(pts, fill=R2.choice(pal2), outline=(14, 12, 18))
        d2.line(pts[1:] + [(x, y)], fill=(14, 12, 18), width=2 * K)
for _ in range(22):                                     # flowing black linework
    x, y = R2.uniform(0, W), R2.uniform(0, H); ang = R2.uniform(0, 6.28); pts = []
    for k in range(34): ang += R2.uniform(-0.3, 0.3); x += 7 * K * math.cos(ang); y += 7 * K * math.sin(ang); pts.append((x, y))
    d2.line(pts, fill=(12, 10, 16), width=R2.randint(3, 7) * K, joint='curve')
for _ in range(7):                                      # stylised eyes / masks
    x, y, r = R2.uniform(0, W), R2.uniform(40 * K, H - 40 * K), R2.uniform(10, 18) * K
    d2.ellipse([x - r * 2, y - r, x + r * 2, y + r], fill=(66, 150, 210), outline=(12, 10, 16), width=4 * K)
    d2.ellipse([x - r * 0.6, y - r * 0.6, x + r * 0.6, y + r * 0.6], fill=(246, 222, 90), outline=(12, 10, 16), width=3 * K)
im2 = im2.resize((2048, 512), Image.LANCZOS)
sheet = Image.new('RGB', (2048, 1024)); sheet.paste(im, (0, 0)); sheet.paste(im2, (0, 512))
sheet.quantize(96, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).save(f'{out}/mural.png', optimize=True)   # v 0.5..1 = original (divider / SW end), v 0..0.5 = outer-face variant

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

# 8 shared foliage atlas (shrub masses / grass tufts, alpha-cut): see foliage.py
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import foliage
foliage.gen_atlas(f'{out}/foliage.png')
print('foliage ok')
