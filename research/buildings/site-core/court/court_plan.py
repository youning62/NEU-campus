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
# round 11 (owner review of court-15 + joint pose solve of court-15 / court-17, research/buildings/site-core/match/court-15.md
# "round 11"): west of the east spline the walk is ONE S, not the round-6 hairpins. Both owner cameras stand ON the asphalt
# (court-17 at (149.75,119.83), court-15 at (144.45,121.62); hfov 108, Snell landmarks, pose_fit 0.80 % / 0.95 %): the walk
# runs WSW past them, bends LEFT (south) round the convex south curb of the island (BPDA structure BOS-629Z0, a crescent at
# x 128-141.6), runs west along Snell's dock-wing north face at z ~127.4 (court-15: the granite wall on the left with the
# benches), then bends RIGHT (north) into the Snell / Curry door court. Centre points: asphalt edges back-projected from
# court-15 / court-17 at the solved poses, island curb + 0.9 m band + half the asphalt (island side), BPDA ortho west of x 130.
# (r11c: near-field back-projections tighten the left bend - court-15 asphalt north edge (142.34,123.24) (141.12,124.71)
# (139.92,126.42), island curb 0.65 m beyond it; court-17 asphalt edges (147.0,118.0) / (147.4,121.8))
_MS_W = [(152.0, 118.3), (147.25, 119.75), (145.3, 121.2), (143.9, 123.6), (142.7, 125.5), (141.2, 127.2), (139.0, 128.2), (136.5, 128.7),
         (133.8, 128.6), (131.2, 127.7), (129.0, 125.5), (127.0, 122.4), (124.8, 119.3), (121.8, 116.6), (118.9, 114.7)]
_wc = [_E[-60], _E[-30], _E[-1]] + _MS_W
_tckw, _ = splprep([[p[0] for p in _wc], [p[1] for p in _wc]], s=0.6, k=3)
_xw, _zw = splev([i / 400 for i in range(401)], _tckw)
_Wd = list(zip(_xw, _zw))
_j = min(range(len(_Wd)), key=lambda i: math.dist(_Wd[i], _E[-1]))
_MS = _E + _Wd[_j + 1:]
MAIN = LineString(_MS).simplify(0.005)
MAIN_CTRL = _MS_W
# branch walk north along the NE brick plaza's west edge (ortho), from the walk's NE end
BRANCH = LineString([(182.9, 99.6), (182.3, 95.5), (181.5, 89.5), (181.0, 84.0)])
def along(L, s): p = L.interpolate(s); return (p.x, p.y)
def tang(L, s):
    a, b = L.interpolate(max(0, s - 0.5)), L.interpolate(min(L.length, s + 0.5))
    t = math.atan2(b.y - a.y, b.x - a.x); return t
def ribbon(L, w): return L.buffer(w / 2, cap_style=2, join_style=1, resolution=8)
AW, BW = 2.9, 0.9
# r11c: the asphalt fans out on the inside of the left bend between the two owner cameras (court-17 bottom-left asphalt
# edge (147.4,121.8) and (144.2,126.2); court-15 bottom-left corner (142.3,126.5) is asphalt): ~3.8-4 m wide there
# (r11d: court-17's ~3.7 m at its bottom row is measured at x ~148, where this fan starts; east of it the BPDA ortho shows the
# two brick bands ~3.85 m apart centre to centre at x 148-151 (asphalt ~2.95 m), so the plain ribbon is NOT widened there)
FAN = Polygon([(148.5, 120.9), (147.3, 121.8), (146.0, 123.6), (144.2, 126.2), (142.3, 126.9), (140.9, 127.9), (141.2, 127.2), (142.7, 125.5),
               (143.9, 123.6), (145.3, 121.2), (147.25, 119.75)]).buffer(0)
path_all = unary_union([ribbon(MAIN.simplify(0), AW + 2 * BW), ribbon(BRANCH, AW + 2 * BW), FAN.buffer(BW, join_style=1)]).intersection(SURF)
asph = unary_union([ribbon(MAIN, AW), ribbon(BRANCH, AW), FAN]).intersection(SURF)
bands = path_all.difference(asph)

