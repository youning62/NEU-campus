"""Curry Student Center REAR (south-east) quad, as seen from the Columbus-garage footbridge (owner photo curryrear1,
reference only, winter dusk): layout for build_blend.py section 12 + the JS module (props.json).

Camera solved from the photo against the game massing (Curry SE corner + roof line vanishing points, Robinson, people
heights): stair-top landing of the footbridge ~(192, 113.5), eye ~5.2 m, yaw 47, ~100 deg HFOV, verticals corrected.
Photo ground features were back-projected onto y = 0 (.agent/curryrear/bp.py) and snapped to the OSM rail-side service
road / drive centre lines and the aerial (research/regions/core-aerial.jpg: the black sphere at ~(172.6, 101)):
 - the rail-side service road crossing the foreground, with a ~4 m brick crosswalk from the footbridge stair foot,
 - a wide asphalt apron north of the road in front of a long fenced planted bed (black iron fence, granite curb,
   rounded east end, a tree),
 - the curving brick walk with granite curbs between that bed and the big lawn in front of Curry's south face,
 - the big lawn (raised, granite curb) with the black granite sphere on a dark pedestal and two small white signs,
 - a round lawn island with a tree in the brick plaza where the drive from the north meets the road,
 - the asphalt drive north between Curry and Robinson ending at that brick plaza,
 - many short black bollard path lights along the lawn / island / bed edges.
Needs shapely (pip install shapely) for the polygon booleans + constrained triangulation.
usage: python3 research/buildings/site-curry-east/rear.py  -> research/buildings/site-curry-east/rear.json"""
import json, math, os, sys, random
from shapely.geometry import Polygon, LineString, Point, MultiPolygon
from shapely.ops import unary_union
from shapely import constrained_delaunay_triangles

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
sys.path.insert(0, HERE)
import plan as P

Y_PAVE = 0.07          # brick / asphalt top (above OSM paths 0.05, roads 0.02, grass 0.01)
Y_LAWN = 0.12          # big lawn top (granite curb top 0.17)
Y_BED = 0.15           # fenced bed + island lawn top (curb top 0.19)

def ring(cx, cz, r, n=28, a0=0.0):
    return [(cx + r * math.cos(a0 + 2 * math.pi * k / n), cz + r * math.sin(a0 + 2 * math.pi * k / n)) for k in range(n)]

def smooth(pts, it=2):
    """Chaikin corner cutting on an open polyline (keeps the ends)"""
    for _ in range(it):
        out = [pts[0]]
        for a, b in zip(pts[:-1], pts[1:]):
            out += [(0.75 * a[0] + 0.25 * b[0], 0.75 * a[1] + 0.25 * b[1]), (0.25 * a[0] + 0.75 * b[0], 0.25 * a[1] + 0.75 * b[1])]
        out.append(pts[-1]); pts = out
    return pts

# ------------------------------------------------------------------ neighbours (never pave over them)
ELL = json.load(open(os.path.join(REPO, 'src/world/b/core/_site-ell-ring/plan.json')))
ELL_MASK = Polygon(ELL['mask']).buffer(0)
CE_MASK = Polygon(P.MASK).buffer(0)
ROAD_C = [(173.5, 132.4), (175.7, 128.4), (179.3, 118.8), (181.7, 115.0), (188.9, 108.3), (195.0, 102.8), (206.7, 91.8)]
ROAD = LineString(ROAD_C).buffer(2.5, cap_style='flat')
RAMP_EDGE = 302.6          # footbridge ramp / stair structure: keep x + z below this
RAMP_CUT = Polygon([(150, RAMP_EDGE - 150), (260, RAMP_EDGE - 260), (260, 200), (150, 200)])

