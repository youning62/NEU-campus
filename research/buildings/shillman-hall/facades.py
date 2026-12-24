"""Shillman Hall (115 Forsyth St, 1995): the whole exterior as modelled geometry, headless and re-runnable.
  blender -b --factory-startup --python research/buildings/shillman-hall/facades.py
  blender -b assets/blender/westvillage/shillman-hall.blend --python tools/blender/blend2glb.py -- assets/glb/westvillage/shillman-hall.glb
Builds assets/blender/westvillage/shillman-hall.blend from scratch (one object `shillman-hall`, one material per surface).
Numbers: spec.md / facade-{arc,tower,wing}.json (Commons 2007/2008/Piotrus, Mapillary 2017-2026, BPDA BOS-LLS4J-CR9R8-IYHO5).

L-plan, SE corner = a 66 deg arc facing Centennial Common / Forsyth St: light precast frame with blue curtain glass
(12 bays x 3 panes, 3 storeys x 3 pane rows) over a fascia ("SHILLMAN HALL") on round precast columns in front of a
recessed red-brick ground storey, precast attic band "NORTHEASTERN UNIVERSITY". At both ends a precast pier with a window
strip, then a brick tower (bronze seal + "ROBERT J. SHILLMAN HALL"). Wings: red brick, precast bands, sparse windows."""
import sys, os, math, random
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import numpy as np
import bpy
import bkit
from bkit import Frame, Run, Geo, Mats, opening, flat, prism, lathe

REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
OUT = os.path.join(REPO, 'assets', 'blender', 'westvillage', 'shillman-hall.blend')
FONT = '/usr/share/fonts/truetype/liberation/LiberationSerif-Regular.ttf'
rnd = random.Random(4211)
bkit.reset_scene()

# ------------------------------------------------------------------ measured constants (spec.md)
C, R, TH0, TH1 = (-93.65, 235.90), 30.21, 83.24, 17.14                 # arc (deg, game x/z)
COL_H, FAS, CW_TOP, TOP, WING, TOWER = 4.0, 5.4, 16.3, 18.5, 17.5, 20.5
# round 3 (Commons 'Shillman Hall 03', sunlit; scale from the SW tower: seal 2.6 m = 115 px, arc ~12 % closer):
# heavy fins (9-10 px) every 2 panes, fin spacing ~4.8 m -> 9 bays x 2 wide panes (2.4 x 1.1 m), 3 pane rows per storey;
# one 1.8 m 2-light window per bay on the ground floor, a glazed door in bay 0; columns on the bay lines, line 2 empty.
STOREY, BAYS, PANES, RECESS = (CW_TOP - FAS) / 3, 9, 2, 2.5
NO_COL = (2,)                                    # bay lines without a column (Commons 03); east half unverified
BANDS = [(4.7, 5.15, 0.08), (9.4, 9.65, 0.05), (13.6, 13.85, 0.05)]
WIN_LV = [(1.4, 3.3), (6.1, 8.0), (10.5, 12.4), (14.6, 16.3)]
PIER_LV = [(0.9, 3.7), (5.8, 8.7), (9.5, 12.4), (13.2, 15.9), (16.6, 17.9)]
Ex = lambda z: -64.8 + (244.8 - z) * (1.4 / 22.7)          # east face
Sz = lambda x: 265.9 + (x + 90.1) * (1.2 / 21.2)           # south face (west wing)
F3x = lambda z: -82.9 + (z - 221.0) * (-1.2 / 19.9)        # north wing, yard (west) face
F4z = lambda x: 246.0 + (x + 89.8) * (1.2 / 20.4)          # west wing, yard (north) face
E = lambda z: (Ex(z), z)
S = lambda x: (x, Sz(x))
RING = [(-90.1, 265.9), (-111.3, 264.7), (-110.2, 244.8), (-89.8, 246.0), (-89.5, 240.6), (-84.1, 240.9), (-82.9, 221.0),
        (-63.4, 222.1), (-64.8, 244.8)]                     # OSM w29574944 (straight part; the arc follows)

