# West Village F (40 / 40A Leon St) - headless Blender facade generator (real modelled geometry, no photo textures).
# usage: blender -b assets/blender/westvillage/west-village-f.blend --python research/buildings/west-village-f/facades.py
# Then:  blender -b assets/blender/westvillage/west-village-f.blend --python tools/blender/blend2glb.py -- assets/glb/westvillage/west-village-f.glb
# Spec: research/buildings/west-village-f/spec.md. Layout = the reviewed round-2 module (src/world/b/westvillage/west-village-f.js),
# measured on the Commons lawn photo (Piotrus), Mapillary f1_0/f2_0/f14_0 (lawn, tower), f3_0/f4_0 (Leon St), f5-f7 (Field St).
# Shared kit: research/buildings/west-village-e/wvgeo.py.
import bpy, sys, os, math
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(os.path.dirname(HERE), 'west-village-e'))
import importlib, wvgeo; importlib.reload(wvgeo)
from wvgeo import Edge, Geo, E_out, E_toward, edges, orient_cw, material, make_image, reset_scene, point_in_poly

SLUG = 'west-village-f'
OUT = os.path.abspath('assets/blender/westvillage/west-village-f.blend')
reset_scene(SLUG)

# ------------------------------------------------------------------ materials
def ashlar_map(T=4.8):
    """buff cast-stone ashlar: ~0.6 m courses, irregular block lengths 0.9-1.8 m, per-block tone (tiles T x T m)"""
    N = 512; px = N / T; rng = np.random.default_rng(11)
    base = np.array([0xcb, 0xbd, 0x9f]) / 255.0; warm = np.array([0xd3, 0xbf, 0x93]) / 255.0; pale = np.array([0xd6, 0xcc, 0xb6]) / 255.0
    img = np.zeros((N, N, 3)); rows = round(N / (0.6 * px)); ch = N / rows
    for r in range(rows):
        y0, y1 = int(round(r * ch)), int(round((r + 1) * ch))
        x = -rng.random() * 1.2 * px
        while x < N:
            w = (0.9 + rng.random() * 0.9) * px; t = rng.random()
            col = base.copy()
            if t < 0.25: col = col + (warm - col) * (0.35 + rng.random() * 0.4)
            elif t < 0.45: col = col + (pale - col) * (0.4 + rng.random() * 0.4)
            col = col * (0.96 + rng.random() * 0.07)
            for xa, xb in ((x, x + w), (x - N, x + w - N), (x + N, x + w + N)):
                a, b = int(max(0, round(xa))), int(min(N, round(xb)))
                if b > a:
                    img[y0:y1, a:b] = col
                    img[y0:y1, a:min(N, a + 1)] *= 0.86
            x += w
        img[y0:min(N, y0 + 1), :] *= 0.82
    return make_image('wvf_caststone_map', img)

M = {
    'wall':   material('wvf_caststone_buff', '#cbbd9f', 0.86, image=ashlar_map(), uvscale=4.8),
    'cope':   material('wvf_metal_coping', '#a9aba6', 0.55, 0.3),
    'roof':   material('wvf_roof_membrane', '#5b5b58', 0.95),
    'unit':   material('wvf_mech_units', '#c9cbc8', 0.7, 0.15),
    'frame':  material('wvf_alu_silver', '#bcc2c4', 0.45, 0.5),
    'panel':  material('wvf_panel_greyteal', '#62777d', 0.6, 0.2),
    'spandrel': material('wvf_spandrel_dark', '#26323a', 0.35, 0.4),   # opaque dark glass spandrels in the curtain walls
    'glass':  material('glassWvf', '#34444b', 0.1, 0.3),
    'glassLit': material('glassLitWvf', '#3a4a51', 0.1, 0.3),
    'cw':     material('glassWvfCurtain', '#4a6a85', 0.06, 0.5),
    'cwLit':  material('glassLitWvfCurtain', '#4d6b84', 0.06, 0.5),
    'white':  material('wvf_letters_white', '#e8eef0', 0.5),
    'bronze': material('wvf_letters_bronze', '#8a6a3c', 0.45, 0.6),
    'lamp':   material('lampWvf', '#fff1d0', 0.4, emit='#ffd9a0'),
}
g = Geo(SLUG, M, seed=240326472)
S = 'wall'

