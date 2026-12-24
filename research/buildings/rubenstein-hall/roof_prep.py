"""Precompute Rubenstein roof polygons (low 14 m roof = ring - high block - light well; high block) with shapely.
run: python3 -I research/buildings/rubenstein-hall/roof_prep.py  -> roof_polys.json (read by facades.py)"""
import json, os
from shapely.geometry import Polygon
H = os.path.dirname(os.path.abspath(__file__))
d = json.load(open(os.path.join(H, 'facade-all.json')))
ring = Polygon(d['ring'], [d['hole']])
HIGH = [[-344.51, 153.52], [-363.8, 163.8], [-359.4, 172.4], [-358.6, 181.8], [-335.69, 179.71], [-340.9, 171.3], [-343.8, 165.7]]
high = Polygon(HIGH).intersection(Polygon(d['ring'])).difference(Polygon(d['hole']))
low = ring.difference(Polygon(HIGH)).buffer(0)
out = {}
def polys(g):
    return [g] if g.geom_type == 'Polygon' else [p for p in g.geoms if p.area > 0.5]
out['low'] = [[list(map(lambda c: [round(c[0], 3), round(c[1], 3)], p.exterior.coords))[:-1] for p in polys(low)]][0]
out['high'] = [[list(map(lambda c: [round(c[0], 3), round(c[1], 3)], p.exterior.coords))[:-1] for p in polys(high)]][0]
out['interiors'] = [len(p.interiors) for p in polys(low) + polys(high)]
out['area'] = [low.area, high.area]
json.dump(out, open(os.path.join(H, 'roof_polys.json'), 'w'), indent=1)
print(out['interiors'], out['area'], [len(p) for p in out['low']], [len(p) for p in out['high']])
