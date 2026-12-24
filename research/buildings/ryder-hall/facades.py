"""Ryder Hall (11 Leon St): the whole exterior as modelled geometry, headless and re-runnable.
  blender -b --factory-startup --python research/buildings/ryder-hall/facades.py
  blender -b assets/blender/westvillage/ryder-hall.blend --python tools/blender/blend2glb.py -- assets/glb/westvillage/ryder-hall.glb
Builds assets/blender/westvillage/ryder-hall.blend from scratch: one object `ryder-hall`, one material per surface type.
Every number is from spec.md / facade-{north,west,south,east}.json (Mapillary 2017-2026, Commons 2008, BPDA massing).

Converted early-20th-c. loft block: red-brown brick, wide white steel-look windows (4 lights + heavy centre mullion,
3 rows) and narrow ones, a deep cast-stone lintel block over every window, cast-stone plinth with pier bases.
3 storeys along Centennial Common (north block), 4 storeys on the Ryder Lot side (south block), SW stair tower to 20.4,
north entry bay with a white gabled portico and a glass pyramid, round skylight drum and penthouse on the north roof."""
import sys, os, math, random
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import numpy as np
import bpy
import bkit
from bkit import Frame, Geo, Mats, opening, flat, prism

REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
OUT = os.path.join(REPO, 'assets', 'blender', 'westvillage', 'ryder-hall.blend')
FONT = '/usr/share/fonts/truetype/liberation/LiberationSerif-Regular.ttf'
rnd = random.Random(11)
bkit.reset_scene()

# ------------------------------------------------------------------ measured constants (spec.md)
FL = [(0.0, 4.6), (4.6, 4.1), (8.7, 4.1), (12.8, 4.1)]          # floor base, height
TOP3, TOP4, PAR3, PAR4, ROOF3, ROOF4, TOWER = 12.8, 16.9, 13.3, 17.5, 12.95, 17.05, 20.4
WIN_G, WIN_U = (1.0, 3.6), (0.55, 3.2)                           # sill, head above the floor line
TYPES = {'W': dict(w=3.3, v=3, h=2, bay=4.3, centre=True), 'N': dict(w=1.5, v=1, h=2, bay=2.3),
         'M': dict(w=1.6, v=2, h=2, bay=1.6)}
REC = 0.16                                                        # window reveal
P = dict(NE=(-78.4, 341.0), SE=(-82.8, 381.1), SW=(-156.8, 372.9), NW=(-152.3, 332.8),
         stepW=(-154.7, 354.2), stepM=(-104.4, 360.9), stepN=(-103.5, 353.4), stepE=(-80.0, 356.0))
NORTH_POLY = [P['NW'], (-120.7, 336.3), (-114.1, 337.1), (-110.3, 337.5), (-85.6, 340.2), (-83.3, 340.5), P['NE'],
              (-78.7, 344.4), P['stepE'], P['stepN'], P['stepM'], P['stepW']]
SOUTH_POLY = [P['stepW'], P['stepM'], P['stepN'], P['stepE'], P['SE'], P['SW']]

M = Mats()
M.texture('ryderBrick', bkit.brick_map('#8e5745', '#a89c8e', nb=4, nc=8, jp=4, seed=21, var=0.12), tile=(0.813, 0.542))
M.color('ryderCastStone', '#cbc2b0', 0.85)
M.color('ryderFrameWhite', '#e6e6e0', 0.5)
M.color('glassRyder', '#28323a', 0.12, 0.1, night="{'day': ['#7f93a6', 0.08], 'night': ['#1c2228', 0.03], 't0': 0, 't1': 1}")
M.color('glassLitRyder', '#28323a', 0.12, 0.1, night="{'day': ['#7f93a6', 0.08], 'night': ['#ffd49a', 0.95], 't0': 0, 't1': 1}")
M.color('ryderRoofMembrane', '#d5d5d0', 0.95)
M.color('ryderPediment', '#7a1f25', 0.7)
M.color('ryderWoodDoor', '#6e4f33', 0.6)
M.color('ryderMech', '#9a9d9f', 0.6, 0.3)
M.color('lampRyder', '#ffe0a1', 0.4, night="{'day': ['#ffe2a8', 0.05], 'night': ['#ffe2a8', 2.2], 't0': 0, 't1': 1}")
BRICK, STONE, FRAME, ROOF, RED, WOOD, MECH, LAMP = ('ryderBrick', 'ryderCastStone', 'ryderFrameWhite', 'ryderRoofMembrane',
                                                    'ryderPediment', 'ryderWoodDoor', 'ryderMech', 'lampRyder')