G, FH = 4.5, 3.15
def FL(k): return 0 if k <= 1 else G + (k - 2) * FH
H_N, H_L, H_S, H_T, H_POD, H_LINK = 28.2, 25.0, 27.5, 28.0, 10.2, 11.0

P_ = {
    0: (-187.3, 269.1), 1: (-188.0, 278.6), 2: (-194.9, 278.7), 3: (-203.4, 278.3), 4: (-210.3, 277.7), 5: (-218.5, 276.6),
    6: (-226.4, 275.2), 7: (-222.3, 266.0), 8: (-214.5, 267.2), 9: (-208.5, 267.8), 10: (-204.6, 262.8), 11: (-210.4, 262.5),
    12: (-218.3, 261.6), 13: (-214.3, 251.6), 14: (-209.0, 251.9), 15: (-208.9, 250.3), 16: (-209.8, 250.1), 17: (-210.8, 246.5),
    18: (-201.4, 244.0), 19: (-189.0, 240.0), 20: (-179.4, 235.7), 21: (-171.1, 231.5), 22: (-161.8, 225.7), 23: (-159.5, 223.9),
    24: (-157.6, 235.5), 25: (-158.9, 236.6), 26: (-158.1, 237.6), 27: (-159.8, 259.9), 28: (-163.1, 261.2), 29: (-164.3, 258.5),
    30: (-172.2, 260.4), 31: (-180.7, 261.7), 32: (-188.8, 262.4), 33: (-196.1, 262.9), 34: (-197.2, 268.9),
}
FP = [P_[i] for i in range(35)]
DL = [(-209.8, 250.1), (-201.3, 251.6), (-192.4, 251.6), (-186.2, 250.7), (-181.6, 249.5)]
def p(i): return P_[i]
def E(a, b, poly=FP): return E_out(a, b, poly)
ET = E_toward

# ------------------------------------------------------------------ window types (silver aluminium, measured on the Commons lawn photo)
LEDGE = {'k': 'wall', 'h': 0.06, 'out': 0.04, 'ext': 0.03}
WIN = dict(w=1.9, h=1.8, sill=0.7, rec=0.15, fw=0.05, mv=[0.235], mh=[0.17],
           panels=[(0, 0, 1, 0.17, 'panel'), (0, 0.17, 0.235, 1, 'panel')])   # sidelight + main pane + bottom panel
WIN_N = dict(w=1.15, h=1.85, sill=0.7, rec=0.15, fw=0.05, mh=[0.74])            # tall single + top hopper
WIN_G = dict(w=1.5, h=2.7, sill=0.5, rec=0.15, fw=0.05, mv=[0.5], mh=[0.8])     # tall ground window, 2 lights
for w in (WIN, WIN_N, WIN_G): w['ledge'] = LEDGE

def W(e, u0, u1, y0, y1, k=S):
    if u1 - u0 > 1e-3 and y1 - y0 > 1e-3: g.lquad(k, e, u0, u1, y0, y1)
def slab(e, u0, u1, y0, y1, out, ins, k): g.slab(k, e, u0, u1, y0, y1, out, ins)
def parapet(e, y0, top, u0=0, u1=None):
    u1 = e.len if u1 is None else u1
    W(e, u0, u1, y0, top)
    slab(e, u0 - 0.02, u1 + 0.02, top - 0.12, top + 0.04, 0.06, 0.25, 'cope')
def rows(e, u0, u1, k0, k1, bay, win, litP=0.35):
    if u1 - u0 < 1.0 or k1 < k0: W(e, u0, u1, FL(k0), FL(k1 + 1)); return
    cols = max(1, round((u1 - u0) / bay))
    if (u1 - u0) / cols < win['w'] + 0.3: W(e, u0, u1, FL(k0), FL(k1 + 1)); return
    g.punched(e, u0, u1, FL(k0), FL(k1 + 1), cols, k1 - k0 + 1, win, S, litP)
