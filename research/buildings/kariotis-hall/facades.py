"""Kariotis Hall (55 Forsyth St, NU School of Law): the whole exterior as modelled geometry, headless and re-runnable.
  blender -b --factory-startup --python research/buildings/kariotis-hall/facades.py
  blender -b assets/blender/westvillage/kariotis-hall.blend --python tools/blender/blend2glb.py -- assets/glb/westvillage/kariotis-hall.glb
Builds assets/blender/westvillage/kariotis-hall.blend from scratch (one object `kariotis-hall`, one material per
surface type). Every number comes from spec.md / facade-southwest.json / facade-arc.json (measured on the
Mapillary 2026-11 panoramas 1691654485938371, 1727101782260859, 1492392956190587, 1731766615201008 and BPDA).

Plan: a circle (C, R) cut by the straight SW chord A -> B. Frame convention (bkit): u runs left -> right seen from
outside, w = outward offset, y = height above grade."""
import sys, os, json, math, random
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import numpy as np
import bpy
import bkit
from bkit import Frame, Run, Geo, Mats, opening, arc_pts, flat, prism

REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
OUT = os.path.join(REPO, 'assets', 'blender', 'westvillage', 'kariotis-hall.blend')
SW = json.load(open(os.path.join(HERE, 'facade-southwest.json')))
ARC = json.load(open(os.path.join(HERE, 'facade-arc.json')))
rnd = random.Random(55)
bkit.reset_scene()

# ------------------------------------------------------------------ plan
C, R = SW['plan_circle']['c'], SW['plan_circle']['R']


def snap(p):
    d = np.array(p) - C
    return tuple(np.array(C) + d / np.linalg.norm(d) * R)


A, B = snap(SW['a']), snap(SW['b'])
thA = math.degrees(math.atan2(A[1] - C[1], A[0] - C[0]))
thB = math.degrees(math.atan2(B[1] - C[1], B[0] - C[0]))
FS = Frame(A, B)                                          # SW chord
L = FS.len
ARC_LEN = math.radians(thB - thA + 360 if thB < thA else thB - thA) * R
ARC_LEN = math.radians((thB - thA) % 360) * R            # B -> north -> A runs with decreasing angle
th_of = lambda s: thB - math.degrees(s / R)               # arc length from B -> angle

# ------------------------------------------------------------------ levels (spec "Storeys and levels")
LV = SW['levels']
BASE_TOP, CAP0, CAP1 = LV['base_top'], *LV['base_cap']
BAND1, BAND2, CORN = LV['band1'], LV['band2'], LV['cornice']
ROOF, TOP = LV['roof'], 15.0
COURSE = 0.6                       # rusticated base courses
FRIEZE_TOP = 14.35                 # cornice: frieze 13.6-14.35, projecting stone cornice, dark metal fascia/coping on top
COPE = 0.3                         # metal fascia height (dark flared top edge in 1492392956190587)

# ------------------------------------------------------------------ materials
col = SW['colors']
M = Mats()
M.texture('kariotisBrick', bkit.brick_map(col['brick'], col['mortar'], nb=4, nc=8, jp=4, seed=11), tile=(0.813, 0.542))
M.texture('kariotisBaseStone', bkit.block_map(col['cast_stone'], '#a89a83', W=512, H=256, nb=2, nc=2, jp=3, seed=4), tile=(2.4, 1.2))
M.color('kariotisCastStone', col['cast_stone'], 0.85)
M.color('kariotisFrameWhite', col['frames'], 0.5)
M.color('glassKariotis', col['glass'], 0.12, 0.1, night="{'day': ['#8fa3b6', 0.06], 'night': ['#1c2228', 0.03], 't0': 0, 't1': 1}")
M.color('glassLitKariotis', col['glass'], 0.12, 0.1, night="{'day': ['#8fa3b6', 0.06], 'night': ['#ffd49a', 0.95], 't0': 0, 't1': 1}")
M.color('kariotisDarkMetal', col['plaque'], 0.5, 0.4)
M.color('kariotisRoof', col['roof'], 0.95)
M.color('kariotisRoofMech', '#b9bbb9', 0.6, 0.2)
M.color('lampKariotis', '#ffe0a1', 0.4, night="{'day': ['#ffe2a8', 0.05], 'night': ['#ffe2a8', 2.2], 't0': 0, 't1': 1}")
BRICK, BASE, STONE, FRAME, METAL = 'kariotisBrick', 'kariotisBaseStone', 'kariotisCastStone', 'kariotisFrameWhite', 'kariotisDarkMetal'
glass = lambda p=0.4: 'glassLitKariotis' if rnd.random() < p else 'glassKariotis'

