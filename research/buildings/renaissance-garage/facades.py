"""Renaissance Park Garage: exterior facades as modelled geometry (facade campaign, 2026-12-23).

Run (headless, from the repo root):
  blender -b assets/blender/columbus/renaissance-garage.blend --python research/buildings/renaissance-garage/facades.py
  blender -b assets/blender/columbus/renaissance-garage.blend --python tools/blender/blend2glb.py -- assets/glb/columbus/renaissance-garage.glb

Keeps the deck structure exported from the JS module (deck_* objects: helix half-decks, split barriers and columns,
tower roofs, entrance soffit, roof lamp heads; materials Material_2 / Material_3 keep their JS night behaviour) and
regenerates every exterior facade (objects tagged gen=1). Sign lettering stays in the JS module (tagged :keep).
Layout and measurements: research/buildings/renaissance-garage/spec.md (+ facades/*.json). The round-2 canvas
textures (precast joints, brick, grilles, metal atlas, glass atlas) are replaced by geometry: recessed punched openings
with steel bars, brick bays with bar grilles, metal cladding with panel joints, recessed mesh screens, a geometric
sunburst emblem, louvred roof screen slats, curtain-wall mullion grids on both glass stair towers, level joints.
"""
import os, sys, math
import bpy
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import importlib, geomkit
importlib.reload(geomkit)
from geomkit import Edge, Batch, material, point_in_poly

POLY = [[25.9, 403.3], [26.8, 402.4], [28.2, 400.8], [55.6, 370.4], [67.8, 357.2], [75.0, 349.4], [76.2, 350.6], [80.4, 346.4], [106.8, 369.3], [80.0, 398.5], [74.4, 404.9], [54.0, 427.7], [52.5, 426.4], [46.3, 433.9], [44.7, 432.2], [43.5, 430.8], [41.3, 433.1], [40.8, 433.4], [40.2, 433.4], [39.4, 433.3], [39.0, 433.2], [38.7, 433.1], [38.3, 432.9], [37.6, 432.5], [37.2, 432.2], [36.8, 431.9], [36.5, 431.7], [36.0, 431.3], [35.5, 430.7], [35.0, 430.2], [34.5, 429.5]]
A2 = (54.0, 427.7)
T = (0.670654, -0.741769)
NN = (0.741769, 0.670654)
W = lambda s, d: (A2[0] + T[0] * s - NN[0] * d, A2[1] + T[1] * s - NN[1] * d)
def SD(x, z):
    rx, rz = x - A2[0], z - A2[1]
    return (rx * T[0] + rz * T[1], -(rx * NN[0] + rz * NN[1]))

H = 3.05; HH = H / 2
S0, S1, DS = 5.5, 66.0, 17.4
yNW = lambda k, s: H * k + HH + HH * min(1, max(0, (S1 - s) / (S1 - S0)))
TOP_SE, SCREEN, TOP_SW, TOP_NE = 28.3, 31.0, 28.55, 30.1
LEFT_C = [2.2 + 3.2 * i for i in range(9)]
RIGHT_C = [46.43 + 3.2 * i for i in range(9)]
WIN_HEAD = [12.45, 15.5, 18.55, 21.6, 24.65, 27.7]
BAY0, BAY1, EXIT, ENTER, DOOR_H = 30.0, 44.0, (30.6, 35.8), (38.2, 43.4), 3.6
TE = dict(s0=74.45, d0=-0.45, d1=10.9, top=37.8, cap=34.2)
TS = dict(top=36.6, cap=33.4)
P = dict(e=(106.8, 369.3), n1=(80.4, 346.4), n2=(76.2, 350.6), n3=(75.0, 349.4), w=(25.9, 403.3), d0=(34.5, 429.5),
         d1=(41.3, 433.1), k1=(43.5, 430.8), k2=(44.7, 432.2), t1=(46.3, 433.9), t2=(52.5, 426.4), s=(54.0, 427.7))
neS = lambda d: 78.7 - 0.0201 * d
nwD = lambda s: 37.2 - (0.3 * (s + 0.74)) / 72.94

