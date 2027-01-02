"""West Village south SITE plan: the A quad, the B / F / C quad, the Field St walk, the Ruggles St frontage (lawn strip,
Tavern Way margins) and the roof garden on the West Village garage deck (research/buildings/site-west-village-south/
spec.md). Writes
  src/world/b/westvillage/_site-west-village-south/plan.json   runtime data for site.js: plan polygons (stencil masks,
      keep-out, tree claim), the walk-level height field, raised lawn / bed polygons, deck garden surfaces, colliders,
      trees (2024 LiDAR crown ids)
  --geo=<path> (default <tmp>/site-west-village-south-geo.json)   Blender input for build_blend.py: triangles per
      material (an intermediate file, not kept in the repo)
Run (both files are regenerated; re-runnable):
  python3 -I research/buildings/site-west-village-south/plan.py --geo=/path/geo.json [--dem=/path/dem2021.npz]
      [--debug=/path/classes.png]
Evidence ids: Sidewalk / road_poly N = index N in that layer of research/streets/groundplan.json (BPDA groundplan);
osm road N = index N in src/data/osm.json roads (no way ids in that file); OSM buildings by way / relation id, OSM areas
by index; LiDAR N = index N in research/streets/greenery/lidar_trees_2024.json (feet; converted to metres here).
Coordinates: game metres, x east, z south, y up."""
import sys, os, json, math, base64, tempfile
import numpy as np
import shapely
from shapely.geometry import Polygon, LineString, Point, box as sbox
from shapely.ops import unary_union, linemerge
from scipy import ndimage, sparse
from scipy.sparse.linalg import spsolve

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, '..', '..', '..'))
sys.path.insert(0, os.path.join(ROOT, 'research', 'buildings', 'site-terrain'))
from dem import DEM  # noqa: E402

ARGS = dict(a.split('=', 1) for a in sys.argv[1:] if a.startswith('--') and '=' in a)
DEMF = ARGS.get('--dem', os.path.join(ROOT, '..', 'dem', 'dem2021.npz'))
OUT_DIR = ARGS.get('--out', os.path.join(ROOT, 'src', 'world', 'b', 'westvillage', '_site-west-village-south'))  # --out / --trees: a dry run elsewhere
TREES_CSV = ARGS.get('--trees', os.path.join(HERE, 'trees.csv'))
GEO_OUT = ARGS.get('--geo', os.path.join(tempfile.gettempdir(), 'site-west-village-south-geo.json'))
DEBUG = ARGS.get('--debug')

GP = json.load(open(os.path.join(ROOT, 'research', 'streets', 'groundplan.json')))
OSM = json.load(open(os.path.join(ROOT, 'src', 'data', 'osm.json')))
LIDAR = json.load(open(os.path.join(ROOT, 'research', 'streets', 'greenery', 'lidar_trees_2024.json')))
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
def road(i): return LineString(OSM['roads'][i]['p'])
def oarea(i): return clean(Polygon(OSM['areas'][i]['p']))
def opening(g, r): return clean(g.buffer(-r, join_style='mitre').buffer(r, join_style='mitre'))
def drop_small(g, a=4.0): return U(*[p for p in polys(g) if p.area >= a])
def rnd(v, k=2): return round(float(v), k)
def ring(p, k=2): return [[rnd(x, k), rnd(z, k)] for x, z in list(p.exterior.coords)[:-1]]
def pip(x, z, poly):
    c = False
    for i in range(len(poly)):
        ax, az = poly[i]; bx, bz = poly[i - 1]
        if (az > z) != (bz > z) and x < (bx - ax) * (z - az) / (bz - az) + ax: c = not c
    return c

# ==================================================================== the West Village garage (west-village-garage.js,
# not edited: its constants and formulas are repeated here so the deck garden and the at-grade plan fit its geometry)
DECK, U_BLOCK, G2R = 8.7, 16.3, 0.26
GPT = {0: (-248.4, 328.4), 1: (-237.9, 308.1), 2: (-222.0, 314.3), 3: (-170.1, 342.4), 4: (-168.2, 343.5),
       6: (-177.9, 365.3), 7: (-185.0, 361.8), 8: (-186.3, 364.7), 9: (-229.9, 342.8), 10: (-236.9, 336.2),
       11: (-245.0, 331.2), 12: (-246.9, 330.2)}
V2 = lambda a: np.array(a, float)
J = V2(GPT[6]); TE = V2(GPT[4]) - J; TE /= np.linalg.norm(TE)
NE_ = np.array([TE[1], -TE[0]]) if TE[1] > 0 else np.array([-TE[1], TE[0]])
NEo = NE_ if NE_[0] > 0 else -NE_
eP = lambda u, v=0.0: J + TE * u + NEo * v
vP3 = float(np.dot(V2(GPT[3]) - J, NEo))
RB, RC = eP(U_BLOCK, vP3), eP(U_BLOCK, 0.0)
BUILT = [GPT[0], GPT[1], GPT[2], GPT[3], tuple(RB), tuple(RC), GPT[6], GPT[7], GPT[8], GPT[9], GPT[10], GPT[11], GPT[12]]
APRON = [tuple(J), tuple(RC), tuple(RB), GPT[3], GPT[4], (-165.46, 344.72), (-171.64, 368.43)]
OSMG = [GPT[k] for k in (0, 1, 2, 3, 4, 6, 7, 8, 9, 10, 11, 12)]
def frame(a, b):
    a = V2(a); b = V2(b); t = b - a; L = float(np.linalg.norm(t)); t = t / L; n = np.array([t[1], -t[0]])
    m = (a + b) / 2 + n * 0.05
    if pip(m[0], m[1], OSMG): n = -n
    return dict(a=a, t=t, n=n, L=L, at=lambda u, v=0.0: a + t * u + n * v)
def stair_poly(f, u0, N):
    run = (N - 1) * G2R; u3 = u0 + run + 1.5 + run
    return [tuple(f['at'](u, v)) for u, v in ((u0 - 0.3, 0.06), (u3, 0.06), (u3, 2.7), (u0 - 0.3, 2.7))], u3
fW, fNW, fN2 = frame(GPT[0], GPT[1]), frame(GPT[1], GPT[2]), frame(GPT[2], GPT[1])
STAIR_W, uW = stair_poly(fW, 2.0, 26)
STAIR_N, uN = stair_poly(fN2, 1.0, 26)
cW, cN = fW['at'](uW, 0.06), fN2['at'](uN, 0.06)
oW, oN = cW + fW['n'] * 2.4, cN + fNW['n'] * 2.4
d1, d2 = fW['t'], fNW['t']; den = d1[0] * d2[1] - d1[1] * d2[0]
tt = ((oN[0] - oW[0]) * d2[1] - (oN[1] - oW[1]) * d2[0]) / den
LANDING = [tuple(cW), tuple(oW), tuple(oW + d1 * tt), tuple(oN), tuple(cN), GPT[1]]
GARAGE = clean(Polygon(BUILT))

# ==================================================================== plan area (at grade)
# Outer box of the brief (x -370..-160, z 230..420 around the region polygon), minus:
#  G1     north of the seam with site-west-village-north: z 228 along West Village A North (the quad stays whole), z 232
#         across the NE passage to Huntington Ave (osm road 1460), z 254 across the gap between WV B and WV F (Field St
#         footway, osm road 1685: Sidewalk 3529 stays here, Sidewalk 3581 goes north)
#  streets (S2: roads, sidewalks, kerbs): Parker St (osm road 49, 15.9 m), Ruggles St (osm roads 426 / 312 / 423 / 424,
#         11 m), Leon St (osm roads 104 / 283, 11 m) with everything on their far sides; the groundplan sidewalks along
#         them (Sidewalk 4210 / 4211 / 3226 / 3140 / 8754 / 8854 / 8849 / 8639 / 8625 on Ruggles N, 554 / 4212 / 4197 /
#         4196 / 300 / 301 / 276 on Parker E); Leon St west sidewalk: groundplan Sidewalk 3686 runs it together with the
#         B / F / C quad paving, so its back edge is taken LEON_SW_W m behind the Sidewalk 3686 kerb line (S2 to confirm)
#  Tavern Way (osm road 1532, service; S2) from Ruggles St to where S2's drive ends at the quad ring (z 295.9..298.1): S2
#         draws the drive 2.5 m either side of the osm centreline and a granite edging 2.5..2.645 m; the plan starts under
#         the edging's outer face
#  buildings: each OSM footprint shrunk 0.5 m (the paving runs 0.5 m under every facade: no sliver at the wall foot)
#  the garage (west-village-garage.js): its footprint shrunk 0.3 m, its two exterior stairs and their NW corner
#         landing grown 0.2 m, its Leon St brick apron
SEAM = 0.5            # the 0.5 m seam rule (spec.md "Plan polygon and seams")
LEON_SW_W = 3.0
OUTER = sbox(-362.0, 222.0, -150.0, 432.0)
G1 = Polygon([(-420, 150), (-140, 150), (-140, 240), (-205, 240), (-205, 254), (-232, 254), (-240, 240), (-262, 232),
              (-268, 232), (-268, 228), (-420, 228)])
PARKER_CL = road(49)
RUGGLES_CL = linemerge([road(426), road(312), road(423), road(424)])
LEON_CL = linemerge([road(104), road(283)])
def far_side(line, pts_tail, key):
    c = list(line.coords)
    if key(c[0]) > key(c[-1]): c = c[::-1]
    return clean(Polygon(c + pts_tail))
WEST_OF_PARKER = far_side(PARKER_CL, [(-600, 100), (-600, 370)], lambda p: -p[1])
SOUTH_OF_RUGGLES = far_side(RUGGLES_CL, [(-100, 480), (-420, 480), (-420, 310)], lambda p: p[0])
EAST_OF_LEON = far_side(LEON_CL, [(-100, 430), (-100, 130)], lambda p: p[1])
ROADS = U(PARKER_CL.buffer(15.9 / 2 + 2.0, cap_style='flat'), RUGGLES_CL.buffer(5.5 + 2.0, cap_style='flat'),
          LEON_CL.buffer(5.5 + 1.0, cap_style='flat'))