g = Geo(M)
REC = 0.12                         # window reveal depth (brick and stone)


def win(F, u, w, y0, y1, cols, rows, wall, sill=True, w0=0.0):
    ua, ub = u - w / 2, u + w / 2
    opening(g, F, ua, ub, y0, y1, REC, wall, glass(), FRAME, cols, rows, fw=0.06, mw=0.035,
            sill=(STONE, 0.05, 0.06, 0.04) if sill else None, w0=w0)
    return (ua, ub, y0, y1)


# ------------------------------------------------------------------ wall zones shared by chord and arc
def rusticated_base(F, u0, u1, holes, w_face=0.05, joint=0.02):
    """0..BASE_TOP: courses proud by w_face with recessed horizontal joints (real grooves)."""
    ys = np.arange(0, BASE_TOP + 1e-6, COURSE)
    for k, (ya, yb) in enumerate(zip(ys, ys[1:])):
        a, b = ya + (joint / 2 if k else 0), yb - joint / 2
        F.wall(g, BASE, u0, u1, a, b, holes, w_face)
        # top and bottom faces of the course (skip where a hole cuts the course)
        for s0, s1 in spans(u0, u1, [h for h in holes if h[2] < b and h[3] > b]):
            F.face(g, BASE, 'u', s0, s1, b - 1, b, 0, w_face)
        if k:
            for s0, s1 in spans(u0, u1, [h for h in holes if h[2] < a and h[3] > a]):
                F.face(g, BASE, 'd', s0, s1, a, a + 1, 0, w_face)
        F.wall(g, BASE, u0, u1, b, min(yb + joint / 2, BASE_TOP), holes, 0.0)       # joint back face


def spans(u0, u1, holes):
    out, u = [], u0
    for ha, hb, *_ in sorted(holes):
        if ha > u:
            out.append((u, min(ha, u1)))
        u = max(u, hb)
    if u < u1:
        out.append((u, u1))
    return out


def bands(F, u0, u1, faces='nud'):
    F.box(g, STONE, u0, u1, CAP0, CAP1, -0.05, 0.10, faces)                 # base cap
    F.box(g, STONE, u0, u1, BAND1[0], BAND1[1], -0.05, 0.07, faces)          # wide band (drum soffit level)
    F.box(g, STONE, u0, u1, BAND2[0], BAND2[1], -0.05, 0.05, faces)
    F.box(g, STONE, u0, u1, CORN[0], FRIEZE_TOP, -0.05, 0.06, faces)         # frieze
    F.box(g, STONE, u0, u1, FRIEZE_TOP, TOP - COPE, -0.35, 0.30, faces)       # projecting cornice
    F.box(g, METAL, u0, u1, TOP - COPE, TOP, -0.35, 0.34, faces)             # metal coping (dark in 1492392956190587)
    F.face(g, STONE, 's', u0, u1, ROOF, TOP, -0.35, -0.35)                   # parapet inner face


# ================================================================== 1. SW chord
TW = SW['stair_tower']; EN = SW['entrance']; DR = SW['drum']
U_STONE = SW['zones'][0]['u1']                    # cast-stone entrance bay 0..5.77
du = DR['r'] * math.sin(math.acos(DR['inset'] / DR['r']))
U_D0, U_D1 = DR['u'] - du, DR['u'] + du           # drum meets the chord wall

holes, wins = [], []
for wd in SW['windows']:
    for u in wd['u']:
        if wd['w'] is None:                      # ribbon in the stone bay (storey 4)
            ua, ub = wd['u']
            holes.append((ua, ub, *wd['z'])); wins.append(('ribbon', ua, ub, wd))
            break
        holes.append((u - wd['w'] / 2, u + wd['w'] / 2, *wd['z'])); wins.append(('win', u, wd['w'], wd))
ent = EN['recess']
holes_stone = [h for h in holes if h[1] <= U_STONE + 1e-6] + [(ent['u'][0], ent['u'][1], 0.0, ent['z'][1])]
holes_brick = [h for h in holes if h[0] >= U_STONE - 1e-6]