MAT = dict(
    precast=material('precast_beige', '#c4baa6', 0.88),
    joint=material('sealant_joint', '#8a8276', 0.8),
    brick=material('brick_red', '#8e5141', 0.92),
    bars=material('steel_dark_bars', '#34363a', 0.55, 0.4),
    metal=material('metal_panel_light', '#c3c9cc', 0.45, 0.35),
    mesh=material('metal_mesh_grey', '#77737a', 0.75, 0.15),
    glass=material('glassLit_tower_teal', '#2a4248', 0.12, 0.1, alpha=0.88, double=True),
    store=material('glassLit_storefront', '#2d464c', 0.1, 0.1, alpha=0.85, double=True),
    glass_clear=material('glassLit_stair_clear', '#a9c4c0', 0.06, 0.1, alpha=0.35, double=True),
    white=material('aluminum_white', '#e8eae8', 0.4, 0.3),
    maroon=material('metal_maroon', '#7c2a2e', 0.6, 0.2),
    yellow=material('steel_yellow_bollard', '#d6b020', 0.5, 0.2),
)
B = Batch()
FACE = {'n': '2', '-n': '0', 't': '1', '-t': '3', 'y': 't', '-y': 'b'}


def frame(a, b, out=None):
    e = Edge(a, b)
    if out is not None:
        e.n = out
    else:
        mx, mz = (a[0] + b[0]) / 2 + e.n[0] * 0.3, (a[1] + b[1]) / 2 + e.n[1] * 0.3
        if point_in_poly(mx, mz, POLY): e.n = (-e.n[0], -e.n[1])
    return e


def box(F, mat, u0, u1, y0, y1, w0, w1, faces='n,t,-t,y'):
    B.ebox(mat, F, u0, u1, min(w0, w1), max(w0, w1), y0, y1, faces=''.join(FACE[f] for f in faces.split(',')))


def fq(F, mat, d, u0, u1, y0, y1, w):
    """single face at o=w facing +n ('n') or -n ('-n')"""
    out = F.dirv(0, 1 if d == 'n' else -1, 0)
    B.quad(mat, F.P(u0, w, y0), F.P(u1, w, y0), F.P(u1, w, y1), F.P(u0, w, y1), out)


def wall_holes(F, mat, u0, u1, y0, y1, holes, w=0.0, back=-0.3):
    ys = sorted(set([y0, y1] + [h[2] for h in holes] + [h[3] for h in holes]))
    ys = [y for y in ys if y0 <= y <= y1]
    for i in range(len(ys) - 1):
        ya, yb = ys[i], ys[i + 1]
        cut = sorted([(h[0], h[1]) for h in holes if h[2] <= ya + 1e-6 and h[3] >= yb - 1e-6])
        u = u0
        spans = []
        for ha, hb in cut:
            if ha > u: spans.append((u, ha))
            u = max(u, hb)
        if u < u1: spans.append((u, u1))
        for a, b in spans:
            fq(F, mat, 'n', a, b, ya, yb, w)
            if back is not None: fq(F, mat, '-n', a, b, ya, yb, back)


def reveal(F, mat, h, w0, w1):
    ua, ub, ya, yb = h
    B.quad(mat, F.P(ua, w0, ya), F.P(ua, w1, ya), F.P(ua, w1, yb), F.P(ua, w0, yb), F.dirv(1, 0, 0))
    B.quad(mat, F.P(ub, w0, ya), F.P(ub, w1, ya), F.P(ub, w1, yb), F.P(ub, w0, yb), F.dirv(-1, 0, 0))
    B.quad(mat, F.P(ua, w0, ya), F.P(ub, w0, ya), F.P(ub, w1, ya), F.P(ua, w1, ya), (0, 1, 0))
    B.quad(mat, F.P(ua, w0, yb), F.P(ub, w0, yb), F.P(ub, w1, yb), F.P(ua, w1, yb), (0, -1, 0))


def bars(F, h, w, spacing=0.2, mat='bars', mid=False):
    """Vertical steel bars filling an opening h=[ua,ub,ya,yb] at depth w (+ frame top/bottom, optional mid rail)."""
    ua, ub, ya, yb = h
    n = max(2, round((ub - ua) / spacing))
    for k in range(1, n):
        u = ua + (ub - ua) * k / n
        B.ebox(mat, F, u - 0.012, u + 0.012, w - 0.012, w + 0.012, ya, yb, faces='0,1,2,3')
    for y in ([ya + 0.03, yb - 0.03] + ([(ya + yb) / 2] if mid else [])):
        B.ebox(mat, F, ua, ub, w - 0.02, w + 0.02, y - 0.025, y + 0.025, faces='0,2,t,b')


