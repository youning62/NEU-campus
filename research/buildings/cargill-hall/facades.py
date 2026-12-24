"""Cargill Hall (NU School of Law): every exterior facade as real geometry (facade campaign, 2026-12-23).

  blender -b assets/blender/westvillage/cargill-hall.blend --python research/buildings/cargill-hall/facades.py

Idempotent: clears the .blend and rebuilds (spec.md has the sources and every number):
  - slate volume: the octagon OCT (game coords; its two west corners set back 1.5 m behind the portal front, which
    stays on the OSM west edge) on a 0.5 m granite base course; vertical walls whose top edge runs straight between
    the corner heights HC (BPDA corner levels fitted to the photo silhouettes: 9.2 m at the portal, 4.0 m at the east tip) under a tilted slate
    roof field; each wall is clad in modelled slate panels 1.0 x 0.9 m (horizontal courses, staggered joints,
    3 cm joints, 35 mm proud, two tones), thin dark metal coping on the sloped top edge;
  - stone portal block on the west face (6.3 m wide, 3.6 m deep, 9.6 m tall): oculus 4.0 m with a raised ring,
    stone hood, crescent glazed band with a metal grille, voussoir ring below; recessed entrance 4.0 x 3.6 m (1.0 m deep) with 4 glazed door bays and a
    stone transom panel; engraved SCHOOL OF LAW / CARGILL HALL; arched niche at the top of the north return (f1_1);
  - terrace podium east of the octagon: deck +1.0 m, granite podium wall, 1.0 m stone parapet on the S/E edges,
    mural wall along Huntington (0.35 m, top 3.4 -> 2.2 m) with painted swashes as flat colour panels, yellow base,
    black picket railing, SE stair head house.
"""
import bpy, os, sys, math, random
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import importlib, fkit
importlib.reload(fkit)
from fkit import Builder, Frame, Rect, Arch, Circle, material, clear_scene, B
from mathutils import Vector

clear_scene()
rng = random.Random(7)

OCT = [(-211.5, 89.6), (-204.4, 86.0), (-198.5, 88.0), (-195.4, 95.2), (-197.1, 101.4),
       (-203.3, 104.4), (-209.7, 101.8), (-213.1, 95.7)]
TERR = [(-194.5, 81.8), (-197.4, 80.9), (-199.1, 82.1), (-199.1, 83.0), (-204.1, 85.9), (-204.4, 86.0),
        (-198.5, 88.0), (-195.4, 95.2), (-197.1, 101.4), (-203.3, 104.4), (-203.0, 105.2), (-198.0, 107.1),
        (-193.2, 104.7), (-190.5, 109.9), (-181.2, 104.9), (-192.3, 83.4)]
BASE, PORTAL_TOP, PORTAL_D, PORTAL_SET, DECK = 0.5, 9.6, 3.6, 1.5, 1.0
OCT_OSM = list(OCT)
# slate octagon: west corners 1.5 m behind the portal front (f1_1 shows the portal's north return standing proud)
_tx, _tz = OCT[7][0] - OCT[0][0], OCT[7][1] - OCT[0][1]
_l = math.hypot(_tx, _tz); _ix, _iz = _tz / _l, -_tx / _l          # unit normal pointing east (into the building)
if _ix < 0: _ix, _iz = -_ix, -_iz
OCT = [OCT[0] if False else (OCT[0][0] + _ix * PORTAL_SET, OCT[0][1] + _iz * PORTAL_SET)] + OCT[1:7] + [(OCT[7][0] + _ix * PORTAL_SET, OCT[7][1] + _iz * PORTAL_SET)]




M = {
    'slateA': material('slate_panel_dark', '#5e5955', 0.75),
    'slateB': material('slate_panel_mid', '#6d6863', 0.7),
    'joint': material('slate_joint_dark', '#353230', 0.9),
    'granite': material('granite_base_dark', '#4a484b', 0.6),
    'stone': material('stone_portal_grey', '#958f88', 0.8),
    'engr': material('stone_engraved_dark', '#5e5a55', 0.9),
    'metal': material('metal_coping_dark', '#2e3033', 0.45, 0.6),
    'glass': material('glassLitCargill', '#28323c', 0.1, 0.3),
    'paving': material('paving_terrace_light', '#b4aea4', 0.9),
    'mural_base': material('paint_mural_navy', '#2c3550', 0.85),
    'mural_teal': material('paint_mural_teal', '#2fa3a0', 0.8),
    'mural_orange': material('paint_mural_orange', '#d9822b', 0.8),
    'mural_yellow': material('paint_mural_yellow', '#e3c02c', 0.8),
}
bld = Builder('cargill_hall')

