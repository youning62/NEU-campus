#!/usr/bin/env python3
"""Curry / Snell sculpture court + sunken Snell loading dock: plan in game coords (x east, z south).
Writes src/world/b/core/_site/court-plan.json (read by site-sculpture-court.js for colliders/walkables/keep-outs and by
.agent/site-core/bl/court_build.py for the Blender geometry). Sources: owner photos court-13..24 (local only), BPDA 2023
ortho, BPDA 2011 terrain (dock floor ~2.3-2.5 m below the court), OSM footways / buildings / service drives."""
import json, math
from shapely.geometry import Polygon, LineString, Point, MultiPolygon
from shapely.ops import unary_union

d = json.load(open('/home/user/neu-campus/src/data/osm.json'))
R2 = lambda v: round(v, 2)
def ring(g):
    g = g.buffer(0)
    if g.geom_type == 'MultiPolygon': g = max(g.geoms, key=lambda q: q.area)
    return [[R2(x), R2(z)] for x, z in list(g.exterior.coords)[:-1]]
def rings(g):
    gs = [g] if g.geom_type == 'Polygon' else [q for q in getattr(g, 'geoms', []) if q.geom_type == 'Polygon']
    return [{'o': [[R2(x), R2(z)] for x, z in list(q.exterior.coords)[:-1]], 'h': [[[R2(x), R2(z)] for x, z in list(h.coords)[:-1]] for h in q.interiors]} for q in gs if q.area > 0.05]
def pts(L): return [[R2(x), R2(z)] for x, z in L.coords]

B = {b['id']: Polygon(b['p']).buffer(0) for b in d['buildings'] if b['id'] in ('w29566437', 'w88150271')}
SNELL, CURRY = B['w29566437'], B['w88150271']
BLD = unary_union([SNELL, CURRY])
rail = unary_union([Polygon(a['p']).buffer(0) for a in d['areas'] if a['k'] == 'landuse=railway'])
drv = [r['p'] for r in d['roads'] if r['t'] == 'service' and ([181.7, 115.0] in r['p'] or [188.3, 89.9] in r['p'])]
DRIVE = unary_union([LineString(p).buffer(2.5) for p in drv])
DRIVE_M = DRIVE.buffer(0.3)

# ------------------------------------------------------------------ sunken loading dock (Snell E face, ~2.3 m down)
DY = -2.3
d_ = (-0.885, 0.465); n_ = (0.465, 0.885)            # ramp descent direction / its right-hand (south) normal
RT0, RB0 = (170.5, 117.3), (152.9, 126.4)            # ramp north edge top / bottom (terrain points)
RW = 6.0
RT1 = (RT0[0] + RW * n_[0], RT0[1] + RW * n_[1]); RB1 = (RB0[0] + RW * n_[0], RB0[1] + RW * n_[1])
RAMP = Polygon([RT0, RT1, RB1, RB0])
FLOOR = Polygon([RB0, RB1, (159.2, 135.0), (157.8, 142.0), (153.0, 148.5), (148.6, 150.0), (139.7, 132.5), (141.8, 129.6), (147.0, 127.2)]).difference(SNELL)
PIT = unary_union([RAMP, FLOOR]).buffer(0)
RLEN = math.dist(RT0, RB0)
# pit edge (open polyline) without the ramp top edge and without the Snell facade side
pit_ring = list(PIT.exterior.coords)[:-1]

# ------------------------------------------------------------------ court region (resurfaced; west of the drives)
R0 = Polygon([(110, 112), (118, 106), (150, 84), (168.8, 84), (185.5, 84), (192, 100), (190, 108), (184, 113), (180, 119),
              (177, 128), (172, 136), (160, 150), (149.5, 151.7), (139.7, 132.5), (125.9, 140.1), (112, 114.3)])