# ------------------------------------------------------------------ zone repainted by this section (= siteKeepOut)
ZONE = Polygon([(171.8, 89.7), (183.0, 88.6), (190.5, 88.2), (197.0, 90.5), (201.0, 96.0), (196.5, 100.8), (192.4, 103.3),
                (188.8, 105.6), (185.6, 107.8), (183.4, 108.8), (181.9, 109.6), (177.0, 111.8), (171.2, 114.0), (166.0, 116.6),
                (158.0, 118.6), (150.0, 117.4), (150.0, 111.6), (176.1, 97.6)])
ZONE = ZONE.difference(ELL_MASK).difference(CE_MASK).difference(RAMP_CUT)
ZONE = ZONE.difference(ROAD.intersection(Polygon([(193.0, 80), (230, 80), (230, 130), (193.0, 130)])))
ZONE = max(ZONE.geoms, key=lambda g: g.area) if isinstance(ZONE, MultiPolygon) else ZONE

# big lawn: front curb (photo back-projection, smoothed) + east edge along the brick path beside the drive
LAWN_FRONT = smooth([(182.6, 89.0), (184.6, 92.3), (186.3, 94.4), (185.2, 96.2), (179.6, 101.4), (173.4, 105.5), (168.0, 109.4),
                     (161.0, 111.9), (154.5, 113.4), (149.0, 114.4)], 2)
LAWN = Polygon(LAWN_FRONT + [(149.0, 108.0), (171.8, 89.7)]).buffer(0).intersection(ZONE)
LAWN = max(LAWN.geoms, key=lambda g: g.area) if isinstance(LAWN, MultiPolygon) else LAWN

# fenced planted bed (front on the asphalt apron, rounded east end, back on the curved walk)
BED_PTS = [(165.8, 115.5), (167.2, 116.2), (171.2, 114.0), (177.0, 111.4), (181.4, 109.3), (182.7, 108.6), (183.2, 107.7),
           (182.9, 106.8), (182.0, 106.2), (180.7, 106.0), (178.6, 106.2), (176.3, 107.4), (173.4, 109.3), (170.6, 111.2),
           (167.7, 113.4), (166.1, 114.6)]
BED = Polygon(BED_PTS).buffer(0.25).buffer(-0.25).intersection(ZONE.buffer(0.3))
# round lawn island with a tree where the drive meets the road
ISL_C, ISL_R = (187.9, 101.9), 3.1
ISL = Polygon(ring(*ISL_C, ISL_R, 32))
# drive (asphalt) from the north ending at the brick plaza by the island
DRIVE = Polygon([(184.0, 88.6), (189.8, 88.3), (194.6, 91.4), (197.3, 95.4), (191.0, 99.1), (190.3, 97.2), (189.2, 94.6),
                 (187.0, 90.8)]).intersection(ZONE)
BRICK = ZONE.difference(LAWN).difference(BED).difference(ISL).difference(DRIVE)

# south of the zone, over the service road: brick crosswalk from the footbridge stair foot + the asphalt apron
WEDGE = Polygon([(183.4, 108.8), (187.3, 106.8), (190.3, 110.8), (187.3, 113.6)]).difference(RAMP_CUT)
APRON = Polygon([(183.4, 108.8), (181.9, 109.6), (177.0, 111.8), (171.2, 114.0), (166.0, 116.6), (162.5, 118.9),
                 (170.0, 120.4), (177.6, 120.6), (179.3, 118.8), (181.7, 115.0), (185.6, 111.4)]).difference(WEDGE).difference(BED)
# ... and east of the crosswalk up to the road centre line (the photo's lower-right asphalt)
APRON = APRON.union(Polygon([(187.3, 106.8), (188.8, 105.6), (192.4, 103.3), (196.5, 100.8), (198.2, 99.6), (199.6, 101.4),
                             (195.0, 105.4), (190.2, 109.8), (189.0, 108.6)]).difference(WEDGE).difference(ZONE).difference(RAMP_CUT))


