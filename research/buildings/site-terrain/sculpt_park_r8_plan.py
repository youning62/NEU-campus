#!/usr/bin/env python3
"""Sculpture Park redesign r8 (owner shot 145, 2026-12-29: "the paths are broken off, the green strips are pieced
together haphazardly - redesign the beds, the paths and the planting"). Brief: .agent/sculpt/BRIEF.md.

Plan in game coords (x east, z south) for the north half of the sculpture court (Curry's colonnade bed, the lawn, the
Curry SE corner) and the junction with the drive walk; writes src/world/b/core/_site/court-park-r8.json (read by
site-sculpture-court.js for the lawn mesh / colliders / keep-outs and by sculpt_park_r8.py for the Blender edit) and
adds walk.kg.lawn (the koi-garden lawn clipped to the court outline) to src/world/b/core/_site-curry-east/props.json.

Partition of the redesign zone Z (no slivers by construction): Z = LAWN + BED + J (brick) + curbs + patio + pond.
 * Z = the old lawns / beds 3-7 / fill north of the walk (court-plan.json) + EH (east hull: the old branch walk, the
   brick strips along the drive, fill 0, the apron wedge north of the J-south line, the main walk east of the cut).
 * LAWN = one shape: walk north curb (2.55 m off the centreline, court_plan P_RES), the colonnade bed edge (s-profile off
   Curry's S face), the corner bed, the court outline at z 84 (koi strip lawn continues), the drive-walk / plaza curb.
 * J = EH: the drive walk continuing pit_curryeast_r3_brick (west edge x = 179.74 + 0.513 (z - 84)) and the junction
   plaza (Esri: elliptical planter); main walk ends on the transverse cut through C0.
usage: python3 research/buildings/site-terrain/sculpt_park_r8_plan.py"""
import json, math, os
import numpy as np
from shapely.geometry import Polygon, LineString, Point, MultiPolygon, box
from shapely.ops import unary_union, nearest_points
from shapely import affinity

HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
J_ = lambda p: json.load(open(os.path.join(REPO, p)))
P = J_('src/world/b/core/_site/court-plan.json')
CEP = 'src/world/b/core/_site-curry-east/props.json'
CE = J_(CEP)
OSM = J_('src/data/osm.json')
R2 = lambda v: round(v, 2)
def ring(g): return [[R2(x), R2(z)] for x, z in list(g.exterior.coords)[:-1]]
def rings(g):
    gs = [g] if g.geom_type == 'Polygon' else [q for q in getattr(g, 'geoms', []) if q.geom_type == 'Polygon']
    return [{'o': ring(q), 'h': [[[R2(x), R2(z)] for x, z in list(h.coords)[:-1]] for h in q.interiors]} for q in gs if q.area > 0.05]
def polys(g):
    return [g] if g.geom_type == 'Polygon' else [q for q in getattr(g, 'geoms', []) if q.geom_type == 'Polygon']
def clean(g, a=0.04):
    g = g.buffer(0)
    return unary_union([q for q in polys(g) if q.area > a]) if not g.is_empty else g
def chaikin(pts, n=3, closed=False):
    for _ in range(n):
        q = [] if closed else [pts[0]]
        rng = range(len(pts)) if closed else range(len(pts) - 1)
        for i in rng:
            a, b = pts[i], pts[(i + 1) % len(pts)]
            q += [(0.75 * a[0] + 0.25 * b[0], 0.75 * a[1] + 0.25 * b[1]), (0.25 * a[0] + 0.75 * b[0], 0.25 * a[1] + 0.75 * b[1])]
        if not closed: q.append(pts[-1])
        pts = q
    return pts

COURT = Polygon(P['court']).buffer(0)
CURRY = Polygon([b['p'] for b in OSM['buildings'] if b['id'] == 'w88150271'][0]).buffer(0)
MAIN = LineString(P['main'])
PLAZA = unary_union([Polygon(p['o'], p['h']).buffer(0) for p in P['plaza']])
BANDS = unary_union([Polygon(p['o'], p['h']).buffer(0) for p in P['bands']])
ASPH = unary_union([Polygon(p['o'], p['h']).buffer(0) for p in P['asphalt']])
POND = Polygon(P['pond']).buffer(0); PATIO = Polygon(P['patio']).buffer(0)
APRON = [Polygon(p['o'], p['h']).buffer(0) for p in P['apron']]
FILL = [q for p in P['fill'] for q in polys(Polygon(p['o'], p['h']).buffer(0))]
LAWNS0 = [Polygon(r).buffer(0) for r in P['lawns']]
BEDS0 = [Polygon(r).buffer(0) for r in P['beds']]
ISL15 = BEDS0[0]

