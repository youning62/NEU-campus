"""Columbus Parking Garage: exterior facades as modelled geometry (facade campaign, 2026-12-23).

Run (headless, from the repo root):
  blender -b assets/blender/columbus/columbus-garage.blend --python research/buildings/columbus-garage/facades.py
  blender -b assets/blender/columbus/columbus-garage.blend --python tools/blender/blend2glb.py -- assets/glb/columbus/columbus-garage.glb

The .blend keeps the deck structure exported from the JS module (objects deck_*: slabs, covered deck tops, soffits,
ramps, split barriers; materials Material_4/5/6 keep their JS night behaviour via neuNight). Everything else - the
perimeter facades, party wall, interior columns, roof fence and light poles, the glass stair tower (NE/SW faces + gabled
roof) and the rail-side precast tower - is regenerated here on every run (objects tagged gen=1).
Walk-route dressing (795 door facade, lobby, rail-tower glazing, gate), signs and night light pools stay in JS /
columbus-garage-walk.glb (tagged b/columbus-garage:keep, so the GLB swap leaves them).

Measurements: research/buildings/columbus-garage/spec.md (rectified Mapillary 1850508149316314, Columbus Ave face):
levels 3.1 m (outer 0..15.5 roof, inner +1.55), spandrels 2.0 m (deck-0.9 .. deck+1.1) with a projecting chamfered
cap, a mid groove and a lower ledge, clear openings 1.1 m, base 1.12 m, red round-bar grilles in the ground openings,
piers set back 0.12 m behind the spandrel face, corner piers 1.0 m flush, sealant joints every ~3 m.
"""
import os, sys, math
import bpy
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import importlib, geomkit
importlib.reload(geomkit)
from geomkit import Edge, Batch, material, point_in_poly

# ------------------------------------------------------------------ measured data (shared with columbus-garage.js)
POLY = [[246.8, 242.5], [183.3, 184.5], [218.9, 145.2], [216.0, 142.7], [221.4, 136.7], [225.4, 132.4], [227.7, 134.7], [242.2, 118.7], [263.9, 138.5], [260.4, 142.5], [265.3, 147.3], [263.3, 149.4], [237.4, 176.4], [234.7, 179.2], [230.8, 183.3], [268.9, 218.1], [271.6, 220.6], [268.9, 223.6], [267.4, 225.2], [264.7, 222.8]]
SQUASH = [[263.3, 149.4], [275.6, 150.5], [274.9, 158.3], [275.1, 166.9], [275.8, 176.8], [277.1, 184.1], [279.3, 195.3], [281.5, 202.8], [268.0, 207.8], [259.3, 199.8], [261.5, 197.3], [237.4, 176.4]]
O, U, N = (183.3, 184.5), (0.73837, 0.67442), (0.67442, -0.73837)
W = lambda s, d: (O[0] + U[0] * s + N[0] * d, O[1] + U[1] * s + N[1] * d)
def L(x, z):
    rx, rz = x - O[0], z - O[1]
    return (rx * U[0] + rz * U[1], rx * N[0] + rz * N[1])

F, OFF = 3.1, 1.55
SPLIT_D, SPLIT_S = 16.45, 17.5
YO = [k * F for k in range(6)]
YI = [y + OFF for y in YO]
PARA_O, PARA_I = YO[5] + 1.1, YI[5] + 1.1
is_inner = lambda s, d: s >= SPLIT_S and d >= SPLIT_D
RAMP_B = dict(d0=72.5, d1=79.5)
TOWER_E = dict(s0=82.6, s1=89.5, d0=26.6, d1=32.9, wall=18.8, apex=20.6)
TOWER_N = dict(s0=-4.1, s1=2.0, d0=53.0, d1=66.8, h=22.4)
ENTR = ((230.8, 183.3), (237.4, 176.4))

# facade section (from the rectified photo)
SP_LO, SP_HI = 0.9, 1.1          # spandrel = deck - 0.9 .. deck + 1.1  (2.0 m); opening deck+1.1 .. next deck-0.9 (1.1 m)
BASE_H = 1.12                    # ground base height above the ground deck
SLIT = 0.25                      # crossover bay: slit at the top of each outer opening row
PIER_W, PIER_END = 0.6, 1.0
JOINT = 3.0                      # sealant joint spacing in spandrels / base

