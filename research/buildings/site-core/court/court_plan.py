#!/usr/bin/env python3
"""Curry / Snell sculpture court + sunken Snell loading dock: plan in game coords (x east, z south).
Writes src/world/b/core/_site/court-plan.json (read by site-sculpture-court.js for colliders/walkables/keep-outs and by
research/buildings/site-core/court/court_build.py for the Blender geometry). Sources: owner photos court-13..24 (local only), BPDA 2023
ortho, BPDA 2011 terrain (dock floor ~2.3-2.5 m below the court), OSM footways / buildings / service drives."""
import json, math
from shapely.geometry import box, Polygon, LineString, Point, MultiPolygon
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
DY = -2.3                                              # round 5: BPDA 2011 terrain / LiDAR: dock floor ~2.2-2.5 m below the court
# Owner photo court-22 (camera located on the BPDA ortho at ~(177.5,117), yaw ~88): the drive runs straight down into
# the dock towards Snell's east face; the ramp is ~9 m wide, starts AT the service drive's west edge, a curbed island
# (picket fence on the ramp side) separates it from the main path. North edge: from the floor corner RB0 through the
# island fence line (~(174.4,117.7)) to the drive. The top strip between the drive edge (skewed) and the first full-width
# line RT0-RT1 is flat at grade (no step at the drive), then the ramp falls linearly to DY at RB0-RB1.
_RB0L = (152.9, 126.4)                                 # LiDAR: terrain already ~2.2 m down here
RB0 = (149.2, 127.9)                                   # ramp north edge bottom: extended ~4 m so the trucks park ON the slope (court-22)
_u = (174.4 - _RB0L[0], 117.7 - _RB0L[1]); _l = math.hypot(*_u); _u = (_u[0] / _l, _u[1] / _l)
d_ = (-_u[0], -_u[1]); n_ = (-d_[1], d_[0]) if (-d_[1]) > 0 else (d_[1], -d_[0])   # descent direction / south normal
# round 4: the court-22 photo has the truck | compactor | truck | banner row spanning bearings 0.12..0.37 and the
# ramp's north pier at 0.375, so the ramp foot widens ~3 m further north than the LiDAR edge (north wall nearly radial)
RW = 11.0                                              # nominal width used by on_ramp's across-offsets
# Mouth re-measured on the BPDA ortho (gridded crop): the ramp leaves the drive in a ~4.5 m mouth between the island-22
# tip (north) and a round concrete pier (south, owner photos court-22 / court-24), then widens towards the dock: the south
# retaining wall (white pipe rail, court-24) runs SW from the pier along the dark wall line on the ortho; east of the mouth
# is flat apron asphalt, south of the wall a mulch bank (the old wide ramp top was too long and too wide)
RT0 = (_RB0L[0] + _u[0] * ((174.8 - _RB0L[0]) / _u[0]), _RB0L[1] + _u[1] * ((174.8 - _RB0L[0]) / _u[0]))
RT1 = (171.6, 122.5)                                   # the pier (ortho; court-22: ~6.3 m ahead / 6 m left of the camera)
_sw = (-0.788, 0.616); _swl = math.hypot(*_sw); _sw = (_sw[0] / _swl, _sw[1] / _swl)
# bottom line RB0 + n_*k  meets the south wall line RT1 + _sw*m
_den = n_[0] * _sw[1] - n_[1] * _sw[0]
_k = ((RT1[0] - RB0[0]) * _sw[1] - (RT1[1] - RB0[1]) * _sw[0]) / _den
RB1 = (155.34, 136.75)   # round 6: foot corner set so the court-22 truck pair (fronts ~12.4 m from the OSM facade) stands on the flat floor
TN, TS = RT0, RT1
RAMP = Polygon([RT0, RT1, RB1, RB0]).buffer(0)
WEDGE = Polygon([(0, 0), (0, 1), (1, 0)]).difference(Polygon([(0, 0), (0, 1), (1, 0)]))   # (unused: the ramp height is ruled from the chord)
FLOOR = Polygon([RB0, RB1, (153.0, 148.5), (148.6, 150.0), (139.7, 132.5), (140.6, 129.6), (147.0, 127.2)]).difference(SNELL)
PIT = unary_union([RAMP, FLOOR]).buffer(0)
RLEN = math.dist(RT0, RB0)                            # north edge length (south edge: dist(RT1, RB1))
def _sd(a, b, p, ref):
    nx_, nz_ = -(b[1] - a[1]), b[0] - a[0]; L = math.hypot(nx_, nz_)
    v = ((p[0] - a[0]) * nx_ + (p[1] - a[1]) * nz_) / L; r = ((ref[0] - a[0]) * nx_ + (ref[1] - a[1]) * nz_)
    return v if r > 0 else -v
def ramp_y(x, z):
    """ruled ramp surface: 0 on the drive-edge chord RT0-RT1, DY on the bottom line RB0-RB1 (same formula in JS / Blender)"""
    s1 = _sd(RT0, RT1, (x, z), RB0); s2 = _sd(RB0, RB1, (x, z), RT0)
    t = 0.0 if s1 <= 0 else 1.0 if s2 <= 0 else s1 / (s1 + s2)
    return DY * t
# ---- round 5: court side of the ramp (owner): stepped concrete retaining wall whose top steps down with the ramp
# (0.45 m steps, ~1 m above the ramp surface, flush with grade near the top), a grass strip sloping from the island curb
# down to the wall top, galvanised pipe + cable rail on the wall top following it down (the pit stays visible)
def _ys(p):
    return ramp_y(*p) if RAMP.buffer(0.05).contains(Point(p)) else DY
def _yt(ys): return min(0.0, math.floor((ys + 1.0) / 0.45 + 1e-6) * 0.45)
_pn_ = list(PIT.exterior.coords)[:-1]
def _ring_seg(start, end):
    i0 = min(range(len(_pn_)), key=lambda i: math.dist(_pn_[i], start)); i1 = min(range(len(_pn_)), key=lambda i: math.dist(_pn_[i], end))
    a_ = []; i = i0
    while True:
        a_.append(_pn_[i])
        if i == i1: break
        i = (i + 1) % len(_pn_)
    b_ = []; i = i0
    while True:
        b_.append(_pn_[i])
        if i == i1: break
        i = (i - 1) % len(_pn_)
    return a_ if len(a_) <= len(b_) else b_