# ------------------------------------------------------------------ plazas (brick), beds (mulch, granite curb), lawns
PLAZA_A = Polygon([(135.5, 112.8), (149.6, 105.4), (153.0, 111.0), (151.5, 118.5), (146.0, 120.8), (140.0, 121.2), (134.6, 119.0)])   # cafe plaza, Curry pilotis
# round 11: the brick court with the black tables between Curry's SE face and the walk (ortho: pink, x 129-145 / z 113.5-125),
# island 15 sitting in it on the walk side; + the brick strip along Snell's dock wing south of the walk (court-15 / court-17:
# two benches on it, the notch planting behind)
PLAZA_B = Polygon([(124.5, 114.5), (127.4, 113.6), (134.4, 110.0), (141.0, 106.6), (141.6, 112.4), (138.4, 116.6), (142.5, 119.4), (146.0, 119.6),
                   (141.5, 123.8), (136.0, 125.8), (131.0, 125.6), (127.5, 122.0)])
PLAZA_S = Polygon([(124.5, 127.5), (127.5, 125.5), (130.0, 127.5), (133.0, 129.0), (138.6, 128.8), (140.8, 127.6), (143.6, 125.6), (144.6, 126.8),
                   (141.5, 128.3), (139.6, 129.5), (139.2, 131.8), (131.0, 131.8), (126.5, 132.6)])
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
# ---- island 15 (owner photos court-15 / court-17 / court-14 + BPDA): round 11 - moved ~10 m WSW and FLIPPED. The round-6
# island hung on the OUTSIDE of a left-hand hairpin about _CL (arc centre on the LEFT in court-15); the owner: "the shape is
# right, but it's mirrored" - in the photos the arc centre is on the RIGHT. The BPDA 2023 structure BOS-629Z0 is that island:
# a crescent at x 128.1-141.6 / z 118.5-124.7 (ground 0.68, plants to 2.85 m), CONVEX to the south (its curb is the walk's
# north band) and CONCAVE to the north (the brick court with the tables + Curry). Its south curb is taken as is; its north
# edge is pushed up to 1.2 m north at the east end (x >= 138.5) to hold what the photos put there: drum (141.2,120.45;
# court-15 x court-17 triangulation), bollard (140.7,122.0), small conifer (~138.0,121.6); in the middle it stays on the
# BPDA line (0.15 m inside), because the seat wall's apex is seen at u ~1000-1020 in court-15 and u ~870 in court-17 at
# height 0.6 -> ~(136.3,123.5). The seat wall runs along that north (concave) edge from the drum westward; its length to
# x ~132 follows court-14 (the pale wall band behind the island runs across the frame, u ~1090-1990).
# Concave side of every curved edge, per view: plan JSON 'notes'.
# (r11c: east of x 139 the walk-side curb is the court-15 near-field back-projection - (142.2,121.7) (141.9,122.6) (141.4,123.3)
# (140.7,124.15), ~1 m wider round the drum end than the BPDA outline; BPDA west of that)
_S15 = [(142.15, 120.9), (142.2, 121.7), (141.9, 122.6), (141.4, 123.3), (140.7, 124.15), (139.0, 124.55), (137.4, 124.65), (135.5, 124.75), (133.7, 124.6), (132.5, 124.1), (131.5, 123.4),
        (130.7, 122.5), (128.1, 119.0)]                                 # BPDA south (walk-side) curb, east -> west
_N15b = [(140.0, 121.0), (136.9, 123.0), (135.4, 123.3), (134.0, 123.2), (132.8, 122.7), (132.1, 122.1), (130.8, 119.8), (130.1, 118.8),
         (129.6, 118.5), (128.5, 118.6)]                                # BPDA north (court-side) edge, east -> west
def _wid15(x):
    if x >= 138.5: return 1.2
    if x >= 136.5: return -0.15 + 1.35 * (x - 136.5) / 2.0
    if x >= 132.0: return -0.15
    return -0.15 + 0.45 * min(1.0, (132.0 - x) / 2.0)    # west arm: 0.3 as before
def _push15(pts):
    out = []
    for i, p in enumerate(pts):
        a_, b_ = pts[max(0, i - 1)], pts[min(len(pts) - 1, i + 1)]
        tx, tz = b_[0] - a_[0], b_[1] - a_[1]; n_ = math.hypot(tx, tz); nx, nz = tz / n_, -tx / n_   # left normal (east->west: north)
        if nz > 0: nx, nz = -nx, -nz
        w = _wid15(p[0]); out.append((p[0] + nx * w, p[1] + nz * w))
    return out