def curtain(F, mat_glass, u0, u1, y0, y1, w, mod_w, mod_h, mull=0.06, depth=0.12, mat='metal'):
    """Glass plane + mullion grid (geometry) - vertical every ~mod_w, horizontal every ~mod_h."""
    B.quad(mat_glass, F.P(u0, w, y0), F.P(u1, w, y0), F.P(u1, w, y1), F.P(u0, w, y1), F.dirv(0, 1, 0))
    nu = max(1, round((u1 - u0) / mod_w)); nv = max(1, round((y1 - y0) / mod_h))
    for i in range(nu + 1):
        u = u0 + (u1 - u0) * i / nu
        B.ebox(mat, F, u - mull / 2, u + mull / 2, w, w + depth, y0, y1, faces='1,2,3')
    for j in range(nv + 1):
        y = y0 + (y1 - y0) * j / nv
        B.ebox(mat, F, u0, u1, w, w + depth, y - mull / 2, y + mull / 2, faces='2,t,b')


ZONE_A, ZONE_C = 8.0, 12.0   # detail by height (brief 2026-12-23)


def curtain_z(F, mat_glass, u0, u1, y0, y1, w, mod_w, mod_h, mull=0.06, depth=0.12, mat='metal'):
    """Curtain wall: full mullion grid below ZONE_C, main mullions only above (verticals x2 spacing, one transom per level)."""
    if y1 <= ZONE_C or y0 >= ZONE_C:
        hi = y0 >= ZONE_C
        return curtain(F, mat_glass, u0, u1, y0, y1, w, mod_w * (2 if hi else 1), H if hi else mod_h, mull, depth, mat)
    yc = y0 + round((ZONE_C - y0) / mod_h) * mod_h
    curtain(F, mat_glass, u0, u1, y0, yc, w, mod_w, mod_h, mull, depth, mat)
    curtain(F, mat_glass, u0, u1, yc, y1, w, mod_w * 2, H, mull, depth, mat)


def strip(F, mat, ua, ub, y0a, y0b, y1a, y1b, w0, w1, faces='n,-n,y,-y'):
    for f in faces.split(','):
        if f in ('n', '-n'):
            w = w1 if f == 'n' else w0
            B.quad(mat, F.P(ua, w, y0a), F.P(ub, w, y0b), F.P(ub, w, y1b), F.P(ua, w, y1a), F.dirv(0, 1 if f == 'n' else -1, 0))
        elif f == 'y':
            B.quad(mat, F.P(ua, w0, y1a), F.P(ub, w0, y1b), F.P(ub, w1, y1b), F.P(ua, w1, y1a), (0, 1, 0))
        elif f == '-y':
            B.quad(mat, F.P(ua, w0, y0a), F.P(ub, w0, y0b), F.P(ub, w1, y0b), F.P(ua, w1, y0a), (0, -1, 0))
        elif f in ('t', '-t'):
            u, y0, y1 = (ub, y0b, y1b) if f == 't' else (ua, y0a, y1a)
            B.quad(mat, F.P(u, w0, y0), F.P(u, w1, y0), F.P(u, w1, y1), F.P(u, w0, y1), F.dirv(1 if f == 't' else -1, 0, 0))


def hjoint(F, u0, u1, y, w=0.0, mat='joint'):
    B.ebox(mat, F, u0, u1, w - 0.004, w + 0.006, y - 0.012, y + 0.012, faces='2,t,b')


def vjoint(F, u, y0, y1, w=0.0, mat='joint'):
    B.ebox(mat, F, u - 0.012, u + 0.012, w - 0.004, w + 0.006, y0, y1, faces='2,1,3')


