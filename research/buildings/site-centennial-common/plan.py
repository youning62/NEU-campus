"""Centennial Common SITE plan (research/buildings/site-centennial-common/spec.md): the oval lawn on its DEM mound with
its brick bands and asphalt ring walk, the round brick plaza with the flagpole and the seat walls, the walks to Leon St,
Forsyth St, the roundabout and Ryder Hall, the Leon St entrance, the lawn panels and the grove with their trees, the
Shillman Hall forecourt lawn, beds, tree rings and concrete edging. Writes
  src/world/b/core/_site-centennial-common/plan.json   runtime data for site.js: stencil masks, walkable pits (plan
      polygon, raised lawns / beds / curbs) and their height fields, colliders, the tree claim (2024 LiDAR crown ids),
      the keep-out for core-paths' GLB (ctx.corePathsKeepOut), the label
  research/buildings/site-centennial-common/trees.csv   the claim list, readable
  --geo=<path> (default <tmp>/site-centennial-common-geo.json)   Blender input for build_blend.py: triangles per
      material (an intermediate file, not kept in the repo)
  --probe=<dump.json> also (re)writes research/buildings/site-centennial-common/edges.json from a dump of the game's
      low surfaces around the site (what the neighbours draw: street surfaces, their heights along the plan edge, the
      generic ground under the plan, core-paths' triangles); without it edges.json is read.
Run (re-runnable; every output is regenerated):
  python3 -I research/buildings/site-centennial-common/plan.py --geo=/path/geo.json [--dem=/path/dem2021.npz]
      [--probe=/path/dump.json] [--debug=/path/classes.jpg --ortho=/path/ortho.jpg]
Evidence ids: Sidewalk / Building_Footprints N = index N in that layer of research/streets/groundplan.json (BPDA
groundplan); OSM buildings by way id (src/data/osm.json); LiDAR N = index N in
research/streets/greenery/lidar_trees_2024.json (feet, converted to metres here). Coordinates: game metres, x east,
z south, y up."""
import sys, os, json, math, base64, tempfile
import numpy as np
import shapely
from shapely.geometry import Polygon, LineString, Point, MultiPolygon, box as sbox
from shapely.ops import unary_union, nearest_points
from scipy import ndimage, sparse
from scipy.sparse.linalg import spsolve

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, '..', '..', '..'))
sys.path.insert(0, os.path.join(ROOT, 'research', 'buildings', 'site-terrain'))
from dem import DEM  # noqa: E402

ARGS = dict(a.split('=', 1) for a in sys.argv[1:] if a.startswith('--') and '=' in a)
DEMF = ARGS.get('--dem', os.path.join(ROOT, '..', 'dem', 'dem2021.npz'))
OUT_DIR = os.path.join(ROOT, 'src', 'world', 'b', 'core', '_site-centennial-common')
GEO_OUT = ARGS.get('--geo', os.path.join(tempfile.gettempdir(), 'site-centennial-common-geo.json'))
PROBE = ARGS.get('--probe')
EDGES_F = os.path.join(HERE, 'edges.json')
DEBUG = ARGS.get('--debug')

GP = json.load(open(os.path.join(ROOT, 'research', 'streets', 'groundplan.json')))
OSM = json.load(open(os.path.join(ROOT, 'src', 'data', 'osm.json')))
LIDAR = json.load(open(os.path.join(ROOT, 'research', 'streets', 'greenery', 'lidar_trees_2024.json')))
AREA = json.load(open(os.path.join(ROOT, 'research', 'streets', 'greenery', 'westcampus', 'area.json')))
ZONES = json.load(open(os.path.join(ROOT, 'tools', 'gate', 'snell-zones.json')))
S2 = json.load(open(os.path.join(ROOT, 'src', 'world', 'ground', 'surfaces.json')))
FT = 0.3048

# ==================================================================== helpers
def clean(g):
    g = shapely.make_valid(g)
    if g.geom_type == 'GeometryCollection':
        g = unary_union([p for p in g.geoms if p.geom_type in ('Polygon', 'MultiPolygon')])
    return g
def polys(g):
    if g is None or g.is_empty: return []
    if g.geom_type == 'Polygon': return [g]
    if g.geom_type in ('MultiPolygon', 'GeometryCollection'): return [p for q in g.geoms for p in polys(q)]
    return []
def U(*gs): return clean(unary_union([g for g in gs if g is not None and not g.is_empty]))
def gp(i, layer='Sidewalk'): return clean(Polygon(GP[layer][i]['p']))
BLD = {b['id']: b for b in OSM['buildings'] if b.get('id')}
def bld(i): return clean(Polygon(BLD[i]['p']))
def opening(g, r): return clean(g.buffer(-r, join_style='mitre').buffer(r, join_style='mitre'))
def closing(g, r): return clean(g.buffer(r, join_style='mitre').buffer(-r, join_style='mitre'))
def drop_small(g, a=4.0): return U(*[p for p in polys(g) if p.area >= a])
def rnd(v, k=2): return round(float(v), k)
def ring(p, k=2): return [[rnd(x, k), rnd(z, k)] for x, z in list(p.exterior.coords)[:-1]]
def largest(g): return max(polys(g), key=lambda p: p.area)
def piece_at(g, x, z):
    for p in polys(g):
        if p.contains(Point(x, z)): return p
    raise SystemExit('no piece at %.1f %.1f' % (x, z))

REGION = clean(Polygon(ZONES['zones']['region']))            # west campus rebuild region (Snell guard zones)
SUBF = clean(Polygon(AREA['sub']['F']['poly'][0]))           # survey sub-area F
S2CM = U(*[Polygon(e['o'], e['h']) for e in S2['cm']])      # S2 street pieces (ground/region.js change mask)
SEED = (-107.6, 299.0)                                       # a point on the oval lawn

# ==================================================================== neighbours (edges.json, from a probe dump)
# The probe dump (fcent probe_tris.mjs, not kept) lists every low triangle (y <= 0.6) the game draws around the site,
# world space, per mesh. From it: the street surfaces that bound the plan (the ground module's sidewalks, concrete
# sidewalks, kerbs, roadway, yards, the roundabout island: the S2 streets included), the neighbours' surface heights just
# outside the plan edge (seam pins), the generic ground left under the plan (what the surfaces must clear where the
# stencil mask stays back from the edge) and core-paths' triangles (its GLB keep-out must not reach beyond the plan).
STREET_NAMES = {'ground-sidewalk', 'ground-sidewalk-conc', 'ground-curb', 'ground-road', 'ground-yard', 'ground-grass-island'}
LOW_SKIP_MODS = {'b/site-centennial-common', 'b/site-core-paths', '?'}     # the old module (replaced), core-paths (apart)
def tri_polys(T):
    out = []
    for i in range(0, len(T) - 8, 9):
        p = Polygon([(T[i], T[i + 2]), (T[i + 3], T[i + 5]), (T[i + 6], T[i + 8])])
        if p.area > 1e-6: out.append((p, (T[i + 1], T[i + 4], T[i + 7]), (T[i], T[i + 2], T[i + 3], T[i + 5], T[i + 6], T[i + 8])))
    return out
def tri_y(t, x, z):
    """height of triangle t = (poly, ys, xz) at (x, z) (barycentric)"""
    (x0, z0, x1, z1, x2, z2), ys = t[2], t[1]
    d = (z1 - z2) * (x0 - x2) + (x2 - x1) * (z0 - z2)
    if abs(d) < 1e-12: return max(ys)
    a = ((z1 - z2) * (x - x2) + (x2 - x1) * (z - z2)) / d
    b = ((z2 - z0) * (x - x2) + (x0 - x2) * (z - z2)) / d
    return a * ys[0] + b * ys[1] + (1 - a - b) * ys[2]
if PROBE:
    DUMP = json.load(open(PROBE))
    _st = []
    LOWS = []          # (triangle, mesh label) of every other surface: seams and generic ground
    CP_TRIS = []       # core-paths GLB triangles (world), [x0, y0, z0, x1, ...]
    for m in DUMP['meshes']:
        if m['mod'] == 'ground' and m['name'] in STREET_NAMES:
            _st += [t[0] for t in tri_polys(m['T'])]
        if m['mod'] == 'b/site-core-paths':
            T = m['T']; CP_TRIS += [T[i:i + 9] for i in range(0, len(T) - 8, 9)]
            continue
        if m['mod'] in LOW_SKIP_MODS or m['name'] == 'ground-base': continue
        lab = m['mod'] + ':' + (m['name'] or '')
        for t in tri_polys(m['T']):
            if max(t[1]) <= 0.35: LOWS.append((t, lab))
    STREET = closing(unary_union(_st), 0.01).simplify(0.005)
    EDGES = dict(note='generated by plan.py --probe from a dump of the game\'s low surfaces (do not edit)',
                 street=[dict(o=[[rnd(x, 3), rnd(z, 3)] for x, z in p.exterior.coords[:-1]],
                              h=[[[rnd(x, 3), rnd(z, 3)] for x, z in r.coords[:-1]] for r in p.interiors])
                         for p in polys(STREET.intersection(SUBF.buffer(12.0)))])
else:
    EDGES = json.load(open(EDGES_F))
STREET = U(*[Polygon(e['o'], e['h']) for e in EDGES['street']])

# ==================================================================== plan polygon
# SITE = sub-area F (its south edge is the region edge: the Ryder Hall seam at z 332.5 and the diagonal to the
# roundabout) minus the street surfaces (to the back of the Leon St, Forsyth St and roundabout sidewalks, whatever the
# ground module and the S2 streets draw there), the S2 change mask (Leon St, the Meserve drive with its granite kerb
# and grass strip), the building footprints shrunk 0.5 m (the paving runs under the facades), the accepted Ryder site's
# NW bed (site-ryder plan.py section 6, same formula: it stays Ryder's) and the north cut: the lawn strip west of
# Shillman Hall between its west wall and the Meserve drive is left to the generic ground (spec.md open items).
SEAM = 0.5
B_SHILLMAN, B_MESERVE, B_RYDER = bld('w29574944'), bld('w29650860'), bld('w240326474')
BLDS = U(*[g.buffer(-SEAM, join_style='mitre') for g in (B_SHILLMAN, B_MESERVE, B_RYDER)])
_FW = np.array([-120.7, 336.3]) - np.array([-152.3, 332.8]); _FW /= np.linalg.norm(_FW)
def _fz(x): return 332.8 + (x + 152.3) * _FW[1] / _FW[0]
RYDER_BED = clean(Polygon([(-152.6, _fz(-152.6) + 0.05), (-152.5, 328.4), (-150.4, 328.05), (-148.6, 328.1), (-146.6, 328.7),
                           (-144.7, 329.8), (-143.2, 331.3), (-142.4, _fz(-142.4) + 0.05)]))