def rowsAt(e, u0, u1, centres, k0, k1, win):
    cs = sorted(c for c in centres if c - win['w'] / 2 > u0 + 0.15 and c + win['w'] / 2 < u1 - 0.15)
    if not cs: W(e, u0, u1, FL(k0), FL(k1 + 1)); return
    prev = u0
    for i, c in enumerate(cs):
        nxt = (c + cs[i + 1]) / 2 if i < len(cs) - 1 else u1
        half = min(c - prev, nxt - c)
        W(e, prev, c - half, FL(k0), FL(k1 + 1))
        g.punched(e, c - half, c + half, FL(k0), FL(k1 + 1), 1, k1 - k0 + 1, win, S)
        W(e, c + half, nxt, FL(k0), FL(k1 + 1))
        prev = nxt
def curtain(e, u0, u1, y0, y1, mod=1.5, nrows=1, trans=(), litP=0.45, cw=True, cols=None):
    # storey-banded curtain walls (transoms at 22 % / 95 %) carry dark opaque spandrel bands over the floor slabs:
    # 0-22 % and 95-100 % of each storey (f4_0, f3_0, f1_0: dark horizontal bands at every floor line)
    sp = [(0.0, 0.22, 'spandrel'), (0.95, 1.0, 'spandrel')] if tuple(trans) == (0.22, 0.95) else None
    g.curtain(e, u0, u1, y0, y1, mod=mod, rows=nrows, trans=trans, litP=litP, glass='cw' if cw else 'glass',
              frame='frame', cols=cols, spandrel=sp)
def generic(e, kTop, top, win=WIN_N, bay=2.8, gbay=3.2, ground=None):
    L = e.len
    if L < 2.4: W(e, 0, L, 0, top); slab(e, -0.02, L + 0.02, top - 0.12, top + 0.04, 0.06, 0.25, 'cope'); return
    if ground == 'wall': W(e, 0, L, 0, G)
    else: rows(e, 0, L, 1, 1, gbay, WIN_G, 0.4)
    rows(e, 0, L, 2, kTop, bay, win)
    parapet(e, FL(kTop + 1), top)
def wedge(e, u0, u1, out, h):
    """wedge pier: projects `out` at grade, flush with the wall at height h (sloped front + 2 triangular sides)"""
    A0, A1 = e.P(u0, 0, out), e.P(u1, 0, out); T0, T1 = e.P(u0, h, 0), e.P(u1, h, 0); B0, B1 = e.P(u0, 0, 0), e.P(u1, 0, 0)
    g.poly(S, [A0, A1, T1, T0], (e.nx * h, out, e.nz * h))
    g.poly(S, [B0, A0, T0], (-e.tx, 0, -e.tz)); g.poly(S, [B1, A1, T1], (e.tx, 0, e.tz))
def doors(e, u0, u1, y1, litP=0.8):
    """double glazed door pair (0..2.6 m) + transom light to y1, silver frames, in the plane of e"""
    w = u1 - u0; m = (u0 + u1) / 2
    for a, b in ((u0, m - 0.02), (m + 0.02, u1)):
        g.window(e, a, b, 0, 2.6, dict(rec=0.0, fw=0.1, mh=[0.42], reveal=None), litP)
        g.lbox('frame', e, b - 0.25 if a == u0 else a + 0.1, b - 0.1 if a == u0 else a + 0.25, 1.0, 1.04, 0, 0.08)   # push bar
    g.window(e, u0, u1, 2.6, y1, dict(rec=0.0, fw=0.08, mv=[0.5], reveal=None), litP)

