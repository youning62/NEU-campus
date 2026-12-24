"""Procedural textures for site-robinson-lane (and the Gainsborough garage stucco). System python3 + Pillow + numpy.
usage: python3 research/buildings/site-robinson-lane/textures.py  -> research/buildings/site-robinson-lane/tex/*.png
No photo pixels are used: everything is drawn from noise and primitives."""
import os, math, random
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'tex')
os.makedirs(OUT, exist_ok=True)
rs = np.random.RandomState(7)
random.seed(7)


def noise(n, octaves=5, seed=0):
    r = np.random.RandomState(seed)
    acc = np.zeros((n, n), np.float32)
    amp, tot = 1.0, 0.0
    for o in range(octaves):
        k = 2 ** (o + 2)
        g = r.rand(k + 1, k + 1).astype(np.float32)
        g[-1, :] = g[0, :]; g[:, -1] = g[:, 0]
        im = Image.fromarray((g * 255).astype(np.uint8)).resize((n + n // k, n + n // k), Image.BICUBIC)
        a = np.asarray(im, np.float32)[:n, :n] / 255.0
        acc += a * amp; tot += amp; amp *= 0.55
    return acc / tot


def font(sz, bold=True):
    for f in ['/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf']:
        if os.path.exists(f):
            return ImageFont.truetype(f, sz)
    return ImageFont.load_default()


def save(a, name):
    Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(os.path.join(OUT, name))


# ---- asphalt (8 m tile): worn grey with darker sealed crack lines and patches
n = 1024
base = 62 + 18 * noise(n, 6, 1) + rs.normal(0, 5, (n, n))
img = Image.fromarray(np.clip(base, 0, 255).astype(np.uint8)).convert('RGB')
d = ImageDraw.Draw(img)
for _ in range(0):   # patches (removed: too obvious when tiled)
    x, y = rs.randint(0, n - 300, 2); w, h = rs.randint(120, 300, 2)
    d.rectangle([x, y, x + w, y + h], fill=(58, 59, 61))
for _ in range(7):  # sealed cracks: dark meandering lines
    x, y = rs.randint(0, n, 2); ang = rs.rand() * 6.28
    pts = [(x, y)]
    for k in range(rs.randint(8, 30)):
        ang += rs.normal(0, 0.5); x += math.cos(ang) * 12; y += math.sin(ang) * 12; pts.append((x % n, y % n))
    for a, b in zip(pts, pts[1:]):
        if abs(a[0] - b[0]) < 30 and abs(a[1] - b[1]) < 30:
            d.line([a, b], fill=(46, 46, 47), width=2)
a = np.asarray(img, np.float32) * np.array([1.0, 1.0, 1.03])
save(a, 'asphalt.png')

# ---- lawn / mulch / groundcover (4 m tiles)
n = 512
g = noise(n, 6, 3)
lawn = np.stack([70 + 40 * g, 105 + 50 * g, 45 + 20 * g], -1) + rs.normal(0, 8, (n, n, 1))
save(lawn, 'lawn.png')
m = noise(n, 6, 4)
mul = np.stack([62 + 30 * m, 44 + 20 * m, 33 + 12 * m], -1) + rs.normal(0, 12, (n, n, 1))
save(mul, 'mulch.png')
gc = noise(n, 6, 5)
leaf = (rs.rand(n, n) > 0.5).astype(np.float32)
leaf = np.asarray(Image.fromarray((leaf * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.6)), np.float32) / 255
gcov = np.stack([40 + 40 * gc * leaf + 30 * (1 - leaf), 70 + 60 * gc * leaf + 20 * (1 - leaf), 30 + 20 * gc], -1)
save(gcov, 'groundcover.png')

# ---- concrete (4 m tile) and cream stucco (garage, 4 m tile)
c = noise(n, 6, 6)
conc = np.stack([150 + 40 * c] * 3, -1) * np.array([1.0, 0.98, 0.93]) + rs.normal(0, 5, (n, n, 1))
save(conc, 'concrete.png')
s = noise(n, 6, 8)
stucco = np.stack([196 + 20 * s, 189 + 20 * s, 174 + 18 * s], -1) + rs.normal(0, 3, (n, n, 1))
for k in range(1, 8):  # faint rain streaks
    x = rs.randint(0, n); stucco[:, max(0, x - 2):x + 2] *= 0.97
save(stucco, 'stucco.png')

# ---- ivy wall (8 m x 4.6 m): dense leaf mass over a grey fluted wall; a few bare fluted gaps and darker base
W, H = 1024, 640
wall = np.zeros((H, W, 3), np.float32)
fl = (np.sin(np.arange(W) / W * 2 * math.pi * 64) * 0.5 + 0.5)[None, :]
wall[:] = (np.stack([150 + 25 * fl, 148 + 25 * fl, 140 + 22 * fl], -1))
cov = noise(1024, 6, 9)[:H, :W]
cov = cov + np.linspace(-0.05, 0.25, H)[:, None]          # thicker toward the bottom
mask = cov > 0.22
leafimg = Image.new('RGB', (W, H), (0, 0, 0))
dl = ImageDraw.Draw(leafimg)
for _ in range(26000):
    x, y = rs.randint(0, W), rs.randint(0, H)
    r = rs.randint(4, 9)
    sh = rs.rand()
    col = (int(35 + 45 * sh), int(62 + 70 * sh), int(25 + 30 * sh))
    dl.ellipse([x - r, y - r * 0.8, x + r, y + r * 0.8], fill=col)
la = np.asarray(leafimg, np.float32)
wall = np.where(mask[..., None], la, wall)
# leaf shadow edge
save(wall, 'ivy.png')

# ---- chain-link (1 m tile, RGBA)
n = 256
im = Image.new('RGBA', (n, n), (0, 0, 0, 0))
dd = ImageDraw.Draw(im)
step = n / 20
for k in range(-20, 41):
    dd.line([(k * step, 0), (k * step + n, n)], fill=(150, 152, 150, 255), width=2)
    dd.line([(k * step, n), (k * step + n, 0)], fill=(150, 152, 150, 255), width=2)
im.save(os.path.join(OUT, 'chain.png'))

# ---- atlas 1024 RGBA: 8x8 cells of 128 px. swatches + signs + stencils
A = Image.new('RGBA', (1024, 1024), (0, 0, 0, 0))
da = ImageDraw.Draw(A)
CELL = 128
SW = {  # cell index -> colour
    0: (226, 178, 35), 1: (42, 111, 184), 2: (236, 236, 232), 3: (240, 90, 28), 4: (29, 31, 31), 5: (150, 154, 156),
    6: (205, 196, 172), 7: (28, 72, 60), 8: (225, 226, 222), 9: (200, 92, 40), 10: (190, 30, 40), 11: (150, 146, 136),
    12: (214, 212, 204), 13: (40, 90, 170), 14: (120, 124, 126), 15: (70, 72, 74), 16: (176, 170, 160), 17: (60, 62, 66),
    18: (215, 190, 70), 19: (120, 80, 50)}
for i, col in SW.items():
    x, y = (i % 8) * CELL, (i // 8) * CELL
    da.rectangle([x, y, x + CELL - 1, y + CELL - 1], fill=col + (255,))


def cell(i):
    return (i % 8) * CELL, (i // 8) * CELL


def wheelchair(d, cx, cy, s, col):
    # simplified ISA symbol
    d.ellipse([cx - 0.10 * s, cy - 0.42 * s, cx + 0.02 * s, cy - 0.30 * s], fill=col)
    d.line([(cx - 0.05 * s, cy - 0.27 * s), (cx - 0.02 * s, cy + 0.02 * s)], fill=col, width=max(2, int(s * 0.07)))
    d.line([(cx - 0.02 * s, cy + 0.02 * s), (cx + 0.2 * s, cy + 0.02 * s), (cx + 0.3 * s, cy + 0.25 * s)], fill=col, width=max(2, int(s * 0.07)))
    d.line([(cx - 0.04 * s, cy - 0.15 * s), (cx + 0.15 * s, cy - 0.15 * s)], fill=col, width=max(2, int(s * 0.06)))
    d.arc([cx - 0.35 * s, cy - 0.2 * s, cx + 0.15 * s, cy + 0.3 * s], 60, 330, fill=col, width=max(2, int(s * 0.07)))


# 24: accessible pavement symbol (white on blue), 25: wall sign (blue plate, white symbol), 26: DETOUR (orange),
# 27: no right turn, 28: FIRE LANE wall sign (red), 29: plain red no-parking post sign, 30-31: kiosk window / door
x, y = cell(24); da.rectangle([x, y, x + 127, y + 127], fill=(42, 111, 184, 255)); wheelchair(da, x + 64, y + 70, 110, (240, 240, 240, 255))
x, y = cell(25); da.rectangle([x, y, x + 127, y + 127], fill=(240, 240, 240, 255)); da.rectangle([x + 10, y + 10, x + 117, y + 80], fill=(30, 90, 170, 255))
wheelchair(da, x + 64, y + 50, 64, (250, 250, 250, 255)); da.rectangle([x + 10, y + 88, x + 117, y + 117], fill=(200, 40, 40, 255))
x, y = cell(26); da.rectangle([x, y, x + 127, y + 127], fill=(245, 120, 30, 255)); da.rectangle([x + 4, y + 4, x + 123, y + 123], outline=(20, 20, 20, 255), width=4)
da.text((x + 64, y + 30), 'DETOUR', font=font(24), fill=(20, 20, 20, 255), anchor='mm')
da.polygon([(x + 64, y + 50), (x + 44, y + 75), (x + 57, y + 75), (x + 57, y + 112), (x + 71, y + 112), (x + 71, y + 75), (x + 84, y + 75)], fill=(20, 20, 20, 255))
x, y = cell(27); da.rectangle([x, y, x + 127, y + 127], fill=(245, 245, 245, 255)); da.rectangle([x + 3, y + 3, x + 124, y + 124], outline=(20, 20, 20, 255), width=4)
da.line([(x + 50, y + 110), (x + 50, y + 55), (x + 85, y + 55)], fill=(20, 20, 20, 255), width=12)
da.polygon([(x + 85, y + 40), (x + 108, y + 55), (x + 85, y + 70)], fill=(20, 20, 20, 255))
da.ellipse([x + 14, y + 14, x + 113, y + 113], outline=(200, 30, 30, 255), width=10); da.line([(x + 30, y + 30), (x + 97, y + 97)], fill=(200, 30, 30, 255), width=10)
x, y = cell(28); da.rectangle([x, y, x + 127, y + 127], fill=(185, 25, 50, 255))
da.text((x + 64, y + 34), 'No Parking', font=font(19), fill=(255, 255, 255, 255), anchor='mm')
da.text((x + 64, y + 66), 'FIRE LANE', font=font(21), fill=(255, 255, 255, 255), anchor='mm')
x, y = cell(29); da.rectangle([x, y, x + 127, y + 127], fill=(200, 30, 40, 255)); da.rectangle([x + 8, y + 8, x + 119, y + 119], outline=(255, 255, 255, 255), width=4)
x, y = cell(30); da.rectangle([x, y, x + 127, y + 127], fill=(236, 236, 232, 255)); da.rectangle([x + 16, y + 16, x + 111, y + 111], fill=(40, 48, 58, 255))
da.line([(x + 64, y + 16), (x + 64, y + 111)], fill=(236, 236, 232, 255), width=6); da.line([(x + 16, y + 64), (x + 111, y + 64)], fill=(236, 236, 232, 255), width=6)
x, y = cell(31); da.rectangle([x, y, x + 127, y + 127], fill=(232, 233, 229, 255))
for k in range(0, 128, 12): da.line([(x, y + k), (x + 127, y + k)], fill=(200, 202, 198, 255), width=2)   # clapboard siding
# 32: caution banner (scaffold), 33: plywood deck, 34: green tarp, 35: EGS tank band
x, y = cell(32); da.rectangle([x, y, x + 127, y + 127], fill=(240, 240, 240, 255)); da.rectangle([x + 6, y + 30, x + 121, y + 98], fill=(200, 30, 30, 255))
da.text((x + 64, y + 64), 'CAUTION', font=font(22), fill=(255, 255, 255, 255), anchor='mm')
x, y = cell(33); da.rectangle([x, y, x + 127, y + 127], fill=(176, 140, 96, 255))
x, y = cell(35); da.rectangle([x, y, x + 127, y + 127], fill=(240, 240, 238, 255)); da.text((x + 64, y + 64), 'EGS', font=font(40), fill=(40, 150, 70, 255), anchor='mm')
# stencils (alpha, yellow paint) on rows 5..7: YMCA (cells 40-41), FIRE LANE (48-51), ENTER (56-58)
def stencil(i0, ncell, text, size):
    x, y = cell(i0)
    w = ncell * CELL
    t = Image.new('L', (w, CELL), 0)
    ImageDraw.Draw(t).text((w / 2, CELL / 2), text, font=font(size), fill=255, anchor='mm')
    t = t.filter(ImageFilter.GaussianBlur(0.8))
    col = Image.new('RGBA', (w, CELL), (226, 178, 35, 255))
    col.putalpha(t)
    A.paste(col, (x, y))
stencil(40, 2, 'YMCA', 64)
stencil(48, 4, 'FIRE  LANE', 70)
stencil(56, 3, 'ENTER', 78)
A.save(os.path.join(OUT, 'atlas.png'))
print('textures ->', OUT)

# ---- Gainsborough garage window pane (1 tile = 1.6 m bay): blue aluminium frame + thin centre mullion + transom,
# dark blue tinted glass with a sky-reflection gradient (rob3 / rob4)
n = 256
gl = np.zeros((n, n, 3), np.float32)
grad = np.linspace(0, 1, n)[:, None]
gl[:] = np.stack([22 + 30 * (1 - grad) ** 2, 38 + 40 * (1 - grad) ** 2, 70 + 55 * (1 - grad) ** 2], -1)
xx = np.arange(n)[None, :]
gl += (np.clip(1 - np.abs((xx - grad * 180 - 20) / 26.0), 0, 1) * 18)[..., None]   # diagonal sheen
gl += rs.normal(0, 2, (n, n, 1))
fr = np.array([38, 60, 98], np.float32)
b = 6
gl[:b, :] = fr; gl[-b:, :] = fr; gl[:, :b] = fr; gl[:, -b:] = fr
gl[:, n // 2 - 2:n // 2 + 2] = fr      # centre mullion
gl[int(n * 0.38) - 2:int(n * 0.38) + 2, :] = fr   # transom
save(gl, 'gg_window.png')

# opaque tiles -> JPEG copies (smaller GLB; the builder loads the .jpg)
for nm in ('asphalt', 'lawn', 'mulch', 'groundcover', 'concrete', 'ivy', 'stucco', 'gg_window'):
    Image.open(os.path.join(OUT, nm + '.png')).convert('RGB').save(os.path.join(OUT, nm + '.jpg'), quality=85)