COURT = R0.difference(BLD.buffer(0.05)).difference(DRIVE_M).difference(rail.buffer(0.3))
COURT = max(COURT.geoms, key=lambda q: q.area) if COURT.geom_type == 'MultiPolygon' else COURT
SURF = COURT.difference(PIT)                          # at-grade court surface

# ------------------------------------------------------------------ main winding path (asphalt 2.5 + brick bands 0.75)
MAIN = LineString([(190.0, 108.6), (178.6, 110.6), (173.0, 112.6), (166.0, 115.3), (159.0, 118.2), (152.0, 120.9),
                   (146.0, 122.9), (140.5, 123.4), (135.0, 121.7), (130.0, 118.7), (125.6, 115.6), (121.5, 112.6)])
BRANCH = LineString([(176.2, 111.5), (179.2, 106.8), (181.2, 101.5), (181.9, 95.5), (181.3, 89.5), (181.0, 84.0)])
MAIN = LineString([(x, z) for x, z in MAIN.coords])
def ribbon(L, w): return L.buffer(w / 2, cap_style=2, join_style=1, resolution=8)
AW, BW = 2.5, 0.75
path_all = unary_union([ribbon(MAIN.simplify(0), AW + 2 * BW), ribbon(BRANCH, AW + 2 * BW)]).intersection(SURF)
asph = unary_union([ribbon(MAIN, AW), ribbon(BRANCH, AW)]).intersection(SURF)
bands = path_all.difference(asph)

# ------------------------------------------------------------------ plazas (brick), beds (mulch, granite curb), lawns
PLAZA_A = Polygon([(135.5, 112.8), (149.6, 105.4), (153.0, 111.0), (151.5, 118.5), (146.0, 120.8), (140.0, 121.2), (134.6, 119.0)])   # cafe plaza, Curry pilotis
PLAZA_B = Polygon([(123.5, 117.0), (130.0, 121.0), (136.5, 124.6), (141.5, 126.0), (141.0, 128.6), (134.0, 129.0), (127.5, 126.5), (121.5, 121.0)])  # Snell side, benches + seat wall
PLAZA_C = Polygon([(117.0, 108.6), (124.2, 108.4), (127.0, 113.6), (124.0, 115.8), (116.0, 116.0), (113.3, 113.8)])  # Snell / Curry door court
APRON = Polygon([RT0, RT1, (179.0, 124.0), (182.0, 117.0), (183.5, 111.5), (176.5, 113.6)]).difference(DRIVE)   # concrete at the ramp top
def ell(cx, cz, a, b, ang, n=40):
    c, s = math.cos(ang), math.sin(ang)
    return Polygon([(cx + a * math.cos(t) * c - b * math.sin(t) * s, cz + a * math.cos(t) * s + b * math.sin(t) * c) for t in [2 * math.pi * k / n for k in range(n)]])
