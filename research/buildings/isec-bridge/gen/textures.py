"""Procedural textures for the ISEC bridge / EXP-ISEC plaza (PIL, no photo pixels).
python3 textures.py <outdir>"""
import math, os, random, sys
from PIL import Image, ImageDraw, ImageFilter


def rust(path, seed=77, S=512):
    R = random.Random(seed)
    im = Image.new('RGB', (S, S), (122, 63, 34)); d = ImageDraw.Draw(im, 'RGBA')
    for _ in range(1500):
        x, y, s, k = R.random() * S, R.random() * S, 3 + R.random() * 26, R.random()
        if k < 0.35:
            c = (int(150 + R.random() * 25), int(78 + R.random() * 18), int(38 + R.random() * 12), 42)
        elif k < 0.8:
            c = (int(70 + R.random() * 20), int(34 + R.random() * 10), int(18 + R.random() * 8), 50)
        else:
            c = (int(45 + R.random() * 15), int(24 + R.random() * 8), int(16 + R.random() * 6), 62)
        e = s * (0.35 + R.random() * 0.8)
        for ox in (-S, 0, S):
            for oy in (-S, 0, S):
                d.ellipse([x - s + ox, y - e + oy, x + s + ox, y + e + oy], fill=c)
    for _ in range(170):  # run-off streaks
        x, y0, L, w = R.random() * S, R.random() * S * 0.5, S * (0.2 + R.random() * 0.8), 1 + R.random() * 5
        c = (52, 26, 14) if R.random() < 0.75 else (150, 84, 44)
        a0 = 0.15 + R.random() * 0.2
        for k in range(int(L)):
            a = int(255 * a0 * (1 - k / L))
            yy = (y0 + k) % S
            d.rectangle([x, yy, x + w, yy + 1], fill=c + (a,))
    for _ in range(3000):
        c = (40, 20, 10, 64) if R.random() < 0.5 else (170, 95, 50, 46)
        x, y = R.random() * S, R.random() * S
        d.rectangle([x, y, x + 1.5, y + 1.5], fill=c)
    im = im.filter(ImageFilter.GaussianBlur(0.6))
    im.save(path)


def concrete(path, seed=3, S=512, base=(184, 182, 175), broom=True):
    R = random.Random(seed)
    im = Image.new('RGB', (S, S), base); d = ImageDraw.Draw(im, 'RGBA')
    for _ in range(400):
        x, y, s = R.random() * S, R.random() * S, 10 + R.random() * 60
        v = R.choice([(255, 255, 255, 10), (60, 60, 55, 10)])
        d.ellipse([x - s, y - s, x + s, y + s], fill=v)
    if broom:
        for y in range(0, S, 2):
            a = int(10 + R.random() * 14)
            d.line([(0, y), (S, y + R.uniform(-2, 2))], fill=(70, 70, 66, a))
    for _ in range(12000):
        x, y = R.random() * S, R.random() * S
        v = int(R.random() * 255)
        d.point((x, y), fill=(v, v, v, 40))
    # saw-cut joint at the tile edge
    d.line([(0, 0), (S, 0)], fill=(80, 80, 76, 150), width=2)
    d.line([(0, 0), (0, S)], fill=(80, 80, 76, 150), width=2)
    im.save(path)


def deck(path, W=5.0, seed=5, S=512):
    """u 0..1 = full deck width W, v = 5 m along; 0.6x0.3 m mid-grey pavers + dotted strips inside the curbs"""
    R = random.Random(seed)
    im = Image.new('RGB', (S, S), (142, 145, 147)); d = ImageDraw.Draw(im)
    px = S / W; rowH = 0.3 * px; pw = 0.6 * px
    row = 0
    while row * rowH < S:
        y = row * rowH; o = pw / 2 if row % 2 else 0; x = -o
        while x < S:
            v = int(135 + R.random() * 16)
            d.rectangle([x + 1, y + 1, x + pw - 2, y + rowH - 2], fill=(v, v + 3, v + 5)); x += pw
        row += 1
    sq = 0.1 * px
    for d0 in (0.55, W - 0.95):
        x0 = d0 * px
        for i in range(4):
            j = 0
            while j * sq < S:
                c = (169, 171, 173) if (i + j) % 2 else (111, 114, 117)
                d.rectangle([x0 + i * sq + 0.5, j * sq + 0.5, x0 + (i + 1) * sq - 1, (j + 1) * sq - 1], fill=c); j += 1
    im.save(path)