# ------------------------------------------------------------------ slate frustum
cx = sum(p[0] for p in OCT) / 8; cz = sum(p[1] for p in OCT) / 8
n = len(OCT)

def unit(x, z):
    l = math.hypot(x, z); return x / l, z / l

def inward_normal(a, b):
    tx, tz = unit(b[0] - a[0], b[1] - a[1])
    nx, nz = -tz, tx
    mx, mz = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
    if nx * (cx - mx) + nz * (cz - mz) < 0:
        nx, nz = -nx, -nz
    return nx, nz

# vertical slate walls (f1_1, f1_0, f0_0: horizontal panel courses, vertical corners), top edge straight between the
# corner heights h(x) (BPDA profile), so walls and the tilted roof field meet exactly.
# corner heights: BPDA LOD-1.5 corner levels (9.1-9.5 at the portal, 4.0-4.2 at the east tip) adjusted to the
# silhouettes of f1_1 (NNW top rises from ~5.4 m at its east corner to the portal) and f1_0
HC = [9.2, 4.5, 6.2, 4.0, 4.2, 6.2, 6.0, 9.2]       # OCT1 4.5 m from the solved f1_1 pose (match/f1_1-pose.json)
TOP = [(p[0], p[1], h) for p, h in zip(OCT, HC)]
WEST = 7   # face OCT[7] -> OCT[0] is covered by the portal block


def slate_wall(F, h0, h1, pw=1.0, ph=0.9, j=0.03, proud=0.035):     # courses 0.9 m (f1_1 solved pose)
    L = F.L
    top = lambda u: h0 + (h1 - h0) * u / L
    F.wall(0, L, 0, 0, M['joint'], outline=[(0, BASE), (L, BASE), (L, top(L)), (0, top(0))])
    rows = int(math.ceil((max(h0, h1) - BASE) / ph))
    for r in range(rows):
        y0 = BASE + r * ph + j / 2
        y1 = BASE + (r + 1) * ph - j / 2
        cols = max(1, round(L / pw))
        cw = L / cols
        off = cw / 2 if r % 2 else 0.0
        edges = sorted(set([0.0, L] + [min(L, max(0.0, c * cw + off)) for c in range(cols + 1)]))
        for ua, ub in zip(edges, edges[1:]):
            u0, u1 = ua + j / 2, ub - j / 2
            if u1 - u0 < 0.1:
                continue
            ta, tb = top(u0) - j, top(u1) - j
            if max(ta, tb) - y0 < 0.12:
                continue
            pts = [(u0, y0), (u1, y0)]
            # right edge up to min(y1, top), crossing point, left edge
            ra, rb = min(y1, ta), min(y1, tb)
            pts.append((u1, max(y0 + 0.01, rb)))
            if (ta - y1) * (tb - y1) < 0:                 # top line crosses the course top inside the panel
                uc = u0 + (y1 - ta) / (tb - ta) * (u1 - u0)
                pts.append((uc, y1))
            pts.append((u0, max(y0 + 0.01, ra)))
            m = M['slateA'] if rng.random() < 0.55 else M['slateB']
            F.face(pts, proud, m)
            # panel edges (outward)
            nn = len(pts)
            cu_ = sum(q[0] for q in pts) / nn; cy_ = sum(q[1] for q in pts) / nn
            for q in range(nn):
                (ua_, ya_), (ub_, yb_) = pts[q], pts[(q + 1) % nn]
                nu, ny = (yb_ - ya_), -(ub_ - ua_)
                if nu * ((ua_ + ub_) / 2 - cu_) + ny * ((ya_ + yb_) / 2 - cy_) < 0:
                    nu, ny = -nu, -ny
                F.bld.poly([F.P(ua_, ya_, 0), F.P(ub_, yb_, 0), F.P(ub_, yb_, proud), F.P(ua_, ya_, proud)], m,
                           F.T * nu + Vector((0, 0, ny)))
    # coping: dark metal strip on the sloped top
    F.bld.poly([F.P(0, top(0) - 0.14, 0.06), F.P(L, top(L) - 0.14, 0.06), F.P(L, top(L) + 0.04, 0.06), F.P(0, top(0) + 0.04, 0.06)], M['metal'], F.N)
    F.bld.poly([F.P(0, top(0) + 0.04, -0.3), F.P(L, top(L) + 0.04, -0.3), F.P(L, top(L) + 0.04, 0.06), F.P(0, top(0) + 0.04, 0.06)], M['metal'], (0, 0, 1))
    F.side(0, top(0) - 0.14, top(0) + 0.04, -0.01, 0.06, M['metal'], -1)
    F.side(L, top(L) - 0.14, top(L) + 0.04, -0.01, 0.06, M['metal'], 1)