UA = math.atan2(20.1, -37.4)                          # Curry SE facade direction
LAWN_OVAL = ell(164.0, 104.8, 9.2, 4.4, UA)            # sphere lawn
POND = ell(160.8, 97.6, 3.4, 1.35, UA, 28)
PATIO = ell(167.4, 96.6, 2.6, 1.9, UA + 0.3, 24)
LAWN_N = Polygon([(170.5, 88.0), (178.4, 86.0), (178.6, 98.0), (176.0, 104.0), (172.4, 100.5), (168.5, 95.5)]).difference(CURRY.buffer(2.0))   # strip E of Curry (pond side)
LAWN_S = Polygon([(150.0, 107.5), (156.5, 104.0), (159.8, 109.8), (154.5, 114.8), (151.8, 116.0)])     # harp / stainless sculptures
BEDS = [
    ell(145.0, 115.6, 2.7, 1.6, UA, 28),                                                          # cafe-plaza round bed (drum)
    Polygon([(150.5, 125.4), (156.0, 123.2), (162.0, 120.7), (167.5, 118.6), (169.0, 117.6), (168.2, 116.6), (161.6, 119.0), (155.5, 121.4), (149.5, 123.6)]),  # path S edge / ramp
    Polygon([(160.5, 112.6), (166.5, 110.0), (172.5, 108.0), (176.0, 108.6), (174.5, 110.8), (168.5, 112.6), (162.0, 115.0)]),  # path N edge (birch, conifer)
    Polygon([(126.0, 131.0), (131.0, 128.5), (138.5, 128.8), (139.5, 131.6), (128.4, 137.6)]),  # Snell NE notch planting
    Polygon([(156.5, 99.0), (166.0, 94.0), (171.0, 91.2), (171.6, 93.0), (163.0, 97.5), (157.4, 100.8)]),     # between Curry pilotis and pond
    Polygon([(176.3, 104.6), (178.8, 98.5), (179.4, 92.0), (179.0, 86.0), (179.7, 86.0), (180.3, 92.0), (179.6, 99.0), (177.4, 104.8)]),  # along the walk / chain fence
]
BEDS = [b.intersection(SURF).buffer(0) for b in BEDS]
BEDS = [b if b.geom_type == 'Polygon' else max(b.geoms, key=lambda q: q.area) for b in BEDS if not b.is_empty]
# keep everything off the path / each other
P_RES = path_all.buffer(0.2)
LAWNS = [g.difference(P_RES).intersection(SURF) for g in (LAWN_OVAL, LAWN_N, LAWN_S)]
LAWNS = [g if g.geom_type == 'Polygon' else max(g.geoms, key=lambda q: q.area) for g in LAWNS]
BEDS = [b.difference(P_RES).difference(unary_union(LAWNS)) for b in BEDS]
BEDS = [b if b.geom_type == 'Polygon' else max(b.geoms, key=lambda q: q.area) for b in BEDS]
LAWNS[0] = LAWNS[0].difference(POND.buffer(0.6)).difference(PATIO.buffer(0.3))
plaza = unary_union([PLAZA_A, PLAZA_B, PLAZA_C]).intersection(SURF).difference(path_all).difference(unary_union(BEDS + LAWNS))
apron = APRON.intersection(SURF).difference(path_all).difference(PIT)
# everything else at grade: mulch/groundcover fill (shrub planting) so nothing of the old brick shows
fill = SURF.difference(unary_union([path_all, plaza, apron, POND, PATIO] + BEDS + LAWNS)).buffer(-0.02).buffer(0.02)

# ------------------------------------------------------------------ props
def along(L, s): p = L.interpolate(s); return (p.x, p.y)
def tang(L, s):
    a, b = L.interpolate(max(0, s - 0.5)), L.interpolate(min(L.length, s + 0.5))
    t = math.atan2(b.y - a.y, b.x - a.x); return t
props = {}
# bollard lights along both curbs of the main path / branch (~9 m, alternating)
bol = []
for L, side0 in ((MAIN, 1), (BRANCH, -1)):
    s, k = 6.0, 0
    while s < L.length - 3:
        x, z = along(L, s); t = tang(L, s); sd = (1 if (k % 2 == 0) else -1) * side0
        off = AW / 2 + BW + 0.45
        bx, bz = x - math.sin(t) * off * sd, z + math.cos(t) * off * sd
        if SURF.contains(Point(bx, bz)) and not PIT.buffer(1.0).contains(Point(bx, bz)): bol.append([R2(bx), R2(bz)])
        s += 9.0; k += 1
props['bollards'] = bol
props['tables'] = [[141.0, 115.6], [144.2, 112.6], [147.6, 111.2], [137.8, 117.6], [131.0, 125.6], [134.6, 126.6]]
props['drums'] = [[142.0, 117.9, 0.75], [151.5, 110.2, 0.75], [138.6, 124.0, 0.7]]
props['bigbelly'] = [[[148.9, 108.2], UA], [[133.6, 115.0], UA + math.pi / 2], [[176.8, 109.9], 0.4]]
props['benches'] = [[[128.9, 120.9], math.atan2(-3, 4) + math.pi], [[124.4, 117.6], math.atan2(-3, 4) + math.pi], [[150.4, 123.9], UA],
                    [[173.2, 109.4], UA + math.pi], [[180.0, 100.0], -1.7], [[155.8, 101.0], UA + math.pi]]