# ================================================================== polygons
e3 = E(p(27), p(26))
def P3(u): return e3.at(u, 0)
U_SB0, U_SB1, SB = 12.9, 21.6, 2.6
Bp, Ap, B2, A2 = P3(U_SB0), P3(U_SB1), e3.at(U_SB0, -SB), e3.at(U_SB1, -SB)
C = P3(1.5)
N28 = [p(17), p(18), p(19), p(20), p(21), p(22), p(23), p(24), p(25), p(26), Ap, A2] + DL[::-1]
W25 = [p(i) for i in range(10, 27)] + [Ap, A2, B2, Bp, C, p(29), p(30), p(31), p(32), p(33)]
POD = [Bp, Ap, A2, B2]
BOX = [p(27), p(28), p(29), C]
LINK = [p(9), p(10), p(33), p(34)]
SLAB = [p(0), p(1), p(2), p(3), p(4), p(5), p(6), p(7), p(8), p(9), p(34)]
def inN28(x, z): return point_in_poly(x, z, N28)

# ================================================================== NORTH FACE (Field St, curved; 8 storeys; f5-f7)
for i in range(17, 21):
    generic(E(p(i), p(i + 1)), 8, H_N, bay=2.75)
# Field St face next to the NE chamfer (p21-p22): the L3 4-light window sits on THIS face, 0.4-3.8 m from the chamfer
# (solved pose f6_0: the chamfer projects at u 485, the window is at 525-590)
e = E(p(21), p(22)); L = e.len
near22 = math.dist(e.b, p(22)) < 0.01                  # True if the chamfer end is u = L
cw0, cw1 = (L - 3.8, L - 0.4) if near22 else (0.4, 3.8)
rows(e, 0, L, 1, 1, 3.2, WIN_G, 0.4)
rows(e, 0, L, 2, 2, 2.75, WIN_N)
rest = (0, cw0 - 0.2) if near22 else (cw1 + 0.2, L)
rows(e, rest[0], rest[1], 3, 3, 2.75, WIN_N)
W(e, *((cw0 - 0.2, cw0) if near22 else (cw1, cw1 + 0.2)), FL(3), FL(4))
W(e, *((cw1, L) if near22 else (0, cw0)), FL(3), FL(4))
W(e, cw0, cw1, FL(3), FL(3) + 0.6); W(e, cw0, cw1, FL(3) + 2.8, FL(4))
g.window(e, cw0, cw1, FL(3) + 0.6, FL(3) + 2.8, dict(rec=0.15, fw=0.05, mv=3, mh=[0.22], wallk=S, ledge=LEDGE), 0.4)
rows(e, 0, L, 4, 8, 2.75, WIN_N)
parapet(e, FL(9), H_N)
e = E(p(22), p(23))                                    # NE corner chamfer (2.9 m): plain to L3, windows above
W(e, 0, e.len, 0, FL(4))
rows(e, 0, e.len, 4, 8, 2.75, WIN_N)
parapet(e, FL(9), H_N)
for a, b in ((16, 17), (15, 16), (14, 15), (13, 14), (12, 13)):   # west end of the north bar + west stub
    e = E(p(a), p(b))
    hi = inN28(e.mid[0] - e.nx * 0.5, e.mid[1] - e.nz * 0.5)
    generic(e, 8 if hi else 7, H_N if hi else H_L, bay=2.8)
for a, b in ((10, 11), (11, 12)):                       # gap faces (no public view: generic)
    generic(E(p(a), p(b)), 7, H_L, bay=2.8, ground='wall')

