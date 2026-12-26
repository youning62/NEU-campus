"""Repair r4 (owner 2026-12-25: "the walk can be flat, it only has to be higher than the walks round the Student Center;
the whole plaza can be flat"): vertical warp field DELTA(x,z) for the Snell-Curry court, replacing court_delta2.py (r3).
Court heights in the game = gen_geom.py r4 height + DELTA.
  * gen_geom.py r4 builds everything south of BAND_Z1 (z 72.2) at its FINAL height: the Snell-side plaza flat at Y0 0.07
    (grade 0 + paving; Snell's terrace plinth ~1.0 m above it, snell-32/33/34), the low zone round Curry at YC = -1.44
    (the terrain-r3 floor), and the level changes only at real stairs / ramps (10-riser stair, SE-planter path, island-walk
    ramp, Snell-walk ramp). DELTA = 0 there.
  * north of BAND_Z0 (z 69.0: canopy forecourt, sunken landing, Hayden / Blackman tip) it keeps the r12 convention (built
    round Y0): DELTA = F - Y0 = -1.51, so the forecourt is -1.44 and the landing in front of the canopy door -2.36.
  * between them gen_geom's native floor ramps Y0 -> YC; DELTA = F - native there, so the floor stays at F.
    i.e. DELTA(x, z) = F - gnat(z) everywhere (gnat = gen_geom's band function), a function of z only.
  * the court's west edge meets the Snell W plaza (DEM floor -0.0..-0.03): DELTA blends to (plaza - Y0) within 2.5 m.
usage: python3 -I research/buildings/site-terrain/court_delta3.py   (after gen_geom.py r4)
Writes src/world/b/core/_site/court-delta.json (same format as court_delta2.py)."""
import json, os, math
import numpy as np
from shapely.geometry import Polygon, Point, LineString, box
from shapely.ops import unary_union
from shapely.prepared import prep
from matplotlib.path import Path

HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
J = lambda p: json.load(open(os.path.join(REPO, p)))
C = J('src/world/b/core/_site/snell-curry-court-plan.json')
FORE = J('src/world/b/core/_site/curry-forecourt.json')['pits'][0]['mask']
Y0, YC = C['levels']['Y0'], C['pocket']['yc']
F = YC          # r5: the Curry walk ring is gen_geom's YC (-0.53, court-28 4 risers below the plaza); forecourt D = YC - Y0 = -0.60
BZ0, BZ1 = C['pocket']['band']
gnat = lambda z: Y0 + (YC - Y0) * min(1.0, max(0.0, (z - BZ0) / (BZ1 - BZ0)))
SLIVER = [[108.03, 77.36], [114.2, 74.06], [111.84, 69.65], [107.69, 71.87], [108.36, 73.11], [106.42, 74.14], [106.98, 75.2],
          [105.22, 76.15], [104.66, 75.09], [102.88, 74.48], [100.6, 75.7], [97.9, 82.79]]
area = Polygon(C['area']).buffer(0)
U = unary_union([area, Polygon(SLIVER).buffer(0), Polygon(FORE).buffer(0)]).buffer(0.05).buffer(-0.05)
U = max(getattr(U, 'geoms', [U]), key=lambda g: g.area)
SWJ = J('src/world/b/core/_site/snell-w-plaza.json')
SWP = Polygon(SWJ['mask'][0]).buffer(0)
SWG = np.array(SWJ['y'], float).reshape(SWJ['nz'], SWJ['nx'])
def swpY(x, z):
    best = None
    for dj in range(-4, 5):
        for di in range(-4, 5):
            i = int(round((x - SWJ['x0']) / SWJ['c'])) + di; j = int(round((z - SWJ['z0']) / SWJ['c'])) + dj
            if 0 <= i < SWJ['nx'] and 0 <= j < SWJ['nz'] and SWG[j, i] != SWJ['nodata']:
                d = di * di + dj * dj
                if best is None or d < best[0]: best = (d, SWG[j, i] / 1000.0)
    return best[1] if best else Y0
