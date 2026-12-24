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

# Layout (round 2, 2026-12-23): every field below is placed from METRIC FRONT VIEWS rectified with the solved poses of
# the Commons photo (W, N: match/commons-wn-pose.json) and Mapillary 4277297075654235 (S, upper S: match/south-pose.json);
# colours read off those views. Shapes are hand-drawn paint fields (no photo pixels).
def arc_band(R, cu, cy, r0, r1, a0, a1, c, n=40):
    """filled annulus sector (degrees, 0 = +s, 90 = up)"""
    pts = [(cu + r1 * math.cos(math.radians(a0 + (a1 - a0) * k / n)), cy + r1 * math.sin(math.radians(a0 + (a1 - a0) * k / n))) for k in range(n + 1)]
    pts += [(cu + r0 * math.cos(math.radians(a1 - (a1 - a0) * k / n)), cy + r0 * math.sin(math.radians(a1 - (a1 - a0) * k / n))) for k in range(n + 1)]
    poly(R, pts, c)

def fruits(R, u0, u1, y0, y1, n):
    for k in range(n): ell(R, u0 + (u1 - u0) * rng.random(), y0 + (y1 - y0) * rng.random(), 0.1, 0.12, rng.choice(['#e0472f', '#f2c43a', '#e57a2a', '#b8383a', '#8a5ac8']))

# ---------------------------------------------------------------- W facade (Forsyth St), s 0 = NW corner
RW = Reg(0, 0, 21.56, 0.0, 8.1)
grad(RW, 0, 21.56, 0, 8.1, '#8cc6ea', '#2f7fcf')                                   # sky
rect(RW, 0, 2.3, 1.0, 3.2, '#cfe2ee')                                                # pale wall under the canopy
# tree of life wrapping the NW corner: canopy s 0-2.3 y 3.2-8.1, trunk on the corner, roots
ell(RW, 0.9, 5.7, 1.5, 2.5, '#3f9a3c'); ell(RW, 1.3, 6.6, 1.0, 1.3, '#5cb848'); ell(RW, 0.4, 4.4, 0.9, 1.1, '#2f8a34')
fruits(RW, 0.1, 2.2, 3.6, 7.8, 16)
poly(RW, [(0, 0.5), (0.95, 0.5), (0.6, 2.6), (0.45, 4.6), (0, 4.9)], '#7a4a2e')
line(RW, [(0.5, 3.4), (1.4, 4.4), (2.0, 4.6)], '#7a4a2e', 0.14)
poly(RW, [(1.2, 2.0), (1.8, 2.0), (1.7, 2.8), (1.3, 2.8)], '#4048c0')                 # blue beetle
# flag arc over the 3-light group (Colombia, Costa Rica, Cuba, Dom. Rep., Ecuador, El Salvador)
for i, k in enumerate(['co', 'cr', 'cu', 'do', 'ec', 'sv']):
    flag(RW, 1.8 + i * 0.95, 7.2 + 0.25 * math.sin(math.pi * (i + 0.5) / 6), 0.9, 0.55, k)
