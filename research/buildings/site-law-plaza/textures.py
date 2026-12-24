"""Procedural textures for the School of Law plaza (stylised impressions of the artworks seen in the owner's photos;
no photo pixels are used). Writes research/buildings/site-law-plaza/tex/{atlas,paving}.png.
Atlas 2048 x 2048: row 0/1 = 512 px pattern cells, then three sign strips (2048 x 128) and a row of 128 px swatches."""
import math, os, random
from PIL import Image, ImageDraw, ImageFont, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'tex'); os.makedirs(OUT, exist_ok=True)
FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf'
FONTB = '/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf'
SANS = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'

CELLS = ['heart', 'arch', 'capsule', 'ball', 'U', 'ivy', 'clock', 'figure']
SIGNS = ['SCHOOL OF LAW', 'RUSSELL B STEARNS CENTER', 'JOHN A VOLPE HALL']
SWATCH = ['#e98ab8', '#a99ee0', '#a6d2ea', '#c4e6c2', '#f2d23c', '#d93b30', '#3aa8a0', '#141414', '#f4f4f0', '#2b55c8', '#f08a5d', '#1d6b45']

def cell_rect(name):
    i = CELLS.index(name); return ((i % 4) * 512, (i // 4) * 512, 512, 512)

def sign_rect(i):
    return (0, 1024 + i * 128, 2048, 128)

def swatch_rect(i):
    return (i * 128, 1408, 128, 128)

def wavy(d, x0, y0, w, h, bg, fg, n, amp, width, seed, vertical=False):
    d.rectangle([x0, y0, x0 + w - 1, y0 + h - 1], fill=bg)
    R = random.Random(seed)
    for k in range(n):
        base = (k + 0.5) / n
        ph, fr = R.random() * 6.28, 1.5 + R.random() * 2
        pts = []
        for s in range(0, 101):
            t = s / 100
            off = amp * math.sin(t * fr * 6.28 + ph) + amp * 0.4 * math.sin(t * 13 + ph * 2)
            if vertical: pts.append((x0 + (base + off) * w, y0 + t * h))
            else: pts.append((x0 + t * w, y0 + (base + off) * h))
        d.line(pts, fill=fg, width=width, joint='curve')

def blobs(d, x0, y0, w, h, bg, fg, n, rmin, rmax, seed, elong=1.0, ang=None):
    d.rectangle([x0, y0, x0 + w - 1, y0 + h - 1], fill=bg)
    R = random.Random(seed)
    for k in range(n):
        cx, cy = x0 + R.random() * w, y0 + R.random() * h
        r = rmin + R.random() * (rmax - rmin)
        a = ang if ang is not None else R.random() * 3.14
        pts = [(cx + math.cos(t) * r * elong * math.cos(a) - math.sin(t) * r * math.sin(a),
                cy + math.cos(t) * r * elong * math.sin(a) + math.sin(t) * r * math.cos(a)) for t in [i * 0.3 for i in range(22)]]
        d.polygon(pts, fill=fg)

def atlas():
    im = Image.new('RGB', (2048, 2048), '#808080'); d = ImageDraw.Draw(im)
    x, y, w, h = cell_rect('heart'); wavy(d, x, y, w, h, '#f3c934', '#2148b8', 7, 0.05, 20, 3)
    x, y, w, h = cell_rect('arch'); wavy(d, x, y, w, h, '#e0413a', '#2c4fb0', 6, 0.06, 26, 7, vertical=True)
    x, y, w, h = cell_rect('capsule'); blobs(d, x, y, w, h, '#f08a5d', '#1d6b45', 16, 22, 34, 11, elong=2.6)
    x, y, w, h = cell_rect('ball')
    d.rectangle([x, y, x + w, y + h], fill='#2350b5'); R = random.Random(5)
    for k in range(26):
        cx, cy = x + R.random() * w, y + 20 + R.random() * (h - 40)
        bw, bh, a = 40 + R.random() * 40, 16 + R.random() * 10, R.random() * 3.14
        pts = [(cx + px * math.cos(a) - py * math.sin(a), cy + px * math.sin(a) + py * math.cos(a)) for px, py in [(-bw, -bh), (bw, -bh), (bw, bh), (-bw, bh)]]
        d.polygon(pts, fill='#3fb39a', outline='#f4f4f0', width=4)
    x, y, w, h = cell_rect('U'); blobs(d, x, y, w, h, '#2b55c8', '#f5a623', 30, 14, 24, 21, elong=1.3)
    # ivy column: dark ground, overlapping ivy leaves, red "N" (Northeastern) once around
    x, y, w, h = cell_rect('ivy'); d.rectangle([x, y, x + w, y + h], fill='#16241c'); R = random.Random(9)
    for k in range(900):
        cx, cy, r = x + R.random() * w, y + R.random() * h, 9 + R.random() * 9
        g = R.choice(['#2f7d4a', '#3b9a5a', '#246b3c', '#4caf6a', '#1f5a35'])
        pts = [(cx + r * math.cos(t) * (1 + 0.35 * math.cos(3 * t)), cy + r * math.sin(t) * (1 + 0.35 * math.cos(3 * t))) for t in [i * 0.42 for i in range(15)]]
        d.polygon(pts, fill=g)
    f = ImageFont.truetype(SANS, 230)
    d.text((x + 150, y + 120), 'N', font=f, fill='#c8102e')
    x, y, w, h = cell_rect('clock')
    d.rectangle([x, y, x + w, y + h], fill='#1a1a1a'); d.ellipse([x + 16, y + 16, x + w - 16, y + h - 16], fill='#f2f0ea', outline='#1a1a1a', width=10)
    cx, cy = x + w / 2, y + h / 2
    for k in range(60):
        a = k * math.pi / 30; r0 = 200 if k % 5 else 180
        d.line([(cx + math.cos(a) * r0, cy + math.sin(a) * r0), (cx + math.cos(a) * 225, cy + math.sin(a) * 225)], fill='#1a1a1a', width=10 if k % 5 == 0 else 4)
    d.line([(cx, cy), (cx + 120 * math.cos(-1.1), cy + 120 * math.sin(-1.1))], fill='#1a1a1a', width=16)
    d.line([(cx, cy), (cx + 185 * math.cos(1.9), cy + 185 * math.sin(1.9))], fill='#1a1a1a', width=10)
    # painted crouching figure on the drum (stylised, dark blue-black on concrete)
    x, y, w, h = cell_rect('figure'); R = random.Random(2)
    d.rectangle([x, y, x + w, y + h], fill='#a9a59c')
    for k in range(400):
        px, py = x + R.random() * w, y + R.random() * h; c = 150 + R.randint(-20, 15)
        d.point((px, py), fill=(c, c - 3, c - 10))
    fig = [(150, 470), (150, 300), (190, 210), (250, 170), (300, 190), (330, 260), (360, 320), (380, 400), (370, 470)]
    d.polygon([(x + a, y + b) for a, b in fig], fill='#1d2333')
    d.ellipse([x + 210, y + 110, x + 300, y + 200], fill='#1d2333')
    for k in range(30):
        a0 = R.random() * 6.28; L = 30 + R.random() * 60
        sx, sy = x + 160 + R.random() * 200, y + 180 + R.random() * 270
        d.line([(sx, sy), (sx + L * math.cos(a0), sy + L * math.sin(a0))], fill='#d8dde8', width=3)
    # signs
    for i, (txt, bg, fg, font) in enumerate([(SIGNS[0], '#8f6256', '#2a1d18', FONTB), (SIGNS[1], '#d6cfbf', '#3a332b', FONT), (SIGNS[2], '#d6cfbf', '#3a332b', FONT)]):
        x, y, w, h = sign_rect(i); d.rectangle([x, y, x + w, y + h], fill=bg)
        f = ImageFont.truetype(font, 96)
        tw = d.textlength(txt, font=f); sc = min(1.0, (w - 80) / tw)
        f = ImageFont.truetype(font, int(96 * sc)); tw = d.textlength(txt, font=f)
        d.text((x + (w - tw) / 2, y + 14), txt, font=f, fill=fg)
    for i, c in enumerate(SWATCH):
        x, y, w, h = swatch_rect(i); d.rectangle([x, y, x + w - 1, y + h - 1], fill=c)
    im.resize((1024, 1024), Image.LANCZOS).save(os.path.join(OUT, 'atlas.png'))

def paving():
    """3 x 3 m of weathered plaza concrete (512 px): 1.5 m slabs with dark tooled joints, warm mid grey-beige,
    blotches, water / rust stains and hairline cracks. Darker than the photos because the game's sun lifts it ~+40."""
    R = random.Random(4)
    im = Image.new('RGB', (512, 512), (130, 123, 111)); d = ImageDraw.Draw(im)
    for k in range(320):
        cx, cy, r = R.random() * 512, R.random() * 512, 6 + R.random() * 46
        c = 128 + R.randint(-14, 12)
        d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(c + 1, c - 4, c - 12))
    for k in range(14):   # darker water / dirt stains
        cx, cy, r = R.random() * 512, R.random() * 512, 18 + R.random() * 60
        c = 104 + R.randint(-8, 8)
        d.ellipse([cx - r, cy - r * 0.6, cx + r, cy + r * 0.6], fill=(c, c - 4, c - 10))
    im = im.filter(ImageFilter.GaussianBlur(10)); d = ImageDraw.Draw(im)
    for k in range(9000):
        px, py = R.random() * 512, R.random() * 512; c = 126 + R.randint(-28, 24)
        d.point((px, py), fill=(c + 1, c - 4, c - 11))
    for k in range(10):   # hairline cracks
        x, y = R.random() * 512, R.random() * 512
        for j in range(R.randint(6, 16)):
            nx, ny = x + R.uniform(-14, 14), y + R.uniform(-14, 14)
            d.line([(x, y), (nx, ny)], fill=(78, 74, 68), width=1); x, y = nx, ny
    for i in range(3):    # slab joints every 1.5 m (256 px), sealant dark + light chamfer
        p = i * 256
        for q in (p - 1, p, p + 1):
            d.line([(q, 0), (q, 512)], fill=(62, 59, 54)); d.line([(0, q), (512, q)], fill=(62, 59, 54))
        d.line([(p + 2, 0), (p + 2, 512)], fill=(140, 134, 124)); d.line([(0, p + 2), (512, p + 2)], fill=(140, 134, 124))
    im.save(os.path.join(OUT, 'paving.png'))

if __name__ == '__main__':
    atlas(); paving(); print('textures ->', OUT)