glass = lambda p=0.33: 'glassLitRyder' if rnd.random() < p else 'glassRyder'
g = Geo(M)
AX = np.array([P['SE'][0] - P['SW'][0], P['SE'][1] - P['SW'][1]]); AX /= np.linalg.norm(AX)


def lay(u0, seq):
    """bay sequence from u0: 'W' / 'N' / 'M' (one window per bay), numbers (solid pier), 'D' (8.15 m: two W)."""
    out, u = [], u0
    for s in seq:
        if isinstance(s, (int, float)):
            u += s
        elif s == 'D':
            out += [dict(c=u + 2.05, t='W'), dict(c=u + 6.1, t='W')]; u += 8.15
        else:
            out.append(dict(c=u + TYPES[s]['bay'] / 2, t=s)); u += TYPES[s]['bay']
    return out


def win(F, c, t, y0, ground):
    T = TYPES[t]; s, h = WIN_G if ground else WIN_U
    ua, ub, ya, yb = c - T['w'] / 2, c + T['w'] / 2, y0 + s, y0 + h
    heavy = {0.5: 0.18} if T.get('centre') else None
    opening(g, F, ua, ub, ya, yb, REC, BRICK, glass(), FRAME, T['v'] + 1, T['h'] + 1, fw=0.07, mw=0.045, fd=0.07,
            heavy=heavy, sill=(FRAME, 0.05, 0.05, 0.03))
    z = bkit.zone(ya)
    if z == 'A':                     # lowest row = operable hoppers: inner sash frames (xN1 / f2_0), zone A only
        yr = ya + (yb - ya) / (T['h'] + 1)
        F.box(g, FRAME, ua + 0.07, ub - 0.07, yr - 0.08, yr - 0.045, -REC + 0.07, -REC + 0.1, 'nud')
    F.box(g, STONE, ua - 0.2, ub + 0.2, yb + 0.02, yb + 0.5, 0, 0.1, 'nlrud' if z != 'C' else 'nd')   # cast-stone lintel


def door(F, d):
    r, ua, ub, yb = 0.3, d['c'] - d['w'] / 2, d['c'] + d['w'] / 2, d['h']
    F.face(g, BRICK, 'r', ua - 1, ua, 0, yb, -r, 0); F.face(g, BRICK, 'l', ub, ub + 1, 0, yb, -r, 0)
    F.face(g, BRICK, 'd', ua, ub, yb, yb + 1, -r, 0)
    if d.get('wood'):
        F.face(g, WOOD, 'n', ua, ub, 0, yb, -r, -r)
        F.box(g, WOOD, ua + 0.12, ub - 0.12, 0.9, 1.0, -r, -r + 0.04, 'nud')
        for k in (0, 1):                                    # two glazed upper panels + transom (xSW)
            a = ua + 0.18 + k * (d['w'] - 0.36) / 2
            F.face(g, 'glassRyder', 'n', a + 0.04, a + (d['w'] - 0.36) / 2 - 0.04, 1.15, yb - 0.55, -r + 0.01, -r + 0.01)
        F.face(g, 'glassRyder', 'n', ua + 0.15, ub - 0.15, yb - 0.45, yb - 0.1, -r + 0.01, -r + 0.01)
        F.box(g, WOOD, ua, ub, yb - 0.55, yb - 0.45, -r, -r + 0.05, 'nud')
        return
    leaves = 2 if d.get('type') == 'double' else 1
    opening(g, F, ua, ub, 0, yb, r, BRICK, 'glassLitRyder', FRAME, leaves, 1, fw=0.08, mw=0.12, rowy=[0.8], reveal=False)
    F.box(g, FRAME, ua, ub, 0, 0.25, -r, -r + 0.06, 'nu')


