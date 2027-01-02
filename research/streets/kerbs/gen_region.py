#!/usr/bin/env python3
"""West-campus street ground generator -> rb/src/world/ground/surfaces.json

Reads the baseline ground plan near the region (node dump of plan.js with the region pass off), the BPDA groundplan,
the region / Snell-exclusion polygons and the hand SPEC below (evidence per item), and writes one data file that
ground.js / region.js splice into the ground inside the change mask CM:
  cm     change mask (ExPolygons): inside it the baseline ground triangles are replaced by `flat` + `solid`
  flat   {layer: ExPolygons} flat layers at the ground.js layer heights (road, parking, grass, yard, plaza, path, ...)
         plus 'brick' / 'conc' (raised street paving at the sidewalk height, region meshes)
  solid  sloped / raised pieces [{m, o, h, pl:[a,b,c] (y = a*x + b*z + c) | dome}] (ramps, aprons, flares, island)
  walls  kerb faces [[ax, az, ayTop, bx, bz, byTop, y0, top, kind]] solid on the LEFT of a->b (Clipper orientation)
  pads   detectable-warning pads [[x,y,z]*4, colour]
  xwalks crosswalks the 2023 ortho shows and OSM lacks (markings/plan2d.js adds them)
  items  per street / drive / ramp records with evidence ids (groundplan polygon ids = list index per layer)
usage: python3 -I gen_region.py <rbdir> <base.json> <out.json> [--dbg dbg.json] [--check] [--ramps] [--gpw] [--entr AccessibleEntrance.json]
  base.json: node dump_plan.mjs <rbdir> base.json (baseline plan near the region, region pass off)
  AREA_DIR (env): the survey workspace; default <rbdir>/../area
"""
import sys, os, json, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from rg_geom import *
from shapely.geometry import Polygon, MultiPolygon, LineString, Point, box
from shapely.ops import unary_union, substring, nearest_points
import shapely
import shapely.affinity
import numpy as np

RB, BASEF, OUTF = sys.argv[1], sys.argv[2], sys.argv[3]
DBG = sys.argv[sys.argv.index('--dbg') + 1] if '--dbg' in sys.argv else None
AREA = os.environ.get('AREA_DIR') or os.path.join(os.path.dirname(os.path.abspath(RB)), 'area')   # survey workspace: data/polygons.json, tools/p2m (ortho)
BASE = json.load(open(BASEF))
GP = json.load(open(os.path.join(RB, 'research/streets/groundplan.json')))
POLYS = json.load(open(os.path.join(AREA, 'data/polygons.json')))
PLANJS = open(os.path.join(RB, 'src/world/ground/plan.js')).read()
LAW = json.load(open(os.path.join(RB, 'src/world/b/westvillage/_site-law-plaza/plan.json')))

Y = dict(base=-0.05, grass=0.01, road=0.02, parking=0.02, mark=0.035, path=0.05, sidewalk=0.15)
LIP = Y['road'] + 0.02          # ramp / apron bottom: 2 cm lip above the gutter
SW = Y['sidewalk']

# ----------------------------------------------------------------------------------------------------------- zones
REGION = P(Polygon(POLYS['region'][0]).buffer(0))
X = P(Polygon(POLYS['excl'][0]).buffer(0))
ryd = []
for name in ['RYD_LOT', 'RYD_ENTR', 'RYD_APRON', 'RYD_ISLAND', 'RYD_GREEN', 'RYD_WALK', 'RYD_FACADE_E', 'RYD_BED_E', 'RYD_BED_W', 'RYD_STAIRTOP']:
    for r in js_polys(PLANJS, name):
        if len(r) >= 3:
            ryd.append(P(Polygon(r).buffer(0)))
RYD = U(ryd)
LAWDECK = P(Polygon(LAW['deckOutline']).buffer(0))
W = P(REGION.difference(X.buffer(4)).difference(RYD.buffer(1.5)).difference(LAWDECK.buffer(0.3)))
# the WV garage forecourt is paved by west-village-garage.js (brick GLB at +0.16, APRON walkable): not ground's to touch
def _garage_apron():
    Pg = {3: (-170.1, 342.4), 4: (-168.2, 343.5), 6: (-177.9, 365.3)}
    J = Pg[6]; tx, tz = Pg[4][0] - J[0], Pg[4][1] - J[1]; L = math.hypot(tx, tz); TE = (tx / L, tz / L)
    NE_ = (TE[1], -TE[0]) if TE[1] > 0 else (-TE[1], TE[0]); NEo = NE_ if NE_[0] > 0 else (-NE_[0], -NE_[1])
    eP = lambda u, v=0: (J[0] + TE[0] * u + NEo[0] * v, J[1] + TE[1] * u + NEo[1] * v)
    vP3 = (Pg[3][0] - J[0]) * NEo[0] + (Pg[3][1] - J[1]) * NEo[1]
    RB_, RC_ = eP(16.3, vP3), eP(16.3, 0)
    return P(Polygon([J, RC_, RB_, Pg[3], Pg[4], (-165.46, 344.72), (-171.64, 368.43)]).buffer(0))
GARAGE_FORECOURT = _garage_apron()
W = P(W.difference(GARAGE_FORECOURT.buffer(0.05)))
# the accepted Ryder site drapes the ground on its height field (Ruggles St rise, bus deck, Leon St south end): its
# ZONE stays the site's own (_site-ryder/terrain.json)
TERR = json.load(open(os.path.join(RB, 'src/world/b/westvillage/_site-ryder/terrain.json')))
TERRAIN_ZONE = P(Polygon(TERR['zone']).buffer(0))
W = P(W.difference(TERRAIN_ZONE.buffer(1.5)))

# baseline layers
KEYS = ['road', 'parking', 'sidewalk', 'sidewalkConc', 'yard', 'plaza', 'path', 'grass', 'wetland', 'pitch', 'track',
        'playground', 'sand', 'dirt', 'rail', 'water']
BL = {k: [expoly(e) for e in BASE.get(k, [])] for k in KEYS}
# baseline polygons touching X are frozen (the Snell guard signs every triangle with its centroid in X)
frozen = [g for k in KEYS for g in BL[k] if not g.is_empty and g.intersects(X.buffer(0.5))]
if frozen:
    W = P(W.difference(U([g.buffer(0.3) for g in frozen])))
base = {k: U(v) for k, v in BL.items()}
RAISED0 = U([base['sidewalk'], base['sidewalkConc'], base['yard']])

# groundplan helpers (ids = list index)
def gp_layer(name, bb=None, min_area=0.0):
    out = []
    for i, e in enumerate(GP[name]):
        p = e['p']
        if len(p) < 3: continue
        if bb is not None:
            xs = [q[0] for q in p]; zs = [q[1] for q in p]
            if max(xs) < bb[0] or min(xs) > bb[2] or max(zs) < bb[1] or min(zs) > bb[3]: continue
        g = P(Polygon(p).buffer(0))
        if g.is_empty or g.area < min_area: continue
        out.append((i, g))
    return out

BB = tuple(REGION.buffer(30).bounds)
GSW_ALL = gp_layer('Sidewalk', BB)
# tree pits: small compact Sidewalk polygons (the groundplan draws each pit, often twice)
PITS = []
for i, g in GSW_ALL:
    if 0.6 <= g.area <= 6.5:
        mr = g.minimum_rotated_rectangle
        xs, zs = mr.exterior.coords.xy
        l1 = math.hypot(xs[1] - xs[0], zs[1] - zs[0]); l2 = math.hypot(xs[2] - xs[1], zs[2] - zs[1])
        if max(l1, l2) < 3.2 and g.area > 0.55 * l1 * l2:
            if not any(g.symmetric_difference(q).area < 0.15 for _, q in PITS):
                PITS.append((i, g))
GSW = U([g for i, g in GSW_ALL])
GDRV = {i: g for i, g in gp_layer('Driveway', BB)}
GPARK = {i: g for i, g in gp_layer('Parking', BB)}
GBLD = U([g for i, g in gp_layer('Building_Footprints', BB)])
GOPEN = U([g for i, g in gp_layer('OpenSpace', BB)])
OSMD = json.load(open(os.path.join(RB, 'src/data/osm.json')))
OBLD = U([P(Polygon(b['p']).buffer(0)) for b in OSMD['buildings'] if len(b['p']) >= 3 and Polygon(b['p']).buffer(0).intersects(box(*BB))])
BLD = U([GBLD, OBLD])

def gp_road(bb):
    B = box(*bb); acc = None
    for i, g in gp_layer('road_poly', bb):
        q = g.intersection(B)
        if q.is_empty: continue
        acc = q if acc is None else acc.symmetric_difference(q)
    return P(acc) if acc is not None else EMPTY

ROADS = BASE['roads']
def road(name, first):
    for r in ROADS:
        if r['name'] == name and math.hypot(r['pts'][0][0] - first[0], r['pts'][0][1] - first[1]) < 1.0:
            return r
    raise KeyError((name, first))

def cline(r):
    return LineString(r['pts'])

def kerb_off(r, side):
    return max(r['rightAt'] if side > 0 else r['leftAt'])

print('W area %.0f, frozen %d, pits %d' % (W.area, len(frozen), len(PITS)))

# ============================================================================================================ SPEC
# evidence ids: gp:<Layer>#<index> (BPDA groundplan polygon = list index), mly:<Mapillary image id>, osm:<way name @ first
# node>, ortho:2023 (BPDA 2023 orthophoto, measured on scratch crops), lidar:<crown id> (LiDAR tree crown of the west
# campus tree pass), greenery:<check> (a tree the greenery module found standing on this paving)
FORSYTH = road('Forsyth Street', (-90, 84.5)); FORSYTH_N = road('Forsyth Street', (-111.8, 23.3))
LEON = road('Leon Street', (-141, 141.5)); LEON_S = road('Leon Street', (-159.7, 345.5))
GREENLEAF = road('Greenleaf Street', (-66.5, 147.8)); PARKER = road('Parker Street', (-502, 602.8))
RUG1 = road('Ruggles Street', (-343.3, 327.8)); RUG2 = road('Ruggles Street', (-215.1, 394.4)); RUG0 = road('Ruggles Street', (-367.1, 315.5))
FIELD = road('Field Street', (-209.2, 237.2)); TAVERN = road('Tavern Way', (-319.5, 340.1))
WSW = road('World Series Way', (-76, 122.6)); CENT = road(None, (-52.1, 218.6)); LOT = road(None, (8.1, 148.8))
GARAGE = road(None, (-160.9, 356.5)); BULGE = road(None, (-147.3, 186.2))