NEDGE = LineString(_ring_seg(RT0, (139.7, 132.5)))
NWALL = []
for k in range(int(NEDGE.length / 0.5) + 1):
    sk = min(NEDGE.length, k * 0.5); q = NEDGE.interpolate(sk); q2 = NEDGE.interpolate(min(NEDGE.length, sk + 0.05)); q1 = NEDGE.interpolate(max(0, sk - 0.05))
    tx, tz = q2.x - q1.x, q2.y - q1.y; tl = math.hypot(tx, tz) or 1; nx, nz = -tz / tl, tx / tl
    if PIT.contains(Point(q.x + nx * 0.2, q.y + nz * 0.2)): nx, nz = -nx, -nz          # outward (court side)
    ys = _ys((q.x, q.y)); yt = _yt(ys); w = (0.25 + (-yt) * 0.5) if yt < 0 else 0.25
    NWALL.append([R2(q.x), R2(q.y), R2(ys), R2(yt), R2(q.x + nx * w), R2(q.y + nz * w), R2(nx), R2(nz)])
STRIP = Polygon([(p[0], p[1]) for p in NWALL] + [(p[4], p[5]) for p in NWALL[::-1]]).buffer(0)
CAP = unary_union([PIT, STRIP]).buffer(0.02)
# pit edge (open polyline) without the ramp top edge and without the Snell facade side
pit_ring = list(PIT.exterior.coords)[:-1]

# ------------------------------------------------------------------ court region (resurfaced; west of the drives)
R0 = Polygon([(110, 112), (118, 106), (150, 84), (168.8, 84), (185.5, 84), (192, 100), (190, 108), (184, 113), (180, 119),
              (177, 128), (172, 136), (160, 150), (149.5, 151.7), (139.7, 132.5), (125.9, 140.1), (112, 114.3)])
COURT = R0.difference(BLD.buffer(0.05)).difference(DRIVE_M).difference(rail.buffer(0.3))
# round 10: stay out of site-snell-curry-court's sunken paving (keepOutPave) and its lowered Curry walk extension east to
# Curry's west face (x 111.0-112.2, z 108.3-112.5; added to keepOutPave by the Snell-Curry agent - the rectangle is kept
# as a fallback until their plan JSON carries it)
_SCCP = json.load(open('/home/user/neu-campus/src/world/b/core/_site/snell-curry-court-plan.json'))
SCC_KO = unary_union([Polygon(q).buffer(0) for q in _SCCP['keepOutPave']] + [box(111.0, 108.3, 112.2, 112.5)])
COURT = COURT.difference(SCC_KO.buffer(0.03))
COURT = max(COURT.geoms, key=lambda q: q.area) if COURT.geom_type == 'MultiPolygon' else COURT
SURF = COURT.difference(CAP)                          # at-grade court surface (pit + its sloping grass strip excluded)

# ------------------------------------------------------------------ main winding path (asphalt ~2.9 + brick bands 0.9 both sides)
# round 5 (owner rejection: "the walk is an S, not straight-then-corner"): the centreline is a smoothing spline through
# centre points measured on the BPDA 2023 ortho, where the dark asphalt ribbon between its two pink brick bands is visible
# (x 158..184: band centres sampled every 1 m, centre = midpoint / perpendicular offset), and, under the tree canopy
# (x 122..156), through points that keep the reverse curve round the court-15 crescent (owner photo court-15: the walk
# bends left round the island) into the final right-hand curve to the Snell / Curry door court. Arcs (NE -> W):
# R+, R-, R+ (lawn bend, R~10-22), R- (crescent bend, R~13-27), R+ (Snell bend, R~8.5-16); longest run with R > 40 m ~6 m.
from scipy.interpolate import splprep, splev
_MS_E = [(183.0, 100.0), (180.8, 102.9), (178.0, 104.6), (175.5, 106.2), (173.3, 108.3), (171.5, 110.3), (169.3, 112.3), (166.5, 114.1),
       (163.3, 115.3), (160.0, 116.0), (156.8, 116.4)]
# round 6 (owner): under the canopy (x < 157) the walk doubles back in hard bends (photo court-15): a LEFT bend (R 6,
# heading 173 -> 118), the crescent bend RIGHT round island 15 (R 6, 118 -> 240; the island fills ~95 deg of its inside),
# then a LEFT bend (R 8, 240 -> 190) into the Snell / Curry door court. Headings: atan2(dz, dx) in game xz (180 = west).
def _arc(P, h0, h1, R, step=4):
    """circular arc from point P at heading h0 to heading h1 (deg); h1 > h0 turns right (towards north when heading west)"""
    sg = 1 if h1 > h0 else -1; r0 = math.radians(h0)
    C = (P[0] - sg * R * math.sin(r0), P[1] + sg * R * math.cos(r0))
    out = []
    for k in range(1, int(abs(h1 - h0) / step) + 1):
        h = math.radians(h0 + sg * min(abs(h1 - h0), k * step)); out.append((C[0] + sg * R * math.sin(h), C[1] - sg * R * math.cos(h)))
    if abs((abs(h1 - h0) / step) % 1) > 1e-6:
        h = math.radians(h1); out.append((C[0] + sg * R * math.sin(h), C[1] - sg * R * math.cos(h)))
    return out, C
