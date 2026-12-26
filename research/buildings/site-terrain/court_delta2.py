"""Terrain r3 (owner 2026-12-25, shots 122/123/124: "this whole area is flat; the only descents are the Richards stairs
and the Dodge / Ell ramp"): new vertical warp field DELTA(x,z) for the Snell-Curry court, replacing court_delta.py's r1
field. Court heights in the game = r12 court height (gen_geom.py) + DELTA.
  * BASIN floor F = -1.44 (the corridor / ring floor) everywhere on the Curry side of the court: the corridor tip, the
    neck between Hayden's SE corner and Curry, the walk along the island's east curb, the lowered Curry walk (r12 pocket,
    -0.53) along Curry's W / SW faces out to the sculpture court at x 112 (shot 123: no step there any more; the
    sculpture court is lowered to the same floor). DELTA there = F - r12 height, so all of it is ONE flat floor.
  * the 4-step stair keeps its 4 risers (court-28): DELTA -0.91 on it, so its top is F + 0.60 = -0.84 (real DEM 4-step
    top -0.94, foot -1.53);
  * the sunken landing in front of the Curry canopy door (re-sited by gen_geom.py r3) = F - 0.92 (6 risers, court-25);
  * the rose plaza (Snell side) comes down to about -0.68 (DELTA -0.75 within 7 m of its centre; real DEM -0.69), so
    the plaza falls gently (<= ~6 %) from Snell's stair feet (unchanged, DELTA 0: snell-32/34/36 6-7 risers) to the
    4-step stair top and to the neck; those slopes are the only level changes left in the court besides real stairs.
  * building faces (Hayden, Blackman, Curry, Snell's north face) and Snell's low-wing ADA ramp foot are free (Neumann),
    Snell's NW entrance stair foot and the other open edges to unchanged ground are 0, the corridor edge -1.51.
usage: python3 -I research/buildings/site-terrain/court_delta2.py   (reads the r3 snell-curry-court-plan.json)
Writes src/world/b/core/_site/court-delta.json (same format as court_delta.py) and prints DELTA / slope checks."""
import json, os, math
import numpy as np
from shapely.geometry import Polygon, Point, LineString
from shapely.ops import unary_union
from shapely.prepared import prep
from matplotlib.path import Path
import scipy.sparse as sp, scipy.sparse.linalg as spl

HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
J = lambda p: json.load(open(os.path.join(REPO, p)))
C = J('src/world/b/core/_site/snell-curry-court-plan.json')
FORE = J('src/world/b/core/_site/curry-forecourt.json')['pits'][0]['mask']
OSM = J('src/data/osm.json')
F = -1.44
Y0, YC = C['levels']['Y0'], C['pocket']['yc']
RING_Y, ROSE_D, ROSE_R = F - Y0, -0.75, 7.0
SLIVER = [[108.03, 77.36], [114.2, 74.06], [111.84, 69.65], [107.69, 71.87], [108.36, 73.11], [106.42, 74.14], [106.98, 75.2],
          [105.22, 76.15], [104.66, 75.09], [102.88, 74.48], [100.6, 75.7], [97.9, 82.79]]
area = Polygon(C['area']).buffer(0)
U = unary_union([area, Polygon(SLIVER).buffer(0), Polygon(FORE).buffer(0)]).buffer(0.05).buffer(-0.05)
U = max(getattr(U, 'geoms', [U]), key=lambda g: g.area)
B = {n: Polygon(b['p']).buffer(0) for b in OSM['buildings'] for n in [b.get('name') or ''] if n in ('Hayden Hall', 'Blackman Auditorium', 'Curry Student Center')}
CO, CTU, CNV = (127.4, 113.5), (0.8813619, -0.47244174), (-0.47244174, -0.8813619)
CW = lambda u, v: (CO[0] + CTU[0] * u + CNV[0] * v, CO[1] + CTU[1] * u + CNV[1] * v)
CURRY = LineString([CW(-11.5, 16.6), CW(-11.5, 41), CW(0, 41), CW(7, 41), CW(7, 46), CW(2.3, 46), CW(2.3, 49), (102.3, 61.8)])
BL = unary_union([g.boundary for g in B.values()] + [CURRY])
NZ_EDGE = LineString([(94.8, 48.0), (86.0, 48.0), (82.0, 57.6)])
SC_EDGE = LineString([(112.1, 102.6), (112.1, 112.35), (111.43, 112.66)])      # seam to the (lowered) sculpture court
# Snell Library's north face + its low-wing ADA ramp (snellCut[0]) are free edges (the walk along Snell's north face is the
# real -1.4 walk between Curry and Snell's NW wing; the ADA ramp foot drops -> reported to the Snell team); only Snell's
# NW entrance stair (snellCut[1], snell-32/34/36: 6-7 risers) pins the plaza at 0
SNF = LineString([(111.43, 112.66), (66.2, 131.9)])
SN_ADA, SN_NW = Polygon(C['snellCut'][0]).buffer(0), Polygon(C['snellCut'][1]).buffer(0)
# ---- r12 court height pieces needed for the basin (port of site-snell-curry-court.js pocketY)
K = C['pocket']; F2 = Polygon(K['f2']); ST = K['stair']; STP = Polygon(ST['poly'])
PKU = unary_union([Polygon(q['o']).buffer(0) for q in K['polys']])
def pocketY(x, z):
    if ST['x0'] <= x < ST['x1'] and STP.contains(Point(x, z)): return None          # stair: uniform DELTA
    return YC + (Y0 - YC) * min(1.0, F2.distance(Point(x, z)) / K['ramp'])