# ================================================================== LEON ST NORTH BLOCK (facade 4, 11.75 m; f4_0)
e = E(p(24), p(23)); L = e.len
W(e, 0, 2.6, 0, FL(3))
curtain(e, 0, 2.6, FL(3), FL(9), mod=1.3, nrows=6, trans=(0.22, 0.95))
parapet(e, FL(9), H_N, 0, 2.6)
rowsAt(e, 2.6, L, [5.2, 8.4], 1, 1, WIN_G)
rowsAt(e, 2.6, L, [5.2, 8.0], 2, 2, WIN_N)
rowsAt(e, 2.6, 8.2, [4.6, 6.6], 3, 3, dict(WIN_N, sill=0.6))
W(e, 8.2, L, FL(3), FL(3) + 0.6); W(e, 8.2, L, FL(3) + 2.8, FL(4))
g.window(e, 8.2, L, FL(3) + 0.6, FL(3) + 2.8, dict(rec=0.15, fw=0.05, mv=3, mh=[0.22], wallk=S, ledge=LEDGE), 0.4)
W(e, 2.6, L, FL(4), FL(9))
parapet(e, FL(9), H_N, 2.6, L)
for a, b in ((24, 25), (25, 26)):                      # full-height glass column in the notch
    e = E(p(a), p(b))
    curtain(e, 0, e.len, 0, G, mod=1.5, trans=(0.62, 0.86), litP=0.6)
    curtain(e, 0, e.len, G, FL(9), mod=1.3, nrows=7, trans=(0.22, 0.95))
    slab(e, -0.02, e.len + 0.02, H_N - 1.65, H_N, 0.02, 0.2, 'cope')

# ================================================================== LEON ST FACE (facade 3; f3_0): glass podium + upper
e = e3; L = e.len
curtain(e, 0, L, 0, G, mod=1.5, trans=(0.25, 0.5, 0.75), litP=0.65)        # f3_0: ~1.1 m horizontal panels
curtain(e, 0, L, G, H_POD, mod=1.5, nrows=2, trans=(0.36, 0.68), litP=0.5)
slab(e, -0.02, L + 0.02, G - 0.12, G + 0.04, 0.16, 0.05, 'frame')
slab(e, -0.02, L + 0.02, H_POD - 0.25, H_POD + 0.08, 0.1, 0.1, 'cope')
g.text('white', e, 'Northeastern University', 6.5, 2.05, 0.55, d=-0.05, extrude=0.003)          # etched on the glass (f3_0)
g.text('white', e, "John D. O'Bryant African American Institute", 6.5, 1.65, 0.2, d=-0.05, extrude=0.003)
W(e, 1.5, 3.0, H_POD, FL(8))
curtain(e, 3.0, 4.4, H_POD, FL(8), mod=1.4, nrows=4, trans=(0.22, 0.95))
W(e, 4.4, 8.5, H_POD, FL(8))
curtain(e, 8.5, 9.9, H_POD, FL(8), mod=1.4, nrows=4, trans=(0.22, 0.95))
W(e, 9.9, U_SB0, H_POD, FL(8))
parapet(e, FL(8), H_L, 1.5, U_SB0)
W(e, U_SB1, L, H_POD, FL(9)); parapet(e, FL(9), H_N, U_SB1, L)
eb = ET(B2, A2, e.at(16, 5))
curtain(eb, 0, eb.len, H_POD, FL(8), mod=1.3, nrows=4, trans=(0.22, 0.95))
parapet(eb, FL(8), H_L)
fs = ET(Bp, B2, e.at(U_SB0 + 3, -1)); W(fs, 0, fs.len, H_POD, H_L)
fn = ET(Ap, A2, e.at(U_SB1 - 3, -1)); W(fn, 0, fn.len, H_POD, H_N)
g.flat('roof', orient_cw(POD), H_POD)

# ================================================================== O'BRYANT CORNER GLASS BOX (SE notch, 10.2 m)
es, ew = E(p(27), p(28)), E(p(28), p(29))
for e in (es, ew):
    curtain(e, 0, e.len, 0, G, mod=1.4, trans=(0.62, 0.86), litP=0.7)
    curtain(e, 0, e.len, G, H_POD, mod=1.4, nrows=2, trans=(0.5,), litP=0.5)
    slab(e, -0.02, e.len + 0.02, H_POD - 0.25, H_POD + 0.08, 0.1, 0.1, 'cope')