props['seatwall'] = {'c': [130.4, 128.0], 'r': 4.2, 'a0': -2.6, 'a1': -1.0}   # curved granite seat wall, plaza B
props['sphere'] = {'c': [167.6, 105.4], 'r': 1.25, 'basin': 2.35}
props['plaques'] = [[165.0, 107.6, UA], [158.2, 121.4, UA], [153.3, 110.8, UA]]
props['red_steel'] = [157.4, 122.0, 0.6]
props['harp'] = [156.6, 108.0, UA]
props['reclining'] = [159.0, 105.6, UA + 0.4]
props['twist'] = [152.6, 109.8, 0.0]
props['adirondack'] = [[[170.6, 103.4], 2.2, '#c22a2a'], [[171.6, 104.8], 2.6, '#3e9a3a'], [[167.0, 95.6], 0.9, '#2fb3b0'], [[168.4, 96.0], 1.3, '#d0283c']]
props['boulders'] = [[157.6, 98.8, 0.55], [163.9, 95.8, 0.5], [158.4, 96.2, 0.4], [164.6, 98.9, 0.35], [161.2, 99.4, 0.3], [156.8, 97.3, 0.3]]
# chain-post fence along the branch walk's lawn side (west curb)
cp = []
off = AW / 2 + BW + 0.35
for s in [i * 0.5 for i in range(int(BRANCH.length * 2))]:
    x, z = along(BRANCH, s); t = tang(BRANCH, s); cp.append([R2(x + math.sin(t) * off), R2(z - math.cos(t) * off)])
props['chainfence'] = cp[2:-6]
# shrubs (yews / rhododendron masses; some with string lights)
shrubs = []
import random
rnd = random.Random(7)
for bi, b in enumerate(BEDS):
    minx, minz, maxx, maxz = b.bounds; n = int(b.area / 5.5) + 2; tries = 0
    while n > 0 and tries < 400:
        tries += 1; x, z = rnd.uniform(minx, maxx), rnd.uniform(minz, maxz)
        if not b.buffer(-0.6).contains(Point(x, z)): continue
        if any(math.dist((x, z), (s[0], s[1])) < 1.3 for s in shrubs): continue
        r = rnd.uniform(0.55, 1.05); shrubs.append([R2(x), R2(z), R2(r), R2(r * rnd.uniform(0.9, 1.4)), 1 if rnd.random() < 0.35 else 0]); n -= 1
props['shrubs'] = shrubs

