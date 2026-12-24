# Speare Hall: headless Blender facade build (re-runnable).
#   blender -b assets/blender/north/speare-hall.blend --python research/buildings/speare-hall/facades.py [-- <js-export.glb>]
#   blender -b assets/blender/north/speare-hall.blend --python tools/blender/blend2glb.py -- assets/glb/north/speare-hall.glb
# The .blend keeps the JS-built site / sign meshes ("speare-hall-site:*": U-court, fence, N terrace + stair + ramp,
# black canopy at the E wing N end, red N banners) in the collection speare-hall_site_js; the optional GLB argument
# (node tools/export-glb.mjs --only=speare-hall) is only needed when that collection is missing.
# Everything else (both wings, commons arcade block, roofs, penthouses) is rebuilt here as modelled geometry.
# Measurements: research/buildings/speare-hall/spec.md (Mapillary 2026-11 panoramas, BPDA BOS-IFB09-OZVWE-4WEEK).
import bpy, sys, os, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import importlib, fkit; importlib.reload(fkit)
from fkit import Kit, Frame, edges_of, bays

SLUG = 'speare-hall'
REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..'))
OUT = os.path.join(REPO, 'assets/blender/north/speare-hall.blend')
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
fkit.setup(SLUG, argv[0] if argv else None)
rnd = random.Random(341)

K = Kit(SLUG)
K.mat('brick_white_painted', '#ddd8cd', 0.9)        # white painted / glazed brick (sunlit #e3dbce)
K.mat('spandrel_charcoal', '#2b2d2f', 0.6, 0.2)     # dark spandrel panels, bay back walls
K.mat('frame_dark_bronze', '#2a2826', 0.45, 0.5)    # window frames, mullions, door frames
K.mat('glassLit', '#262d33', 0.12, 0.3, name='glassLit_speare')
K.mat('glass', '#20262b', 0.12, 0.3, name='glass_speare')
K.mat('castStone_buff', '#d3cdbf', 0.8)             # arch surrounds, imposts, door canopy
K.mat('plaster_soffit', '#c9c3b6', 0.9)             # arch soffits / bay reveals
K.mat('metal_coping_dark', '#3a3a39', 0.5, 0.6)
K.mat('roof_membrane_grey', '#a9a7a1', 0.95)
K.mat('roof_membrane_dark', '#5a5a58', 0.95)
K.mat('panel_lightgrey', '#cfcac0', 0.7, 0.2)       # penthouse cladding, AC grilles
K.mat('concrete_paving', '#8d8a84', 0.95)

# ------------------------------------------------------------------ vertical rhythm (spec.md)
SILLS = [0.5, 3.4, 6.3, 9.2, 12.1]; WIN_H = 1.75; STRIP_TOP = 14.0; STRIP_D = 0.15
LOW_H = 7.0; RECESS = 4.0

def sub(a, b): return (a[0] - b[0], a[1] - b[1])
def dot(a, b): return a[0] * b[0] + a[1] * b[1]
def intersect(p1, p2, p3, p4):
    d1, d2 = sub(p2, p1), sub(p4, p3); den = d1[0] * d2[1] - d1[1] * d2[0]
    t = ((p3[0] - p1[0]) * d2[1] - (p3[1] - p1[1]) * d2[0]) / den
    return (p1[0] + d1[0] * t, p1[1] + d1[1] * t)

# OSM w181033637
P = [(-71.7, -96.6), (-58.5, -103.7), (-46.9, -110.0), (-19.0, -125.2), (1.5, -87.7), (-13.9, -79.3), (-24.1, -98.0),
     (-29.2, -95.2), (-45.5, -86.3), (-44.9, -85.2), (-35.3, -67.6), (-51.2, -59.0)]
NW, NE, S1, S2 = P[0], P[3], (-45.5, -86.3), (-24.1, -98.0)
wSE, wSE2, eSW, eSE = (-51.2, -59.0), (-35.3, -67.6), (-13.9, -79.3), (1.5, -87.7)
nL = math.hypot(*sub(NE, NW)); nDir = ((NE[0] - NW[0]) / nL, (NE[1] - NW[1]) / nL)
nIn = (-nDir[1], nDir[0])
if dot(nIn, sub(S1, NW)) < 0: nIn = (-nIn[0], -nIn[1])
wN = intersect(wSE2, S1, NW, NE); eN = intersect(eSW, S2, NW, NE)
NW2 = (NW[0] + nIn[0] * RECESS, NW[1] + nIn[1] * RECESS); NE2 = (NE[0] + nIn[0] * RECESS, NE[1] + nIn[1] * RECESS)
mN1 = intersect(wSE2, S1, NW2, NE2); mN2 = intersect(eSW, S2, NW2, NE2)
west, east, mid = [NW, wSE, wSE2, wN], [eN, eSW, eSE, NE], [S1, S2, mN2, mN1]