def run(F, u0, u1, opens, floors, top, par, skip=None, doors=(), base=True, band=True):
    for fi in floors:
        y0, fh = FL[fi]; gr = fi == 0; holes = []
        for op in opens:
            if skip and skip(op, fi):
                continue
            T = TYPES[op['t']]; s, h = WIN_G if gr else WIN_U
            holes.append((op['c'] - T['w'] / 2, op['c'] + T['w'] / 2, y0 + s, y0 + h, op))
        if gr:
            for d in doors:
                holes.append((d['c'] - d['w'] / 2, d['c'] + d['w'] / 2, 0, d['h'], dict(door=d)))
        F.wall(g, BRICK, u0, u1, y0 if not (gr and base) else 0.85, min(y0 + fh, top), [h[:4] for h in holes])
        for h in holes:
            if 'door' in h[4]:
                door(F, h[4]['door'])
            else:
                win(F, h[4]['c'], h[4]['t'], y0, gr)
    yTop = sum(FL[floors[-1]])
    if top > yTop + 0.01:
        F.face(g, BRICK, 'n', u0, u1, yTop, top, 0, 0)
    if par > top:
        F.box(g, BRICK, u0, u1, top, par, -0.3, 0, 'ns')
        if band:                     # light parapet band above the top lintels (Commons 2008, Mapillary f2_0 / 1011271491404004)
            F.box(g, STONE, u0, u1, top - 0.35, par, 0, 0.03, 'nd')
        F.box(g, STONE, u0 - 0.03, u1 + 0.03, par, par + 0.1, -0.35, 0.05, 'nud')
    if base and floors[0] == 0:
        cuts = sorted((d['c'] - d['w'] / 2, d['c'] + d['w'] / 2) for d in doors)
        u = u0
        for a, b in cuts + [(u1, u1)]:
            if a > u:
                F.box(g, STONE, u, a, 0, 0.85, -0.02, 0.06, 'nudlr')
            u = max(u, b)
        ops = sorted((o['c'] - TYPES[o['t']]['w'] / 2, o['c'] + TYPES[o['t']]['w'] / 2) for o in opens if not (skip and skip(o, 0)))
        for (a0, a1), (b0, b1) in zip(ops, ops[1:]):
            if b0 - a1 > 0.5:
                F.box(g, STONE, a1 + 0.05, b0 - 0.05, 0, 1.0, 0, 0.12, 'nudlr')      # pier bases (f2_0 / xN1)


def bay(F, u0, u1, d, y0, y1, cope=True):
    """projecting bay on F (u0..u1, out d): returns its front frame; side returns + coping."""
    G = Frame(F.xz(u0, d), F.xz(u1, d))
    F.face(g, BRICK, 'l', u0, u0, y0, y1, 0, d); F.face(g, BRICK, 'r', u1, u1, y0, y1, 0, d)
    if cope:
        G.box(g, STONE, -0.05, G.len + 0.05, y1, y1 + 0.12, -d - 0.05, 0.06, 'nudlr')
    return G


def rbox(mat, cx, cz, w, d, y0, y1, r=None):
    """box centred (cx, cz), w along the building axis (or rotY r, three.js convention), d across."""
    ax = AX if r is None else np.array([math.cos(r), -math.sin(r)])
    c = np.array([cx, cz])
    F = Frame(c - ax * w / 2, c + ax * w / 2)
    F.box(g, mat, 0, w, y0, y1, -d / 2, d / 2, 'nsudlr')


# ================================================================== NORTH facade (Centennial Common), a = NE, b = NW
fN = Frame(P['NE'], P['NW'])
# round 3: Commons 2008 frontal photo, scale 53 px/m from the W windows: 7 W + N, then the projecting brick entry bay
# (only 3.2 m wide, u 32.0-35.2, windows tight against it), then 9 W; both corner piers come out at 1.35-1.4 m.
EB0, EB1 = 32.0, 35.2
run(fN, 0, EB0, lay(0.9, ['W'] * 7 + ['N']), [0, 1, 2], TOP3, PAR3)
run(fN, EB1, fN.len, lay(34.8, ['W'] * 9), [0, 1, 2], TOP3, PAR3)
G = bay(fN, EB0, EB1, 0.35, 0, 14.3)                                 # entry bay, projects 0.35, rises to 14.3
run(G, 0, G.len, [dict(c=G.len / 2, t='M')], [0, 1, 2], 14.3, 14.3, skip=lambda o, f: f == 0,
    doors=[dict(c=1.0, w=1.3, h=2.8, type='double')])
# raised box of the entry bay above the north roof (5 m deep) + glass pyramid skylight (Commons 2008)
for a, b in [(fN.xz(EB0, -5), fN.xz(EB0, 0)), (fN.xz(EB1, 0), fN.xz(EB1, -5)), (fN.xz(EB1, -5), fN.xz(EB0, -5))]:
    F = Frame(a, b); F.face(g, BRICK, 'n', 0, F.len, ROOF3, 14.3, 0, 0)
