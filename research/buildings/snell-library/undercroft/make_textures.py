#!/usr/bin/env python3
"""Textures for the Snell Library undercroft (packed into the .blend by build_undercroft.py).
  python3 -I research/buildings/snell-library/undercroft/make_textures.py
Writes tex/paving.png (weathered mid-grey granite slabs with darker staining, 1 tile = 4.8 m) and tex/decal.png (one atlas for
the #LIKEAHUSKY column, stylised flower discs, blue phone, red wall sign, door labels, NO BICYCLE PARKING plates,
boxwood and soil). Text only as read in the owner photos. Regions are listed in REGIONS (pixels, x0 y0 x1 y1,
origin top-left) and mirrored in build_undercroft.py."""
import math, os, random
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'tex'); os.makedirs(OUT, exist_ok=True)
FB = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
FR = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
rng = np.random.default_rng(7)

REGIONS = {
    'green': (0, 0, 256, 1024),          # column wrap: u = around, v = height (T .. soffit)
    'flower0': (256, 0, 512, 256), 'flower1': (512, 0, 768, 256), 'flower2': (768, 0, 1024, 256), 'flower3': (1024, 0, 1280, 256),
    'boxwood': (1280, 0, 1792, 256), 'soil': (1792, 0, 2048, 256),
    'phone': (256, 256, 512, 768),       # blue phone tower front (light on top)
    'blue': (272, 272, 288, 288),        # plain blue (sides)
    'redsign': (512, 256, 832, 768),     # "First Floor Classrooms Entrance"
    'label': (832, 256, 2048, 320),      # "Snell Library Classrooms | Lower Level" on brushed steel
    'transom': (832, 320, 2048, 400),    # "Snell Library Classrooms" letters on glass (alpha)
    'welcome': (832, 400, 1600, 464),    # "Welcome to Snell Library" (alpha)
    'nobike': (1600, 400, 1856, 784),    # NO BICYCLE PARKING plate
    'black': (1900, 420, 1916, 436),
}