def glass_key():
    return 'glassLit' if rnd.random() < 0.45 else 'glass'


def zone(y):
    """detail zone by sill height (FACADE_CLOUD_BRIEF: A grade-8 m full, B 8-12 m frame + main mullions, C above 12 m
    one inset dark panel)"""
    return 'A' if y < 8.0 else 'B' if y < 12.0 else 'C'


def window(F, a, b, y0, y1, wb, mull=(), transom=None):
    """frame + glass unit standing on the strip's back plane wb (front of frame at wb + 0.08)"""
    t, gw, fw = 0.05, wb + 0.035, wb + 0.08
    z = zone(y0)
    K.quad(glass_key(), F, [(a, y0, gw), (b, y0, gw), (b, y1, gw), (a, y1, gw)])
    if z == 'C':      # one inset dark panel; the strip recess gives the relief
        return
    K.box('frame_dark_bronze', F, a, b, y1 - t, y1, wb, fw, 'fd')
    K.box('frame_dark_bronze', F, a, b, y0, y0 + t, wb, fw, 'ft')
    K.box('frame_dark_bronze', F, a, a + t, y0 + t, y1 - t, wb, fw, 'fr')
    K.box('frame_dark_bronze', F, b - t, b, y0 + t, y1 - t, wb, fw, 'fl')
    for f in mull:
        m = a + (b - a) * f
        K.box('frame_dark_bronze', F, m - 0.025, m + 0.025, y0 + t, y1 - t, gw, fw - 0.01, 'flr' if z == 'A' else 'f')
    if z == 'A':
        if transom is not None:
            K.box('frame_dark_bronze', F, a + t, b - t, transom - 0.025, transom + 0.025, gw, fw - 0.01, 'ftd')
        # metal sill flashing projecting slightly over the spandrel below
        K.box('frame_dark_bronze', F, a - 0.02, b + 0.02, y0 - 0.06, y0, wb, fw + 0.03, 'ftd')


def strip(F, ops, u, sw, lowY=0.0, mull=(), transom=False, skipGround=False):
    """recessed vertical window strip: charcoal back panel + 5 windows (1960s steel units)"""
    u0, u1 = u - sw / 2, u + sw / 2
    ops.append(dict(u0=u0, u1=u1, y0=lowY, y1=STRIP_TOP, depth=STRIP_D, back='spandrel_charcoal'))
    for i, y in enumerate(SILLS):
        if y < lowY or (i == 0 and skipGround): continue
        y1 = y + WIN_H
        window(F, u0 + 0.06, u1 - 0.06, y, y1, -STRIP_D, mull, y1 - 0.5 if transom else None)
    # thin horizontal joints of the spandrel panels at each floor line
    for y in SILLS[1:]:
        fl = y - 0.55
        if lowY < fl < 8.0: K.box('frame_dark_bronze', F, u0, u1, fl - 0.015, fl + 0.015, -STRIP_D, -STRIP_D + 0.02, 'ftd')


def wing_wall(F, ops, H):
    K.wall('brick_white_painted', F, 0, F.len, 0, H - 0.4, ops)
    K.box('metal_coping_dark', F, -0.05, F.len + 0.05, H - 0.4, H + 0.04, -0.3, 0.05, 'fbtd')


def wof(F, p): return F.w_of(p)

