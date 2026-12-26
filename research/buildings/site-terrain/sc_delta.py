"""Terrain r3 (2026-12-25, owner shot 123: "the cliff at x~112 between the court's lowered walk and the sculpture court"):
height field for the Curry-Snell SCULPTURE COURT (site-sculpture-court). The Snell-Curry court basin is now one flat floor
F = -1.44 (court_delta2.py) and the real DEM has the sculpture court low too (-0.92..-0.98 game y; footbridge landing -1.27),
but the game's neighbours on the east (rail-side drive / service road, footbridge landing, Robinson frontage) stay at 0.
DSC(x,z) = F (-1.51, so the court paving at +0.07 is flush with the -1.44 basin) on the west part of the court (x <= XF: the seam with the Snell-Curry court walk at x 112, Snell's NE glass
side, Curry's SW corner), 0 on the court's outer east / south-east / north-east edges (drive), harmonic in between
(Laplace; Neumann on the building faces and round the dock pit) = one gentle ramp along the winding path.
The dock pit itself is not lowered (its floor DY and ramp stay; only its court-side rim follows DSC).
Writes src/world/b/core/_site/court-sc-delta.json (grid x0 z0 c nx nz, d in mm) and .agent/terrain/sc/dsc.npy."""
import json, os, math
import numpy as np
from matplotlib.path import Path
HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
P = json.load(open(os.path.join(REPO, 'src/world/b/core/_site/court-plan.json')))
F = -1.51; XF = 138.0; C = 0.5   # paving (+0.07 in the GLB) tops out at -1.44 = the basin floor
X0, X1, Z0, Z1 = 108.0, 194.0, 80.0, 155.0
nx, nz = int((X1 - X0) / C) + 1, int((Z1 - Z0) / C) + 1
xs = X0 + np.arange(nx) * C; zs = Z0 + np.arange(nz) * C
XX, ZZ = np.meshgrid(xs, zs); pts = np.c_[XX.ravel(), ZZ.ravel()]
court = Path(np.array(P['court'])); pit = Path(np.array(P['pit']))
inC = court.contains_points(pts, radius=1e-9).reshape(nz, nx)
inC = inC | Path(np.array(P['court'])).contains_points(pts, radius=0.6).reshape(nz, nx) | Path(np.array(P['court'])).contains_points(pts, radius=-0.6).reshape(nz, nx)
inPit = pit.contains_points(pts).reshape(nz, nx)
dom = inC & ~inPit
# outer (drive) edges = 0: court ring from (149.54,151.68) round the east to (168.82,84.0)
ring = P['court']
def segd(p, a, b):
    a = np.array(a); b = np.array(b); e = b - a; L2 = max(e @ e, 1e-9)
    t = np.clip(((p - a) @ e) / L2, 0, 1); return np.hypot(*(p - a - np.outer(t, e)).T)
i0 = min(range(len(ring)), key=lambda i: math.dist(ring[i], (149.54, 151.68)))
i1 = min(range(len(ring)), key=lambda i: math.dist(ring[i], (168.82, 84.0)))
outer = ring[i0:i1 + 1] if i0 < i1 else ring[i0:] + ring[:i1 + 1]
dd = np.full(len(pts), 1e9)
for a, b in zip(outer, outer[1:]): dd = np.minimum(dd, segd(pts, a, b))
dd = dd.reshape(nz, nx)
fix0 = dom & (dd < 0.8)
fixF = dom & (XX <= XF)
fixed = fix0 | fixF
D = np.zeros((nz, nx)); D[fixF] = F
free = dom & ~fixed
from scipy import ndimage
lab, nl = ndimage.label(dom)
good = set(np.unique(lab[fixed])) - {0}
orphan = dom & ~np.isin(lab, list(good))
print('orphan cells', orphan.sum(), 'components', nl)
dom = dom & ~orphan; free = free & ~orphan
# sparse Laplace solve, Neumann = only in-domain neighbours count
import scipy.sparse as sp, scipy.sparse.linalg as spl
fid = -np.ones((nz, nx), int); fid[free] = np.arange(free.sum())
rows, cols, vals = [], [], []; rhs = np.zeros(free.sum())
for j, i in zip(*np.nonzero(free)):
    k = fid[j, i]; n = 0
    for dj, di in ((0, 1), (0, -1), (1, 0), (-1, 0)):
        jj, ii = j + dj, i + di
        if not (0 <= jj < nz and 0 <= ii < nx) or not dom[jj, ii]: continue
        n += 1
        if free[jj, ii]: rows.append(k); cols.append(fid[jj, ii]); vals.append(-1.0)
        else: rhs[k] += D[jj, ii]
    rows.append(k); cols.append(k); vals.append(float(max(n, 1)))
A = sp.csr_matrix((vals, (rows, cols)), shape=(free.sum(),) * 2)
D[free] = spl.spsolve(A, rhs)
it, ch = 0, 0.0
print('iters', it, 'change', ch)
# extend outside the domain (nearest in-domain value) so bilinear lookups near edges stay sane; pit cells = nearest rim
from scipy import ndimage
idx = ndimage.distance_transform_edt(~dom, return_distances=False, return_indices=True)
Dx = D[idx[0], idx[1]]
Dx[~(inC | inPit)] = 0.0
far = ndimage.distance_transform_edt(~(inC | inPit)) * C
Dx[far > 0] = 0.0
gz, gx = np.gradient(D, C)
sl = np.hypot(gx, gz)[free]
print('free cells', free.sum(), 'slope p50/p95/max %.3f %.3f %.3f' % (np.percentile(sl, 50), np.percentile(sl, 95), sl.max()))
os.makedirs(os.path.join(REPO, '.agent/terrain/sc'), exist_ok=True)
np.save(os.path.join(REPO, '.agent/terrain/sc/dsc.npy'), Dx)
out = {'note': 'terrain r3: sculpture court height offset DSC (research/buildings/site-terrain/sc_delta.py); d in mm, bilinear; F west of x %.0f, 0 on the drive edges' % XF,
       'x0': X0, 'z0': Z0, 'c': C, 'nx': nx, 'nz': nz, 'F': F, 'gap': [[111.9, 102.95], [112.1, 102.9], [115.55, 101.07], [118.11, 105.58], [118.7, 106.5], [112.8, 110.9], [111.9, 110.9]], 'd': [int(round(v * 1000)) for v in Dx.ravel()]}
json.dump(out, open(os.path.join(REPO, 'src/world/b/core/_site/court-sc-delta.json'), 'w'), separators=(',', ':'))
def at(x, z):
    i = (x - X0) / C; j = (z - Z0) / C; i0, j0 = int(i), int(j); fi, fj = i - i0, j - j0
    return Dx[j0, i0] * (1 - fi) * (1 - fj) + Dx[j0, i0 + 1] * fi * (1 - fj) + Dx[j0 + 1, i0] * (1 - fi) * fj + Dx[j0 + 1, i0 + 1] * fi * fj
for name, p in [('seam 112,111.5', (112.6, 111.5)), ('island15', (135, 121)), ('path 150,116', (150, 116)), ('sphere', (163, 104)),
                ('pond', (160, 99)), ('main/branch 183,100', (183, 100)), ('NE 181,86', (181, 86)), ('pit N rim 150,126', (150, 126.5)),
                ('pit W rim 140,130', (140.5, 130)), ('curry S 150,100', (150, 101)), ('curry S 165,92', (165, 92))]:
    print('%-22s %.2f' % (name, at(*p)))