# ================================================================= SE face (Columbus Ave)
def se_face():
    F = frame(W(0, 0), W(78.7, 0), NN)
    for u0, u1, cols in [(0, BAY0, LEFT_C), (BAY1, TE['s0'], RIGHT_C)]:
        bays = [[c - 0.875, c + 0.875, 1.1, 9.1] for c in cols]
        wall_holes(F, 'brick', u0, u1, 0.6, 10.0, bays, 0)
        for h in bays:
            reveal(F, 'brick', h, -0.3, 0)
            store = u0 == 0 and h[0] > 12
            gy = 3.5 if store else 1.1
            bars(F, [h[0], h[1], gy, 9.1], -0.26, 0.22, mid=False)
            if store:
                curtain(F, 'store', h[0], h[1], 1.1, 3.5, -0.28, 0.9, 2.4, 0.06, 0.08)
            for yb in (3.75, 6.8):
                box(F, 'metal', h[0], h[1], yb, yb + 0.35, -0.3, -0.18, 'n,y,-y')      # deck-edge bars
            box(F, 'precast', h[0] - 0.02, h[1] + 0.02, 1.0, 1.1, -0.3, 0.05, 'n,y,t,-t')  # sill
        box(F, 'precast', u0 - 0.05, u1 + 0.05, 0, 0.6, 0, 0.06, 'n,y,t,-t')           # plinth
        box(F, 'precast', u0 - 0.05, u1 + 0.05, 9.95, 10.2, 0, 0.08, 'n,y,-y,t,-t')    # ledge
        wins = [[c - 0.525, c + 0.525, hd - 1.2, hd] for c in cols for hd in WIN_HEAD]
        wall_holes(F, 'precast', u0, u1, 10.2, TOP_SE, wins, 0)
        for h in wins:
            reveal(F, 'precast', h, -0.25, 0)
            if h[2] < ZONE_C:
                bars(F, h, -0.18, 0.35, mid=True)                          # zone B: frame + main bars
            else:
                fq(F, 'bars', 'n', h[0], h[1], h[2], h[3], -0.2)            # zone C: one dark inset panel per window
        # precast panel joints: horizontal at each level band, vertical between window columns
        hjoint(F, u0, u1, WIN_HEAD[0] + 0.42)                                 # zone B joint only; zone C plain
        if u1 == BAY0:
            box(F, 'precast', u1 - 0.01, u1, 0, TOP_SE, -0.3, 0.0, 't')
    # SW end parapet; roof screen (louvred, slats as geometry) from S0 to the tower
    box(F, 'precast', 0, S0, TOP_SE, TOP_SW, -0.3, 0, 'n,-n,y,t')
    box(F, 'metal', -0.05, S0, TOP_SW, TOP_SW + 0.12, -0.35, 0.05, 'n,y,-t')
    n = round((TE['s0'] - S0) / 6.4); dw = (TE['s0'] - S0) / n
    for i in range(n + 1):
        ua = S0 + dw * i
        box(F, 'metal', ua - 0.1, ua + 0.1, TOP_SE, SCREEN + 0.05, -0.2, 0.1, 'n,t,-t,y,-n')
    nsl = 5
    for j in range(nsl):
        y = TOP_SE + 0.15 + (SCREEN - TOP_SE - 0.3) * j / (nsl - 1)
        # inclined slat: front lower edge, back upper edge
        B.quad('metal', F.P(S0, 0.02, y - 0.08), F.P(TE['s0'], 0.02, y - 0.08), F.P(TE['s0'], -0.12, y + 0.06), F.P(S0, -0.12, y + 0.06), F.dirv(0, 1, 1))
        B.quad('metal', F.P(S0, 0.02, y - 0.08), F.P(TE['s0'], 0.02, y - 0.08), F.P(TE['s0'], -0.12, y + 0.06), F.P(S0, -0.12, y + 0.06), F.dirv(0, -1, -1))
    box(F, 'metal', S0, TE['s0'], SCREEN - 0.08, SCREEN, -0.14, 0.05, 'y,n')
    box(F, 'precast', S0, TE['s0'], TOP_SE - 0.1, TOP_SE, -0.3, 0.06, 'y,n')
    for u, y in [(72.4, 26.3), (73.3, 26.3), (71.6, 26.3), (72.8, 20.6), (73.6, 20.6)]:   # cell antennas (photo f2_3 2019)
        box(F, 'metal', u - 0.18, u + 0.18, y, y + 1.4, 0, 0.25, 'n,t,-t,y')

    # ---- central garage bay: metal cladding with level joints, recessed mesh screens, sunburst emblem, entrance
    rowY = lambda k: 4.9 + H * (k - 1)
    def split(nm):
        a, b, mw = BAY0 + 0.3, BAY1 - 0.3, 0.12
        ow = (b - a - (nm - 1) * mw) / nm
        return [(a + i * (ow + mw), a + i * (ow + mw) + ow) for i in range(nm)]
    meshU, mesh8 = split(6), split(8)
    holes = []
    for k in range(1, 8):
        for i, m in enumerate(mesh8 if k == 1 else meshU):
            if k >= 6 and i in (2, 3): continue
            holes.append([m[0], m[1], rowY(k), rowY(k) + 1.75])
    wall_holes(F, 'metal', BAY0, BAY1, DOOR_H + 1.3, TOP_SE, holes, 0.04, back=-0.2)
    for k in range(1, 3): hjoint(F, BAY0, BAY1, rowY(k) - 0.02, 0.04)
    for u in (BAY0 + 0.15, BAY1 - 0.15): vjoint(F, u, DOOR_H + 1.3, TOP_SE, 0.04)
    for h in holes:
        reveal(F, 'metal', h, -0.2, 0.04)
        fq(F, 'mesh', 'n', h[0], h[1], h[2], h[3], -0.16)
        fq(F, 'mesh', '-n', h[0], h[1], h[2], h[3], -0.17)
        if h[2] >= ZONE_C: continue
        nst = max(1, round((h[1] - h[0]) / 0.55))                      # mesh stiffeners (photo f2_1)
        for i in range(1, nst):
            u = h[0] + (h[1] - h[0]) * i / nst
            B.ebox('bars', F, u - 0.015, u + 0.015, -0.16, -0.13, h[2], h[3], faces='1,2,3')
        B.ebox('bars', F, h[0], h[1], -0.16, -0.13, (h[2] + h[3]) / 2 - 0.015, (h[2] + h[3]) / 2 + 0.015, faces='2,t,b')
    # emblem: raised plate with a geometric sunburst (half disc of rays over a hub)
    ea, eb = meshU[2][0] - 0.05, meshU[3][1] + 0.05
    ey0, ey1 = rowY(6) - 0.4, TOP_SE - 0.5
    box(F, 'metal', ea, eb, ey0, ey1, 0.04, 0.09, 'n,t,-t,y,-y')
    cu, cy = (ea + eb) / 2, ey0 + 1.2
    for r in range(9):
        ang = math.pi * (r + 0.5) / 9
        p0 = F.P(cu + 0.45 * math.cos(ang), 0.1, cy + 0.45 * math.sin(ang))
        p1 = F.P(cu + 1.55 * math.cos(ang), 0.1, cy + 1.55 * math.sin(ang))
        B.seg('maroon', p0, p1, 0.12, 0.03)
    B.seg('maroon', F.P(cu - 0.4, 0.11, cy), F.P(cu + 0.4, 0.11, cy), 0.06, 0.35)
    box(F, 'metal', BAY0 - 0.02, BAY1 + 0.02, TOP_SE - 0.12, TOP_SE, -0.3, 0.1, 'n,y')
    # sign fascia (letters from the JS sign atlas), EXIT / ENTER boards with red bars
    box(F, 'metal', BAY0 - 0.1, BAY1 + 0.1, DOOR_H, DOOR_H + 1.3, 0.04, 0.18, 'n,t,-t,y,-y')
    for u in ((EXIT[0] + EXIT[1]) / 2, (ENTER[0] + ENTER[1]) / 2):
        box(F, 'metal', u - 2.4, u + 2.4, DOOR_H - 0.55, DOOR_H, -0.4, 0.04, 'n,-y')
        box(F, 'maroon', u - 1.2, u + 1.2, DOOR_H - 0.85, DOOR_H - 0.7, -0.45, -0.35, 'n,-y,y')
    # booth pier with grilled cashier gate and pediment, raised planter
    box(F, 'precast', EXIT[1], ENTER[0], 0, DOOR_H, -0.3, 0.35, 'n,t,-t')
    bars(F, [36.35, 37.65, 0.5, 2.6], 0.37, 0.12, mid=True)
    box(F, 'precast', 36.2, 37.8, 2.6, 2.85, 0.35, 0.5, 'n,t,-t,y,-y')
    pa, pb = F.P(36.15, 0.5, 2.85), F.P(37.85, 0.5, 2.85)
    B.face('precast', [pa, pb, F.P(37.0, 0.5, 3.2)], F.dirv(0, 1, 0))
    box(F, 'precast', EXIT[1] - 0.6, ENTER[0] + 0.6, 0, 0.55, 0.35, 2.6, 'n,t,-t')
    # round stainless columns at the bay edges, yellow bollards (photo f2_1)
    for u in (BAY0 + 0.35, BAY1 - 0.35):
        c = F.P(u, 0.25, 0); B.cyl('metal', c[0], c[2], 0.42, 0, DOOR_H, 16, caps=False)
    for u in (EXIT[0] + 0.4, EXIT[1] - 0.25, ENTER[0] + 0.25, ENTER[1] - 0.4):
        c = F.P(u, 0.4, 0); B.cyl('yellow', c[0], c[2], 0.12, 0, 1.0, 8)


