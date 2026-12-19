# Procedural, stylised impression of the Latinx Student Cultural Center mural (broad colour fields only;
# NOT a reproduction of the artwork) + the entrance sign, painted into one 2048x1024 atlas.
# usage: python3 -I mural.py out.jpg
# Atlas (64 px/m, origin top-left; facade coords s = metres from the LEFT end seen from outside, y = metres up):
#   W  (Forsyth St, s 0 = NW corner .. 21.56 = SW corner of the low wing)  x 0..1380,   y 0..518   (y 0..8.1 m)
#   N  (s 0 = NE corner .. 9.19 = NW corner)                                x 1390..1978, y 0..518
#   S  low wing (s 0 = SW corner .. 6.76)                                   x 0..433,    y 540..850 (y 0..4.85 m)
#   SU upper S wall above the low roof (s 0 = W .. 7.26), y 4.0..8.1 m      x 450..915,  y 540..802
#   plain patch (reveals, parapet backs)                                    x 930..1030, y 540..640
#   sign face (0.95 x 0.67 m at 400 px/m)                                   x 1060..1440, y 540..808
import sys, math
import numpy as np, cv2

OUT = sys.argv[1] if len(sys.argv) > 1 else 'mural.jpg'
W, H, PPM = 2048, 1024, 64
img = np.zeros((H, W, 3), np.uint8); img[:] = (170, 140, 110)
rng = np.random.default_rng(104)

def bgr(h): h = h.lstrip('#'); return (int(h[4:6], 16), int(h[2:4], 16), int(h[0:2], 16))

class Reg:
    def __init__(s, x0, y0, w_m, y_lo, y_hi, ppm=PPM):
        s.x0, s.y0, s.w, s.ylo, s.yhi, s.ppm = x0, y0, w_m, y_lo, y_hi, ppm
        s.wp, s.hp = int(round(w_m * ppm)), int(round((y_hi - y_lo) * ppm))
    def p(s, u, y): return (int(round(s.x0 + u * s.ppm)), int(round(s.y0 + (s.yhi - y) * s.ppm)))
    def r(s, m): return max(1, int(round(m * s.ppm)))
    def clip(s):
        return img[s.y0:s.y0 + s.hp, s.x0:s.x0 + s.wp]

def rect(R, u0, u1, y0, y1, c): cv2.rectangle(img, R.p(u0, y1), R.p(u1, y0), bgr(c), -1)
def ell(R, u, y, ru, ry, c, ang=0, th=-1): cv2.ellipse(img, R.p(u, y), (R.r(ru), R.r(ry)), ang, 0, 360, bgr(c), th if th < 0 else R.r(th), cv2.LINE_AA)
def poly(R, pts, c): cv2.fillPoly(img, [np.array([R.p(u, y) for u, y in pts], np.int32)], bgr(c), cv2.LINE_AA)
def line(R, pts, c, w): cv2.polylines(img, [np.array([R.p(u, y) for u, y in pts], np.int32)], False, bgr(c), R.r(w), cv2.LINE_AA)
def grad(R, u0, u1, y0, y1, c0, c1):
    """vertical gradient c0 (bottom) -> c1 (top)"""
    a, b = R.p(u0, y1), R.p(u1, y0)
    h = b[1] - a[1]
    for k in range(h):
        t = k / max(1, h - 1)
        c = tuple(int(bgr(c1)[i] * (1 - t) + bgr(c0)[i] * t) for i in range(3))
        img[a[1] + k, a[0]:b[0]] = c