# ------------------------------------------------------------------ curryrear r2: the KOI POND (owner: the narrow strip
# between Curry's east wall and the drive to Robinson is a pond with fish, not a lawn). Sources (text only, see
# .agent/curryrear2/REPORT.md): Northeastern News 2021 "koi fish ... just chilling" (a dozen or so koi, the pond between
# Curry and Robinson), 2023 "koi pond ... more resilient" (Mather & Page re-landscape: Goshen-stone slabs set dry where
# people sit, low herbaceous plantings, lotus + waterlilies on the pond, mosses + horsetail on the banks), "Duck go chasin'
# waterfalls" (a small waterfall splashes into it), "Lounge around" / "Something fishy" (Adirondack chairs + fire pits
# around the pond), "Don't play koi with me" (the 8 ft Koi Pond Orb by Robert Shure at Curry's corner, 1999).
# Outline: the aerial (core-aerial.jpg) shows two dark water lobes hugging Curry's east wall (z ~60-72 and ~78-89, ~4-5 m
# wide); drawn in a strip frame s (along Curry's east wall from its NE inner corner (155.8, 59.7), toward SSE) / t (east,
# away from the wall). The chain-and-post fence of the strip is at t ~8.8, so the east bank (chairs, slabs) is ~3 m.
PC0 = (155.8, 59.7); PU = (0.4706, 0.8824); PN = (0.8824, -0.4706)
def st(s_, t_): return (PC0[0] + PU[0] * s_ + PN[0] * t_, PC0[1] + PU[1] * s_ + PN[1] * t_)
POND_ST = [(2.6, 3.4), (3.2, 2.1), (5.5, 1.5), (9.5, 1.4), (13.5, 1.8), (17.2, 2.4), (20.5, 1.7), (24.5, 1.4), (28.5, 1.6),
           (30.6, 2.5), (30.8, 3.9), (29.4, 5.0), (26.5, 5.6), (22.8, 5.5), (19.8, 4.8), (17.6, 4.2), (15.2, 4.9),
           (11.5, 5.7), (7.5, 5.6), (4.4, 4.9)]
def csmooth(pts, it=3):
    for _ in range(it):
        out = []
        for i in range(len(pts)):
            a, b = pts[i], pts[(i + 1) % len(pts)]
            out += [(0.75 * a[0] + 0.25 * b[0], 0.75 * a[1] + 0.25 * b[1]), (0.25 * a[0] + 0.75 * b[0], 0.25 * a[1] + 0.75 * b[1])]
        pts = out
    return pts
POND = Polygon([st(*q) for q in csmooth(POND_ST, 3)]).simplify(0.04)
Y_WATER, Y_POND_BED, Y_COPE = -0.24, -0.85, 0.10
COPE_OUT = POND.buffer(0.62, join_style='round').simplify(0.04)     # outer edge of the Goshen-stone coping ring

def tris(g):
    out = []
    for t in constrained_delaunay_triangles(g).geoms:
        c = list(t.exterior.coords)[:3]
        if Polygon(c).area > 1e-4: out.append([[round(x, 3), round(z, 3)] for x, z in c])
    return out

def polys(g):
    gs = g.geoms if hasattr(g, 'geoms') else [g]
    return [[[round(x, 3), round(z, 3)] for x, z in list(p.exterior.coords)[:-1]] for p in gs if p.area > 0.05]

def along(line, step, inset=0.0, side=1, start=0.0, end=None):
    """points every `step` m along polyline `line`, offset `inset` to its left (side=1) / right (-1)"""
    L = LineString(line); end = L.length if end is None else end; out = []
    d = start
    while d <= end + 1e-6:
        p = L.interpolate(d); q = L.interpolate(min(L.length, d + 0.1)); r = L.interpolate(max(0.0, d - 0.1))
        tx, tz = q.x - r.x, q.y - r.y; l = math.hypot(tx, tz) or 1
        out.append((p.x - tz / l * inset * side, p.y + tx / l * inset * side)); d += step
    return out