# ================================================================= east stair tower (glass, wide face NE)
def east_tower():
    se = frame(W(TE['s0'], TE['d0']), W(neS(TE['d0']) + 0.3, TE['d0']), NN)
    ne = frame(W(neS(TE['d0']) + 0.3, TE['d0']), W(neS(TE['d1']) + 0.3, TE['d1']))
    for F in (se, ne):
        Lf = F.len
        box(F, 'precast', 0, 0.45, 0, TE['cap'], -0.3, 0.02, 'n,t,-t')
        box(F, 'precast', Lf - 0.45, Lf, 0, TE['cap'], -0.3, 0.02, 'n,t,-t')
        curtain_z(F, 'glass', 0.45, Lf - 0.45, 3.3, TE['cap'], -0.1, 1.2, HH, 0.06, 0.1)
        for y in [3.3 + HH * k for k in range(1, 40) if 3.3 + HH * k < TE['cap'] - 0.2][1::2]:
            box(F, 'metal', 0.45, Lf - 0.45, y - 0.06, y + 0.06, -0.1, 0.22, 'n,y,-y')    # floor-line caps
        curtain(F, 'store', 0.45, Lf - 0.45, 0.15, 3.05, -0.12, 1.6, 2.9, 0.07, 0.1)
        box(F, 'metal', 0.4, Lf - 0.4, 3.05, 3.3, -0.12, 0.08, 'n,y,-y')
        box(F, 'metal', 0, Lf, TE['cap'], TE['top'], -0.1, 0.03, 'n')
        for u in [Lf * k / max(1, round(Lf / 2.0)) for k in range(1, max(1, round(Lf / 2.0)))]:
            vjoint(F, u, TE['cap'], TE['top'] - 0.1, 0.03)
        box(F, 'metal', -0.03, Lf + 0.03, TE['top'] - 0.1, TE['top'] + 0.05, -0.3, 0.06, 'n,y')
    F, u = ne, 5.2
    box(F, 'maroon', u - 2.2, u + 2.2, 3.35, 3.6, -0.1, 1.7, 'n,t,-t,y,-y')
    box(F, 'bars', u - 0.95, u + 0.95, 0.15, 2.45, -0.12, -0.05, 'n')
    ring = [W(TE['s0'], TE['d0']), W(neS(TE['d0']) + 0.3, TE['d0']), W(neS(TE['d1']) + 0.3, TE['d1']), W(TE['s0'], TE['d1'])]
    sw, nw = frame(ring[3], ring[0]), frame(ring[2], ring[3])
    for G in (sw, nw):
        fq(G, 'precast', 'n', 0, G.len, 26, TE['cap'], 0)
        box(G, 'metal', 0, G.len, TE['cap'], TE['top'], -0.02, 0.03, 'n')