NORTH_CUT = U(sbox(-160.0, 200.0, -110.6, 265.6), sbox(-160.0, 200.0, -84.0, 243.0))
SITE0 = SUBF.intersection(REGION).difference(STREET).difference(S2CM).difference(BLDS).difference(RYDER_BED).difference(NORTH_CUT)
SITE = piece_at(opening(clean(SITE0), 0.2), *SEED)
SITE = clean(SITE.simplify(0.01, preserve_topology=True))
SITE = largest(SITE)
print('plan polygon: %.1f m2, %d vertices, %d holes, bounds %s' % (SITE.area, len(SITE.exterior.coords), len(SITE.interiors),
      [rnd(v, 1) for v in SITE.bounds]))
others = sorted([p for p in polys(opening(clean(SITE0), 0.2)) if p.area > 2.0 and not p.contains(Point(*SEED))], key=lambda p: -p.area)
for p in others[:6]: print('  left out: %.1f m2 at %s' % (p.area, [rnd(v, 1) for v in p.representative_point().coords[0]]))

if DEBUG and ARGS.get('--stop') == 'site':
    import cv2
    img = cv2.imread(ARGS['--ortho']); X0, Z0, R = -165.0, 225.0, 0.15
    P = lambda c: np.array([[(x - X0) / R, (z - Z0) / R] for x, z in c], np.int32)
    for p in polys(STREET.intersection(sbox(-165, 225, -15, 345))): cv2.polylines(img, [P(p.exterior.coords)], True, (255, 0, 255), 1)
    for p in polys(S2CM.intersection(sbox(-165, 225, -15, 345))): cv2.polylines(img, [P(p.exterior.coords)], True, (0, 255, 255), 1)
    cv2.polylines(img, [P(SITE.exterior.coords)], True, (0, 0, 255), 2)
    for p in others[:6]: cv2.polylines(img, [P(p.exterior.coords)], True, (255, 128, 0), 2)
    cv2.imwrite(DEBUG, cv2.resize(img, None, fx=0.6, fy=0.6), [cv2.IMWRITE_JPEG_QUALITY, 85])
    raise SystemExit(0)

# ==================================================================== seams, generic ground, core-paths keep-out
# Seam samples every 0.5 m along the plan edge: the neighbour's surface 0.3 m outside (the highest low surface there,
# any module but this site and core-paths' dropped triangles). facade: inside a building footprint (the paving runs
# 0.5 m under the wall, pinned at 0.05); raised (>= 0.10: sidewalks 0.15, kerbs, the roundabout island, the Ryder bed
# rim): the paving meets it flush; low (0.03 .. 0.10: paths, plazas, core-paths walks beyond the plan) and grade (< 0.03:
# lawns 0.01, the drive 0.02): 2 cm over it. The stencil mask stays 3 m back from raised and low seams (MASK_IN), so a
# neighbour drawn above the mask plane is never cut by it when seen across the seam; at grade seams and facades it runs
# to the edge. Between the mask and such an edge the surfaces clear the generic ground left under them by 2 cm.
MASK_IN = 3.0
FOOT = U(B_SHILLMAN, B_MESERVE, B_RYDER)
def boundary_samples(g, step=0.5):
    out = []
    for r in [g.exterior] + list(g.interiors):
        L = r.length; n = max(8, int(math.ceil(L / step)))
        for k in range(n):
            s = (k + 0.5) * L / n
            a, b = r.interpolate(s - 0.05), r.interpolate(s + 0.05)
            tx, tz = b.x - a.x, b.y - a.y; tl = math.hypot(tx, tz) or 1.0
            p = r.interpolate(s); nx_, nz_ = tz / tl, -tx / tl
            if g.contains(Point(p.x + nx_ * 0.05, p.y + nz_ * 0.05)): nx_, nz_ = -nx_, -nz_
            out.append((p.x, p.y, nx_, nz_))
    return out
if PROBE:
    _lt = shapely.STRtree([t[0] for t, _ in LOWS])
    _cp = [(Polygon([(T[0], T[2]), (T[3], T[5]), (T[6], T[8])]), T) for T in CP_TRIS]
    _cp = [(p, T) for p, T in _cp if p.area > 1e-6]
    # core-paths keep-out (site-core-paths.js drops its GLB triangles whose centroid falls inside): the plan polygon less
    # a small hole round the centroid of every triangle that reaches outside the plan (> 0.01 m2 beyond 5 cm of its edge)
    # or the region: such a triangle stays whole (cut by the stencil inside the mask, cleared by height elsewhere)
    KEEP_CP = []
    _s5 = SITE.buffer(0.05)
    for p, T in _cp:
        c = p.centroid
        if not SITE.contains(c): continue
        if p.difference(_s5).area > 0.01 or not REGION.contains(p): KEEP_CP.append((p, T))
    CPKO = clean(SITE.difference(U(*[p.centroid.buffer(0.05) for p, _ in KEEP_CP]))) if KEEP_CP else SITE
    dropped = [(p, T) for p, T in _cp if CPKO.contains(p.centroid)]
    print('core-paths: %d triangles near the site, %d dropped inside the plan (%.1f m2), %d kept (reach beyond the plan)' % (
        len(_cp), len(dropped), sum(p.area for p, _ in dropped), len(KEEP_CP)))
    bad = [p for p, _ in dropped if not REGION.contains(p)]
    if bad: raise SystemExit('core-paths keep-out would drop %d triangles reaching outside the region' % len(bad))
    # seams
    SEAMS = []
    _fp = FOOT
    cp_out = [(p, T) for p, T in _cp if not CPKO.contains(p.centroid)]
    _ct = shapely.STRtree([p for p, _ in cp_out]) if cp_out else None
    for (x, z, nx_, nz_) in boundary_samples(SITE):
        qx, qz = x + nx_ * 0.3, z + nz_ * 0.3
        q = Point(qx, qz)
        if _fp.contains(q): SEAMS.append([rnd(x, 2), rnd(z, 2), 0.05, 'facade']); continue
        best, lab = None, None
        for i in _lt.query(q):
            t, l = LOWS[i]
            if t[0].buffer(1e-4).contains(q):
                y = tri_y(t, qx, qz)
                if best is None or y > best: best, lab = y, l
        if _ct is not None:
            for i in _ct.query(q):
                p, T = cp_out[i]
                if p.buffer(1e-4).contains(q):
                    y = tri_y((p, (T[1], T[4], T[7]), (T[0], T[2], T[3], T[5], T[6], T[8])), qx, qz)
                    if best is None or y > best: best, lab = y, 'b/site-core-paths'
        if best is None: SEAMS.append([rnd(x, 2), rnd(z, 2), 0.01, 'grade']); continue
        cls = 'raised' if best >= 0.10 else 'low' if best >= 0.03 else 'grade'
        SEAMS.append([rnd(x, 2), rnd(z, 2), rnd(best, 3), cls, lab])
    # generic ground under the plan: union per source mesh with its top height (cleared by 2 cm outside the mask)
    _gg = {}
    for t, l in LOWS:
        if t[0].intersects(SITE): _gg.setdefault(l, []).append(t)
    GEN = []
    for l, ts in sorted(_gg.items()):
        g = clean(unary_union([t[0] for t in ts]).intersection(SITE))
        if g.is_empty or g.area < 0.02: continue
        GEN.append(dict(src=l, y=rnd(max(max(t[1]) for t in ts), 3), rings=[ring(p, 2) for p in polys(g.simplify(0.02)) if p.area > 0.02]))
    for p, T in KEEP_CP:
        g = clean(p.intersection(SITE))
        if g.area > 0.005: GEN.append(dict(src='b/site-core-paths (kept)', y=rnd(max(T[1], T[4], T[7]), 3), rings=[ring(q, 2) for q in polys(g)]))
    # the trees greenery draws there now (near-LOD instances: trunk, species), so the claim keeps their species and
    # trunk positions (the west campus pass nudges a trunk off a path) where a 2024 LiDAR crown stands for them
    _tr = {}
    for it in DUMP['inst']:
        if it['mod'] != 'streetscape' or not it['name'].startswith('tree-') or 'Far' in it['name'] or 'far' in it['name']: continue
        if SITE.buffer(1.5).contains(Point(it['x'], it['z'])):
            _tr[(rnd(it['x'], 2), rnd(it['z'], 2))] = [rnd(it['x'], 2), rnd(it['z'], 2), it['name'].split('-')[1], rnd(it['s'], 3)]
    EDGES['trees'] = sorted(_tr.values(), key=lambda t: (t[1], t[0]))
    EDGES.update(seams=SEAMS, generic=GEN,
                 corepaths=dict(dropped=len(dropped), kept=[[rnd(v, 3) for v in T] for _, T in KEEP_CP],
                                keepout=[ring(p, 3) for p in polys(CPKO)],
                                holes=[[rnd(p.centroid.x, 3), rnd(p.centroid.y, 3)] for p, _ in KEEP_CP]))
    json.dump(EDGES, open(EDGES_F, 'w'), separators=(',', ':'))
    print('wrote edges.json (%.0f kB): %d seam samples (%s), %d generic ground pieces' % (
        os.path.getsize(EDGES_F) / 1024, len(SEAMS), ', '.join('%s %d' % (c, sum(1 for s in SEAMS if s[3] == c)) for c in ('facade', 'raised', 'low', 'grade')), len(GEN)))