# ------------------------------------------------------------------ materials (honest names; colours from sunlit photos)
MAT = dict(
    precast=material('precast_tan', '#a99284', 0.9),
    joint=material('sealant_joint', '#6b6058', 0.8),
    red=material('steel_red_painted', '#8a2a26', 0.55, 0.3),
    dark=material('steel_dark', '#2c3034', 0.6, 0.4),
    alu=material('aluminum_grey', '#c4c8cb', 0.4, 0.6),
    glass=material('glass_stair_tower', '#a9bcc6', 0.06, 0.3, alpha=0.4, double=True),
    white=material('panel_white', '#e6e6e2', 0.7),
    lamp=material('lampLed_pole', '#f4f1ea', 0.5, emit='#ffd9a0', emit_strength=0.0,
                  props={'neuNight': '{"day":["#ffd9a0",0],"night":["#ffd9a0",1.6],"t0":0,"t1":1}'}),
)
B = Batch()
P = MAT  # alias


def spandrel_profile(yb, yt, back=-0.3):
    """Closed (o, y) section of one spandrel panel: lower ledge, face, groove, face, chamfered cap."""
    return [(back, yb), (-0.02, yb), (-0.02, yb + 0.45), (0.05, yb + 0.45), (0.05, yb + 0.58), (0.0, yb + 0.62),
            (0.0, yt - 0.76), (-0.03, yt - 0.76), (-0.03, yt - 0.70), (0.0, yt - 0.70), (0.0, yt - 0.22),
            (0.06, yt - 0.20), (0.06, yt - 0.06), (0.02, yt), (back, yt)]


def base_profile(yb, yt, back=-0.3):
    return [(back, yb), (0.03, yb), (0.03, yt - 0.12), (0.06, yt - 0.10), (0.06, yt - 0.02), (0.03, yt), (back, yt)]


def tall_profile(yb, yt, back=-0.3):
    """Crossover bay: tall solid panel between slits, cap + groove only."""
    return [(back, yb), (0.0, yb), (0.0, yt - 0.76), (-0.03, yt - 0.76), (-0.03, yt - 0.70), (0.0, yt - 0.70), (0.0, yt - 0.22),
            (0.06, yt - 0.20), (0.06, yt - 0.06), (0.02, yt), (back, yt)]


def joints(e, t0, t1, y0, y1):
    n = max(1, round((t1 - t0) / JOINT))
    for k in range(1, n):
        t = t0 + (t1 - t0) * k / n
        B.ebox('joint', e, t - 0.012, t + 0.012, 0.0, 0.07, y0 + 0.01, y1 - 0.01, faces='2,1,3')


ZONE_A, ZONE_C = 8.0, 12.0        # detail by height (brief 2026-12-23): A full, B simplified, C relief + colour only


def simple_profile(yb, yt, back=-0.3):
    """Zone C: spandrel as a plain extrusion with the projecting cap (reads from the ground)."""
    return [(back, yb), (0.0, yb), (0.0, yt - 0.2), (0.06, yt - 0.2), (0.06, yt), (back, yt)]


def panel(e, t0, t1, y0, y1, kind='sp'):
    zone = 'A' if y1 <= ZONE_A + 0.5 else ('B' if y0 < ZONE_C else 'C')
    if zone == 'C':
        prof = simple_profile(y0, y1)
    elif zone == 'B' and kind == 'sp':
        prof = tall_profile(y0, y1)                    # cap + groove, no lower ledge
    else:
        prof = {'sp': spandrel_profile, 'base': base_profile, 'tall': tall_profile}[kind](y0, y1)
    B.sweep('precast', e, t0, t1, prof)
    if zone != 'A': return                             # sealant joints only at pedestrian level
    if kind == 'sp': joints(e, t0, t1, y0 + 0.62, y1 - 0.22)
    elif kind == 'base': joints(e, t0, t1, y0, y1 - 0.12)
    else: joints(e, t0, t1, y0, y1 - 0.22)