_tck, _ = splprep([[p[0] for p in _MS_E], [p[1] for p in _MS_E]], s=0.5, k=3)
_xs, _zs = splev([i / 300 for i in range(301)], _tck)
_E = list(zip(_xs, _zs))
_h0 = math.degrees(math.atan2(_E[-1][1] - _E[-4][1], _E[-1][0] - _E[-4][0])) % 360
BENDS = []
_aL, _CL = _arc(_E[-1], _h0, 116.0, 6.0); BENDS.append(('L', _h0, 116.0, 6.0, _CL))
_aR, _CR = _arc(_aL[-1], 116.0, 240.0, 8.0); BENDS.append(('R', 116.0, 240.0, 8.0, _CR))
_aW, _CW = _arc(_aR[-1], 240.0, 160.0, 7.0); BENDS.append(('L', 240.0, 160.0, 7.0, _CW))
_aZ, _CZ = _arc(_aW[-1], 160.0, 215.0, 8.0); BENDS.append(('R', 160.0, 215.0, 8.0, _CZ))
_end = (_aZ[-1][0] + 2.5 * math.cos(math.radians(215)), _aZ[-1][1] + 2.5 * math.sin(math.radians(215)))
_MS = _E + _aL + _aR + _aW + _aZ + [_end]
MAIN = LineString(_MS).simplify(0.005)
MAIN_CTRL = _MS
# branch walk north along the NE brick plaza's west edge (ortho), from the walk's NE end
BRANCH = LineString([(182.9, 99.6), (182.3, 95.5), (181.5, 89.5), (181.0, 84.0)])
def along(L, s): p = L.interpolate(s); return (p.x, p.y)
def tang(L, s):
    a, b = L.interpolate(max(0, s - 0.5)), L.interpolate(min(L.length, s + 0.5))
    t = math.atan2(b.y - a.y, b.x - a.x); return t
def ribbon(L, w): return L.buffer(w / 2, cap_style=2, join_style=1, resolution=8)
AW, BW = 2.9, 0.9
path_all = unary_union([ribbon(MAIN.simplify(0), AW + 2 * BW), ribbon(BRANCH, AW + 2 * BW)]).intersection(SURF)
asph = unary_union([ribbon(MAIN, AW), ribbon(BRANCH, AW)]).intersection(SURF)
bands = path_all.difference(asph)

# ------------------------------------------------------------------ plazas (brick), beds (mulch, granite curb), lawns
PLAZA_A = Polygon([(135.5, 112.8), (149.6, 105.4), (153.0, 111.0), (151.5, 118.5), (146.0, 120.8), (140.0, 121.2), (134.6, 119.0)])   # cafe plaza, Curry pilotis
PLAZA_B = Polygon([(126.0, 114.5), (134.5, 111.5), (140.6, 114.6), (141.0, 121.6), (136.0, 122.8), (131.0, 122.2), (127.5, 119.5)])  # brick W of the island (ortho: pink), between the road and Curry
PLAZA_C = Polygon([(117.0, 108.6), (124.2, 108.4), (127.0, 113.6), (124.0, 115.8), (116.0, 116.0), (113.3, 113.8)])  # Snell / Curry door court
APRON = Polygon([(173.5, 113.8), (178.0, 112.4), (183.5, 111.5), (182.0, 117.0), (179.0, 124.0), (173.5, 128.8), (170.0, 126.5)]).difference(DRIVE)   # worn asphalt at the ramp top (court-22)
def ell(cx, cz, a, b, ang, n=40):
    c, s = math.cos(ang), math.sin(ang)
    return Polygon([(cx + a * math.cos(t) * c - b * math.sin(t) * s, cz + a * math.cos(t) * s + b * math.sin(t) * c) for t in [2 * math.pi * k / n for k in range(n)]])
UA = math.atan2(20.1, -37.4)                          # Curry SE facade direction
POND = ell(160.8, 97.6, 3.4, 1.35, UA, 28)
PATIO = ell(167.4, 96.6, 2.6, 1.9, UA + 0.3, 24)
LAWN_N = Polygon([(170.5, 88.0), (178.4, 86.0), (178.6, 98.0), (176.0, 104.0), (172.4, 100.5), (168.5, 95.5)]).difference(CURRY.buffer(2.0))   # strip E of Curry (pond side)
# round 5: the sculpture lawn traced on the BPDA ortho (tan grass between Curry's paths and the walk's north brick band,
# x ~154..182; the black sphere sits at its NE end, ~(172.4,100.9) on the ortho); its SE edge is cut by the walk ribbon
# so the granite lawn curb runs parallel to the S
LAWN_MAIN = Polygon([(154.0, 113.4), (153.5, 109.0), (155.4, 105.6), (159.4, 103.5), (164.0, 102.6), (167.8, 101.8), (169.6, 99.4), (171.0, 97.6),
                     (174.0, 96.2), (177.6, 96.0), (179.6, 97.4), (183.5, 101.0), (176.0, 112.0), (166.0, 118.0), (156.0, 119.0)])
# ---- island 15 (court-15): a long crescent on the OUTSIDE of the walk's left-hand bend; its path-side curb is the walk's
# north curb (constant offset = half the asphalt + the brick band), its inner (plaza) edge curves back to a tapering west
# tip; the curved brick seat wall with a rounded granite cap follows the inner edge from the rounded east end (drum)
_off15 = AW / 2 + BW + 0.22
# round 6c (pose_fit, research/buildings/site-core/match/court-15-pose.json: camera 156.18,112.00 yaw 117.5, OK 1.17 %):
# photo points projected to the ground put the drum at heading 160 / r 11.4 about the walk's first LEFT bend centre _CL,
# the seat wall along r ~11.1 to heading 125, the bollard (155 deg, r 9.9), the small conifer (142 deg, r 11.3) and the
# multi-stem tree (119 deg, r 10.0); the band/asphalt edge lands on the walk's outer asphalt edge (r 7.45) within 0.6 m.
# So island 15 is concentric with that bend on its OUTSIDE: inner curb r 8.55 (just beyond the band), 3.0 m wide over
# its near half, tapering to a 1.0 m tip at heading 100 (where the walk's R bend begins to cut in); blunt round near end.
C15 = _CL; RIN15 = 8.85
H15A, H15B = 160.0, 100.0
def _w15(t):
    t = min(1.0, max(0.0, t)); return 2.8 if t < 0.45 else 2.8 - 1.8 * ((t - 0.45) / 0.55) ** 1.2
def _isl_pt(t, frac):                                # frac 0 = inner (walk side) curb, 1 = outer (plaza / seat wall) edge
    h = math.radians(H15A + (H15B - H15A) * t); r = RIN15 + _w15(t) * frac
    return (round(C15[0] - r * math.sin(h), 2), round(C15[1] + r * math.cos(h), 2))