SEAMS = EDGES['seams']
_seam_tree = shapely.STRtree([Point(s[0], s[1]) for s in SEAMS])
_chk = max(Point(s[0], s[1]).distance(SITE.exterior) for s in SEAMS[::7])
if _chk > 0.05: print('WARNING: edges.json seams are %.2f m off the plan edge: re-run with --probe' % _chk)
def seam_at(x, z):
    return SEAMS[int(_seam_tree.query_nearest(Point(x, z)))]
print('seams: ' + ', '.join('%s %.0f m' % (c, 0.5 * sum(1 for s in SEAMS if s[3] == c)) for c in ('facade', 'raised', 'low', 'grade')))
from collections import Counter
print('  neighbours: ' + ', '.join('%s %d' % kv for kv in Counter(s[4] if len(s) > 4 else s[3] for s in SEAMS).most_common(12)))
GENERIC = EDGES['generic']
for g in GENERIC: print('  generic under the plan: %-42s y %.3f  %.1f m2' % (g['src'], g['y'], sum(Polygon(r).area for r in g['rings'] if len(r) >= 3)))

# ==================================================================== surface classes
# Walks (groundplan Sidewalk): 3542 = the ring round the oval, the west bulb at the Leon St entrance, the walks to
# Forsyth St (north-east), the roundabout and Ryder Hall (east / south-east), the south walk to Ryder Hall, the nook off
# the ring's south-west side; its holes are the lawns (3543 = the lawn south of the ring, 3544 = the south-east island).
# 3710 = the round plaza north-east of the oval with its arm to Shillman Hall's door, the walk along Shillman's south
# facade and the forecourt walk along its curved facade to Forsyth St. 3442 = the Leon St sidewalk with the entrance bar
# (only the bar is inside the plan). The oval lawn = the hole of 3542 + 3710 round the seed.
# Materials (BPDA 2023 ortho colour classes, Mapillary 2026-11 Leon St / Forsyth St / roundabout views):
#  brick     3710 (plaza, arms, Shillman walks), the entrance bar (running bond, photo), the ring's inner band (1.0 m
#            along the oval) and outer band (0.9 m along the outer lawns, ring and west bulb) and the nook pad
#  concrete  the south walk to Ryder Hall (south of the ring) and the plaza south-east of the island 3544 (light grey,
#            traced from the ortho); the curbs, seat walls and skirts
#  asphalt   the rest: the ring, the west bulb (photo: asphalt, lighter in the ortho), the walks to Forsyth St, the
#            roundabout and Ryder Hall
#  lawn      everything unpaved; mulch: the entrance bed south of the bar, the Shillman east frontage beds and the
#            tree rings
G3542, G3543, G3544, G3710, G3442 = gp(3542), gp(3543), gp(3544), clean(gp(3710).buffer(0)), gp(3442)
PAVED_GP = clean(U(G3542, G3710, G3442).difference(U(G3543, G3544)))
_holes = [Polygon(r) for p in polys(U(G3542, G3710)) for r in p.interiors]
OVAL = clean([h for h in _holes if h.contains(Point(*SEED))][0])
PAVED = drop_small(clean(SITE.intersection(PAVED_GP)), 1.0)
# ---- the round plaza and the seat walls (ortho-traced), before the paving classes: the paving runs to each wall's face
# the round plaza = the largest disc inside 3710 near the old aerial centre: found on a 0.25 m grid by distance to the edge
_gx, _gz = np.meshgrid(np.arange(-96.0, -82.0, 0.25), np.arange(277.0, 291.0, 0.25))
_dd = shapely.distance(G3710.boundary, shapely.points(_gx.ravel(), _gz.ravel())) * shapely.contains_xy(G3710, _gx.ravel(), _gz.ravel())
_k = int(np.argmax(_dd)); PLAZA_C, PLAZA_R = (float(_gx.ravel()[_k]), float(_gz.ravel()[_k])), float(_dd[_k])
def arc_pts(c, r, a0, a1, n):
    return [(c[0] + r * math.cos(a0 + (a1 - a0) * k / n), c[1] + r * math.sin(a0 + (a1 - a0) * k / n)) for k in range(n + 1)]
def circle3(p1, p2, p3):
    ax, az = p1; bx, bz = p2; cx, cz = p3
    d = 2 * (ax * (bz - cz) + bx * (cz - az) + cx * (az - bz))
    ux = ((ax * ax + az * az) * (bz - cz) + (bx * bx + bz * bz) * (cz - az) + (cx * cx + cz * cz) * (az - bz)) / d
    uz = ((ax * ax + az * az) * (cx - bx) + (bx * bx + bz * bz) * (ax - cx) + (cx * cx + cz * cz) * (bx - ax)) / d
    return (ux, uz), math.hypot(ax - ux, az - uz)

# seat walls: centreline, width, the side they face (front_pt: a point on the lower ground the seat faces); heights below
# (raised areas): the front sets the seat (top = front ground + 0.45); behind a retaining wall the lawn is regraded to
# the top (0.03 under it for 0.5 m, then back up the bank at <= 35 %); a lawn in front is graded down to the seat's foot
NOOK_C, NOOK_R = (-131.9, 311.2), 2.70          # ortho white arc: (-134.6, 311.5), (-132.0, 313.95), (-129.6, 312.7)
_c, _r = circle3((-99.53, 290.80), (-96.3, 292.6), (-90.91, 297.06))
_a0, _a1 = math.atan2(290.80 - _c[1], -99.53 - _c[0]), math.atan2(297.06 - _c[1], -90.91 - _c[0])
if abs(_a1 - _a0) > math.pi: _a1 += 2 * math.pi if _a1 < _a0 else -2 * math.pi
_pa0 = math.atan2(285.23 - PLAZA_C[1], -96.94 - PLAZA_C[0]); _pa1 = math.atan2(290.00 - PLAZA_C[1], -95.21 - PLAZA_C[0])
_pr = (math.hypot(-96.94 - PLAZA_C[0], 285.23 - PLAZA_C[1]) + math.hypot(-95.21 - PLAZA_C[0], 290.00 - PLAZA_C[1])) / 2
WALLS = [
    # front = the side of `front` (a point on the lower ground the seat faces): top = ground there + 0.45
    dict(name='seatwall-oval', pts=arc_pts(_c, _r, _a0, _a1, 16), w=0.55, retain=True,
         front=None, front_pt=None,
         note='the curved seat wall on the oval\'s north-east bank facing the plaza: ortho white bar (-99.5,290.8)-(-90.9,297.1) '
              'with its shadow on the plaza side; the DEM rises 0.8 m across it (the lawn behind is held at its top)'),
    dict(name='seatwall-plaza-w', pts=arc_pts(PLAZA_C, _pr, _pa0, _pa1, 8), w=0.5, retain=True,
         front_pt=(PLAZA_C[0] + (_pr - 1.3) * math.cos((_pa0 + _pa1) / 2), PLAZA_C[1] + (_pr - 1.3) * math.sin((_pa0 + _pa1) / 2)),
         note='ortho: white arc on the plaza west rim, facing the plaza (the brick runs to its face)'),
    dict(name='seatwall-plaza-s', pts=[(-91.2, 292.85), (-86.3, 292.85)], w=0.5, retain=False, front_pt=(-88.75, 291.6),
         note='ortho: white bar on the plaza south rim, its shadow on the plaza'),
    dict(name='seatwall-nook', pts=arc_pts(NOOK_C, NOOK_R, math.radians(18), math.radians(210), 16), w=0.35, retain=True,
         front_pt=NOOK_C, note='ortho: C-shaped white wall round the pad of the nook off the ring, open to the ring (north-east)'),
]
# the oval wall faces the plaza (north-east): its front is the side of the arc nearer the plaza centre
_mid = (_a0 + _a1) / 2
WALLS[0]['front_pt'] = min([(_c[0] + (_r + k) * math.cos(_mid), _c[1] + (_r + k) * math.sin(_mid)) for k in (1.2, -1.2)],
                           key=lambda q: math.hypot(q[0] - PLAZA_C[0], q[1] - PLAZA_C[1]))
# the paving runs to the walls' faces: the plaza brick out to the west wall (the groundplan edge lies 0.3 .. 1.1 m short
# of the wall on the ortho), the strip under the south wall's face, the nook pad inside its C wall
_sect = [PLAZA_C] + arc_pts(PLAZA_C, _pr - 0.25 + 0.05, _pa0 - 0.06, _pa1 + 0.06, 12)
PLAZA_FILL = clean(U(Polygon(_sect), sbox(-91.2, 292.85 - 0.25 - 0.7, -86.3, 292.85 - 0.25 + 0.05).intersection(PAVED.buffer(0.7)))
                   .intersection(SITE))
PAVED = clean(U(PAVED, PLAZA_FILL, Point(*NOOK_C).buffer(NOOK_R - 0.175 + 0.05, 48).intersection(SITE)))
LAWN0 = drop_small(clean(SITE.difference(PAVED)), 1.0)
LAWN_OUT = clean(LAWN0.difference(OVAL.buffer(0.05)))
RING_Z = clean(OVAL.buffer(3.8, join_style='round'))
BULB_Z = Point(-135.5, 300.5).buffer(8.5)
NOOK = Point(*NOOK_C).buffer(NOOK_R + 0.3, 48)               # the brick pad in the nook (ortho), inside its seat wall
B_3710 = clean(PAVED.intersection(U(G3710, PLAZA_FILL)))
B_BAR = clean(PAVED.intersection(G3442))
B_IN = clean(PAVED.intersection(OVAL.buffer(1.0, join_style='round')).difference(OVAL))
B_OUT = clean(PAVED.intersection(LAWN_OUT.buffer(0.9, join_style='round')).intersection(U(RING_Z, BULB_Z)))
B_NOOK = clean(PAVED.intersection(NOOK))
C_SE = clean(PAVED.intersection(Polygon([(-70.9, 324.4), (-74.6, 327.6), (-72.6, 329.6), (-71.6, 332.4), (-72.2, 339.9),
    (-74.4, 342.1), (-79.9, 342.1), (-79.9, 344.9), (-69.8, 344.9), (-68.1, 339.9), (-65.5, 337.1), (-64.5, 334.4),
    (-62.2, 332.6), (-62.4, 331.8), (-64.8, 330.4), (-67.6, 329.9), (-68.8, 328.6), (-68.9, 326.9)]).buffer(0.3)))