# ================================================================= NE face (open deck) + jog walls
def ne_face():
    a, b = W(neS(TE['d1']), TE['d1']), P['n1']
    F = frame(a, b)
    Lf, uS = F.len, 3.0
    box(F, 'metal', 0, uS, 0, TE['top'], -0.3, 0.02, 'n,-n,y,t')
    for y in [H * k for k in range(1, 13) if H * k < TE['top']]: hjoint(F, 0, uS, y, 0.02)
    for u in (uS, uS + (Lf - uS) / 2, Lf):
        box(F, 'precast', u - 0.35, min(Lf, u + 0.35), 0, TOP_NE, -0.35, 0.05, 'n,t,-t,-n')
    for k in range(1, 10):
        y = H * k + HH
        y1 = TOP_NE - 0.15 if k == 9 else y + 1.05
        box(F, 'precast', uS, Lf, y - 0.35, y1, -0.3, 0, 'n,-n,y,-y')
        box(F, 'precast', uS, Lf, y1 - 0.12, y1, 0, 0.05, 'n,-y')                     # drip cap
        hjoint(F, uS, Lf, y + 0.2)
    curtain(F, 'store', uS + 0.35, Lf - 0.4, 0.15, 3.0, -0.15, 1.6, 2.85, 0.07, 0.1)
    box(F, 'precast', uS, Lf, 0, 0.15, -0.3, 0, 'n,y')
    box(F, 'precast', uS, Lf, 3.0, H + HH - 0.35, -0.3, 0, 'n,-n,-y')
    box(F, 'maroon', -0.05, Lf + 0.05, TOP_NE - 0.15, TOP_NE, -0.35, 0.06, 'n,y,-y')
    for p, q in [(P['n1'], P['n2']), (P['n2'], P['n3'])]:
        G = frame(p, q); box(G, 'precast', 0, G.len, 0, TOP_NE, -0.3, 0, 'n,y')