# curb lines: the lawn's front / east edge (not along the ell-ring strip or the north seam), the island ring, the bed ring
LAWN_CURB = [p for p in LAWN_FRONT if LAWN.buffer(0.05).contains(Point(p))]
# bollard lights (short black posts with a light band): lawn front + east edge, island, bed ends, curved walk
BOLL = []
inside_lawn = lambda p: LAWN.buffer(-0.2).contains(Point(p))
cand = [along(LAWN_FRONT, 6.4, sd * 0.5, 1, start=1.5) for sd in (1, -1)]
BOLL = [(p, Y_LAWN) for p in max(cand, key=lambda c: sum(map(inside_lawn, c))) if inside_lawn(p)]
for a in (100, 160, 230, 320):
    t = math.radians(a); BOLL.append(((ISL_C[0] + 2.35 * math.cos(t), ISL_C[1] + 2.35 * math.sin(t)), Y_BED))
for p in ((174.6, 108.6), (181.7, 107.4), (168.4, 112.9)):
    BOLL.append((p, Y_BED))
# the black iron fence: along the bed front (asphalt side), round the east end and back along the east third (photo)
BED_FRONT = LineString(BED_PTS[1:7])
def fence_path():
    ring_ = Polygon(BED_PTS).buffer(-0.35, join_style='mitre').exterior
    L = ring_.length; pts = [ring_.interpolate(L * k / 200) for k in range(201)]
    keep = [(p.x, p.y) for p in pts if BED_FRONT.distance(p) < 0.9 or p.x > 179.8]
    # rotate so the kept run is contiguous (it may wrap past the ring start)
    for k in range(1, len(keep)):
        if math.dist(keep[k - 1], keep[k]) > 1.0: keep = keep[k:] + keep[:k]; break
    return keep
FENCE = fence_path()

# r2: the Koi Pond Orb is 8 ft (2.44 m) across (Northeastern News); the r2 camera re-solve puts the photo's ball at ~2.3 m
SPHERE = {'c': (173.6, 100.6), 'r': 1.2, 'ped_r': 1.55, 'ped_h': 0.35}
SIGNS = [(179.1, 99.0), (180.6, 97.9)]
SIGN_N = (0.67, 0.74)      # facing the walk (south-east)

TREES = [  # siteTrees (greenery), y = bed / lawn top
    {'x': 177.4, 'z': 108.1, 'y': Y_BED, 'a': 'londonplane', 'h': 15.0, 'd': 11.0},
    {'x': 166.7, 'z': 114.8, 'y': Y_BED, 'a': 'oak', 'h': 12.0, 'd': 9.0},
    {'x': 187.6, 'z': 101.6, 'y': Y_BED, 'a': 'zelkova', 'h': 12.0, 'd': 9.5},
    {'x': 184.0, 'z': 92.8, 'y': Y_LAWN, 'a': 'londonplane', 'h': 16.0, 'd': 11.0},
    {'x': 157.8, 'z': 113.0, 'y': Y_LAWN, 'a': 'oak', 'h': 13.0, 'd': 10.0},
]