fN.face(g, ROOF, 'u', EB0, EB1, 14.28, 14.3, -5, 0.35)


def pyramid(c, hb, h):
    t = AX; n = np.array([-AX[1], AX[0]])
    cor = [np.array(c) + (t * a + n * b) * hb for a, b in [(-1, -1), (1, -1), (1, 1), (-1, 1)]]
    apex = (c[0], 14.3 + h, c[1])
    for k in range(4):
        p, q = cor[k], cor[(k + 1) % 4]
        tri = [(p[0], 14.3, p[1]), (q[0], 14.3, q[1]), apex]
        a_, b_, c_ = (np.array(x) for x in tri)
        nn = np.cross(b_ - a_, c_ - a_); mid = (a_ + b_) / 2 - np.array([c[0], 14.3, c[1]])
        if nn @ mid < 0:
            tri = tri[::-1]
        g.poly('glassLitRyder', tri)
        # white ribs: hip and mid rib
        for s in (p, (p + q) / 2):
            d = np.array(apex) - np.array((s[0], 14.3, s[1])); side = np.cross(d, [0, 1, 0]); side = side / (np.linalg.norm(side) + 1e-9) * 0.05
            s3 = np.array((s[0], 14.32, s[1]))
            g.poly(FRAME, [tuple(s3 - side), tuple(s3 + side), tuple(np.array(apex) + side * 0.2 + [0, 0.02, 0]), tuple(np.array(apex) - side * 0.2 + [0, 0.02, 0])])
            g.poly(FRAME, [tuple(s3 + side), tuple(s3 - side), tuple(np.array(apex) - side * 0.2 + [0, 0.02, 0]), tuple(np.array(apex) + side * 0.2 + [0, 0.02, 0])])
    rbox(FRAME, c[0], c[1], hb * 2 + 0.2, hb * 2 + 0.2, 14.28, 14.55)


pyramid(fN.xz((EB0 + EB1) / 2, -2.3), 1.25, 3.6)          # slender: apex ~17.9 (Commons 2008)

# white gabled portico, dark-red tympanum, 2 square columns + 2 wall pilasters (Commons 2008 / Mapillary 2021)
G = fN                                   # the portico stands on the main wall, centred on the bay's east edge (photo)
c, w, dep, colH, ped = 31.95, 3.6, 2.2, 3.0, 1.05
u0, u1 = c - w / 2, c + w / 2
for u in (u0 + 0.15, u1 - 0.15):
    G.box(g, FRAME, u - 0.16, u + 0.16, 0.15, colH, dep - 0.42, dep - 0.1, 'nlrs')
    G.box(g, STONE, u - 0.22, u + 0.22, 0, 0.15, dep - 0.48, dep - 0.04, 'nlrsu')          # column plinths
    G.box(g, FRAME, u - 0.14, u + 0.14, 0.15, colH, 0, 0.12, 'nlr')
G.box(g, FRAME, u0 - 0.1, u1 + 0.1, colH, colH + 0.32, 0, dep, 'nlrsd')                      # entablature
yb = colH + 0.32
g.poly(RED, [G.P(u0, yb, dep), G.P(u1, yb, dep), G.P(c, yb + ped, dep)])                     # tympanum
for s in (-1, 1):
    ue = u0 - 0.12 if s < 0 else u1 + 0.12
    sl = [G.P(ue, yb - 0.02, dep + 0.08), G.P(c, yb + ped + 0.08, dep + 0.08), G.P(c, yb + ped + 0.08, 0), G.P(ue, yb - 0.02, 0)]
    if s > 0:
        sl = sl[::-1]
    g.poly(FRAME, sl)                                                                       # roof slope
    rk = [G.P(ue, yb - 0.2, dep + 0.08), G.P(c, yb + ped - 0.12, dep + 0.08), G.P(c, yb + ped + 0.08, dep + 0.08), G.P(ue, yb - 0.02, dep + 0.08)]
    if s > 0:
        rk = [rk[1], rk[0], rk[3], rk[2]]
    g.poly(FRAME, rk)                                                                       # raking cornice face