N15 = 64
_edge = [_isl_pt(i / N15, 0.0) for i in range(N15 + 1)]; _inner = [_isl_pt(i / N15, 1.0) for i in range(N15 + 1)]
_ca = Point(_isl_pt(0.0, 0.5)).buffer(_w15(0) / 2, 32); _cb = Point(_isl_pt(1.0, 0.5)).buffer(_w15(1) / 2, 24)
ISL15 = unary_union([Polygon(_edge + _inner[::-1]).buffer(0), _ca, _cb]).buffer(0.15, join_style=1).buffer(-0.15, join_style=1)
def _inside15(p, m):
    P_ = Point(p)
    if ISL15.buffer(-m).contains(P_): return [R2(P_.x), R2(P_.y)]
    q = nearest_points(ISL15.buffer(-m), P_)[0]; return [R2(q.x), R2(q.y)]
ARC15 = H15A - H15B
R15 = RIN15 + 1.5
ARCLEN15 = R15 * math.radians(ARC15)
# brick drum at the near end's outer corner, seat wall from it along the outer edge to heading ~125 (photo: ~7 m)
def _hr(h, r): return (C15[0] - r * math.sin(math.radians(h)), C15[1] + r * math.cos(math.radians(h)))
DRUM15 = _hr(159.8, 11.3)
SEAT15 = [_hr(h_, RIN15 + _w15((H15A - h_) / (H15A - H15B)) - 0.3) for h_ in [159 - 2.5 * k for k in range(14)]]
# ---- island 22 (court-22): long curbed bed between the walk's south curb and the ramp's north edge; blunt east tip
# round 6c (pose_fit court-22-pose.json, camera 177.99,116.90 yaw 90.3, OK 1.02 %): photo points on the ground put the
# rounded tip curb at x 175.4 between z 115.1 (north, brick band beyond) and 117.4 (south, fence), ~3 m ahead of the camera
ISL22 = Polygon([(148.0, 121.8), (148.5, 116.5), (160.0, 114.2), (166.0, 112.8), (169.5, 113.4), (171.5, 114.6), (173.9, 114.95), (175.2, 115.2),
                 (175.9, 115.85), (176.1, 116.65), (175.85, 117.3), (174.9, 117.55), (150.4, 127.6)]).difference(PIT.buffer(0.3))   # round 7: tip +0.6 m east (court-22 hfov-95.7 pose)
BEDS = [
    ISL15,
    ISL22,
    Polygon([(126.0, 131.0), (131.0, 128.5), (138.5, 128.8), (139.5, 131.6), (128.4, 137.6)]),  # Snell NE notch planting
    Polygon([(156.5, 99.0), (166.0, 94.0), (171.0, 91.2), (171.6, 93.0), (163.0, 97.5), (157.4, 100.8)]),     # between Curry pilotis and pond
    Polygon([(178.6, 96.5), (179.4, 92.0), (179.0, 86.0), (179.7, 86.0), (180.3, 92.0), (179.9, 97.0)]),  # along the branch walk / chain fence
    Polygon([RT1, (174.6, 126.5), (170.0, 133.5), (160.0, 145.5), (152.0, 146.0), RB1]).difference(PIT.buffer(0.25)),   # mulch bank between the ramp's south wall and the drive (court-24)
]
BANK = len(BEDS) - 1
BEDS = [b.intersection(SURF).buffer(0) for b in BEDS]
BEDS[1] = BEDS[1].difference(PIT.buffer(0.35)).buffer(-0.6).buffer(0.6)
BEDS = [b if b.geom_type == 'Polygon' else max(b.geoms, key=lambda q: q.area) for b in BEDS if not b.is_empty]
# keep everything off the path / each other (beds and lawn stop at the walk's curb: their edges run parallel to the S)
P_RES = path_all.buffer(0.2)
def _main_piece(g, ref):
    g = g.difference(P_RES).intersection(SURF)
    gs = [g] if g.geom_type == 'Polygon' else [q for q in g.geoms if q.geom_type == 'Polygon']
    return min(gs, key=lambda q: q.distance(Point(ref)))
# round 6b: brick around island 15 (court-15: the island sits in the brick; the camera stands on brick east of its near end).
# NB the BPDA ortho shows the lawn's west tip reaching ~x 153.5 here; the owner's photo wins (brick court shrinks the lawn)
PLAZA_I = unary_union([ISL15.buffer(2.2, join_style=1), box(153.0, 108.6, 160.5, 114.2)]).difference(ISL15)
LAWN_MAIN = LAWN_MAIN.difference(unary_union([ISL15, PLAZA_I]).buffer(0.05))
LAWNS = [_main_piece(LAWN_MAIN, (165.0, 108.0)), _main_piece(LAWN_N, (174.0, 92.0))]
LAWNS[0] = LAWNS[0].difference(POND.buffer(0.6)).difference(PATIO.buffer(0.3)).difference(LAWNS[1])
LAWNS = [g if g.geom_type == 'Polygon' else max(g.geoms, key=lambda q: q.area) for g in LAWNS]
BEDS = [b.difference(P_RES).difference(unary_union(LAWNS)) for b in BEDS]
BEDS = [b if b.geom_type == 'Polygon' else max(b.geoms, key=lambda q: q.area) for b in BEDS]
BEDS[1] = BEDS[1].buffer(-0.5).buffer(0.5)
_s0, _s1 = sorted((MAIN.project(Point(153.0, 117.2)), MAIN.project(Point(126.5, 120.6))))
SSTRIP = ribbon(LineString([along(MAIN, _s0 + k * 0.5) for k in range(int((_s1 - _s0) * 2))]).offset_curve(-(AW / 2 + BW + 0.75)), 1.1)
# NE brick plaza where the walk ends (ortho: pink paving W of Curry's east side) + paved link from the walk to the drive
PLAZA_NE = Polygon([(182.4, 84.0), (190.0, 84.0), (191.5, 96.0), (186.5, 99.8), (183.4, 99.4)])
CONN = Polygon([(175.6, 108.4), (179.6, 105.0), (184.0, 103.2), (188.5, 106.0), (187.0, 110.8), (183.5, 111.6), (177.0, 111.4)])
plaza = unary_union([PLAZA_A, PLAZA_B, PLAZA_C, SSTRIP, PLAZA_NE, PLAZA_I]).intersection(SURF).difference(path_all).difference(unary_union(BEDS + LAWNS))
# red brick walk wrapping island 22's blunt tip (court-22 foreground), from the ramp fence round to the walk
_tip = box(172.0, 110.0, 179.0, 117.0)   # brick wraps the north + east faces only (court-22: asphalt apron left of the tip)
WRAP = ISL22.buffer(1.5, join_style=1).difference(ISL22).intersection(_tip).intersection(SURF).difference(PIT.buffer(0.05)).difference(DRIVE_M)
plaza = unary_union([plaza, WRAP.difference(path_all).difference(unary_union(BEDS + LAWNS))])
apron = unary_union([APRON, CONN]).intersection(SURF).difference(path_all).difference(PIT).difference(unary_union(BEDS + LAWNS).buffer(0.2)).difference(plaza)
# everything else at grade: mulch/groundcover fill (shrub planting) so nothing of the old brick shows
fill = SURF.difference(unary_union([path_all, plaza, apron, POND, PATIO] + BEDS + LAWNS)).buffer(-0.02).buffer(0.02)