C_STUB = clean(PAVED.intersection(sbox(-117.5, 319.0, -103.5, 334.0)).difference(OVAL.buffer(3.7, join_style='round')))
BRICK = drop_small(clean(U(B_3710, B_BAR, B_IN, B_OUT, B_NOOK)), 0.3)
CONC = drop_small(clean(U(C_SE, C_STUB).difference(BRICK)), 0.5)
ASPH = drop_small(clean(PAVED.difference(BRICK).difference(CONC)), 0.3)
# beds: the entrance bed south of the bar with the pin oak (Mapillary Leon St 2026-11: mulch, low curved concrete curb;
# ortho: dark ellipse), and the tree rings (mulch, r 1.1 m: the orange rings round the lawn trees in the 2026-11 photos)
BED_ENT = clean(shapely.affinity.scale(Point(-143.8, 308.3).buffer(1.0), 3.6, 2.4).intersection(LAWN0.buffer(-0.2)))
# the Shillman Hall east frontage, between the curved facade / its forecourt walk and the Forsyth St sidewalk: planting
# beds, not lawn (the wedge by the sidewalk, the island and the strip by the facade, the strip at the north-east
# corner). Mapillary 975177932001419, 2401834233966756, 1760165668407034, 2098489824135797 (2026-11-23): leaf-covered
# mulch with trees and red shrubs inside a low curved concrete curb, no grass; BPDA ortho 2023: brown ground under the
# trees, the island dark. The lawns along the south facade (west of x -70) and east of the south walk stay grass.
_NE_Z = sbox(-70.0, 234.0, -50.0, 259.5)
BED_NE = drop_small(clean(LAWN0.intersection(_NE_Z)), 0.3)
print('Shillman east frontage beds: %d pieces, %.1f m2' % (len(polys(BED_NE)), BED_NE.area))
print('classes: paved %.0f m2 (brick %.0f, asphalt %.0f, concrete %.0f), lawn %.0f m2 (oval %.0f)' % (
    PAVED.area, BRICK.area, ASPH.area, CONC.area, LAWN0.area, OVAL.intersection(SITE).area))

# ==================================================================== stencil masks
_cut = [Point(s[0], s[1]).buffer(MASK_IN, 12) for s in SEAMS if s[3] in ('raised', 'low')]
MASK = drop_small(opening(clean(SITE.difference(U(*_cut))), 0.3), 4.0)
BAND = clean(SITE.difference(MASK))
print('stencil mask: %.0f m2 (%d pieces); band left to height clearance: %.0f m2' % (MASK.area, len(polys(MASK)), BAND.area))

# ==================================================================== height fields
# Pins on the plan edge (seams above); the DEM (2021 bare earth, 1 m, Gaussian 1 m) inside. As on the West Village
# quads: F_full = T + harmonic(PIN - T) (the DEM relief, bent to meet every seam), H = harmonic(PIN) (the seams alone).
#   paving  FP = H + lim(0.6 (F_full - H)), lim = tanh limiter (+0.25 / -0.10): the walks keep a gentle version of their
#           real grades (the DEM drops 0.3 m toward Forsyth St and the roundabout) and stay within a few cm of grade
#           where the ground module's props stand; in the band outside the stencil mask FP clears the generic ground
#           under it (paths / plazas 0.05, core-paths' kept walks 0.045 / 0.073) by 2.5 cm
#   lawns   FP + 0.10 (concrete curb reveal, Mapillary Leon St 2026-11) + the rest of the DEM relief (F_full - FP, up to
#           1.0 on the oval: its crown is 0.9 m over the ring walk on the DEM; 0.6 elsewhere) ramped in over 3 m from
#           the lawn edge; at the plan edge the lawn meets the neighbour: 2 cm over a street sidewalk (no curb there:
#           Mapillary roundabout / Forsyth St views), at lawn / path seams the seam pin itself
#   beds    FP + 0.06 (low curved curb, photo) + relief (<= 0.20)
STEP = 0.5
GX0, GZ0 = math.floor(SITE.bounds[0]) - 2.0, math.floor(SITE.bounds[1]) - 2.0
GX1, GZ1 = math.ceil(SITE.bounds[2]) + 2.0, math.ceil(SITE.bounds[3]) + 2.0
NX, NZ = int(round((GX1 - GX0) / STEP)), int(round((GZ1 - GZ0) / STEP))
gx = GX0 + (np.arange(NX) + 0.5) * STEP; gz = GZ0 + (np.arange(NZ) + 0.5) * STEP
XX, ZZ = np.meshgrid(gx, gz)
D = DEM(DEMF)
T = D(XX.ravel(), ZZ.ravel()).reshape(XX.shape)
T = np.where(np.isfinite(T), T, np.nanmedian(T))
T = ndimage.gaussian_filter(T, 1.0 / STEP)
inside = shapely.contains_xy(SITE.buffer(0.6), XX, ZZ)
pinband = inside & ~shapely.contains_xy(SITE.buffer(-0.75), XX, ZZ)
bi = np.nonzero(pinband)
def seam_pin(s): return 0.05 if s[3] == 'facade' else s[2] if s[3] == 'raised' else s[2] + 0.02
_sp = np.array([seam_pin(s) for s in SEAMS])
_near = _seam_tree.query_nearest(shapely.points(XX[bi], ZZ[bi]))
# query_nearest on an array returns (input index, tree index) pairs; keep the first hit per input
_ii, _jj = _near
_first = np.unique(_ii, return_index=True)[1]
PIN = np.full(XX.shape, np.nan); PIN[bi[0][_ii[_first]], bi[1][_ii[_first]]] = _sp[_jj[_first]]
dom = inside
idx = -np.ones(XX.shape, int)
free = dom & np.isnan(PIN)
idx[free] = np.arange(free.sum())
n = int(free.sum())
rows, cols, vals, NB = [], [], [], []
fj, fi = np.nonzero(free)
for dj, di in ((0, 1), (0, -1), (1, 0), (-1, 0)):
    jj, ii = fj + dj, fi + di
    ok = (jj >= 0) & (jj < NZ) & (ii >= 0) & (ii < NX)
    jj2, ii2 = np.clip(jj, 0, NZ - 1), np.clip(ii, 0, NX - 1)
    nb_dom = ok & dom[jj2, ii2]
    k = idx[fj, fi]
    nf = nb_dom & free[jj2, ii2]
    rows += list(k[nf]); cols += list(idx[jj2, ii2][nf]); vals += [-1.0] * int(nf.sum())
    npn = nb_dom & ~free[jj2, ii2]
    NB.append((k[npn], jj2[npn], ii2[npn]))
    rows += list(k[nb_dom]); cols += list(k[nb_dom]); vals += [1.0] * int(nb_dom.sum())
A = (sparse.csr_matrix((vals, (rows, cols)), shape=(n, n)) + sparse.identity(n) * 1e-9).tocsc()
def harmonic(V0):
    rhs = np.zeros(n)
    for k, jj, ii in NB: np.add.at(rhs, k, V0[jj, ii])
    out = V0.copy(); out[free] = spsolve(A, rhs)
    return out
PINZ = np.where(np.isnan(PIN), 0.0, PIN)
F_FULL = np.where(dom, T + harmonic(np.where(np.isnan(PIN), 0.0, PIN - T)), 0.15)
H_PIN = np.where(dom, harmonic(PINZ), 0.15)
def lim(v, lo=0.10, hi=0.25): return np.where(v > 0, hi * np.tanh(v / hi), lo * np.tanh(v / lo))
F = np.where(dom, H_PIN + lim(0.6 * (F_FULL - H_PIN)), 0.15)
# clearance over the generic ground outside the stencil mask. The surfaces are triangulated on 1 m cells with their
# corners on this 0.5 m field, so the clearance reaches 1.5 m past the band and past every flat ground piece (y < 0.10):
# then every corner of a surface cell over visible generic ground carries it, not only the field cells on top of it
GMAX = np.full(XX.shape, -1.0)
for g in GENERIC:
    for r in g['rings']:
        if len(r) < 3: continue
        m = shapely.contains_xy(clean(Polygon(r)).buffer(1.5 if g['y'] < 0.10 else 0.35), XX, ZZ)
        GMAX[m] = np.maximum(GMAX[m], g['y'])
_band = shapely.contains_xy(BAND.buffer(1.5), XX, ZZ)
F = np.where(_band, np.maximum(F, GMAX + 0.025), F)
F = np.where(dom, np.maximum(F, 0.02), F)        # props of other modules stand at y 0: never float over the walks
print('field: %d free cells, paving y %.2f..%.2f (median %.2f), full relief %.2f..%.2f (rel. to the median pin)' % (
    n, F[dom].min(), F[dom].max(), float(np.median(F[dom])), (F_FULL[dom] - np.median(_sp)).min(), (F_FULL[dom] - np.median(_sp)).max()))
def bil(G):
    def f(x, z):
        fx = (np.asarray(x, float) - GX0) / STEP - 0.5; fz = (np.asarray(z, float) - GZ0) / STEP - 0.5
        i = np.clip(np.floor(fx).astype(int), 0, NX - 2); j = np.clip(np.floor(fz).astype(int), 0, NZ - 2)
        u = np.clip(fx - i, 0, 1); v = np.clip(fz - j, 0, 1)
        return (G[j, i] * (1 - u) + G[j, i + 1] * u) * (1 - v) + (G[j + 1, i] * (1 - u) + G[j + 1, i + 1] * u) * v
    return f
yW = bil(F)
fullf = bil(F_FULL)