def noise(h, w, scale, amp):
    a = rng.normal(0, 1, (h // scale + 2, w // scale + 2))
    im = Image.fromarray(((a - a.min()) / (np.ptp(a) + 1e-9) * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC)
    return (np.asarray(im, np.float32) / 255 - 0.5) * 2 * amp


def pnoise(n, scale, amp):
    """tileable (periodic) value noise, n x n"""
    k = n // scale; a = rng.normal(0, 1, (k, k)); a3 = np.tile(a, (3, 3))
    im = Image.fromarray(((a3 - a3.min()) / (np.ptp(a3) + 1e-9) * 255).astype(np.uint8)).resize((3 * n, 3 * n), Image.BICUBIC)
    return (np.asarray(im, np.float32)[n:2 * n, n:2 * n] / 255 - 0.5) * 2 * amp


def paving():
    N = 1024; ppm = N / 4.8
    base = np.array([150, 133, 116], np.float32)   # mid-grey weathered granite, warm (snell-40; offsets the cool sky light)
    img = np.ones((N, N, 3), np.float32) * base
    # slabs 1.2 x 0.6 m, running bond rows, each slab its own tone
    sw, sh = int(1.2 * ppm), int(0.6 * ppm)
    for r in range(N // sh + 1):
        off = (r % 2) * sw // 2
        for c in range(-1, N // sw + 2):
            x0, y0 = c * sw + off, r * sh
            t = rng.normal(0, 7)
            img[max(0, y0):min(N, y0 + sh), max(0, x0):min(N, x0 + sw)] += t
    speck = rng.normal(0, 14, (N, N, 1)) * (rng.random((N, N, 1)) < 0.35)
    img += speck + pnoise(N, 32, 6)[..., None]
    # joints
    for r in range(N // sh + 1):
        img[r * sh:r * sh + 2] = [92, 89, 86]
        off = (r % 2) * sw // 2
        for c in range(-1, N // sw + 2):
            x = c * sw + off
            if 0 <= x < N: img[r * sh:min(N, (r + 1) * sh), x:x + 2] = [92, 89, 86]
    # weathered: darker water / salt staining in large soft blotches (owner photo snell-40); no granite band grid
    st = pnoise(N, 64, 1.0) + 0.6 * pnoise(N, 32, 1.0)
    img -= np.clip(st, 0, None)[..., None] * 26
    img += pnoise(N, 128, 6)[..., None]
    Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)).save(os.path.join(OUT, 'paving.png'))


def flower(d, box, petals, c_pet, c_mid, c_ring, rot=0.0):
    x0, y0, x1, y1 = box
    cx, cy, R = (x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2 - 6
    for k in range(petals):
        a = rot + 2 * math.pi * k / petals
        px, py = cx + math.cos(a) * R * 0.55, cy + math.sin(a) * R * 0.55
        r = R * 0.45
        d.ellipse([px - r, py - r, px + r, py + r], fill=c_pet, outline=(40, 30, 40, 255), width=3)
    d.ellipse([cx - R * 0.42, cy - R * 0.42, cx + R * 0.42, cy + R * 0.42], fill=c_ring, outline=(40, 30, 40, 255), width=3)
    d.ellipse([cx - R * 0.24, cy - R * 0.24, cx + R * 0.24, cy + R * 0.24], fill=c_mid)


def decal():
    W, H = 2048, 1024
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    R = REGIONS
    # --- green column with vertical "#LIKEAHUSKY" (letters rotated, reading top to bottom, as in the photos)
    x0, y0, x1, y1 = R['green']
    d.rectangle(R['green'], fill=(46, 196, 74, 255))
    txt = '#LIKEAHUSKY'
    f = ImageFont.truetype(FB, 58)
    tw = int(d.textlength(txt, font=f)) + 40
    t = Image.new('RGBA', (tw * 2, 90), (0, 0, 0, 0)); td = ImageDraw.Draw(t)
    sp = 0
    x = 10
    for ch in txt:   # letter-spaced
        td.text((x, 10), ch, font=f, fill=(18, 22, 20, 255)); x += d.textlength(ch, font=f) + 26
    t = t.crop((0, 0, int(x) + 10, 90))
    t = t.rotate(-90, expand=True)                       # top-to-bottom
    t = t.resize((t.width, int(620)))                     # spans ~T+1.0 .. T+5.1 of the 6.8 m column
    im.alpha_composite(t, (x0 + (x1 - x0) // 2 - t.width // 2, y0 + 1024 - 150 - t.height))
    # --- flowers (stylised discs, impression only)
    flower(d, R['flower0'], 10, (236, 104, 40, 255), (250, 200, 60, 255), (230, 60, 50, 255), 0.2)
    flower(d, R['flower1'], 8, (70, 120, 220, 255), (250, 214, 70, 255), (255, 160, 40, 255), 0.0)
    flower(d, R['flower2'], 7, (200, 60, 150, 255), (90, 40, 120, 255), (240, 120, 190, 255), 0.4)
    flower(d, R['flower3'], 9, (246, 150, 110, 255), (60, 170, 90, 255), (250, 210, 170, 255), 0.1)
    # --- boxwood / soil
    bx = R['boxwood']; bw, bh = bx[2] - bx[0], bx[3] - bx[1]
    g = np.zeros((bh, bw, 4), np.float32); g[..., 3] = 255
    n = noise(bh, bw, 6, 1) * 0.6 + noise(bh, bw, 2, 1) * 0.4
    g[..., 0] = 48 + 22 * n; g[..., 1] = 82 + 34 * n; g[..., 2] = 38 + 14 * n
    im.paste(Image.fromarray(np.clip(g, 0, 255).astype(np.uint8)), bx[:2])
    sx = R['soil']; sw_, sh_ = sx[2] - sx[0], sx[3] - sx[1]
    s = np.zeros((sh_, sw_, 4), np.float32); s[..., 3] = 255
    n = noise(sh_, sw_, 3, 1)
    s[..., 0] = 62 + 16 * n; s[..., 1] = 46 + 12 * n; s[..., 2] = 36 + 9 * n
    im.paste(Image.fromarray(np.clip(s, 0, 255).astype(np.uint8)), sx[:2])
    # --- blue phone tower: blue body, dark faceplate with keypad + speaker, light lens on top
    px0, py0, px1, py1 = R['phone']
    d.rectangle(R['phone'], fill=(20, 90, 200, 255))
    d.rectangle([px0, py0, px1, py0 + 60], fill=(120, 190, 255, 255))                  # light lens
    d.rectangle([px0 + 40, py0 + 150, px1 - 40, py0 + 330], fill=(30, 34, 40, 255))    # faceplate
    for r in range(4):
        for c in range(3):
            d.rectangle([px0 + 70 + c * 40, py0 + 230 + r * 22, px0 + 92 + c * 40, py0 + 246 + r * 22], fill=(170, 175, 180, 255))
    for k in range(5): d.line([px0 + 80, py0 + 170 + k * 8, px1 - 80, py0 + 170 + k * 8], fill=(90, 95, 100, 255), width=3)
    d.rectangle(R['blue'], fill=(20, 90, 200, 255))
    # --- red wall sign
    rx0, ry0, rx1, ry1 = R['redsign']
    d.rectangle(R['redsign'], fill=(196, 30, 46, 255))
    d.rectangle([rx0 + 14, ry0 + 14, rx1 - 14, ry1 - 14], outline=(245, 245, 245, 255), width=4)
    f2 = ImageFont.truetype(FB, 52)
    for k, line in enumerate(['First Floor', 'Classrooms', 'Entrance']):
        w = d.textlength(line, font=f2); d.text(((rx0 + rx1 - w) / 2, ry0 + 130 + k * 80), line, font=f2, fill=(250, 250, 250, 255))
    d.polygon([(rx0 + 60, ry0 + 75), (rx0 + 110, ry0 + 45), (rx0 + 110, ry0 + 105)], fill=(250, 250, 250, 255))   # arrow
    # --- door labels
    lx0, ly0, lx1, ly1 = R['label']
    st = np.zeros((ly1 - ly0, lx1 - lx0, 4), np.float32); st[..., 3] = 255
    st[..., :3] = 176 + (noise(ly1 - ly0, lx1 - lx0, 2, 1) * 6)[..., None]
    im.paste(Image.fromarray(np.clip(st, 0, 255).astype(np.uint8)), (lx0, ly0))
    f3 = ImageFont.truetype(FB, 40)
    line = 'Snell Library Classrooms  |  Lower Level'
    w = d.textlength(line, font=f3); d.text(((lx0 + lx1 - w) / 2, ly0 + 8), line, font=f3, fill=(34, 36, 40, 255))
    tx0, ty0, tx1, ty1 = R['transom']
    f4 = ImageFont.truetype(FB, 56)
    line = 'Snell Library Classrooms'
    w = d.textlength(line, font=f4); d.text(((tx0 + tx1 - w) / 2, ty0 + 8), line, font=f4, fill=(236, 238, 240, 255))
    wx0, wy0, wx1, wy1 = R['welcome']
    f5 = ImageFont.truetype(FB, 40)
    line = 'Welcome to Snell Library'
    w = d.textlength(line, font=f5); d.text(((wx0 + wx1 - w) / 2, wy0 + 8), line, font=f5, fill=(240, 240, 240, 255))
    # --- NO BICYCLE PARKING plate (white, black text, red ring)
    nx0, ny0, nx1, ny1 = R['nobike']
    d.rectangle(R['nobike'], fill=(244, 244, 242, 255), outline=(30, 30, 30, 255), width=6)
    d.ellipse([nx0 + 68, ny0 + 30, nx1 - 68, ny0 + 150], outline=(200, 30, 40, 255), width=12)
    d.line([nx0 + 88, ny0 + 135, nx1 - 88, ny0 + 45], fill=(200, 30, 40, 255), width=12)
    f6 = ImageFont.truetype(FB, 40)
    for k, line in enumerate(['NO', 'BICYCLE', 'PARKING']):
        w = d.textlength(line, font=f6); d.text(((nx0 + nx1 - w) / 2, ny0 + 175 + k * 62), line, font=f6, fill=(20, 20, 20, 255))
    d.rectangle(R['black'], fill=(24, 24, 26, 255))
    im.save(os.path.join(OUT, 'decal.png'))


if __name__ == '__main__':
    paving(); decal(); print('wrote', OUT)