# stone bay 0..U_STONE: smooth cast stone full height (bands continue, flatter), entrance recess
FS.wall(g, STONE, 0, U_STONE, 0, CORN[0], holes_stone)
FS.box(g, STONE, 0, U_STONE, BAND1[0], BAND1[1], -0.05, 0.05, 'nud')
FS.box(g, STONE, 0, U_STONE, BAND2[0], BAND2[1], -0.05, 0.04, 'nud')
FS.box(g, STONE, 0, U_STONE, CORN[0], FRIEZE_TOP, -0.05, 0.06, 'nud')
FS.box(g, STONE, 0, U_STONE, FRIEZE_TOP, TOP - COPE, -0.35, 0.30, 'nud')
FS.box(g, METAL, 0, U_STONE, TOP - COPE, TOP, -0.35, 0.34, 'nud')
FS.face(g, STONE, 's', 0, U_STONE, ROOF, TOP, -0.35, -0.35)
FS.box(g, STONE, U_STONE - 0.3, U_STONE, 0, TOP - COPE, 0, 0.12, 'nlr')        # pilaster where stone meets brick

# brick part U_STONE..L (the chord wall behind the drum is skipped from the soffit up)
hb = holes_brick + [(U_D0, U_D1, BAND1[0] + 0.01, TOP)]
rusticated_base(FS, U_STONE, L, holes_brick)
FS.wall(g, BRICK, U_STONE, L, CAP1, CORN[0], hb)
for (a, b) in [(U_STONE, U_D0), (U_D1, L)]:
    bands(FS, a, b, 'nud')
FS.box(g, STONE, U_D0, U_D1, CAP0, CAP1, -0.05, 0.10, 'nud')

for kind, u, w, wd in wins:
    z0, z1 = wd['z']
    if kind == 'ribbon':
        opening(g, FS, u, w, z0, z1, REC, STONE, glass(), FRAME, 5, 4, fw=0.06, mw=0.035, sill=(STONE, 0.06, 0.08, 0.05),
                lintel=(STONE, 0.3, 0.1, 0.06))
    else:
        c, r_ = wd['lights']
        wall = STONE if u < U_STONE else (BASE if z1 <= BASE_TOP else BRICK)
        win(FS, u, w, z0, z1, c, r_, wall, sill=z1 > BASE_TOP, w0=0.05 if wall == BASE else 0.0)

# entrance recess (1.0 deep) under the stone mass: doors left, gridded storefront right, dark plaque, downlights
e0, e1, eh, ed = ent['u'][0], ent['u'][1], ent['z'][1], ent['depth']
FS.face(g, STONE, 'r', e0 - 1, e0, 0, eh, -ed, 0)
FS.face(g, STONE, 'l', e1, e1 + 1, 0, eh, -ed, 0)
FS.face(g, STONE, 'd', e0, e1, eh, eh + 1, -ed, 0)
FS.wall(g, STONE, e0, e1, 0, eh, [(e0 + EN['door'][0], e0 + EN['door'][1], 0, EN['h']),
                                  (e0 + EN['storefront'][0], e0 + EN['storefront'][1], 0.0, EN['h'])], -ed)
opening(g, FS, e0 + EN['door'][0], e0 + EN['door'][1], 0, EN['h'], 0.05, METAL, 'glassLitKariotis', METAL, 2, 1,
        fw=0.08, mw=0.1, rowy=[0.85], w0=-ed)
opening(g, FS, e0 + EN['storefront'][0], e0 + EN['storefront'][1], 0, EN['h'], 0.05, METAL, 'glassLitKariotis', METAL, 2, 3,
        fw=0.07, mw=0.05, w0=-ed)
pq = EN['plaque']
FS.box(g, METAL, e0 + pq['u'][0], e0 + pq['u'][1], pq['z'][0], pq['z'][1], -ed, -ed + 0.03, 'nlrud')
for uu in (e0 + 0.8, e0 + 2.2):
    FS.box(g, 'lampKariotis', uu - 0.12, uu + 0.12, eh - 0.03, eh, -0.6, -0.36, 'd')
FS.box(g, STONE, e0 - 0.2, e1 + 0.2, 0, 0.12, -ed, 0.3, 'nlru')               # threshold step

# quoins at the SE corner (toothed, 0.45 courses, long/short alternate) - chord side
QN = SW['quoins']


def quoins(F, at_end, flip):
    ys = np.arange(QN['z'][0], QN['z'][1] - 1e-6, QN['course'])
    for k, y in enumerate(ys):
        ln = QN['long'] if (k % 2) ^ flip else QN['short']
        y1 = min(y + QN['course'] - 0.03, QN['z'][1])
        if at_end:
            F.box(g, STONE, F.len - ln, F.len, y, y1, -0.02, QN['proud'], 'nlud')
        else:
            F.box(g, STONE, 0, ln, y, y1, -0.02, QN['proud'], 'nrud')


quoins(FS, True, 0)