for i in range(n):
    if i == WEST:
        continue
    a, b = OCT[i], OCT[(i + 1) % n]
    nx, nz = inward_normal(a, b)
    F = Frame(bld, a, b)
    if F.nx * nx + F.nz * nz > 0:
        F = Frame(bld, b, a)
    ha, hb = HC[i], HC[(i + 1) % n]
    if F.a != a:
        ha, hb = hb, ha
    slate_wall(F, ha, hb)
    # granite base course 0..0.5 (proud 5 cm)
    F.box(-0.05, F.L + 0.05, -0.3, BASE, -0.3, 0.05, M['granite'], skip='k')

# tilted roof field (dark slate), straight between the corner heights
bld.fill([B(p[0], p[1], p[2] + 0.04) for p in TOP], M['slateA'], (0, 0, 1))

# ------------------------------------------------------------------ portal block (front on OCT[0] -> OCT[7] line)
F = Frame(bld, OCT_OSM[0], OCT_OSM[7])      # u = 0 north end, outward = west
if F.nx > 0:
    raise SystemExit('portal frame faces east')
L = F.L
UC = L / 2
D = PORTAL_D
ent = (UC - 2.0, UC + 2.0, 3.6)
ocu = Circle(UC, 6.6, 2.0, n=40)
# front wall with the oculus hole and the entrance notch
F.wall(0, L, 0, PORTAL_TOP, M['stone'], holes=[ocu.pts()],
       outline=[(0, -0.3), (ent[0], -0.3), (ent[0], ent[2]), (ent[1], ent[2]), (ent[1], -0.3), (L, -0.3), (L, PORTAL_TOP), (0, PORTAL_TOP)])
# sides, back above the slate, top
F.side(L, -0.3, PORTAL_TOP, -D, 0, M['stone'], 1)
F.quad(0, L, 5.0, PORTAL_TOP, -D, M['stone'], facing=-1)
F.hface(0, L, PORTAL_TOP, -D, 0, M['stone'])
F.box(-0.04, L + 0.04, PORTAL_TOP, PORTAL_TOP + 0.1, -D - 0.04, 0.04, M['metal'], skip='kb')
# horizontal stone course joints on the front (0.75 m courses, 15 mm dark reglets, skipped across the openings)
for y in [0.75 * k for k in range(1, 13)]:
    if y >= PORTAL_TOP - 0.2:
        break
    spans = [(0, L)]
    if y < ent[2] + 0.02:
        spans = [(0, ent[0]), (ent[1], L)]
    if abs(y - ocu.cy) < ocu.r + 0.34:
        dx = math.sqrt(max((ocu.r + 0.34) ** 2 - (y - ocu.cy) ** 2, 0))
        spans = [s for sp in spans for s in ((sp[0], min(sp[1], UC - dx)), (max(sp[0], UC + dx), sp[1])) if s[1] - s[0] > 0.05]
    for u0, u1 in spans:
        F.quad(u0, u1, y - 0.008, y + 0.008, 0.003, M['engr'])