_N15 = _push15(_N15b)
DRUM15 = (141.2, 120.45)
_I15 = Polygon(_S15 + _N15[::-1]).buffer(0)
ISL15 = unary_union([_I15, Point(DRUM15).buffer(0.75, 24)])
ISL15 = ISL15.buffer(0.5, join_style=1).buffer(-0.7, join_style=1).buffer(0.2, join_style=1)
_S15L, _N15L = LineString(_S15), LineString(_N15)
def _isl_pt(t, frac):                                # t 0 = east (drum) end .. 1 = west tip; frac 0 = walk-side curb .. 1 = court-side edge
    a_ = _S15L.interpolate(t, normalized=True); b_ = _N15L.interpolate(t, normalized=True)
    return (round(a_.x + (b_.x - a_.x) * frac, 2), round(a_.y + (b_.y - a_.y) * frac, 2))
def _inside15(p, m):
    P_ = Point(p)
    if ISL15.buffer(-m).contains(P_): return [R2(P_.x), R2(P_.y)]
    q = nearest_points(ISL15.buffer(-m), P_)[0]; return [R2(q.x), R2(q.y)]
# seat wall: just inside the court-side edge, from the drum west to x ~132 (court-15 / court-17 apex, court-14 length)
SEAT15 = [DRUM15] + [_isl_pt(t_, 0.86) for t_ in [0.04 + 0.05 * k for k in range(13)]]
# ---- island 22 (court-22): long curbed bed between the walk's south curb and the ramp's north edge; blunt east tip
# round 6c (pose_fit court-22-pose.json, camera 177.99,116.90 yaw 90.3, OK 1.02 %): photo points on the ground put the
# rounded tip curb at x 175.4 between z 115.1 (north, brick band beyond) and 117.4 (south, fence), ~3 m ahead of the camera
ISL22 = Polygon([(148.0, 121.8), (148.5, 116.5), (160.0, 114.2), (166.0, 112.8), (169.5, 113.4), (171.5, 114.6), (173.9, 114.95), (175.2, 115.2),
                 (175.9, 115.85), (176.1, 116.65), (175.85, 117.3), (174.9, 117.55), (150.4, 127.6)]).difference(PIT.buffer(0.3))   # round 7: tip +0.6 m east (court-22 hfov-95.7 pose)