BLEND = 2.5
c = 0.5
x0, z0, x1, z1 = U.bounds; x0 -= 1; z0 -= 1; x1 += 1; z1 += 1
nx, nz = int((x1 - x0) / c) + 1, int((z1 - z0) / c) + 1
XS = x0 + np.arange(nx) * c; ZS = z0 + np.arange(nz) * c
D = np.zeros((nz, nx))
for j in range(nz):
    D[j, :] = F - gnat(ZS[j])
# west edge: blend to the Snell W plaza's floor (only where the court sits at Y0, i.e. z > BZ1)
SWPb = SWP.boundary
for j in range(nz):
    if ZS[j] <= BZ1: continue
    for i in range(nx):
        p = Point(XS[i], ZS[j])
        d = SWP.distance(p)
        if d < BLEND and area.buffer(1.0).contains(p):
            D[j, i] += (swpY(XS[i], ZS[j]) - Y0) * (1 - d / BLEND)
# lowered (stencil pit) polygons: wherever DELTA < -0.02 (north of the band)
inside = Path(np.array(U.exterior.coords)).contains_points(np.c_[np.repeat(XS[None], nz, 0).ravel(), np.repeat(ZS[:, None], nx, 1).ravel()]).reshape(nz, nx)
cells = [box(XS[i] - c / 2, ZS[j] - c / 2, XS[i] + c / 2, ZS[j] + c / 2) for (j, i) in zip(*np.nonzero(inside & (D < -0.02)))]
NZ_EDGE = LineString([(94.8, 48.0), (86.0, 48.0), (82.0, 57.6)])
# + everything of the court below grade at its final height (the low zone round Curry: pocket polys, the 10-riser stair's
# lower part, the entrance floor under the cantilever): the engine's ground stencil is cut there (as terrain r3 did for its
# whole basin), the depth cap only keeps the raised beds whose soil dips below grade
lowsrc = [Polygon(q['o']).buffer(0.25) for q in C['pocket']['polys']] + [Polygon(SLIVER).buffer(0), Polygon(FORE).buffer(0), Polygon(C['sunk']['poly']).buffer(0.3)]
low = unary_union(cells + lowsrc).intersection(U.union(NZ_EDGE.buffer(0.4))).buffer(0).simplify(0.05)
polys = [g for g in getattr(low, 'geoms', [low]) if g.area > 0.5]
capsrc = [w['p'] for w in C['walk'] if w['y'] < 0] + (C.get('capExtra') or [])
cap = unary_union([Polygon(q).buffer(0) for q in capsrc]).difference(low.buffer(0.02)).buffer(0)
caps = [g for g in getattr(cap, 'geoms', [cap]) if g.area > 0.05]
r3 = lambda v: round(float(v), 3)
out = {'x0': r3(XS[0]), 'z0': r3(ZS[0]), 'c': c, 'nx': nx, 'nz': nz,
       'd': [int(round(v * 1000)) for v in D.ravel()],
       'mask': [[[r3(x), r3(z)] for x, z in g.exterior.coords[:-1]] for g in polys],
       'holes': [[[[r3(x), r3(z)] for x, z in h.coords[:-1]] for h in g.interiors] for g in polys],
       'domain': [[r3(x), r3(z)] for x, z in U.exterior.coords[:-1]],
       'cap': [{'o': [[r3(x), r3(z)] for x, z in g.exterior.coords[:-1]], 'h': [[[r3(x), r3(z)] for x, z in h.coords[:-1]] for h in g.interiors]} for g in caps],
       'ringY': F - Y0, 'roseD': 0.0, 'basinF': F,
       'note': 'repair r4 (court_delta3.py): court built at final heights south of z 72.2 (plaza Y0, Curry low zone -1.44); -1.51 on the r12-convention forecourt north of z 69'}
json.dump(out, open(os.path.join(REPO, 'src/world/b/core/_site/court-delta.json'), 'w'), separators=(',', ':'))
print('grid', nx, nz, 'lowered polys', len(polys), 'area', round(low.area), 'caps', len(caps))