# ------------------------------------------------------------------ frames
A = (127.4, 113.5); K = (171.8, 89.7)                  # Curry S face (OSM), u 0 at A .. 50.4 at the SE corner K
_L = math.dist(A, K); EU = ((K[0] - A[0]) / _L, (K[1] - A[1]) / _L); EN = (-EU[1], EU[0])   # EN: outward (south-east)
if EN[1] < 0: EN = (-EN[0], -EN[1])
def us(p): return ((p[0] - A[0]) * EU[0] + (p[1] - A[1]) * EU[1], (p[0] - A[0]) * EN[0] + (p[1] - A[1]) * EN[1])
def xz(u, s): return (A[0] + u * EU[0] + s * EN[0], A[1] + u * EU[1] + s * EN[1])
FE = (155.8, 59.7)                                    # Curry E face K -> FE
def lw(z): return 179.74 + 0.513 * (z - 84.0)        # drive walk west edge = pit_curryeast_r3_brick (slice z 76..83.8)

# ------------------------------------------------------------------ the cut (main walk end) and the J-south line
C0 = nearest_points(MAIN, Point(178.4, 104.3))[0]
_t = MAIN.project(C0); _a = MAIN.interpolate(_t - 0.6); _b = MAIN.interpolate(_t + 0.6)
TD = (_b.x - _a.x, _b.y - _a.y); _l = math.hypot(*TD); TD = (TD[0] / _l, TD[1] / _l)   # MAIN runs east -> west
if TD[0] > 0: TD = (-TD[0], -TD[1])                    # TD: westward tangent
NN = (TD[1], -TD[0]) if TD[1] < 0 else (-TD[1], TD[0])   # north-ish normal
if NN[1] > 0: NN = (-NN[0], -NN[1])
N0 = (C0.x + NN[0] * 2.55, C0.y + NN[1] * 2.55); S0 = (C0.x - NN[0] * 2.55, C0.y - NN[1] * 2.55)
E1 = (187.02, 106.22)                                  # court outline corner (plaza / dock apron / drive)
WEST_OF_CUT = Polygon([(C0.x + NN[0] * 30 + TD[0] * 0.0, C0.y + NN[1] * 30), (C0.x + NN[0] * 30 + TD[0] * 90, C0.y + NN[1] * 30 + TD[1] * 90),
                       (C0.x - NN[0] * 30 + TD[0] * 90, C0.y - NN[1] * 30 + TD[1] * 90), (C0.x - NN[0] * 30, C0.y - NN[1] * 30)]).buffer(0)
MAINFOOT = MAIN.buffer(2.55, cap_style=2).intersection(WEST_OF_CUT)

# ------------------------------------------------------------------ east hull EH (drive walk + junction plaza)
ARC = [(lw(93.0), 93.0), (183.95, 95.0), (183.05, 97.0), (181.4, 98.9), (179.4, 100.5), (177.9, 101.5), N0]
EDGE = [(lw(84.0), 84.0), (lw(88.5), 88.5)] + ARC
EDGE_S = chaikin(EDGE, 3)
EH = Polygon(EDGE_S + [(C0.x, C0.y), S0, E1, (191.44, 102.24), (191.48, 102.09), (185.81, 91.18), (182.12, 84.0)]).buffer(0)
EH = EH.intersection(COURT)
EDGE_L = LineString(EDGE_S)