# ------------------------------------------------------------------ props
# ------------------------------------------------------------------ bridge landing: asphalt between the service drive and the
# rail cut, under the Curry-side stair foot + the bridge's grade apron (walk.json gradeF ~ (189.3..196.9, 108.2..116.1))
# and the booth, so the stair lands on paving (no ground gaps); the ground's drive stays on top of its own corridor
LAND = Polygon([(183.0, 103.0), (201.0, 103.0), (201.0, 129.0), (183.0, 129.0)]).difference(rail.buffer(0.05)).difference(DRIVE).difference(COURT)
LAND = unary_union([g for g in getattr(LAND, 'geoms', [LAND]) if g.intersects(Point(191.0, 113.0)) or g.intersects(Point(183.0, 123.5))])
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
from shapely.ops import nearest_points
def _in15(p, m=0.4):
    q = nearest_points(ISL15.buffer(-m), Point(p))[0]; return [R2(q.x), R2(q.y)]
bol = [b for b in bol if math.dist(b, (172.4, 100.9)) > 5.5 and ISL15.distance(Point(b)) > 1.5]
bol = [b for b in bol if math.dist(b, (173.63, 112.04)) > 1.0]   # round 8: court-22 shows one bollard only (the island-tip one); court-24 shows none here either   # court-19: no bollard in front of the sphere; one bollard only at island 15
props['bollards'] = bol + [list(_isl_pt(0.08, 0.32)), [175.3, 116.66]]   # island-15 bollard (court-15); court-22 bollard moved in round 7 (hfov-95.7 pose; island tip +0.6 m east)
props['tables'] = [[146.3, 115.6], [142.6, 115.3], [139.4, 116.4], [144.8, 112.6], [146.5, 109.6], [147.7, 109.1]]   # court-15: behind the crescent on the brick
# round 8 (court-15): the photo's right-hand tables sit at u ~1690-1800 / 1840-1920 (feet v ~800/820, ~9-10 m) and the
# BigBelly pair at u ~1620-1760 (feet v ~770, ~12.5 m): the last two tables (141.2,112.3)/(137.8,113.6) and the pair
# (139.3,112.9)/(140.0,112.5), which projected at u 1130-1420, are moved onto those bearings
props['drums'] = [[DRUM15[0], DRUM15[1], 0.46]]   # round 8: court-15 photo cap spans u 1425-1730 / top ellipse v 845-900 at the fitted pose -> cap r ~0.5 (r 0.65 projects 1360-1778); ~0.88 m tall
# round 6c: the two loose drums (151.5,110.2)/(143.1,110.9) removed: court-15 at the solved pose shows none   # island 15 ends (court-15 / court-13)
props['bigbelly'] = [[[144.0, 109.4], 1.35], [[176.8, 109.9], 0.4]]   # round 8: one pair (two bins, see the builder's +-0.36 m), court-15 bearing
def bench_by_path(x0, z0, off=2.7):
    s_ = MAIN.project(Point(x0, z0)); x, z = along(MAIN, s_); t = tang(MAIN, s_)
    lx, lz = math.sin(t), -math.cos(t)                  # +90 deg in game xz: south of a westward path
    if lz < 0: lx, lz = -lx, -lz
    if off < 0: lx, lz, off = -lx, -lz, -off           # negative offset: north side, facing the walk
    return [[R2(x + lx * off), R2(z + lz * off)], math.atan2(-lx, lz)]
props['benches'] = [[[153.63, 120.88], math.atan2(-0.886, 0.464)], bench_by_path(146.4, 123.4, 3.3),   # + court-15 left white bench inside the L bend
                     bench_by_path(140.6, 127.4, 3.3), bench_by_path(131.0, 127.0, 3.3),
                    ]   # round 6b: both lawn benches (168.6,109) and (155.8,101) removed (court-24 shows none on the lawn)
props['seatwall'] = {'pts': [list(p) for p in SEAT15]}   # curved granite seat wall closing island 15 on the plaza side
props['sphere'] = {'c': [172.4, 100.9], 'r': 1.25, 'basin': 1.7}   # BPDA ortho (round 5)
props['plaques'] = [[174.4, 100.7, UA], [158.2, 121.4, UA], [159.3, 111.3, UA]]   # 3rd by the harp (court-15 shows none on the island side)
props['red_steel'] = [157.4, 122.0, 0.6]
props['harp'] = [158.6, 111.94, UA]   # round 6c: slid E along the court-24 bearing line (155.1,111.4 is where the court-15 camera stands; court-15 shows no harp)
props['reclining'] = [159.0, 105.6, UA + 0.4]
props['twist'] = [152.0, 108.4, 0.0]          # court-14 / court-17: at the lawn's west tip by the dining plaza
props['adirondack'] = [[[173.8, 97.8], 2.2, '#c22a2a'], [[175.1, 97.4], 2.6, '#3e9a3a'], [[167.0, 95.6], 0.9, '#2fb3b0'], [[168.4, 96.0], 1.3, '#d0283c']]
props['boulders'] = [[157.6, 98.8, 0.55], [163.9, 95.8, 0.5], [158.4, 96.2, 0.4], [164.6, 98.9, 0.35], [161.2, 99.4, 0.3], [156.8, 97.3, 0.3]]
# chain-post fence along the branch walk's lawn side (west curb)
cp = []
off = AW / 2 + BW + 0.35
for s in [i * 0.5 for i in range(int(BRANCH.length * 2))]:
    x, z = along(BRANCH, s); t = tang(BRANCH, s); cp.append([R2(x + math.sin(t) * off), R2(z - math.cos(t) * off)])