RUG_SW = [4210, 4211, 3226, 3140, 8754, 8854, 8849, 8639, 8625]
PARK_SW = [554, 4212, 4197, 4196, 300, 301, 276]
STREET_SW = U(*[gp(i) for i in RUG_SW + PARK_SW])
S3686 = gp(3686)
_pts = [Point(p) for p in S3686.exterior.coords]
_d = np.array([LEON_CL.distance(p) for p in _pts])
LEON_KERB = float(np.percentile(_d[_d < 9.0], 10))
LEON_SW = LEON_CL.buffer(LEON_KERB + LEON_SW_W, cap_style='flat')
_tw = list(road(1532).coords)             # Ruggles St -> quad ring
# the plan's Tavern Way ends where S2's drive ends (round 2, S2's request 3 (d)): the north end of S2's 'tavern-drive'
# solid in surfaces.json, square to the centreline, where S2's two edging strips end in their end caps (the 2026-11
# Mapillary panoramas 1159485316686609 / 1637570061242309 show the granite edging along both sides up to the ring walk)
TAV_END = ((-300.54, 295.90), (-296.06, 298.10))
_ea, _eb = np.array(TAV_END[0]), np.array(TAV_END[1])
def _tav_side(c):
    return float((_eb[0] - _ea[0]) * (c[1] - _ea[1]) - (_eb[1] - _ea[1]) * (c[0] - _ea[0]))
_keep = [c for c in _tw if _tav_side(c) * _tav_side(_tw[0]) > 0]
assert _keep == _tw[:len(_keep)], 'Tavern Way centreline crosses the drive end more than once'
_cut = LineString(_tw).intersection(LineString([tuple(_ea - 3 * (_eb - _ea)), tuple(_eb + 3 * (_eb - _ea))]))
assert _cut.geom_type == 'Point', _cut.geom_type
TAVERN_CL = LineString(_keep + [(_cut.x, _cut.y)])
# S2's ground (src/world/ground/surfaces.json: solid 'tavern-drive', brick, y 0.024, 2.5 m either side of the osm
# centreline; solid 'tavern-edging', granite, top 0.12, 2.5..2.645 m) meets the plan at the edging's outer face: the plan
# starts 1 cm under it (the stencil cuts that centimetre of edging; no sliver of baseline ground between them) and the
# paving there is pinned flush with the edging top (0.12), at the drive's north end, where it runs on into the quad
# ring with no edging across it, flush with the drive (0.03)
TAV_EDGE = 2.645
TAVERN = TAVERN_CL.buffer(TAV_EDGE - 0.01, cap_style='flat')
BIDS = {'AS': 'r11777451', 'AN': 'r11777452', 'B': 'w29842451', 'C': 'w29621703', 'E': 'w29611936', 'F': 'w240326472',
        'BH': 'w240326471'}
B_ = {k: bld(v) for k, v in BIDS.items()}
BLDS = U(*[g.buffer(-SEAM, join_style='mitre') for g in B_.values()])
GSTAIRS = U(*[clean(Polygon(p)).buffer(0.2, join_style='mitre') for p in (STAIR_W, STAIR_N, LANDING)])
GAR_OUT = U(GARAGE.buffer(-0.3, join_style='mitre'), GSTAIRS, clean(Polygon(APRON)).buffer(0.05, join_style='mitre'))
STREETS = U(WEST_OF_PARKER, SOUTH_OF_RUGGLES, EAST_OF_LEON, ROADS, STREET_SW, LEON_SW)
SITE = OUTER.difference(G1).difference(STREETS).difference(TAVERN).difference(BLDS).difference(GAR_OUT)
SITE = drop_small(opening(clean(SITE), 0.2), 12.0)
# S2's ground under the plan edge (round 2). S2's ground (src/world/ground/surfaces.json, from research/streets/kerbs/
# gen_region.py) draws the street sidewalks (brick / concrete, y 0.15), the driveway aprons and the end of the Field St
# drive. Where they reach under the plan, the plan gives that ground to S2 (S2's final report, request 3 to this site),
# so S2's sidewalks and aprons show and the plan edge follows their back edge:
#  Leon St west   the rebuilt sidewalk is 3.8 m deep (gp Sidewalk 3819), not LEON_SW_W (79 m2)
#  the garage     the Leon St sidewalk and the garage's driveway apron, up to the garage face (38 m2)
#  Ruggles St N   the back edge of the sidewalk and the aprons at the Tavern Way mouth (slivers, 17 m2)
#  Tavern Way     the drive's last 3.5 m and its edging, up to S2's drive end at the ring (TAV_END above, 15 m2)
#  Field St end   round 1's small north piece (x -205..-188, z 240..245.5, 49.6 m2) lay over the drive end (asphalt,
#                 y 0.02), its kerb and the sidewalk (S2 road 12.2 m2, brick 28.8 m2): all of S2's layers there
# What is left under a facade by the 0.5 m rule below (the strip under West Village F's north-west facade, OSM
# w240326472, 8.7 m2; the plan's 0.3 m under the garage wall) stays in the plan, pinned flush with S2's sidewalk (0.15).
# Kept as they were: S2's lawn strips under the Ruggles / Parker St edge (under the site's lawn; along Ruggles St N the
# plan now takes S2's lawn up to the back of its sidewalk, below), the 1 cm of the Tavern
# Way edging along its outer face (below) and, in the ring junction north of the drive end, two bits of S2's 'path'
# layer (baseline path ground S2 kept; not in S2's request): the drive opens there into the brick junction of the ring
# walk (BPDA 2023 ortho), which the site draws. S2's generator reads the masks only to leave uncovered change-mask ground
# inside them to the site; all the ground given back is S2's own surface, so S2's output does not change.
FIELD_BOX = sbox(-207.0, 236.0, -185.0, 248.0)
TAV_JUNCTION = sbox(-306.0, 290.0, -290.0, 302.0)
_S2 = json.load(open(os.path.join(ROOT, 'src', 'world', 'ground', 'surfaces.json')))
def _s2ex(e):
    p = Polygon(e['o'], e.get('h') or [])
    return p if p.is_valid else clean(p)
S2_ALL = ([(k, _s2ex(e)) for k, v in _S2['flat'].items() for e in v] +
          [('%s:%s' % (s['m'], s['t']), _s2ex(e)) for s in _S2['solid'] for e in s['e']])
FIELD_S2 = clean(U(*[g for _, g in S2_ALL if g.intersects(FIELD_BOX)]).intersection(FIELD_BOX))
S2_PAVED = clean(U(*[g for k, g in S2_ALL if k.split(':')[0] not in ('grass', 'yard', 'dirt')
                     and k not in ('brick:tavern-drive', 'granite:tavern-edging')]).difference(TAV_JUNCTION))
SITE_R1 = SITE
def _cut_field(p):       # the Field St piece: all of S2's layers out, then no part under 4 cm wide
    return [q for q in polys(opening(clean(p.difference(FIELD_S2)), 0.02)) if q.area >= 0.5]
def _cut_paved(p):       # elsewhere: S2's paving out; only the slivers the cut leaves along it (under 4 cm) go with it
    q = clean(p.difference(S2_PAVED))
    thin = clean(q.difference(opening(q, 0.02)).intersection(S2_PAVED.buffer(0.05)))
    return [r for r in polys(clean(q.difference(thin))) if r.area >= 0.5]
def _recut(pcs, hit, f):  # same piece order as before (the masks keep their order)
    return [q for p in pcs for q in (f(p) if p.intersection(hit).area > 0.01 else [p])]