# ------------------------------------------------------------------ the old north zone NZ (green + fill, north of the walk)
from shapely.ops import split as _split
_ext = LineString([(C0.x - TD[0] * 90, C0.y - TD[1] * 90)] + [q for q in P['main'] if MAIN.project(Point(q)) >= _t] + [(P["main"][-1][0] + TD[0] * 90, P["main"][-1][1] + TD[1] * 90)])
_parts = list(_split(box(100.0, 60.0, 230.0, 150.0), _ext).geoms); assert len(_parts) >= 2
NBOX = [g for g in _parts if g.contains(Point(160.0, 95.0))][0]
NBOX = NBOX.difference(box(100.0, 60.0, 131.0, 150.0)).difference(box(100.0, 116.5, 146.0, 150.0))
def north(g): return g.intersection(NBOX).difference(MAINFOOT)
old_green = unary_union([LAWNS0[0], LAWNS0[1], LAWNS0[2]] + [BEDS0[i] for i in (3, 4, 5, 6, 7)])
NZ = clean(north(unary_union([old_green] + FILL)).intersection(COURT).difference(PLAZA).difference(ISL15.buffer(0.6)).difference(EH))
Z = clean(unary_union([NZ, EH]))

# ------------------------------------------------------------------ colonnade bed profile (s off Curry's S face)
PROF = [(18.0, 5.0), (31.0, 5.0), (33.3, 5.45), (40.6, 5.45), (41.9, 2.15), (45.2, 2.15), (46.5, 5.5), (48.7, 5.5), (50.6, 3.0)]   # bulge: the honeylocust (u 47.5) stands in the corner bed
def smax(u):
    for (u0, s0), (u1, s1) in zip(PROF, PROF[1:]):
        if u0 <= u <= u1: return s0 + (s1 - s0) * (u - u0) / (u1 - u0)
    return PROF[0][1] if u < PROF[0][0] else PROF[-1][1]
bed_e = [xz(u / 4, -1.0) for u in range(72, 203)] + [xz(u / 4, smax(u / 4)) for u in range(201, 71, -1)]
BED_E = Polygon(bed_e).buffer(0).buffer(0.6, join_style=1).buffer(-0.6, join_style=1)
# west edge of the lawn (old LAWN_MAIN west edge, BPDA round 5), smoothed into the profile
WEDGE = chaikin([(153.9, 116.5), (153.9, 114.6), (153.45, 111.3), (153.85, 108.1), (155.15, 106.0), xz(30.2, 5.6), xz(31.4, 5.05)], 3)
# corner bed round Curry's SE corner and up the E face to the court outline at z 84 (hides the clipped koi coping)
corner = unary_union([CURRY.buffer(2.45, join_style=1).intersection(box(166.0, 84.0, 176.0, 93.5)),
                      Polygon([(168.6, 84.0), (175.45, 84.0), (175.0, 85.3), (173.4, 86.6), (172.6, 88.6), (169.0, 88.6)])])
BED_C = corner.buffer(0.9, join_style=1).buffer(-0.9, join_style=1).difference(CURRY.buffer(0.45))
# lawn shape: generous hull, then everything that is not lawn is cut out
_ef = lambda z: (FE[0] + (K[0] - FE[0]) * (z - FE[1]) / (K[1] - FE[1]), z)   # Curry E face x at z
LAWN_HULL = Polygon(WEDGE + [xz(31.6, 0.3), xz(50.6, 0.3), (_ef(84.0)[0] + 0.3, 84.0)] + list(EDGE_S)
                    + [(N0[0] - 0.5, N0[1] + 2.0), (153.9, 119.0)]).buffer(0)