dd = es.sub(0, es.len, 0.08)
doors(dd, (es.len - 3.2) / 2, (es.len + 3.2) / 2, G - 0.2)
slab(es, (es.len - 3.6) / 2, (es.len + 3.6) / 2, 2.9, 3.05, 0.9, 0, 'frame')
g.text('bronze', es, "JOHN D. O'BRYANT", es.len / 2, 3.55, 0.3, d=-0.1, extrude=0.008)
g.text('bronze', es, 'AFRICAN AMERICAN INSTITUTE', es.len / 2, 3.2, 0.28, d=-0.1, extrude=0.008)
g.flat('roof', orient_cw(BOX), H_POD)
eu = ET(p(29), C, es.at(1, 3))
W(eu, 0, eu.len, H_POD, FL(4)); W(eu, 0, eu.len - 2.4, FL(4), FL(8))
curtain(eu, eu.len - 2.4, eu.len, FL(4), FL(8), mod=1.2, nrows=4, trans=(0.22, 0.95))
parapet(eu, FL(8), H_L)

# ================================================================== LAWN FACE (S face of the wing, 32 m; Commons + f1_0/f2_0)
pts = [p(33), p(32), p(31), p(30), p(29)]
chords = []; s0 = 0.0
for i in range(len(pts) - 1):
    e = E(pts[i], pts[i + 1]); chords.append((e, s0, s0 + e.len)); s0 += e.len
winS = [1.6 + 2.85 * c for c in range(10)]
REC, RW, RD, RT, PW = [16.3, 19.3, 22.3, 25.3, 28.1], 1.6, 1.2, 10.0, 1.4
BAY0 = 30.4
for (e, s0, s1) in chords:
    L = e.len
    loc = [c - s0 for c in winS]
    uBay = min(L, max(0.0, BAY0 - s0))
    rowsAt(e, 0, uBay, loc, 4, 7, WIN)
    if uBay < L: curtain(e, uBay, L, FL(4), FL(8), mod=1.25, nrows=4, trans=(0.22, 0.95))
    parapet(e, FL(8), H_L)
    if s0 == 0:                                         # glazed 2-storey entrance lobby "40" in the notch
        g.curtain(e, 0, L - 3.4, 0, 4.3, mod=1.4, trans=(0.78,), litP=0.8, glass='glass')
        doors(e.sub(0, L, -0.05), L - 3.4, L - 0.2, 4.3, 0.9)
        W(e, L - 0.2, L, 0, 4.3); W(e, 0, L, 4.3, 4.6)
        g.curtain(e, 0, L, 4.6, 8.6, mod=1.4, litP=0.7, glass='glass')
        W(e, 0, L, 8.6, FL(4))
        slab(e, -0.3, L + 0.3, 4.3, 4.5, 2.4, 0, 'cope')                     # canopy with fins (Commons entrance photo)
        u = 0.3
        while u < L:
            g.lbox('frame', e, u - 0.04, u + 0.04, 4.5, 4.62, 0, 2.3, skip=('back',)); u += 1.2
        for u in (L - 2.6, L - 1.0):
            g.lbox('lamp', e, u - 0.17, u + 0.17, 4.26, 4.3, 1.03, 1.37)
        g.text('frame', e, '40', L - 1.8, 3.25, 0.45, d=0.0, extrude=0.02)
        g.text('white', e, 'WEST VILLAGE F', L - 4.6, 2.0, 0.18, d=0.0, extrude=0.003)
        continue
    recs = [c - s0 for c in REC if c - s0 - RW / 2 >= 0 and c - s0 + RW / 2 <= L]
    prev = 0.0
    def solid(u0, u1):
        if u1 - u0 < 0.05: return
        if s0 + u1 <= 15.6 and u1 - u0 > 2.0:          # ground tall windows + L2/L3 windows west of the colonnade
            rowsAt(e, u0, u1, loc, 1, 1, WIN_G)
            rowsAt(e, u0, u1, loc, 2, 3, WIN)          # f2_0: this stretch has windows on every storey
        else: W(e, u0, u1, 0, FL(4))
    for c in recs:
        ua, ub = c - RW / 2, c + RW / 2
        solid(prev, ua)
        W(e, ua, ub, RT, FL(4))
        mid = e.at(c, -RD / 2)
        jl = ET(e.at(ua, 0), e.at(ua, -RD), mid); jr = ET(e.at(ub, 0), e.at(ub, -RD), mid)
        W(jl, 0, jl.len, 0, RT); W(jr, 0, jr.len, 0, RT)
        g.flat(S, orient_cw([e.at(ua, 0), e.at(ub, 0), e.at(ub, -RD), e.at(ua, -RD)]), RT, down=True)
        bk = ET(e.at(ua, -RD), e.at(ub, -RD), e.at(c, 2))
        g.curtain(bk, 0, bk.len, 0, 7.0, cols=1, trans=[k * 0.12 for k in range(1, 8)], litP=0.5, glass='glass', md=0.08)
        W(bk, 0, bk.len, 7.0, 7.6); slab(bk, 0, bk.len, 7.0, 7.6, 0.6, 0, S)
        g.curtain(bk, 0, bk.len, 7.6, 9.8, cols=1, trans=(0.45,), litP=0.4, glass='glass', md=0.08)
        W(bk, 0, bk.len, 9.8, RT)
        pb = min(L, ub + PW)
        if pb - ub > 0.4: wedge(e, ub, pb, 0.8, 7.0)
        prev = ub
    solid(prev, L)