if __name__ == '__main__':
    out = {
        'yPave': Y_PAVE, 'yLawn': Y_LAWN, 'yBed': Y_BED,
        'zone': polys(ZONE)[0],
        'brick': tris(BRICK) + tris(WEDGE), 'asph': tris(DRIVE) + tris(APRON),
        'lawn': tris(LAWN), 'bed': tris(BED), 'isl': tris(ISL),
        'lawnPoly': polys(LAWN)[0], 'bedPoly': polys(BED)[0], 'islPoly': polys(ISL)[0],
        'zoneOutline': [polys(g) for g in (ZONE, WEDGE, APRON)],
        'lawnCurb': [[round(x, 3), round(z, 3)] for x, z in LAWN_CURB],
        'bollards': [[round(p[0], 3), round(p[1], 3), y] for p, y in BOLL],
        'fence': [[round(x, 3), round(z, 3)] for x, z in FENCE],
        'sphere': SPHERE, 'signs': SIGNS, 'signN': SIGN_N, 'trees': TREES,
        'flushCurbs': [[[183.4, 108.8], [187.3, 113.6]], [[187.3, 106.8], [190.3, 110.8]], [[183.4, 108.8], [187.3, 106.8]]],
    }

    # ---- the koi pond (curryrear r2)
    R_ = random.Random(77)
    water = [(round(x, 3), round(z, 3)) for x, z in list(POND.exterior.coords)[:-1]]
    # coping slabs: walk the water edge in 0.9-1.5 m chunks; each slab = inner edge (overhangs the water 0.1) -> outer
    # edge 0.5-0.8 m out, 3-4 cm joints, slight height / colour jitter (Goshen stone: flat micaceous field stone)
    ring_ = POND.exterior; Lr = ring_.length; slabs = []; d0 = 0.0
    while d0 < Lr - 0.3:
        L_ = R_.uniform(0.9, 1.5); d1 = min(Lr, d0 + L_)
        if Lr - d1 < 0.6: d1 = Lr
        k = max(2, int((d1 - d0) / 0.3) + 1); inner, outer = [], []
        wo = R_.uniform(0.5, 0.82)
        for i in range(k):
            dd = d0 + 0.02 + (d1 - d0 - 0.04) * i / (k - 1)
            p = ring_.interpolate(dd); q = ring_.interpolate(min(Lr, dd + 0.05)); r = ring_.interpolate(max(0, dd - 0.05))
            tx, tz = q.x - r.x, q.y - r.y; l = math.hypot(tx, tz) or 1
            nx, nz = tz / l, -tx / l                          # right-hand normal; flipped below if it points into the water
            if POND.contains(Point(p.x + nx * 0.3, p.y + nz * 0.3)): nx, nz = -nx, -nz
            inner.append((round(p.x - nx * 0.1, 3), round(p.y - nz * 0.1, 3))); outer.append((round(p.x + nx * wo, 3), round(p.y + nz * wo, 3)))
        slabs.append({'p': inner + outer[::-1], 'y': round(Y_COPE + R_.uniform(-0.02, 0.02), 3), 'c': R_.choice(['goshen', 'goshen2', 'goshen', 'goshen3'])})
        d0 = d1
    # small waterfall at the north end: a cascade of stacked boulders on the bank + a falling sheet into the pond
    wf = st(2.9, 3.5)
    # waterlily / lotus clusters, fish (koi: orange, white-orange kohaku, gold, red-white, black-white)
    lil = []
    for (s_, t_, n_) in ((7.0, 3.6, 9), (12.5, 2.8, 7), (22.5, 3.1, 8), (27.5, 4.0, 6)):
        for i in range(n_):
            a = R_.uniform(0, 6.283); rr = R_.uniform(0, 1.1); x_, z_ = st(s_ + math.cos(a) * rr * 1.4, t_ + math.sin(a) * rr)
            if POND.buffer(-0.35).contains(Point(x_, z_)): lil.append([round(x_, 3), round(z_, 3), round(R_.uniform(0.16, 0.34), 2), round(R_.uniform(0, 6.28), 2), 1 if R_.random() < 0.18 else 0])
    fish = []; tries = 0
    COLS = [['koi_o'] * 4, ['koi_w', 'koi_o', 'koi_o', 'koi_w'], ['koi_w', 'koi_r', 'koi_w', 'koi_r'], ['koi_g'] * 4,
            ['koi_w', 'koi_k', 'koi_w', 'koi_w'], ['koi_o', 'koi_o', 'koi_w', 'koi_o'], ['koi_w'] * 4]
    MIX = [0, 1, 0, 3, 2, 0, 5, 1, 0, 4, 3, 0, 6]   # mostly solid orange, kohaku, gold; one red-white, black-white, white
    while len(fish) < 13 and tries < 2000:
        tries += 1
        s_, t_ = R_.uniform(4, 29.5), R_.uniform(2.0, 5.0); x_, z_ = st(s_, t_)
        if not POND.buffer(-0.45).contains(Point(x_, z_)) or any(math.dist((x_, z_), f[:2]) < 0.9 for f in fish): continue
        fish.append([round(x_, 3), round(z_, 3), round(R_.uniform(0, 6.283), 3), round(R_.uniform(0.5, 0.75), 2), round(Y_WATER - R_.uniform(0.03, 0.07), 3), MIX[len(fish)], round(R_.uniform(-0.35, 0.35), 2)])
    # Adirondack chairs + fire pits on the east bank (facing the water), Goshen-stone sitting slabs
    face = math.atan2(PN[0], PN[1])                          # chair back toward +t (east), sitter faces the pond
    chairs = [[*[round(c, 3) for c in st(s_, t_)], round(face + da, 3)] for (s_, t_, da) in
              ((10.6, 7.1, 0.25), (12.1, 7.2, -0.1), (18.6, 7.4, 0.55), (21.0, 7.4, -0.55), (25.6, 7.2, 0.15), (27.0, 7.1, -0.2))]
    pits = [[round(c, 3) for c in st(19.8, 6.9)]]
    seats = [[*[round(c, 3) for c in st(s_, t_)], round(math.atan2(PU[0], PU[1]) + da, 3), w_] for (s_, t_, da, w_) in ((8.2, 6.55, 0.08, 1.7), (23.8, 6.55, -0.06, 1.9))]
    # banks: herbaceous planting (moss, horsetail, low perennials) on the Curry side + north end, horsetail clumps east
    bank = []
    for s_ in [x * 1.35 + 3.4 for x in range(20)]:
        t_ = 0.55 + R_.uniform(-0.1, 0.15)
        if s_ > 31: break
        bank.append([*[round(c, 3) for c in st(s_, t_)], R_.choice(['moss', 'herb', 'herb', 'tail'])])
    for (s_, t_) in ((5.6, 6.3), (14.8, 6.1), (16.6, 5.6), (29.6, 6.3), (31.6, 4.4), (1.2, 2.0), (1.0, 5.6)):
        bank.append([*[round(c, 3) for c in st(s_, t_)], 'tail'])
    out['pond'] = {'water': water, 'yWater': Y_WATER, 'yBed': Y_POND_BED, 'yCope': Y_COPE,
                   'cope': [[round(x, 3), round(z, 3)] for x, z in list(COPE_OUT.exterior.coords)[:-1]],
                   'mask': [[round(x, 3), round(z, 3)] for x, z in list(POND.buffer(0.05, join_style='mitre').simplify(0.03).exterior.coords)[:-1]],
                   'slabs': slabs, 'falls': [round(wf[0], 3), round(wf[1], 3)], 'fallDir': list(PU), 'u': PU, 'n': PN,
                   'lilies': lil, 'fish': fish, 'fishCols': COLS, 'chairs': chairs, 'firepits': pits, 'seats': seats, 'bank': bank,
                   'coll': [[round(x, 3), round(z, 3)] for x, z in list(POND.buffer(0.18, join_style='round').simplify(0.05).exterior.coords)]}
    # walkable heights of the visible rear-quad surfaces (round-1 open item: feet sank 7-15 cm into the paving / lawn)
    out['walk'] = {'pave': polys(ZONE) + polys(WEDGE) + polys(APRON), 'yPave': Y_PAVE, 'lawn': polys(LAWN), 'yLawn': Y_LAWN,
                   'bed': polys(BED) + polys(ISL), 'yBed': Y_BED}
    json.dump(out, open(os.path.join(HERE, 'rear.json'), 'w'))
    print('rear.json: zone %.0f m2, lawn %.0f, bed %.0f, brick %.0f, drive %.0f, apron %.0f, wedge %.0f; %d bollards, fence %d pts' % (
        ZONE.area, LAWN.area, BED.area, BRICK.area, DRIVE.area, APRON.area, WEDGE.area, len(BOLL), len(FENCE)))