# ================================================================== wings
wings = [dict(poly=west, H=16.0, inner=(wSE2, wN)), dict(poly=east, H=15.6, inner=(eSW, eN))]
for wg in wings:
    for F in edges_of(wg['poly']):
        ops = []
        isInner = abs(wof(F, wg['inner'][0])) < 0.3 and abs(wof(F, wg['inner'][1])) < 0.3
        if F.len < 25:      # wing ends: 3 strips x 2.23 m at 3.42 m pitch, narrow-wide-narrow lights
            for du in (-3.42, 0, 3.42):
                strip(F, ops, F.len / 2 + du, 2.23, mull=(0.27, 0.73))
        else:               # long sides: 12 strips x 1.6 m, centre mullion + transom
            lo = hi = 0; doorU = None
            if isInner:
                uS = F.u_of(S1 if wg['poly'] is west else S2); uN = F.u_of(mN1 if wg['poly'] is west else mN2)
                lo, hi = min(uS, uN), max(uS, uN)
                uSouth = F.u_of(wg['inner'][0])
                doorU = uS + math.copysign(1.8, uSouth - uS)
            us = bays(F, 12, 0)
            doorStrip = min(us, key=lambda c: abs(c - doorU)) if doorU is not None else None
            for u in us:
                hidden = isInner and lo - 0.8 < u < hi + 0.8
                strip(F, ops, u, 1.6, lowY=LOW_H + 0.2 if hidden else 0.0, mull=(0.5,), transom=True, skipGround=u == doorStrip)
                if u == doorStrip:   # courtyard door (glazed, bronze frame) + flat cast-stone canopy
                    a, b = u - 0.72, u + 0.72
                    K.quad('glass', F, [(a + 0.05, 0.2, -0.12), (b - 0.05, 0.2, -0.12), (b - 0.05, 2.5, -0.12), (a + 0.05, 2.5, -0.12)])
                    K.box('frame_dark_bronze', F, a, b, 2.5, 2.58, -0.15, -0.06, 'fd')
                    for s in (a, u - 0.03, b - 0.06):
                        K.box('frame_dark_bronze', F, s, s + 0.06, 0.2, 2.5, -0.15, -0.06, 'flr')
                    K.box('castStone_buff', F, u - 1.0, u + 1.0, 2.6, 2.78, 0, 1.25)
                    K.box('concrete_paving', F, u - 1.0, u + 1.0, 0.0, 0.2, 0, 1.0, 'ftlr')
                if not isInner:   # through-wall AC sleeves with louvred grilles beside the strip (floors 2-4)
                    for k in (1, 2, 3):
                        g0, g1, gy = u - 0.8 - 0.62, u - 0.8 - 0.08, SILLS[k] + 0.25
                        ops.append(dict(u0=g0, u1=g1, y0=gy, y1=gy + 0.45, depth=0.04))
                        K.quad('panel_lightgrey', F, [(g0, gy, -0.04), (g1, gy, -0.04), (g1, gy + 0.45, -0.04), (g0, gy + 0.45, -0.04)])
                        for j in range(4 if gy < 8.0 else 0):
                            yy = gy + 0.06 + j * 0.1
                            K.box('panel_lightgrey', F, g0 + 0.02, g1 - 0.02, yy, yy + 0.03, -0.04, -0.01, 'ft')
        wing_wall(F, ops, wg['H'])
    K.hpoly('roof_membrane_grey', wg['poly'], wg['H'] - 0.35)