# ================================================================= NW face (busway side; no imagery: sloped spandrels)
def nw_face():
    F = frame(P['n3'], P['w'])
    Lf = F.len
    sAt = lambda u: SD(*(lambda p: (p[0], p[2]))(F.P(u, 0, 0)))[0]
    s0, s1 = sAt(0), sAt(Lf)
    uAt = lambda s: Lf * (s - s0) / (s1 - s0)
    uS1, uS0 = uAt(S1), uAt(S0)
    yNWu = lambda k, u: yNW(k, sAt(u))
    np_ = 8
    for i in range(np_ + 1):
        u = Lf * i / np_
        box(F, 'precast', max(0, u - 0.35), min(Lf, u + 0.35), 0, yNW(9, sAt(u)) + 1.1 if i <= 7 else TOP_SW, -0.35, 0.05, 'n,t,-t,-n,y')
    segs = [(0, uS1), (uS1, uS0), (uS0, Lf)]
    for k in range(10):
        for ua, ub in segs:
            if k == 9 and ua >= uS0 - 0.01: continue
            ya, yb = yNWu(k, ua + 0.001), yNWu(k, ub - 0.001)
            e9 = 0.05 if k == 9 else 0
            strip(F, 'precast', ua, ub, 0 if k == 0 else ya - 0.35, 0 if k == 0 else yb - 0.35, ya + 1.05 + e9, yb + 1.05 + e9, -0.3, 0)
            strip(F, 'precast', ua, ub, ya + 0.93 + e9, yb + 0.93 + e9, ya + 1.05 + e9, yb + 1.05 + e9, 0, 0.05, 'n,-y')   # drip cap
    strip(F, 'precast', uS0, Lf, 9 * H - 0.35, 9 * H - 0.35, TOP_SW, TOP_SW, -0.3, 0)
    box(F, 'metal', uS0, Lf + 0.05, TOP_SW, TOP_SW + 0.12, -0.35, 0.05, 'n,y')


# ================================================================= SW slanted face (ribbon slits), drum, notch
def sw_face():
    F = frame(P['w'], P['d0'])
    Lf = F.len
    holes = []
    for m in range(1, 9):
        y = H * m
        holes += [[1.2, 17.2, y + 1.15, y + 2.05], [18.2, 19.1, y + 1.15, y + 2.05]]
    wall_holes(F, 'precast', 0, Lf, 0, TOP_SW, holes, 0)
    for h in holes:
        reveal(F, 'precast', h, -0.3, 0)
        if h[2] < ZONE_C: box(F, 'precast', h[0] - 0.05, h[1] + 0.05, h[2] - 0.08, h[2], 0, 0.05, 'n,y,t,-t')      # sill (zone A/B)
    for m in range(1, 10): hjoint(F, 0, Lf, H * m + 0.5)
    box(F, 'metal', -0.05, Lf, TOP_SW, TOP_SW + 0.12, -0.35, 0.05, 'n,y')
    # louvred service opening
    wall_r = [6.0, 9.0, 0.3, 2.6]
    for j in range(9):
        y = 0.4 + 2.1 * j / 8
        B.quad('bars', F.P(6.0, -0.05, y - 0.06), F.P(9.0, -0.05, y - 0.06), F.P(9.0, -0.15, y + 0.06), F.P(6.0, -0.15, y + 0.06), F.dirv(0, 1, 1))
    box(F, 'bars', 6.0, 9.0, 0.3, 2.6, -0.2, -0.17, 'n')
    # drum: blank precast with level joints, coping
    i0 = next(i for i, p in enumerate(POLY) if p == [40.8, 433.4])
    arc = [tuple(p) for p in POLY[i0 - 1:]][::-1]
    pts = [P['d0']] + sorted([p for p in arc if p not in (P['d0'], P['d1'])]) + [P['d1']]
    for i in range(len(pts) - 1):
        G = frame(pts[i], pts[i + 1])
        fq(G, 'precast', 'n', 0, G.len, 0, TOP_SW, 0)
        for m in range(1, 19):
            if HH * m < ZONE_C or m % 2 == 0: hjoint(G, 0, G.len, HH * m + 0.5)
        box(G, 'metal', -0.03, G.len + 0.03, TOP_SW, TOP_SW + 0.12, -0.35, 0.05, 'n,y')
    G = frame(P['d1'], P['k1']); box(G, 'precast', 0, G.len, 0, TOP_SW, -0.3, 0, 'n,y')