# ================================================================== LINK ("40" lobby east face) + glass stair box
e = E(p(33), p(34))
g.curtain(e, 0, e.len, 0, 4.3, mod=1.4, trans=(0.78,), litP=0.8, glass='glass')
W(e, 0, e.len, 4.3, 4.6)
g.curtain(e, 0, e.len, 4.6, 8.6, mod=1.4, litP=0.7, glass='glass')
parapet(e, 8.6, H_LINK)
generic(E(p(9), p(10)), 3, H_LINK, ground='wall')
g.flat('roof', orient_cw(LINK), H_LINK)
sb = [(-201.4, 263.6), (-198.4, 263.6), (-198.4, 268.6), (-201.4, 268.6)]
for ed in edges(sb): curtain(ed, 0, ed.len, H_LINK, 23.3, mod=1.5, nrows=4, trans=(0.22, 0.95), litP=0.3)
g.flat('roof', orient_cw(sb), 23.3)

# ================================================================== SOUTH SLAB
e = E(p(1), p(0)); L = e.len                             # tower east face (facade 14, a = south; f14_0)
g.curtain(e, 0.4, 4.2, 0, 3.6, mod=1.3, trans=(0.78,), litP=0.8, glass='glass'); W(e, 0, 0.4, 0, 3.6); W(e, 0.4, 4.2, 3.6, G)
slab(e, -0.2, 4.4, 3.6, 3.85, 1.6, 0, 'cope')
g.lbox('lamp', e, 2.15, 2.45, 3.56, 3.6, 0.65, 0.95)
rowsAt(e, 4.2, L, [7.6], 1, 1, WIN_G)
W(e, 0, 4.2, G, FL(3))
curtain(e, 0, 1.2, FL(2), FL(8), mod=1.2, nrows=6, trans=(0.22, 0.95))
W(e, 4.2, L, G, FL(3))
W(e, 1.2, 1.4, FL(3), FL(8))
g.curtain(e, 1.4, 5.2, FL(3), FL(7), cols=2, rows=2, trans=(0.18, 0.5, 0.68), litP=0.4, glass='cw')
W(e, 1.4, 5.2, FL(7), FL(8))
W(e, 5.2, L, FL(3), FL(8))
W(e, 0, L, FL(8), FL(9))
parapet(e, FL(9), H_T)
generic(E(p(34), p(0)), 8, H_T, ground='wall', win=WIN, bay=3.0)   # tower north face, in the notch above the link
for a, b in ((1, 2), (2, 3), (3, 4), (4, 5), (5, 6)):
    e = E(p(a), p(b)); L = e.len; isTower = a == 1; isVC = a in (2, 3)
    if isVC:                                            # visitor centre ground glazing
        W(e, 0, 0.3, 0, G); W(e, L - 0.3, L, 0, G)
        g.curtain(e, 0.3, L - 0.3, 0.25, 4.1, mod=1.4, trans=(0.78,), litP=0.7, glass='glass')
        W(e, 0.3, L - 0.3, 0, 0.25); W(e, 0.3, L - 0.3, 4.1, G)
        slab(e, 0.2, L - 0.2, 4.1, 4.25, 0.15, 0.05, 'frame')
    else: rows(e, 0, L, 1, 1, 2.2, WIN_G, 0.4)
    if isTower:
        rows(e, 0, L - 3.2, 2, 8, 2.8, WIN)
        W(e, L - 3.2, L - 0.6, FL(2), FL(3))
        curtain(e, L - 3.2, L - 0.6, FL(3), FL(9), mod=1.3, nrows=6, trans=(0.22, 0.95))
        W(e, L - 0.6, L, FL(2), FL(9))
        parapet(e, FL(9), H_T)
    else:
        rows(e, 0, L, 2, 8, 2.8, WIN); parapet(e, FL(9), H_S)