# oculus: raised ring, reveal, glass, transom + 2 mullions in the lower half
ring = Circle(UC, 6.6, 2.32, n=40)
F.ring(ring, 0.32, 0.0, 0.07, M['stone'], inner_side=False)
F.reveal(ring.pts(), 0.07, 0.0, M['stone'])
# inside the ring (f2_0, f2_2): a stone hood fills the upper part, a crescent ("smile") glazed band across the middle
# divided by a metal grille of 7 mullions + a mid rail, and the lower part is a ring of segmented stone voussoirs
# (lettered band, illegible) on a stone fill.
CY, R0 = ocu.cy, ocu.r
F.reveal(ocu.pts(), 0.0, -0.45, M['stone'])
F.face(ocu.pts(), -0.45, M['engr'])                 # back plate (closes the gaps at the band ends)
def b_top(du): return CY + 0.18 + 0.32 * (du / 1.75) ** 2
def b_bot(du): return CY - 0.42 + 0.72 * (du / 1.75) ** 2
NB = 14
band_top = [(UC + -1.75 + 3.5 * k / NB, b_top(-1.75 + 3.5 * k / NB)) for k in range(NB + 1)]
band_bot = [(UC + -1.75 + 3.5 * k / NB, b_bot(-1.75 + 3.5 * k / NB)) for k in range(NB + 1)]
F.face(band_bot + band_top[::-1], -0.42, M['glass'])
F.reveal(band_bot + band_top[::-1], -0.3, -0.42, M['metal'])
for k in range(1, 8):
    du = -1.75 + 3.5 * k / 8
    F.box(UC + du - 0.03, UC + du + 0.03, b_bot(du), b_top(du), -0.42, -0.34, M['metal'], skip='k')