def perf_rect(path, seed=19, S=512, Hpx=320):
    """laser-cut weathering-steel screen: columns of rectangles of varied size (exp10/exp15). RGBA, holes alpha 0.
    tile = 1.6 m wide x 1.0 m tall (512 x 320 px)."""
    R = random.Random(seed)
    im = Image.new('RGBA', (S, Hpx), (110, 56, 30, 255)); d = ImageDraw.Draw(im)
    # rust mottle on the solid part
    for _ in range(500):
        x, y, s = R.random() * S, R.random() * Hpx, 2 + R.random() * 10
        c = R.choice([(140, 72, 36, 255), (84, 42, 22, 255), (100, 50, 26, 255)])
        d.ellipse([x - s, y - s * 0.6, x + s, y + s * 0.6], fill=c)
    cw = 18  # column pitch (px)
    col = 0
    while col * cw < S:
        x0 = col * cw + 3
        y = 6 + R.random() * 8
        while y < Hpx - 10:
            h = R.choice([8, 12, 16, 22, 30, 40, 54])
            if y + h > Hpx - 6:
                break
            w = R.choice([cw - 6, cw - 6, cw - 9, (cw - 6) * 2 + 6 if R.random() < 0.18 else cw - 6])
            if R.random() < 0.82:
                d.rectangle([x0, y, min(S - 3, x0 + w), y + h], fill=(0, 0, 0, 0))
            y += h + 4 + R.random() * 8
        col += 1
    im.save(path)


def fin_glow(path):
    """emissive gradient: v=0 (base) white -> top dark (in-curb up-lights on the fins)"""
    im = Image.new('RGB', (8, 128)); d = ImageDraw.Draw(im)
    for y in range(128):
        t = y / 127.0  # image top = v 1
        k = (1 - t)
        v = int(255 * (0.06 + 0.94 * (max(0, (k - 0.55) / 0.45)) ** 1.4)) if k > 0.55 else int(255 * 0.06 * k / 0.55 + 6)
        d.line([(0, y), (8, y)], fill=(v, v, v))
    im.save(path)


def rail_mesh(path, S=128):
    """stainless woven mesh infill (exp06 ramp railing): tile 0.25 m"""
    im = Image.new('RGBA', (S, S), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    for k in range(0, S, 8):
        d.line([(k, 0), (k, S)], fill=(190, 194, 196, 255), width=1)
    for k in range(0, S, 16):
        d.line([(0, k), (S, k)], fill=(170, 174, 176, 255), width=1)
    im.save(path)


def plaza(path, bbox, bands, S=2048, seed=9):
    """swirling paving bands (exp01/exp13/exp14): base mid grey, wide light and white curved bands, thin dark bands.
    bbox = (x0, z0, x1, z1) game metres -> image (u = (x-x0)/(x1-x0), v = (z-z0)/(z1-z0) top->bottom).
    bands = [(colour, width_m, [(x, z), ...]), ...] centre polylines (smoothed)."""
    x0, z0, x1, z1 = bbox
    sx, sz = S / (x1 - x0), S / (z1 - z0)
    R = random.Random(seed)
    im = Image.new('RGB', (S, S), (138, 139, 137)); d = ImageDraw.Draw(im)
    # 0.6 x 0.3 m paver joints, faint
    for zz in range(0, S, max(2, int(0.3 * sz))):
        d.line([(0, zz), (S, zz)], fill=(126, 127, 125), width=1)
    for col, w, pts in bands:
        P = [((x - x0) * sx, (z - z0) * sz) for x, z in pts]
        r = max(1, int(w * sx / 2))
        for i in range(len(P) - 1):
            a, b = P[i], P[i + 1]
            n = max(1, int(math.hypot(b[0] - a[0], b[1] - a[1]) / 3))
            for k in range(n + 1):
                t = k / n; x = a[0] + (b[0] - a[0]) * t; y = a[1] + (b[1] - a[1]) * t
                d.ellipse([x - r, y - r, x + r, y + r], fill=col)
    for _ in range(60000):
        x, y = R.random() * S, R.random() * S
        v = R.randint(-14, 14)
        c = im.getpixel((int(x), int(y)))
        d.point((x, y), fill=(max(0, c[0] + v), max(0, c[1] + v), max(0, c[2] + v)))
    im = im.filter(ImageFilter.GaussianBlur(0.7))
    im.save(path)


if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    rust(f'{out}/rust.png'); concrete(f'{out}/concrete.png'); deck(f'{out}/deck.png'); perf_rect(f'{out}/perf.png')
    fin_glow(f'{out}/finglow.png'); rail_mesh(f'{out}/railmesh.png')
    print('ok')