def grille(e, t0, t1, y0, y1):
    """Red-painted steel grille: round-ish horizontal bars (6) on vertical posts ~1.6 m apart, set 0.15 m back."""
    o = -0.15
    nb = 6
    for k in range(nb):
        y = y0 + 0.12 + (y1 - y0 - 0.24) * k / (nb - 1)
        B.seg('red', e.P(t0, o, y), e.P(t1, o, y), 0.045, 0.045, faces='sides')
    npost = max(1, round((t1 - t0) / 1.6))
    for k in range(npost + 1):
        t = t0 + 0.04 + (t1 - t0 - 0.08) * k / npost
        B.ebox('red', e, t - 0.03, t + 0.03, o - 0.04, o + 0.02, y0, y1, faces='1,2,3')
    B.ebox('red', e, t0, t1, o - 0.04, o + 0.02, y1 - 0.05, y1, faces='0,2,b')   # top flat


# ------------------------------------------------------------------ perimeter facades
def build_perimeter():
    poly = [p for p in POLY if not (p[0] == 234.7 and p[1] == 179.2)]
    fence = []
    edges = []
    for i in range(len(poly)):
        a, b = poly[i], poly[(i + 1) % len(poly)]
        ln = math.hypot(b[0] - a[0], b[1] - a[1])
        if ln < 1.5: continue
        tx, tz = (b[0] - a[0]) / ln, (b[1] - a[1]) / ln
        nx, nz = -tz, tx
        mx, mz = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
        if point_in_poly(mx + nx * 0.4, mz + nz * 0.4, POLY): nx, nz = -nx, -nz
        ms, md = L(mx, mz)
        if ms > TOWER_E['s0'] - 0.5 and md > TOWER_E['d0'] - 0.2: continue
        if ms < -0.5 and TOWER_N['d0'] - 0.5 < md < TOWER_N['d1'] + 0.5: continue
        if abs(ms) < 2.5 and abs(md - 53.0) < 0.5 and ln < 5: continue
        if abs(ms + 2.4) < 2 and abs(md - 66.8) < 0.5 and ln < 5: continue
        e = Edge(tuple(a), tuple(b), (nx, nz))
        e.ms, e.md = ms, md
        near = lambda p, q: math.hypot(p[0] - q[0], p[1] - q[1]) < 0.3
        e.party = any((near(SQUASH[j], b) and near(SQUASH[(j + 1) % len(SQUASH)], a)) or (near(SQUASH[j], a) and near(SQUASH[(j + 1) % len(SQUASH)], b)) for j in range(len(SQUASH)))
        e.entrance = (math.hypot(a[0] - ENTR[0][0], a[1] - ENTR[0][1]) + math.hypot(b[0] - ENTR[1][0], b[1] - ENTR[1][1]) < 0.5 or
                      math.hypot(a[0] - ENTR[1][0], a[1] - ENTR[1][1]) + math.hypot(b[0] - ENTR[0][0], b[1] - ENTR[0][1]) < 0.5)
        edges.append(e)

    for e in edges:
        if e.party:
            # party wall against SquashBusters: plain precast with level reveals (mostly hidden)
            B.ebox('precast', e, 0, e.len, -0.35, 0, 0, PARA_I, faces='0,2,t')
            fence.append((e, 0, e.len, PARA_I))
            continue
        is_se = abs(e.ms - 85.95) < 1 and e.len > 20       # Columbus Ave end: 5.6 + 3 x 7.0 m from the SW corner
        if is_se:
            from_a = math.hypot(e.a[0] - 246.8, e.a[1] - 242.5) < 1
            w = [0, 5.6, 12.6, 19.6, e.len]
            cuts = w if from_a else [e.len - t for t in w][::-1]
        else:
            n = max(1, round(e.len / 7.15))
            cuts = [e.len * k / n for k in range(n + 1)]

        def type_at(t):
            x, z = e.a[0] + e.t[0] * t - e.n[0] * 1.0, e.a[1] + e.t[1] * t - e.n[1] * 1.0
            return 'i' if is_inner(*L(x, z)) else 'o'
        bays = []
        for k in range(len(cuts) - 1):
            t0, t1 = cuts[k], cuts[k + 1]
            ta, tb = type_at(t0 + 0.8), type_at(t1 - 0.8)
            ty = ta if ta == tb else 'm'
            # audit 2026-12-23: on the Columbus Ave face the 4th bay's openings and parapet line up with bays 1-2
            # (rectified Mapillary 1850508149316314, 1.1 m openings, same rows within 0.3 m): outer rows there
            if is_se and ty == 'i': ty = 'o'
            bays.append(dict(t0=t0, t1=t1, type=ty))
        top_of = lambda ty: PARA_O if ty == 'o' else PARA_I
        m_top = PARA_O if is_se else PARA_I

        # piers: end piers flush full height; intermediate piers set back behind the spandrel face
        for k in range(len(cuts)):
            end = k == 0 or k == len(cuts) - 1
            nb = [bays[j] for j in (k - 1, k) if 0 <= j < len(bays)]
            h = max(m_top if b['type'] == 'm' else top_of(b['type']) for b in nb)
            if end:
                w = PIER_END
                t = min(e.len - w / 2, max(w / 2, cuts[k]))
                B.ebox('precast', e, t - w / 2, t + w / 2, -0.45, 0.03, 0, h + 0.06, faces='0,1,2,3,t')
                # quoin-like joints at each spandrel cap line
            else:
                w = PIER_W
                B.ebox('precast', e, cuts[k] - w / 2, cuts[k] + w / 2, -0.5, -0.12, 0, h, faces='0,1,2,3,t')

        for bay in bays:
            k0 = 0
            t0, t1 = bay['t0'], bay['t1']
            # panels run between pier faces (end piers are 1.0 wide, inner piers 0.6 but recessed: panels pass in front)
            ta = t0 + (PIER_END / 2 if abs(t0) < 1e-6 else 0.0)
            tb = t1 - (PIER_END / 2 if abs(t1 - e.len) < 1e-6 else 0.0)
            ty = bay['type']
            if ty == 'm':
                # crossover/ramp bay: solid panels with a 0.25 m slit at the top of each outer opening row
                y = 0.0
                for k in range(1, 6):
                    slit_top = YO[k] - SP_LO
                    panel(e, ta, tb, y, slit_top - SLIT, 'tall' if k > 1 else 'base')
                    y = slit_top
                panel(e, ta, tb, y, m_top, 'sp')
                fence.append((e, t0, t1, m_top))
                continue
            Y = YI if ty == 'i' else YO
            if e.entrance:
                # vehicle entrance (inner corner, Burke St service drive): open at grade, height bar
                for k in range(1, 5): panel(e, ta, tb, Y[k] - SP_LO, Y[k] + SP_HI, 'sp')
                panel(e, ta, tb, Y[5] - SP_LO, top_of(ty), 'sp')
                B.seg('dark', e.P(ta + 0.2, -0.6, 2.7), e.P(tb - 0.2, -0.6, 2.7), 0.12, 0.3)
                for t in (ta + 0.25, tb - 0.25):
                    B.seg('dark', e.P(t, -0.6, 2.85), e.P(t, -0.6, Y[1] - SP_LO), 0.1, 0.1)
                fence.append((e, t0, t1, top_of(ty)))
                continue
            panel(e, ta, tb, 0, Y[0] + BASE_H, 'base')
            grille(e, ta, tb, Y[0] + BASE_H, Y[1] - SP_LO)
            for k in range(1, 5): panel(e, ta, tb, Y[k] - SP_LO, Y[k] + SP_HI, 'sp')
            panel(e, ta, tb, Y[5] - SP_LO, top_of(ty), 'sp')
            fence.append((e, t0, t1, top_of(ty)))
    return fence