def flag(R, u, y, w, h, kind):
    """small painted flags (simplified stripes)"""
    F = {'co': ['#f4d03f', '#1f3f9a', '#c8282e'], 'cr': ['#1f3f9a', '#f2f2f2', '#c8282e', '#f2f2f2', '#1f3f9a'],
         'cu': ['#1f3f9a', '#f2f2f2', '#1f3f9a', '#f2f2f2', '#1f3f9a'], 'ec': ['#f4d03f', '#1f3f9a', '#c8282e'],
         'sv': ['#1f4fb0', '#f2f2f2', '#1f4fb0'], 'mx': ['#1e7a3a', '#f2f2f2', '#c8282e'], 'pr': ['#c8282e', '#f2f2f2', '#c8282e', '#f2f2f2', '#c8282e'],
         'do': ['#1f3f9a', '#f2f2f2', '#c8282e'], 'ni': ['#2f6fc8', '#f2f2f2', '#2f6fc8'], 'ca': ['#d42a2a', '#f2f2f2', '#d42a2a'],
         'br': ['#1f9a45', '#f4d03f', '#1f9a45'], 'cl': ['#f2f2f2', '#d42a2a'], 'us': ['#b22234', '#f2f2f2', '#b22234', '#f2f2f2', '#b22234']}[kind]
    vertical = kind in ('mx', 'ca')
    n = len(F)
    for i, c in enumerate(F):
        if vertical: rect(R, u + w * i / n, u + w * (i + 1) / n, y, y + h, c)
        else: rect(R, u, u + w, y + h * (n - 1 - i) / n, y + h * (n - i) / n, c)
    if kind in ('cu', 'pr', 'cl', 'us', 'do'): poly(R, [(u, y), (u, y + h), (u + w * 0.38, y + h / 2)] if kind != 'us' else [(u, y + h / 2), (u, y + h), (u + w * 0.4, y + h), (u + w * 0.4, y + h / 2)], '#1f3f9a')
    if kind == 'br': ell(R, u + w / 2, y + h / 2, h * 0.25, h * 0.25, '#1f3f9a')

def waves(R, u0, u1, ytop):
    rect(R, u0, u1, 0.0, ytop, '#2a62bd')
    u = u0
    while u < u1:
        r = 0.18 + 0.12 * rng.random()
        ell(R, u, ytop * (0.35 + 0.5 * rng.random()), r, r * 0.8, '#7fb8ec', th=0.04)
        ell(R, u + 0.15, ytop * (0.2 + 0.4 * rng.random()), r * 0.6, r * 0.5, '#1d4c9c', th=0.05)
        u += 0.35 + 0.2 * rng.random()

def figure(R, u, y0, h, body, head='#9a6a4a', hair='#2a1d18'):
    """simple standing figure silhouette (broad paint shapes)"""
    poly(R, [(u - h * 0.16, y0), (u + h * 0.16, y0), (u + h * 0.11, y0 + h * 0.75), (u - h * 0.11, y0 + h * 0.75)], body)
    ell(R, u, y0 + h * 0.86, h * 0.075, h * 0.095, head); ell(R, u, y0 + h * 0.92, h * 0.08, h * 0.05, hair)

# ---------------------------------------------------------------- W facade (Forsyth St)
RW = Reg(0, 0, 21.56, 0.0, 8.1)
grad(RW, 0, 21.56, 0, 8.1, '#8fc7e8', '#2f78c4')              # sky background
grad(RW, 1.4, 6.2, 0.9, 6.6, '#f1eba8', '#c9dc63')             # pale yellow-green field around the 3-light group
ell(RW, 0.4, 6.2, 2.0, 2.0, '#3f9a3c'); ell(RW, 0.9, 5.2, 1.2, 1.4, '#58b545')   # tree canopy wrapping the NW corner
for k in range(14): ell(RW, 0.2 + 1.6 * rng.random(), 4.5 + 3.2 * rng.random(), 0.09, 0.11, rng.choice(['#e0472f', '#f2c43a', '#e57a2a', '#b8383a']))
poly(RW, [(0, 0.8), (0.55, 0.8), (0.35, 4.0), (0, 4.4)], '#6b4029')                # trunk edge at the corner
# flag ribbon arcing over the 3-light group
for i, k in enumerate(['co', 'cr', 'cu', 'do', 'ec', 'sv']):
    flag(RW, 1.9 + i * 0.78, 7.3 - 0.06 * (i - 2.5) ** 2, 0.75, 0.45, k)