mid = [((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) for a, b in zip(band_top, band_bot)]
for (ua, ya), (ub, yb) in zip(mid, mid[1:]):
    F.face([(ua, ya - 0.025), (ub, yb - 0.025), (ub, yb + 0.025), (ua, ya + 0.025)], -0.36, M['metal'])
# upper hood: circle above the band's top edge, set back 0.3 m
ang = [math.pi * 2 * i / 48 for i in range(49)]
up = [(UC + R0 * math.cos(a), CY + R0 * math.sin(a)) for a in ang if CY + R0 * math.sin(a) > b_top(R0 * math.cos(a))]
up = sorted(up, key=lambda q: -q[0])          # right -> left over the top
F.face(band_top + up, -0.3, M['stone'])
# lower fill below the band, with the voussoir ring 1.35-1.85 m (12 blocks, dark joints)
lo = [(UC + R0 * math.cos(a), CY + R0 * math.sin(a)) for a in ang if CY + R0 * math.sin(a) < b_bot(R0 * math.cos(a))]
lo = sorted(lo, key=lambda q: q[0])            # left -> right under the bottom
F.face(lo + band_bot[::-1], -0.3, M['engr'])
a0, a1 = math.radians(196), math.radians(344)
for k in range(12):
    t0 = a0 + (a1 - a0) * k / 12 + 0.012; t1 = a0 + (a1 - a0) * (k + 1) / 12 - 0.012
    q = [(UC + r * math.cos(t), CY + r * math.sin(t)) for r, t in ((1.35, t0), (1.85, t0), (1.85, t1), (1.35, t1))]
    if min(p[1] for p in q) < b_bot(q[0][0] - UC) and max(p[1] for p in q) < b_bot(q[2][0] - UC) + 0.6:
        F.face(q, -0.26, M['stone'])
# entrance recess (1.0 m deep): stone reveals + soffit, glazed doors to 2.85, stone transom panel 2.85-3.6
e0, e1, eh = ent
F.side(e0, -0.3, eh, -1.0, 0.0, M['stone'], 1)
F.side(e1, -0.3, eh, -1.0, 0.0, M['stone'], -1)
F.hface(e0, e1, eh, -1.0, 0.0, M['stone'], up=False)
F.quad(e0, e1, 2.85, eh, -1.0, M['stone'])
F.quad(e0, e1, -0.3, 2.85, -1.02, M['glass'])
for k in range(5):
    u = e0 + 0.04 + (e1 - e0 - 0.08) * k / 4
    F.box(u - 0.04, u + 0.04, 0.0, 2.85, -1.02, -0.94, M['metal'], skip='k')
F.box(e0, e1, 2.78, 2.88, -1.02, -0.92, M['metal'], skip='k')
F.box(e0, e1, 2.1, 2.16, -1.02, -0.96, M['metal'], skip='k')
F.box(UC - 0.15, UC + 0.15, eh - 0.04, eh, -0.6, -0.3, M['metal'], skip='t')     # downlight
# lettering (engraved: dark, flush)
serif = '/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf'
bld.text('SCHOOL OF LAW', serif, 0.3, F.P(UC, 3.95, 0.004), F.T, (0, 0, 1), M['engr'], depth=0.004)
bld.text('CARGILL HALL', serif, 0.3, F.P(UC, 3.07, -0.996), F.T, (0, 0, 1), M['engr'], depth=0.004)
# arched niche at the top of the north return (f1_1): u = 0 side, local frame along -w
a_n = (OCT_OSM[0][0] + F.nx * -D, OCT_OSM[0][1] + F.nz * -D)
FN = Frame(bld, OCT_OSM[0], a_n)        # north return seen from outside (north): a = front corner -> back
if FN.nx * (-F.tx) + FN.nz * (-F.tz) < 0:
    FN = Frame(bld, a_n, OCT_OSM[0])
mid = 0.8 if FN.a == OCT_OSM[0] else FN.L - 0.8        # centred on the exposed 1.5 m of the return
niche = Arch(mid - 0.55, mid + 0.55, 5.9, 7.3, 0.55, n=10)
FN.window(niche, 0.45, M['stone'], M['metal'], M['glass'], fw=0.05, fd=0.06, mull_y=[6.6], mw=0.05)
FN.wall(0, FN.L, -0.3, PORTAL_TOP, M['stone'], holes=[niche.pts()])

# ------------------------------------------------------------------ terrace podium
tcx = sum(p[0] for p in TERR) / len(TERR); tcz = sum(p[1] for p in TERR) / len(TERR)
oct_set = set(OCT)
# deck
bld.fill([B(x, z, DECK) for x, z in TERR], M['paving'], (0, 0, 1))
def tframe(a, b):
    Fr = Frame(bld, a, b)
    # outward = away from the terrace interior: test a point just outside
    mx, mz = (a[0] + b[0]) / 2 + Fr.nx * 0.3, (a[1] + b[1]) / 2 + Fr.nz * 0.3
    if point_in(mx, mz, TERR):
        Fr = Frame(bld, b, a)
    return Fr

def point_in(x, z, poly):
    c = False
    for i in range(len(poly)):
        (x0, z0), (x1, z1) = poly[i - 1], poly[i]
        if (z0 > z) != (z1 > z) and x < x0 + (x1 - x0) * (z - z0) / (z1 - z0):
            c = not c
    return c

MURAL = [(-192.3, 83.4), (-194.5, 81.8), (-197.4, 80.9), (-199.1, 82.1), (-199.1, 83.0), (-204.1, 85.9)]
mural_len = sum(math.hypot(b[0] - a[0], b[1] - a[1]) for a, b in zip(MURAL, MURAL[1:]))
s_acc = 0.0
for i in range(len(TERR)):
    a, b = TERR[i], TERR[(i + 1) % len(TERR)]
    if a in oct_set and b in oct_set:
        continue
    Fr = tframe(a, b)
    on_mural = a in MURAL and b in MURAL
    if on_mural:
        # top 3.4 m at the Stearns end (-192.3, 83.4) -> 2.2 m at the west end, 0.35 m thick, painted
        ia, ib = MURAL.index(a), MURAL.index(b)
        s0 = sum(math.hypot(q[0] - p[0], q[1] - p[1]) for p, q in zip(MURAL[:min(ia, ib)], MURAL[1:min(ia, ib) + 1]))
        seg = math.hypot(b[0] - a[0], b[1] - a[1])
        def top(s):
            return 3.4 + (2.2 - 3.4) * s / mural_len
        # frame u runs a->b or b->a: map u to mural arclength
        def ht(u):
            s = s0 + (u if (Fr.a == MURAL[min(ia, ib)]) else seg - u)
            return top(s)
        Lr = Fr.L
        Fr.wall(0, Lr, 0, 0, M['mural_base'], outline=[(0, -0.3), (Lr, -0.3), (Lr, ht(Lr)), (0, ht(0))])
        Fr.wall(0, Lr, 0, 0, M['mural_base'], outline=[(0, DECK), (Lr, DECK), (Lr, ht(Lr)), (0, ht(0))], w=-0.35)
        Fr.bld.poly([Fr.P(0, ht(0), 0), Fr.P(Lr, ht(Lr), 0), Fr.P(Lr, ht(Lr), -0.35), Fr.P(0, ht(0), -0.35)], M['metal'], (0, 0, 1))
        # painted base band (yellow) and swashes (flat colour panels 8 mm proud)
        Fr.quad(0, Lr, 0.0, 0.55, 0.008, M['mural_yellow'])
        for k in range(max(1, int(Lr / 1.6))):
            u0 = k * 1.6 + rng.uniform(0, 0.4); u1 = min(Lr - 0.05, u0 + rng.uniform(0.9, 1.6))
            if u1 - u0 < 0.3: continue
            y0 = rng.uniform(0.7, 1.2); y1 = min(ht(u1), ht(u0)) - 0.15
            if y1 - y0 < 0.4: continue
            m = M['mural_teal'] if k % 3 != 1 else M['mural_orange']
            Fr.face([(u0, y0), (u1, y0 + 0.3), (u1 - 0.2, y1), (u0 + 0.3, y1 - 0.2)], 0.012, m)
        # picket railing on the deck side where the wall top is below 2.9 m
        for u in [0.06 + 0.12 * k for k in range(int(Lr / 0.12))]:
            if ht(u) < 2.9:
                Fr.box(u - 0.01, u + 0.01, ht(u), ht(u) + 1.0, -0.2, -0.18, M['metal'], skip='kb')
        if min(ht(0), ht(Lr)) < 2.9:
            Fr.bld.poly([Fr.P(0, ht(0) + 1.0, -0.16), Fr.P(Lr, ht(Lr) + 1.0, -0.16), Fr.P(Lr, ht(Lr) + 1.05, -0.16), Fr.P(0, ht(0) + 1.05, -0.16)], M['metal'], Fr.N)
            Fr.bld.poly([Fr.P(0, ht(0) + 1.05, -0.22), Fr.P(Lr, ht(Lr) + 1.05, -0.22), Fr.P(Lr, ht(Lr) + 1.05, -0.16), Fr.P(0, ht(0) + 1.05, -0.16)], M['metal'], (0, 0, 1))
        s_acc += seg
        continue
    # granite podium wall to the deck, stone parapet 1.0 m above it (S/E edges)
    Fr.box(-0.02, Fr.L + 0.02, -0.3, DECK, -0.3, 0.0, M['granite'], skip='k')
    Fr.box(-0.02, Fr.L + 0.02, DECK, DECK + 1.0, -0.3, 0.0, M['stone'], skip='')
    Fr.box(-0.04, Fr.L + 0.04, DECK + 1.0, DECK + 1.08, -0.34, 0.04, M['metal'], skip='')

# SE stair head house on the deck (BPDA box at the east tip): 5.0 x 2.6 m, 4.3 m
Fh = Frame(bld, (-190.5, 109.9), (-181.2, 104.9))
if point_in(*( ((-190.5 - 181.2) / 2 + Fh.nx * 0.5), ((109.9 + 104.9) / 2 + Fh.nz * 0.5)), TERR):
    Fh = Frame(bld, (-181.2, 104.9), (-190.5, 109.9))
Fh.box(1.2, 6.2, DECK, 4.3, -2.9, -0.3, M['stone'])
Fh.box(1.15, 6.25, 4.3, 4.38, -2.95, -0.25, M['metal'])
Fh.box(2.9, 4.0, DECK, DECK + 2.2, -0.31, -0.27, M['metal'], skip='k')        # door (deck side)

ob = bld.build()
print('CARGILL tris', bld.tris(), 'materials', len(bld.mats))
bpy.ops.wm.save_mainfile()