BEDS = [
    ISL15,
    ISL22,
    Polygon([(126.5, 132.6), (131.0, 131.8), (139.1, 131.8), (139.7, 132.5), (134.0, 137.6), (128.4, 137.6)]),  # Snell NE notch planting (round 11: behind the bench strip; rhodo + two tall conifers, court-15 left)
    Polygon([(156.5, 99.0), (166.0, 94.0), (171.0, 91.2), (171.6, 93.0), (163.0, 97.5), (157.4, 100.8)]),     # between Curry pilotis and pond
    Polygon([(178.6, 96.5), (179.4, 92.0), (179.0, 86.0), (179.7, 86.0), (180.3, 92.0), (179.9, 97.0)]),  # along the branch walk / chain fence
    # round 11: dark planting on the ortho between Curry's pilotis plaza, the small lawn and the walk (x 142-156 / z 107-119)
    Polygon([(136.4, 113.3), (137.2, 112.9), (139.0, 113.0), (140.8, 113.4), (140.4, 114.6), (140.7, 115.6), (141.6, 116.2), (140.5, 116.4),
             (138.5, 115.4), (137.0, 114.3)]),   # round 11: ivy bed W of the small lawn (court-17: dark groundcover between the lawn's round west end and the tables)
    Polygon([(141.6, 112.3), (145.0, 111.5), (148.0, 110.6), (150.4, 107.0), (153.5, 108.8), (154.0, 113.4), (156.0, 118.8), (150.5, 119.0), (147.5, 118.4)]),
    # round 12 (owner, court-17 right): the planting runs on unbroken right up to Curry's colonnade - no paving between bed and
    # building. Strip in Curry's facade frame (u along the court face from the SW corner (127.4,113.5), v north): from just E of
    # column 0 (u 3.7, the bins / tables stay on brick W of it) to the pond bed (u ~32.5), north edge v -0.6 (columns' front
    # face v -0.475; glass at v 2.0 untouched); lawns, the walk and the other beds cut it, the plinth stands in it (court-17)
    Polygon([(127.4 + u_ * 0.8814 + v_ * -0.4724, 113.5 + u_ * -0.4724 + v_ * -0.8814) for u_, v_ in
             ((4.2, -0.6), (32.5, -0.6), (32.5, -8.0), (16.0, -7.0), (8.0, -4.2), (4.2, -3.6))]),   # (to the lawn / bed line; the brick between the lawn curb and the walk stays)
    # round 12 (owner, court-17 far left): narrow curbed bed along the dock pit's north edge with a continuous row of
    # spruces / firs (court-17: dense conifers left of the walk hide the dock; the white chiller trailer must not show)
    CAP.buffer(1.6, join_style=2).difference(CAP.buffer(0.05)).intersection(box(143.0, 122.5, 153.5, 128.5)).difference(path_all.buffer(0.15)),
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
# round 11: the round-6b brick court round the old island (PLAZA_I, from the withdrawn court-15 pose) is gone; the big lawn
# keeps its ortho west edge (x ~154). New small lawn: the tan crescent on the ortho (dormant grass, x 136-147.5) with its
# curved granite curb sweeping toward the walk at the court-17 camera (court-17: lawn + curb on the right), its north
# edge where court-17 puts the lawn/bed edge (140.7,112.9)/(142.2,112.4); the black sculpture plinth (twist) just beyond
# (r11b, court-17 near-ground back-projections: curb (141.0,116.0) (144.2,116.9) (145.6,117.2) (146.4,117.0) (146.7,116.7);
# the lawn's west end is round at x ~140.4 - beyond it an ivy bed runs on to the tables, see BEDS)
LAWN_W = Polygon([(148.8, 116.4), (146.7, 116.85), (145.6, 117.2), (144.2, 116.95), (143.0, 116.6), (141.6, 116.2), (140.7, 115.6), (140.4, 114.6),
                  (140.8, 113.4), (142.2, 112.4), (145.0, 111.6), (146.4, 113.5), (147.8, 115.2)])
LAWN_MAIN = LAWN_MAIN.difference(box(140.0, 100.0, 154.0, 120.0))
# round 13 (court-17 right): the photo's grass is only the band between the lawn curb and a mulch bed round the black plinth
# (court-17 near-ground back-projections at the joint pose: mulch/grass edge (140.5,114.3) (142.5,114.5) (143.7,114.6) (144.5,114.3),
# rhododendron base (143.6,113.5)); north of that edge it is planting up to Curry (the plinth bed joins the Curry strip)
PLINTH_BED = Polygon([(140.75, 114.3), (142.5, 114.6), (144.5, 114.4), (146.6, 114.75), (148.3, 115.6), (149.5, 113.0), (146.0, 110.5), (141.4, 111.7), (140.85, 113.0)])
LAWN_W = _main_piece(LAWN_W.difference(PLINTH_BED), (143.0, 116.0)).buffer(-0.15, join_style=1).buffer(0.15, join_style=1)
LAWNS = [_main_piece(LAWN_MAIN, (165.0, 108.0)), _main_piece(LAWN_N, (174.0, 92.0)), _main_piece(LAWN_W, (141.0, 115.0))]
LAWNS[0] = LAWNS[0].difference(POND.buffer(0.6)).difference(PATIO.buffer(0.3)).difference(LAWNS[1])
LAWNS[2] = LAWNS[2].difference(ISL15.buffer(1.0))
LAWNS = [g if g.geom_type == 'Polygon' else max(g.geoms, key=lambda q: q.area) for g in LAWNS]
BEDS[6] = unary_union([BEDS[6], PLINTH_BED.intersection(SURF)]).buffer(0)   # r13: plinth bed (court-17)
BEDS = [b.difference(P_RES).difference(unary_union(LAWNS)) for b in BEDS]
BEDS = [b if b.geom_type == 'Polygon' else max(b.geoms, key=lambda q: q.area) for b in BEDS]
BEDS[1] = BEDS[1].buffer(-0.5).buffer(0.5)
# round 12 (owner, court-17 island): the curbed mulch bed fills the island's whole footprint (the old outer 0.3 m curb ring
# + the groundcover strip between it and the walk's band); the builder now sets the granite curb INSIDE this outline
BEDS[0] = BEDS[0].buffer(0.3, join_style=2, mitre_limit=3).difference(path_all).intersection(SURF)
BEDS[0] = BEDS[0] if BEDS[0].geom_type == 'Polygon' else max(BEDS[0].geoms, key=lambda q: q.area)
# NE brick plaza where the walk ends (ortho: pink paving W of Curry's east side) + paved link from the walk to the drive
PLAZA_NE = Polygon([(182.4, 84.0), (190.0, 84.0), (191.5, 96.0), (186.5, 99.8), (183.4, 99.4)])
CONN = Polygon([(175.6, 108.4), (179.6, 105.0), (184.0, 103.2), (188.5, 106.0), (187.0, 110.8), (183.5, 111.6), (177.0, 111.4)])
plaza = unary_union([PLAZA_A, PLAZA_B, PLAZA_C, PLAZA_S, PLAZA_NE]).intersection(SURF).difference(path_all).difference(unary_union(BEDS + LAWNS))
# red brick walk wrapping island 22's blunt tip (court-22 foreground), from the ramp fence round to the walk
_tip = box(172.0, 110.0, 179.0, 117.0)   # brick wraps the north + east faces only (court-22: asphalt apron left of the tip)
WRAP = ISL22.buffer(1.5, join_style=1).difference(ISL22).intersection(_tip).intersection(SURF).difference(PIT.buffer(0.05)).difference(DRIVE_M)
plaza = unary_union([plaza, WRAP.difference(path_all).difference(unary_union(BEDS + LAWNS))])
apron = unary_union([APRON, CONN]).intersection(SURF).difference(path_all).difference(PIT).difference(unary_union(BEDS + LAWNS).buffer(0.2)).difference(plaza)
# everything else at grade: mulch/groundcover fill (shrub planting) so nothing of the old brick shows
fill = SURF.difference(unary_union([path_all, plaza, apron, POND, PATIO] + BEDS + LAWNS)).buffer(-0.02).buffer(0.02)
_fa = fill.intersection(BEDS[0].buffer(1.4, join_style=2))   # the groundcover strip between island 15 and the walk's band
BEDS[0] = unary_union([BEDS[0], _fa]).buffer(1.0, join_style=1).buffer(-1.0, join_style=1).difference(path_all).intersection(SURF)
BEDS[0] = BEDS[0] if BEDS[0].geom_type == 'Polygon' else max(BEDS[0].geoms, key=lambda q: q.area)
BEDS[0] = BEDS[0].buffer(-0.12, join_style=1).buffer(0.12, join_style=1).simplify(0.03).buffer(0)   # smooth the outline (the inward curb follows it)
plaza = plaza.difference(BEDS[0].buffer(0.01))
fill = fill.difference(BEDS[0].buffer(0.01)).buffer(-0.02).buffer(0.02)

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
bol = [b for b in bol if math.dist(b, (173.63, 112.04)) > 1.0 and not (143 < b[0] < 150 and 114 < b[1] < 119)]   # r11: court-17 shows no bollard on the lawn side   # round 8: court-22 shows one bollard only (the island-tip one); court-24 shows none here either   # court-19: no bollard in front of the sphere; one bollard only at island 15
props['bollards'] = bol + [[140.7, 122.0], [175.3, 116.66]]   # round 11: island-15 bollard at its court-15 x court-17 position (drum end, walk side)   # island-15 bollard (court-15); court-22 bollard moved in round 7 (hfov-95.7 pose; island tip +0.6 m east)
props['tables'] = [[133.6, 116.0], [135.7, 115.0], [137.2, 116.6],   # round 11: court-15 right (u 1680-1920) / court-17 (u 1250-1340); ortho umbrella shadows ~(134.5,115)/(137,116)
                   [133.3, 121.0], [135.4, 120.6]]   # r11d: the pair right behind the seat wall - court-15 u ~1175 / 1275 (game 1237 / 1286), court-17 u ~940-1050 (game 1017 / 1030); was (131.6,117.4) at u 1478
# round 8 (court-15): the photo's right-hand tables sit at u ~1690-1800 / 1840-1920 (feet v ~800/820, ~9-10 m) and the
# BigBelly pair at u ~1620-1760 (feet v ~770, ~12.5 m): the last two tables (141.2,112.3)/(137.8,113.6) and the pair
# (139.3,112.9)/(140.0,112.5), which projected at u 1130-1420, are moved onto those bearings
props['drums'] = [[DRUM15[0], DRUM15[1], 0.46]]   # round 11: (141.2,120.45), both views agree   # round 8: court-15 photo cap spans u 1425-1730 / top ellipse v 845-900 at the fitted pose -> cap r ~0.5 (r 0.65 projects 1360-1778); ~0.88 m tall
# round 6c: the two loose drums (151.5,110.2)/(143.1,110.9) removed: court-15 at the solved pose shows none   # island 15 ends (court-15 / court-13)
props['bigbelly'] = [[[130.6, 114.2], -0.487], [[176.8, 109.9], 0.4]]   # round 11: the pair by Curry's square column, along Curry's SE face (court-15 u ~1610-1760 -> 1687; court-17 u ~1285-1360 -> 1297)   # round 8: one pair (two bins, see the builder's +-0.36 m), court-15 bearing
def bench_by_path(x0, z0, off=2.7):
    s_ = MAIN.project(Point(x0, z0)); x, z = along(MAIN, s_); t = tang(MAIN, s_)
    lx, lz = math.sin(t), -math.cos(t)                  # +90 deg in game xz: south of a westward path
    if lz < 0: lx, lz = -lx, -lz
    if off < 0: lx, lz, off = -lx, -lz, -off           # negative offset: north side, facing the walk
    return [[R2(x + lx * off), R2(z + lz * off)], math.atan2(-lx, lz)]
def bench_at(x0, z0):                                 # bench at (x0, z0) facing the walk
    q = MAIN.interpolate(MAIN.project(Point(x0, z0))); lx, lz = x0 - q.x, z0 - q.y; n_ = math.hypot(lx, lz)
    return [[x0, z0], math.atan2(-lx / n_, lz / n_)]
# round 11: the two silver benches on the brick strip along Snell's dock wing, facing the walk (court-15 left, court-17
# left); the round-6b/7 benches (old court-15 pose) are withdrawn
props['benches'] = [bench_at(139.0, 131.1), bench_at(133.2, 131.3)]   # r11b: bearings fitted in both court-15 (u ~200 / 670) and court-17 (u ~290 / 610)
props['seatwall'] = {'pts': [list(p) for p in SEAT15]}   # curved granite seat wall closing island 15 on the plaza side
props['sphere'] = {'c': [172.4, 100.9], 'r': 1.25, 'basin': 1.7}   # BPDA ortho (round 5)
props['plaques'] = [[174.4, 100.7, UA], [158.2, 121.4, UA], [159.3, 111.3, UA]]   # 3rd by the harp (court-15 shows none on the island side)
props['red_steel'] = [157.4, 122.0, 0.6]
props['harp'] = [158.6, 111.94, UA]   # round 6c: slid E along the court-24 bearing line (155.1,111.4 is where the court-15 camera stands; court-15 shows no harp)
props['reclining'] = [159.0, 105.6, UA + 0.4]
props['twist'] = [140.9, 112.3, 0.0]          # round 11: black plinth just beyond the small lawn's north edge (court-17 back-projection (140.7,112.1) / (141.3,112.8); court-14 shows it behind the tables)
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
    ['multi', *_inside15((134.9, 123.9), 0.55), 9.0, 0.07],   # (r11d: the builder makes it a clump of 5 separate stems)    # round 11: multi-stem tree in island 15 (court-15 / court-17 back-projection)
    ['conifer', *_inside15((138.0, 121.6), 0.5), 1.5, 0.45],    # round 11: small conifer in island 15 (r11d: ~1.5 m, fresh green - builder: h < 2 -> light spruce)
    ['conifer', 136.2, 132.0, 14.0, 2.3],   # round 11: the two tall conifers at court-15 left, in Snell's notch bed (trunks back-projected ~136.1-136.7 / 131.0-131.4)
    ['conifer', 134.6, 132.6, 12.0, 2.1],
    ['birch', 127.6, 130.3, 9.5, 0.08],     # r11d: white-barked trunk in court-15 at u ~830 (behind the island's far end); placed on that bearing just past the walk's south band - its range is not fixed by the photos
    ['decid', 130.8, 118.6, 15.0, 0.26],    # tall bare tree on the brick court W of the tables (moved off the table spot behind the seat wall)
    ['decid', 139.4, 114.2, 17.0, 0.3],     # tall bare tree at the small lawn's west end
    ['decid', 165.6, 130.2, 8.0, 0.12], ['decid', 161.8, 134.6, 8.5, 0.13], ['decid', 158.4, 139.2, 7.5, 0.12],   # young bare trees on the bank (court-24)
]
# round 12: the conifer row in the pit-edge bed (court-17 far left), ~1.9 m apart along the bed's middle
_LB = BEDS[BANK - 1]
for _i, _x in enumerate([143.8 + 1.9 * k for k in range(6)]):
    _cut = _LB.intersection(LineString([(_x, 118.0), (_x, 132.0)]))
    if _cut.is_empty: continue
    _zs = [c[1] for g in getattr(_cut, 'geoms', [_cut]) for c in g.coords]
    props['trees'].append(['conifer', R2(_x), R2((min(_zs) + max(_zs)) / 2), [9.5, 11.0, 8.5, 10.5, 9.0, 11.5][_i], 1.3])
