"""Terrain r1: vertical warp field DELTA(x,z) that lowers the owner-approved Snell-Curry court (r12) onto the real
ground instead of clipping it (USGS 3DEP 2021 1 m DEM, see dem_samples.json; game y = NAVD88 - 3.60 m).
Real relative levels kept by r12 (4-step stair rose -> lowered Curry walk, 6-riser stair -> sunken canopy landing) are
unchanged; the whole court moves down by DELTA:
  * north zone (sunken canopy landing + court tip at the Hayden/Blackman corridor): -1.51, so the court paving (0.07)
    lands flush on the restored ring floor -1.44
    (real corridor -1.48, real landing -2.40 -> landing -0.85 - 1.51 = -2.36; Curry canopy door lowered by 2.36)
  * Curry court-entrance pocket under the cantilever (v1 ring sliver) + Lane A's forecourt notch: free (Laplace)
  * compass-rose disc: 0 = the plaza keeps its owner-approved level (real rose -0.75 .. -0.87, i.e. ~0.7 m above the
    ring floor; keeping it at the game's grade keeps every door on it (Hayden SSE, Curry west addition) and the 4-step
    stair (plaza 0.07 -> lowered Curry walk -0.53) exactly as approved; the north zone therefore drops 1.44 m to the
    plaza through the neck between Hayden's SE corner and Curry instead of the real ~0.7 m)
  * 0 on every open edge to unchanged ground (Snell Library's stair foot / low wing / NW wing, the west lawns, the
    sculpture court at the SE corner); building faces (Hayden, Blackman, Curry) are free (Neumann)
  * a discrete Laplace solve fills the rest (smooth slopes <= ~8 %)
Domain = court area + the Curry court-entrance pocket under the cantilever (v1 ring sliver) + Lane A's forecourt notch.
Writes src/world/b/core/_site/court-delta.json: {x0,z0,c,nx,nz,d (int16 mm, row-major z then x), mask:[polys], doors}.
usage: python3 -I research/buildings/site-terrain/court_delta.py"""
import json, os, math
import numpy as np
from shapely.geometry import Polygon, Point, LineString
from shapely.ops import unary_union
from matplotlib.path import Path
import scipy.sparse as sp, scipy.sparse.linalg as spl

HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
J = lambda p: json.load(open(os.path.join(REPO, p)))
C = J('src/world/b/core/_site/snell-curry-court-plan.json')
FORE = J('src/world/b/core/_site/curry-forecourt.json')['pits'][0]['mask']
OSM = J('src/data/osm.json')
RING_Y, ROSE_D = -1.51, 0.0          # -1.51 + court paving 0.07 = ring floor -1.44 (flush join)
SLIVER = [[108.03, 77.36], [114.2, 74.06], [111.84, 69.65], [107.69, 71.87], [108.36, 73.11], [106.42, 74.14], [106.98, 75.2],
          [105.22, 76.15], [104.66, 75.09], [102.88, 74.48], [100.6, 75.7], [97.9, 82.79]]
area = Polygon(C['area']).buffer(0)
U = unary_union([area, Polygon(SLIVER).buffer(0), Polygon(FORE).buffer(0)]).buffer(0.05).buffer(-0.05)
U = max(getattr(U, 'geoms', [U]), key=lambda g: g.area)
B = {n: Polygon(b['p']).buffer(0) for b in OSM['buildings'] for n in [b.get('name') or ''] if n in ('Hayden Hall', 'Blackman Auditorium', 'Curry Student Center')}
CO, CTU, CNV = (127.4, 113.5), (0.8813619, -0.47244174), (-0.47244174, -0.8813619)
CW = lambda u, v: (CO[0] + CTU[0] * u + CNV[0] * v, CO[1] + CTU[1] * u + CNV[1] * v)
# Curry faces in curry-student-center.js's frame (OSM's outline is ~1 m off here)
CURRY = LineString([CW(-11.5, 16.6), CW(-11.5, 41), CW(0, 41), CW(7, 41), CW(7, 46), CW(2.3, 46), CW(2.3, 49), (102.3, 61.8)])
BL = unary_union([g.boundary for g in B.values()] + [CURRY])
NZ_EDGE = LineString([(94.8, 48.0), (86.0, 48.0), (82.0, 57.6)])
c = 0.5
x0, z0, x1, z1 = U.bounds; x0 -= 1; z0 -= 1; x1 += 1; z1 += 1
nx, nz = int((x1 - x0) / c) + 1, int((z1 - z0) / c) + 1
XS = x0 + np.arange(nx) * c; ZS = z0 + np.arange(nz) * c
XX, ZZ = np.meshgrid(XS, ZS)
pts = np.c_[XX.ravel(), ZZ.ravel()]
inside = Path(np.array(U.exterior.coords)).contains_points(pts).reshape(nz, nx)
fixed = np.full((nz, nx), np.nan)
SPp = Path(np.array(C['sunk']['poly']))
SLV = unary_union([Polygon(SLIVER).buffer(0), Polygon(FORE).buffer(0)]).difference(area.difference(Polygon(FORE).buffer(0)))
tip = Polygon([(94.8, 48.0), (86.0, 48.0), (82.0, 57.6), (91.0, 62.5), (99.0, 56.0)])
for (j, i) in zip(*np.nonzero(inside)):
    x, z = XS[i], ZS[j]
    if SPp.contains_point((x, z)) or tip.contains(Point(x, z)): fixed[j, i] = RING_Y
    elif math.hypot(x - C['rose']['c'][0], z - C['rose']['c'][1]) <= C['rose']['r'] - 1.0: fixed[j, i] = ROSE_D
