#!/usr/bin/env python3
"""Generate src/world/b/core/_site/data.js (site-core polygons) from OSM + hand measurements on aerials."""
import json, math
from shapely.geometry import Polygon, Point, LineString, MultiPolygon
from shapely.ops import unary_union
d = json.load(open('/home/user/neu-campus/src/data/osm.json'))
R = lambda v: round(v, 2)

def ring(poly):
    c = list(poly.exterior.coords)[:-1]
    return [[R(x), R(z)] for x, z in c]

def polys(g):
    if g.is_empty: return []
    gs = [g] if g.geom_type == 'Polygon' else list(g.geoms)
    out = []
    for p in gs:
        if p.geom_type != 'Polygon' or p.area < 0.5: continue
        p = p.simplify(0.05)
        out.append({'o': ring(p), 'h': [[[R(x), R(z)] for x, z in list(h.coords)[:-1]] for h in p.interiors]})
    return out

def area(k, name=None, near=None):
    best = None
    for a in d['areas']:
        if a['k'] != k or (name and a.get('name') != name): continue
        P = Polygon(a['p']).buffer(0)
        if near and not P.buffer(0.5).contains(Point(near)): continue
        if best is None or P.area > best.area: best = P
    return best

def grass_in(P, minA=8):
    out = []
    seen = []
    for a in d['areas']:
        if a['k'] != 'landuse=grass': continue
        G = Polygon(a['p']).buffer(0)
        if G.area < minA or not P.buffer(1).contains(G.representative_point()): continue
        if any(G.symmetric_difference(s).area < 1 for s in seen): continue  # duplicate (named + unnamed copies)
        seen.append(G); out.append(G)
    return out

bld = [Polygon(b['p']).buffer(0) for b in d['buildings'] if not b.get('far') and len(b['p']) > 2 and (b.get('minh') or 0) < 2]

OUT = {}
# ---------------- Krentzman Quad
KQ = area('leisure=park', 'Krentzman Quadrangle')
kl = grass_in(KQ)
B = unary_union([b for b in bld if b.intersects(KQ)])
OUT['kq'] = {'park': ring(KQ), 'lawns': [ring(g) for g in kl], 'plaza': polys(KQ.difference(unary_union(kl)).difference(B))}

# ---------------- Centennial Common
CC = area('leisure=common', 'Centennial Common')
cl = grass_in(CC)
BC = unary_union([b for b in bld if b.intersects(CC)])
OUT['cc'] = {'common': ring(CC), 'lawns': [ring(g) for g in cl], 'paved': polys(CC.difference(unary_union(cl)).difference(BC))}

# ---------------- Science Quad / Sculpture Park lawns
SQ = area('landuse=grass', 'Science Quad'); SPk = area('landuse=grass', 'Sculpture Park')
OUT['sq'] = {'lawn': ring(SQ)}
OUT['sp'] = {'lawn': ring(SPk)}
# (the compass-rose plaza between Hayden / Curry / Snell / Churchill with its curbed beds is now
#  site-snell-curry-court.js, plan _site/snell-curry-court-plan.json -> no rose / beds data here any more)
_SCCP = json.load(open('/home/user/neu-campus/src/world/b/core/_site/snell-curry-court-plan.json'))
SCC = Polygon(_SCCP['area']).buffer(0)
# its sunken paving (y down to -0.53) also reaches past 'area' (court-29 fit): keep our walks (ribbon half-width) and fill off it
SCC_KO = unary_union([Polygon(p).buffer(0) for p in _SCCP.get('keepOutPave', [])] + [Polygon([(111.0, 108.3), (112.2, 108.3), (112.2, 112.5), (111.0, 112.5)])])   # round 10: + the lowered Curry walk extension (fallback until keepOutPave carries it)