def build_fence(fence):
    """Dark steel picket fence on the roof parapet: posts ~1.5 m, top and mid rails, set 0.12 m in from the face."""
    for e, t0, t1, y in fence:
        ln = t1 - t0
        if ln < 0.5: continue
        o = -0.12
        B.seg('dark', e.P(t0, o, y + 1.08), e.P(t1, o, y + 1.08), 0.05, 0.05, faces='sides')
        B.seg('dark', e.P(t0, o, y + 0.12), e.P(t1, o, y + 0.12), 0.04, 0.03, faces='sides')
        n = max(1, round(ln / 2.4))
        for k in range(n + 1):
            t = t0 + ln * k / n
            B.ebox('dark', e, t - 0.025, t + 0.025, o - 0.025, o + 0.025, y, y + 1.12, faces='0,1,2,3')


def build_columns_poles():
    cols = []
    s = SPLIT_S
    while s <= 85: cols.append((s, SPLIT_D)); s += 7.15
    d = SPLIT_D + 7.15
    while d <= 87: cols.append((SPLIT_S, d)); d += 7.15
    for s, d in cols:
        if RAMP_B['d0'] - 0.4 < d < RAMP_B['d1'] + 0.4 and s == SPLIT_S: continue
        B.prism('precast', [W(s - 0.3, d - 0.3), W(s + 0.3, d - 0.3), W(s + 0.3, d + 0.3), W(s - 0.3, d + 0.3)], 0, YI[5], faces='0,1,2,3')
    rot = math.atan2(U[1], U[0])
    poles = [(12, 8, YO[5]), (37, 8, YO[5]), (62, 8, YO[5]), (30, 24.5, YI[5]), (55, 24.5, YI[5]), (8, 35, YO[5]), (8, 60, YO[5]), (8, 82, YO[5]), (26, 50, YI[5]), (26, 74, YI[5])]
    for s, d, y in poles:
        x, z = W(s, d)
        B.gbox('precast', x, z, 0.6, 0.6, y, y + 0.5, rot)
        B.gbox('dark', x, z, 0.16, 0.16, y + 0.5, y + 7.5, rot)
        B.seg('dark', (x - U[0] * 0.85, y + 7.42, z - U[1] * 0.85), (x + U[0] * 0.85, y + 7.42, z + U[1] * 0.85), 0.36, 0.14)
        for sg in (-1, 1):
            q = (x + U[0] * sg * 0.55, z + U[1] * sg * 0.55)
            B.gbox('lamp', q[0], q[1], 0.55, 0.28, y + 7.31, y + 7.35, rot)