# dancing couple: lavender swirl, huge red / orange / yellow skirt sweeping down to the portal
poly(RW, [(2.6, 4.0), (4.6, 4.6), (5.6, 5.1), (5.4, 4.0), (3.2, 3.6)], '#9b8ad8')
line(RW, [(2.9, 4.2), (5.2, 4.8)], '#f2f2f2', 0.06); line(RW, [(3.0, 3.9), (5.2, 4.3)], '#f2f2f2', 0.05)
poly(RW, [(2.7, 3.4), (4.4, 3.9), (5.6, 4.6), (6.8, 4.6), (7.4, 3.2), (7.0, 1.0), (6.2, 0.5), (5.4, 1.6), (4.0, 2.8)], '#d8392a')
poly(RW, [(2.7, 3.4), (4.0, 3.6), (5.2, 3.0), (4.6, 2.4), (3.4, 2.7)], '#f08a2a')
poly(RW, [(5.4, 1.6), (6.2, 0.5), (6.6, 0.9), (6.0, 2.2)], '#f2c43a')
poly(RW, [(5.3, 4.6), (6.3, 4.6), (6.4, 6.9), (5.5, 7.0)], '#b8302a')                 # woman: blouse
ell(RW, 5.9, 7.25, 0.35, 0.42, '#9a6a4a'); ell(RW, 5.75, 7.0, 0.38, 0.55, '#2a1d18')
poly(RW, [(6.4, 4.5), (7.6, 4.5), (7.7, 6.9), (6.5, 6.9)], '#cdd2dc')                 # man: white shirt
ell(RW, 7.1, 7.2, 0.32, 0.4, '#8a5a3a'); ell(RW, 7.1, 7.45, 0.33, 0.2, '#2a1d18')
line(RW, [(5.6, 6.8), (5.4, 7.7), (5.5, 8.0)], '#9a6a4a', 0.16); line(RW, [(7.6, 6.6), (8.1, 7.3), (8.4, 7.6)], '#cdd2dc', 0.2)
# dove / cloud and flags (Honduras, Mexico, Nicaragua) toward the house
poly(RW, [(7.2, 3.0), (8.8, 3.4), (9.4, 4.4), (8.6, 5.0), (7.6, 4.4)], '#a9d6ee'); ell(RW, 8.3, 4.0, 0.6, 0.4, '#eef4f8')
# painted portal (not a door) with a seated figure in yellow below
rect(RW, 6.9, 8.1, 0.3, 3.0, '#e8a030'); rect(RW, 7.1, 7.9, 0.5, 2.6, '#46b8c8'); rect(RW, 7.1, 7.9, 0.5, 1.3, '#9fd8e0')
rect(RW, 6.85, 8.15, 2.6, 3.1, '#c8302a'); ell(RW, 7.5, 2.85, 0.3, 0.15, '#f2c43a')
ell(RW, 7.8, 0.7, 0.55, 0.6, '#e8b830'); ell(RW, 7.8, 1.45, 0.35, 0.15, '#7a4a2e')
# painted brick "school house" s 9.0-15.9 with two lettered roof boards
rect(RW, 9.0, 15.9, 0.6, 7.3, '#b98454')
for yy in np.arange(0.8, 7.2, 0.25): line(RW, [(9.0, yy), (15.9, yy)], '#a8744a', 0.02)
line(RW, [(9.0, 0.6), (9.0, 7.3), (15.9, 7.3), (15.9, 0.6)], '#6a4028', 0.06)
poly(RW, [(10.0, 7.15), (12.45, 7.15), (12.45, 8.05), (10.4, 8.05)], '#d6aa6a'); poly(RW, [(12.65, 7.15), (14.9, 7.15), (14.5, 8.05), (12.65, 8.05)], '#d6aa6a')
for (a_, b_) in [(10.4, 12.2), (12.9, 14.5)]:
    for yy in (7.85, 7.6, 7.38): line(RW, [(a_, yy), (b_, yy)], '#6a4028', 0.05)