assert LAWN_HULL.geom_type == 'Polygon' and LAWN_HULL.is_valid
TREES = [  # kind, x, z, height, dbh, ring r, seed (lawn shade trees; the honeylocust is greenery's data tree, kept)
    ('oak', 163.6, 103.6, 12.5, 0.5, 1.6, 811),
    # ('maple', 177.2, 91.2, 11.0, 0.34, 1.3, 823),   # dropped: frame time (.agent/sculpt/REPORT.md, Perf)
]
HONEYLOCUST = (171.2, 94.6)
RINGS = [Point(x, z).buffer(r, 24) for (_, x, z, _h, _d, r, _s) in TREES]
CURB_L = EH.buffer(0.15, join_style=2, mitre_limit=2).difference(EH).intersection(LAWN_HULL).difference(MAINFOOT).intersection(COURT)
CURB_L = clean(CURB_L, 0.02)
LAWN_E = LAWN_HULL.intersection(COURT).difference(CURRY.buffer(0.3)).difference(MAINFOOT).difference(PLAZA).difference(EH.buffer(0.15, join_style=2, mitre_limit=2))
LAWN_E = LAWN_E.difference(BED_E).difference(BED_C).difference(PATIO.buffer(0.01)).difference(POND.buffer(0.8))
LAWN_E = max(polys(clean(LAWN_E)), key=lambda q: q.area)
LAWN_E = LAWN_E.buffer(0.25, join_style=1).buffer(-0.25, join_style=1).intersection(LAWN_HULL).difference(MAINFOOT).difference(EH.buffer(0.15, join_style=2, mitre_limit=2)).difference(PATIO.buffer(0.01)).difference(CURRY.buffer(0.3))
LAWN_E = max(polys(clean(LAWN_E)), key=lambda q: q.area)
LAWN_W = LAWNS0[2]                                      # the small west lawn keeps its shape (new material only)
# r8b: the old beige fill between the juniper drift and the lawn (~60 m2 of bare mulch in the first pass) is lawn too,
# so the west lawn, the main lawn and the juniper bed read as one shape: bed = the junipers + 1.0 m, closed, smoothed
_jun = [t for t in P['props']['trees'] if t[0] == 'juniper']
JBED = unary_union([Point(t[1], t[2]).buffer(t[4] + 1.0, 16) for t in _jun]).buffer(2.6, join_style=1).buffer(-2.6, join_style=1).simplify(0.05)
EXT = Z.difference(EH).intersection(box(130.0, 95.0, 158.5, 120.0)).difference(JBED).difference(BED_E).difference(CURRY.buffer(2.6))
EXT = EXT.difference(MAINFOOT).difference(PLAZA).difference(ISL15.buffer(0.6))
LAWN_RAW = unary_union([LAWN_E, LAWN_W, EXT]).buffer(0.5, join_style=1).buffer(-0.5, join_style=1)
LAWN_RAW = LAWN_RAW.intersection(unary_union([Z.difference(EH), LAWN_E, LAWN_W])).difference(MAINFOOT).difference(PLAZA).difference(JBED).difference(BED_E).difference(CURRY.buffer(0.3))
LAWN_RAW = LAWN_RAW.difference(EH.buffer(0.15, join_style=2, mitre_limit=2)).difference(PATIO.buffer(0.01)).difference(POND.buffer(0.8)).difference(BED_C)
LAWN_RAW = unary_union([Polygon(q.exterior, [h for h in q.interiors if Polygon(h).area > 1.0]) for q in polys(clean(LAWN_RAW)) if q.area > 4.0])
# existing GLB shade trees that now stand in the lawn get a mulch ring too (they stay; small shrubs there go: treesGone)
RINGS += [Point(t[1], t[2]).buffer(1.4, 24) for t in P['props']['trees'] if t[3] > 6.0 and LAWN_RAW.contains(Point(t[1], t[2]))]
LAWN = clean(LAWN_RAW.difference(unary_union(RINGS)))
# beds = the rest of Z north of the walk (complement: no slivers)
BED = clean(Z.difference(EH).difference(CURB_L.buffer(0.005)).difference(LAWN_RAW).difference(PATIO).difference(POND).difference(MAINFOOT).difference(CURRY.buffer(0.05)), 0.3)
BED = BED.buffer(0.02, join_style=2).buffer(-0.02, join_style=2)
# ------------------------------------------------------------------ junction plaza J (brick) + curbs + planter
PL_C, PL_A, PL_B = (186.5, 101.0), 3.8, 1.9
PL_DIR = (-0.2, 0.98); _l = math.hypot(*PL_DIR); PL_DIR = (PL_DIR[0] / _l, PL_DIR[1] / _l)
PL_ANG = math.degrees(math.atan2(PL_DIR[1], PL_DIR[0]))
PLANTER = affinity.rotate(affinity.scale(Point(0, 0).buffer(1.0, 32), PL_A, PL_B), PL_ANG, origin=(0, 0)); PLANTER = affinity.translate(PLANTER, *PL_C)
PL_IN = PLANTER.buffer(-0.35)
_court_edge = LineString([(182.12, 84.0), (185.81, 91.18), (191.48, 102.09), (191.44, 102.24), (187.02, 106.22)])
CURB_E = _court_edge.buffer(0.15, cap_style=2, single_sided=False).intersection(EH).intersection(_court_edge.buffer(0.15, cap_style=2))
CURB_E = clean(EH.difference(EH.buffer(-0.15, join_style=2)).intersection(_court_edge.buffer(0.2, cap_style=2)), 0.02)
CURB_S = clean(LineString([S0, E1]).buffer(0.16, cap_style=2).intersection(EH).difference(CURB_E.buffer(0.005)), 0.02)
JB = clean(EH.difference(PLANTER).difference(CURB_E).difference(CURB_S))
# the sliver round the BigBelly (old fill between the walk's south band and island 22) -> brick
RS = box(170.0, 106.0, 181.5, 116.0)
SB = unary_union([q for q in polys(unary_union(FILL).intersection(RS).difference(MAINFOOT).difference(EH)) if q.area > 1.0])
# steel edging: lawn / bed and lawn / tree-ring boundaries
EDG = LAWN.boundary.intersection(unary_union([BED, unary_union(RINGS)]).buffer(0.03))
EDG = [g for g in getattr(EDG, 'geoms', [EDG]) if g.geom_type == 'LineString' and g.length > 0.15]