SITE = shapely.MultiPolygon(_recut(_recut(polys(SITE), FIELD_S2, _cut_field), S2_PAVED, _cut_paved))
S2_GIVEN = clean(SITE_R1.intersection(S2_PAVED).difference(FIELD_BOX))   # the street side for the pins (below)
# a lawn notch for greenery's tree 19875 at (-307.8, 337.6): the tree stays greenery's (KEEP_GREENERY below: its crown
# reaches outside the region) and stands 0.11 m inside the plan edge, 0.21 m from the back edge of S2's Ruggles St
# sidewalk (surfaces.json wall (-309.25, 337.10) - (-307.50, 337.99)). A 1.2 m square on the trunk, aligned with that
# edge like S2's own lawn notches along Ruggles St N (gen_region.py TREE_PITS), joins the site's lawn strip, so every
# wall the player sees is >= 0.6 m from the trunk (the lead's rule: >= 0.3 m from a kerb wall). It is lawn (R zone) at
# the street-side height (pins below: 0.15 + the 2 cm lawn offset), with the plan-edge granite skirt round it.
G19875 = (-307.8, 337.6)
_eu = np.array([-307.503 + 309.245, 337.994 - 337.096]); _eu = _eu / np.linalg.norm(_eu); _en = np.array([-_eu[1], _eu[0]])
NOTCH_19875 = clean(Polygon([tuple(np.array(G19875) + 0.6 * a * _eu + 0.6 * b * _en) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
                    .intersection(U(*[g for k, g in S2_ALL if k in ('conc', 'grass')])).difference(SITE))
NOTCH_19875 = max(polys(NOTCH_19875), key=lambda q: q.area)         # (drops specks along the plan edge)
_pcs = polys(SITE)
_kn = min(range(len(_pcs)), key=lambda i: _pcs[i].distance(NOTCH_19875))
_un = clean(U(_pcs[_kn], NOTCH_19875).buffer(0.001, join_style='mitre').buffer(-0.001, join_style='mitre'))
assert _un.geom_type == 'Polygon', _un.geom_type
SITE = shapely.MultiPolygon([_un if i == _kn else p for i, p in enumerate(_pcs)])
print('lawn notch for greenery 19875: %.2f m2 of S2 sidewalk / lawn strip under the plan' % NOTCH_19875.area)
# the lawn behind the Ruggles St N sidewalk, up to the back of S2's sidewalk. S2 rebuilt the sidewalk at its real width
# (2.3 m; the groundplan sidewalk polygons the plan edge follows are wider in places) and drew lawn (y 0.01) from its
# back edge to 0.5 m under the plan edge. The part of that lawn outside the plan showed as a sunken strip, 0.1-0.8 m
# wide, between the sidewalk (0.15) and the site's lawn (0.17) along ~137 m of the edge: the plan takes it, so one lawn
# runs from the back of S2's sidewalk, as on the ground (the lead: the lawn strip behind the Ruggles St N sidewalk is
# the site frontage's). The pieces: S2's lawn outside the plan that touches both the plan and S2's paving, within 15 m
# of the Ruggles St centreline, but not the piece beside S2's Tavern Way apron (the apron is at the drive's level there:
# S2's lawn stays). They take the zones' classes: lawn, but brick at the Field St walk's mouth (the walk now meets the
# sidewalk flush instead of across the sunken strip). They stay out of the
# tree claim and the crown selection (SITE_TREES): greenery keeps the trunks that stand in S2's lawn notches there
# (gen_region.py TREE_PITS).
SITE_TREES = SITE
_s2g = U(*[g for k, g in S2_ALL if k == 'grass'])
_s2p = U(*[g for k, g in S2_ALL if k.split(':')[0] in ('conc', 'brick')])
_rz = RUGGLES_CL.buffer(15.0)
_s2apron = U(*[g for k, g in S2_ALL if k.split(':')[-1] in ('apron', 'garage-apron')])   # (drive level; not the flares)
RUG_LAWN = [q for q in polys(clean(_s2g.difference(SITE))) if q.area > 0.05 and q.distance(SITE) < 0.02
            and q.buffer(0.03).intersection(_s2p).area > 0.001 and q.intersection(_rz).area > 0.5 * q.area
            and q.distance(_s2apron) > 0.05]
RUG_LAWN_U = U(*RUG_LAWN)
_pcs = polys(SITE)
_grow = {}
for _q in RUG_LAWN:
    _grow.setdefault(min(range(len(_pcs)), key=lambda i: _pcs[i].distance(_q)), []).append(_q)
def _join(p, qs):
    # each piece grown 2 mm into the plan piece (not over S2's paving), so the union closes without moving the rest of
    # the piece's outline; a speck the union encloses between a piece and the plan (a corner of S2's notches) is filled
    g = clean(U(*[q.buffer(0.002, join_style='mitre') for q in qs]).difference(_s2p))
    u = clean(U(p, g))
    assert u.geom_type == 'Polygon', u.geom_type
    u = Polygon(u.exterior, [h for h in u.interiors if Polygon(h).area > 0.05])
    assert len(u.interiors) == len(p.interiors), (len(u.interiors), len(p.interiors))
    return u
SITE = shapely.MultiPolygon([_join(p, _grow[i]) if i in _grow else p for i, p in enumerate(_pcs)])
print("Ruggles St N lawn up to S2's sidewalk: %d pieces, %.1f m2 (%s)" % (
    len(RUG_LAWN), RUG_LAWN_U.area, ', '.join('%.1f at (%.0f, %.0f)' % (q.area, q.centroid.x, q.centroid.y) for q in RUG_LAWN)))
# strips: the small pieces the cut leaves between S2's sidewalk and a facade (the Field St strip under WV F's north-west
# facade; the strip along WV F's Leon St facade, z 240..254.6, between S2's sidewalk and the facade): flush with S2's
# sidewalk all across (pins below)
_gone = U(S2_GIVEN, clean(SITE_R1.intersection(FIELD_S2)))
_pcs = polys(SITE)
FIELD_STRIP = [q for q in _pcs if q.area < 20.0 and q.distance(_gone) < 0.05]
SITE_REST = [q for q in _pcs if not any(q is s for s in FIELD_STRIP)]
print('S2 ground under the plan: %.1f m2 given to S2 (Field St box %.1f m2, elsewhere %.1f m2); strips kept: %s' % (
    SITE_R1.area - SITE_TREES.area + NOTCH_19875.area,
    SITE_R1.intersection(FIELD_BOX).area - SITE_TREES.intersection(FIELD_BOX).area,
    SITE_R1.difference(FIELD_BOX).area - SITE_TREES.difference(FIELD_BOX).area + NOTCH_19875.area,
    ', '.join('%.1f m2 at (%.1f, %.1f)' % (q.area, q.centroid.x, q.centroid.y) for q in FIELD_STRIP)))
print('SITE: %d pieces, %.0f m2 (Leon kerb %.2f m from the osm centreline)' % (len(polys(SITE)), SITE.area, LEON_KERB))

# ==================================================================== zones
A_ZONE = clean(sbox(-345, 226, -256, 304.5).intersection(SITE))                  # A quad, its ring, the A-S / C sides
F_ZONE = clean(road(144).buffer(13.0).intersection(sbox(-276, 286, -236, 372)).intersection(SITE).difference(A_ZONE))
R_ZONE = clean(RUGGLES_CL.buffer(32.0).intersection(SITE).difference(A_ZONE).difference(F_ZONE))
Q_ZONE = clean(SITE.difference(A_ZONE).difference(F_ZONE).difference(R_ZONE))   # B / F / C quad, Behrakis, Leon St side

# ==================================================================== surface classes (at grade)
# A quad (BPDA 2023 ortho at 5 cm, Commons WV A North / WV C Entrance): road_poly 358 is the lawn block's edge (granite
# curb); Sidewalk 3604 = the diagonal and the cross walk through it (red brick, running bond); outside 358 a red-brick
# band ~1.4 m wide, then the ring walk (osm roads 47, 1531, 1684: footway, surface=asphalt; dark grey on the ortho,
# ~3.8 m: 1.9 m either side of the osm centreline), then the brick walks along the buildings (the strip between WV A
# South's east facade and the ring is ~1.9 m of lawn on the ortho, but the OSM footprint the building is modelled on
# stands ~1.3 m further east: brick only); between WV A South's west facade and the Parker St sidewalk a planted strip
# (ortho: dark under the street trees): lawn
Q358 = gp(358, 'road_poly')
S3604 = gp(3604)
LAWN_A = clean(Q358.buffer(-0.05).difference(S3604.buffer(0.02)))
ASPH = clean(unary_union([road(47), road(1531), road(1684)]).buffer(1.9, cap_style='flat')
             .difference(Q358.buffer(1.4, join_style='round')).intersection(A_ZONE))
LAWN_P = clean(A_ZONE.intersection(PARKER_CL.buffer(16.0, cap_style='flat')))
# Ruggles St frontage: lawn strip with the row of oaks (OSM area 260 landuse=grass; Mapillary 2024 dashcam, 2021 / 2022
# panoramas), brick margins 3.2 m either side of Tavern Way (ortho: red band on its west side)
TAV_MARGIN = clean(TAVERN_CL.buffer(5.8, cap_style='flat').difference(TAVERN).intersection(R_ZONE))
LAWN_R = clean(R_ZONE.difference(TAV_MARGIN))
# Blocks: road_poly 359 is the WV C block (inside Tavern Way, the quad ring, the Field St walk and the Ruggles St
# sidewalk: the ortho shows planting all round the building: the Ruggles St lawn, the strip along the east facade with
# its tree row, the shaded strip on the north side), minus the paved pads Sidewalk 3266 / 3300 (the east entrance);
# road_poly 357 is the WV B block: planting round the building except its paved apron Sidewalk 3508 / 3529 (the two
# rounded islands in 3508 are lawn). The Field St walk (osm road 144 'Field Street' footway) runs between 359 and the
# garage: red brick on the ortho.
LAWN_C = clean(SITE.intersection(gp(359, 'road_poly').buffer(-0.05)).difference(U(gp(3266), gp(3300)).buffer(0.05)))
LAWN_B = clean(SITE.intersection(gp(357, 'road_poly').buffer(-0.05)).difference(U(gp(3508), gp(3529)).buffer(0.05)))
# B / F / C quad: lawn panels OSM areas 291 (= Sidewalk 3688 outline) and 272 (the rounded lawn by Leon St; the white
# rectangle on the 2023 ortho is a temporary tent on it: OSM landuse=grass, DEM +0.5 m mound); the paved plaza is
# Sidewalk 3686 (+ 3508, 3529; red brick where sunlit on the ortho); the strip between its south edge and Behrakis'
# curved NW facade is a planting bed (ortho: dark, shrubs) from the NW stair terrace (Sidewalk 3359 / 3354 / 3361 /
# 3333 / 3332: paved, stays brick) to the walk round Behrakis' east end (osm road 1462 side, x > -171: brick)
LAWN_Q = clean(U(oarea(291), oarea(272)).intersection(Q_ZONE))
TERRACE = U(*[gp(i) for i in (3359, 3354, 3361, 3333, 3332)])
BED_Q = clean(Q_ZONE.intersection(B_['BH'].buffer(9.0)).difference(S3686.buffer(0.05)).difference(LAWN_Q)
              .difference(TERRACE.buffer(0.4, join_style='mitre')).difference(sbox(-171.0, 200, 0, 500)))
BED_Q = drop_small(opening(BED_Q, 0.3), 3.0)
# tree pits: groundplan round pits (Sidewalk 3687, 3691, 3692, 3693, 3690 = 3373 / 3369 / 3366 / 3362 / 3405) and one
# for every LiDAR crown that stands in paving (below)
PIT_GP = [3687, 3691, 3692, 3693, 3690]
LAWN = drop_small(clean(U(LAWN_A, LAWN_P, LAWN_R, LAWN_C, LAWN_B, LAWN_Q).intersection(SITE)), 2.0)
BED = drop_small(clean(BED_Q.difference(LAWN)), 2.0)

# ==================================================================== trees (2024 LiDAR crowns, feet -> m)
# height (above bare earth) / radius in feet. A crown is a tree unless the west campus crown table (research/streets/
# greenery/westcampus/crowns.json, the greenery classification: tall narrow segments at facades are building parts or
# poles) calls it not-a-tree or shrub; crowns missing from it: not a tree if h > 17 m and d < 7.5 m, d < 2.2 m and
# h > 8 m, or h < 2.5 m. Every crown whose centre is in the claim polygon (the plan polygon) is listed (by id), so
# greenery draws none of them itself; a trunk within 3 m of the clearances below is moved to the nearest point inside.
from shapely.ops import nearest_points
CROWNS = {}
try:
    CROWNS = {c['id']: c.get('status') for c in json.load(open(os.path.join(
        ROOT, 'research', 'streets', 'greenery', 'westcampus', 'crowns.json')))['crowns']}
except Exception:
    pass
def is_tree(i, h, d):
    s_ = CROWNS.get(i)
    if s_ in ('not-a-tree', 'shrub'): return False
    if s_ is None and ((h > 17 and d < 7.5) or (d < 2.2 and h > 8) or h < 2.5): return False
    return True
def in_any(x, z, g): return g.contains(Point(x, z))
TREES_RAW = []
for i, t in enumerate(LIDAR):
    x, z = float(t['x']), float(t['z'])
    if not (-362 <= x <= -150 and 222 <= z <= 432): continue
    h, d = float(t['height']) * FT, 2 * float(t['radius']) * FT
    if h < 3.0 or not is_tree(i, h, d): continue
    TREES_RAW.append(dict(id=i, x=x, z=z, h=h, d=d))
DG_FULL = clean(GARAGE.buffer(-0.35, join_style='mitre'))
STREET_SIDE = U(STREET_SW, ROADS, LEON_SW, SOUTH_OF_RUGGLES, WEST_OF_PARKER, EAST_OF_LEON, clean(Polygon(APRON)))
# selection: the crowns over the plan (+ 0.5 m) and over the Tavern Way drive (no tree stands on the drive: the row along
# its east side, LiDAR 19856 / 19859 / 19862, has its crown centres 1.5..2.2 m off the centreline)
TAV_DRIVE = clean(TAVERN.difference(STREET_SIDE))
CLAIM_SEL = U(U(SITE_TREES, DG_FULL).buffer(0.5), TAV_DRIVE)
# left to greenery: LiDAR 19875 is drawn by greenery's older-pass tree at (-307.8, 337.6), whose crown reaches outside
# the rebuild region (the Snell guard's OUT): that tree stays greenery's, the claim polygon leaves its trunk out (below)
KEEP_GREENERY = {19875: (-307.8, 337.6)}
# trunk clearances (greenery's kerb rule: a trunk 0.75 m clear of a drawn kerb or wall; + 5 cm): 1.3 m inside the plan
# edge along a street sidewalk (S2 draws the sidewalk's back edge and its 0.5 m seam strip inside that edge), 0.8 m clear
# of the Tavern Way edging, 0.4 m inside the plan elsewhere
_inner = clean(SITE.buffer(-0.4).difference(STREET_SIDE.buffer(1.3))
               .difference(TAVERN_CL.buffer(TAV_EDGE + 0.8, cap_style='flat')))
trees_site, trees_deck, n_moved, t_far = [], [], 0, []
for t in TREES_RAW:
    pt = Point(t['x'], t['z'])
    if not CLAIM_SEL.contains(pt) or t['id'] in KEEP_GREENERY: continue
    if GARAGE.contains(pt):
        trees_deck.append(t); continue
    if not _inner.contains(pt):
        q = nearest_points(_inner, pt)[0]
        if q.distance(pt) > 3.0: t_far.append(t['id']); continue
        t = dict(t, x=q.x, z=q.y, moved=round(q.distance(pt), 2)); n_moved += 1
    trees_site.append(t)
_close = [(a['id'], b['id'], round(math.hypot(a['x'] - b['x'], a['z'] - b['z']), 2)) for k, a in enumerate(trees_site)
          for b in trees_site[k + 1:] if math.hypot(a['x'] - b['x'], a['z'] - b['z']) < 2.0]
print('trees: %d selected at grade, %d moved (%s), dropped (over 3 m from a place): %s, trunks < 2 m apart: %s' % (
    len(trees_site), n_moved, ', '.join('%d %.2f m' % (t['id'], t['moved']) for t in trees_site if t.get('moved')), t_far, _close))
pave_all = SITE.difference(LAWN).difference(BED)
PITS = [gp(i) for i in PIT_GP]
for t in trees_site:
    if pave_all.contains(Point(t['x'], t['z'])) and not any(p.buffer(0.6).contains(Point(t['x'], t['z'])) for p in PITS):
        PITS.append(Point(t['x'], t['z']).buffer(0.75, 4))
PIT = clean(U(*PITS).intersection(SITE).difference(LAWN).difference(BED))
ASPH = clean(ASPH.difference(LAWN).difference(BED).difference(PIT))
BRICK = clean(SITE.difference(LAWN).difference(BED).difference(PIT).difference(ASPH))
# granite curb band on the lawn / bed side of every edge against paving (Commons WV A North: granite curb ~15 cm wide,
# lawn ~10 cm above the brick)
RAISED0 = U(LAWN, BED)
# (paving parts under 0.01 m2 are float slivers the unions can leave along a bed or lawn edge, not paving: no curb)
CURB = clean(RAISED0.intersection(U(*[q for q in polys(U(BRICK, ASPH, PIT)) if q.area > 0.01]).buffer(0.15, join_style='mitre')))
LAWN = clean(LAWN.difference(CURB)); BED = clean(BED.difference(CURB))
print('classes: lawn %.0f, bed %.0f, curb %.0f, brick %.0f, asphalt %.0f, pits %d (%.0f m2)' % (
    LAWN.area, BED.area, CURB.area, BRICK.area, ASPH.area, len(PITS), PIT.area))

# ==================================================================== height field (walk level), game y
# F_full = DEM2021 (bare earth, Gaussian 1 m) + C, where C is the harmonic (Laplace) interpolation of the pins into the
# plan area: at the seam with a street sidewalk / the garage apron y = 0.15 (flush with the sidewalk top), at a building
# facade / the garage wall and stair foot y = 0.05, at the G1 seam 0.05 (the generic path level there), along Tavern
# Way 0.12 (flush with S2's granite edging top) and 0.03 across the drive's north end (flush with the drive). Facade pin 0.05, not 0: the JS-built West Village buildings have door thresholds at
# 0 and Behrakis a granite apron slab 0..0.03 (>= 2 cm clear of it). So every edge meets its neighbour exactly.
# The game's streets are level while the real ground falls ~0.6 m from Ruggles St to Leon St, so the DEM's relief is
# kept in two parts:
#   paving  FP = softclamp(H + 0.6 (F_full - H), -0.08, 0.35), H = the pins alone, harmonic: walks and plazas keep a
#           gentle version of the real grades (the B / F / C junction hollow, the raised A quad) and stay within a few cm
#           of grade where other modules' props (lamps, benches: authored at y 0) stand
#   lawns   FP + 0.10 (granite curb, Commons WV A North) + the rest of the DEM relief (F_full - FP, 0..0.40), ramped in
#           over 3 m from the lawn edge: the A quad lawns' real mounds (+0.4..0.6 over their walks on the DEM); at the
#           back of a street sidewalk the lawn comes down to 2 cm over it (no curb there: Mapillary Ruggles St)
STEP = 0.5
GX0, GZ0, GX1, GZ1 = -362.0, 222.0, -150.0, 432.0
NX, NZ = int(round((GX1 - GX0) / STEP)), int(round((GZ1 - GZ0) / STEP))
gx = GX0 + (np.arange(NX) + 0.5) * STEP; gz = GZ0 + (np.arange(NZ) + 0.5) * STEP
XX, ZZ = np.meshgrid(gx, gz)
D = DEM(DEMF)
T = D(XX.ravel(), ZZ.ravel()).reshape(XX.shape)
T = np.where(np.isfinite(T), T, np.nanmedian(T))
T = ndimage.gaussian_filter(T, 1.0 / STEP)
inside = shapely.contains_xy(SITE.buffer(0.6), XX, ZZ)
band = inside & ~shapely.contains_xy(SITE.buffer(-0.75), XX, ZZ)
bi = np.nonzero(band)
pts = shapely.points(XX[bi], ZZ[bi])
# Tavern Way: its sides flush with S2's granite edging top, the cap at the drive's north end flush with the drive
_tc = [np.array(c) for c in TAVERN_CL.coords]
_tu = (_tc[-1] - _tc[-2]) / np.linalg.norm(_tc[-1] - _tc[-2]); _tn = np.array([-_tu[1], _tu[0]])
TAV_CAP = LineString([tuple(_tc[-1] + _tn * 2.4), tuple(_tc[-1] - _tn * 2.4)])
TAV_SIDES = TAVERN.exterior.difference(TAV_CAP.buffer(0.01))
# the street side for the pins and the lawn's edge offset: the streets above and the ground given to S2 (its sidewalks)
STREET_PIN = U(STREET_SIDE, S2_GIVEN)
PIN_SETS = [(STREET_PIN, 0.15), (U(BLDS, GARAGE.buffer(-0.3), GSTAIRS), 0.05), (G1, 0.05), (TAV_CAP, 0.03), (TAV_SIDES, 0.12)]
dist = np.stack([shapely.distance(g, pts) for g, _ in PIN_SETS])
pinv = np.array([v for _, v in PIN_SETS])[dist.argmin(0)]
# the strips (above) are flush with S2's sidewalk all across: the Field St strip 0.5 m wide under WV F's north-west
# facade, the Leon St one between S2's sidewalk and WV F's east facade
if FIELD_STRIP:
    _ds = shapely.distance(U(*FIELD_STRIP), pts)
    pinv = np.where((_ds < 0.6) & (_ds < shapely.distance(U(*SITE_REST), pts)), 0.15, pinv)
PIN = np.full(XX.shape, np.nan); PIN[bi] = pinv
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
    nf = nb_dom & free[jj2, ii2]               # free neighbour -> coefficient
    rows += list(k[nf]); cols += list(idx[jj2, ii2][nf]); vals += [-1.0] * int(nf.sum())
    npn = nb_dom & ~free[jj2, ii2]             # pinned neighbour -> right-hand side
    NB.append((k[npn], jj2[npn], ii2[npn]))
    rows += list(k[nb_dom]); cols += list(k[nb_dom]); vals += [1.0] * int(nb_dom.sum())
A = (sparse.csr_matrix((vals, (rows, cols)), shape=(n, n)) + sparse.identity(n) * 1e-9).tocsc()
def harmonic(V0):
    rhs = np.zeros(n)
    for k, jj, ii in NB: np.add.at(rhs, k, V0[jj, ii])
    out = V0.copy(); out[free] = spsolve(A, rhs)
    return out
PINZ = np.where(np.isnan(PIN), 0.0, PIN)
F_FULL = np.clip(np.where(dom, T + harmonic(np.where(np.isnan(PIN), 0.0, PIN - T)), 0.15), -0.6, 1.2)
H_PIN = np.where(dom, harmonic(PINZ), 0.15)
def softclamp(v, lo, hi, k=25.0):
    sp = lambda x: np.logaddexp(0.0, k * x) / k
    return lo + sp(v - lo) - sp(v - hi)
F = np.where(dom, softclamp(H_PIN + 0.6 * (F_FULL - H_PIN), -0.08, 0.35), 0.15)
print('field: %d free cells, paving y %.2f..%.2f (median %.2f), full relief %.2f..%.2f' % (
    n, F[dom].min(), F[dom].max(), float(np.median(F[dom])), F_FULL[dom].min(), F_FULL[dom].max()))
# The Ryder Hall site's terrain (site-ryder, accepted, not edited) raises Ruggles St's north sidewalk by up to 0.39 m at
# the Leon St end and ramps back to 0 over ~10 m of the Ruggles St lawn strip inside this plan (x -205..-172, z 391..403).
# site-ryder drapes other modules' ground and props by its field there (walkable floor: field + the ground layer), but
# never pit_* meshes like this site's: so the surfaces here add the field themselves (its main layer, the same 1 m grid,
# read from src/world/b/westvillage/_site-ryder/terrain.json) and meet the raised sidewalk flush. Tree bases are given
# without it (the drape moves greenery's instances by the field).
RYDER = json.load(open(os.path.join(ROOT, 'src', 'world', 'b', 'westvillage', '_site-ryder', 'terrain.json')))
_RH = np.asarray(RYDER['h'], float).reshape(RYDER['nz'], RYDER['nx']) / 100.0
_RK = clean(Polygon(RYDER['keep'][0])); _RS = clean(Polygon(RYDER['stair']['poly']))
def ryder_h(x, z):
    R = RYDER; x = np.asarray(x, float); z = np.asarray(z, float)
    fx = (x - R['x0']) / R['step']; fz = (z - R['z0']) / R['step']
    i = np.floor(fx).astype(int); j = np.floor(fz).astype(int)
    ok = (i >= 0) & (j >= 0) & (i < R['nx'] - 1) & (j < R['nz'] - 1)
    i = np.clip(i, 0, R['nx'] - 2); j = np.clip(j, 0, R['nz'] - 2); u = fx - i; v = fz - j
    val = (_RH[j, i] * (1 - u) + _RH[j, i + 1] * u) * (1 - v) + (_RH[j + 1, i] * (1 - u) + _RH[j + 1, i + 1] * u) * v
    return np.where(ok & shapely.contains_xy(_RK, x, z) & ~shapely.contains_xy(_RS, x, z), val, 0.0)
HR = np.where(dom, ryder_h(XX, ZZ), 0.0)
F = F + HR; F_FULL = F_FULL + HR
print('ryder field inside the plan: %d cells > 1 cm, max %.2f' % (int((HR[dom] > 0.01).sum()), float(HR[dom].max())))
def bil(G):
    def f(x, z):
        fx = (np.asarray(x, float) - GX0) / STEP - 0.5; fz = (np.asarray(z, float) - GZ0) / STEP - 0.5
        i = np.clip(np.floor(fx).astype(int), 0, NX - 2); j = np.clip(np.floor(fz).astype(int), 0, NZ - 2)
        u = np.clip(fx - i, 0, 1); v = np.clip(fz - j, 0, 1)
        return (G[j, i] * (1 - u) + G[j, i + 1] * u) * (1 - v) + (G[j + 1, i] * (1 - u) + G[j + 1, i + 1] * u) * v
    return f
fieldf = bil(F)
fullf = bil(F_FULL)

# ==================================================================== deck garden (roof of the garage, deck top 8.7)
# The garage deck slab covers its footprint, 0.35 m in from the exposed parapet walls (W, NW, Leon St faces; the deck
# edge over the NE stair bay) and up to the walls of Behrakis (NW) and West Village E (S). Garden (BPDA ortho,
# groundplan, OSM ways tagged layer=1):
#  walks    Sidewalk 3282 = the two curved brick walks (osm road 292: a loop, south arc z 337..348, north arc z 323..342)
#           that meet at the east end; Sidewalk 3320 = the west plaza at the top of the garage's NW stairs (osm roads
#           1356 / 1360); the west walk along the W parapet (osm road 1356); the east plaza with its planter boxes at
#           the Leon St end (ortho); the arrival pad at the NW stair landing
#  granite  Sidewalk 3306 / 3295 / 3291 (between the west plaza and the north arc) and 3255 / 3236 (west end of the
#           south arc) are 'steps' in the groundplan and OSM (osm roads 1357, 1358); their rise is not known (no
#           imagery of the deck): built flush as granite bands in round 1 (spec.md open items)
#  lawn     north of the north arc up to Behrakis (green on the ortho, chairs) and south of the south arc to WV E
#  bed      the lens between the two arcs + the round west end (ortho: bark / leaf litter under the trees)
#  planters four precast boxes on the east plaza (ortho)
PAVE_Y = DECK + 0.05            # pavers on pedestals: 5 cm over the garage deck top (no z-fighting at 300 m, near 0.1)
LAWN_DY = 0.15                  # lawn / bed over the walks, granite curb
DG = clean(GARAGE.buffer(-0.05, join_style='mitre')
           .difference(LineString([GPT[12], GPT[0], GPT[1], GPT[2]]).buffer(0.35, cap_style='flat', join_style='mitre'))
           .difference(LineString([tuple(RB), tuple(RC), tuple(J)]).buffer(0.35, cap_style='flat', join_style='mitre'))
           .difference(LineString([GPT[3], tuple(RB)]).buffer(0.2, cap_style='flat')))
DG = drop_small(opening(DG, 0.1), 10.0)
D_STEPS = U(*[gp(i) for i in (3306, 3295, 3291, 3255, 3236)])
E_PLAZA = clean(Polygon([(-186.0, 337.0), (-167.0, 337.0), (-167.0, 347.6), (-186.0, 345.4)]))
PAD = Point(GPT[1]).buffer(5.5)
W_WALK = road(1356).buffer(1.3, cap_style='flat')
PAVED_D = clean(U(gp(3282), gp(3320), D_STEPS, E_PLAZA, PAD, W_WALK).buffer(0.05).intersection(DG))
CLOSE = LineString([(-227.5, 321.0), (-235.0, 331.0)]).buffer(0.8)
holes = [Polygon(r) for p in polys(clean(U(gp(3282), gp(3320), D_STEPS, CLOSE).buffer(0.3))) for r in p.interiors]
D_BED = clean(U(*holes).buffer(-0.3).intersection(DG).difference(PAVED_D)) if holes else Polygon()
D_BED = drop_small(D_BED, 4.0)
PLANTERS = []
from shapely import affinity
PL_ANG = math.degrees(math.atan2(0.78, 2.15))   # the boxes stand square to their row
for k in range(4):                          # row along the Behrakis edge of the east plaza (ortho)
    cx, cz = -179.2 + k * 2.15, 341.6 + k * 0.78
    PLANTERS.append(clean(affinity.rotate(Polygon([(cx - 0.7, cz - 0.7), (cx + 0.7, cz - 0.7), (cx + 0.7, cz + 0.7),
                                                   (cx - 0.7, cz + 0.7)]), PL_ANG, origin=(cx, cz))))
PLANT_U = U(*PLANTERS)
D_GRAN = clean(D_STEPS.intersection(DG))
D_PAVE = clean(PAVED_D.difference(D_GRAN).difference(PLANT_U).difference(D_BED))
D_LAWN = drop_small(clean(DG.difference(PAVED_D).difference(D_BED).difference(PLANT_U)), 3.0)
D_RAISED0 = U(D_LAWN, D_BED)
D_CURB = clean(D_RAISED0.intersection(U(D_PAVE, D_GRAN).buffer(0.15, join_style='mitre')))
D_LAWN = clean(D_LAWN.difference(D_CURB)); D_BED = clean(D_BED.difference(D_CURB))
print('deck: %.0f m2: paving %.0f, granite %.0f, lawn %.0f, bed %.0f, curb %.0f, planters %d' % (
    DG.area, D_PAVE.area, D_GRAN.area, D_LAWN.area, D_BED.area, D_CURB.area, len(PLANTERS)))
D_RAISED = U(D_LAWN, D_BED, D_CURB)
def mound(x, z, poly, hmax, k):
    """gentle soil mound: k * distance to the raised area's edge, capped at hmax"""
    b = poly.boundary
    dd = shapely.distance(b, shapely.points(np.asarray(x, float), np.asarray(z, float)))
    return np.minimum(hmax, k * dd)

# ==================================================================== meshing
MATS = {
    'brick': dict(name='wvs-brick-paver', color='#96594b', rough=0.85, tex='brick'),
    'lawn': dict(name='wvs-lawn-turf', color='#5a7a40', rough=0.95),
    'granite': dict(name='wvs-granite-curb', color='#a29f98', rough=0.75),
    'mulch': dict(name='wvs-mulch-bed', color='#5a4232', rough=1.0),
    'asphalt': dict(name='wvs-asphalt-lane', color='#62615d', rough=0.9),
    'concrete': dict(name='wvs-precast-concrete', color='#b1ada4', rough=0.85),
    'shrub': dict(name='wvs-shrub-evergreen', color='#34502b', rough=0.9),
}
OUT = {k: dict(v=[], f=[], uv=[]) for k in MATS}
def add_tri(mat, a, b, c, uvs=None):
    """triangle in game coords (x, y, z), counter-clockwise seen from above / from outside"""
    m = OUT[mat]; i0 = len(m['v']) // 3
    for p in (a, b, c): m['v'] += [rnd(p[0], 3), rnd(p[1], 3), rnd(p[2], 3)]
    m['f'] += [i0, i0 + 1, i0 + 2]
    if uvs is None: uvs = [(p[0], -p[2]) for p in (a, b, c)]
    for u in uvs: m['uv'] += [rnd(u[0], 3), rnd(u[1], 3)]
def add_quad(mat, a, b, c, d, uvs=None):
    add_tri(mat, a, b, c, uvs[:3] if uvs else None); add_tri(mat, a, c, d, [uvs[0], uvs[2], uvs[3]] if uvs else None)
def grid_pieces(g, cell):
    if g.is_empty: return []
    x0, z0, x1, z1 = g.bounds
    xs = np.arange(math.floor(x0 / cell) * cell, x1, cell); zs = np.arange(math.floor(z0 / cell) * cell, z1, cell)
    XC, ZC = np.meshgrid(xs, zs)
    boxes = shapely.box(XC.ravel(), ZC.ravel(), XC.ravel() + cell, ZC.ravel() + cell)
    tree = shapely.STRtree(boxes)
    hit = tree.query(g, predicate='intersects')
    pieces = shapely.intersection(boxes[hit], g)
    return [p for p in pieces if not p.is_empty]
def tris_of(piece):
    out = []
    for p in polys(piece):
        if p.area < 1e-4: continue
        try:
            tc = shapely.constrained_delaunay_triangles(p)
        except Exception:
            continue
        for t in tc.geoms:
            c = list(t.exterior.coords)[:3]
            if Polygon(c).area < 1e-6: continue
            # keep only triangles inside the piece (the triangulation of a polygon with holes is already clipped)
            a2 = (c[1][0] - c[0][0]) * (c[2][1] - c[0][1]) - (c[2][0] - c[0][0]) * (c[1][1] - c[0][1])
            if a2 > 0: c = [c[0], c[2], c[1]]     # x-z plane: counter-clockwise seen from +y means negative a2
            out.append(c)
    return out
def brick_uv(poly):
    """running bond along the polygon's long axis when it is a walk (elongated), else along Ruggles St"""
    try:
        r = poly.minimum_rotated_rectangle; c = list(r.exterior.coords)
        e1 = (c[1][0] - c[0][0], c[1][1] - c[0][1]); e2 = (c[2][0] - c[1][0], c[2][1] - c[1][1])
        L1, L2 = math.hypot(*e1), math.hypot(*e2)
        if max(L1, L2) > 3.0 * max(0.5, min(L1, L2)):
            e = e1 if L1 >= L2 else e2; ang = math.atan2(e[1], e[0])
        else: ang = math.atan2(394.4 - 327.8, -215.1 + 343.3)
    except Exception:
        ang = 0.0
    ca, sa = math.cos(ang), math.sin(ang)
    return lambda x, z: (x * ca + z * sa, -(-x * sa + z * ca))
def surface(mat, g, yfn, cell, uvfn=None, per_poly_uv=False):
    ntri = 0
    for p in polys(g):
        uvf = brick_uv(p) if per_poly_uv else uvfn
        for piece in grid_pieces(p, cell):
            for c in tris_of(piece):
                xs = np.array([q[0] for q in c]); zs = np.array([q[1] for q in c])
                ys = yfn(xs, zs)
                P3 = [(xs[k], float(ys[k]), zs[k]) for k in range(3)]
                add_tri(mat, *P3, uvs=[uvf(q[0], q[2]) for q in P3] if uvf else None)
                ntri += 1
    return ntri
def densify_ring(coords, step=1.0):
    out = []
    for a, b in zip(coords[:-1], coords[1:]):
        L = math.hypot(b[0] - a[0], b[1] - a[1]); k = max(1, int(math.ceil(L / step)))
        for s in range(k): out.append((a[0] + (b[0] - a[0]) * s / k, a[1] + (b[1] - a[1]) * s / k))
    out.append(coords[-1])
    return out
def faces(mat, g, ytop, ybot_fn, step=1.0, want_out=True):
    """vertical faces along every ring of g: from ybot_fn(x, z, xo, zo) up to ytop(x, z); normals point out of g"""
    n = 0
    for p in polys(g):
        for ri, r in enumerate([p.exterior] + list(p.interiors)):
            cs = list(r.coords)
            if len(cs) < 4: continue
            ccw = shapely.is_ccw(r)
            hole = ri > 0
            dcs = densify_ring(cs, step)
            for a, b in zip(dcs[:-1], dcs[1:]):
                L = math.hypot(b[0] - a[0], b[1] - a[1])
                if L < 1e-3: continue
                tx, tz = (b[0] - a[0]) / L, (b[1] - a[1]) / L
                # outward normal of the polygon (x-z plane, z south): exterior ccw (shapely, y-up maths) -> right side
                nx_, nz_ = (tz, -tx) if ccw else (-tz, tx)
                if hole: nx_, nz_ = -nx_, -nz_
                mx, mz = (a[0] + b[0]) / 2 + nx_ * 0.04, (a[1] + b[1]) / 2 + nz_ * 0.04
                ya_t, yb_t = float(ytop(np.array([a[0]]), np.array([a[1]]))[0]), float(ytop(np.array([b[0]]), np.array([b[1]]))[0])
                bot = ybot_fn(mx, mz, a, b)
                if bot is None: continue
                ya_b, yb_b = bot
                if ya_t - ya_b < 0.005 and yb_t - yb_b < 0.005: continue
                A3, B3 = (a[0], ya_b, a[1]), (b[0], yb_b, b[1])
                C3, D3 = (b[0], yb_t, b[1]), (a[0], ya_t, a[1])
                u0 = 0.0; u1 = L
                uvs = [(u0, ya_b), (u1, yb_b), (u1, yb_t), (u0, ya_t)]
                # winding: normal (nx_, 0, nz_) outward
                e1 = (B3[0] - A3[0], B3[1] - A3[1], B3[2] - A3[2]); e2 = (D3[0] - A3[0], D3[1] - A3[1], D3[2] - A3[2])
                cr = (e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0])
                if cr[0] * nx_ + cr[2] * nz_ < 0:
                    add_quad(mat, B3, A3, D3, C3, [uvs[1], uvs[0], uvs[3], uvs[2]])
                else:
                    add_quad(mat, A3, B3, C3, D3, uvs)
                n += 1
    return n

# ---- at grade
yW = fieldf
# raised (lawn / bed / curb) surface: paving + 0.10 (0.02 at the back of a street sidewalk, ramped over 1 m) + the DEM
# relief left over (lawns <= 0.40, beds <= 0.15) ramped in over 3 m from the raised edge (raster distances, 0.5 m)
RAISED = U(LAWN, BED, CURB)
_rm = shapely.contains_xy(RAISED, XX, ZZ)
_lm = shapely.contains_xy(LAWN, XX, ZZ)
D_IN = np.clip(ndimage.distance_transform_edt(_rm) * STEP - 0.5 * STEP, 0, None)
D_ST = np.clip(ndimage.distance_transform_edt(~shapely.contains_xy(U(STREET_PIN, TAVERN), XX, ZZ)) * STEP - 0.5 * STEP, 0, None)
OFF = 0.02 + 0.08 * np.clip(D_ST / 1.0, 0, 1)
CAP = np.where(_lm, 0.40, 0.15)
RL = F + OFF + np.clip(F_FULL - F, 0, CAP) * np.clip(D_IN / 3.0, 0, 1)
yR = bil(RL)
PIT_DY = -0.04
yP = lambda x, z: fieldf(x, z) + PIT_DY
CELL = 1.5
cnt = {}
cnt['brick'] = surface('brick', BRICK, yW, CELL, per_poly_uv=True)
cnt['asphalt'] = surface('asphalt', ASPH, yW, CELL)
cnt['lawn'] = surface('lawn', LAWN, yR, CELL)
cnt['mulch'] = surface('mulch', BED, yR, CELL) + surface('mulch', PIT, yP, CELL)
cnt['granite'] = surface('granite', CURB, yR, CELL)
# curb / bed faces: the raised area's edges that face paving (granite), pit walls (granite), the plan edge skirt
LOWER = U(BRICK, ASPH)
def bot_raised(mx, mz, a, b):
    if LOWER.contains(Point(mx, mz)) or PIT.contains(Point(mx, mz)):
        dy = PIT_DY if PIT.contains(Point(mx, mz)) else 0.0
        return float(yW(np.array([a[0]]), np.array([a[1]]))[0]) + dy, float(yW(np.array([b[0]]), np.array([b[1]]))[0]) + dy
    if not SITE.buffer(0.01).contains(Point(mx, mz)):     # plan edge: skirt down below the neighbour
        return -0.25, -0.25
    return None
nf1 = faces('granite', RAISED, yR, bot_raised)
def bot_pit(mx, mz, a, b):
    return None
# pit walls: from the pit floor up to the paving (faces of the PAVED areas around the pits, pointing into the pit)
def pit_walls():
    n = 0
    for p in polys(PIT):
        for ri, r in enumerate([p.exterior] + list(p.interiors)):
            cs = densify_ring(list(r.coords), 0.75)
            ccw = shapely.is_ccw(r)
            for a, b in zip(cs[:-1], cs[1:]):
                L = math.hypot(b[0] - a[0], b[1] - a[1])
                if L < 1e-3: continue
                tx, tz = (b[0] - a[0]) / L, (b[1] - a[1]) / L
                nx_, nz_ = (tz, -tx) if ccw else (-tz, tx)          # out of the pit ...
                if ri > 0: nx_, nz_ = -nx_, -nz_
                nx_, nz_ = -nx_, -nz_                                 # ... the wall faces into it
                ya_t = float(yW(np.array([a[0]]), np.array([a[1]]))[0]); yb_t = float(yW(np.array([b[0]]), np.array([b[1]]))[0])
                A3, B3, C3, D3 = (a[0], ya_t + PIT_DY, a[1]), (b[0], yb_t + PIT_DY, b[1]), (b[0], yb_t, b[1]), (a[0], ya_t, a[1])
                e1 = (B3[0] - A3[0], B3[1] - A3[1], B3[2] - A3[2]); e2 = (D3[0] - A3[0], D3[1] - A3[1], D3[2] - A3[2])
                cx_, cz_ = e1[1] * e2[2] - e1[2] * e2[1], e1[0] * e2[1] - e1[1] * e2[0]
                if cx_ * nx_ + cz_ * nz_ < 0: add_quad('granite', B3, A3, D3, C3)
                else: add_quad('granite', A3, B3, C3, D3)
                n += 1
    return n
nf2 = pit_walls()
def bot_edge(mx, mz, a, b):
    if not SITE.buffer(0.01).contains(Point(mx, mz)): return -0.25, -0.25
    return None
nf3 = faces('concrete', U(BRICK, ASPH), yW, bot_edge)
print('at grade tris:', cnt, 'faces: curb %d pit %d edge %d' % (nf1, nf2, nf3))

# ---- deck garden
yDP = lambda x, z: np.full(np.shape(x), PAVE_Y)
yDL = lambda x, z: PAVE_Y + LAWN_DY + mound(x, z, D_LAWN, 0.30, 0.06)
yDB = lambda x, z: PAVE_Y + LAWN_DY + mound(x, z, D_BED, 0.12, 0.04)
yDC = lambda x, z: np.full(np.shape(x), PAVE_Y + LAWN_DY)
dc = {}
dc['brick'] = surface('brick', D_PAVE, yDP, 2.0, per_poly_uv=True)
dc['granite'] = surface('granite', U(D_GRAN, D_CURB), lambda x, z: np.where(D_GRAN.buffer(0.01).contains(shapely.points(x, z)), PAVE_Y, PAVE_Y + LAWN_DY), 2.0)
dc['lawn'] = surface('lawn', D_LAWN, yDL, 1.0)
dc['mulch'] = surface('mulch', D_BED, yDB, 1.0)
def bot_deck_raised(mx, mz, a, b):
    if U(D_PAVE, D_GRAN).contains(Point(mx, mz)) or PLANT_U.contains(Point(mx, mz)): return PAVE_Y, PAVE_Y
    if not DG.buffer(0.01).contains(Point(mx, mz)): return DECK - 0.02, DECK - 0.02
    return None
nd1 = faces('granite', D_RAISED, yDC, bot_deck_raised)
def bot_deck_edge(mx, mz, a, b):
    if not DG.buffer(0.01).contains(Point(mx, mz)): return DECK - 0.02, DECK - 0.02
    return None
nd2 = faces('concrete', U(D_PAVE, D_GRAN), yDP, bot_deck_edge)
# planters: precast boxes 0.55 high, 0.1 walls, soil (mulch) 0.1 below the rim, a clipped evergreen shrub mass in each
PL_H, PL_W = 0.55, 0.10
np_ = 0
for k, p in enumerate(PLANTERS):
    top = lambda x, z: np.full(np.shape(x), PAVE_Y + PL_H)
    faces('concrete', p, top, lambda mx, mz, a, b: (PAVE_Y, PAVE_Y))
    inner = p.buffer(-PL_W, join_style='mitre')
    surface('concrete', p.difference(inner), top, 2.0)
    faces('concrete', inner, top, lambda mx, mz, a, b: (PAVE_Y + PL_H - 0.1, PAVE_Y + PL_H - 0.1))
    surface('mulch', inner, lambda x, z: np.full(np.shape(x), PAVE_Y + PL_H - 0.1), 2.0)
    np_ += 1
print('deck tris:', dc, 'faces: curb %d edge %d, planters %d' % (nd1, nd2, np_))

# ---- shrubs: low clipped masses in the planting beds (B / F / C quad bed along Behrakis; deck planters)
def add_out(mat, pts, ref):
    a, b, c = pts[0], pts[1], pts[2]
    e1 = (b[0] - a[0], b[1] - a[1], b[2] - a[2]); e2 = (c[0] - a[0], c[1] - a[1], c[2] - a[2])
    n_ = (e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0])
    fc = [sum(p[k] for p in pts) / len(pts) for k in range(3)]
    if n_[0] * (fc[0] - ref[0]) + n_[1] * (fc[1] - ref[1]) + n_[2] * (fc[2] - ref[2]) < 0: pts = pts[::-1]
    if len(pts) == 3: add_tri(mat, *pts)
    else: add_quad(mat, *pts)
