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
# Husky plaza beds (grass polys around (82,98))
hp = [Polygon(a['p']).buffer(0) for a in d['areas'] if a['k'] == 'landuse=grass' and Polygon(a['p']).centroid.distance(Point(80, 100)) < 20]
OUT['hp'] = {'beds': [ring(g) for g in hp]}

# ---------------- campus walk ribbons (south of Huntington, core region)
REG = Polygon([(-100, 34), (70, -58), (150, -106), (270, -60), (300, 0), (200, 140), (110, 240), (60, 350), (-170, 360), (-170, 228), (-62, 205), (-78, 120), (-100, 34)])
rail = unary_union([Polygon(a['p']).buffer(0) for a in d['areas'] if a['k'] == 'landuse=railway'])
REG = REG.difference(rail)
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
hard = unary_union([g for g in (hard.geoms if hasattr(hard, 'geoms') else [hard]) if g.area > 30]).buffer(-0.05).buffer(0.05)
OUT['hard'] = polys(hard.simplify(0.15))

js = '// GENERATED by site-core research script (research/buildings/site-core/gen_site.py) from OSM polygons — do not edit by hand.\nexport default ' + json.dumps(OUT, separators=(',', ':')) + ';\n'
open('/home/user/neu-campus/src/world/b/core/_site/data.js', 'w').write(js)
print({k: (len(v) if isinstance(v, list) else {kk: len(vv) for kk, vv in v.items()}) for k, v in OUT.items()}, len(js))