# ================================================================= south stair tower (recessed, glass front, maroon canopy)
def south_tower():
    back = W(0.3, 5.75); back2 = SD(*P['k1'])
    ring = [P['t1'], P['t2'], W(0.3, SD(*P['t2'])[1]), back, W(back2[0], 5.75), P['k1'], P['k2']]
    front = frame(P['t1'], P['t2']); Lf = front.len
    pil, pilR = 1.2, 2.4
    box(front, 'precast', 0, pil, 0, TS['cap'], -0.3, 0.05, 'n,t,-t')
    box(front, 'precast', Lf - pilR, Lf, 0, TS['cap'], -0.3, 0.05, 'n,t,-t')
    for G in (front,):
        for y in [H * m + 0.5 for m in range(1, 11)]:
            if y < ZONE_C: hjoint(G, 0, pil, y, 0.05); hjoint(G, Lf - pilR, Lf, y, 0.05)
    curtain_z(front, 'glass_clear', pil, Lf - pilR, 3.6, TS['cap'], -0.1, 1.05, HH, 0.05, 0.1, mat='white')
    y = 3.6 + HH                                                                   # fins at every stair landing (photos f1_2, f0_3)
    while y < TS['cap']:
        box(front, 'white', pil, Lf - pilR, y - 0.06, y + 0.06, -0.1, 0.3, 'n,y,-y,t,-t')          # light fins
        y += HH
    curtain(front, 'glass_clear', pil, Lf - pilR, 0.15, 3.45, -0.12, 1.2, 3.3, 0.07, 0.1, mat='white')
    box(front, 'maroon', pil - 0.4, Lf - pilR + 0.6, 3.4, 3.62, -0.1, 1.6, 'n,t,-t,y,-y')          # canopy
    box(front, 'metal', Lf - pilR + 0.5, Lf - pilR + 1.0, 1.0, 1.9, 0.05, 0.3, 'n,t,-t,y')         # emergency phone box
    box(front, 'metal', 0, Lf, TS['cap'], TS['top'], -0.1, 0.06, 'n')
    box(front, 'metal', -0.03, Lf + 0.03, TS['top'] - 0.1, TS['top'] + 0.05, -0.3, 0.08, 'n,y')
    sides = [frame(P['k2'], P['t1']), frame(P['k1'], P['k2']), frame(ring[3], ring[4]), frame(ring[2], ring[3])]
    for i, G in enumerate(sides):
        if i <= 1:
            curtain_z(G, 'glass_clear', 0.2, G.len - 0.2, 3.6, TS['cap'], -0.08, 1.2, HH, 0.05, 0.08, mat='white')
            curtain(G, 'glass_clear', 0.2, G.len - 0.2, 0.15, 3.6, -0.1, 1.2, 3.45, 0.06, 0.08, mat='white')
        else:
            fq(G, 'precast', 'n', 0, G.len, TOP_SW - 0.5, TS['cap'], 0)
        box(G, 'metal', 0, G.len, TS['cap'], TS['top'], -0.02, 0.04, 'n')
    jog = frame(P['t2'], P['s']); box(jog, 'precast', 0, jog.len, 0, TOP_SW, -0.2, 0, 'n')


# ================================================================= split-line fill under the raised NW ground deck, roof light poles
def structure_bits():
    for i in range(6):
        sa, sb = S0 + (S1 - S0) * i / 6, S0 + (S1 - S0) * (i + 1) / 6
        p, q = W(sa, DS), W(sb, DS)
        B.quad('precast', (p[0], 0, p[1]), (q[0], 0, q[1]), (q[0], yNW(0, sb), q[1]), (p[0], yNW(0, sa), p[1]), (NN[0], 0, NN[1]))
    ySE = lambda k, s: H * k + HH * min(1, max(0, (s - S0) / (S1 - S0)))
    for s, d, nw in [(16, 8.7, 0), (36, 8.7, 0), (56, 8.7, 0), (22, 27.3, 1), (46, 27.3, 1)]:
        c = W(s, d); y = yNW(9, s) if nw else ySE(9, s)
        B.cyl('metal', c[0], c[1], 0.1, y + 0.6, y + 4.5, 8, caps=False)
        B.seg('metal', (c[0] - T[0] * 0.55, y + 4.42, c[1] - T[1] * 0.55), (c[0] + T[0] * 0.55, y + 4.42, c[1] + T[1] * 0.55), 0.12, 0.1)


def main():
    col = bpy.data.collections.get('renaissance-garage') or bpy.context.scene.collection
    for ob in list(bpy.data.objects):
        nm = ob.name
        keep = any(k in nm for k in ('rnDeck', 'rnCeil')) or nm.startswith('deck_')
        if ob.get('gen') or not keep:
            bpy.data.objects.remove(ob, do_unlink=True)
    for ob in list(bpy.data.objects):
        if 'rnDeck' in ob.name: ob.name = 'deck_slabs_barriers_columns_roofs'
        elif 'rnCeil' in ob.name: ob.name = 'deck_soffits_lampheads'
    for me in list(bpy.data.meshes):
        if me.users == 0: bpy.data.meshes.remove(me)
    se_face(); east_tower(); ne_face(); nw_face(); sw_face(); south_tower(); structure_bits()
    print('FACADE TRIS', B.tris(), {k: sum(len(f) - 2 for f in v['f']) for k, v in B.mats.items()})
    B.write(col, {k: MAT[k] for k in B.mats}, 'facade')
    for m in list(bpy.data.materials):
        if m.users == 0: bpy.data.materials.remove(m)
    bpy.ops.wm.save_mainfile()


main()