def blob(cx, cy, cz, rx, ry, rz, seed, mat='shrub'):
    rs = np.random.default_rng(seed); nu, nv = 10, 5
    wob = 1 + 0.14 * (rs.random((nv + 1, nu)) - 0.5)
    def Vt(i, j):
        th = 2 * math.pi * (i % nu) / nu; ph = math.pi * j / nv
        w = wob[j, i % nu] if 0 < j < nv else 1.0
        yy = math.cos(ph); s = math.sin(ph)
        return (cx + rx * s * math.cos(th) * w, cy + ry * yy * (0.6 if yy < 0 else 1.0), cz + rz * s * math.sin(th) * w)
    for j in range(nv):
        for i in range(nu):
            a, b, c, d = Vt(i, j), Vt(i + 1, j), Vt(i + 1, j + 1), Vt(i, j + 1)
            # outward winding: vertices go around th increasing (counter-clockwise seen from above is -th in x-z)
            ref = (cx, cy, cz)
            if j == 0: add_out(mat, [a, d, c], ref)
            elif j == nv - 1: add_out(mat, [a, d, b], ref)
            else: add_out(mat, [a, d, c, b], ref)
nshrub = 0
for p in polys(BED):
    # a row of shrub masses along the bed, 1.6 m apart, set back 0.6 m from its edge
    core = p.buffer(-0.7)
    for q in polys(core):
        L = q.exterior.length
        for s in np.arange(0.8, L, 1.7):
            pt = q.exterior.interpolate(s)
            y0 = float(yR(np.array([pt.x]), np.array([pt.y]))[0])
            blob(pt.x, y0 + 0.28, pt.y, 0.75, 0.55, 0.75, int(s * 100 + pt.x * 7) & 0xffff); nshrub += 1