M = Mats()
M.texture('shillmanBrick', bkit.brick_map('#7d3a2c', '#b8ada0', nb=4, nc=8, jp=4, seed=7, var=0.09), tile=(0.813, 0.542))
M.color('shillmanPrecast', '#d2d3cf', 0.8)
M.color('shillmanFrameWhite', '#e6e9e8', 0.45, 0.3)
M.color('glassShillman', '#34506a', 0.1, 0.25, night="{'day': ['#82a0b9', 0.2], 'night': ['#82a0b9', 0.03], 't0': 0, 't1': 1}")
M.color('glassLitShillman', '#34506a', 0.1, 0.25, night="{'day': ['#82a0b9', 0.2], 'night': ['#ffd49a', 1], 't0': 0, 't1': 1}")
M.color('shillmanBronze', '#8a6f5c', 0.5, 0.5)
M.color('shillmanLetters', '#3b3530', 0.6, 0.2)
M.color('shillmanRoof', '#9a9a96', 0.95)
M.color('shillmanMech', '#a7aaab', 0.6, 0.3)
M.color('lampShillman', '#ffe0a1', 0.4, night="{'day': ['#ffe2a8', 0.05], 'night': ['#ffe2a8', 2.2], 't0': 0, 't1': 1}")
BRICK, PC, FRAME, BRONZE, LET, ROOF, MECH, LAMP = ('shillmanBrick', 'shillmanPrecast', 'shillmanFrameWhite', 'shillmanBronze',
                                                   'shillmanLetters', 'shillmanRoof', 'shillmanMech', 'lampShillman')
glass = lambda p=0.4: 'glassLitShillman' if rnd.random() < p else 'glassShillman'
g = Geo(M)


def disc(F, uc, yc, r, w0, w1, mat, n=28):
    """cylinder with its axis along the frame normal (seal discs)."""
    pts = [(uc + r * math.cos(2 * math.pi * k / n), yc + r * math.sin(2 * math.pi * k / n)) for k in range(n)]
    g.poly(mat, [F.P(u, y, w1) for u, y in pts])
    for k in range(n):
        (u0, y0), (u1, y1) = pts[k], pts[(k + 1) % n]
        g.poly(mat, [F.P(u0, y0, w0), F.P(u1, y1, w0), F.P(u1, y1, w1), F.P(u0, y0, w1)])


def fit_letters(F_place, text, s_center, y0, cap, width, mat, depth=0.06, w0=0.0):
    tw = bkit.text_width(text, cap, FONT, 0.0)
    track = (width - tw) / max(1, len(text) - 1)
    bkit.letters(g, mat, F_place, text, s_center, y0, cap, FONT, track=track, depth=depth, w0=w0)


# ================================================================== 1. curved curtain facade (SE)
# reference polyline (OSM stubs + true arc), then resampled so every curtain pane is one flat facet
n0 = math.ceil((TH0 - TH1) / 1.5)
arc = [(C[0] + R * math.cos(math.radians(TH0 + (TH1 - TH0) * i / n0)), C[1] + R * math.sin(math.radians(TH0 + (TH1 - TH0) * i / n0))) for i in range(n0 + 1)]
REF = Run([S(-95.4)] + arc + [E(241.6)])
NP = BAYS * PANES
pts = []
for k in range(NP + 1):
    F, u = REF.at(REF.tot * k / NP)
    pts.append(F.xz(min(u, F.len)))
RUN = Run(pts)                                   # 36 facets = panes
BAY, PANE = RUN.tot / BAYS, RUN.tot / NP