# shrubs (yews / rhododendron masses; some with string lights)
shrubs = []
import random
rnd = random.Random(7)
for bi, b in enumerate(BEDS):
    minx, minz, maxx, maxz = b.bounds; n = (0 if bi in (0, 6, 7) else int(b.area / 14) if bi == 1 else int(b.area / 28) if bi == BANK else int(b.area / 5.5) + 2); tries = 0
    while n > 0 and tries < 400:
        tries += 1; x, z = rnd.uniform(minx, maxx), rnd.uniform(minz, maxz)
        if not b.buffer(-0.6).contains(Point(x, z)): continue
        if any(math.dist((x, z), (s[0], s[1])) < 1.3 for s in shrubs): continue
        if any(math.dist((x, z), (t[1], t[2])) < 1.1 for t in props['trees']) or math.dist((x, z), props['twist'][:2]) < 1.4: continue   # r12: not on trunks / the plinth
        r = rnd.uniform(0.55, 1.05); shrubs.append([R2(x), R2(z), R2(r), R2(r * rnd.uniform(0.9, 1.4)), 1 if rnd.random() < 0.35 else 0]); n -= 1
# round 13 (court-17 right): the Curry strip + plinth bed is dense dark evergreen masses (junipers / yews 1.5-3 m, taller
# ones up to the first-floor band near the right photo edge, u ~12-14), groundcover in front; west of u ~8.5 (behind the
# tables) only ivy, as in the photo. Centres stay at v <= -1.4 so the crowns keep off the colonnade (column face v -0.475).
def _cuv(u_, v_): return (127.4 + u_ * 0.8814 + v_ * -0.4724, 113.5 + u_ * -0.4724 + v_ * -0.8814)
def _uv(x, z): return ((x - 127.4) * 0.8814 + (z - 113.5) * -0.4724, (x - 127.4) * -0.4724 + (z - 113.5) * -0.8814)
_RB = unary_union([BEDS[6], BEDS[7]]).buffer(0)
_jun = []
for _row, _v in enumerate((-1.6, -3.0, -4.5)):
    _u = 8.6 + (0.85 if _row % 2 else 0.0)
    while _u < 34.0:
        x, z = _cuv(_u + rnd.uniform(-0.25, 0.25), _v + rnd.uniform(-0.2, 0.2)); _u += 1.7 if _u < 17.0 else 3.4   # dense in the court-17 view (u 8.5-14), sparser beyond
        if not _RB.buffer(-0.7).contains(Point(x, z)): continue
        if math.dist((x, z), props['twist'][:2]) < 1.6 or any(math.dist((x, z), (t[1], t[2])) < 1.2 for t in props['trees']): continue
        uu, vv = _uv(x, z)
        # yew crown radius = 0.30 h: front row <= 2.6 m (crown to v ~-0.8), the tall ones (4.2-5.0 m) in the second row only
        h = (rnd.uniform(1.6, 2.6) if _row == 0 else rnd.uniform(4.2, 5.0) if (_row == 1 and 11.0 < uu < 15.5) else rnd.uniform(1.8, 3.0) if _row == 1 else rnd.uniform(1.3, 2.2))
        _jun.append(['juniper', R2(x), R2(z), R2(h), R2(0.75 if h < 3.2 else 1.0)])