# ================================================================== 2. stair tower (west corner, glazed)
t0, t1, o0, o1, th = TW['u0'], TW['u1'], TW['off0'], TW['off1'], TW['h']
TF = Frame(FS.xz(t0, o1), FS.xz(t1, o1))               # SW face at w = off1
TL = Frame(FS.xz(t0, o0), FS.xz(t0, o1))               # W face (left end), seen from outside
TR = Frame(FS.xz(t1, o1), FS.xz(t1, 0.0))              # short return to the main wall on the right
MOD = 0.75
for F, ln in ((TF, TF.len), (TL, TL.len)):
    tiers = [(0.5, 2.9), (3.3, 9.9)]
    hs = [(0.25, ln - 0.25, a, b) for a, b in tiers]
    F.wall(g, STONE, 0, ln, 0, th, hs)
    for a, b in tiers:
        n = max(1, round((ln - 0.5) / MOD))
        opening(g, F, 0.25, ln - 0.25, a, b, 0.08, STONE, glass(0.7), FRAME, n, round((b - a) / 0.8), fw=0.07, mw=0.05)
    F.box(g, STONE, -0.05, ln + 0.05, th - 0.35, th, 0, 0.08, 'nlrud')
TR.wall(g, STONE, 0, TR.len, 0, th)
flat(g, 'kariotisRoof', [FS.xz(t0, o0), FS.xz(t1, o0), FS.xz(t1, o1), FS.xz(t0, o1)][::-1], th)
TF.face(g, STONE, 's', 0, TF.len, 0, th, o0 - o1, o0 - o1)               # back (NE) face

# ================================================================== 3. drum (cantilevered bay, storeys 3-4)
cdx = FS.xz(DR['u'], -DR['inset'])
alpha = math.degrees(math.acos(DR['inset'] / DR['r']))
nrm_ang = math.degrees(math.atan2(FS.n[1], FS.n[0]))
# drum facets run left->right seen from outside = decreasing angle (same sense as the plan circle)
dpts = arc_pts(cdx, DR['r'], nrm_ang + alpha, nrm_ang - alpha, maxseg=DR['grid']['col'] + 0.02)
DRUN = Run(dpts)
y_s0, y_s1 = DR['soffit']
rib = DR['ribbons']
END0, END1 = DRUN.S[1], DRUN.S[-2]                      # first / last facet stay solid stone
for F, u0, u1 in DRUN.pieces(0, DRUN.tot):
    s = F.s0
    full = s >= END0 - 1e-6 and s + F.len <= END1 + 1e-6
    hs = [(0, F.len, a, b) for a, b in rib] if full else []
    F.wall(g, STONE, 0, F.len, y_s1, TOP - COPE, hs)
    for a, b in (rib if full else []):
        opening(g, F, 0, F.len, a, b, 0.10, STONE, glass(0.5), FRAME, 1, DR['grid']['rows'], fw=0.035, mw=0.035, reveal=False)
    F.box(g, STONE, 0, F.len, y_s0, y_s1, 0, 0.07, 'nud')              # soffit band
    F.box(g, STONE, 0, F.len, FRIEZE_TOP, TOP - COPE, 0, 0.18, 'nd')    # cornice lip
    F.box(g, METAL, 0, F.len, TOP - COPE, TOP, 0, 0.2, 'nu')
# reveal faces along the ribbons (top/bottom) on the drum, continuous
for a, b in rib:
    for F, u0, u1 in DRUN.pieces(END0, END1):
        F.face(g, STONE, 'u', u0, u1, a - 1, a, -0.1, 0)
        F.face(g, STONE, 'd', u0, u1, b, b + 1, -0.1, 0)
    F0 = DRUN.frames[1]; F1 = DRUN.frames[-2]
    F0.face(g, STONE, 'r', -1, 0, a, b, -0.1, 0)
    F1.face(g, STONE, 'l', F1.len, F1.len + 1, a, b, -0.1, 0)
# soffit underside and top cap (polygon between the chord and the drum arc)
ring = [tuple(p) for p in dpts]
flat(g, STONE, ring, y_s0, down=True)
flat(g, METAL, ring, TOP)
# a single downlight under the drum
lp = FS.xz(DR['u'], 1.0)
g.poly('lampKariotis', [(lp[0] - 0.15, y_s0 - 0.02, lp[1] - 0.15), (lp[0] + 0.15, y_s0 - 0.02, lp[1] - 0.15),
                        (lp[0] + 0.15, y_s0 - 0.02, lp[1] + 0.15), (lp[0] - 0.15, y_s0 - 0.02, lp[1] + 0.15)])

# ================================================================== 4. curved N/E face (true arc)
AW = ARC['windows']
cols = []
s = AW['first']
while s <= ARC_LEN - AW['last_margin'] + 1e-6:
    cols.append(s); s += AW['spacing']