MLY_FORSYTH = ['mly:2207500543978511', 'mly:1165449519558135', 'mly:1150916877872832', 'osm:Forsyth St sidewalks surface=concrete']
SIDES = [
    # Forsyth St: poured concrete sidewalks with score joints and square kerbside tree pits, both sides
    dict(id='forsyth-w', r=FORSYTH, side=1, s=(0, 203), mat='conc', maxW=4.0, free='bed', ev=MLY_FORSYTH + ['ortho:2023', 'gp:Sidewalk#4048', 'gp:Sidewalk#3872', 'gp:Sidewalk#3838', 'gp:Sidewalk#3795']),
    dict(id='forsyth-e', r=FORSYTH, side=-1, s=(0, 210), mat='conc', maxW=4.2, free='keep', ev=MLY_FORSYTH + ['ortho:2023']),
    # the Huntington Ave brick sidewalk wraps round both Forsyth St corners (ortho 2023: red brick, r-b +20..+40, along the
    # kerb for s 10-21 west / s 6-12 east of the Forsyth St north segment), concrete beyond
    dict(id='forsyth-n-w', r=FORSYTH_N, side=1, s=(8, 65), mat=[(8, 22, 'brick'), (22, 65, 'conc')], maxW=4.0, free='bed', ev=MLY_FORSYTH + ['ortho:2023']),
    dict(id='forsyth-n-e', r=FORSYTH_N, side=-1, s=(8, 65), mat=[(8, 13, 'brick'), (13, 65, 'conc')], maxW=4.0, free='bed', ev=MLY_FORSYTH + ['ortho:2023']),
    # Leon St: red brick west side (running bond, granite kerb), concrete east side with tree pits, brick east side south of
    # the Centennial drive
    dict(id='leon-w', r=LEON, side=1, s=(0, 206), mat='brick', maxW=3.8, free='grass', ev=['mly:1173626988975531', 'mly:2540190233139770', 'ortho:2023', 'gp:Sidewalk#3819', 'gp:Sidewalk#4567']),
    dict(id='leon-e', r=LEON, side=-1, s=(0, 206), mat=[(0, 140, 'conc'), (140, 206, 'brick')], maxW=3.4, free='bed', ev=['mly:2540190233139770', 'osm:Leon St east sidewalk surface=concrete', 'ortho:2023', 'gp:Sidewalk#4048']),
    dict(id='leon-s-w', r=LEON_S, side=1, s=(0, 73), mat='brick', maxW=3.8, free='grass', ev=['osm:Leon St west sidewalk surface=paving_stones', 'ortho:2023']),
    dict(id='leon-s-e', r=LEON_S, side=-1, s=(0, 73), mat='brick', maxW=3.4, free='grass', ev=['osm:Leon St east sidewalk surface=paving_stones', 'ortho:2023']),
    # Greenleaf St: concrete both sides (~2.1 m)
    dict(id='greenleaf-n', r=GREENLEAF, side=1, s=(0, 80), mat='conc', maxW=3.0, free='bed', ev=['osm:Greenleaf St sidewalk surface=concrete', 'ortho:2023', 'gp:Sidewalk#4048']),
    dict(id='greenleaf-s', r=GREENLEAF, side=-1, s=(0, 80), mat='conc', maxW=3.0, free='bed', ev=['osm:Greenleaf St sidewalk surface=concrete', 'ortho:2023', 'gp:Sidewalk#4048']),
    # Parker St east side (West Village): concrete with kerbside tree pits
    dict(id='parker-e', r=PARKER, side=1, s=(400, 548), mat='conc', maxW=4.5, free='grass', ev=['osm:Parker St east sidewalk surface=concrete', 'ortho:2023']),
    # Ruggles St north side: ~2.2 m concrete sidewalk, lawn strip with trees behind it
    dict(id='ruggles-n1', r=RUG1, side=-1, s=(0, 145), mat='conc', maxW=3.0, free='grass', ev=['mly:1159485316686609', 'osm:Ruggles St sidewalk surface=concrete', 'ortho:2023']),
    dict(id='ruggles-n2', r=RUG2, side=-1, s=(0, 46), mat='conc', maxW=3.0, free='grass', ev=['ortho:2023']),
    dict(id='ruggles-n0', r=RUG0, side=-1, s=(0, 27), mat='conc', maxW=3.0, free='grass', ev=['ortho:2023']),
    # Field St: brick sidewalks behind vertical granite kerbs, both sides (Mapillary 2026-11-23)
    dict(id='field-s', r=FIELD, side=1, s=(0, 63), mat='brick', maxW=6.0, free='keep', kerbed=True, ev=['mly:1165991885884490', 'mly:4682041575364111', 'ortho:2023']),
    dict(id='field-n', r=FIELD, side=-1, s=(0, 63), mat='brick', maxW=7.5, free='keep', kerbed=True, fill_from=(-201.0, 230.8), ev=['mly:1165991885884490', 'mly:4682041575364111', 'ortho:2023']),
]
# crosswalks painted in the 2023 ortho but missing from OSM (line kerb to kerb across the carriageway)
XWALKS = [
    # ladder rails fitted on the ortho (north rail z = -0.3968 x + 152.967, south rail z = -0.4115 x + 155.922): the
    # crossing is ~3.5 m wide and skewed 8.5 deg off the street normal; p = its centre line
    dict(id='forsyth-z177', p=[[-65.2, 180.79], [-54.6, 176.51]], style='ladder', ev=['ortho:2023 ladder rails fitted, centre z = -0.404 x + 154.44']),
    # continental bars z 254.4-257.1 at mid-street, red warning pads at both ends z 254.7-256.3
    dict(id='leon-z254', p=[[-161.0, 255.08], [-149.0, 255.85]], style='continental', ev=['ortho:2023 bars z 254.4-257.1, red pads z 254.7-256.3', 'mly:1173626988975531']),
]
# curb ramps the photos / ortho place elsewhere than the crossing line's kerb hit (at: that kerb hit; to: the real ramp
# centre on the same kerb; w: ramp width)
RAMP_FIX = [
    # Forsyth St z 128, east end: the warning pad sits ~1 m north of the BPRD street tree's pit (2026 pano), not
    # across it; the 1.6 m ramp's south flare ends clear of the pit
    dict(at=(-69.2, 127.64), to=(-69.64, 126.52), w=1.6, ev=['mly:1682221990236289', 'mly:755327085125075', 'ortho:2023']),
    # Forsyth St z 177, east end: 1.6 m ramp in the north part of the crossing (ortho: no pole there; the game's lamp
    # at -52.41, 176.89 stays 0.15 m clear of the south flare)
    dict(at=(-53.23, 175.94), to=(-53.36, 175.36), w=1.6, ev=['ortho:2023']),
]
ROUNDABOUT = dict(c=(-38.39, 303.17), r=7.73, dome=0.32, ev=['gp:road_poly#136', 'gp:road_poly#360', 'mly:1073443562413748', 'mly:277303387453218'])

# ============================================================================================================ roads
def sidezone(r, side, s0, s1, d1, d0=0.0):
    C = cline(r)
    s0 = max(0.0, s0); s1 = min(C.length, s1)
    if s1 - s0 < 0.5:
        return EMPTY
    return side_zone(substring(C, s0, s1), d0, d1, side)

zones = []
for S in SIDES:
    ko = kerb_off(S['r'], S['side'])
    S['zone'] = P(sidezone(S['r'], S['side'], S['s'][0], S['s'][1], ko + S['maxW'], max(0.0, ko - 1.5)).intersection(W))
    zones.append(S['zone'])

# drive zones (corridor around the drive centreline) and the roundabout
def drivezone(r, half):
    return P(cline(r).buffer(half, cap_style='flat').intersection(W))
def drive_end(r, L, half, at_end=False):
    C = cline(r); a, b = (max(0.0, C.length - L), C.length) if at_end else (0.0, min(C.length, L))
    return P(substring(C, a, b).buffer(half, cap_style='flat').intersection(W))
DZ = dict(
    tavern=drive_end(TAVERN, 80.0, 7.0), cent=drive_end(CENT, 36.0, 6.0, at_end=True), garage=drive_end(GARAGE, 14.0, 6.0),
    bulge=P(box(-161.5, 183.5, -149.0, 219.5).intersection(W)), rb=P(Point(*ROUNDABOUT['c']).buffer(14.0).intersection(W)),
)
road0 = base['road']
# ---- (a) Forsyth St west kerb at Nightingale Hall (z 166-216): the OSM-calibrated kerb sits 0.9-1.1 m inside the
# groundplan sidewalk (gp road_poly / Sidewalk#4048 + pits #3872 #3838 #3795 fall in the game's carriageway)
ZFW = P(sidezone(FORSYTH, 1, 86, 132, 7.5, 3.5).intersection(box(-70, 164, -45, 218)))
fw_cut = P(ZFW.intersection(U([GSW, U([g for _, g in PITS])])).intersection(road0))
fw_cut = desliver(fw_cut, 0.05)
# ---- (b) Leon St west, z 186-216: the service way's ribbon merged the U-shaped drop-off drive (gp:Driveway#31, mouths #30
# #32) with Leon St; the groundplan keeps the brick sidewalk (gp:Sidewalk#3819) along the kerb and a planted island
D30, D31, D32 = GDRV[30], GDRV[31], GDRV[32]
S3819 = dict(GSW_ALL)[3819]
LEONC = P(road0.intersection(sidezone(LEON, 1, 0, 206, kerb_off(LEON, 1) - 0.05)).union(road0.intersection(sidezone(LEON, -1, 0, 206, kerb_off(LEON, -1)))))
bulge_old = P(road0.intersection(DZ['bulge']).difference(LEONC.buffer(0.02)))
bulge_drive = P(U([D30, D31, D32]).intersection(DZ['bulge']).difference(LEONC))
island = P(U([D31, S3819]).convex_hull.difference(D31).difference(S3819.buffer(0.02)).difference(D30).difference(D32).intersection(bulge_old.buffer(0.5)))
island = desliver(island, 0.15)
# ---- (c) roundabout: planted island r 7.73 (gp road_poly hole) with a vertical granite kerb, asphalt to the island
RBC = Point(*ROUNDABOUT['c']); RB_ISLAND = P(RBC.buffer(ROUNDABOUT['r'], quad_segs=16))
# the game's ring: raised concrete annulus + grass disc = the component of raised / green ground around the centre
_rr = P(U([RAISED0, base['grass'], base['path'], base['plaza']]).intersection(RBC.buffer(13.0)))
rb_ring = U([p for p in polys(_rr) if p.intersects(RBC.buffer(7.0))])
ring_zone = P(RBC.buffer(13.0))
road1 = P(road0.difference(bulge_old).union(bulge_drive).union(P(rb_ring.intersection(ring_zone)).difference(RB_ISLAND)).difference(RB_ISLAND))
print('fw_cut %.1f m2, bulge old %.1f drive %.1f island %.1f, rb ring %.1f' % (fw_cut.area, bulge_old.area, bulge_drive.area, island.area, rb_ring.intersection(ring_zone).area))
# ---- (d) Field St: the game's carriageway is ~5 m wide with bare ground beside it; the groundplan road (gp road_poly,
# parking stalls along the kerbs, Mapillary 1165991885884490 / 4682041575364111) runs to the granite kerb of the brick
# sidewalks along the buildings
FZ = U([S_['zone'] for S_ in SIDES if S_['id'].startswith('field')])
GPF = gp_road(tuple(FZ.buffer(3).bounds))
field_add = desliver(P(GPF.intersection(FZ).difference(BLD).difference(road1)), 0.1)
road1 = P(road1.union(field_add))
print('field st road widened by %.1f m2' % field_add.area)

# ============================================================================================================ sidewalks
PIT_U = U([g for _, g in PITS])
ITEMS = []                       # per street side / drive / ramp records (report + data file)
pave = {'brick': EMPTY, 'conc': EMPTY}
yard_new = EMPTY; grass_new = EMPTY; keep_raised = EMPTY
claimed = EMPTY                  # area already assigned by an earlier side (priority = SIDES order)