# dancing couple (red dress, white shirt)
poly(RW, [(4.8, 1.1), (8.6, 1.1), (7.4, 4.2), (6.5, 5.6), (5.9, 4.2)], '#c8302a')     # red skirt
poly(RW, [(5.2, 1.1), (6.2, 1.1), (6.4, 2.6)], '#f08a2a'); poly(RW, [(7.6, 1.1), (8.3, 1.1), (7.2, 2.9)], '#f2c43a')
poly(RW, [(4.6, 3.6), (6.4, 3.4), (6.6, 4.7), (4.4, 4.9)], '#9b7fd0')              # lavender scarf swirl
figure(RW, 6.7, 4.4, 3.0, '#c0302e'); figure(RW, 7.9, 4.6, 2.7, '#dfe3ea')
line(RW, [(6.6, 6.4), (6.1, 7.4), (5.9, 7.8)], '#9a6a4a', 0.12); line(RW, [(8.0, 6.6), (8.5, 7.3), (8.7, 7.6)], '#9a6a4a', 0.12)
for i, k in enumerate(['do', 'ni', 'mx']): flag(RW, 8.0 + i * 0.75, 6.0 - 0.35 * i, 0.7, 0.42, k)
# painted portal (no real door)
rect(RW, 6.85, 8.35, 0.35, 3.55, '#e8b030'); rect(RW, 7.05, 8.15, 0.45, 3.2, '#3db6c2'); rect(RW, 7.05, 8.15, 0.45, 1.4, '#e6c84a')
ell(RW, 7.6, 3.4, 0.55, 0.18, '#c8302a')
# painted brick "school house" around the 6-light group with lettered roof boards
rect(RW, 8.9, 16.4, 0.9, 7.75, '#b47a58')
for yy in np.arange(1.0, 7.7, 0.25): line(RW, [(8.9, yy), (16.4, yy)], '#a96f48', 0.02)
rect(RW, 9.1, 16.2, 7.15, 7.75, '#c2804f'); rect(RW, 9.4, 12.5, 7.25, 7.65, '#4d8fd0'); rect(RW, 12.9, 15.9, 7.25, 7.65, '#4d8fd0')
for (a, b) in [(9.6, 12.3), (13.1, 15.7)]:
    for yy in (7.52, 7.37): line(RW, [(a, yy), (b, yy)], '#dfe8f2', 0.05)
rect(RW, 12.55, 12.85, 4.0, 7.8, '#e8c060')
rect(RW, 9.2, 16.1, 3.7, 4.65, '#b77a4e')                                         # painted spandrel / steps
# monarch butterfly wings sweeping onto the low wing
poly(RW, [(13.2, 4.2), (15.8, 5.6), (17.6, 5.2), (16.6, 4.1)], '#e0602a'); poly(RW, [(17.2, 3.9), (19.6, 4.7), (21.2, 4.0), (19.2, 3.2)], '#e0602a')
for (a, b) in [((13.4, 4.3), (17.4, 5.1)), ((17.4, 3.9), (21.0, 4.0)), ((14.6, 4.6), (16.8, 4.3)), ((18.4, 4.2), (20.2, 3.6))]: line(RW, [a, b], '#2a1d18', 0.05)
figure(RW, 18.0, 1.2, 2.6, '#e8b030', head='#b07a52')
rect(RW, 19.6, 21.56, 1.0, 3.4, '#e9a64a'); poly(RW, [(19.4, 3.4), (20.6, 4.1), (21.56, 3.5), (21.56, 3.4)], '#c06a3a')   # painted house
for i, k in enumerate(['pr', 'us', 'cl', 'do', 'mx']): flag(RW, 15.2 + i * 1.15, 0.9 + 0.25 * (i % 2), 0.85, 0.5, k)
waves(RW, 9.0, 21.56, 1.05)
# earth band with roots and children on the north part
rect(RW, 0, 9.0, 0, 0.9, '#6a4630')
for k in range(18): line(RW, [(9 * rng.random(), 0.9), (9 * rng.random(), 0.1)], '#4a2e1e', 0.05)
ell(RW, 0.7, 0.6, 1.0, 0.45, '#2f6fc8'); figure(RW, 0.8, 0.5, 1.6, '#c8302a', head='#e0b48a', hair='#c08a3a')