for a, b in ((6, 7), (7, 8), (8, 9)):
    generic(E(p(a), p(b)), 8, H_S, win=WIN, bay=2.9, ground=None if a == 6 else 'wall')
TW = [p(0), p(1), E(p(1), p(2)).at(6.9, 0), (-195.0, 269.0)]
g.flat('roof', orient_cw(SLAB), H_S)
g.flat('roof', orient_cw(TW), H_T + 0.01)
ew_ = ET(TW[2], TW[3], (-200, 274)); W(ew_, 0, ew_.len, H_S, H_T + 0.04)
for poly, h in (([(-221.5, 268.4), (-211.5, 267.6), (-211.0, 274.4), (-220.0, 275.4)], 30.6),
                ([(-202.0, 273.4), (-191.0, 273.2), (-191.0, 277.2), (-202.0, 277.6)], 33.0)):
    for ed in edges(poly):
        W(ed, 0, ed.len, H_S, h); slab(ed, -0.02, ed.len + 0.02, h - 0.1, h + 0.04, 0.05, 0.2, 'cope')
        # louvred intake band near the top of each penthouse wall
        for k in range(4): g.lbox('cope', ed, 0.4, ed.len - 0.4, h - 1.5 + k * 0.25, h - 1.42 + k * 0.25, 0, 0.06, skip=('back',))
    g.flat('roof', orient_cw(poly), h)
for (x, z, w, d, h, r) in ((-206.5, 274.0, 2.4, 1.6, 1.4, 0.05), (-196.0, 270.8, 1.6, 1.6, 1.2, 0.05), (-189.4, 270.6, 1.2, 1.4, 3.8, 0)):
    g.box('unit', x, H_S, z, w, h, d, r)

# ================================================================== WING ROOFS + step walls + equipment
g.flat('roof', orient_cw(W25), H_L)
g.flat('roof', orient_cw(N28), H_N)
line = [A2] + DL[::-1]
for i in range(len(line) - 1):
    e = ET(line[i], line[i + 1], (-185, 258))
    W(e, 0, e.len, H_L, H_N - 0.12)
    slab(e, -0.02, e.len + 0.02, H_N - 0.12, H_N + 0.04, 0.06, 0.25, 'cope')
for (x, z, w, d, h, r) in ((-178.0, 240.5, 3.0, 2.2, 1.6, -0.43), (-190.5, 245.0, 2.4, 2.0, 1.4, -0.3), (-168.5, 235.5, 1.8, 1.8, 1.2, -0.55)):
    g.box('unit', x, H_N, z, w, h, d, r)
for (x, z, w, d, h, r) in ((-175.5, 254.5, 2.2, 1.6, 1.1, -0.15), (-205.0, 256.5, 1.6, 1.6, 1.0, 0.05)):
    g.box('unit', x, H_L, z, w, h, d, r)

n, tris = g.build()
print('EXPORT meshes', n, 'tris', tris)
os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=OUT, compress=True)
print('SAVED', OUT)