for k, p in enumerate(PLANTERS):
    c = p.centroid
    blob(c.x, PAVE_Y + PL_H - 0.1 + 0.25, c.y, 0.55, 0.42, 0.55, 90 + k); nshrub += 1
print('shrubs', nshrub)

# ==================================================================== trees (claim list)
# round 2: the Behrakis forecourt's front row (the trees right in front of its door) is London plane: palmately lobed,
# alternate leaves on zig-zag twigs on the Commons Behrakis entrance photo (2008). Other at-grade clusters: spec.md.
PLANE_IDS = {19273, 19274, 19276}
def tree_arch(t, zone):
    if t['id'] in PLANE_IDS: return 'londonplane'
    if zone == 'R': return 'pinoak'        # Ruggles St row: marcescent oaks (Mapillary 2024 / 2021, winter leaves held)
    if zone == 'deck': return 'honeylocust'
    return 'linden' if t['h'] >= 7.0 else 'cherry'
TREES = []
for t in trees_site:
    x, z = t['x'], t['z']; pnt = Point(x, z)
    zone = 'R' if R_ZONE.contains(pnt) else 'A' if A_ZONE.contains(pnt) else 'F' if F_ZONE.contains(pnt) else 'Q'
    y = float(yR([x], [z])[0]) if RAISED.contains(pnt) else float(yP([x], [z])[0]) if PIT.contains(pnt) else float(yW([x], [z])[0])
    y -= float(ryder_h([x], [z])[0])        # site-ryder's drape adds its field to greenery's instances there
    TREES.append(dict(x=rnd(x), z=rnd(z), y=rnd(y, 3), a=tree_arch(t, zone), h=rnd(t['h'], 1), d=rnd(t['d'], 1), lidar=t['id'], zone=zone))