brk = []
for s in cols:
    for d in (-0.85, 0.85):
        brk.append(th_of(s + d))
for s in (QN['long'],):
    brk.append(th_of(s))
apts = arc_pts(C, R, thB, thA if thA < thB else thA - 360, breaks=brk, maxseg=1.6)
ARUN = Run(apts)
st = AW['storeys']
arc_holes = []
for s in cols:
    for k, v in st.items():
        arc_holes.append((s - v['w'] / 2, s + v['w'] / 2, *v['z'], k, s))
for F, u0, u1 in ARUN.pieces(0, ARUN.tot):
    a = F.s0
    hs = [(h[0] - a, h[1] - a, h[2], h[3]) for h in arc_holes if h[0] >= a - 1e-6 and h[1] <= a + F.len + 1e-6]
    rusticated_base(F, 0, F.len, hs)
    F.wall(g, BRICK, 0, F.len, CAP1, CORN[0], hs)
    bands(F, 0, F.len, 'nud')
    for h in arc_holes:
        if h[0] >= a - 1e-6 and h[1] <= a + F.len + 1e-6:
            k = h[4]; v = st[k]
            c_, r_ = v.get('lights', [1, 1])
            wall = BASE if k == 'base' else BRICK
            win(F, h[5] - a, v['w'], *v['z'], c_, r_, wall, sill=k != 'base', w0=0.05 if k == 'base' else 0.0)
# quoins on the arc side of the SE corner
QF, _ = ARUN.at(0.01)
quoins(QF, False, 1)

# ================================================================== 5. roof (14.5) + roof elements
plan = [A, B] + [tuple(p) for p in apts[1:-1]]
flat(g, 'kariotisRoof', plan, ROOF)
RF = ARC['roof']
cu = RF['curl']
# C-shaped curved wall, open to the NW; top rises 16.0 -> 18.4 along the sweep
op = -135.0
c0, c1 = op + 50, op + 50 + 260
n = 26
r_o, r_i = cu['r'], cu['r'] - cu['t']
for k in range(n):
    a0, a1 = math.radians(c0 + (c1 - c0) * k / n), math.radians(c0 + (c1 - c0) * (k + 1) / n)
    h0 = cu['top'][0] + (cu['top'][1] - cu['top'][0]) * k / n
    h1 = cu['top'][0] + (cu['top'][1] - cu['top'][0]) * (k + 1) / n
    P = lambda r, a, y: (cu['c'][0] + r * math.cos(a), y, cu['c'][1] + r * math.sin(a))
    g.poly(STONE, [P(r_o, a1, ROOF), P(r_o, a0, ROOF), P(r_o, a0, h0), P(r_o, a1, h1)])
    g.poly(STONE, [P(r_i, a0, ROOF), P(r_i, a1, ROOF), P(r_i, a1, h1), P(r_i, a0, h0)])
    g.poly(METAL, [P(r_o, a0, h0), P(r_i, a0, h0), P(r_i, a1, h1), P(r_o, a1, h1)])
for a, h in ((c0, cu['top'][0]), (c1, cu['top'][1])):
    ar = math.radians(a)
    p0 = (cu['c'][0] + r_i * math.cos(ar), cu['c'][1] + r_i * math.sin(ar))
    p1 = (cu['c'][0] + r_o * math.cos(ar), cu['c'][1] + r_o * math.sin(ar))
    F = Frame(p0, p1) if a == c0 else Frame(p1, p0)
    F.face(g, STONE, 'n', 0, F.len, ROOF, h, 0, 0); F.face(g, STONE, 's', 0, F.len, ROOF, h, 0, 0)
rg = RF['ridge']
RFm = Frame(rg['from'], rg['to'])
RFm.box(g, STONE, 0, RFm.len, ROOF, rg['top'], -rg['w'] / 2, rg['w'] / 2, 'nsudlr')
for un in RF['units']:
    (x, z), (sx, sz), h = un['c'], un['s'], un['h']
    prism(g, 'kariotisRoofMech', [(x - sx / 2, z - sz / 2), (x + sx / 2, z - sz / 2), (x + sx / 2, z + sz / 2), (x - sx / 2, z + sz / 2)], ROOF, ROOF + h)
prism(g, 'kariotisRoofMech', [(-138.0, 137.5), (-137.0, 137.5), (-137.0, 138.5), (-138.0, 138.5)], ROOF, ROOF + 0.9)   # hatch

# ------------------------------------------------------------------ build + save
ob = g.build('kariotis-hall')
bkit.save_and_report(OUT, [ob])
print('KARIOTIS tris', g.tris(), 'chord', round(L, 2), 'arc', round(ARC_LEN, 2))