# ------------------------------------------------------------------ planting (treekit kinds, game coords)
plants = []   # [kind, x, z, size, seed]
def free(x, z, d=0.9):
    return all(math.dist((x, z), (q[1], q[2])) >= d * 0.5 * (q[3] + 1.0) * 0.8 for q in plants)
KEEP_JUNIPER = [t for t in P['props']['trees'] if t[0] == 'juniper']
BED_IN = BED.buffer(-0.45)
def put(kind, x, z, size, seed, d=1.0, region=None):
    if not (region or BED_IN).contains(Point(x, z)): return False
    if any(math.dist((x, z), (t[1], t[2])) < 0.5 * (t[3] * 0.35 + size) for t in KEEP_JUNIPER): return False
    if POND.buffer(0.55).contains(Point(x, z)) or PATIO.buffer(0.4).contains(Point(x, z)): return False
    if any(math.dist((x, z), (b[0], b[1])) < b[2] + 0.45 for b in P['props']['boulders']): return False
    if not free(x, z, d): return False
    plants.append([kind, R2(x), R2(z), R2(size), seed]); return True
import random
rr = random.Random(845)
# back row: Hicks yew hedge along the columns (west of the pond and behind the patio to the corner)
for u0, u1 in ((29.4, 33.4), (40.9, 48.3)):
    u = u0
    while u <= u1:
        x, z = xz(u, 1.25); put('yew', x, z, rr.uniform(1.35, 1.7), 900 + len(plants), 0.85); u += 1.0
# middle: PJM rhododendron drift in threes (west of the pond)
for u, s in ((30.0, 2.8), (31.3, 3.3), (32.5, 2.7)):
    x, z = xz(u, s); put('rhodo', x, z, rr.uniform(1.1, 1.45), 930 + len(plants), 0.9)
# front: inkberry drifts (boxwood form) along the lawn edge; low ones in front of the pond
for u in [29.0 + 1.05 * k for k in range(5)]:
    x, z = xz(u, 4.15 + rr.uniform(-0.2, 0.2)); put('inkberry', x, z, rr.uniform(0.7, 0.9), 950 + len(plants), 0.9)
for u in [34.0 + 1.5 * k for k in range(5)]:
    x, z = xz(u, 4.6 + rr.uniform(-0.15, 0.15)); put('inkberry', x, z, rr.uniform(0.5, 0.62), 970 + len(plants), 0.8)
# corner bed: catawba rhododendrons + yews along the E face, hiding the clipped coping at the z 84 seam
for (x, z, k, sz) in ((172.9, 84.85, 'rhodo', 1.75), (174.5, 84.7, 'rhodo', 1.5), (171.25, 85.9, 'rhodo', 1.85), (170.85, 87.6, 'yew', 1.6),
                      (172.2, 88.4, 'rhodo', 1.55), (173.3, 89.9, 'yew', 1.45), (172.4, 91.3, 'yew', 1.5), (170.5, 92.4, 'yew', 1.5)):
    put(k, x, z, sz, 990 + len(plants), 0.7)