# deck: the LiDAR height is above the street (bare earth), so above the deck it is h - 8.7; the roof garden's crowns
# are merged in the 2024 segmentation (d 15..20 m over a row of trees on the ortho): a crown wider than 9 m becomes
# round(d / 7) trees 7 m apart along the garden's curved walk (osm road 292), in its beds and lawns
ARC = road(292)
D_PLANT = clean(U(D_BED, D_LAWN).buffer(-0.8))
n_deck, deck_low = 0, []
for t in trees_deck:
    hd = t['h'] - DECK
    if hd < 3.0:
        _pt = Point(t['x'], t['z'])
        deck_low.append('%d (%.1f m over the deck, %s)' % (t['id'], hd, 'in a deck bed' if D_BED.buffer(1.0).contains(_pt) else
                        'on a deck lawn' if D_LAWN.buffer(1.0).contains(_pt) else 'on the pavers'))
        continue
    k = max(1, int(round(t['d'] / 7.0))) if t['d'] > 9.0 else 1
    s0 = ARC.project(Point(t['x'], t['z']))
    pa, pb = ARC.interpolate(max(0, s0 - 1)), ARC.interpolate(min(ARC.length, s0 + 1))
    tx, tz = pb.x - pa.x, pb.y - pa.y; tl = math.hypot(tx, tz) or 1.0; tx, tz = tx / tl, tz / tl
    for j in range(k):
        o = (j - (k - 1) / 2) * 7.0
        pnt = Point(t['x'] + tx * o, t['z'] + tz * o)
        if not D_PLANT.contains(pnt): pnt = nearest_points(D_PLANT, pnt)[0]
        x, z = pnt.x, pnt.y
        if D_LAWN.buffer(0.2).contains(pnt): y = float(yDL([x], [z])[0])
        elif D_BED.buffer(0.2).contains(pnt): y = float(yDB([x], [z])[0])
        else: y = PAVE_Y + LAWN_DY
        TREES.append(dict(x=rnd(x), z=rnd(z), y=rnd(y, 3), a=tree_arch(t, 'deck'), h=rnd(min(hd, 12.0), 1),
                          d=rnd(min(8.0, max(4.5, t['d'] / k)), 1), lidar=t['id'], zone='deck'))
        n_deck += 1