# ==================================================================== raised areas: lawns, beds, curbs
# tree list first (the mulch rings go round the lawn trees), heights after
TREE_SP = {19172: ('pinoak', 'Mapillary 1678815913733718 / 2652313031882619 (2026-11-23): russet conical crown holding its '
                   'leaves at the Leon St entrance, dark crown on the leaf-off ortho')}
CROWNS = {c['id']: c for c in json.load(open(os.path.join(ROOT, 'research', 'streets', 'greenery', 'westcampus', 'crowns.json')))['crowns']}
BASE_TREES = EDGES.get('trees', [])
def crown_fit_region(x, z):
    """largest crown diameter greenery may draw at (x, z) without its crown (1.28 d / 2) reaching within 0.5 m of the
    region edge (the map outside the region must not change)"""
    return max(0.0, 2.0 * (REGION.exterior.distance(Point(x, z)) - 0.5) / 1.28)
TREES_RAW, UNCLAIMED = [], []
for i, o in enumerate(LIDAR):
    x, z = o['x'], o['z']
    if not (GX0 < x < GX1 and GZ0 < z < GZ1) or not SITE.contains(Point(x, z)): continue
    c = CROWNS.get(i)
    if c is None or c['status'] not in ('west',): continue
    h, d = float(o['height']) * FT, 2.0 * o['radius'] * FT
    if h < 3.0: continue
    # the tree greenery draws for this crown now (trunk, species)
    bt = min(BASE_TREES, key=lambda t: math.hypot(t[0] - x, t[1] - z)) if BASE_TREES else None
    bd = math.hypot(bt[0] - x, bt[1] - z) if bt else 99.0
    tx, tz, sp = (bt[0], bt[1], bt[2]) if bd < 2.5 else (x, z, None)
    TREES_RAW.append(dict(id=i, cx=x, cz=z, x=tx, z=tz, h=h, d=d, base_sp=sp, base_d=bd))
claimed_base = set()
for t in TREES_RAW:
    if t['base_d'] < 2.5: claimed_base.add((t['x'], t['z']))
# the trees greenery draws inside the plan that no claimed crown stands for stay greenery's (hole in the claim polygon):
# the Ryder-surroundings crown 19145 whose drawn crown reaches over the region edge (it must not change), and trees of the
# inventory / other passes without a 2024 crown here
KEEP_GREENERY = []
def base_crown(t):
    """the crown greenery draws for a LiDAR crown (campus / west passes: +12 %, broad crowns >= 0.6 h, upright pin oak
    >= 0.45 h, spruce >= 0.42 h)"""
    sp = TREE_SP.get(t['id'], (t['base_sp'],))[0] or 'zelkova'
    if sp == 'spruce': return max(t['d'], 0.42 * t['h'])
    return max(1.12 * t['d'], (0.45 if sp == 'pinoak' else 0.6) * t['h'])
for t in TREES_RAW[:]:
    t['db'] = base_crown(t)
    fitd = crown_fit_region(t['x'], t['z'])
    if t['db'] > fitd:
        KEEP_GREENERY.append((t['x'], t['z'], 'LiDAR %d: drawn crown %.1f m reaches the region edge (fit %.1f)' % (t['id'], t['db'], fitd)))
        TREES_RAW.remove(t)
for bt in BASE_TREES:
    if (bt[0], bt[1]) not in claimed_base and SITE.contains(Point(bt[0], bt[1])):
        KEEP_GREENERY.append((bt[0], bt[1], '%s (no 2024 crown within 2.5 m)' % bt[2]))
print('trees: %d claimed (2024 LiDAR crowns in the plan), %d left to greenery: %s' % (
    len(TREES_RAW), len(KEEP_GREENERY), '; '.join('(%.1f, %.1f) %s' % k for k in KEEP_GREENERY)))
# one claim tree per baseline trunk (two crowns matched to the same trunk: the farther one stands at its own crown
# centre); a trunk on a walk (crown centre over the paving) moves onto the lawn (<= 3 m, 0.5 m clear of the paving)
_by_base = {}
for t in TREES_RAW:
    if t['base_d'] < 2.5: _by_base.setdefault((t['x'], t['z']), []).append(t)
for k, ts in _by_base.items():
    for t in sorted(ts, key=lambda q: q['base_d'])[1:]:
        t['x'], t['z'], t['base_d'] = t['cx'], t['cz'], 99.0
_TRUNK_OK = clean(LAWN0.buffer(-0.5))
for t in TREES_RAW:
    t['moved'] = 0.0
    if _TRUNK_OK.contains(Point(t['x'], t['z'])) or not PAVED.buffer(0.3).contains(Point(t['x'], t['z'])): continue
    for r in (0.5, 1.0, 1.5, 2.0, 2.5, 3.0):
        hit = [(t['x'] + r * math.cos(k * math.pi / 8), t['z'] + r * math.sin(k * math.pi / 8)) for k in range(16)]
        hit = [q for q in hit if _TRUNK_OK.contains(Point(*q))]
        if hit:
            q = min(hit, key=lambda q: math.hypot(q[0] - t['cx'], q[1] - t['cz']))
            t['moved'] = math.hypot(q[0] - t['x'], q[1] - t['z']); t['x'], t['z'] = q
            break
print('  trunks moved off the walks: %s' % (', '.join('LiDAR %d %.1f m' % (t['id'], t['moved']) for t in TREES_RAW if t['moved'] > 0) or '-'))
LAWN = clean(LAWN0.difference(BED_ENT).difference(BED_NE))
BED = U(BED_ENT, BED_NE)
RAISED0 = U(LAWN, BED)
CURB = clean(RAISED0.intersection(PAVED.buffer(0.15, join_style='mitre')))
LAWN = clean(LAWN.difference(CURB)); BED = clean(BED.difference(CURB))
# tree rings (mulch) round the trunks standing on lawn, clear of the curbs
RINGS = clean(U(*[Point(t['x'], t['z']).buffer(1.1, 16) for t in TREES_RAW if LAWN.buffer(-0.3).contains(Point(t['x'], t['z']))])
              .intersection(LAWN.buffer(-0.25)))
LAWN = clean(LAWN.difference(RINGS))
RAISED = U(LAWN, BED, CURB, RINGS)
_rm = shapely.contains_xy(RAISED, XX, ZZ)
_lm = shapely.contains_xy(U(LAWN, RINGS), XX, ZZ)
_om = shapely.contains_xy(OVAL.buffer(0.3), XX, ZZ)
D_IN = np.clip(ndimage.distance_transform_edt(_rm) * STEP - 0.5 * STEP, 0, None)
# distance to the plan edge where a street / path neighbour is (not facades)
_edge_pts = [Point(s[0], s[1]) for s in SEAMS if s[3] != 'facade']
_ed = shapely.STRtree(_edge_pts)
_nearE = _ed.query_nearest(shapely.points(XX.ravel(), ZZ.ravel()), return_distance=True)
D_EDGE = np.full(XX.size, 99.0); D_EDGE[_nearE[0][0]] = _nearE[1]; D_EDGE = D_EDGE.reshape(XX.shape)
_ecls = np.array([1 if s[3] == 'raised' else 0 for s in SEAMS if s[3] != 'facade'])
E_RAISED = np.zeros(XX.size); E_RAISED[_nearE[0][0]] = _ecls[_nearE[0][1]]; E_RAISED = E_RAISED.reshape(XX.shape)
OFF_EDGE = np.where(E_RAISED > 0, 0.02, 0.0)
REVEAL = np.where(shapely.contains_xy(BED.buffer(0.3), XX, ZZ) & ~_lm, 0.06, 0.10)
OFF = OFF_EDGE + (REVEAL - OFF_EDGE) * np.clip(D_EDGE / 1.0, 0, 1)
CAP = np.where(_om, 1.0, np.where(_lm, 0.6, 0.2))
RL = F + OFF + np.clip(F_FULL - F - OFF, 0, CAP) * np.clip(D_IN / 3.0, 0, 1)
def _gnd0(x, z):
    """ground before the wall regrade: raised field on lawns / beds, paving elsewhere"""
    x = np.atleast_1d(np.asarray(x, float)); z = np.atleast_1d(np.asarray(z, float))
    r = shapely.contains_xy(RAISED, x, z)
    return np.where(r, bil(RL)(x, z), yW(x, z))
def _side(ln, x, z):
    p = Point(x, z); sp_ = ln.project(p)
    a, b = ln.interpolate(max(0, sp_ - 0.05)), ln.interpolate(min(ln.length, sp_ + 0.05)); q = ln.interpolate(sp_)
    return 1 if (b.x - a.x) * (z - q.y) - (b.y - a.y) * (x - q.x) > 0 else -1
for W in WALLS:
    ln = LineString(W['pts'])
    fp = W['front_pt']; fs = _side(ln, *fp)
    # the oval wall: front level = the lowest lawn on its ring side within 3 m (the foot of the DEM bank)
    if W['name'] == 'seatwall-oval':
        oc = ln.offset_curve(fs * 2.5)
        pts_ = [oc.interpolate(t, normalized=True) for t in np.linspace(0, 1, 9)]
        W['front'] = float(np.min(_gnd0([q.x for q in pts_], [q.y for q in pts_])))
    else:                                                # the foot: 0.3 m in front of the face
        oc = ln.offset_curve(fs * (W['w'] / 2 + 0.3))
        pts_ = [oc.interpolate(t, normalized=True) for t in np.linspace(0.05, 0.95, 9)]
        W['front'] = float(np.median(_gnd0([q.x for q in pts_], [q.y for q in pts_])))
    W['top'] = W['front'] + 0.45
    m = shapely.contains_xy(ln.buffer(4.0), XX, ZZ) & _rm
    for j, i in zip(*np.nonzero(m)):
        x, z = XX[j, i], ZZ[j, i]
        d = max(0.0, ln.distance(Point(x, z)) - W['w'] / 2)
        if _side(ln, x, z) != fs:                        # behind: held at the wall top, then back up the bank
            if W['retain']: RL[j, i] = min(RL[j, i], W['top'] - 0.03 + 0.35 * max(0.0, d - 0.5))
        else:                                            # in front: down to the seat's foot
            RL[j, i] = min(RL[j, i], W['front'] + 0.15 * max(0.0, d - 0.3))