# planter: three PJM rhododendrons on the long axis + inkberry ring (a serviceberry here measured ~+5 % frame time at
# the owner's aerial pose: its twig cards sit right under the camera)
planter_plants = [['rhodo', R2(PL_C[0] + PL_DIR[0] * t), R2(PL_C[1] + PL_DIR[1] * t), sz, 1201 + i] for i, (t, sz) in enumerate(((-1.25, 1.2), (0.0, 1.45), (1.25, 1.25)))]
for k in range(7):
    a = 2 * math.pi * k / 7 + 0.3
    px = PL_C[0] + (math.cos(a) * PL_A * 0.62) * PL_DIR[0] - (math.sin(a) * PL_B * 0.55) * PL_DIR[1]
    pz = PL_C[1] + (math.cos(a) * PL_A * 0.62) * PL_DIR[1] + (math.sin(a) * PL_B * 0.55) * PL_DIR[0]
    planter_plants.append(['inkberry', R2(px), R2(pz), R2(0.62 + 0.08 * (k % 3)), 1210 + k])

# ------------------------------------------------------------------ the walk's last 7 m, north half: re-paved
# (the removed branch walk joined here: its asphalt mouth, its curb ends and the gaps they left in the band)
from shapely.ops import substring as _sub
_tc = MAIN.project(C0); _tw = _tc + 7.0 if MAIN.interpolate(_tc + 7.0).x < C0.x else max(0.0, _tc - 7.0)   # (negative distances count from the end)          # 7 m west of the cut along the walk
S7 = _sub(MAIN, min(_tc, _tw), max(_tc, _tw))
def _north(d):
    cands = [S7.buffer(d, cap_style=2, single_sided=True), S7.buffer(-d, cap_style=2, single_sided=True)]
    return [g for g in cands if g.contains(Point(C0.x + NN[0] * min(d, 1.0) * 0.5 + TD[0] * 0.5, C0.y + NN[1] * min(d, 1.0) * 0.5 + TD[1] * 0.5))][0]
RP_ALL = _north(2.55).intersection(WEST_OF_CUT)
RP_AS = _north(1.45).intersection(WEST_OF_CUT)
RP_BD = _north(2.35).intersection(WEST_OF_CUT).difference(RP_AS)
RP_CB = RP_ALL.difference(_north(2.35))
_w = MAIN.interpolate(_tw)
RP_LINE = [[R2(_w.x + NN[0] * 3.2), R2(_w.y + NN[1] * 3.2)], [R2(_w.x - NN[0] * 0.3), R2(_w.y - NN[1] * 0.3)]]
print('repave', round(RP_AS.area, 2), round(RP_BD.area, 2), round(RP_CB.area, 2), 'west line', RP_LINE)

# ------------------------------------------------------------------ fence gap, bollard move
# the old court fence followed the removed branch walk (3-7 m inside the new lawn): replaced by one run from the koi
# strip's last post (176.9, 84) along the drive walk, 0.45 m inside the lawn edge, round the arc to ~2 m short of N0
_offs = [EDGE_L.offset_curve(d) for d in (0.45, -0.45)]
_off = [g for g in _offs if LAWN.buffer(0.01).contains(g.interpolate(0.5, normalized=True))][0]
if Point(_off.coords[0]).y > Point(_off.coords[-1]).y: _off = LineString(list(_off.coords)[::-1])
_s0 = _off.project(Point(lw(87.5) - 0.45, 87.5)); _s1 = _off.project(Point(N0)) - 2.0
_run = [_off.interpolate(_s0 + t) for t in np.arange(0.0, _s1 - _s0, 0.5)] + [_off.interpolate(_s1)]
_jog = LineString([(176.9, 84.0), (_run[0].x, _run[0].y)])
if _run[-1].distance(_run[-2]) < 0.25: del _run[-2]
FENCE = [[R2(p.x), R2(p.y)] for p in [_jog.interpolate(t) for t in np.arange(0.0, _jog.length, 0.5)] + _run]
BOLLARD_MOVE = {'from': [179.28, 94.03], 'to': [R2(lw(94.0) + 0.35), 94.0]}   # on the drive walk's paving edge