props['trees'] += _jun
# round 13 (court-15 left edge): the BPDA ortho shows conifer canopy over the pit's NW corner (x 140-147, z 127-131), and
# court-15 shows planting / the Snell wall at bearing ~155 where the game showed the west end of the white chiller trailer.
# One spruce rooted on the dock floor in the 0.7 m gap between the pit's north wall and the trailer hides it; placed at
# bearing ~160.6 from the court-15 camera so its crown (r ~1 m at trailer-top height) covers the trailer (154.5-158) but
# leaves the white bench (bearing 144-154) clear.
props['trees'] += [['pconifer', 141.9, 129.45, 8.5, 1.0]]
for _i in range(220):   # low groundcover clumps along the bed's front (between the masses and the grass / brick) and west of u 8.6
    x, z = rnd.uniform(_RB.bounds[0], _RB.bounds[2]), rnd.uniform(_RB.bounds[1], _RB.bounds[3])
    if not _RB.buffer(-0.35).contains(Point(x, z)): continue
    uu, vv = _uv(x, z)
    if vv > -1.0 or (uu > 8.6 and vv > -5.6 and _RB.buffer(-1.6).contains(Point(x, z))): continue
    if math.dist((x, z), props['twist'][:2]) < 1.2 or any(math.dist((x, z), (t[1], t[2])) < 0.9 for t in props['trees']): continue
    if any(math.dist((x, z), (s_[0], s_[1])) < 1.3 for s_ in shrubs): continue
    shrubs.append([R2(x), R2(z), 0.4, 0.45, 0, 'low'])