# ------------------------------------------------------------------ glass stair tower (Columbus Ave / NE corner)
def build_tower_e():
    T = TOWER_E; H = T['wall']
    def tface(sa, da, sb, db, nrm, panel_rng=None):
        e = Edge(W(sa, da), W(sb, db), nrm)
        g0, g1 = 0.55, e.len - 0.55
        B.quad('glass', e.P(g0, -0.15, 0.4), e.P(g1, -0.15, 0.4), e.P(g1, -0.15, H - 0.5), e.P(g0, -0.15, H - 0.5), e.dirv(0, 1, 0))
        if panel_rng:
            a, b, y0, y1 = panel_rng
            B.ebox('white', e, a, b, -0.09, -0.05, y0, y1)
        nv = max(2, round((g1 - g0) / 1.4))
        for k in range(nv + 1):
            t = g0 + (g1 - g0) * k / nv
            B.ebox('alu', e, t - 0.04, t + 0.04, -0.2, 0.0, 0.4, H - 0.5, faces='1,2,3')
        y = 0.4
        while y <= H - 0.4:
            B.ebox('alu', e, g0, g1, -0.2, 0.0, y - 0.04, y + 0.04, faces='2,t,b')
            y += F / 2 if y < ZONE_C else F
        # thin red diagonal braces (one per stair run, alternating) and red edge trims
        k, y = 0, 0.4
        while y + F <= H - 0.4:
            ta, tb = (g1 - 0.1, g0 + 0.1) if k % 2 else (g0 + 0.1, g1 - 0.1)
            B.seg('red', e.P(ta, -0.05, y), e.P(tb, -0.05, y + F), 0.06, 0.04)
            k += 1; y += F
        for t in (g0, g1):
            B.ebox('red', e, t - 0.03, t + 0.03, -0.03, 0.02, 0.4, H - 0.5, faces='1,2,3')
    # corner piers
    for s, d in [(T['s0'], T['d0']), (T['s1'], T['d0']), (T['s1'], T['d1']), (T['s0'], T['d1'])]:
        ss = min(T['s1'] - 0.6, max(T['s0'], s - 0.3)); dd = min(T['d1'] - 0.6, max(T['d0'], d - 0.3))
        B.prism('precast', [W(ss, dd), W(ss + 0.6, dd), W(ss + 0.6, dd + 0.6), W(ss, dd + 0.6)], 0, H + 0.1, faces='0,1,2,3,t')
    # base band (SW / NE faces; SE = 795 door facade and NW = passage are in the walk GLB) and top band
    for (sa, da, sb, db, nrm) in [(T['s0'], T['d0'], T['s1'], T['d0'], (-N[0], -N[1])), (T['s1'], T['d1'], T['s0'], T['d1'], N)]:
        e = Edge(W(sa, da), W(sb, db), nrm)
        B.ebox('precast', e, 0.55, e.len - 0.55, -0.15, 0.04, 0, 0.4, faces='2,t')
    B.prism('precast', [W(T['s0'] - 0.05, T['d0'] - 0.05), W(T['s1'] + 0.05, T['d0'] - 0.05), W(T['s1'] + 0.05, T['d1'] + 0.05), W(T['s0'] - 0.05, T['d1'] + 0.05)], H - 0.5, H)
    tface(T['s1'], T['d1'], T['s0'], T['d1'], N, panel_rng=(1.6, 5.4, 4.4, 17.6))     # NE face: white graphic panel
    tface(T['s0'], T['d0'], T['s1'], T['d0'], (-N[0], -N[1]))                       # SW face
    # gabled glass roof, ridge along s
    dm = (T['d0'] + T['d1']) / 2
    c = lambda s, d, y: (W(s, d)[0], y, W(s, d)[1])
    e0, e1 = T['s0'] - 0.1, T['s1'] + 0.1
    for da, sg in [(T['d0'] - 0.1, -1), (T['d1'] + 0.1, 1)]:
        B.quad('glass', c(e0, da, H), c(e1, da, H), c(e1, dm, T['apex']), c(e0, dm, T['apex']), (N[0] * sg, 0.9, N[1] * sg))
        B.seg('alu', c(e0, da, H), c(e1, da, H), 0.12, 0.12)
        for s in (e0, e1, (e0 + e1) / 2):
            B.seg('alu', c(s, da, H), c(s, dm, T['apex']), 0.1, 0.1)
    for s, sg in [(T['s1'] + 0.05, 1), (T['s0'] - 0.05, -1)]:
        B.face('glass', [c(s, T['d0'], H), c(s, T['d1'], H), c(s, dm, T['apex'])], (U[0] * sg, 0, U[1] * sg))
    B.seg('red', c(e0, dm, T['apex'] + 0.02), c(e1, dm, T['apex'] + 0.02), 0.14, 0.12)