# ------------------------------------------------------------------ the koi-garden lawn clipped to the court outline
KG = Polygon(CE['walk']['kg']['poly']).buffer(0)
KGL = max(polys(KG.intersection(box(100.0, 0.0, 250.0, 84.0))), key=lambda q: q.area)   # z < 84 (the court outline's north edge)
KGL = max(polys(KGL.difference(Polygon(CE['walk']['pond']['mask']).buffer(0))), key=lambda q: q.area)   # the koi pond
assert not KGL.interiors                     # reaches z 84: the pond is a notch now, no hole (site-curry-east.js skips the mask)
CE['walk']['kg']['lawn'] = ring(KGL)

out = {
    'note': 'Sculpture Park redesign r8 (research/buildings/site-terrain/sculpt_park_r8_plan.py; brief .agent/sculpt/BRIEF.md)',
    'cut': {'c': [R2(C0.x), R2(C0.y)], 'n': [round(NN[0], 4), round(NN[1], 4)], 't': [round(TD[0], 4), round(TD[1], 4)]},
    'jsouth': [[R2(S0[0]), R2(S0[1])], list(E1)],
    'Z': rings(Z), 'NZ': rings(NZ), 'EH': rings(EH),
    'lawn': rings(LAWN), 'bed': rings(BED), 'brick': rings(JB), 'sbrick': rings(SB) if not SB.is_empty else [],
    'curbL': rings(CURB_L), 'curbE': rings(CURB_E), 'curbS': rings(CURB_S),
    'planter': {'c': list(PL_C), 'a': PL_A, 'b': PL_B, 'dir': [round(PL_DIR[0], 4), round(PL_DIR[1], 4)], 'ring': ring(PLANTER), 'inner': ring(PL_IN)},
    'edging': [[[R2(x), R2(z)] for x, z in g.coords] for g in EDG],
    'rings': [ring(r) for r in RINGS],
    'trees': [list(t[:5]) + [t[6]] for t in TREES], 'honeylocust': list(HONEYLOCUST),
    'plants': plants + planter_plants,
    'edge': [[R2(x), R2(z)] for x, z in EDGE_S], 'repave': {'all': ring(RP_ALL), 'asph': ring(RP_AS), 'band': ring(RP_BD), 'curb': ring(RP_CB), 'west': RP_LINE, 'centre': [[R2(x), R2(z)] for x, z in S7.coords]}, 'treesGone': [i for i, t in enumerate(P['props']['trees']) if t[3] <= 6.0 and LAWN.buffer(-0.3).contains(Point(t[1], t[2]))], 'fence': FENCE, 'fenceOld': P['props']['chainfence'], 'bollard': BOLLARD_MOVE,
    'main2p55': 2.55,
}
json.dump(out, open(os.path.join(REPO, 'src/world/b/core/_site/court-park-r8.json'), 'w'), separators=(',', ':'))
json.dump(CE, open(os.path.join(REPO, CEP), 'w'), separators=(',', ':'))
print('Z', round(Z.area), 'NZ', round(NZ.area), 'EH', round(EH.area), 'lawn', round(LAWN.area, 1), [round(q.area, 1) for q in polys(LAWN)],
      'bed', round(BED.area, 1), [round(q.area, 1) for q in polys(BED)], 'brick', round(JB.area, 1), 'sbrick', round(SB.area, 1) if not SB.is_empty else 0,
      'curbs', round(CURB_L.area, 2), round(CURB_E.area, 2), round(CURB_S.area, 2), 'edging', len(EDG), 'plants', len(plants), '+', len(planter_plants))
print('C0', C0, 'N0', N0, 'S0', S0, 'kg lawn', ring(KGL))
# leftover check: Z = lawn + bed + J + curbs + patio + pond (+ rings)
rest = Z.difference(unary_union([LAWN, BED, EH, CURB_L, PATIO, POND, unary_union(RINGS)]))
print('unassigned in Z', round(rest.area, 3), [(round(q.centroid.x, 1), round(q.centroid.y, 1), round(q.area, 2)) for q in polys(rest) if q.area > 0.02][:20])