print('trees: %d at grade (%d moved inside), %d on the deck from %d crowns; deck crowns under 3 m (shrub masses of the deck'
      ' beds, no tree): %s' % (len(trees_site), n_moved, n_deck, len(trees_deck) - len(deck_low), ', '.join(deck_low) or '-'))
# the tree list, readable (same data as plan.json `trees`; moved_m: trunk moved inside the plan polygon, at grade)
with open(TREES_CSV, 'w') as f:
    f.write('lidar_2024_id,x,z,base_y,species,h_m,crown_d_m,zone,moved_m\n')
    for i, t in enumerate(TREES):
        mv = trees_site[i].get('moved', 0.0) if i < len(trees_site) else 0.0
        f.write('%d,%.2f,%.2f,%.3f,%s,%.1f,%.1f,%s,%.2f\n' % (t['lidar'], t['x'], t['z'], t['y'], t['a'], t['h'], t['d'], t['zone'], mv))

# ==================================================================== runtime data
def hole_free(g):
    """split polygons with holes by vertical cuts through each hole (ShapeGeometry / pointInPoly take plain rings)"""
    out = []
    todo = polys(g)
    while todo:
        p = todo.pop()
        if not p.interiors: out.append(p); continue
        hx = p.interiors[0].centroid.x
        x0, z0, x1, z1 = p.bounds
        for half in (sbox(x0 - 1, z0 - 1, hx, z1 + 1), sbox(hx, z0 - 1, x1 + 1, z1 + 1)):
            todo += polys(clean(p.intersection(half)))
    return [q for q in out if q.area > 0.05]