shrubs.append([143.75, 112.85, 0.9, 1.25, 0, 'rhodo_n'])   # r13: rhododendron right of the plinth, no lights (court-17 base back-projection (143.6,113.5); centre 0.65 m north so the plinth stays clear)
shrubs.append([138.6, 111.8, 0.45, 0.6, 1, 'low'])    # r13: small lit shrub left of the plinth (court-17 (138.6,111.8))
print('r13 junipers', len(_jun), 'tall', sum(1 for j in _jun if j[3] > 4), 'groundcover', sum(1 for s_ in shrubs if len(s_) > 5 and s_[5] == 'low'))
PLANT_S = Polygon([(153.6, 123.2), (147.2, 126.0), (144.6, 126.8), (143.6, 125.6), (146.0, 123.0), (152.6, 122.4)]).intersection(SURF).difference(path_all.buffer(0.3)).difference(PIT.buffer(0.5)).difference(plaza.buffer(0.2))   # round 11: E of the bench strip only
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
for t_, f_ in ((0.22, 0.3), (0.5, 0.35), (0.85, 0.45), (0.12, 0.55)):   # r11d: low bare perennial clumps (December; court-15 / court-17 show mulch with a few low tufts)
    x, z = _inside15(_isl_pt(t_, f_), 0.4); shrubs.append([x, z, 0.3, 0.4, 0, 'bare'])