# ================================================================== commons block: 7-bay arcades S (court) and N
BAY_D, PIER, END, SEG = 1.0, 0.62, 0.9, 12
for F in edges_of(mid):
    isS = abs(wof(F, S1)) < 0.3 and abs(wof(F, S2)) < 0.3
    isN = abs(wof(F, mN1)) < 0.3 and abs(wof(F, mN2)) < 0.3
    if not (isS or isN): continue            # the sides are inside the wings
    y0 = 0.9 if isN else 0.2
    spring = y0 + (4.0 if isN else 4.3)
    us = bays(F, 7, END); r = ((F.len - 2 * END) / 7 - PIER) / 2
    ops = []
    for i, u in enumerate(us):
        top = spring + r
        ops.append(dict(u0=u - r, u1=u + r, y0=y0, y1=top, depth=BAY_D))
        K.arch_front('brick_white_painted', F, u, spring, r, 0.0, SEG)
        K.arch_soffit('plaster_soffit', F, u, spring, r, -BAY_D, 0.0, SEG)
        # cast-stone surround: arch ring, jamb strips, imposts, keyless
        K.arch_ring('castStone_buff', F, u, spring, r, 0.18, 0.0, 0.04, SEG)
        for s in (-1, 1):
            e = u + s * r
            K.box('castStone_buff', F, min(e, e + s * 0.18), max(e, e + s * 0.18), y0, spring, 0.0, 0.04, 'flrt')
            K.box('castStone_buff', F, min(e - s * 0.04, e + s * 0.26), max(e - s * 0.04, e + s * 0.26), spring - 0.22, spring, 0.0, 0.08, 'fblrtd')
        # recessed bay: dark back wall with glazed double door, side lights and arched fanlight glazing
        wb = -BAY_D
        K.quad('spandrel_charcoal', F, [(u - r, y0, wb), (u + r, y0, wb), (u + r, top, wb), (u - r, top, wb)])
        gw, fw = wb + 0.03, wb + 0.09
        dh = y0 + 2.4
        for a, b, kind in ((u - 0.85, u, 'glassLit'), (u, u + 0.85, 'glassLit'), (u - r + 0.1, u - 0.85, 'glass'), (u + 0.85, u + r - 0.1, 'glass')):
            if b - a > 0.1: K.quad(kind, F, [(a, y0, gw), (b, y0, gw), (b, dh, gw), (a, dh, gw)])
        # fanlight: glazing in the arch above the transom (rect up to spring + semicircle fan)
        K.quad('glass', F, [(u - r + 0.1, dh + 0.12, gw), (u + r - 0.1, dh + 0.12, gw), (u + r - 0.1, spring, gw), (u - r + 0.1, spring, gw)])
        for k in range(SEG):
            a0, a1 = math.pi * k / SEG, math.pi * (k + 1) / SEG
            rr = r - 0.1
            K.face('glass', [F.p(u, spring, gw), F.p(u - math.cos(a0) * rr, spring + math.sin(a0) * rr, gw),
                             F.p(u - math.cos(a1) * rr, spring + math.sin(a1) * rr, gw)], F.local_dir((0, 0, 1)))
        for m in (u - r + 0.1, u - 0.85, u, u + 0.85, u + r - 0.1):
            K.box('frame_dark_bronze', F, m - 0.04, m + 0.04, y0, dh + 0.12, gw - 0.01, fw, 'flr')
        K.box('frame_dark_bronze', F, u - r, u + r, dh, dh + 0.12, gw - 0.01, fw, 'ftd')
        for m in (u - r * 0.5, u + r * 0.5):        # fanlight bars
            K.box('frame_dark_bronze', F, m - 0.03, m + 0.03, dh + 0.12, spring + r * 0.8, gw - 0.01, fw - 0.02, 'flr')
        K.box('frame_dark_bronze', F, u - 0.02, u + 0.02, dh + 0.12, top - 0.1, gw - 0.01, fw - 0.02, 'flr')
    # openings: jambs only up to the spring (the arch soffit closes the top)
    K.wall('brick_white_painted', F, 0, F.len, 0, LOW_H - 0.3, [dict(o, depth=BAY_D, sill_mat='concrete_paving') for o in ops], reveal='plaster_soffit')
    K.box('metal_coping_dark', F, 0, F.len, LOW_H - 0.3, LOW_H + 0.04, -0.3, 0.05, 'fbtd')
K.hpoly('roof_membrane_dark', mid, LOW_H - 0.3)

# ================================================================== rooftop penthouses / mech boxes
# BPDA corners translated onto the OSM outline by (+3.4, +1.2) (spec.md); light grey panel boxes with dark coping
def pent(pts, top, base):
    q = [(x + 3.4, z + 1.2) for x, z in pts]
    a, b, c, d = q
    cx, cz = sum(p[0] for p in q) / 4, sum(p[1] for p in q) / 4
    m1, m2 = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2), ((c[0] + d[0]) / 2, (c[1] + d[1]) / 2)
    L, W = math.hypot(m2[0] - m1[0], m2[1] - m1[1]), math.hypot(b[0] - a[0], b[1] - a[1])
    al = ((m2[0] - m1[0]) / L, (m2[1] - m1[1]) / L)
    L, W = max(L, 1.5), max(W, 1.5)
    Fp = K.rot_box('panel_lightgrey', cx, cz, al, L, W, base, top - 0.15, 'fblr')
    K.box('metal_coping_dark', Fp, -0.04, L + 0.04, top - 0.15, top, -0.04, W + 0.04, 'fblrt')
pent([(-67, -97), (-63, -99), (-55, -84), (-59, -82)], 19.3, 15.7)
pent([(-52, -70), (-48, -72), (-47, -69), (-51, -67)], 18.8, 15.7)
pent([(-30, -117), (-26, -119), (-18, -103), (-22, -101)], 19.5, 15.3)
pent([(-19, -100), (-17, -101), (-16, -98), (-18, -97)], 20.4, 15.3)
pent([(-15, -90), (-11, -92), (-10, -89), (-14, -87)], 18.5, 15.3)

tris = K.flush()
fkit.save(OUT)