# ---- basin zones (fixed DELTA)
SUNK = Polygon(C['sunk']['poly']).buffer(0)
tip = Polygon([(94.8, 48.0), (86.0, 48.0), (82.0, 57.6), (91.0, 62.5), (99.0, 56.0)])
NECK = Polygon([(82.0, 57.6), (86.8, 60.8), (91.7, 68.8), (92.2, 70.0), (93.1, 74.3), (93.8, 76.0), (94.3, 82.1), (95.0, 82.0),
                (97.9, 82.8), (100.6, 75.7), (102.88, 74.48), (107.69, 71.87), (102.3, 61.8), (94.8, 48.0), (86.0, 48.0)]).buffer(0)
ISL = Polygon(C['beds']['ISLAND']).buffer(0)
# walk along the island's east curb (r12 pocket ramp north of f2) + f2 + the corner to the sculpture court
EWALK = Polygon([(95.0, 82.0), (97.9, 82.8), (101.5, 89.6), (98.5, 93.0), (95.65, 93.8), (95.65, 94.6), (94.6, 94.6), (94.6, 82.7)]).buffer(0).difference(ISL)
BASIN = unary_union([tip, NECK, EWALK, F2.buffer(0.05), SUNK]).buffer(0)
BEDS = [Polygon(b).buffer(0) for k, b in C['beds'].items() if k not in ('CDB', 'NB1', 'NB2', 'HB')]   # beds inside the neck move with it
BASIN = BASIN.difference(unary_union(BEDS))
BP, SP_, STPp, ISLp = prep(BASIN), prep(SUNK), prep(STP.buffer(0.02)), prep(ISL)
c = 0.5
x0, z0, x1, z1 = U.bounds; x0 -= 1; z0 -= 1; x1 += 1; z1 += 1
nx, nz = int((x1 - x0) / c) + 1, int((z1 - z0) / c) + 1
XS = x0 + np.arange(nx) * c; ZS = z0 + np.arange(nz) * c
XX, ZZ = np.meshgrid(XS, ZS)
pts = np.c_[XX.ravel(), ZZ.ravel()]
inside = Path(np.array(U.exterior.coords)).contains_points(pts).reshape(nz, nx)
fixed = np.full((nz, nx), np.nan)
for (j, i) in zip(*np.nonzero(inside)):
    x, z = XS[i], ZS[j]; p = Point(x, z)
    if STPp.contains(p): fixed[j, i] = F - YC                         # 4-step stair: 4 risers kept, foot on F
    elif SP_.contains(p) or tip.contains(p): fixed[j, i] = RING_Y     # sunken landing / corridor tip (r12 levels - 1.51)
    elif BP.contains(p):
        y = pocketY(x, z) if PKU.contains(p) else Y0
        fixed[j, i] = F - y
    elif math.hypot(x - C['rose']['c'][0], z - C['rose']['c'][1]) <= ROSE_R: fixed[j, i] = ROSE_D
# Snell W plaza (site-snell-west-plaza, lowered DEM floor): where the court's west edge meets it, the court paving
# (Y0 over the walk) is held at the plaza's height, so the walk from the plaza into the court is flat / downhill
SWJ = json.load(open(os.path.join(REPO, 'src/world/b/core/_site/snell-w-plaza.json')))
SWP = Polygon(SWJ['mask'][0]).buffer(0)
SWG = np.array(SWJ['y'], float).reshape(SWJ['nz'], SWJ['nx'])
def swpY(x, z):
    best = None
    for dj in range(-3, 4):
        for di in range(-3, 4):
            i = int(round((x - SWJ['x0']) / SWJ['c'])) + di; j = int(round((z - SWJ['z0']) / SWJ['c'])) + dj
            if 0 <= i < SWJ['nx'] and 0 <= j < SWJ['nz'] and SWG[j, i] != SWJ['nodata']:
                d = (di * di + dj * dj)
                if best is None or d < best[0]: best = (d, SWG[j, i] / 1000.0)
    return best[1] if best else 0.0
def bclass(x, z):
    p = Point(x, z)
    if NZ_EDGE.distance(p) < 0.8: return RING_Y
    if SC_EDGE.distance(p) < 0.8: return F - YC
    if BL.distance(p) < 0.8: return None
    if SN_NW.distance(p) < 0.8: return 0.0
    if SN_ADA.distance(p) < 0.8 or SNF.distance(p) < 0.8: return None
    if SWP.distance(p) < 0.8: return swpY(x, z) - Y0                 # flush with the Snell W plaza (no up-step into the court)
    return 0.0