def offset_pts(P, d):
    """mitred offset of a polyline (outward normal = Frame convention) by d."""
    out = []
    P = [np.array(p) for p in P]
    for i in range(len(P)):
        ns = []
        if i > 0:
            t = (P[i] - P[i - 1]) / np.linalg.norm(P[i] - P[i - 1]); ns.append(np.array([-t[1], t[0]]))
        if i < len(P) - 1:
            t = (P[i + 1] - P[i]) / np.linalg.norm(P[i + 1] - P[i]); ns.append(np.array([-t[1], t[0]]))
        m = sum(ns); m /= np.linalg.norm(m); c = m @ ns[0]
        out.append(tuple(P[i] + m * d / c))
    return out


OG, OF = -0.12, 0.15                             # glass plane, frame/fascia face
GL = Run(offset_pts(pts, OG)); FA = Run(offset_pts(pts, OF))
room = {(b, f): glass(0.45) for b in range(BAYS) for f in range(3)}      # night: lit per bay and storey (rooms)
for k, F in enumerate(GL.frames):                # glass + frame, per pane facet
    for f in range(3):
        y0, y1 = FAS + f * STOREY, FAS + (f + 1) * STOREY
        F.face(g, room[(k // PANES, f)], 'n', 0, F.len, y0, y1, 0, 0)
    heavy = k % PANES == 0
    F.box(g, FRAME, -0.16 if heavy else -0.04, 0.16 if heavy else 0.04, FAS, CW_TOP, 0, (OF - OG) if heavy else 0.12, 'nlr')
    if k == NP - 1:
        F.box(g, FRAME, F.len - 0.16, F.len + 0.16, FAS, CW_TOP, 0, OF - OG, 'nlr')
    for f in range(1, 3):                        # heavy bars at storey lines
        y = FAS + f * STOREY
        F.box(g, FRAME, 0, F.len, y - 0.14, y + 0.14, 0, OF - OG - 0.03, 'nud')
    for f in range(3):                           # thin transoms at 1/3, 2/3 of each storey (zone C: flat lines)
        if bkit.zone(FAS + f * STOREY) == 'C':
            for q in (1 / 3, 2 / 3):
                y = FAS + (f + q) * STOREY
                F.face(g, FRAME, 'n', 0, F.len, y - 0.035, y + 0.035, 0.02, 0.02)
            continue
        for q in (1 / 3, 2 / 3):
            y = FAS + (f + q) * STOREY
            F.box(g, FRAME, 0, F.len, y - 0.035, y + 0.035, 0, 0.1, 'nud')
for F in FA.frames:                              # fascia 4.0-5.4, attic 16.3-18.5, coping, soffits
    F.face(g, PC, 'n', 0, F.len, COL_H, FAS, 0, 0)
    F.face(g, PC, 'n', 0, F.len, CW_TOP, TOP, 0, 0)
    F.face(g, PC, 'u', 0, F.len, FAS - 1, FAS, OG - OF, 0)
    F.face(g, PC, 'd', 0, F.len, CW_TOP, CW_TOP + 1, OG - OF, 0)
    F.face(g, PC, 'u', 0, F.len, TOP - 1, TOP, -0.55, 0)
    F.box(g, PC, 0, F.len, TOP, TOP + 0.12, -0.45, 0.05, 'nud')
    F.face(g, PC, 'd', 0, F.len, COL_H, COL_H + 1, -RECESS - OF, 0)
FA.frames[0].face(g, PC, 'l', 0, 0, COL_H, FAS, OG - OF - 2.4, 0)
FA.frames[-1].face(g, PC, 'r', FA.frames[-1].len, FA.frames[-1].len, COL_H, FAS, OG - OF - 2.4, 0)
# lettering (raised dark serif caps): attic and fascia
fit_letters(lambda s: FA.at(s), 'NORTHEASTERN   UNIVERSITY', FA.tot / 2, 16.95, 1.0, 25 * 1.5 - 0.8, LET)   # ~1.5 m per letter (Commons 03)
fit_letters(lambda s: FA.at(s), 'SHILLMAN HALL', FA.tot / 2, 4.42, 0.55, 13 * 0.5 - 0.3, LET, depth=0.04)

# recessed ground storey (brick, 2.5 m behind the fascia): one white-framed 3-light window per bay, entrance glazing
IN = Run(offset_pts(pts, -RECESS))
IB = IN.tot / BAYS
ent = (4,)                                       # middle bay: entrance storefront (under SHILLMAN HALL)
door_bays = (0,)                                 # glazed door next to the SW pier (Commons 03)
for b in range(BAYS):
    for j in range(PANES):
        F = IN.frames[b * PANES + j]
        if b in ent or b in door_bays:                   # storefront / door: full-height glass, transom, door leaves
            F.wall(g, BRICK, 0, F.len, COL_H - 0.3, COL_H)
            opening(g, F, 0, F.len, 0.0, COL_H - 0.3, 0.05, BRICK, 'glassLitShillman', FRAME, 2, 1,
                    fw=0.05, mw=0.06, rowy=[2.5 / (COL_H - 0.3)], reveal=False)
            continue
        a = F.len - 0.9 if j == 0 else 0.0           # one 1.8 m window per bay, centred on the facet joint (2 lights)
        bb = 0.9 if j == PANES - 1 else F.len
        F.wall(g, BRICK, 0, F.len, 0.6, COL_H, [(a, bb, 0.65, 3.25)])
        F.box(g, PC, 0, F.len, 0, 0.6, 0, 0.04, 'nu')
        opening(g, F, a, bb, 0.65, 3.25, 0.12, BRICK, glass(0.6), FRAME, 1, 1, fw=0.05 if 0 < j < 2 else 0.07, mw=0.05,
                rowy=[(2.38 - 0.65) / 2.6], reveal=False, sill=(PC, 0.04, 0.06, 0.0))
        F.face(g, BRICK, 'u', a, bb, 0.65 - 1, 0.65, -0.12, 0); F.face(g, BRICK, 'd', a, bb, 3.25, 4.25, -0.12, 0)
        if j == 0:
            F.face(g, BRICK, 'r', a - 1, a, 0.65, 3.25, -0.12, 0)
        if j == PANES - 1:
            F.face(g, BRICK, 'l', bb, bb + 1, 0.65, 3.25, -0.12, 0)
# return walls of the recess at both ends (brick, from the inner wall out to the pier)
IN.frames[0].face(g, BRICK, 'r', 0, 0, 0, COL_H, 0, RECESS + OF)
IN.frames[-1].face(g, BRICK, 'l', IN.frames[-1].len, 0, 0, COL_H, 0, RECESS + OF)

# round precast columns on the bay lines (none on the entrance centre line): lathe profile + square plinth
PROFILE = [(0.0, 0.25), (0.44, 0.25), (0.46, 0.30), (0.44, 0.38), (0.40, 0.44), (0.40, 3.50), (0.43, 3.58), (0.47, 3.68),
           (0.52, 3.78), (0.52, COL_H)]
for b in range(1, BAYS):                           # columns on the bay lines (the run centre is mid-bay)
    if b in NO_COL:
        continue
    F, u = RUN.at(b * BAY)
    x, z = F.xz(u, -0.55)
    lathe(g, PC, x, z, PROFILE, n=16)
    Q = Frame((x - 0.475, z), (x + 0.475, z))
    Q.box(g, PC, 0, 0.95, 0, 0.25, -0.475, 0.475, 'nslru')
for b in range(BAYS):                                   # soffit downlights, one per bay
    F, u = RUN.at((b + 0.5) * BAY)
    x, z = F.xz(u, -1.2)
    g.poly(LAMP, [(x - 0.17, COL_H - 0.03, z - 0.17), (x + 0.17, COL_H - 0.03, z - 0.17), (x + 0.17, COL_H - 0.03, z + 0.17), (x - 0.17, COL_H - 0.03, z + 0.17)][::-1])


# ================================================================== 2. precast piers with window strips
def window_in(F, h, wall=BRICK, recess=0.15, mv=1, mh=(), sill=True):
    ua, ub, ya, yb = h
    opening(g, F, ua, ub, ya, yb, recess, wall, glass(), FRAME, mv + 1, len(mh) + 1, fw=0.07, mw=0.06,
            rowy=list(mh) or None, sill=(PC, 0.05, 0.08, 0.06) if sill else None)


def pier(a, b, top):
    F = Frame(a, b); w = 0.95; ua = (F.len - w) / 2
    hs = [(ua, ua + w, y0, y1) for y0, y1 in PIER_LV if y1 < top - 0.3]
    F.wall(g, PC, 0, F.len, 0, top, hs)
    for h in hs:
        window_in(F, h, PC, mv=0, mh=(0.33, 0.66), sill=False)
    F.box(g, PC, -0.05, F.len + 0.05, top, top + 0.12, -0.3, 0.05, 'nud')
    return F


pier(E(241.6), E(239.0), TOP)
pier(S(-98.0), S(-95.4), TOP)


# ================================================================== 3. brick towers (seal + name) 20.5 m
def tower(a, b, depth, top):
    F = Frame(a, b); O = 0.6; W = F.len
    F.box(g, BRICK, 0, W, 0, top, -depth, O, 'nlr')
    F.face(g, BRICK, 's', 0, W, WING - 0.1, top, -depth, -depth)
    F.face(g, ROOF, 'u', 0, W, top - 1, top, -depth, O)
    F.box(g, PC, -0.06, W + 0.06, top - 0.2, top + 0.06, -depth - 0.06, O + 0.08, 'nlrud')
    F.box(g, PC, -0.05, W + 0.05, 0, 0.9, -0.2, O + 0.05, 'nlru')
    for y0, y1, d in BANDS:
        F.box(g, PC, -d, W + d, y0, y1, -0.2, O + d, 'nlrud')
    for r, d in ((1.3, 0.08), (1.05, 0.14), (0.55, 0.18)):          # bronze seal, centre 17.0 m
        disc(F, W / 2, 17.0, r, O, O + d, BRONZE)
    fit_letters(lambda s: (F, s), 'ROBERT J. SHILLMAN HALL', W / 2, 11.35, 0.34, min(W - 1.0, 6.4), LET, depth=0.03, w0=O)
    return F


for a, b in ((E(239.0), E(229.0)), (S(-105.0), S(-98.0))):
    tower(a, b, 7, TOWER)


# ================================================================== 4. brick wing walls (bands, sparse windows)
def brick_run(a, b, top, win=(), levels=None, pierstrip=None, door=None):
    F = Frame(a, b); W = F.len; holes = []; wins = []
    for u, w in win:
        for li, (y0, y1) in enumerate(WIN_LV):
            if y1 > top - 0.6 or (levels is not None and li not in levels):
                continue
            h = (u - w / 2, u + w / 2, y0, y1); holes.append(h); wins.append(h)
    doors = list(door) if isinstance(door, (list, tuple)) else ([] if door is None else [door])
    for d_ in doors:
        holes.append((d_ - 0.95, d_ + 0.95, 0, 2.6))
    spans = [(0, W)]
    if pierstrip:
        p0, p1 = pierstrip; pw = 0.95; ua = (p0 + p1 - pw) / 2
        ph = [(ua, ua + pw, y0, y1) for y0, y1 in PIER_LV if y1 < top - 0.3]
        F.wall(g, PC, p0, p1, 0, top, ph)
        for h in ph:
            window_in(F, h, PC, mv=0, mh=(0.33, 0.66), sill=False)
        F.box(g, PC, p0, p1, 0, top, 0, 0.04, 'lr')
        spans = [(x0, x1) for x0, x1 in ((0, p0), (p1, W)) if x1 - x0 > 0.05]
    for x0, x1 in spans:
        F.wall(g, BRICK, x0, x1, 0, top, [h for h in holes if h[0] >= x0 and h[1] <= x1])
        cuts = [h for h in holes if h[2] < 0.9 and h[0] >= x0 and h[1] <= x1]
        u = x0
        for h in sorted(cuts) + [(x1, x1)]:
            if h[0] > u:
                F.box(g, PC, u - (0.05 if u == x0 else 0), h[0] + (0.05 if h[0] == x1 else 0), 0, 0.9, -0.1, 0.05, 'nu')
            u = max(u, h[1])
        for y0, y1, d in BANDS:
            if y1 < top - 0.5:
                F.box(g, PC, x0 - d, x1 + d, y0, y1, -0.1, d, 'nud')
    F.box(g, PC, -0.06, W + 0.06, top - 0.22, top + 0.06, -0.3, 0.06, 'nud')
    for h in wins:
        window_in(F, h, BRICK, mv=1)
    for u in doors:
        F.face(g, MECH, 'n', u - 0.95, u + 0.95, 0, 2.6, -0.12, -0.12)
        F.face(g, BRICK, 'r', u - 1.95, u - 0.95, 0, 2.6, -0.12, 0); F.face(g, BRICK, 'l', u + 0.95, u + 1.95, 0, 2.6, -0.12, 0)
        F.face(g, BRICK, 'd', u - 0.95, u + 0.95, 2.6, 3.6, -0.12, 0)
        F.box(g, MECH, u - 0.02, u + 0.02, 0, 2.6, -0.12, -0.08, 'nlr')
        F.box(g, PC, u - 1.1, u + 1.1, 2.6, 2.85, 0, 0.08, 'nlrud')
        F.box(g, LAMP, u - 0.09, u + 0.09, 2.95, 3.2, 0.0, 0.12, 'nlrud')
    return F


NW_, NE_, WN, WS = (-82.9, 221.0), (-63.4, 222.1), (-110.2, 244.8), (-111.3, 264.7)
brick_run(E(229.0), NE_, WING, win=[(3.4, 1.3)])                                  # east face north of the tower (f1_0)
brick_run(NE_, NW_, WING, win=[(4.0, 1.3)], pierstrip=(17.0, 19.55))              # north face (f2_0, f4_0)
brick_run(NW_, (F3x(236), 236), WING, win=[(9.0, 1.3)], levels=[1, 2, 3], door=4.0)  # yard faces: NO photo (inferred)
brick_run((F3x(236), 236), (-84.1, 240.9), TOP)                                   # (ground storey inside the infill below)
brick_run((-84.1, 240.9), (-89.5, 240.6), TOP, win=[(2.7, 1.3)], levels=[1, 2, 3])
brick_run((-89.5, 240.6), (-89.8, 246.0), TOP)
brick_run((-89.8, 246.0), (-100, F4z(-100)), TOP, win=[(5.1, 1.3)], levels=[1, 2, 3])
brick_run((-100, F4z(-100)), WN, WING, win=[(5.0, 1.3)])

# one-storey yard infill in the inner corner of the L (BPDA BOS-LLS4J-CR9R8-IYHO5 roof 4.9-5.0; no photo of the yard):
# brick, precast base and coping, diagonal NW face with two service doors (positions inferred)
INFILL = [(-101.55, 241.1), (-87.7, 229.6), (-83.3, 229.6), (-83.6, 240.9), (-89.2, 240.7), (-89.5, 246.3), (-101.75, 245.6)]
INF_TOP = 5.0
brick_run(INFILL[1], INFILL[0], INF_TOP, door=[6.0, 12.0])  # diagonal NW face (18.0 m), two service doors
brick_run(INFILL[2], INFILL[1], INF_TOP)                    # north end (4.4 m)
brick_run(INFILL[0], INFILL[6], INF_TOP)                    # west end (4.5 m)
flat(g, ROOF, INFILL, INF_TOP - 0.15)
brick_run(WN, WS, WING, win=[(16.0, 1.3)])                                        # west face (f5_0, far)
brick_run(WS, S(-105.0), WING, win=[(3.0, 1.3)], levels=[0])                     # south face west of the tower (r04)


# ================================================================== 5. roofs: core 18.5, wings 17.5 with sunken mech wells (BPDA 14 m)
def clip(poly, p, q, keep):
    """Sutherland-Hodgman: keep the side of line p->q that contains point keep."""
    d = np.array(q) - np.array(p); nrm = np.array([-d[1], d[0]])
    sgn = np.sign((np.array(keep) - p) @ nrm)
    f = lambda x: ((np.array(x) - p) @ nrm) * sgn
    out = []
    for i in range(len(poly)):
        a, b = np.array(poly[i]), np.array(poly[(i + 1) % len(poly)])
        fa, fb = f(a), f(b)
        if fa >= 0:
            out.append(tuple(a))
        if (fa >= 0) != (fb >= 0):
            out.append(tuple(a + (b - a) * fa / (fa - fb)))
    return out


ring = RING[1:-1] + [tuple(p) for p in pts[::-1]]          # straight sides + the curtain facets (east -> west)
lN = (E(236), (F3x(236), 236)); lW = ((-100, F4z(-100)), S(-100))
core = clip(clip(ring, *lN, (-80, 250)), *lW, (-80, 250))
wingN = clip(ring, *lN, (-75, 225))
wingW = clip(ring, *lW, (-105, 255))
wellN = [(-82.0, 222.6), (-66.2, 223.5), (-66.6, 229.4), (-81.6, 228.6)]
wellW = [(-109.6, 247.5), (-101.6, 247.9), (-102.4, 262.4), (-110.4, 262.0)]
flat(g, ROOF, core, TOP)
flat(g, ROOF, wingN, WING, [wellN])
flat(g, ROOF, wingW, WING, [wellW])
for a, b in (lN, lW):                                       # step walls core -> wings (facing the wing roofs)
    for F in (Frame(a, b), Frame(b, a)):
        F.face(g, BRICK, 'n', 0, F.len, WING, TOP, 0, 0)
    Frame(a, b).box(g, PC, 0, Frame(a, b).len, TOP, TOP + 0.12, -0.2, 0.2, 'nsu')
for w in (wellN, wellW):                                    # wells: inner walls, floor, units
    for i in range(4):
        F = Frame(w[i], w[(i + 1) % 4])
        F.face(g, BRICK, 'n', 0, F.len, 14.0, WING, 0, 0)
    flat(g, ROOF, w, 14.0)


def rbox(mat, cx, cz, w, d, y0, y1, r=0.0):
    ax = np.array([math.cos(r), -math.sin(r)]); c = np.array([cx, cz])
    Frame(c - ax * w / 2, c + ax * w / 2).box(g, mat, 0, w, y0, y1, -d / 2, d / 2, 'nsudlr')


for x, z, w_, d_, h_, r_ in [(-74.5, 225.7, 14.0, 3.2, 3.0, -0.057), (-68.6, 226.5, 2.0, 2.4, 2.2, -0.057), (-80.0, 226.0, 2.4, 2.0, 1.8, -0.057),
                             (-107.4, 254.5, 2.4, 12.5, 2.8, -0.055), (-104.0, 249.5, 4.6, 2.4, 2.4, -0.055)]:
    rbox(MECH, x, z, w_, d_, 14.0, 14.0 + h_, r_)
for x, z in ((-87.5, 241.8), (-89.7, 247.8), (-86.8, 249.6)):
    bkit.cyl(g, MECH, x, z, 0.45, TOP, TOP + 0.8, n=12)
rbox(MECH, -88.4, 245.0, 1.6, 1.2, TOP, TOP + 1.0); rbox(MECH, -78.0, 246.0, 1.2, 1.2, TOP, TOP + 0.9)
lathe(g, PC, -108.6, 245.9, [(0.0, WING + 4.2), (0.65, WING + 4.2), (0.65, WING), ][::-1], n=16)   # concrete flue (r04)

# ------------------------------------------------------------------ build + save
ob = g.build('shillman-hall')
bkit.save_and_report(OUT, [ob])
print('SHILLMAN tris', g.tris(), 'run', round(RUN.tot, 2), 'bay', round(BAY, 3))