# ---------------------------------------------------------------- N facade (parking / World Series Way side)
RN = Reg(1390, 0, 9.19, 0.0, 8.1)
grad(RN, 0, 9.19, 0, 8.1, '#e6e9ec', '#3b88cc')
grad(RN, 0, 3.6, 0.9, 5.0, '#d9dde2', '#c9d2da')
poly(RN, [(0.7, 1.2), (2.9, 1.2), (3.1, 6.6), (2.2, 7.7), (1.2, 7.7), (0.6, 6.4)], '#b9605a')   # large red figure (faded)
ell(RN, 1.85, 6.9, 0.6, 0.7, '#a8504a'); ell(RN, 1.85, 5.2, 0.55, 0.55, '#c9a04a')
for i, k in enumerate(['br', 'ca', 'cl']): flag(RN, 1.3 + i * 0.85, 4.05 + 0.12 * i, 0.8, 0.5, k)
ell(RN, 3.6, 2.4, 0.32, 0.55, '#58b06a'); ell(RN, 3.6, 2.4, 0.18, 0.3, '#e8c84a')                # green mask
ell(RN, 7.6, 6.1, 2.7, 2.2, '#3f9a3c'); ell(RN, 7.1, 6.6, 1.6, 1.3, '#5cb848'); ell(RN, 8.6, 5.4, 1.2, 1.2, '#2f8a34')
for k in range(22): ell(RN, 5.2 + 4.0 * rng.random(), 4.4 + 3.4 * rng.random(), 0.09, 0.11, rng.choice(['#e0472f', '#f2c43a', '#e57a2a', '#b8383a']))
poly(RN, [(7.4, 0.8), (8.8, 0.8), (8.5, 4.3), (7.75, 4.3)], '#6b4029')                           # trunk
line(RN, [(8.1, 3.6), (6.6, 5.1)], '#6b4029', 0.18); line(RN, [(8.3, 3.8), (9.19, 5.0)], '#6b4029', 0.16)
ell(RN, 6.8, 3.0, 0.32, 0.42, '#c8302a')                                                           # heart
ell(RN, 9.0, 2.4, 0.3, 0.25, '#8a5ac8')
rect(RN, 0, 9.19, 0, 0.9, '#6a4630')
for k in range(14): line(RN, [(9.19 * rng.random(), 0.9), (9.19 * rng.random(), 0.1)], '#4a2e1e', 0.05)
ell(RN, 8.2, 0.55, 1.4, 0.5, '#2f6fc8'); ell(RN, 8.2, 0.55, 1.2, 0.38, '#58b06a')
figure(RN, 7.0, 0.5, 1.5, '#3f6fc8', head='#9a6a4a'); figure(RN, 7.9, 0.6, 1.4, '#7a5ab8', head='#9a6a4a')

# ---------------------------------------------------------------- S face of the low wing (entrance)
RS = Reg(0, 540, 6.76, 0.0, 4.85)
grad(RS, 0, 6.76, 0, 4.85, '#7fd0d0', '#e9a3c4')
rect(RS, 4.4, 6.76, 0, 4.85, '#5cc4c8')
for k, (r, c) in enumerate([(2.3, '#2a5fc0'), (1.9, '#46a2e0'), (1.5, '#1d4c9c'), (1.1, '#6cc4ee'), (0.75, '#2a5fc0')]):
    ell(RS, 2.4, 2.1, r, r * 0.85, c)
for i, c in enumerate(['#d42a2a', '#f08a2a', '#f4d03f', '#3aa04a', '#2f6fc8', '#7a4ab0']):
    line(RS, [(0.4, 0.5 + i * 0.12), (2.2, 1.0 + i * 0.12), (3.4, 1.5 + i * 0.12)], c, 0.12)