def width_stats(r, side, s0, s1, geom, road_g):
    """median / p10 / p90 paved width from the kerb (first exit of geom along the outward normal), every 4 m"""
    C = cline(r); ws = []
    for s in range(int(s0) + 2, int(min(s1, C.length)) - 1, 4):
        p = C.interpolate(s); (tx, tz), (nx, nz) = seg_normal(C, s)
        nx *= side; nz *= side
        t = 0.0; k = None
        while t < 16:
            t += 0.05
            q = Point(p.x + nx * t, p.y + nz * t)
            if not W.contains(q): break
            if k is None:
                if not road_g.contains(q): k = t
            elif not geom.contains(q):
                ws.append(round(t - k, 2)); break
    if not ws: return None
    ws.sort(); n = len(ws)
    return dict(n=n, med=ws[n // 2], p10=ws[n // 10], p90=ws[(9 * n) // 10])

from shapely.prepared import prep as _prep
_GSWp = _prep(GSW)
def gp_width_band(S, road_g, step=2.0):
    """Where the game's kerb stands outside the groundplan kerb (the game carriageway is wider than the gp road on that
    side, e.g. Ruggles St north +0.9 m, Greenleaf St north +0.6 m) and the kerb cannot move (parked cars follow the
    game's own kerb line), keep the groundplan sidewalk WIDTH from the game's kerb: band [kerb, kerb + gp width].
    Otherwise the gp back edge alone would leave a 1.2-1.5 m sidewalk."""
    r = S['r']; C = cline(r); side = S['side']; Rp = _prep(road_g)
    smp = []
    s = S['s'][0] + 0.5
    while s < min(S['s'][1], C.length) - 0.5:
        p = C.interpolate(s); _, (nx, nz) = seg_normal(C, s); nx *= side; nz *= side
        kl = gk = gb = None
        for i in range(0, int((kerb_off(r, side) + S['maxW']) / 0.05) + 1):
            d = i * 0.05; q = Point(p.x + nx * d, p.y + nz * d)
            if kl is None and not Rp.contains(q): kl = d
            inG = _GSWp.contains(q)
            if inG and gk is None: gk = d
            if gk is not None and gb is None and not inG and d > gk + 0.3: gb = d
            if kl is not None and gb is not None: break
        w = (gb - gk) if (kl is not None and gk is not None and gb is not None and gk < kl - 0.2) else None
        smp.append((p, (nx, nz), kl, None if w is None else min(w, S['maxW'])))
        s += step
    quads = []
    for (p0, n0, k0, w0), (p1, n1, k1, w1) in zip(smp, smp[1:]):
        if w0 is None or w1 is None: continue
        a = (p0.x + n0[0] * (k0 - 0.1), p0.y + n0[1] * (k0 - 0.1)); b = (p1.x + n1[0] * (k1 - 0.1), p1.y + n1[1] * (k1 - 0.1))
        c = (p1.x + n1[0] * (k1 + w1), p1.y + n1[1] * (k1 + w1)); d = (p0.x + n0[0] * (k0 + w0), p0.y + n0[1] * (k0 + w0))
        q = Polygon([a, b, c, d]).buffer(0)
        if not q.is_empty: quads.append(q)
    return P(U(quads).buffer(0.05, join_style='mitre').buffer(-0.05, join_style='mitre')) if quads else EMPTY

# the strip between the new (groundplan) sidewalk and the old ribbon's back edge ('free') is planting on most streets, but
# in places the 2023 ortho shows paving there: 0.5 m cells whose ortho colour is concrete (bright, neutral) - or red brick
# on brick sides - stay paving (colours read as numbers only; the ortho is reference, never a texture)
sys.path.insert(0, os.path.join(AREA, 'tools/p2m'))
import aerial
from shapely.prepared import prep as _prep2
def ortho_paving(free, brick_side, S):
    """free strip cut in 6 m slices along the street; a slice piece stays paving when the ortho shows paving over most of
    it (>= 45 % of its 0.5 m cells concrete-like, or red-brick-like on brick sides, and < 45 % planting-like)"""
    if free.is_empty or free.area < 1.0: return EMPTY
    x0, z0, x1, z1 = free.bounds; res = 0.1
    img = aerial.crop(x0, z0, x1 + 0.5, z1 + 0.5, res).astype(float)
    def cls(x, z):
        u, v = int((x - x0) / res), int((z - z0) / res)
        b_, g_, r_ = img[max(0, v - 2):v + 3, max(0, u - 2):u + 3].reshape(-1, 3).mean(0); mean = (r_ + g_ + b_) / 3
        if mean >= 185 and abs(r_ - b_) < 18: return 'pave'
        if brick_side and (r_ - b_) >= 22 and mean >= 140 and g_ < r_ - 10: return 'pave'
        if mean < 95: return 'dark'
        return 'plant'
    keep = []
    C = cline(S['r']); s0, s1 = S['s'][0], min(S['s'][1], C.length)
    s = s0
    while s < s1:
        sl = sidezone(S['r'], S['side'], s, min(s1, s + 6.0), 60, 0)
        for pc in polys(P(free.intersection(sl))):
            if pc.area < 0.75: continue
            FP = _prep2(pc); n = {'pave': 0, 'plant': 0, 'dark': 0}
            bx0, bz0, bx1, bz1 = pc.bounds
            for z in np.arange(bz0 + 0.25, bz1, 0.5):
                for x in np.arange(bx0 + 0.25, bx1, 0.5):
                    if FP.contains(Point(x, z)): n[cls(x, z)] += 1
            tot = sum(n.values())
            if tot and n['pave'] >= 0.45 * tot and n['plant'] < 0.45 * tot: keep.append(pc)
        s += 6.0
    return P(U(keep)) if keep else EMPTY

GP_BAND = {}; ORTHO_PAVED = {}; NEIGH_PAVED = {}
for S in SIDES:
    corr = P(S['zone'].difference(road1))
    if S.get('kerbed'):       # Field St: brick from the (groundplan) kerb to the building face
        # 3 m from the groundplan road, and on across bare ground (no baseline surface at all: the game showed its grey
        # base there) up to the building face, e.g. the 4-5 m strip in front of the Willis Hall wing (ortho: paved). The
        # game's buildings stand on the OSM footprints (the groundplan footprint of the wing is 1.2-2 m deeper)
        bare = P(corr.difference(U([base[k] for k in KEYS])))
        if S.get('fill_from'):  # only along the building frontage (Willis Hall wing from its SW corner on)
            s_ff = cline(S['r']).project(Point(S['fill_from']))
            bare = P(bare.intersection(sidezone(S['r'], S['side'], s_ff, S['s'][1], 40)))
        tgt = P(U([corr.intersection(GPF.buffer(3.0, join_style='mitre')).difference(BLD),
                   bare.difference(OBLD)]))
    else:
        band = gp_width_band(S, road1)
        GP_BAND[S['id']] = round(band.intersection(corr).area, 1)
        tgt = P(corr.intersection(U([GSW, road1.buffer(0.9, join_style='mitre'), band])).difference(BLD))
    tgt = P(tgt.buffer(0.45, join_style='mitre').buffer(-0.45, join_style='mitre').intersection(corr).difference(OBLD if S.get('kerbed') else BLD))  # close gaps between the kerb band and the gp polygon
    tgt = desliver(tgt, 0.08)
    pits = P(PIT_U.intersection(corr.buffer(0.3)).intersection(road1.buffer(3.2)).difference(road1))
    tgt = P(tgt.union(pits).difference(claimed))
    pits = P(pits.difference(claimed))
    free = P(corr.intersection(RAISED0).difference(tgt).difference(BLD).difference(claimed))
    thin = P(free.difference(desliver(free, 0.22)))          # strips < ~0.45 m wide stay paving
    tgt = P(tgt.union(thin.intersection(tgt.buffer(0.5)))); free = P(free.difference(thin))
    if not S.get('kerbed'):
        mats_ = S['mat'] if isinstance(S['mat'], list) else [(0, 0, S['mat'])]
        op = ortho_paving(free, any(m_ == 'brick' for _, _, m_ in mats_), S)
        ORTHO_PAVED[S['id']] = round(op.area, 1)
        tgt = P(tgt.union(op)); free = P(free.difference(op))
        # a planting strip must not end up as a lone band between the new sidewalk and the old paving beyond the change
        # mask: free pieces with a deep old paved area beyond this side's zone (e.g. the Greenleaf St garden frontage, drawn
        # as paving) stay paving (kept raised, same surface as beyond); against facades, lawn or beds they become planting
        kp = []
        for pc in polys(free):
            ring = P(pc.buffer(2.0, join_style='mitre').difference(S['zone']).difference(road1).difference(BLD))
            if ring.is_empty: continue
            pav = ring.intersection(U([base['sidewalk'], base['sidewalkConc'], base['plaza'], base['path']])).area
            veg = ring.intersection(U([base['grass'], base['yard']])).area
            # 'lone band': at least 1.2 m (mean depth over the strip length) of old paving beyond it, more paving than planting
            if pav > veg and pav / max(1.0, pc.length / 2) >= 1.2: kp.append(pc)
        if kp:
            kp = P(U(kp)); NEIGH_PAVED[S['id']] = round(kp.area, 1)
            keep_raised = P(keep_raised.union(kp)); free = P(free.difference(kp))
    # material per s-range
    mats = S['mat'] if isinstance(S['mat'], list) else [(S['s'][0], S['s'][1], S['mat'])]
    # the groundplan tree pits are paved over: the street trees, their pits and the empty planting sites are the greenery
    # module's, drawn on the paving and centred on each trunk; a groundplan pit drawn here as well showed as a second,
    # offset pit (the inventory trunks stand 0.5-2 m from the groundplan pits, e.g. all along Parker St E). Their
    # positions stay in the side's item (pit_xz) for snapping trees to them.
    for (a, b, m) in mats:
        part = P(tgt.intersection(sidezone(S['r'], S['side'], a, b, 40)))
        pave[m] = P(pave[m].union(part))
    if S['free'] == 'grass': grass_new = P(grass_new.union(free))
    elif S['free'] == 'bed': yard_new = P(yard_new.union(free))
    elif S['free'] == 'keep': keep_raised = P(keep_raised.union(free))
    claimed = P(claimed.union(tgt).union(free))
    old_w = width_stats(S['r'], S['side'], S['s'][0], S['s'][1], P(RAISED0.difference(BLD)), road0)
    new_w = width_stats(S['r'], S['side'], S['s'][0], S['s'][1], tgt, road1)
    ITEMS.append(dict(kind='side', id=S['id'], street=S['r']['name'], side='R' if S['side'] > 0 else 'L', s=list(S['s']), mat=S['mat'],
                      width_before=old_w, width_after=new_w, pits=len(list(polys(pits))), pit_xz=[[round(pc.centroid.x, 2), round(pc.centroid.y, 2)] for pc in polys(pits) if pc.area > 0.3], free=S['free'], free_m2=round(free.area, 1),
                      ortho_paved_m2=ORTHO_PAVED.get(S['id'], 0), kept_paved_m2=NEIGH_PAVED.get(S['id'], 0), gp_band_m2=GP_BAND.get(S['id'], 0), ev=S['ev']))
    print('%-12s tgt %6.1f pits %2d free %6.1f (%s)  w before %s after %s' % (S['id'], tgt.area, len(list(polys(pits))), free.area, S['free'], old_w and old_w['med'], new_w and new_w['med']))

# Field St west end: bare ground the game left beside the carriageway, north of the street end, is asphalt in the ortho
# (street end / turnaround): road level, the brick sidewalk's kerb runs along it
field_bare = P(FZ.difference(U([road1, pave['brick'], pave['conc'], yard_new, grass_new, keep_raised, claimed, U([base[k] for k in KEYS])])).difference(OBLD))
field_bare = desliver(field_bare, 0.3)
if not field_bare.is_empty:
    road1 = P(road1.union(field_bare))
print('field st bare ground -> asphalt %.1f m2' % field_bare.area)
# Field St north: the planting bed along the building's south facade (ortho 2023: mulch bed with a half-round east end
# round the trees of LiDAR crowns 19588 19612 19619 19634; Mapillary 4682041575364111: tree beside the facade, brick walk
# along the kerb). It runs from the facade to 1.5 m behind the game's kerb (the groundplan kerb stands ~1.3 m further
# south, but the carriageway follows the OSM centreline, so the walk keeps 1.5 m): mulch at lawn height ('dirt') inside
# a granite edge (the outline pass), so the greenery module plants the four trees in it
FIELD_BED = dict(a=(-198.0, 232.0), b=(-167.0, 216.0), walk=1.5, r=1.3, ev=['ortho:2023 mulch bed', 'lidar:19588', 'lidar:19612', 'lidar:19619', 'lidar:19634', 'mly:4682041575364111'])
_CF = cline(FIELD)
_fb = P(sidezone(FIELD, -1, _CF.project(Point(FIELD_BED['a'])), _CF.project(Point(FIELD_BED['b'])), 12.0).difference(road1.buffer(FIELD_BED['walk'], join_style='mitre')))
_fb = P(_fb.buffer(-FIELD_BED['r']).buffer(FIELD_BED['r']))                 # rounded bed ends
field_bed = desliver(P(_fb.intersection(U([pave['brick'], keep_raised])).difference(OBLD)), 0.3)
pave['brick'] = P(pave['brick'].difference(field_bed)); keep_raised = P(keep_raised.difference(field_bed))
dirt_new = field_bed
ITEMS.append(dict(kind='bed', id='field-n-bed', street='Field Street', surface='mulch bed (dirt layer, lawn height), granite edge', area=round(field_bed.area, 1), ev=FIELD_BED['ev']))
print('field st north bed %.1f m2' % field_bed.area)
for _it in ITEMS:                 # the north side's paved width is now the walk in front of the bed
    if _it.get('kind') == 'side' and _it.get('id') == 'field-n':
        _S = next(S_ for S_ in SIDES if S_['id'] == 'field-n')
        _it['width_after'] = width_stats(_S['r'], _S['side'], _S['s'][0], _S['s'][1], P(U([pave['brick'], keep_raised]).intersection(_S['zone'])), road1)
        _it['bed_m2'] = round(field_bed.area, 1)
        print('  field-n paved width after the bed: %s' % (_it['width_after'] and _it['width_after']['med']))

# bulge: Leon west sidewalk strip + planted island (bed at sidewalk height, granite-edged)
pave['brick'] = P(pave['brick'].union(P(S3819.intersection(bulge_old.buffer(0.3)).difference(road1))))
yard_new = P(yard_new.union(island))
bulge_rest = P(bulge_old.difference(road1).difference(island).difference(pave['brick']).difference(BLD))
bulge_rest = desliver(bulge_rest, 0.05)
pave['brick'] = P(pave['brick'].union(bulge_rest))
print('bulge remainder -> brick %.1f m2' % bulge_rest.area)
print('gp-width bands (game kerb outside the gp kerb):', {k: v for k, v in GP_BAND.items() if v > 0.5})
print('free strip kept as paving (ortho colour):', {k: v for k, v in ORTHO_PAVED.items() if v > 0})
print('free strip kept as paving (paving beyond the mask):', NEIGH_PAVED)

def dbg_dump(extra=None):
    if not DBG: return
    d = {'road': road1.wkt, 'brick': pave['brick'].wkt, 'conc': pave['conc'].wkt, 'yard': yard_new.wkt, 'grass': grass_new.wkt,
         'keep': keep_raised.wkt, 'raised0': RAISED0.wkt, 'island': RB_ISLAND.wkt}
    if extra: d.update({k: v.wkt for k, v in extra.items()})
    json.dump(d, open(DBG, 'w'))

# ============================================================================================================ drives
solids = []                       # {m, g (shapely), pl: (a,b,c) | dome: (cx,cz,R,y0,y1,flat), y: const}
def add_solid(m, g, pl=None, y=None, dome=None, tag=''):
    g = P(g)
    if g.is_empty: return EMPTY
    solids.append(dict(m=m, g=g, pl=pl, y=y, dome=dome, tag=tag))
    return g
def plane3(A, B, C):
    """plane y = a x + b z + c through 3 points (x, z, y)"""
    (x1, z1, y1), (x2, z2, y2), (x3, z3, y3) = A, B, C
    M = [[x1, z1, 1], [x2, z2, 1], [x3, z3, 1]]
    import numpy as np
    a, b, c = np.linalg.solve(np.array(M, float), np.array([y1, y2, y3], float))
    return (float(a), float(b), float(c))

# Tavern Way: brick-paved drive at road level with granite edging (~10 cm reveal), lawn behind (Mapillary 2026)
tav_car = P(road1.intersection(DZ['tavern']).difference(sidezone(RUG1, -1, 0, 145, kerb_off(RUG1, -1) + 0.02).buffer(0.0)).difference(road1.intersection(sidezone(RUG1, 1, 0, 145, 20))))
tav_car = P(tav_car.intersection(cline(TAVERN).buffer(4.0, cap_style='flat')))
edge_tav = P(tav_car.buffer(0.15, join_style='mitre').difference(tav_car).difference(road1).difference(BLD).intersection(DZ['tavern']).difference(sidezone(RUG1, -1, 0, 145, kerb_off(RUG1, -1) + 3.5)))
road1 = P(road1.difference(tav_car))
add_solid('brick', tav_car, y=Y['road'] + 0.004, tag='tavern-drive')
add_solid('granite', edge_tav, y=Y['road'] + 0.10, tag='tavern-edging')
ITEMS.append(dict(kind='drive', id='tavern-way', street='Tavern Way', surface='brick (running / stack bond)', kerb='granite edging, 10 cm reveal, lawn behind',
                  area=round(tav_car.area, 1), kerb_m=round(edge_tav.area / 0.15, 1), ev=['mly:1159485316686609', 'mly:1637570061242309', 'osm:Tavern Way@(-319.5,340.1)']))
# WV garage drive off Leon St: wide red-brick apron flush with the asphalt, no kerbs (Mapillary 4693180977567359)
gar_car = P(road1.intersection(DZ['garage']).intersection(cline(GARAGE).buffer(4.5, cap_style='flat')).difference(LEONC.buffer(0.02)).difference(road1.intersection(sidezone(LEON_S, -1, 0, 73, 20))))
road1 = P(road1.difference(gar_car))
add_solid('brick', gar_car, y=Y['road'] + 0.004, tag='garage-apron')
ITEMS.append(dict(kind='drive', id='wv-garage-drive', street='(service) WV garage', surface='red brick, flush', kerb='none (flush)', area=round(gar_car.area, 1), ev=['mly:4693180977567359']))
# Centennial drive (Forsyth St -> Leon St): asphalt; vertical granite kerb on the Common (lawn) side at the Leon end.
# The drive / parking lane of the groundplan (gp:Parking#599; ortho: asphalt from the Common's brick ring to the lawn
# with the trees) is ~9.5 m wide where the game's ribbon is 5 m: the strips beside the ribbon on which nothing is drawn
# are asphalt too, so the kerb stands at the lawn
cent_add = P(GPARK[599].intersection(DZ['cent']).difference(road1).difference(BLD).difference(U([pave['brick'], pave['conc'], yard_new, grass_new, keep_raised, dirt_new] + [base[k] for k in KEYS])))
# a trunk of the older tree pass on the edge of the Common's plaza (-116.4, 270.2) keeps 0.6 m clear of the new asphalt
# (its pit below joins the lawn)
cent_add = P(cent_add.difference(Point(-116.4, 270.2).buffer(0.6)))
cent_add = desliver(cent_add, 0.1)
road1 = P(road1.union(cent_add))
print('centennial drive: gp parking strips -> asphalt %.1f m2' % cent_add.area)
cent_line = cline(CENT)
cs0 = cent_line.length - 33.0
cent_kerb_zone = P(side_zone(substring(cent_line, cs0, cent_line.length - 4.0), 0, 8, -1))   # L = south = the Common
cent_edge = P(road1.intersection(DZ['cent']).buffer(0.15, join_style='mitre').difference(road1).difference(BLD).intersection(cent_kerb_zone).difference(RAISED0).difference(U([pave['brick'], pave['conc']])))
cent_edge = desliver(cent_edge, 0.05)
add_solid('granite', cent_edge, y=Y['road'] + 0.15, tag='centennial-kerb')
ITEMS.append(dict(kind='drive', id='centennial-drive', street='(service) Centennial drive', surface='asphalt, to the kerb at the lawn edge (strips the baseline left bare: %.1f m2)' % cent_add.area, kerb='vertical granite 15 cm on the Common side (Leon end)', kerb_m=round(cent_edge.area / 0.15, 1),
                  ev=['mly:1133068806280233', 'mly:1150916877872832', 'gp:Parking#592', 'gp:Parking#556', 'gp:Parking#599', 'ortho:2023']))
# Field St: vertical granite kerbs (raised brick sidewalks from the SIDES above); record
ITEMS.append(dict(kind='drive', id='field-st', street='Field Street', surface='asphalt', kerb='vertical granite 15 cm both sides', ev=['mly:1165991885884490', 'mly:4682041575364111']))
ITEMS.append(dict(kind='drive', id='world-series-way', street='World Series Way', surface='asphalt, brick margins (unchanged)', kerb='none: flush shared drive between planters (kept)', ev=['mly:2207500543978511', 'gp:Parking#615', 'gp:Parking#649', 'gp:Parking#650']))
ITEMS.append(dict(kind='drive', id='leon-udrive', street='Leon Street west (drop-off loop)', surface='asphalt loop at road level, planted island, brick sidewalk restored along the kerb',
                  kerb='vertical granite along Leon St', area=round(bulge_drive.area, 1), ev=['gp:Driveway#30', 'gp:Driveway#31', 'gp:Driveway#32', 'gp:Sidewalk#3819', 'ortho:2023']))

# roundabout island: domed lawn behind a vertical granite kerb
R_ = ROUNDABOUT['r']
add_solid('grass', RB_ISLAND, dome=(ROUNDABOUT['c'][0], ROUNDABOUT['c'][1], R_, SW, SW + ROUNDABOUT['dome'], 0.35), tag='roundabout-island')
ITEMS.append(dict(kind='island', id='forsyth-roundabout', street='Forsyth St roundabout', surface='domed lawn (+0.32 m)', kerb='vertical granite 15 cm, no truck apron', r=R_, ev=ROUNDABOUT['ev']))

PAVE = lambda: U([pave['brick'], pave['conc']])

# ============================================================================================================ ramps
def kerb_frame(K, toward=None):
    """unit kerb tangent t and outward normal n (road -> sidewalk) at a kerb point K on road1's boundary"""
    # on the nearest boundary ring only (a MultiLineString's project / interpolate run across ring ends), wrapping round
    # the ring's start vertex
    bnd = road1.boundary
    ring = min(list(bnd.geoms) if hasattr(bnd, 'geoms') else [bnd], key=lambda r_: r_.distance(Point(K)))
    Lr = ring.length; s = ring.project(Point(K))
    at = (lambda u: ring.interpolate(u % Lr)) if ring.is_ring else (lambda u: ring.interpolate(min(max(u, 0.0), Lr)))
    a = at(s - 0.6); b = at(s + 0.6)
    tx, tz = b.x - a.x, b.y - a.y; L = math.hypot(tx, tz) or 1; tx /= L; tz /= L
    nx, nz = -tz, tx
    if road1.contains(Point(K[0] + nx * 0.3, K[1] + nz * 0.3)): nx, nz = -nx, -nz
    return (tx, tz), (nx, nz)

def first_exit(p, n, G, t0=0.0, tmax=8.0, step=0.05):
    t = t0
    while t < tmax:
        t += step
        if not G.contains(Point(p[0] + n[0] * t, p[1] + n[1] * t)): return t
    return tmax

def rect(K, t, n, u0, u1, d0, d1):
    return Polygon([(K[0] + t[0] * u + n[0] * d, K[1] + t[1] * u + n[1] * d) for u, d in ((u0, d0), (u1, d0), (u1, d1), (u0, d1))])

def pt(K, t, n, u, d):
    return (K[0] + t[0] * u + n[0] * d, K[1] + t[1] * u + n[1] * d)

# crosswalk lines: baseline OSM crossings in the region + the ortho additions
xlines = [(None, c['p'], None) for c in BASE['crossings']] + [(x['id'], x['p'], x) for x in XWALKS]
RAMPS = []; PADS = []
ramp_taken = EMPTY
for xid, pl, xw in xlines:
    L = LineString(pl)
    if not L.intersects(W): continue
    # extend both ends by 3 m so the line reaches the kerbs
    (x0, z0), (x1, z1) = pl[0], pl[-1]
    d0 = math.hypot(pl[1][0] - x0, pl[1][1] - z0) or 1; d1 = math.hypot(x1 - pl[-2][0], z1 - pl[-2][1]) or 1
    ext = [(x0 - (pl[1][0] - x0) / d0 * 3, z0 - (pl[1][1] - z0) / d0 * 3)] + [tuple(q) for q in pl] + [(x1 + (x1 - pl[-2][0]) / d1 * 3, z1 + (z1 - pl[-2][1]) / d1 * 3)]
    Lx = LineString(ext)
    inter = Lx.intersection(road1)
    segs = [g for g in (inter.geoms if hasattr(inter, 'geoms') else [inter]) if g.geom_type == 'LineString' and g.length > 2.5]
    if not segs: continue
    # which street does it cross (for the crosswalk width / style)
    mid = segs[0].interpolate(0.5, normalized=True)
    near = min(ROADS, key=lambda r: cline(r).distance(mid))
    if near['t'] == 'service' and (near['W'] or 5) < 6: continue
    hunt = near['name'] == 'Huntington Avenue'
    major = bool(near.get('major')) or (near.get('cw') or 0) >= 10
    style = (xw or {}).get('style') or ('hunt' if hunt else 'ladder' if major else 'continental')
    CW = 4.0 if style == 'hunt' else 3.6 if style == 'ladder' else 3.0
    w = min(CW - 0.6, 3.0)
    for sg in segs:
        for K in (sg.coords[0], sg.coords[-1]):
            K = (float(K[0]), float(K[1]))
            fx = next((f for f in RAMP_FIX if math.hypot(K[0] - f['at'][0], K[1] - f['at'][1]) < 1.5), None)
            wr = w
            if fx:                # the real ramp position on the same kerb ring
                bnd = road1.boundary
                ring_ = min(list(bnd.geoms) if hasattr(bnd, 'geoms') else [bnd], key=lambda r_: r_.distance(Point(K)))
                q_ = ring_.interpolate(ring_.project(Point(fx['to'])))
                K = (float(q_.x), float(q_.y)); wr = fx['w']
            if not W.buffer(-1.0).contains(Point(K)): continue
            if ramp_taken.distance(Point(K)) < 1.0: continue
            t, n = kerb_frame(K)
            RAISED = P(U([PAVE(), RAISED0.difference(road1).difference(claimed), keep_raised]).difference(BLD))
            probe = Point(K[0] + n[0] * 0.6, K[1] + n[1] * 0.6)
            if not RAISED.contains(probe): continue
            # dual-carriageway reservations (narrow raised medians) get no ramp: need 1.2 m of paving behind the kerb
            D = first_exit(K, n, RAISED, 0.1, 8.0)
            if D < 1.2: continue
            # run: 1.5 m (1:13.6) where the sidewalk allows a 0.9 m landing, else 1.35 m (1:12.3), else the whole depth
            run = 1.5 if D >= 2.4 else (1.35 if D >= 1.35 else D)
            fl = (SW - LIP) / 0.10
            Rr = rect(K, t, n, -wr / 2, wr / 2, -0.05, run)
            F1 = Polygon([pt(K, t, n, -wr / 2, -0.05), pt(K, t, n, -wr / 2, run), pt(K, t, n, -wr / 2 - fl, -0.05)])
            F2 = Polygon([pt(K, t, n, wr / 2, -0.05), pt(K, t, n, wr / 2, run), pt(K, t, n, wr / 2 + fl, -0.05)])
            rz = P(Rr.intersection(RAISED)); f1 = P(F1.intersection(RAISED).difference(rz)); f2 = P(F2.intersection(RAISED).difference(rz))
            k = (SW - LIP) / run
            plR = (k * n[0], k * n[1], LIP - k * (K[0] * n[0] + K[1] * n[1]))
            A1 = pt(K, t, n, -wr / 2, 0); B1 = pt(K, t, n, -wr / 2, run); C1 = pt(K, t, n, -wr / 2 - fl, 0)
            A2 = pt(K, t, n, wr / 2, 0); B2 = pt(K, t, n, wr / 2, run); C2 = pt(K, t, n, wr / 2 + fl, 0)
            pl1 = plane3((A1[0], A1[1], LIP), (B1[0], B1[1], SW), (C1[0], C1[1], SW))
            pl2 = plane3((A2[0], A2[1], LIP), (B2[0], B2[1], SW), (C2[0], C2[1], SW))
            # surface material = whatever paving it is cut from (concrete ramps in brick sidewalks, as on Leon St west)
            mat = 'conc'
            ramp_all = U([rz, f1, f2])
            add_solid(mat, rz, pl=plR, tag='ramp'); add_solid(mat, f1, pl=pl1, tag='flare'); add_solid(mat, f2, pl=pl2, tag='flare')
            ramp_taken = P(ramp_taken.union(ramp_all))
            # detectable warning pad: 0.61 m deep at the foot of the ramp, behind the granite kerb top
            padq = None
            for shrink in (0.0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.9):   # narrower / shifted pad where the ramp is clipped
                for d0p in (0.25, 0.3, 0.4, 0.5):
                    for sh in (0.0, 0.2, -0.2, 0.4, -0.4):
                        hw_ = wr / 2 - 0.05 - shrink
                        qq = [pt(K, t, n, u + sh, d) for u, d in ((-hw_, d0p), (hw_, d0p), (hw_, d0p + 0.61), (-hw_, d0p + 0.61))]
                        if all(rz.buffer(0.03).contains(Point(q)) for q in qq): padq = qq; break
                    if padq: break
                if padq: break
            if padq is None:
                miss = P(Rr.difference(rz)); pits_near = P(yard_new.intersection(Rr.buffer(0.3)))
                print('  ramp without pad (no room):', K, 'run', run, 'D', D, 'ramp rect missing %.2f m2 at %s, pits/beds touching %.2f m2' % (miss.area, miss.representative_point().coords[0] if not miss.is_empty else None, pits_near.area))
            if padq is not None:
                col = 'red' if hunt else 'yellow'
                PADS.append(dict(q=[[round(q[0], 3), round(plR[0] * q[0] + plR[1] * q[1] + plR[2] + 0.006, 3), round(q[1], 3)] for q in padq], c=col))
            RAMPS.append(dict(kind='ramp', id=xid or ('osm@%.1f,%.1f' % tuple(pl[0])), street=near['name'], k=[round(K[0], 2), round(K[1], 2)], n=[round(n[0], 3), round(n[1], 3)],
                              w=round(wr, 2), run=round(run, 2), depth=round(D, 2), slope='1:%.1f' % (run / (SW - LIP)), pad=(PADS[-1]['c'] if padq is not None else None),
                              ev=(xw['ev'] if xw else ['osm:footway=crossing@(%.1f,%.1f)' % tuple(pl[0])]) + (['mly:2207500543978511'] if abs(K[1] - 129) < 6 and K[0] > -80 else []) + (fx['ev'] if fx else [])))
print('ramps %d pads %d' % (len(RAMPS), len(PADS)))
if '--ramps' in sys.argv:
    for r in RAMPS: print('  ramp', r['street'][:12], r['k'], 'w', r['w'], 'run', r['run'], 'D', r['depth'], r['slope'], r['pad'], r['id'][:24])

# ============================================================================================================ aprons
# drive mouths across a street sidewalk: the sidewalk material continues across the mouth at lip height (2 cm over the
# gutter; 4 cm at the two Forsyth St aprons, whose mouths lie over another module's core-campus brick fill at y 0.045,
# so the apron stays 1.5 cm above it) and both sidewalk ends slope down to it over 1.2 m (1:11); the kerb is laid flush as a lip across the mouth
APRONS_SPEC = [
    dict(id='wsw@forsyth', street=FORSYTH, side=-1, at=(-76, 122.6), drive=WSW, mat='conc', lip=0.04, ev=['mly:2207500543978511', 'gp:Parking#615']),
    dict(id='lot@forsyth', street=FORSYTH, side=-1, at=(-59.4, 169.7), drive=LOT, mat='conc', flush=True, lip=0.04, ev=['mly:1165449519558135']),
    dict(id='centennial@forsyth', street=FORSYTH, side=1, at=(-52.1, 218.6), drive=CENT, mat='conc', ev=['mly:1150916877872832', 'gp:Parking#592']),
    dict(id='centennial@leon', street=LEON, side=-1, at=(-152.8, 271.7), drive=CENT, mat='conc', ev=['mly:1133068806280233', 'gp:Parking#556']),
    dict(id='udrive-n@leon', street=LEON, side=1, at=(-151.6, 191.0), drive=None, mat='brick', maxd=3.0, flush=True, ev=['gp:Driveway#32', 'ortho:2023']),
    dict(id='udrive-s@leon', street=LEON, side=1, at=(-152.6, 212.6), drive=None, mat='brick', maxd=3.0, flush=True, ev=['gp:Driveway#30', 'ortho:2023']),
    dict(id='garage@leon', street=LEON_S, side=1, at=(-160.9, 356.5), drive=GARAGE, mat='brick', ev=['mly:4693180977567359']),
    dict(id='tavern@ruggles', street=RUG1, side=-1, at=(-319.5, 340.1), drive=TAVERN, mat='conc', ev=['mly:1159485316686609', 'mly:1637570061242309']),
]
APRONS = []
DRIVE_SURF = U([g['g'] for g in solids if g['tag'] in ('tavern-drive', 'garage-apron')])
for A in APRONS_SPEC:
    LIPa = Y['road'] + A.get('lip', 0.02)
    C = cline(A['street']); s = C.project(Point(A['at'])); p = C.interpolate(s)
    (tx, tz), (nx, nz) = seg_normal(C, s)
    n = (nx * A['side'], nz * A['side']); t = (tx, tz)
    ko = kerb_off(A['street'], A['side'])                     # street kerb offset (the drawn ribbon)
    # the mouth: drive surface (asphalt / brick) crossing the sidewalk line beyond the kerb
    K = (p.x + n[0] * ko, p.y + n[1] * ko)
    mouth_src = U([road1, DRIVE_SURF])
    # sidewalk depth beside the mouth (max of both sides) and mouth half-widths along the kerb
    depth = 0.0
    RAISED = P(U([PAVE(), RAISED0.difference(road1).difference(claimed), keep_raised]).difference(BLD))
    def mouth_extent(sgn):
        u = 0.0
        while u < 9.0:
            u += 0.1
            q = Point(K[0] + t[0] * u * sgn + n[0] * 0.6, K[1] + t[1] * u * sgn + n[1] * 0.6)
            if RAISED.contains(q): return u
        return None
    um, up = mouth_extent(-1), mouth_extent(1)
    if um is None or up is None:
        print('apron skipped (no sidewalk both sides)', A['id'], um, up); continue
    for sgn, u in ((-1, um), (1, up)):
        q = (K[0] + t[0] * (u + 1.5) * sgn - n[0] * 1.0, K[1] + t[1] * (u + 1.5) * sgn - n[1] * 1.0)
        e0 = None; dd = 0.0
        while dd < 8.0:
            dd += 0.05
            inside = RAISED.contains(Point(q[0] + n[0] * dd, q[1] + n[1] * dd))
            if e0 is None and inside: e0 = dd
            elif e0 is not None and not inside: break
        if e0 is not None: depth = max(depth, dd - 1.0)
    depth = min(depth, A.get('maxd', 3.2))
    band = P(rect(K, t, n, -um, up, -0.3, depth).intersection(mouth_src).difference(LEONC if A['street'] is LEON else EMPTY))
    band = P(band.difference(road1.intersection(rect(K, t, n, -um - 1, up + 1, -8, -0.02))))   # stay behind the kerb line
    # raised paving left inside the mouth rectangle (where the drive's kerb returns curve in behind the kerb line) goes
    # down to the lip with the apron, so the apron meets the sloped sidewalk ends along straight edges at the same height
    # instead of leaving corners at sidewalk height against the lip (paving only: beds such as the Leon St island stay)
    corner = P(rect(K, t, n, -um, up, -0.3, depth).intersection(RAISED).difference(band).difference(ramp_taken).difference(U([base['yard'], yard_new])))
    fl = 1.2
    T1 = P(rect(K, t, n, -um - fl, -um, -0.3, depth).intersection(RAISED).difference(ramp_taken))
    T2 = P(rect(K, t, n, up, up + fl, -0.3, depth).intersection(RAISED).difference(ramp_taken))
    if A.get('flush'):        # asphalt mouth at road level (ortho / Mapillary): only the sidewalk ends slope down
        band = EMPTY
    road1 = P(road1.difference(band))
    for sd in solids:
        if sd['tag'] in ('tavern-drive', 'garage-apron'): sd['g'] = P(sd['g'].difference(band))
    add_solid(A['mat'], U([band, corner]), y=LIPa, tag='apron')
    # transitions: y rises from the lip at the mouth edge to SW 1.2 m along the kerb
    uA = -um; a = (-(SW - LIPa) / fl) * t[0], (-(SW - LIPa) / fl) * t[1]
    c1 = LIPa - (a[0] * (K[0] + t[0] * uA) + a[1] * (K[1] + t[1] * uA))
    add_solid(A['mat'], T1, pl=(a[0], a[1], c1), tag='apron-trans')
    uB = up; b_ = ((SW - LIPa) / fl * t[0], (SW - LIPa) / fl * t[1])
    c2 = LIPa - (b_[0] * (K[0] + t[0] * uB) + b_[1] * (K[1] + t[1] * uB))
    add_solid(A['mat'], T2, pl=(b_[0], b_[1], c2), tag='apron-trans')
    ramp_taken = P(ramp_taken.union(U([band, corner, T1, T2])))
    APRONS.append(dict(kind='apron', id=A['id'], street=A['street']['name'], k=[round(K[0], 2), round(K[1], 2)], width=round(um + up, 2), depth=round(depth, 2), lip=A.get('lip', 0.02),
                       mat='asphalt (flush mouth, sloped sidewalk ends)' if A.get('flush') else A['mat'], ev=A['ev']))
    print('apron %-20s K (%.1f,%.1f) w %.1f depth %.1f band %.1f m2, corners %.1f m2' % (A['id'], K[0], K[1], um + up, depth, band.area, corner.area))

# ============================================================================================================ tree pits
# street trunks (greenery module: LiDAR / older-pass trees with no pit of their own; the inventory street trees bring
# their own pit or grate) that stand in the rebuilt paving get a 1.2 m square pit, kerb-aligned: flush soil ('yard')
# where the trunk is based at the sidewalk height, recessed mulch ('dirt', granite-edged by the outline pass) where it
# is based at lawn height; a recessed pit against a lawn strip joins the lawn ('grass'). The last two are the
# planting spots of LiDAR crowns the greenery module plants once no paving is within 0.4 m of the trunk (20122: the
# Leon St west bed edge; 19725: the drop-off plaza).
TREE_PITS = [
    # Forsyth St east, Huntington Ave to World Series Way: trunks at the back of the sidewalk (greenery check)
    dict(p=(-98.0, 38.8), y=SW), dict(p=(-94.5, 48.6), y=SW), dict(p=(-90.6, 58.9), y=SW), dict(p=(-88.1, 67.3), y=SW),
    dict(p=(-85.0, 77.3), y=SW), dict(p=(-80.5, 85.2), y=SW), dict(p=(-79.3, 90.4), y=SW), dict(p=(-77.6, 96.0), y=SW),
    # Leon St west, in the brick sidewalk
    dict(p=(-155.8, 231.7), y=SW), dict(p=(-162.6, 315.4), y=SW),
    dict(p=(-151.9, 161.6), y=0.0),
    # older-pass trunks on the rebuilt paving found in the build's tree dump: Forsyth St west (3.4 m behind the kerb),
    # Ruggles St north (0.6 m behind the kerb), the Common's plaza edge by the Centennial drive (joins the lawn)
    dict(p=(-61.0, 224.0), y=SW), dict(p=(-331.9, 327.4), y=SW), dict(p=(-116.4, 270.2), y=0.0),
    # Ruggles St north: trunks on the sidewalk's back edge against the lawn strip (kerb walls >= 0.6 m from them)
    dict(p=(-345.4, 318.5), y=0.0), dict(p=(-339.5, 322.2), y=0.0), dict(p=(-323.4, 330.5), y=0.0), dict(p=(-294.8, 344.8), y=0.0),
    # planting spots: 20122 (crown -150.13, 149.96; trunk 2 m west at the bed edge), 19725 (drop-off plaza)
    dict(p=(-152.13, 149.96), y=0.0, lid=20122), dict(p=(-160.08, 188.74), y=0.0, lid=19725, s=1.4, kerb=(-152.0, 188.7)),
]
# drop-off plaza west of the Leon St U-drive (ortho 2023: red brick round the tree of crown 19725; the baseline drew no
# ground there but two path strips): brick at the sidewalk height inside the drive's zone
DROP = P(box(-161.6, 183.0, -155.0, 198.0).intersection(DZ['bulge']))
_drawn = U([road1, PAVE(), yard_new, grass_new, keep_raised, dirt_new, U([sd['g'] for sd in solids])] + [base[k] for k in KEYS if k != 'path'])
drop_fill = P(DROP.difference(_drawn).difference(BLD))
pave['brick'] = P(pave['brick'].union(drop_fill))
print('drop-off plaza -> brick %.1f m2' % drop_fill.area)
for _it in ITEMS:
    if _it.get('id') == 'leon-udrive': _it['surface'] += '; the drop-off plaza west of the loop red brick at the sidewalk height (%.1f m2 the baseline did not draw)' % drop_fill.area
PIT_SQ = []; pit_grass = EMPTY; pit_dirt = EMPTY; pit_yard = EMPTY
LAWN_D = U([grass_new, base['grass'].difference(U([road1, PAVE(), yard_new, keep_raised, dirt_new]))])   # lawn as drawn
for tp in TREE_PITS:
    c = tp['p']; hs = tp.get('s', 1.2) / 2
    kp = nearest_points(road1.boundary, Point(tp.get('kerb', c)))[0]           # square to the nearest (or the given) kerb
    (tx_, tz_), _ = kerb_frame((kp.x, kp.y))
    sq = Polygon([(c[0] + tx_ * u - tz_ * v, c[1] + tz_ * u + tx_ * v) for u, v in ((-hs, -hs), (hs, -hs), (hs, hs), (-hs, hs))]).intersection(W)
    sq = P(sq.difference(road1).difference(BLD))
    if sq.is_empty: continue
    hit = P(sq.intersection(ramp_taken))
    if hit.area > 0.01: print('  pit at (%.1f, %.1f) overlaps a ramp / apron by %.2f m2: trimmed' % (c[0], c[1], hit.area)); sq = P(sq.difference(ramp_taken))
    PIT_SQ.append(sq)
    if tp['y'] >= SW - 1e-6: pit_yard = P(pit_yard.union(sq)); surf_ = 'flush soil pit (yard)'
    elif LAWN_D.distance(sq) < 0.35:   # joins the lawn: the pit is stretched over the paving strip between them
        lp = nearest_points(LAWN_D, Point(c))[0]; dl = math.hypot(lp.x - c[0], lp.y - c[1]) or 1.0
        ux_, uz_ = (lp.x - c[0]) / dl, (lp.y - c[1]) / dl
        sq = P(U([sq, shapely.affinity.translate(sq, ux_ * 0.4, uz_ * 0.4)]).convex_hull.intersection(W).difference(road1).difference(BLD).difference(ramp_taken))
        PIT_SQ[-1] = sq; pit_grass = P(pit_grass.union(sq)); surf_ = 'recessed notch joining the lawn (grass)'
    else: pit_dirt = P(pit_dirt.union(sq)); surf_ = 'recessed mulch pit (dirt), granite edge'
    ITEMS.append(dict(kind='pit', id='pit@%.1f,%.1f' % c, surface=surf_, lidar=tp.get('lid'),
                      q=[[round(x, 2), round(z, 2)] for x, z in list(sq.exterior.coords)[:-1]] if sq.geom_type == 'Polygon' else None, ev=['greenery:trunk on paving', 'ortho:2023']))
PITS_ALL = U(PIT_SQ) if PIT_SQ else EMPTY
for k in ('brick', 'conc'): pave[k] = P(pave[k].difference(PITS_ALL))
keep_raised = P(keep_raised.difference(PITS_ALL)); yard_new = P(yard_new.union(pit_yard).difference(U([pit_grass, pit_dirt])))
grass_new = P(grass_new.union(pit_grass).difference(U([pit_yard, pit_dirt]))); dirt_new = P(dirt_new.union(pit_dirt))
print('tree pits %d: flush %.1f m2, lawn %.1f m2, mulch %.1f m2' % (len(PIT_SQ), pit_yard.area, pit_grass.area, pit_dirt.area))

# ============================================================================================================ assemble
discs = [Point(*r['k']).buffer(4.8) for r in RAMPS] + [Point(*a['k']).buffer(6.0) for a in APRONS]
CM = snap_round(P(U(zones + list(DZ.values()) + discs + PIT_SQ).intersection(W)), 2)
CMb = CM                          # flat pieces and solids are cut exactly at CM (ground.js cuts the baseline there)
SOL = U([sd['g'] for sd in solids])
DRIVES_LOW = U([sd['g'] for sd in solids if sd['tag'] in ('tavern-drive', 'garage-apron')])
paveB = P(pave['brick'].difference(SOL)); paveC = P(pave['conc'].difference(SOL))
TAKEN = U([road1, PAVE(), yard_new, grass_new, dirt_new, SOL])
flat = {}
flat['road'] = P(road1.intersection(CMb))
for k in KEYS:
    if k == 'road': continue
    g = base[k]
    if g.is_empty: continue
    g = P(g.intersection(CMb))
    if k in ('sidewalk', 'sidewalkConc'):
        g = P(g.difference(claimed).union(keep_raised.intersection(g.buffer(0.01))))
    elif k == 'yard':
        g = P(g.difference(claimed))
    g = P(g.difference(TAKEN))
    flat[k] = g
flat['yard'] = P(U([flat.get('yard', EMPTY), yard_new.difference(SOL).difference(road1)]).intersection(CMb))
flat['grass'] = P(U([flat.get('grass', EMPTY), grass_new.difference(SOL).difference(road1)]).intersection(CMb))
flat['dirt'] = P(U([flat.get('dirt', EMPTY), dirt_new.difference(SOL).difference(road1)]).intersection(CMb))
# leftover baseline sidewalk paving inside CM keeps the baseline look: 'sidewalkConc' -> concrete mesh; 'sidewalk' takes
# the surface of the nearest OSM sidewalk way within 14 m, as ground.js / lib/surfaces.js splitSidewalks does per triangle
SWK = []
for rr in OSMD['roads']:
    if rr.get('t') == 'footway' and rr.get('fw') == 'sidewalk' and not rr.get('tunnel') and len(rr['p']) >= 2:
        L_ = LineString(rr['p'])
        if L_.intersects(box(*BB)): SWK.append((L_, rr.get('surf')))
SW_SURF = {'concrete': 'conc', 'concrete:plates': 'conc', 'asphalt': 'asphalt', 'paving_stones': 'brick', 'brick': 'brick', 'bricks': 'brick', 'sett': 'brick'}
def sw_class(p):
    best = 14.0; cls = 'brick'
    for L_, sf in SWK:
        d_ = L_.distance(p)
        if d_ < best: best = d_; cls = SW_SURF.get(sf, 'brick') if sf else 'brick'
    return cls
left_b, left_c = [], []
for p in polys(flat.pop('sidewalk', EMPTY)):
    # split big leftovers on a 4 m grid so each piece takes its own nearest way (the game classifies per triangle)
    x0_, z0_, x1_, z1_ = p.bounds
    cells = [p] if p.area < 12 else [P(p.intersection(box(x, z, x + 4, z + 4))) for x in np.arange(x0_, x1_, 4) for z in np.arange(z0_, z1_, 4)]
    for q in cells:
        for qq in polys(q):
            c_ = sw_class(qq.representative_point())
            (left_c if c_ in ('conc', 'asphalt') else left_b).append(qq)
left_c += list(polys(flat.pop('sidewalkConc', EMPTY)))
flat['brick'] = P(U([paveB.intersection(CMb)] + left_b)); flat['conc'] = P(U([paveC.intersection(CMb)] + left_c))
print('leftover paving in CM: brick %.1f m2, concrete %.1f m2' % (sum(q.area for q in left_b), sum(q.area for q in left_c)))
# overlap check (flat layers must be disjoint)
ks = [k for k in flat if not flat[k].is_empty]
for i in range(len(ks)):
    for j in range(i + 1, len(ks)):
        ov = flat[ks[i]].intersection(flat[ks[j]]).area
        if ov > 0.05:
            print('  overlap %s/%s %.2f m2 -> trimmed from %s' % (ks[i], ks[j], ov, ks[j]))
            flat[ks[j]] = P(flat[ks[j]].difference(flat[ks[i]]))
for sd in solids: sd['g'] = P(sd['g'].intersection(CMb))
# thin low slots: a lawn / path / plaza piece squeezed to a sliver (mean width <= 0.7 m) between the rebuilt sidewalk and
# the paving behind it, with >= 75 % of its outline against flat raised paving and none against a sloped piece, would
# show as a slot with a 15 cm face on each side (e.g. the Leon St W back edge at z 160-170, where the old lawn strip
# was); it is paved with the flat neighbour it shares the longest edge with
FLATR = [(k, flat[k]) for k in ('brick', 'conc', 'yard') if not flat[k].is_empty]
FLATR_U = U([g for _, g in FLATR]).buffer(0.02)
SOLR_U = U([sd['g'] for sd in solids if sd['tag'] not in ('tavern-drive', 'garage-apron')]).buffer(0.02)
SLOTS = []
for k in ('grass', 'path', 'plaza'):
    if flat.get(k, EMPTY).is_empty: continue
    keep = []
    for q in polys(flat[k]):
        ring = q.exterior
        if q.area >= 0.01 and 2 * q.area / q.length <= 0.7 and ring.intersection(FLATR_U).length >= 0.75 * ring.length and not q.intersects(PITS_ALL) \
                and ring.intersection(SOLR_U).length < 0.01 * ring.length:
            SLOTS.append((k, max(FLATR, key=lambda t: ring.intersection(t[1].buffer(0.02)).length)[0], q)); continue
        keep.append(q)
    flat[k] = P(U(keep)) if keep else EMPTY
for k, m_, q in SLOTS:
    flat[m_] = P(flat[m_].union(q))
    print('  slot %s %.2f m2 at (%.1f, %.1f) paved as %s' % (k, q.area, q.centroid.x, q.centroid.y, m_))
# CM ground that nothing covers (building floors and the West Village south site's own ground - its plan masks - aside):
# slivers (< 2 m2) take the flat neighbour they share the longest edge with; larger pieces on the CM edge (the
# Centennial Common's brick ring, gp:Sidewalk#3513: a site interior) leave CM, so the baseline ground stays there
G2P = os.path.join(RB, 'src/world/b/westvillage/_site-west-village-south/plan.json')
G2M = U([P(Polygon(m_).buffer(0)) for m_ in (json.load(open(G2P)).get('masks') or []) if len(m_) >= 3]) if os.path.exists(G2P) else EMPTY
holes0 = P(CM.difference(U(list(flat.values()) + [sd['g'] for sd in solids])).difference(BLD).difference(G2M))
CM_OUT = []
for q in polys(holes0):
    if q.area < 0.005: continue
    if q.area < 2.0:
        best, bl = None, 0.0
        for k_, g_ in flat.items():
            if g_.is_empty: continue
            l_ = q.exterior.intersection(g_.buffer(0.02)).length
            if l_ > bl: best, bl = k_, l_
        if best:
            flat[best] = P(flat[best].union(q)); print('  hole %.2f m2 at (%.1f, %.1f) -> %s' % (q.area, q.centroid.x, q.centroid.y, best)); continue
    if q.exterior.intersection(CM.boundary.buffer(0.02)).length > 0.5:
        CM_OUT.append(q); print('  hole %.1f m2 at (%.1f, %.1f) on the CM edge: left to the baseline (out of CM)' % (q.area, q.centroid.x, q.centroid.y))
if CM_OUT:
    CM = snap_round(P(CM.difference(U(CM_OUT).buffer(0.005, join_style='mitre'))), 2); CMb = CM
    for k_ in list(flat): flat[k_] = P(flat[k_].intersection(CM))
    for sd in solids: sd['g'] = P(sd['g'].intersection(CM))
holes_ = P(CM.difference(U(list(flat.values()) + [sd['g'] for sd in solids])))
print('CM not covered by any surface: %.2f m2 (largest %.2f)' % (holes_.area, max([q.area for q in polys(holes_)] or [0])))

# ---------------------------------------------------------------------------------------------------- height field
RAISED_IN = U([flat['yard'], flat['brick'], flat['conc'], U([sd['g'] for sd in solids if sd['tag'] not in ('tavern-drive', 'garage-apron')])])
RAISED_OUT = P(RAISED0.intersection(CM.buffer(1.5)).difference(CM))
from shapely.strtree import STRtree
_sol = [sd for sd in solids if not sd['g'].is_empty]
_tree = STRtree([sd['g'] for sd in _sol])
_flatR = U([flat['yard'], flat['brick'], flat['conc'], RAISED_OUT]).buffer(0.005)
def sol_y(sd, x, z):
    if sd['pl'] is not None: a, b, c = sd['pl']; return a * x + b * z + c
    if sd['y'] is not None: return sd['y']
    cx, cz, R, y0, y1, flatw = sd['dome']; r = math.hypot(x - cx, z - cz); Ri = R - flatw
    return y0 if r >= Ri else y0 + (y1 - y0) * (1 - (r / Ri) ** 2)
def H(x, z):
    p = Point(x, z)
    for i in _tree.query(p):
        sd = _sol[i]
        if sd['g'].buffer(0.005).contains(p): return sol_y(sd, x, z)
    if _flatR.contains(p): return SW
    return None

# ---------------------------------------------------------------------------------------------------- walls
# outline of everything raised (inside CM + the baseline around it), cut exactly at the CM boundary (ground.js drops the
# baseline kerb walls inside CM with the same polygon); solid on the left of a->b; a piece is split every 0.5 m only
# where its top height changes (ramps, aprons, flares), flat runs stay one piece
ALLR = P(U([RAISED_IN, RAISED_OUT]))
ALLRp = _prep(ALLR)
ASPH = U([flat['road'], flat.get('parking', EMPTY), DRIVES_LOW])
GRANITE = U([sd['g'] for sd in solids if sd['m'] == 'granite'])
walls = []
def rings_of(g):
    for p in polys(g):
        yield ring_ccw(p.exterior.coords, True)
        for r in p.interiors: yield ring_ccw(r.coords, False)
def emit_piece(p0, p1, yi0, yi1, top, yin0, yin1):
    walls.append([round(p0[0], 3), round(p0[1], 3), round(yi0, 3), round(p1[0], 3), round(p1[1], 3), round(yi1, 3), Y['base'], top, round(yin0, 3), round(yin1, 3)])
CMbd = CM.boundary
for ring in rings_of(ALLR):
    n_ = len(ring)
    for i in range(n_):
        a = ring[i]; b = ring[(i + 1) % n_]
        L = math.hypot(b[0] - a[0], b[1] - a[1])
        if L < 0.01: continue
        seg = LineString([a, b])
        ins = seg.intersection(CM)
        parts = [g for g in (ins.geoms if hasattr(ins, 'geoms') else [ins]) if g.geom_type == 'LineString' and g.length > 0.005]
        dx, dz = (b[0] - a[0]) / L, (b[1] - a[1]) / L
        nx, nz = dz, -dx                                       # outward (solid on the left)
        for pg in parts:
            q0, q1 = pg.coords[0], pg.coords[-1]
            if (q1[0] - q0[0]) * dx + (q1[1] - q0[1]) * dz < 0: q0, q1 = q1, q0
            Lp = math.hypot(q1[0] - q0[0], q1[1] - q0[1])
            k = max(1, int(math.ceil(Lp / 0.5)))
            pts_ = [(q0[0] + (q1[0] - q0[0]) * j / k, q0[1] + (q1[1] - q0[1]) * j / k) for j in range(k + 1)]
            rows = []
            for j in range(k):
                p0, p1 = pts_[j], pts_[j + 1]
                mx, mz = (p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2
                yi = H(mx - nx * 0.03, mz - nz * 0.03)
                if yi is None: rows.append(None); continue
                # raised again 1 mm outside at the same height: a sub-mm slit where two touching pieces were noded
                # apart (e.g. along the CM edge), no face to show (a step to a lower piece keeps its face)
                if ALLRp.contains(Point(mx + nx * 1e-3, mz + nz * 1e-3)):
                    yo_ = H(mx + nx * 0.006, mz + nz * 0.006); yn_ = H(mx - nx * 0.006, mz - nz * 0.006)
                    if yo_ is not None and yn_ is not None and abs(yo_ - yn_) < 0.002: rows.append(None); continue
                y0_ = H(p0[0] - nx * 0.03, p0[1] - nz * 0.03); y1_ = H(p1[0] - nx * 0.03, p1[1] - nz * 0.03)
                y0_ = yi if y0_ is None else y0_; y1_ = yi if y1_ is None else y1_
                out = Point(mx + nx * 0.05, mz + nz * 0.05)
                granite_in = GRANITE.contains(Point(mx - nx * 0.03, mz - nz * 0.03))
                top = 0.22 if (ASPH.contains(out) and not granite_in) else 0.0
                yin0 = yin1 = 0.0
                if top:
                    h0 = H(p0[0] - nx * 0.22, p0[1] - nz * 0.22); h1 = H(p1[0] - nx * 0.22, p1[1] - nz * 0.22)
                    yin0 = y0_ if h0 is None else h0; yin1 = y1_ if h1 is None else h1
                rows.append([p0, p1, y0_, y1_, top, yin0, yin1])
            # merge runs with equal (flat) heights and the same kind
            cur = None
            for r_ in rows + [None]:
                flat_r = r_ is not None and abs(r_[2] - r_[3]) < 1e-4 and (not r_[4] or (abs(r_[5] - r_[2]) < 1e-4 and abs(r_[6] - r_[2]) < 1e-4))
                if cur is not None and r_ is not None and flat_r and cur[7] and abs(r_[2] - cur[2]) < 1e-4 and r_[4] == cur[4]:
                    cur[1] = r_[1]; continue
                if cur is not None: emit_piece(*cur[:7])
                cur = (list(r_) + [flat_r]) if r_ is not None else None
# risers at steps inside the raised surface: where a sloped or lowered piece (apron, transition, ramp, flare) meets raised
# paving or another piece that stands higher by > 5 mm (e.g. a driveway transition's cheek against deeper paving behind
# it), the outline above has no edge; a face from the base up to the higher side closes the step. Each solid's outline
# is walked in 0.1 m pieces: a higher flat or solid neighbour gets a face toward this piece, a lower flat neighbour a
# face toward it (a lower solid neighbour emits its own).
_wt = STRtree([LineString([(w[0], w[1]), (w[3], w[4])]) for w in walls]) if walls else None
_wl = [LineString([(w[0], w[1]), (w[3], w[4])]) for w in walls]
def H_other(x, z, skip):
    p = Point(x, z)
    for i in _tree.query(p):
        if i == skip: continue
        sd = _sol[i]
        if sd['g'].buffer(0.005).contains(p): return sol_y(sd, x, z), True
    if _flatR.contains(p): return SW, False
    return None, False
n_riser = 0
for si, sd in enumerate(_sol):
    for poly in polys(sd['g']):
        for ring in [ring_ccw(poly.exterior.coords, True)] + [ring_ccw(r.coords, False) for r in poly.interiors]:
            m_ = len(ring)
            for i in range(m_):
                a = ring[i]; b = ring[(i + 1) % m_]
                L = math.hypot(b[0] - a[0], b[1] - a[1])
                if L < 0.01: continue
                dx, dz = (b[0] - a[0]) / L, (b[1] - a[1]) / L
                nx, nz = dz, -dx                               # outward of this piece (it lies on the left of a -> b)
                k = max(1, int(math.ceil(L / 0.1)))
                run = None
                for j in range(k + 1):
                    r_ = None
                    if j < k:
                        p0 = (a[0] + (b[0] - a[0]) * j / k, a[1] + (b[1] - a[1]) * j / k)
                        p1 = (a[0] + (b[0] - a[0]) * (j + 1) / k, a[1] + (b[1] - a[1]) * (j + 1) / k)
                        mx, mz = (p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2
                        own = sol_y(sd, mx, mz)
                        nb, nb_sol = H_other(mx + nx * 0.01, mz + nz * 0.01, si)
                        seg_ = LineString([p0, p1])
                        dup = _wt is not None and any(_wl[q].distance(Point(mx, mz)) < 0.003 for q in _wt.query(seg_.buffer(0.003)))
                        if nb is not None and not dup:
                            if nb > own + 0.005:               # higher outside: face toward this piece (solid = outside)
                                h0 = H_other(p0[0] + nx * 0.01, p0[1] + nz * 0.01, si)[0]; h1 = H_other(p1[0] + nx * 0.01, p1[1] + nz * 0.01, si)[0]
                                r_ = ('up', p1, p0, nb if h1 is None else h1, nb if h0 is None else h0)
                            elif nb < own - 0.005 and not nb_sol:   # lower flat outside: face toward it (solid = this piece)
                                r_ = ('dn', p0, p1, sol_y(sd, p0[0], p0[1]), sol_y(sd, p1[0], p1[1]))
                    if run is not None and r_ is not None and r_[0] == run[0] and abs(r_[3] - r_[4]) < 1e-4 and abs(run[3] - run[4]) < 1e-4 and abs(r_[3] - run[3]) < 1e-4:
                        if r_[0] == 'dn': run = (run[0], run[1], r_[2], run[3], r_[4])
                        else: run = (run[0], r_[1], run[2], r_[3], run[4])
                        continue
                    if run is not None:
                        emit_piece(run[1], run[2], run[3], run[4], 0.0, 0.0, 0.0); n_riser += 1
                    run = r_
print('risers %d pieces, %.1f m' % (n_riser, sum(math.hypot(w[3] - w[0], w[4] - w[1]) for w in walls[-n_riser:]) if n_riser else 0.0))
print('walls %d pieces, %.0f m (kerb top strips %.0f m)' % (len(walls), sum(math.hypot(w[3] - w[0], w[4] - w[1]) for w in walls), sum(math.hypot(w[3] - w[0], w[4] - w[1]) for w in walls if w[7])))

# ---------------------------------------------------------------------------------------------------- pads, marks
# detectable-warning colour per street (photo / ortho colour): Leon St terra-cotta red (ortho 2023: salmon pads at the
# z 168 / 254 / 296 crossings), Forsyth St yellow (Mapillary 2207500543978511), Huntington Ave red (baseline); the two
# Ruggles St / Leon St corner ramps show pale blue-grey pads in the ortho; elsewhere yellow (baseline default, unverified)
PAD_RULES = [('Leon Street', 'red'), ('Huntington Avenue', 'red'), ('Forsyth Street', 'yellow')]
PAD_AT = [((-174.3, 404.4), 'bluegrey'), ((-182.7, 406.1), 'bluegrey')]
for rp, pd in zip([r for r in RAMPS if r.get('pad')], PADS):
    col = dict(PAD_RULES).get(rp['street'], 'yellow')
    for at, c_ in PAD_AT:
        if math.hypot(rp['k'][0] - at[0], rp['k'][1] - at[1]) < 1.5: col = c_
    pd['c'] = col; rp['pad'] = col
# painted marks the 2023 ortho shows on Leon St (yellow hump bars, one per lane position as painted)
MARKS = []
for mid, c_, sz, ev in [('leon-hump-z208', (-149.07, 207.88), (4.82, 1.35), 'ortho:2023 yellow bar 4.8 x 1.35 m'),
                        ('leon-hump-z251', (-152.59, 251.38), (5.34, 1.07), 'ortho:2023 yellow bar 5.3 x 1.1 m')]:
    C_ = cline(LEON); s_ = C_.project(Point(c_)); (tx_, tz_), _ = seg_normal(C_, s_)
    nx_, nz_ = -tz_, tx_; hu, hv = sz[1] / 2, sz[0] / 2
    q = [(c_[0] + tx_ * su * hu + nx_ * sv * hv, c_[1] + tz_ * su * hu + nz_ * sv * hv) for su, sv in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    MARKS.append(dict(id=mid, q=[[round(x, 3), round(z, 3)] for x, z in q], c='yellow', ev=[ev]))
    ITEMS.append(dict(kind='mark', id=mid, street='Leon Street', what='yellow painted bar across one lane', ev=[ev]))

# ---------------------------------------------------------------------------------------------------- CM grid
# CM cut into 8 m cells for the runtime clip (ground.js / region.js): 1 = cell entirely inside CM, else its pieces
CELL = 8.0
def ex_list(g): return to_ex(snap_round(g, 2), 2)
cmcells = {}
bx0, bz0, bx1, bz1 = CM.bounds
from shapely.prepared import prep
CMp = prep(CM)
for i in range(int(math.floor(bx0 / CELL)), int(math.floor(bx1 / CELL)) + 1):
    for j in range(int(math.floor(bz0 / CELL)), int(math.floor(bz1 / CELL)) + 1):
        B_ = box(i * CELL, j * CELL, (i + 1) * CELL, (j + 1) * CELL)
        if not CMp.intersects(B_): continue
        if CMp.contains(B_): cmcells['%d,%d' % (i, j)] = 1; continue
        q = CM.intersection(B_)
        pcs = [p for p in polys(q) if p.area > 1e-4]
        if pcs: cmcells['%d,%d' % (i, j)] = to_ex(U(pcs), 2)
print('CM grid: %d cells (%d full)' % (len(cmcells), sum(1 for v in cmcells.values() if v == 1)))

# ---------------------------------------------------------------------------------------------------- output
out = dict(
    v=1, note='west-campus streets (S2 ground): generated by research/streets/kerbs/gen_region.py - do not hand-edit',
    y=dict(lip=LIP, sidewalk=SW),
    cm=ex_list(CM), cmgrid=dict(cell=CELL, cells=cmcells),
    flat={k: ex_list(g) for k, g in flat.items() if not g.is_empty},
    solid=[dict(m=sd['m'], t=sd['tag'], e=ex_list(sd['g']), pl=[round(v, 6) for v in sd['pl']] if sd['pl'] else None, y=sd['y'],
                dome=[round(v, 3) for v in sd['dome']] if sd['dome'] else None) for sd in solids if not sd['g'].is_empty],
    walls=walls, pads=PADS, marks=MARKS,
    xwalks=[dict(id=x['id'], p=x['p'], style=x['style']) for x in XWALKS],
    walk=ex_list(P(RAISED0.intersection(W).difference(CM).difference(BLD))),
    items=ITEMS + RAMPS + APRONS,
)
json.dump(out, open(OUTF, 'w'), separators=(',', ':'))
print('wrote %s %.0f KB: cm %d, flat %s, solids %d, walls %d, pads %d' % (OUTF, os.path.getsize(OUTF) / 1024, len(out['cm']), {k: len(v) for k, v in out['flat'].items()}, len(out['solid']), len(walls), len(PADS)))
dbg_dump(dict(cm=CM, solid_conc=U([sd['g'] for sd in solids if sd['m'] == 'conc']), solid_brick=U([sd['g'] for sd in solids if sd['m'] == 'brick']),
              solid_grass=U([sd['g'] for sd in solids if sd['m'] == 'grass']), granite=GRANITE, apron=U([sd['g'] for sd in solids if sd['tag'].startswith('apron')]),
              fbrick=flat['brick'], fconc=flat['conc'], fyard=flat['yard'], fgrass=flat['grass'], froad=flat['road']))
if '--check' in sys.argv:
    basecov = U([base[k] for k in KEYS]).intersection(CM)
    mycov = U(list(flat.values()) + [sd['g'] for sd in solids])
    lost = P(basecov.difference(mycov.buffer(0.01)))
    print('baseline-covered but now uncovered in CM: %.2f m2' % lost.area)
    for q in sorted(polys(lost), key=lambda q: -q.area)[:10]:
        c = q.representative_point(); print('   %.2f m2 at (%.1f,%.1f)' % (q.area, c.x, c.y))
    newcov = P(mycov.difference(basecov.buffer(0.01)).intersection(CM))
    print('newly covered (was base land): %.2f m2' % newcov.area)
    for q in sorted(polys(newcov), key=lambda q: -q.area)[:6]:
        c = q.representative_point(); print('   %.2f m2 at (%.1f,%.1f)' % (q.area, c.x, c.y))
    unc = P(CM.difference(basecov).difference(mycov))
    print('uncovered in both: %.1f m2, under buildings %.1f m2' % (unc.area, unc.intersection(BLD).area))
if '--entr' in sys.argv:
    E = json.load(open(sys.argv[sys.argv.index('--entr') + 1]))   # NEU accessible entrances (neu_arcgis AccessibleEntrance, game coords)
    E = E if isinstance(E, list) else E.get('features', [])
    FREE = U([grass_new, yard_new])
    for q in E:
        p = Point(q['x'], q['z'])
        if not W.contains(p): continue
        dz_ = min(S_['zone'].distance(p) for S_ in SIDES)
        if dz_ > 12: continue
        pv = PAVE(); d_p = pv.distance(p)
        seg = LineString([(p.x, p.y), nearest_points(pv, p)[0].coords[0]])
        blocked = seg.intersection(FREE).length
        print('entr #%d %-22s (%.1f,%.1f) zone %.1f m, paving %.1f m, free strip crossed %.2f m' % (q['OBJECTID'], (q.get('Name') or '')[:22], p.x, p.y, dz_, d_p, blocked))
if '--gpw' in sys.argv:
    # groundplan sidewalk width per side (gp Sidewalk polygons: first entry -> first exit along the kerb normal, every 4 m)
    for S in SIDES:
        C = cline(S['r']); ws = []
        for s in range(int(S['s'][0]) + 2, int(min(S['s'][1], C.length)) - 1, 4):
            p = C.interpolate(s); _, (nx, nz) = seg_normal(C, s); nx *= S['side']; nz *= S['side']
            g0 = None
            for i in range(0, int((kerb_off(S['r'], S['side']) + 8.0) / 0.05) + 1):
                q = Point(p.x + nx * i * 0.05, p.y + nz * i * 0.05)
                if not W.contains(q): break
                inG = _GSWp.contains(q)
                if inG and g0 is None: g0 = i * 0.05
                elif g0 is not None and not inG: ws.append(round(i * 0.05 - g0, 2)); break
        ws.sort(); n = len(ws)
        print('gpw %-12s n %2d' % (S['id'], n) + ('  med %.2f p10 %.2f p90 %.2f' % (ws[n // 2], ws[n // 10], ws[(9 * n) // 10]) if n else ''))