yR = bil(RL)
print('lawns: %.0f m2 (oval crown %.2f over its ring walk), beds %.0f m2, curbs %.0f m2, tree rings %d (%.0f m2)' % (
    LAWN.area, float(RL[_om].max() - np.percentile(F[_om & (D_IN < 1.0)], 50)), BED.area, CURB.area, len(polys(RINGS)), RINGS.area))

# ==================================================================== meshing
# one merged mesh per material (build_blend.py: objects pit_cc_<material>, never cut by the stencil); 6 materials.
# The ground surfaces take the campus surface classes of the shared material library (src/world/lib/surfMap.js: world-
# space procedural pavers / detail sets, one tone per class toned to the owner's photos, the lawn follows the season):
# the GLB materials carry userData (glTF extras) libName 'surf:<class>' / surf, as lib/surfaces.js tags them for the
# other sites, so this site's brick, asphalt, lawn and mulch read exactly like core-paths' and the ground's next to it.
# The fixtures (chairs, bollards, bins, flagpole, flag) share one palette material (no library).
_sm = open(os.path.join(ROOT, 'src', 'world', 'lib', 'surfMap.js')).read()
SURF = json.loads(_sm[_sm.index('{'):_sm.rindex('}') + 1])['classes']
def surf_mat(name, cls, rough):
    c = SURF[cls]
    m = dict(name=name, color=c.get('f') if c.get('mode') == 'replace' else c['tone'], rough=c.get('rough', rough),
             extras=dict(libName='surf:' + cls, surf=cls))
    if c.get('f'): m['extras'].update(libF=c['f'], libJ=c.get('j', c['f']))
    return m
PALETTE = ['#1c1d1f', '#d9dbde', '#c9a646', '#1f8e9a', '#4f9a3a', '#e07a2a', '#c03a2e', '#e6b92a', '#2f5fa8', '#8d8f93']
PAL = {k: i for i, k in enumerate(['black', 'white', 'gold', 'teal', 'green', 'orange', 'red', 'yellow', 'blue', 'grey'])}
MATS = {
    'lawn': surf_mat('cc-lawn-turf', 'lawn', 0.95),
    'brick': surf_mat('cc-brick-paver', 'brick', 0.85),
    'asphalt': surf_mat('cc-asphalt-walk', 'asphalt', 0.9),
    'concrete': surf_mat('cc-concrete-walk', 'concrete', 0.85),
    'mulch': surf_mat('cc-mulch-bed', 'mulch', 1.0),
    'paint': dict(name='cc-fixture-paint', color='#ffffff', rough=0.55, tex='palette', palette=PALETTE),
}
OUT = {k: dict(v=[], f=[], uv=[]) for k in MATS}
def add_tri(mat, a, b, c, uvs=None):
    """triangle in game coords (x, y, z), counter-clockwise seen from above / from outside"""
    m = OUT[mat]; i0 = len(m['v']) // 3
    for p in (a, b, c): m['v'] += [rnd(p[0], 3), rnd(p[1], 3), rnd(p[2], 3)]
    m['f'] += [i0, i0 + 1, i0 + 2]
    if uvs is None: uvs = [(p[0], -p[2]) for p in (a, b, c)]
    for u in uvs: m['uv'] += [rnd(u[0], 4), rnd(u[1], 4)]
def add_quad(mat, a, b, c, d, uvs=None):
    add_tri(mat, a, b, c, uvs[:3] if uvs else None); add_tri(mat, a, c, d, [uvs[0], uvs[2], uvs[3]] if uvs else None)
def grid_pieces(g, cell):
    if g.is_empty: return []
    x0, z0, x1, z1 = g.bounds
    xs = np.arange(math.floor(x0 / cell) * cell, x1, cell); zs = np.arange(math.floor(z0 / cell) * cell, z1, cell)
    XC, ZC = np.meshgrid(xs, zs)
    boxes = shapely.box(XC.ravel(), ZC.ravel(), XC.ravel() + cell, ZC.ravel() + cell)
    hit = shapely.STRtree(boxes).query(g, predicate='intersects')
    return [p for p in shapely.intersection(boxes[hit], g) if not p.is_empty]
def tris_of(piece):
    out = []
    for p in polys(piece):
        if p.area < 1e-4: continue
        try: tc = shapely.constrained_delaunay_triangles(p)
        except Exception: continue
        for t in tc.geoms:
            c = list(t.exterior.coords)[:3]
            if Polygon(c).area < 1e-6: continue
            a2 = (c[1][0] - c[0][0]) * (c[2][1] - c[0][1]) - (c[2][0] - c[0][0]) * (c[1][1] - c[0][1])
            if a2 > 0: c = [c[0], c[2], c[1]]     # x-z plane: counter-clockwise seen from +y means negative a2
            out.append(c)
    return out
def surface(mat, g, yfn, cell, uvfn=None, wrap=None):
    ntri = 0
    for p in polys(g):
        for piece in grid_pieces(p, cell):
            for c in tris_of(piece):
                xs = np.array([q[0] for q in c]); zs = np.array([q[1] for q in c])
                ys = yfn(xs, zs)
                P3 = [(xs[k], float(ys[k]), zs[k]) for k in range(3)]
                uvs = [uvfn(q[0], q[2]) for q in P3] if uvfn else None
                if uvs and wrap:
                    us = [u[0] for u in uvs]
                    if max(us) - min(us) > wrap / 2: uvs = [(u[0] + (wrap if u[0] < wrap / 2 else 0), u[1]) for u in uvs]
                add_tri(mat, *P3, uvs=uvs)
                ntri += 1
    return ntri
def densify_ring(coords, step=1.0):
    out = []
    for a, b in zip(coords[:-1], coords[1:]):
        L = math.hypot(b[0] - a[0], b[1] - a[1]); k = max(1, int(math.ceil(L / step)))
        for s in range(k): out.append((a[0] + (b[0] - a[0]) * s / k, a[1] + (b[1] - a[1]) * s / k))
    out.append(coords[-1])
    return out
def faces(mat, g, ytop, ybot_fn, step=1.0):
    """vertical faces along every ring of g: from ybot_fn(mx, mz, a, b) up to ytop(x, z); normals point out of g"""
    n = 0
    for p in polys(g):
        for ri, r in enumerate([p.exterior] + list(p.interiors)):
            cs = list(r.coords)
            if len(cs) < 4: continue
            ccw = shapely.is_ccw(r)
            for a, b in zip(densify_ring(cs, step)[:-1], densify_ring(cs, step)[1:]):
                L = math.hypot(b[0] - a[0], b[1] - a[1])
                if L < 1e-3: continue
                tx, tz = (b[0] - a[0]) / L, (b[1] - a[1]) / L
                nx_, nz_ = (tz, -tx) if ccw else (-tz, tx)
                if ri > 0: nx_, nz_ = -nx_, -nz_
                mx, mz = (a[0] + b[0]) / 2 + nx_ * 0.04, (a[1] + b[1]) / 2 + nz_ * 0.04
                ya_t, yb_t = float(ytop(np.array([a[0]]), np.array([a[1]]))[0]), float(ytop(np.array([b[0]]), np.array([b[1]]))[0])
                bot = ybot_fn(mx, mz, a, b)
                if bot is None: continue
                ya_b, yb_b = bot
                if ya_t - ya_b < 0.005 and yb_t - yb_b < 0.005: continue
                A3, B3, C3, D3 = (a[0], ya_b, a[1]), (b[0], yb_b, b[1]), (b[0], yb_t, b[1]), (a[0], ya_t, a[1])
                uvs = [(0.0, ya_b), (L, yb_b), (L, yb_t), (0.0, ya_t)]
                e1 = (B3[0] - A3[0], B3[1] - A3[1], B3[2] - A3[2]); e2 = (D3[0] - A3[0], D3[1] - A3[1], D3[2] - A3[2])
                cr = (e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0])
                if cr[0] * nx_ + cr[2] * nz_ < 0: add_quad(mat, B3, A3, D3, C3, [uvs[1], uvs[0], uvs[3], uvs[2]])
                else: add_quad(mat, A3, B3, C3, D3, uvs)
                n += 1
    return n
SKIRT_Y = -0.30
_site_in = SITE.buffer(0.01)
_paved_pt = PAVED.buffer(0.005)
def bot_edge(mx, mz, a, b):
    """skirt down below the neighbour at the plan edge (seen across a seam no gap opens under the edge)"""
    return (SKIRT_Y, SKIRT_Y) if not _site_in.contains(Point(mx, mz)) else None
def bot_curb(mx, mz, a, b):
    if _paved_pt.contains(Point(mx, mz)):
        return float(yW(np.array([a[0]]), np.array([a[1]]))[0]), float(yW(np.array([b[0]]), np.array([b[1]]))[0])
    return bot_edge(mx, mz, a, b)
CELL = 1.0
cnt = {}
cnt['lawn'] = surface('lawn', LAWN, yR, CELL)
cnt['mulch'] = surface('mulch', U(BED, RINGS), yR, CELL)
cnt['asphalt'] = surface('asphalt', ASPH, yW, CELL)
cnt['concrete'] = surface('concrete', CURB, yR, CELL) + surface('concrete', CONC, yW, CELL)
cnt['brick'] = surface('brick', BRICK, yW, CELL)
nf = faces('concrete', CURB, yR, bot_curb)
nf += faces('lawn', U(LAWN, RINGS), yR, bot_edge)
nf += faces('mulch', BED, yR, bot_edge)
nf += faces('brick', BRICK, yW, bot_edge) + faces('asphalt', ASPH, yW, bot_edge) + faces('concrete', CONC, yW, bot_edge)
print('surfaces: %s triangles, %d faces; round plaza centre (%.2f, %.2f) r %.2f' % (cnt, nf, PLAZA_C[0], PLAZA_C[1], PLAZA_R))

# ==================================================================== site furniture (ortho-traced, photos)
def ground_at(x, z):
    p = Point(x, z)
    return float((yR if RAISED.buffer(0.05).contains(p) else yW)(np.array([x]), np.array([z]))[0])