# ------------------------------------------------------------------ dock props (on the floor, y = DY)
fa, fb = (139.7, 132.5), (149.5, 151.7)
fu = ((fb[0] - fa[0]) / math.dist(fa, fb), (fb[1] - fa[1]) / math.dist(fa, fb)); fp = (fu[1], -fu[0])   # facade dir, into pit
def F(s, t): return (fa[0] + fu[0] * s + fp[0] * t, fa[1] + fu[1] * s + fp[1] * t)
yaw_out = math.atan2(fp[1], fp[0])
props['trucks'] = [[*map(R2, F(4.6, 4.45)), yaw_out], [*map(R2, F(12.4, 4.45)), yaw_out]]
props['compactor'] = [*map(R2, F(8.5, 2.6)), yaw_out]
props['dockdoors'] = [R2(s) for s in (4.6, 8.5, 12.4)]
props['facade'] = {'a': fa, 'u': fu, 'p': fp, 'len': R2(math.dist(fa, fb))}
cu = (d_[1], -d_[0])
props['chillers'] = [[R2(144.6 + 3.05 * k * 0.98), R2(128.9 - 3.05 * k * 0.2), R2(math.atan2(-0.2, 0.98))] for k in range(3)]
# ramp-top dressing (at grade)
props['booth'] = [182.6, 125.2, math.atan2(9.6, -3.6)]
props['barrier'] = [[R2(RT1[0] + 0.4), R2(RT1[1] - 0.9)], [R2(RT1[0] - 1.2), R2(RT1[1] - 3.9)]]
props['delineators'] = [[R2(RT0[0] + 0.5 * n_[0] + 0.4), R2(RT0[1] + 0.5 * n_[1])], [R2(RT1[0] + 0.6), R2(RT1[1] + 0.3)], [175.6, 121.4]]
props['roadsign'] = [R2(RT1[0] + 2.0), R2(RT1[1] - 1.4), math.atan2(d_[1], d_[0]) + math.pi]
# fences: black picket fence on the pit edge (where it meets the court), galvanised pipe rails on the ramp walls
edge = LineString(pit_ring + [pit_ring[0]])
# ramp-top edge and Snell facade are open (no fence)
def near_line(p, a, b, tol): return LineString([a, b]).distance(Point(p)) < tol
fence = []
cur = []
for p in pit_ring + [pit_ring[0]]:
    open_ = near_line(p, RT0, RT1, 0.05) or SNELL.buffer(0.2).contains(Point(p))
    cur.append([R2(p[0]), R2(p[1])])
fence_line = [list(p) for p in pit_ring + [pit_ring[0]]]
# split the ring into the north side (ramp N wall + floor N edge to Snell) and the south/east side (ramp S wall + floor E edge)
def seg_ring(start, end):
    i0 = min(range(len(pit_ring)), key=lambda i: math.dist(pit_ring[i], start)); i1 = min(range(len(pit_ring)), key=lambda i: math.dist(pit_ring[i], end))
    out = []; i = i0
    while True:
        out.append([R2(pit_ring[i][0]), R2(pit_ring[i][1])])
        if i == i1: break
        i = (i + 1) % len(pit_ring)
    return out
north = seg_ring(RT0, (139.7, 132.5)); south = seg_ring((148.6, 150.0), RT1)
if len(north) > len(pit_ring) // 2 + 2: north = seg_ring((139.7, 132.5), RT0)[::-1]
if len(south) > len(pit_ring) // 2 + 2: south = seg_ring(RT1, (148.6, 150.0))[::-1]

out = {
    'DY': DY, 'ramp': {'poly': ring(RAMP), 'top': [list(RT0), list(map(R2, RT1))], 'bot': [list(RB0), list(map(R2, RB1))], 'd': d_, 'len': R2(RLEN)},
    'floor': ring(FLOOR), 'pit': ring(PIT), 'pitN': north, 'pitS': south,
    'court': ring(COURT), 'asphalt': rings(asph), 'bands': rings(bands), 'plaza': rings(plaza), 'apron': rings(apron), 'fill': rings(fill),
    'lawns': [ring(g) for g in LAWNS], 'beds': [ring(b) for b in BEDS], 'pond': ring(POND), 'patio': ring(PATIO),
    'main': pts(MAIN), 'branch': pts(BRANCH), 'AW': AW, 'BW': BW,
    'props': props,
}
json.dump(out, open('/home/user/neu-campus/src/world/b/core/_site/court-plan.json', 'w'), separators=(',', ':'))
print('court', round(COURT.area), 'pit', round(PIT.area), 'floor', round(FLOOR.area), 'ramp len', round(RLEN, 2), 'lawns', [round(g.area) for g in LAWNS], 'beds', [round(b.area) for b in BEDS],
      'plaza', round(plaza.area), 'apron', round(apron.area), 'fill', round(fill.area), 'asph', round(asph.area), 'bands', round(bands.area), 'bollards', len(bol), 'shrubs', len(shrubs))
print('pitN', north[:3], '...', north[-2:]); print('pitS', south[:2], '...', south[-2:])