# round 8 (court-15): the big rhododendron with string lights in front of the two conifers, against Snell's corner
# (photo u 120-500, top v ~460, base behind the bed curb at v ~790 -> bearing of (151.0,124.0) at ~13 m)
shrubs.append([137.2, 132.1, 1.25, 3.0, 1, 'rhodo'])   # round 11: court-15 left, back-projected base (135.7-138.2, 131.4-133.9) at the joint pose
# round 8: a few more low shrubs in the island-15 mulch, and low bare twiggy shrubs in the island-22 tip (court-22)
for t_, f_ in ((0.36, 0.5), (0.68, 0.3)):
    x, z = _inside15(_isl_pt(t_, f_), 0.4); shrubs.append([x, z, 0.3, 0.4, 0, 'bare'])
for x, z in ((174.6, 116.2), (173.7, 116.95), (171.4, 117.6), (170.2, 116.6), (174.9, 115.6)):
    if ISL22.buffer(-0.35).contains(Point(x, z)) and all(math.dist((x, z), (t[1], t[2])) > 0.8 for t in props['trees']) and math.dist((x, z), (175.3, 116.66)) > 0.5:
        shrubs.append([x, z, 0.35, 0.6, 0, 'bare'])
    else: print('island-22 low shrub skipped', x, z)
props['shrubs'] = shrubs
# round 11: no radial push-out any more (all court-15 props are placed from the joint solve); just report collisions
for _k in ('tables', 'bigbelly', 'benches', 'plaques'):
    for _it in props[_k]:
        _p = _it[0] if isinstance(_it[0], list) else _it[:2]
        if ISL15.buffer(0.4).contains(Point(_p)): print('WARNING in island 15:', _k, _it)
print('island15 area', round(BEDS[0].area, 1), 'bounds', [round(v, 1) for v in BEDS[0].bounds], 'twist', props['twist'])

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
    # round 11: concave side of every curved edge of island 15 / the walk, per view (the plan is fixed to these, not the poses)
    'notes': {'island15': {
        'plan': 'BPDA BOS-629Z0 crescent x 128.1-141.6 / z 118.5-124.7: walk-side (south) curb CONVEX to the south, court-side (north) edge + seat wall CONCAVE to the north; drum at the NE (court / Curry) end (141.2,120.45)',
        'court-15': 'camera on the asphalt (144.6,121.7) yaw 104: walk-side curb crosses the lower frame convex toward the camera / lower left, seat wall concave toward upper right -> arc centre on the RIGHT (owner)',
        'court-17': 'camera on the asphalt (149.85,119.9) yaw 95: island centre-left, drum at its right (east) end, seat wall concave away from the camera (toward Curry, right); lawn curb right, concave toward the lawn (north)',
        'court-14': 'not used in the solve; camera on the asphalt SW of the island looking N to the Snell / Curry door court: island right, its walk-side curb CONVEX toward the camera, seat wall + tables + plinth beyond on the concave (north) side - consistent'}},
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