rect(RW, 9.0, 15.9, 3.6, 4.7, '#c89060')                                               # mid band between the window rows
for i, k in enumerate(['ni', 'mx', 'ni']): flag(RW, 9.2 + i * 1.05, 3.75 + 0.15 * i, 1.0, 0.55, k)   # Honduras / Mexico / Nicaragua on the mid band
# monarch butterfly over the house, angel woman with wings at the 2-storey end, low wing tan wall
rect(RW, 15.9, 21.56, 0, 4.85, '#d89a5a')
poly(RW, [(12.6, 3.6), (14.2, 4.9), (16.4, 5.1), (16.8, 4.0), (15.0, 3.3)], '#c8502a')
poly(RW, [(17.2, 4.0), (19.4, 4.8), (21.3, 4.6), (20.6, 3.6), (18.4, 3.3)], '#d8602a')
for (p_, q_) in [((12.8, 3.7), (16.6, 4.6)), ((14.0, 4.6), (16.2, 3.6)), ((17.4, 4.0), (21.1, 4.4)), ((18.6, 3.4), (20.4, 4.6))]: line(RW, [p_, q_], '#2a1d18', 0.06)
for k in range(12): ell(RW, 13.0 + 8.0 * rng.random(), 3.5 + 1.2 * rng.random(), 0.06, 0.06, '#f2f2f2')
poly(RW, [(16.4, 0.8), (18.4, 0.8), (18.0, 3.6), (16.8, 3.6)], '#3fa0b0'); ell(RW, 17.4, 4.2, 0.4, 0.5, '#9a6a4a')
ell(RW, 17.4, 2.6, 0.5, 0.35, '#e8b830')
for i, k in enumerate(['do', 'pr', 'us', 'cu']): flag(RW, 16.9 + i * 1.0, 0.3 + 0.35 * i, 0.95, 0.55, k)
waves(RW, 9.0, 21.56, 1.0)
# earth band with roots under the tree, children on a blue / green mat
rect(RW, 0, 9.0, 0, 0.6, '#7a4a2e')
for k in range(18): line(RW, [(9 * rng.random(), 0.6), (9 * rng.random(), 0.05)], '#4a2e1e', 0.05)
ell(RW, 1.3, 0.55, 1.3, 0.5, '#2f6fc8'); ell(RW, 1.3, 0.55, 1.05, 0.36, '#58b06a')
figure(RW, 1.6, 0.3, 1.3, '#c8302a', head='#e0b48a', hair='#c08a3a'); figure(RW, 0.6, 0.4, 1.2, '#3f6fc8')

# ---------------------------------------------------------------- N facade (parking side), s 0 = NE corner
RN = Reg(1390, 0, 9.19, 0.0, 8.1)
grad(RN, 0, 9.19, 0, 8.1, '#cdd8e2', '#3b88cc')
rect(RN, 0, 4.2, 1.0, 6.0, '#d6dde6')
# dancer in a feather headdress, s 0.4-4.2 (tan body, grey / white headdress, red face paint)
poly(RN, [(1.4, 0.8), (2.4, 0.8), (2.9, 3.2), (3.4, 4.0), (2.9, 5.6), (1.2, 5.6), (0.9, 4.2), (0.4, 4.0), (1.0, 3.2)], '#b07a6a')
poly(RN, [(1.0, 5.2), (3.6, 5.2), (4.0, 7.2), (2.4, 8.0), (0.9, 7.4)], '#c9c3c0')
ell(RN, 2.4, 5.6, 0.6, 0.55, '#c86040'); ell(RN, 2.4, 5.6, 0.3, 0.3, '#e0a040')
for k in range(9): ell(RN, 1.2 + 2.6 * rng.random(), 6.0 + 1.8 * rng.random(), 0.12, 0.25, rng.choice(['#3a6ac0', '#3a9a4a', '#e8d070']))
line(RN, [(1.0, 4.2), (0.3, 4.4), (0.1, 3.2)], '#8a5a4a', 0.2)
for i, k in enumerate(['co', 'cu', 'br']): flag(RN, 0.1 + i * 0.75, 7.45, 0.7, 0.45, k)
for i, k in enumerate(['br', 'ca', 'cl']): flag(RN, 3.7 + i * 1.0, 3.55 + 0.15 * i, 0.95, 0.6, k)
ell(RN, 7.6, 2.25, 0.42, 0.5, '#58b06a'); ell(RN, 7.6, 2.25, 0.22, 0.28, '#e8c84a')
# tree of life on the NW corner (canopy s 6.9-9.19), trunk on the corner
ell(RN, 8.3, 5.7, 1.5, 2.5, '#3f9a3c'); ell(RN, 7.6, 6.7, 0.9, 1.2, '#5cb848')
fruits(RN, 7.0, 9.1, 3.4, 7.9, 14)
poly(RN, [(8.2, 0.5), (9.19, 0.5), (9.19, 4.9), (8.6, 4.4)], '#7a4a2e')
rect(RN, 3.8, 9.19, 0.9, 1.5, '#5fb0d8')
rect(RN, 0.4, 9.19, 0, 0.9, '#7a4a2e'); rect(RN, 0, 2.0, 0.55, 1.0, '#2a3a5a')
for k in range(14): line(RN, [(9.19 * rng.random(), 0.9), (9.19 * rng.random(), 0.1)], '#4a2e1e', 0.05)
ell(RN, 8.5, 0.55, 0.9, 0.45, '#2f6fc8'); figure(RN, 8.2, 0.3, 1.3, '#3f6fc8', head='#9a6a4a'); figure(RN, 8.9, 0.4, 1.2, '#7a5ab8', head='#9a6a4a')