def pal_uv(key):
    k = PAL[key]; col, row = k % 8, k // 8
    return ((col * 16 + 8) / 128.0, 1.0 - (row * 16 + 8) / 128.0)
def add_box(mat, c, size, yaw=0.0, uv=None, tilt=0.0):
    """box centred c = (x, y, z), size (sx, sy, sz) in its own frame (x right, z forward), pitched by tilt about its x
    axis, then yawed (radians, about y; yaw 0: forward = +z)"""
    sx, sy, sz = [s / 2 for s in size]
    V = [(-sx, -sy, -sz), (sx, -sy, -sz), (sx, sy, -sz), (-sx, sy, -sz), (-sx, -sy, sz), (sx, -sy, sz), (sx, sy, sz), (-sx, sy, sz)]
    ct, st = math.cos(tilt), math.sin(tilt); cy, syw = math.cos(yaw), math.sin(yaw)
    W = []
    for x, y, z in V:
        y, z = y * ct - z * st, y * st + z * ct
        x, z = x * cy + z * syw, -x * syw + z * cy
        W.append((c[0] + x, c[1] + y, c[2] + z))
    Fc = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (3, 7, 6, 2), (0, 4, 7, 3), (1, 2, 6, 5)]
    for f in Fc:
        uvs = [uv] * 4 if uv else None
        add_quad(mat, W[f[0]], W[f[1]], W[f[2]], W[f[3]], uvs)
def add_cyl(mat, x, z, y0, y1, r0, r1, n=10, uv=None, cap=True):
    for k in range(n):
        a0, a1 = 2 * math.pi * k / n, 2 * math.pi * (k + 1) / n
        A = (x + r0 * math.cos(a0), y0, z + r0 * math.sin(a0)); B = (x + r0 * math.cos(a1), y0, z + r0 * math.sin(a1))
        C = (x + r1 * math.cos(a1), y1, z + r1 * math.sin(a1)); Dd = (x + r1 * math.cos(a0), y1, z + r1 * math.sin(a0))
        add_quad(mat, A, Dd, C, B, [uv] * 4 if uv else None)
        if cap: add_tri(mat, (x, y1, z), C, Dd, [uv] * 3 if uv else None)
COLL, TOPS, FURN = [], [], []
def seat_wall(W):
    """precast concrete seat wall along its centreline: level top (WALLS: the front ground + 0.45), footing 0.1 m into
    the ground; the lawn behind a retaining wall was regraded to its top (raised field above)"""
    ln = LineString(W['pts']); top = W['top']
    poly = clean(ln.buffer(W['w'] / 2, cap_style='flat', join_style='round'))
    g = np.array([ground_at(x, z) for x, z in ln.coords])
    surface('concrete', poly, lambda x, z: np.full(np.shape(x), top), 0.6)
    faces('concrete', poly, lambda x, z: np.full(np.shape(x), top), lambda mx, mz, a, b: (ground_at(*a) - 0.10, ground_at(*b) - 0.10), step=0.5)
    COLL.append(dict(name=W['name'], pts=ring(poly, 3) + [ring(poly, 3)[0]], y0=rnd(float(g.min()) - 0.1, 3), y1=rnd(top, 3)))
    TOPS.append(dict(poly=ring(poly, 3), y=rnd(top, 3)))
    FURN.append('%s: %.1f m long, %.2f wide, top %.2f, %.2f over its front ground, %s: %s' % (
        W['name'], ln.length, W['w'], top, top - W['front'], 'retaining (lawn behind regraded)' if W['retain'] else 'freestanding', W['note']))
    return poly
for W in WALLS: seat_wall(W)
# flagpole: the thin shadow line on the ortho ends at (-96.24, 295.09) on the lawn behind the seat wall (11 m shadow,
# seat wall shadow ratio 1.1 -> ~10 m pole); the flag seen over the oval from Leon St (Mapillary 2026-11-23)
FX, FZ = -96.24, 295.09
fy0 = ground_at(FX, FZ)
add_cyl('concrete', FX, FZ, fy0 - 0.1, fy0 + 0.12, 0.45, 0.45, 16)
add_cyl('paint', FX, FZ, fy0 + 0.12, fy0 + 10.4, 0.085, 0.045, 12, uv=pal_uv('white'), cap=False)
add_cyl('paint', FX, FZ, fy0 + 10.4, fy0 + 10.55, 0.09, 0.0, 8, uv=pal_uv('gold'), cap=False)
# flag 1.8 x 0.95 m, flying east, a few soft folds (u 0..1 along the fly, v 0..0.5 the flag rows of the palette image)
_fl, _fh, _ft = 1.8, 0.95, fy0 + 10.3
_nfold = 6
for k in range(_nfold):
    u0, u1 = k / _nfold, (k + 1) / _nfold
    x0_, x1_ = FX + 0.06 + u0 * _fl, FX + 0.06 + u1 * _fl
    z0_, z1_ = FZ + 0.07 * math.sin(u0 * math.pi * 2.2), FZ + 0.07 * math.sin(u1 * math.pi * 2.2)
    dy0, dy1 = 0.06 * u0 * u0, 0.06 * u1 * u1
    A3, B3 = (x0_, _ft - _fh - dy0, z0_), (x1_, _ft - _fh - dy1, z1_)
    C3, D3 = (x1_, _ft - dy1, z1_), (x0_, _ft - dy0, z0_)
    uv = [(u0, 0.0), (u1, 0.0), (u1, 0.5), (u0, 0.5)]
    add_quad('paint', A3, B3, C3, D3, uv)
    add_quad('paint', B3, A3, D3, C3, [uv[1], uv[0], uv[3], uv[2]])
COLL.append(dict(name='flagpole', pts=[[rnd(FX + 0.45 * math.cos(a), 3), rnd(FZ + 0.45 * math.sin(a), 3)] for a in np.linspace(0, 2 * math.pi, 9)],
                 y0=rnd(fy0 - 0.1, 3), y1=rnd(fy0 + 10.5, 3)))
FURN.append('flagpole at (%.2f, %.2f): 10.4 m, base ring 0.9 m, flag 1.8 x 0.95 m (ortho shadow; Mapillary Leon St 2026-11-23)' % (FX, FZ))
# Leon St entrance bar (Mapillary 1678815913733718 / 2652313031882619 / 1982906649347545, 2026-11-23; BPDA 2023 ortho).
# Bollards: four black posts in a row across the entrance at the back of the Leon St sidewalk (photos). The ortho shows
# their four dark marks (0.3 m wide, 0.45 .. 0.75 m long, along z) at x -149.5 .. -150.1: the posts stand at their south
# ends. That is on the sidewalk side of the plan edge (S2's sidewalk at 0.15 and the semicircle its change mask takes out
# of the bar at 0.05), so each post runs from y 0 (under either) to a 0.90 body top and a 0.1 m domed cap.
# Bins: the ortho's dark pair at the bar's south edge (x -146.6 .. -145.3, z 300.5 .. 301.5, 2023); the photos show
# black, green, black in one row there, the green compost bin lamps-furniture's (at (-145.2, 300.8)): the two black
# bins flank it at x -145.9 and -144.5, z 301.2 (0.6 x 0.6 x 1.0 m). The blue-light phone stands behind them (ortho:
# its 2.4 m shadow line ending at (-144.9, 302.2)), lamps-furniture's.
BOLLARDS = [(-149.5, 295.4), (-149.8, 297.2), (-149.8, 299.0), (-150.1, 300.5)]
BINS = [(-145.9, 301.2), (-144.5, 301.2)]
for k, (x, z) in enumerate(BOLLARDS):
    add_cyl('paint', x, z, 0.0, 0.90, 0.1, 0.1, 10, uv=pal_uv('black'), cap=False)
    add_cyl('paint', x, z, 0.90, 1.00, 0.1, 0.03, 10, uv=pal_uv('black'), cap=True)
    COLL.append(dict(name='bollard%d' % k, pts=[[rnd(x - 0.12, 3), rnd(z - 0.12, 3)], [rnd(x + 0.12, 3), rnd(z - 0.12, 3)],
                     [rnd(x + 0.12, 3), rnd(z + 0.12, 3)], [rnd(x - 0.12, 3), rnd(z + 0.12, 3)], [rnd(x - 0.12, 3), rnd(z - 0.12, 3)]],
                     y0=0.0, y1=1.0))
for k, (x, z) in enumerate(BINS):
    assert PAVED.buffer(-0.3).contains(Point(x, z)), 'bin %d off the bar' % k
    y0 = ground_at(x, z)
    add_box('paint', (x, y0 + 0.5, z), (0.6, 1.0, 0.6), 0.0, uv=pal_uv('black'))
    COLL.append(dict(name='bin%d' % k, pts=[[rnd(x - 0.32, 3), rnd(z - 0.32, 3)], [rnd(x + 0.32, 3), rnd(z - 0.32, 3)],
                     [rnd(x + 0.32, 3), rnd(z + 0.32, 3)], [rnd(x - 0.32, 3), rnd(z + 0.32, 3)], [rnd(x - 0.32, 3), rnd(z - 0.32, 3)]],
                     y0=rnd(y0, 3), y1=rnd(y0 + 1.0, 3)))
FURN.append('entrance bar: 4 bollards at the back of the Leon St sidewalk (%s; ortho marks, %.1f .. %.1f m outside the plan edge), '
            '2 black bins at its south edge (%s; ortho, photos)' % (
                ', '.join('(%.1f, %.1f)' % b for b in BOLLARDS), min(SITE.exterior.distance(Point(*b)) for b in BOLLARDS),
                max(SITE.exterior.distance(Point(*b)) for b in BOLLARDS), ', '.join('(%.1f, %.1f)' % b for b in BINS)))