G.box(g, FRAME, u0 - 0.1, u1 + 0.1, yb - 0.02, yb + 0.12, dep, dep + 0.07, 'nud')            # horizontal cornice
G.box(g, FRAME, c - 0.16, c + 0.16, yb + 0.42, yb + 0.74, dep, dep + 0.03, 'nlrud')          # white square plaque
place = lambda s: (G, s)
bkit.letters(g, FRAME, place, 'Northeastern', c, yb + 0.2, 0.12, FONT, track=0.012, depth=0.02, w0=dep)
bkit.letters(g, FRAME, place, 'UNIVERSITY', c, yb + 0.12, 0.055, FONT, track=0.012, depth=0.02, w0=dep)
fN.box(g, MECH, u1 + 0.05, EB1 - 0.1, 3.05, 3.17, 0.35, 1.6, 'nlrud')                      # grey metal shed canopy
p = fN.xz(EB1 - 0.2, 1.5); rbox(MECH, p[0], p[1], 0.08, 0.08, 0, 3.05)
p = G.xz(c, 1.0); rbox(LAMP, p[0], p[1], 0.5, 0.5, colH - 0.06, colH)
for u in (27.75, 42.75):                                                                     # wall lanterns (photo)
    fN.box(g, LAMP, u - 0.12, u + 0.12, 2.8, 3.15, 0, 0.16, 'nlrud')

# ================================================================== WEST facade (Leon St), a = NW, b = SW
fW = Frame(P['NW'], P['SW'])
run(fW, 0, 21.5, lay(0.9, ['N', 'N', 'W', 'W', 'W', 'N']), [0, 1, 2], TOP3, PAR3)
run(fW, 21.5, 35.1, lay(21.85, ['W', 'W', 'W']), [0, 1, 2, 3], TOP4, PAR4)
fW.face(g, BRICK, 'l', 21.5, 21.5, PAR3 + 0.1, PAR4, -0.3, 0)                                 # step end face
T = bay(fW, 35.1, 40.85, 0.5, 0, TOWER, cope=False)                                          # SW stair tower bay
dc = 2.3
run(T, 0, T.len, [dict(c=dc + 0.35, t='N')], [0, 1, 2, 3], TOWER, TOWER + 0.4, skip=lambda o, f: f == 0,
    doors=[dict(c=dc, w=1.7, h=2.9, wood=True)], band=False)
# cast-stone door surround, hood, blank plaque (text not legible in any reference)
T.box(g, STONE, dc - 1.2, dc - 0.85, 0, 3.05, 0, 0.12, 'nlru')
T.box(g, STONE, dc + 0.85, dc + 1.2, 0, 3.05, 0, 0.12, 'nlru')
T.box(g, STONE, dc - 1.35, dc + 1.35, 3.05, 3.4, 0, 0.3, 'nlrud')
T.box(g, STONE, dc - 1.25, dc + 1.25, 3.4, 3.48, 0, 0.22, 'nlru')
T.box(g, STONE, dc - 1.0, dc + 1.0, 4.05, 4.55, 0, 0.04, 'nlrud')
T.box(g, LAMP, dc + 1.5, dc + 1.72, 2.45, 2.77, 0, 0.15, 'nlrud')

# ================================================================== SOUTH facade (Ryder Lot), a = SW, b = SE
fS = Frame(P['SW'], P['SE'])
run(fS, -0.5, 7.7, [dict(c=3.6, t='N')], [0, 1, 2, 3], TOWER, TOWER + 0.4, band=False)
run(fS, 7.7, fS.len, lay(8.5, ['D'] * 8), [0, 1, 2, 3], TOP4, PAR4)
# tower above the main roof: east + north faces, parapet, roof
tNW = np.array(fW.xz(35.1, 0.5)); tSW = np.array(P['SW']) - AX * 0.5; tSE = np.array(P['SW']) + AX * 7.7; tNE = tNW + AX * 8.2
for a, b in [(tSE, tNE), (tNE, tNW)]:
    F = Frame(a, b)
    F.face(g, BRICK, 'n', 0, F.len, ROOF4, TOWER, 0, 0)
    F.box(g, BRICK, 0, F.len, TOWER, TOWER + 0.4, -0.3, 0, 'ns')
    F.box(g, STONE, -0.03, F.len + 0.03, TOWER + 0.4, TOWER + 0.5, -0.35, 0.05, 'nud')
flat(g, ROOF, [tuple(tSW), tuple(tSE), tuple(tNE), tuple(tNW)], TOWER + 0.1)