# ---------------- campus walk ribbons (south of Huntington, core region)
REG = Polygon([(-100, 34), (70, -58), (150, -106), (270, -60), (300, 0), (200, 140), (110, 240), (60, 350), (-170, 360), (-170, 228), (-62, 205), (-78, 120), (-100, 34)])
rail = unary_union([Polygon(a['p']).buffer(0) for a in d['areas'] if a['k'] == 'landuse=railway'])
REG = REG.difference(rail)
# Curry / Snell sculpture court + sunken loading dock: own module (site-sculpture-court.js, plan _site/court-plan.json
# from .agent/site-core/court_plan.py) -> no brick walks / hardscape fill there
COURT = Polygon(json.load(open('/home/user/neu-campus/src/world/b/core/_site/court-plan.json'))['court']).buffer(0.3)
REG = REG.difference(COURT).difference(SCC)
# Snell SW low wing on its BPDA outline (snell-library.js, commit abf82ae): no paving behind its west wall line nor in the
# mesh-guarded light well along it (same A / t / n / edge table as snell-library.js)
_A, _t, _n = (74.08, 195.67), (0.47067, 0.88231), (-0.88231, 0.47067)
_at = lambda s_, o_: (_A[0] + _t[0] * s_ + _n[0] * o_, _A[1] + _t[1] * s_ + _n[1] * o_)
_edge = [(-1.63, 1.53), (0, 1.71), (2, 1.92), (4, 2.13), (6, 2.31), (8, 2.46), (10, 2.56), (12, 2.62), (14.5, 2.67), (17.04, 2.66)]
SNW_CUT = Polygon([_at(-1.63, -8.0)] + [_at(s_, d_) for s_, d_ in _edge] + [_at(17.04, -8.0)]).buffer(0)
REG = REG.difference(SNW_CUT).difference(SCC_KO.buffer(1.3))
brick, asph = [], []
for r in d['roads']:
    if r['t'] not in ('footway', 'path', 'pedestrian') or r.get('fw') in ('sidewalk', 'crossing', 'traffic_island', 'indoor') or r.get('tunnel') or r.get('bridge'):
        continue
    L = LineString(r['p'])
    if L.length < 2: continue
    clip = L.intersection(REG)
    if clip.is_empty: continue
    segs = [clip] if clip.geom_type == 'LineString' else [g for g in getattr(clip, 'geoms', []) if g.geom_type == 'LineString']
    s = r.get('surf')
    w = r.get('w') or (5 if r['t'] == 'pedestrian' else 3.0)
    for g in segs:
        if g.length < 1.5: continue
        rec = {'p': [[R(x), R(z)] for x, z in g.coords], 'w': R(min(max(w, 2.2), 8))}
        if s in ('asphalt',): asph.append(rec)
        elif s in ('concrete', 'paved'): pass  # ground already draws concrete
        else: brick.append(rec)
OUT['walks'] = {'brick': brick, 'asphalt': asph}
# ---------------- hardscape fill: paved campus ground between buildings (brick, per aerials) = region minus everything
# mapped (buildings, lawns/parks/commons, parking, pitches, rail) minus carriageways
VEHT = {'primary','secondary','tertiary','residential','unclassified','service','trunk','living_street'}
roadsB = unary_union([LineString(r['p']).buffer((r.get('w') or 7) / 2 + 0.3) for r in d['roads'] if r['t'] in VEHT and len(r['p']) > 1 and not r.get('tunnel')])
mapped = unary_union([Polygon(a['p']).buffer(0) for a in d['areas'] if len(a['p']) > 2 and a['k'] not in ('amenity=university', 'amenity=college', 'landuse=industrial', 'amenity=library', 'amenity=theatre', 'amenity=auditorium', 'leisure=sports_centre', 'leisure=fitness_centre', 'amenity=shelter', 'man_made=bridge')])
allB = unary_union(bld)
HREG = Polygon([(-100, 34), (70, -58), (150, -106), (270, -60), (285, 0), (200, 140), (120, 225), (40, 300), (-30, 300), (-60, 205), (-78, 120)]).difference(rail)
hard = HREG.difference(roadsB).difference(mapped).difference(allB.buffer(0.05))
# Snell service drive (OSM service way along the rail cut, behind Snell Library): the BPDA ortho shows asphalt from
# Snell's SE facade to the rail retaining wall, so no brick here. Cut the ground drive (+-2.5 m) + 0.3 m margin along
# the whole way, plus the straight Snell reach (facade -> rail, 9 m each side of the centreline, flat ends), plus rail.
SNELL_DRIVE = next(r['p'] for r in d['roads'] if r['t'] == 'service' and [100.3, 210.3] in r['p'] and [170.8, 135.8] in r['p'])
DRIVE_CUT = unary_union([LineString(SNELL_DRIVE).buffer(2.5 + 0.3),
                         LineString([(98.2, 212.5), (172.2, 134.3)]).buffer(9, cap_style=2), rail])
hard = hard.difference(DRIVE_CUT)
hard = hard.difference(COURT).difference(SCC).difference(SNW_CUT).difference(SCC_KO)
# ...and pave that reach (facade -> drive edge, drive -> rail wall) as asphalt apron instead, so grass doesn't show;
# it stops at the ground drive edge (+-2.5 m) so the ground's drive, curbs and markings stay on top.
apron = (HREG.difference(mapped).difference(allB.buffer(0.05))
         .intersection(LineString([(98.2, 212.5), (172.2, 134.3)]).buffer(9, cap_style=2))
         .difference(LineString(SNELL_DRIVE).buffer(2.5)))
OUT['apron'] = polys(unary_union([g for g in getattr(apron, 'geoms', [apron]) if g.area > 2]).simplify(0.1))
hard = unary_union([g for g in (hard.geoms if hasattr(hard, 'geoms') else [hard]) if g.area > 30]).buffer(-0.05).buffer(0.05)
OUT['hard'] = polys(hard.simplify(0.15))

js = '// GENERATED by site-core research script (research/buildings/site-core/gen_site.py) from OSM polygons — do not edit by hand.\nexport default ' + json.dumps(OUT, separators=(',', ':')) + ';\n'
open('/home/user/neu-campus/src/world/b/core/_site/data.js', 'w').write(js)
print({k: (len(v) if isinstance(v, list) else {kk: len(vv) for kk, vv in v.items()}) for k, v in OUT.items()}, len(js))