props['chainfence'] = cp[2:-6]
# tall trees, hand-modelled in the GLB (the greenery LiDAR crowns don't cover these): k = decid | multi | conifer | redwood | birch
props['trees'] = [
    ['decid', 172.3, 116.11, 19.0, 0.36],    # court-22: big mature trunk in the island by the ramp (~7 m from the camera)
    ['dconifer', 173.13, 115.07, 2.5, 0.8],    # court-22: small ~3 m fir right of (behind) the big trunk
    ['redwood', 169.0, 125.9, 15.0, 0.22],  # court-22: dawn-redwood-like bare cone, left of the ramp top
    # round 8: the tall fir (153.4,124.4) removed: in court-15 it stood at u -19 and hid Snell's granite corner (photo u 0-300);
    # in court-22 the (148.5,126.2) conifer is on the same bearing (u 733 vs 741) and stands in for it
    ['decid', 160.6, 121.6, 15.0, 0.25],    # court-22: bare tree in the island
    ['multi', *_isl_pt(0.678, 0.55), 9.0, 0.07],    # court-15: multi-stem tree in the crescent (the round-7 court-13 triangulation is withdrawn: that pose failed its game check)
    ['conifer', *_isl_pt(0.303, 0.8), 2.3, 0.6],    # court-15: small conifer in the crescent
    ['conifer', 146.0, 126.9, 14.0, 2.5],   # court-15 (round 7): tall conifers at the left, against Snell's dock-side wall (photo u 0.22-0.33)
    ['conifer', 148.5, 126.2, 12.0, 2.3],   # + a third along the Snell wall (court-15 left)
    ['birch', 136.6, 126.8, 9.5, 0.08], ['decid', 133.0, 122.2, 15.0, 0.26],     # court-15: white-barked birch
    ['decid', 138.2, 113.6, 17.0, 0.3],     # court-15: tall bare tree on the plaza by the seat wall
    ['decid', 165.6, 130.2, 8.0, 0.12], ['decid', 161.8, 134.6, 8.5, 0.13], ['decid', 158.4, 139.2, 7.5, 0.12],   # young bare trees on the bank (court-24)
]
# shrubs (yews / rhododendron masses; some with string lights)
shrubs = []
import random
rnd = random.Random(7)
for bi, b in enumerate(BEDS):
    minx, minz, maxx, maxz = b.bounds; n = (0 if bi == 0 else int(b.area / 14) if bi == 1 else int(b.area / 28) if bi == BANK else int(b.area / 5.5) + 2); tries = 0
    while n > 0 and tries < 400:
        tries += 1; x, z = rnd.uniform(minx, maxx), rnd.uniform(minz, maxz)
        if not b.buffer(-0.6).contains(Point(x, z)): continue
        if any(math.dist((x, z), (s[0], s[1])) < 1.3 for s in shrubs): continue
        r = rnd.uniform(0.55, 1.05); shrubs.append([R2(x), R2(z), R2(r), R2(r * rnd.uniform(0.9, 1.4)), 1 if rnd.random() < 0.35 else 0]); n -= 1
PLANT_S = Polygon([(153.6, 123.2), (147.2, 126.0), (141.8, 128.2), (139.4, 131.2), (133.6, 132.6), (130.0, 129.4), (127.0, 125.5),
                   (127.5, 119.6), (131.0, 121.8), (136.5, 124.2), (140.0, 125.4), (146.0, 123.0), (152.6, 122.4)]).intersection(SURF).difference(path_all.buffer(0.3)).difference(PIT.buffer(0.5)).difference(plaza.buffer(0.2))
for g in getattr(PLANT_S, 'geoms', [PLANT_S]):
    if g.geom_type != 'Polygon': continue
    minx, minz, maxx, maxz = g.bounds; n = int(g.area / 2.6) + 1; tries = 0
    while n > 0 and tries < 600:
        tries += 1; x, z = rnd.uniform(minx, maxx), rnd.uniform(minz, maxz)
        if not g.buffer(-0.5).contains(Point(x, z)): continue
        if any(math.dist((x, z), (s[0], s[1])) < 1.4 for s in shrubs): continue
        if any(math.dist((x, z), (t[1], t[2])) < 1.8 for t in props.get('trees', [])): continue
        r = rnd.uniform(0.8, 1.3); shrubs.append([R2(x), R2(z), R2(r), R2(r * rnd.uniform(1.1, 1.6)), 1 if rnd.random() < 0.5 else 0]); n -= 1
# round 6b: the court-15 left-foreground rhodo masses (dock north wall row + grid) removed: open asphalt / bench there
# island 15 (crescent): mulch with a few low shrubs (round 6)
for t_, f_ in ((0.22, 0.3), (0.5, 0.35), (0.55, 0.8), (0.85, 0.45), (0.1, 0.75)):
    x, z = _isl_pt(t_, f_); shrubs.append([x, z, 0.45, 0.55, 0, 'low'])
# round 8 (court-15): the big rhododendron with string lights in front of the two conifers, against Snell's corner
# (photo u 120-500, top v ~460, base behind the bed curb at v ~790 -> bearing of (151.0,124.0) at ~13 m)
shrubs.append([151.0, 124.0, 1.6, 3.0, 1, 'rhodo'])
# round 8: a few more low shrubs in the island-15 mulch, and low bare twiggy shrubs in the island-22 tip (court-22)
for t_, f_ in ((0.36, 0.6), (0.68, 0.25), (0.95, 0.6)):
    x, z = _isl_pt(t_, f_); shrubs.append([x, z, 0.4, 0.5, 0, 'low'])
for x, z in ((174.6, 116.2), (173.7, 116.95), (171.4, 117.6), (170.2, 116.6), (174.9, 115.6)):
    if ISL22.buffer(-0.35).contains(Point(x, z)) and all(math.dist((x, z), (t[1], t[2])) > 0.8 for t in props['trees']) and math.dist((x, z), (175.3, 116.66)) > 0.5:
        shrubs.append([x, z, 0.35, 0.6, 0, 'bare'])
    else: print('island-22 low shrub skipped', x, z)
