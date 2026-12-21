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

# ------------------------------------------------------------------ leaf atlas (QA pass): 4 x 4 tiles of 256 px, each tile
# wraps seamlessly (leaves drawn with +-S offsets). Tiles: 0 privet, 1 privet light, 2 rhodo dark, 3 rhodo mid, 4 juniper,
# 5 yew/box, 6 hosta, 7 ornamental grass, 8 maple green, 9 maple red, 10 ivy, 11 flowers, 12 sedum
import math
def leaves():
    RL = random.Random(77); T = 256; A = Image.new('RGB', (4 * T, 4 * T), (40, 60, 30))
    spec = [  # base, leaf colours, leaf length px, width ratio, count, kind
        ((49, 75, 36), [(98, 153, 67), (83, 135, 57), (119, 176, 78), (72, 119, 52)], 9, 0.5, 2600, 'leaf'),
        ((62, 86, 38), [(129, 175, 79), (115, 160, 69), (148, 192, 88), (100, 141, 60)], 9, 0.5, 2600, 'leaf'),
        ((22, 38, 24), [(44, 84, 50), (38, 72, 44), (58, 100, 62), (30, 60, 38)], 20, 0.42, 700, 'leaf'),
        ((30, 48, 28), [(62, 104, 58), (54, 92, 50), (76, 120, 68), (46, 80, 44)], 18, 0.42, 800, 'leaf'),
        ((26, 44, 38), [(56, 92, 76), (48, 82, 68), (70, 106, 88), (40, 70, 58)], 8, 0.22, 3400, 'needle'),
        ((28, 49, 36), [(57, 101, 67), (49, 88, 59), (72, 119, 80), (41, 75, 52)], 7, 0.55, 3000, 'leaf'),
        ((58, 84, 36), [(132, 170, 84), (118, 156, 72), (150, 184, 98), (100, 138, 60)], 30, 0.6, 260, 'leaf'),
        ((86, 92, 50), [(160, 160, 104), (140, 146, 88), (176, 172, 118), (118, 128, 70)], 26, 0.12, 1500, 'needle'),
        ((36, 58, 26), [(78, 124, 52), (68, 110, 44), (96, 144, 62), (58, 96, 38)], 14, 0.9, 900, 'leaf'),
        ((52, 18, 18), [(132, 40, 36), (112, 32, 30), (150, 56, 46), (96, 28, 28)], 14, 0.9, 900, 'leaf'),
        ((22, 40, 20), [(52, 92, 42), (44, 80, 36), (66, 106, 52), (36, 66, 30)], 16, 0.8, 900, 'leaf'),
        ((40, 66, 30), [(80, 124, 54), (70, 110, 48), (138, 96, 176), (226, 220, 236), (206, 84, 118), (92, 136, 60)], 10, 0.7, 1600, 'leaf'),
        ((88, 98, 44), [(128, 144, 70), (150, 136, 78), (118, 134, 60), (160, 150, 90)], 7, 0.8, 2600, 'leaf'),
    ]
    for k, (base, cols, L, wr, n, kind) in enumerate(spec):
        tile = Image.new('RGB', (T, T), base); d = ImageDraw.Draw(tile)
        for _ in range(n):
            x, y = RL.uniform(0, T), RL.uniform(0, T); a = RL.uniform(0, math.pi)
            l = L * RL.uniform(0.7, 1.3); w = max(1.2, l * wr)
            c = RL.choice(cols); v = RL.randint(-10, 10); c = tuple(max(0, min(255, q + v)) for q in c)
            ca, sa = math.cos(a), math.sin(a)
            pts = [(-l / 2, 0), (0, w / 2), (l / 2, 0), (0, -w / 2)]
            for ox in (-T, 0, T):
                for oy in (-T, 0, T):
                    q = [(x + ox + px * ca - py * sa, y + oy + px * sa + py * ca) for (px, py) in pts]
                    if all(qq[0] < 0 or qq[0] > T for qq in q) and False: continue
                    if kind == 'needle': d.line([q[0], q[2]], fill=c, width=max(1, int(w)))
                    else: d.polygon(q, fill=c)
        # dark gaps between leaf clumps + top-light speckle
        for _ in range(26):
            x, y, r = RL.uniform(0, T), RL.uniform(0, T), RL.uniform(2, 5)
            for ox in (-T, 0, T):
                for oy in (-T, 0, T): d.ellipse([x + ox - r, y + oy - r * 0.6, x + ox + r, y + oy + r * 0.6], fill=tuple(int(q * 0.9) for q in base))
        A.paste(tile.filter(ImageFilter.GaussianBlur(0.5)), ((k % 4) * T, (k // 4) * T))
    A.save(os.path.join(OUT, 'leaf.jpg'), quality=86); print('leaf atlas', len(spec))
leaves()

# ------------------------------------------------------------------ curryrear pass: lawn (big lawn, island, fenced bed)
def lawn():
    RG = random.Random(4242); S = 512
    im = Image.new('RGB', (S, S), (88, 116, 58)); px = im.load()
    for y in range(S):
        for x in range(S):
            v = RG.randint(-16, 16); px[x, y] = (max(0, min(255, 88 + v)), max(0, min(255, 116 + v + RG.randint(-6, 6))), max(0, min(255, 58 + v // 2)))
    d = ImageDraw.Draw(im)
    for _ in range(2600):   # blades / clumps, lighter and darker
        x, y = RG.randrange(S), RG.randrange(S); l = RG.uniform(2, 6); c = RG.choice([(70, 98, 46), (112, 138, 70), (128, 140, 78), (60, 86, 40)])
        d.line([(x, y), (x + RG.uniform(-1.5, 1.5), y - l)], fill=c, width=1)
    for _ in range(40):     # soft patches
        x, y, r = RG.randrange(S), RG.randrange(S), RG.randint(12, 40)
        d.ellipse([x - r, y - r, x + r, y + r], outline=None, fill=(RG.randint(80, 104), RG.randint(108, 128), RG.randint(52, 66)))
    im = im.filter(ImageFilter.GaussianBlur(0.9))
    # re-noise lightly on top so the patches don't read as discs
    px = im.load()
    for _ in range(30000):
        x, y = RG.randrange(S), RG.randrange(S); v = RG.randint(-12, 12); p = px[x, y]
        px[x, y] = tuple(max(0, min(255, q + v)) for q in p)
    # wrap seam: blend edges (tile-safe enough at 4 m)
    im.save(os.path.join(OUT, 'lawn.png')); print('lawn')
lawn()