# ---------------------------------------------------------------- S face of the low wing (entrance), s 0 = SW corner
RS = Reg(0, 540, 6.76, 0.0, 4.85)
grad(RS, 0, 6.76, 0, 4.85, '#9fdcdc', '#cfeeee')
poly(RS, [(0, 3.1), (2.6, 3.2), (2.4, 4.85), (0, 4.85)], '#f0b0c8'); ell(RS, 1.2, 3.9, 1.1, 0.6, '#e06a9a')
poly(RS, [(2.3, 3.2), (4.2, 3.3), (4.3, 4.85), (2.2, 4.85)], '#5cc4c8'); ell(RS, 3.2, 3.9, 0.9, 0.55, '#2a9ab8')
for r_, c_ in [(2.3, '#1d4c9c'), (1.95, '#2a7ad0'), (1.6, '#46a2e0'), (1.25, '#1d4c9c'), (0.9, '#6cc4ee')]:
    arc_band(RS, 0.9, 1.4, 0, r_, -40, 200, c_)
for i, c_ in enumerate(['#d42a2a', '#f08a2a', '#f4d03f', '#3aa04a', '#2f6fc8', '#7a4ab0']):
    line(RS, [(0.0, 0.5 + i * 0.13), (0.9, 0.9 + i * 0.13), (1.6, 1.5 + i * 0.13)], c_, 0.13)
ell(RS, 1.0, 2.25, 0.48, 0.48, '#e0b030'); ell(RS, 0.95, 2.2, 0.25, 0.35, '#9a6a2a')
ell(RS, 1.5, 0.9, 0.22, 0.22, '#c82a3a')
for k in range(10):
    a_ = k * math.pi / 5
    poly(RS, [(5.4, 2.5), (5.4 + 0.85 * math.cos(a_ + 0.18), 2.5 + 0.85 * math.sin(a_ + 0.18)), (5.4 + 0.85 * math.cos(a_ - 0.18), 2.5 + 0.85 * math.sin(a_ - 0.18))], '#1d3a7a')
ell(RS, 5.4, 2.5, 0.45, 0.45, '#f2f2f2'); ell(RS, 5.4, 2.5, 0.3, 0.3, '#c8302a')
line(RS, [(5.9, 2.9), (6.76, 3.1)], '#c8302a', 0.14); line(RS, [(6.0, 2.2), (6.76, 1.9)], '#e08a2a', 0.12)
line(RS, [(3.6, 3.05), (4.6, 2.85)], '#f2f2f2', 0.1)
waves(RS, 0, 3.0, 0.55)

# ---------------------------------------------------------------- upper S wall (above the low roof): sky with teal swirls
RU = Reg(450, 540, 7.26, 4.0, 8.1)
grad(RU, 0, 7.26, 4.0, 8.1, '#8fd0ea', '#2f7fc8')
ell(RU, 5.6, 6.6, 1.4, 0.9, '#5cc4c8'); ell(RU, 2.2, 7.2, 1.2, 0.6, '#9fd8e8'); ell(RU, 0.9, 5.4, 0.8, 0.7, '#3c9a4a')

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