props['shrubs'] = shrubs
# round 6b: anything (not part of island 15) that the enlarged island now covers is pushed out onto the brick
_I15K = ISL15.buffer(0.9)
def _out15(p):                                       # push radially OUT (away from the walk) past the island + 0.9 m
    if not _I15K.contains(Point(p)): return list(p)
    v = (p[0] - C15[0], p[1] - C15[1]); n_ = math.hypot(*v); r = n_
    while _I15K.contains(Point(C15[0] + v[0] / n_ * r, C15[1] + v[1] / n_ * r)): r += 0.1
    return [R2(C15[0] + v[0] / n_ * (r + 0.1)), R2(C15[1] + v[1] / n_ * (r + 0.1))]
props['harp'][:2] = _out15(props['harp'][:2]); props['twist'][:2] = _out15(props['twist'][:2])
props['plaques'] = [_out15(p[:2]) + p[2:] for p in props['plaques']]
props['tables'] = [_out15(p) for p in props['tables']]
props['bigbelly'] = [[_out15(p[0]), p[1]] for p in props['bigbelly']]
props['benches'] = [[_out15(p[0]), p[1]] for p in props['benches']]
print('island15 arc', ARC15, 'deg, centre-line', round(ARCLEN15, 1), 'm, area', round(BEDS[0].area, 1), 'harp', props['harp'], 'twist', props['twist'])

# ------------------------------------------------------------------ dock props (on the floor, y = DY)
fa, fb = (139.7, 132.5), (149.5, 151.7)
fu = ((fb[0] - fa[0]) / math.dist(fa, fb), (fb[1] - fa[1]) / math.dist(fa, fb)); fp = (fu[1], -fu[0])   # facade dir, into pit
def F(s, t): return (fa[0] + fu[0] * s + fp[0] * t, fa[1] + fu[1] * s + fp[1] * t)
yaw_out = math.atan2(fp[1], fp[0])
# vehicles parked nose-up on the lower ramp (court-22: two box trucks either side of the black compactor), tilted
def on_ramp(f, w):
    """point at fraction f (0 top .. 1 bottom) along the ramp and w metres across from the north edge; + local slope"""
    nx_, nz_ = RT0[0] + (RB0[0] - RT0[0]) * f, RT0[1] + (RB0[1] - RT0[1]) * f
    sx_, sz_ = RT1[0] + (RB1[0] - RT1[0]) * f, RT1[1] + (RB1[1] - RT1[1]) * f
    k = w / RW; x, z = nx_ + (sx_ - nx_) * k, nz_ + (sz_ - nz_) * k
    L = math.dist(RT0, RB0) * (1 - k) + math.dist(RT1, RB1) * k
    return x, z, ramp_y(x, z), math.atan2(-DY, L)
yaw_up = math.atan2(-d_[1], -d_[0])
# round 5 (owner): the trucks are backed against the dock doors, rear at the door, on the flat dock apron at DY (the
# floor in front of the Snell doors is ~10 m deep, so the 7.2 m trucks stand wholly on the flat; wheel contact is checked
# against the game's walkable.heightAt). Court-22 bearings check: doors at s 4.6 / 12.4 put the two trucks at photo
# x ~0.26 / ~0.12 (photo: 0.25 / 0.145), the compactor in the middle door, the banner + chillers north of the trucks.
TRUCK_L = 7.5
# round 6: the trucks in court-22 subtend ~70 px of a 2000 px, 100 deg frame (2.4 m wide -> ~29 m away) and sit at
# bearings 0.145 / 0.25: their fronts are at t ~12.4 from the OSM facade line, i.e. the dock doors are on a ONE-STOREY
# DOCK EXTENSION whose face is ~4.6 m in front of the OSM facade (BPDA ortho: dark low roof east of Snell's facade up to
# x ~150). Doors at the trucks (s 4.75 / 9.45 / 14.15; 4.7 m centres), compactor against the wall between them.
DOCKT = 4.6
DOCKX = Polygon([F(3.45, -0.3), F(3.45, DOCKT), F(20.3, DOCKT), F(20.3, -0.3)]).intersection(FLOOR.buffer(0.3)).buffer(0)
def floor_y(x, z): return ramp_y(x, z) if RAMP.buffer(0.02).contains(Point(x, z)) else DY
props['trucks'] = []
for s_ in (5.3, 10.5):   # round 7: court-22 bearings (truck2 ~1 m south) + court-24 (truck1 ~0.5 m)
    x, z = F(s_, DOCKT + 0.25 + 3.85)
    yf = 0.5 * sum(floor_y(x + math.cos(yaw_out) * 2.55 + c_ * 0.97 * -math.sin(yaw_out), z + math.sin(yaw_out) * 2.55 + c_ * 0.97 * math.cos(yaw_out)) for c_ in (-1, 1))
    yr = min(floor_y(x + math.cos(yaw_out) * u_ - c_ * 0.97 * math.sin(yaw_out), z + math.sin(yaw_out) * u_ + c_ * 0.97 * math.cos(yaw_out)) for u_ in (-1.35, -2.3) for c_ in (-1, 1))
    pitch = math.atan2(yf - yr, 2.55 + 1.825); by = yr + 1.825 * math.sin(pitch)
    props['trucks'].append([R2(x), R2(z), R2(yaw_out), round(by, 3), round(pitch, 4)])   # nose-up where the front axle is on the ramp foot