def simp(p, tol=0.05): return p.simplify(tol, preserve_topology=True)
def rings_of(g, tol, k=2):
    """plain rings (hole-free pieces), simplified and rounded (k decimals), each one a valid polygon: simplifying or rounding
    a sliver (a near-zero-width tail left by the unions) pinches it into a spike or a bow tie (pointInPoly, earcut), so
    such a piece loses its slivers (opening 1 cm) and is tried again"""
    out = []
    todo = [(p, 0) for p in hole_free(g)]
    while todo:
        p, n = todo.pop()
        r = ring(simp(p, tol), k)
        if len(r) >= 3 and Polygon(r).is_valid: out.append(r); continue
        if n >= 3: continue
        for s in polys(opening(clean(Polygon(r)), 0.005)):
            todo += [(t, n + 1) for t in hole_free(s) if t.area > 0.05]
    return out
# the stencil masks follow the paving's own edge (1 cm): a coarser chord would cut a sliver of the neighbour's sidewalk
MASKS = rings_of(SITE, 0.01, 3)
# the raised rings follow the curb's outer face within 5 mm (the walkable steps up exactly where the curb does)
RAISED_P = rings_of(RAISED, 0.005, 3)
# walk-level field for the walkable pits: 1 m grid, int8 cm
FS = 1.0
fnx, fnz = int((GX1 - GX0) / FS), int((GZ1 - GZ0) / FS)
fxs = GX0 + np.arange(fnx) * FS; fzs = GZ0 + np.arange(fnz) * FS
FXX, FZZ = np.meshgrid(fxs, fzs)
FV = np.clip(np.round(fieldf(FXX, FZZ) * 100), -127, 127).astype(np.int8)
RV = np.clip(np.round(yR(FXX, FZZ) * 100), -127, 127).astype(np.int8)       # raised surface (inside RAISED only)
# deck: the pavers are flat at PAVE_Y; the raised rings (lawn / bed / curb) get their own field (cm over PAVE_Y, 0.5 m
# grid): the lawn / bed surface inside, the curb top (LAWN_DY) at grid points outside, so the bilinear value inside a
# ring never drops below the curb top and never spills over the paving (site.js: addFn per ring, the highest wins)
DX0, DZ0, DX1, DZ1 = [math.floor(v) for v in DG.bounds[:2]] + [math.ceil(v) for v in DG.bounds[2:]]
DS = 0.5
dnx, dnz = int((DX1 - DX0) / DS) + 1, int((DZ1 - DZ0) / DS) + 1
dxs = DX0 + np.arange(dnx) * DS; dzs = DZ0 + np.arange(dnz) * DS
DXX, DZZ = np.meshgrid(dxs, dzs)
dpts = shapely.points(DXX.ravel(), DZZ.ravel())
dv = np.full(DXX.size, LAWN_DY)
inl = shapely.contains(D_LAWN, dpts); inb = shapely.contains(D_BED, dpts)
dv[inl] = (yDL(DXX.ravel()[inl], DZZ.ravel()[inl]) - PAVE_Y)
dv[inb] = (yDB(DXX.ravel()[inb], DZZ.ravel()[inb]) - PAVE_Y)
DV = np.clip(np.round(dv * 100), 0, 127).astype(np.int8).reshape(DXX.shape)
COLL, PL_TOPS = [], []
for k, p in enumerate(PLANTERS):
    # walkable tops (the collider stops a walk, not a jump): the rim (hole-free pieces) and the soil
    inner = p.buffer(-PL_W, join_style='mitre')
    PL_TOPS += [dict(poly=ring(q, 3), y=rnd(PAVE_Y + PL_H, 3)) for q in hole_free(clean(p.difference(inner)))]
    PL_TOPS.append(dict(poly=ring(inner, 3), y=rnd(PAVE_Y + PL_H - 0.1, 3)))
    COLL.append(dict(name='planter%d' % k, pts=ring(p) + [ring(p)[0]], y0=rnd(PAVE_Y), y1=rnd(PAVE_Y + PL_H)))
# guard over the garage's exposed deck edges (no railing on the ortho or the photos, none drawn): the garage's parapet
# colliders stop at its parapet top 9.6 (0.85 m over the pavers, ~0.7 m over the lawn at the edge) and its NE bay rail at
# 9.75, while a jump lifts the feet 0.97 m; the same lines (west-village-garage.js) get a collider 9.3 .. 10.3
uP3 = float(np.dot(V2(GPT[3]) - J, TE))
GUARD = [[GPT[12], GPT[0], fW['at'](fW['L'] - 2.6)], [fNW['at'](2.6), GPT[2]], [RB, RC, J],
         [eP(17.7, vP3 - 0.15), eP(uP3 - 0.3, vP3 - 0.15)]]
for k, g in enumerate(GUARD):
    COLL.append(dict(name='guard%d' % k, pts=[[rnd(q[0]), rnd(q[1])] for q in g], y0=9.3, y1=10.3))
plan = dict(
    note='generated by research/buildings/site-west-village-south/plan.py; do not edit',
    seam=dict(rule=SEAM, doc='spec.md: plan polygon edge = back of street sidewalk (groundplan), facade - 0.5 m, garage '
              'wall - 0.3 m, garage stairs + 0.2 m, G1 seam lines; stencil mask = plan polygon; paving meets the sidewalk '
              'top (0.15) flush at the edge and skirts 0.4 m down below it'),
    masks=MASKS, raised=RAISED_P,
    field=dict(x0=GX0, z0=GZ0, step=FS, nx=fnx, nz=fnz, cm=base64.b64encode(FV.tobytes()).decode(),
               raised=base64.b64encode(RV.tobytes()).decode()),
    deck=dict(y=rnd(PAVE_Y, 3), polys=rings_of(DG, 0.02),
              raised=rings_of(D_RAISED, 0.005, 3),
              field=dict(x0=DX0, z0=DZ0, step=DS, nx=dnx, nz=dnz, cm=base64.b64encode(DV.tobytes()).decode()),
              tops=PL_TOPS),
    colliders=COLL,
    trees=TREES,
    claim=rings_of(U(SITE_TREES, DG_FULL).difference(U(*[Point(p).buffer(0.6) for p in KEEP_GREENERY.values()])), 0.05),
    label=dict(name='West Village quads', zh='西村庭院', x=-286.0, z=262.0),
)
os.makedirs(OUT_DIR, exist_ok=True)
json.dump(plan, open(os.path.join(OUT_DIR, 'plan.json'), 'w'), separators=(',', ':'))
geo = dict(note='generated by plan.py (Blender input)', mats=MATS, meshes=OUT)
json.dump(geo, open(GEO_OUT, 'w'), separators=(',', ':'))
ntot = sum(len(m['f']) // 3 for m in OUT.values())
print('wrote plan.json (%.0f kB), geo.json (%.0f kB), %d triangles: %s' % (
    os.path.getsize(os.path.join(OUT_DIR, 'plan.json')) / 1024, os.path.getsize(GEO_OUT) / 1024, ntot,
    ', '.join('%s %d' % (k, len(m['f']) // 3) for k, m in OUT.items())))

# ==================================================================== debug class map (scratch only)
if DEBUG:
    import cv2
    res = 0.2
    W_, H_ = int((GX1 - GX0) / res), int((GZ1 - GZ0) / res)
    img = np.full((H_, W_, 3), 40, np.uint8)
    def P_(c): return np.array([[int((x - GX0) / res), int((z - GZ0) / res)] for x, z in c], np.int32)
    for g, col in ((BRICK, (70, 80, 190)), (ASPH, (90, 90, 90)), (LAWN, (70, 170, 70)), (BED, (40, 70, 110)), (CURB, (200, 200, 200)),
                   (PIT, (20, 40, 80)), (D_PAVE, (90, 110, 220)), (D_GRAN, (210, 210, 210)), (D_LAWN, (90, 200, 90)), (D_BED, (50, 90, 140)), (PLANT_U, (230, 230, 230))):
        for p in polys(g):
            cv2.fillPoly(img, [P_(p.exterior.coords)] + [P_(r.coords) for r in p.interiors], col)
    for p in polys(SITE): cv2.polylines(img, [P_(p.exterior.coords)], True, (0, 255, 255), 1)
    for p in polys(DG): cv2.polylines(img, [P_(p.exterior.coords)], True, (255, 0, 255), 1)
    for t in TREES: cv2.circle(img, tuple(P_([(t['x'], t['z'])])[0]), max(2, int(t['d'] / 2 / res)), (0, 255, 0) if t['zone'] != 'deck' else (255, 255, 0), 1)
    # field as a small inset
    fimg = ((np.clip(np.where(_rm, RL, F), -0.6, 1.0) + 0.6) / 1.6 * 255).astype(np.uint8)
    fimg = cv2.applyColorMap(fimg, cv2.COLORMAP_JET); fimg[~dom] = 30
    cv2.imwrite(DEBUG, img)
    cv2.imwrite(DEBUG.replace('.png', '_field.png'), cv2.resize(fimg, (W_ // 2, H_ // 2), interpolation=cv2.INTER_NEAREST))
    print('debug', DEBUG)