# boundary class for an outside neighbour: nearest boundary of U at the midpoint
def bclass(x, z):
    p = Point(x, z)
    if NZ_EDGE.distance(p) < 0.8: return RING_Y
    if BL.distance(p) < 0.8: return None          # building face -> Neumann
    return 0.0
idx = -np.ones((nz, nx), int); unk = [(j, i) for (j, i) in zip(*np.nonzero(inside)) if np.isnan(fixed[j, i])]
for k, (j, i) in enumerate(unk): idx[j, i] = k
A = sp.lil_matrix((len(unk), len(unk))); b = np.zeros(len(unk))
cache = {}
for k, (j, i) in enumerate(unk):
    diag = 0
    for dj, di in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        jj, ii = j + dj, i + di
        if inside[jj, ii]:
            diag += 1
            if np.isnan(fixed[jj, ii]): A[k, idx[jj, ii]] -= 1
            else: b[k] += fixed[jj, ii]
        else:
            key = (jj, ii)
            if key not in cache: cache[key] = bclass((XS[i] + XS[ii]) / 2, (ZS[j] + ZS[jj]) / 2)
            v = cache[key]
            if v is None: continue
            diag += 1; b[k] += v
    A[k, k] = diag if diag else 1
sol = spl.spsolve(A.tocsr(), b)
Dl = np.zeros((nz, nx))
Dl[inside] = np.nan_to_num(fixed[inside])
for k, (j, i) in enumerate(unk): Dl[j, i] = sol[k]
# extend 2 cells outward (bilinear sampling at the edge), then zero elsewhere
ext = Dl.copy(); ins2 = inside.copy()
for _ in range(2):
    nxt = ext.copy(); m2 = ins2.copy()
    for (j, i) in zip(*np.nonzero(~ins2)):
        vals = [ext[jj, ii] for jj, ii in ((j + 1, i), (j - 1, i), (j, i + 1), (j, i - 1)) if 0 <= jj < nz and 0 <= ii < nx and ins2[jj, ii]]
        if vals: nxt[j, i] = sum(vals) / len(vals); m2[j, i] = True
    ext, ins2 = nxt, m2
# lowered-area mask (delta < -0.02) as polygons, clipped to U (stencil opening + pit floor)
from shapely.geometry import box
cells = [box(XS[i] - c / 2, ZS[j] - c / 2, XS[i] + c / 2, ZS[j] + c / 2) for (j, i) in zip(*np.nonzero(ins2 & (ext < -0.02)))]
low = unary_union(cells).intersection(U.union(NZ_EDGE.buffer(0.4))).buffer(0)   # overlap the ring edge: no gap
low = low.simplify(0.05)
polys = [g for g in getattr(low, 'geoms', [low]) if g.area > 0.5]
# the court's old invisible depth cap (below-grade parts) is only needed where the court is NOT lowered (outside `low`:
# there the engine's stencil pit takes over)
capsrc = [C['sunk']['poly']] + [q['o'] for q in C['pocket']['polys']] + [w['p'] for w in C['walk'] if w['y'] < 0] + (C.get('capExtra') or [])
cap = unary_union([Polygon(q).buffer(0) for q in capsrc]).difference(low.buffer(0.02)).buffer(0)
caps = [g for g in getattr(cap, 'geoms', [cap]) if g.area > 0.05]
gy, gx = np.gradient(Dl, c)
slope = np.hypot(gx, gy)[inside]
out = {'x0': round(float(XS[0]), 3), 'z0': round(float(ZS[0]), 3), 'c': c, 'nx': nx, 'nz': nz,
       'd': [int(round(v * 1000)) for v in ext.ravel()],
       'mask': [[[round(x, 3), round(z, 3)] for x, z in g.exterior.coords[:-1]] for g in polys],
       'holes': [[[[round(x, 3), round(z, 3)] for x, z in h.coords[:-1]] for h in g.interiors] for g in polys],
       'domain': [[round(x, 3), round(z, 3)] for x, z in U.exterior.coords[:-1]],
       'cap': [{'o': [[round(x, 3), round(z, 3)] for x, z in g.exterior.coords[:-1]], 'h': [[[round(x, 3), round(z, 3)] for x, z in h.coords[:-1]] for h in g.interiors]} for g in caps],
       'ringY': RING_Y, 'roseD': ROSE_D}
json.dump(out, open(os.path.join(REPO, 'src/world/b/core/_site/court-delta.json'), 'w'), separators=(',', ':'))
def at(x, z):
    i = (x - XS[0]) / c; j = (z - ZS[0]) / c; i0, j0 = int(i), int(j); fi, fj = i - i0, j - j0
    E = ext
    return E[j0, i0] * (1 - fi) * (1 - fj) + E[j0, i0 + 1] * fi * (1 - fj) + E[j0 + 1, i0] * (1 - fi) * fj + E[j0 + 1, i0 + 1] * fi * fj
print('grid', nx, nz, 'unknowns', len(unk), 'lowered polys', len(polys), 'area', round(low.area), 'max slope %.1f%%, p95 %.1f%%' % (slope.max() * 100, np.percentile(slope, 95) * 100))
for n, (x, z) in {'landing': (97.3, 61.9), 'stair top': (94, 60), 'neck': (95, 76), 'sliver/box': (110, 74), 'rose c': (82, 99.2), 'pocket stair': (95.1, 96),
                  'pocket walk': (100, 96), 'Curry W door': (104.2, 94.6), 'pocket S': (106, 109), 'Hayden SSE door?': (76.5, 83.4), 'Snell foot': (89, 121), 'west edge': (57, 100)}.items():
    print('  %-18s %6.1f %6.1f  delta %+.2f' % (n, x, z, at(x, z)))