ell(RS, 3.0, 1.9, 0.55, 0.55, '#e8b030'); ell(RS, 2.9, 1.95, 0.3, 0.42, '#b07a2a')                 # globe
for k in range(8):
    a = k * math.pi / 4
    poly(RS, [(5.6, 2.3), (5.6 + 1.0 * math.cos(a + 0.2), 2.3 + 1.0 * math.sin(a + 0.2)), (5.6 + 1.0 * math.cos(a - 0.2), 2.3 + 1.0 * math.sin(a - 0.2))], '#1d3a7a')
ell(RS, 5.6, 2.3, 0.4, 0.4, '#c8302a'); ell(RS, 5.6, 2.3, 0.18, 0.18, '#f2f2f2')
line(RS, [(4.3, 3.0), (6.7, 3.6)], '#c8302a', 0.06); line(RS, [(4.3, 1.4), (6.7, 0.9)], '#c8302a', 0.06)
waves(RS, 0, 4.0, 0.55)

# ---------------------------------------------------------------- upper S wall (above the low roof)
RU = Reg(450, 540, 7.26, 4.0, 8.1)
grad(RU, 0, 7.26, 4.0, 8.1, '#9fd4ea', '#2f7fc8')
poly(RU, [(0, 4.0), (0, 5.6), (1.4, 7.3), (2.6, 5.9), (3.6, 7.0), (5.0, 5.4), (6.0, 6.4), (7.26, 5.2), (7.26, 4.0)], '#3c9a4a')
poly(RU, [(0.6, 4.0), (1.4, 6.6), (2.2, 4.0)], '#5cba52'); poly(RU, [(3.0, 4.0), (3.6, 6.3), (4.4, 4.0)], '#5cba52')
for k in range(10): ell(RU, 7.2 * rng.random(), 4.2 + 1.2 * rng.random(), 0.25, 0.12, '#e8d070')

# ---------------------------------------------------------------- plain patch (mixed mural paint)
cv2.rectangle(img, (930, 540), (1030, 640), bgr('#6f8fae'), -1)

# ---------------------------------------------------------------- brick coursing + paint texture over all mural regions
for R in (RW, RN, RS, RU):
    c = R.clip().astype(np.float32)
    hh, ww = c.shape[:2]
    yy, xx = np.mgrid[0:hh, 0:ww]
    ch = 0.0775 * R.ppm; bw = 0.205 * R.ppm
    row = (yy / ch).astype(int); off = np.where(row % 2 == 1, bw / 2, 0)
    mort = ((yy % ch) < 1.0) | (((xx + off) % bw) < 1.0)
    tone = rng.normal(1.0, 0.04, (row.max() + 2, int(ww / bw) + 3))
    f = tone[row, ((xx + off) / bw).astype(int)]
    f = np.where(mort, 0.86, f) * rng.normal(1.0, 0.015, (hh, ww))
    c *= f[..., None]
    img[R.y0:R.y0 + hh, R.x0:R.x0 + ww] = np.clip(c, 0, 255).astype(np.uint8)

# ---------------------------------------------------------------- sign: red panel, white border, white serif text
SX, SY, SW_, SH = 1060, 540, 380, 268
cv2.rectangle(img, (SX, SY), (SX + SW_, SY + SH), bgr('#b3202c'), -1)
cv2.rectangle(img, (SX + 10, SY + 10), (SX + SW_ - 10, SY + SH - 10), (245, 245, 245), 3, cv2.LINE_AA)
def txt(t, y, sc, th):
    (tw, _), _ = cv2.getTextSize(t, cv2.FONT_HERSHEY_TRIPLEX, sc, th)
    cv2.putText(img, t, (SX + 26, SY + y), cv2.FONT_HERSHEY_TRIPLEX, sc, (245, 245, 245), th, cv2.LINE_AA)
txt('Northeastern', 66, 1.15, 2); txt('University', 112, 1.15, 2)
cv2.line(img, (SX + 26, SY + 134), (SX + SW_ - 26, SY + 134), (245, 245, 245), 2, cv2.LINE_AA)
txt('Latinx Student', 178, 0.85, 1); txt('Cultural Center', 218, 0.85, 1)

cv2.imwrite(OUT, img, [cv2.IMWRITE_JPEG_QUALITY, 88])
print('wrote', OUT, img.shape)