idx = -np.ones((nz, nx), int); unk = [(j, i) for (j, i) in zip(*np.nonzero(inside)) if np.isnan(fixed[j, i])]
for k, (j, i) in enumerate(unk): idx[j, i] = k
A = sp.lil_matrix((len(unk), len(unk))); b = np.zeros(len(unk)); cache = {}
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
Dl = np.zeros((nz, nx)); Dl[inside] = np.nan_to_num(fixed[inside])
for k, (j, i) in enumerate(unk): Dl[j, i] = sol[k]
ext = Dl.copy(); ins2 = inside.copy()
for _ in range(2):
    nxt = ext.copy(); m2 = ins2.copy()
    for (j, i) in zip(*np.nonzero(~ins2)):
        vals = [ext[jj, ii] for jj, ii in ((j + 1, i), (j - 1, i), (j, i + 1), (j, i - 1)) if 0 <= jj < nz and 0 <= ii < nx and ins2[jj, ii]]
        if vals: nxt[j, i] = sum(vals) / len(vals); m2[j, i] = True
    ext, ins2 = nxt, m2
from shapely.geometry import box
cells = [box(XS[i] - c / 2, ZS[j] - c / 2, XS[i] + c / 2, ZS[j] + c / 2) for (j, i) in zip(*np.nonzero(ins2 & (ext < -0.02)))]
low = unary_union(cells).intersection(U.union(NZ_EDGE.buffer(0.4)).union(SC_EDGE.buffer(0.4))).buffer(0)
low = low.simplify(0.05)
polys = [g for g in getattr(low, 'geoms', [low]) if g.area > 0.5]
capsrc = [C['sunk']['poly']] + [q['o'] for q in C['pocket']['polys']] + [w['p'] for w in C['walk'] if w['y'] < 0] + (C.get('capExtra') or [])
cap = unary_union([Polygon(q).buffer(0) for q in capsrc]).difference(low.buffer(0.02)).buffer(0)
caps = [g for g in getattr(cap, 'geoms', [cap]) if g.area > 0.05]
out = {'x0': round(float(XS[0]), 3), 'z0': round(float(ZS[0]), 3), 'c': c, 'nx': nx, 'nz': nz,
       'd': [int(round(v * 1000)) for v in ext.ravel()],
       'mask': [[[round(x, 3), round(z, 3)] for x, z in g.exterior.coords[:-1]] for g in polys],
       'holes': [[[[round(x, 3), round(z, 3)] for x, z in h.coords[:-1]] for h in g.interiors] for g in polys],
       'domain': [[round(x, 3), round(z, 3)] for x, z in U.exterior.coords[:-1]],
       'cap': [{'o': [[round(x, 3), round(z, 3)] for x, z in g.exterior.coords[:-1]], 'h': [[[round(x, 3), round(z, 3)] for x, z in h.coords[:-1]] for h in g.interiors]} for g in caps],
       'ringY': RING_Y, 'roseD': ROSE_D, 'basinF': F, 'note': 'terrain r3 (court_delta2.py): basin F on the Curry side, rose -0.55'}
json.dump(out, open(os.path.join(REPO, 'src/world/b/core/_site/court-delta.json'), 'w'), separators=(',', ':'))
np.save(os.path.join(REPO, '.agent/terrain/flat/delta2.npy'), ext)
def at(x, z):
    i = (x - XS[0]) / c; j = (z - ZS[0]) / c; i0, j0 = int(i), int(j); fi, fj = i - i0, j - j0; E = ext
    return E[j0, i0] * (1 - fi) * (1 - fj) + E[j0, i0 + 1] * fi * (1 - fj) + E[j0 + 1, i0] * (1 - fi) * fj + E[j0 + 1, i0 + 1] * fi * fj
# slope of the WALK surface (r12 height + DELTA) on the plain paving (outside beds / basin / stairs)
gy, gx = np.gradient(Dl, c); sl = np.hypot(gx, gy)
free = np.zeros_like(inside)
for (j, i) in unk: free[j, i] = True
print('grid', nx, nz, 'unknowns', len(unk), 'lowered polys', len(polys), 'area', round(low.area))
print('DELTA slope on the free (Laplace) cells: max %.1f%%  p95 %.1f%%' % (sl[free].max() * 100, np.percentile(sl[free], 95) * 100))
for n, (x, z) in {'landing': (102.0, 66.5), 'old landing': (97.3, 61.9), 'neck': (95, 76), 'island E walk': (97.5, 86), 'pocket walk': (100, 96),
                  'Curry W door': (104.2, 94.6), 'pocket S (123 cam)': (104, 108), 'SC seam': (111.8, 107), '4-step top': (94.4, 96),
                  'rose c': (82, 99.2), 'rose E': (90, 97), 'Hayden SSE': (76.5, 85.5), 'gap N_BED/ISLAND': (93.5, 79.5), 'Snell N foot': (90, 119),
                  'Snell NW foot': (75, 128), 'west edge': (57, 100), 'pocket ramp S': (100, 113)}.items():
    print('  %-20s %6.1f %6.1f  delta %+.2f' % (n, x, z, at(x, z)))