x, z = F(7.6, DOCKT + 0.2 + 1.8); props['compactor'] = [R2(x), R2(z), R2(yaw_out), DY, 0.0]
props['dockdoors'] = [R2(s) for s in (5.3, 10.5, 15.2)]
props['dockx'] = {'poly': ring(DOCKX), 't': DOCKT, 's0': 3.45, 's1': 20.3, 'top': 1.45}
props['facade'] = {'a': fa, 'u': fu, 'p': fp, 'len': R2(math.dist(fa, fb))}
# two tall chiller trailers (court-24: ~7 m long, white, many top fans), long axis out from the facade, side by side north
# of the north truck (court-22: their tops show above the banner); temporary scrim fence + banner in front of them
# chillers + banner stay where court-22 puts them (round 7: the court-24 bearings would move them ~5 m north, but the
# two-view intersection then lands them on the upper ramp, which court-22 visibly contradicts; see match/court-24-dock.md)
props['chillers'] = [[R2(F(s_, 5.1)[0]), R2(F(s_, 5.1)[1]), R2(yaw_out)] for s_ in (-0.2, 2.1)]   # round 6b: the pit's north edge is at the outer chiller's corner
props['scrim'] = [[R2(F(s_, 9.2)[0]), R2(F(s_, 9.2)[1])] for s_ in (-1.9, 3.5)]
for c_ in props['chillers']:
    for du, dv in ((-3.6, -1.25), (-3.6, 1.25), (3.6, -1.25), (3.6, 1.25)):
        q = (c_[0] + math.cos(c_[2]) * du - math.sin(c_[2]) * dv, c_[1] + math.sin(c_[2]) * du + math.cos(c_[2]) * dv)
        if not FLOOR.buffer(0.05).contains(Point(q)): print('WARNING chiller corner off the floor', q)
# steel trench grate across the ramp mouth (court-24), 0.7 m down-ramp of the drive-edge chord
_gi = 0.7 / RLEN
props['grate'] = [[R2(RT0[0] + (RB0[0] - RT0[0]) * _gi), R2(RT0[1] + (RB0[1] - RT0[1]) * _gi)], [R2(RT1[0] + (RB1[0] - RT1[0]) * _gi), R2(RT1[1] + (RB1[1] - RT1[1]) * _gi)]]
# ramp-top dressing (at grade)
# guard booth beside the bridge stair's lower flight (owner photo court-24); clear of the stair (columbus-garage-bridge
# walk.json stairF: mid landing (186.9..191.3, 117.9..120.9)) by ~1.9 m and of the rail cut edge by ~3.5 m
props['booth'] = [179.6, 125.0, 1.4]   # round 6: clear of the re-fitted garage stair foot (182.7,123.0); window (-v side) faces ENE up the stair   # court-24 located from the stair's mid landing (187.3,119.4): ~6 m away, 38 deg left
props['barrier'] = [[176.8, 124.4], [172.6, 123.4]]          # orange barrier on the drive behind the ROAD CLOSED sign (court-24)
props['delineators'] = [[172.3, 122.1]] + [[R2(on_ramp(f, 5.0)[0]), R2(on_ramp(f, 5.0)[1])] for f in (0.88, 0.95)]   # at the pier (court-22/24) + two by the banner (court-24)
props['roadsign'] = [176.6, 123.1, 1.07]
# round 6b (court-24 re-shot compare): black picket on a granite curb along the drive's RIGHT (Curry-side, west) edge, from the
# island-22 tip fence down toward the bridge stair; 0.5 m NW of the drive edge (court-22: it starts at the bottom-left of frame)
# two runs: the island-22 south-curb line carried on to x 177 (court-22: the fence's near end ~2.6 m ahead, 12 deg left), an
# opening where the court-22 camera stands on the drive edge, then NE along the drive to ~(180.7,112.2) (court-24: 10..36 deg right)
props['drivefence'] = [[[178.9, 114.5], [179.3, 113.3], [180.65, 112.2]]]   # (a run from the tip toward x 177 was dropped: the court-22 photo shows the fence ending at the tip)
# round concrete pier at the mouth's south side + granite post at the island-22 corner where the pickets end (court-22/24)
props['piers'] = [[R2(RT1[0] + 0.15), R2(RT1[1] + 0.35), 0.3, 1.1, 'c'], [170.9, 118.75, 0.3, 1.1, 'c']]   # short concrete bollards either side of the mouth (owner: ~0.6 m dia, 1.1 m)  # ROAD CLOSED AHEAD diamond on the drive, facing the bridge stair (court-24)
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

_t = (RT0[0] - 174.5) / (RT0[0] - RB0[0]); _pf = [R2(RT0[0] + (RB0[0] - RT0[0]) * _t), R2(RT0[1] + (RB0[1] - RT0[1]) * _t)]
out = {
    'DY': DY, 'ramp': {'poly': ring(RAMP), 'top': [list(RT0), list(map(R2, RT1))], 'bot': [list(RB0), list(map(R2, RB1))], 'd': d_, 'len': R2(RLEN)},
    'floor': ring(FLOOR), 'pit': ring(PIT), 'pitN': north, 'pitS': south, 'pitNfence': [_pf] + north[1:], 'tipfence': [[171.3, 118.6], [174.2, 117.83], [175.85, 117.35]], 'nwall': NWALL, 'cap': ring(CAP), 'stripOut': [[p[4], p[5]] for p in NWALL],
    'court': ring(COURT), 'asphalt': rings(asph), 'bands': rings(bands), 'plaza': rings(plaza), 'apron': rings(apron), 'landing': rings(LAND), 'fill': rings(fill),
    'lawns': [ring(g) for g in LAWNS], 'beds': [ring(b) for b in BEDS], 'pond': ring(POND), 'patio': ring(PATIO),
    'main': pts(MAIN), 'branch': pts(BRANCH), 'AW': AW, 'BW': BW,
    'props': props,
}
json.dump(out, open('/home/user/neu-campus/src/world/b/core/_site/court-plan.json', 'w'), separators=(',', ':'))
print('court', round(COURT.area), 'pit', round(PIT.area), 'floor', round(FLOOR.area), 'ramp len', round(RLEN, 2), 'lawns', [round(g.area) for g in LAWNS], 'beds', [round(b.area) for b in BEDS],
      'plaza', round(plaza.area), 'apron', round(apron.area), 'fill', round(fill.area), 'asph', round(asph.area), 'bands', round(bands.area), 'bollards', len(bol), 'shrubs', len(shrubs))
print('pitN', north[:3], '...', north[-2:]); print('pitS', south[:2], '...', south[-2:])
# ---- sanity: props standing on the walk / in the island
_PA = path_all.buffer(0.3)
for _k in ('tables', 'drums', 'benches', 'bigbelly', 'trees', 'plaques'):
    for _it in props.get(_k, []):
        _p = _it[0] if isinstance(_it[0], list) else (_it[1:3] if isinstance(_it[0], str) else _it[:2])
        if _PA.contains(Point(_p)): print('WARNING on walk:', _k, _it)