# Adirondack chairs on the oval (Mapillary 2026-11: teal, green, orange, red, yellow chairs in loose groups; ortho:
# coloured dots across the lawn): 16 chairs in four groups, each facing its group centre
def adirondack(x, z, yaw, col):
    y0 = ground_at(x, z); uv = pal_uv(col)
    fw = lambda u, v: (x + u * math.cos(yaw) + v * math.sin(yaw), z - u * math.sin(yaw) + v * math.cos(yaw))
    def part(u, y, v, size, tilt=0.0):
        px, pz = fw(u, v); add_box('paint', (px, y0 + y, pz), size, yaw, uv=uv, tilt=tilt)
    part(0, 0.33, 0.05, (0.62, 0.04, 0.55), tilt=-0.12)                     # seat, sloped back
    for k in range(5):                                                       # back slats, fanned
        part(-0.24 + 0.12 * k, 0.66, -0.3, (0.09, 0.78, 0.025), tilt=0.38)
    part(-0.34, 0.6, 0.02, (0.11, 0.03, 0.74)); part(0.34, 0.6, 0.02, (0.11, 0.03, 0.74))   # wide arms
    for su, sv, hh in ((-0.3, 0.3, 0.6), (0.3, 0.3, 0.6), (-0.3, -0.22, 0.38), (0.3, -0.22, 0.38)):
        part(su, hh / 2, sv, (0.05, hh, 0.06))
    cs = [fw(u, v) for u, v in ((-0.42, -0.5), (0.42, -0.5), (0.42, 0.45), (-0.42, 0.45))]
    COLL.append(dict(name='chair', pts=[[rnd(a, 3), rnd(b, 3)] for a, b in cs + cs[:1]], y0=rnd(y0, 3), y1=rnd(y0 + 0.9, 3)))
CHAIR_GROUPS = [((-114.5, 294.5), ['teal', 'orange', 'yellow', 'green'], 0.3), ((-103.0, 308.0), ['red', 'teal', 'yellow', 'orange'], 1.1),
                ((-93.0, 304.5), ['green', 'red', 'orange', 'teal'], 2.0), ((-121.5, 304.5), ['yellow', 'green', 'red', 'teal'], 0.7)]
nch = 0
for (gcx, gcz), cols_, a0 in CHAIR_GROUPS:
    for k, col in enumerate(cols_):
        a = a0 + k * math.pi / 2 + 0.25 * math.sin(7 * k + gcx)
        x, z = gcx + 1.7 * math.cos(a), gcz + 1.7 * math.sin(a)
        if not OVAL.buffer(-1.5).contains(Point(x, z)): continue
        adirondack(x, z, math.atan2(gcx - x, gcz - z), col); nch += 1
FURN.append('%d Adirondack chairs on the oval in four groups (photos 2026-11; ortho dots)' % nch)
print('furniture:\n  ' + '\n  '.join(FURN))

# ==================================================================== trees (greenery claim)
# trunk: the tree greenery draws for the crown now (same trunk, same species; moved off a walk above), else the crown
# centre; species: evidence (TREE_SP) > the baseline's > zelkova; crown: the baseline's drawn crown (greenery's campus /
# west rule), within the region fit; height: LiDAR (spruce <= 18 m, as greenery); base: the surface under the trunk
TREES = []
for t in TREES_RAW:
    sp = TREE_SP.get(t['id'], (t['base_sp'],))[0] or 'zelkova'
    d = min(t['db'], crown_fit_region(t['x'], t['z']))
    h = min(t['h'], 18.0) if sp == 'spruce' else t['h']
    TREES.append(dict(x=rnd(t['x']), z=rnd(t['z']), y=rnd(ground_at(t['x'], t['z']), 3), a=sp, h=rnd(h, 1), d=rnd(d, 1),
                      col=2 if sp == 'pinoak' else 4, lidar=t['id']))
with open(os.path.join(HERE, 'trees.csv'), 'w') as f:
    f.write('lidar_2024_id,x,z,base_y,species,h_m,crown_d_m,species_source,trunk_source,moved_m\n')
    for t, r in zip(TREES, TREES_RAW):
        f.write('%d,%.2f,%.2f,%.3f,%s,%.1f,%.1f,%s,%s,%.1f\n' % (
            t['lidar'], t['x'], t['z'], t['y'], t['a'], t['h'], t['d'],
            'evidence' if r['id'] in TREE_SP else 'greenery baseline' if r['base_sp'] else 'default',
            'greenery baseline trunk' if r['base_d'] < 2.5 else 'LiDAR crown centre', r['moved']))
    for x, z, why in KEEP_GREENERY:
        f.write('-,%.2f,%.2f,-,-,-,-,-,left to greenery: %s,0\n' % (x, z, why.replace(',', ';')))

# ==================================================================== runtime data (plan.json)
def hole_free(g):
    """split polygons with holes by vertical cuts through each hole (ShapeGeometry / pointInPoly take plain rings)"""
    out, todo = [], polys(g)
    while todo:
        p = todo.pop()
        if not p.interiors: out.append(p); continue
        hx = p.interiors[0].centroid.x
        x0, z0, x1, z1 = p.bounds
        for half in (sbox(x0 - 1, z0 - 1, hx, z1 + 1), sbox(hx, z0 - 1, x1 + 1, z1 + 1)):
            todo += polys(clean(p.intersection(half)))
    return [q for q in out if q.area > 0.05]
def rings_of(g, tol, k=2):
    """plain rings (hole-free pieces), simplified and rounded, each a valid polygon (a piece that pinches when simplified
    loses its slivers and is tried again)"""
    out, todo = [], [(p, 0) for p in hole_free(g)]
    while todo:
        p, n = todo.pop()
        r = ring(p.simplify(tol, preserve_topology=True), k)
        if len(r) >= 3 and Polygon(r).is_valid: out.append(r); continue
        if n >= 3: continue
        for q in polys(opening(clean(Polygon(r)), 0.005)):
            todo += [(t, n + 1) for t in hole_free(q) if t.area > 0.05]
    return out
MASKS = rings_of(MASK, 0.01, 3)
PITS = rings_of(SITE, 0.005, 3)
RAISED_P = rings_of(RAISED, 0.005, 3)
# height fields on the plan grid (cell centres GX0 + (i + 0.5) STEP): the bilinear the GLB surfaces were sampled from
RBASE = 0.5
_rv = RL[_rm]
assert _rv.min() - RBASE > -1.27 and _rv.max() - RBASE < 1.27, (float(_rv.min()), float(_rv.max()))
FV = np.clip(np.round(F * 100), -127, 127).astype(np.int8)
RV = np.clip(np.round((RL - RBASE) * 100), -127, 127).astype(np.int8)
# core-paths keep-out (site-core-paths.js filter): the plan polygon less 5 cm holes at the centroids of the 14 core-paths
# triangles that reach beyond the plan (they stay; edges.json), so exactly the 171 triangles (996 m2) inside go
CP_HOLES = [Point(*h).buffer(0.05, 8) for h in EDGES['corepaths']['holes']]
CPKO = clean(SITE.difference(U(*CP_HOLES)))
assert len(polys(CPKO)) == 1
CLAIM = clean(SITE.difference(U(*[Point(x, z).buffer(0.8, 16) for x, z, _ in KEEP_GREENERY])))
plan = dict(
    note='generated by research/buildings/site-centennial-common/plan.py; do not edit',
    seam=dict(rule=SEAM, mask_in=MASK_IN, doc='spec.md: plan polygon = survey sub-area F to the back of the street '
              'sidewalks (ground module + S2), the S2 change mask, facades - 0.5 m, the Ryder site bed and the region '
              'edge (Ryder seam z 332.5); stencil mask 3 m back from raised / low seams; surfaces meet raised seams '
              'flush, clear low / grade seams and the generic ground left outside the mask by 2 .. 2.5 cm'),
    plan=ring(SITE, 3), masks=MASKS, pits=PITS, raised=RAISED_P,
    field=dict(x0=rnd(GX0 + STEP / 2, 3), z0=rnd(GZ0 + STEP / 2, 3), step=STEP, nx=NX, nz=NZ, rbase=RBASE,
               cm=base64.b64encode(FV.tobytes()).decode(), raised=base64.b64encode(RV.tobytes()).decode()),
    tops=TOPS, colliders=COLL, trees=TREES, claim=rings_of(CLAIM, 0.02, 3),
    corePathsKeepOut=[dict(o=ring(CPKO, 3), h=[ring(Polygon(r), 3) for r in CPKO.interiors])],
)
if not PROBE and not ARGS.get('--dry'):
    os.makedirs(OUT_DIR, exist_ok=True)
    json.dump(plan, open(os.path.join(OUT_DIR, 'plan.json'), 'w'), separators=(',', ':'))
    geo = dict(note='generated by plan.py (Blender input)', mats=MATS, meshes=OUT)
    json.dump(geo, open(GEO_OUT, 'w'), separators=(',', ':'))
    ntot = sum(len(m['f']) // 3 for m in OUT.values())
    print('wrote plan.json (%.0f kB: %d mask rings, %d pit rings, %d raised rings, %d tops, %d colliders, %d trees, %d claim '
          'rings), %s (%.0f kB), %d triangles: %s' % (
              os.path.getsize(os.path.join(OUT_DIR, 'plan.json')) / 1024, len(MASKS), len(PITS), len(RAISED_P), len(TOPS),
              len(COLL), len(TREES), len(plan['claim']), GEO_OUT, os.path.getsize(GEO_OUT) / 1024, ntot,
              ', '.join('%s %d' % (k, len(m['f']) // 3) for k, m in OUT.items())))
if ARGS.get('--profile'):
    x0_, z0_, x1_, z1_ = map(float, ARGS['--profile'].split(','))
    for t in np.linspace(0, 1, 25):
        x, z = x0_ + (x1_ - x0_) * t, z0_ + (z1_ - z0_) * t
        print('  %7.2f %7.2f  T %.2f  F %.2f  Ffull %.2f  RL %.2f  %s' % (x, z, float(bil(T)(x, z)), float(yW(x, z)), float(fullf(x, z)), float(yR(x, z)),
              'raised' if RAISED.contains(Point(x, z)) else 'paved' if PAVED.contains(Point(x, z)) else '-'))