def build_tower_n():
    T = TOWER_N
    # SW + NE precast faces (ring sides 0 and 2) with level reveals; glazed NW face and SE wall are in the walk GLB
    for (sa, da, sb, db, nrm) in [(T['s0'], T['d0'], T['s1'], T['d0'], (-N[0], -N[1])), (T['s1'], T['d1'], T['s0'], T['d1'], N)]:
        e = Edge(W(sa, da), W(sb, db), nrm)
        B.ebox('precast', e, 0, e.len, -0.3, 0, 0, T['h'] - 0.6, faces='0,1,2,3')
        for y in [k * F + SP_HI for k in range(1, 7)]:
            if y < T['h'] - 0.8: B.ebox('joint', e, 0.02, e.len - 0.02, 0.0, 0.01, y - 0.02, y + 0.02, faces='2,t,b')
        B.ebox('precast', e, -0.12, e.len + 0.12, -0.3, 0.12, T['h'] - 0.6, T['h'], faces='all')
    # roof slab + cap band on the other two sides
    ring = [W(T['s0'], T['d0']), W(T['s1'], T['d0']), W(T['s1'], T['d1']), W(T['s0'], T['d1'])]
    B.prism('precast', ring, T['h'] - 0.6, T['h'], faces='1,3,t')


# ------------------------------------------------------------------ run
def main():
    sc = bpy.context.scene
    col = bpy.data.collections.get('columbus-garage') or sc.collection
    for ob in list(bpy.data.objects):
        nm = ob.name
        keep = any(k in nm for k in ('cgDeck', 'cgDeckIn', 'cgCeil')) or nm.startswith('deck_')
        if ob.get('gen') or not keep:
            bpy.data.objects.remove(ob, do_unlink=True)
    for ob in list(bpy.data.objects):
        nm = ob.name
        if 'cgDeckIn' in nm: ob.name = 'deck_tops_covered'
        elif 'cgDeck' in nm: ob.name = 'deck_slabs_ramps_barriers'
        elif 'cgCeil' in nm: ob.name = 'deck_soffits'
    for me in list(bpy.data.meshes):
        if me.users == 0: bpy.data.meshes.remove(me)
    fence = build_perimeter()
    build_fence(fence)
    build_columns_poles()
    build_tower_e()
    build_tower_n()
    print('FACADE TRIS', B.tris(), {k: sum(len(f) - 2 for f in v['f']) for k, v in B.mats.items()})
    B.write(col, {k: MAT[k] for k in B.mats}, 'facade')
    for m in list(bpy.data.materials):
        if m.users == 0: bpy.data.materials.remove(m)
    bpy.ops.wm.save_mainfile()


main()