# ================================================================== EAST facade (Southwest Corridor side), a = SE, b = NE
# no close photos (oblique distant views only): narrow-window rhythm + door inferred
fE = Frame(P['SE'], P['NE'])
run(fE, 0, 25.25, lay(0.5, ['N'] * 10), [0, 1, 2, 3], TOP4, PAR4)
run(fE, 25.25, fE.len, lay(25.85, ['N', 'N', 'N', 'N', 3.0, 'N']) + [dict(c=36.55, t='N', up=True)], [0, 1, 2], TOP3, PAR3,
    skip=lambda o, f: o.get('up') and f == 0, doors=[dict(c=36.55, w=1.8, h=2.8, type='double')])
fE.face(g, BRICK, 'r', 25.25, 25.25, PAR3 + 0.1, PAR4, -0.3, 0)
fE.box(g, MECH, 36.55 - 1.3, 36.55 + 1.3, 3.0, 3.18, 0, 1.5, 'nlrud')                    # small canopy

# ================================================================== step walls of the 4th storey above the north roof
for a, b, seq, s0 in [(P['stepM'], P['stepW'], ['W'] * 11, 1.0), (P['stepN'], P['stepM'], ['W'], 1.6),
                      (P['stepE'], P['stepN'], ['W'] * 5, 1.0)]:
    F = Frame(a, b)
    run(F, 0, F.len, lay(s0, seq), [3], TOP4, PAR4, base=False)
    F.face(g, BRICK, 'n', 0, F.len, ROOF3, TOP3, 0, 0)

# ================================================================== roofs + rooftop items (BPDA levels, Esri aerial)
flat(g, ROOF, NORTH_POLY, ROOF3)
flat(g, ROOF, SOUTH_POLY, ROOF4)
cx, cz, r = -108.1, 354.8, 3.9                                     # round skylight drum (BPDA 15.5 ring) + low cone
n = 20
ring = [(cx + r * math.cos(2 * math.pi * k / n), cz + r * math.sin(2 * math.pi * k / n)) for k in range(n)]
prism(g, ROOF, ring, ROOF3, 15.3, top=False)
for k in range(n):
    p, q = ring[k], ring[(k + 1) % n]
    tri = [(p[0], 15.3, p[1]), (q[0], 15.3, q[1]), (cx, 15.9, cz)]
    a_, b_, c_ = (np.array(x) for x in tri)
    if np.cross(b_ - a_, c_ - a_)[1] < 0:
        tri = tri[::-1]
    g.poly('glassLitRyder', tri)
bkit.cyl(g, FRAME, cx, cz, r + 0.08, 15.3, 15.45, n=20)
rbox(ROOF, -140.5, 352.7, 6.6, 6.7, ROOF3, 17.0)                   # penthouse on the north roof (BPDA 17.0)
rbox(STONE, -140.5, 352.7, 6.8, 6.9, 17.0, 17.1)
for x, z, w_, d_, h_, r_ in [(-144.0, 367.6, 2.8, 5.4, 3.4, -0.11), (-97.6, 364.9, 5.9, 2.9, 3.0, -0.11), (-94.5, 358.8, 4.0, 3.5, 2.0, -0.11),
                             (-119.4, 375.7, 4.3, 4.6, 3.0, -0.11), (-98.4, 356.0, 2.4, 3.1, 2.4, -0.11), (-99.0, 371.2, 5.5, 2.2, 1.2, -0.11),
                             (-120.0, 369.0, 2.5, 2.0, 1.0, -0.11)]:
    rbox(MECH, x, z, w_, d_, ROOF4 - 0.05, ROOF4 - 0.05 + h_, r_)
for k in range(4):                                                  # fans on the big AHU (Esri)
    fx, fz = np.array((-144.0, 367.6)) + np.array([-math.sin(-0.11), math.cos(-0.11)]) * (-1.8 + 1.2 * k)
    bkit.cyl(g, MECH, fx, fz, 0.5, ROOF4 + 3.35, ROOF4 + 3.65, n=12)
for x, z, w_, d_, h_ in [(-139.0, 341.5, 2.2, 1.6, 1.0), (-96.5, 345.5, 1.8, 1.8, 1.0), (-128.0, 345.0, 1.4, 1.4, 0.8)]:
    rbox(MECH, x, z, w_, d_, ROOF3 - 0.05, ROOF3 - 0.05 + h_, -0.11)

# ------------------------------------------------------------------ build + save
ob = g.build('ryder-hall')
bkit.save_and_report(OUT, [ob])
print('RYDER tris', g.tris())
