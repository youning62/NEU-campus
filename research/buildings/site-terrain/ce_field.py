"""Terrain r3 (2026-12-25, owner shot 124: "remove the up-slope at the Curry east entrance"): new floor for the Curry east
lane (site-curry-east). Lane A's field climbed from the lane floor (-1.3) back to grade within 18 m of the core, so the
drive in front of the east entrance canopy rose toward Robinson / the Science Quad. Now:
  - the whole forecourt in front of the entrance (the SE lobe of the lane mask: canopy, drive junction, sidewalk at the
    Science Quad tent corner) is FLAT at the lane floor -D (-1.3; the lane is reached only by the Mugar / Dodge ramp);
  - the drive is lowered further: two new ramps along the walks carry the low floor back to the game's grade (0)
    away from the entrance, each a harmonic (Laplace) floor between the flat lobe and a 0 line, Neumann on the sides:
      DS: the drive SOUTH between the koi-pond lawn and Robinson's west face, 0 at the sculpture court edge z 84 (~5 %),
      EL: the lane EAST between the Science Quad lawn and Robinson's north face, 0 at x 206 (~4.5 %);
  - the NE lobe (drive north past the tent) keeps a ramp to 0 at its end x 182.5, now harmonic too (~7-8 %).
Polygons DS / EL come from the ground road / brick / lawn meshes (game raycast of ground-road, site-core-paths brick,
ground-grass) and Robinson's footprint. Writes src/world/b/core/_site-curry-east/r3.json {field grid, DS, EL, lobe, walls}."""
import json, os, math
import numpy as np
from matplotlib.path import Path
import scipy.sparse as sp, scipy.sparse.linalg as spl
from scipy import ndimage
HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
CE = json.load(open(os.path.join(REPO, 'src/world/b/core/_site-curry-east/plan.json')))
D = CE['D']
LOBE = [[160.6, 42.8], [166.6, 53.9], [164.211, 55.4], [167.958, 62.5], [176.8, 57.5], [181.0, 47.317], [176.0, 50.0],
        [174.0, 50.0], [168.0, 38.0], [168.0, 37.0], [164.6, 31.6]]
PLANTER_W = [[176.8, 57.5], [175.902, 57.776], [175.015, 58.874], [174.693, 60.18], [174.909, 61.538], [176.185, 64.031], [178.081, 63.017]]
DS = [[167.958, 62.5], *PLANTER_W, [179.6, 65.5], [182.0, 70.2], [184.6, 78.4], [188.2, 84.0], [179.75, 84.0], [177.5, 80.0], [172.0, 70.0]]
EL = [[181.0, 47.317], [190.0, 42.3], [200.0, 37.0], [206.0, 33.8], [206.0, 46.9], [200.0, 49.75], [190.0, 55.0], [187.67, 56.245],
      [186.185, 53.468], [184.614, 53.287], [177.242, 56.889], [176.8, 57.5]]
X0, X1, Z0, Z1, C = 150.0, 212.0, 14.0, 90.0, 0.5
nx, nz = int((X1 - X0) / C) + 1, int((Z1 - Z0) / C) + 1
XX, ZZ = np.meshgrid(X0 + np.arange(nx) * C, Z0 + np.arange(nz) * C); pts = np.c_[XX.ravel(), ZZ.ravel()]
inp = lambda p, r=0: Path(np.array(p)).contains_points(pts, radius=r).reshape(nz, nx)
mask = inp(CE['mask']); core = inp(CE['core']); lobe = inp(LOBE); ds = inp(DS); el = inp(EL)
dom = mask | ds | el
F = np.zeros((nz, nx))
fixF = dom & (core | lobe)
fix0 = (mask & ~core & ~lobe & (XX >= 181.9)) | (ds & (ZZ >= 83.75)) | (el & (XX >= 205.75))
F[fixF] = -D
free = dom & ~fixF & ~fix0
lab, nl = ndimage.label(dom); good = set(np.unique(lab[fixF | fix0])) - {0}
orph = free & ~np.isin(lab, list(good)); free &= ~orph
fid = -np.ones((nz, nx), int); fid[free] = np.arange(free.sum())
rows, cols, vals = [], [], []; rhs = np.zeros(free.sum())
for j, i in zip(*np.nonzero(free)):
    k = fid[j, i]; n = 0
    for dj, di in ((0, 1), (0, -1), (1, 0), (-1, 0)):
        jj, ii = j + dj, i + di
        if not (0 <= jj < nz and 0 <= ii < nx) or not dom[jj, ii] or orph[jj, ii]: continue
        n += 1
        if free[jj, ii]: rows.append(k); cols.append(fid[jj, ii]); vals.append(-1.0)
        else: rhs[k] += F[jj, ii]
    rows.append(k); cols.append(k); vals.append(float(max(n, 1)))
F[free] = spl.spsolve(sp.csr_matrix((vals, (rows, cols)), shape=(free.sum(),) * 2), rhs)
idx = ndimage.distance_transform_edt(~dom, return_distances=False, return_indices=True)
Fx = F[idx[0], idx[1]]
gz, gx = np.gradient(Fx, C); sl = np.hypot(gx, gz)
for nm, m in (('DS', ds & free), ('EL', el & free), ('NE', mask & free)):
    if m.any(): print('%s slope p50 %.3f p95 %.3f' % (nm, np.percentile(sl[m], 50), np.percentile(sl[m], 95)))
def at(x, z):
    i = (x - X0) / C; j = (z - Z0) / C; i0, j0 = int(i), int(j); fi, fj = i - i0, j - j0
    return Fx[j0, i0] * (1 - fi) * (1 - fj) + Fx[j0, i0 + 1] * fi * (1 - fj) + Fx[j0 + 1, i0] * (1 - fi) * fj + Fx[j0 + 1, i0 + 1] * fi * fj
for nm, p in (('door', (164.5, 46)), ('camera 124', (179, 52)), ('DS mid', (176, 72)), ('DS end', (182, 83.5)), ('EL mid', (192, 47)),
              ('EL end', (205, 41)), ('NE mid', (175, 27)), ('NE end', (182, 24))):
    print('%-12s %.2f' % (nm, at(*p)))
out = {'note': 'terrain r3 (research/buildings/site-terrain/ce_field.py): lane floor outside the core; grid d in mm, bilinear',
       'x0': X0, 'z0': Z0, 'c': C, 'nx': nx, 'nz': nz, 'd': [int(round(v * 1000)) for v in Fx.ravel()],
       'lobe': LOBE, 'DS': DS, 'EL': EL,
       # retaining edges (low side = lane): [polyline, kind] kind wall = lawn / quad side (coping + rail), plinth = building face
       'walls': [[[[164.211, 55.4], [167.958, 62.5]], 'wall'], [[[181.0, 47.317], [176.0, 50.0], [174.0, 50.0]], 'wall'],
                 [[[167.958, 62.5], [172.0, 70.0], [177.5, 80.0], [179.75, 84.0]], 'wall'],
                 [PLANTER_W, 'wall'], [[[178.081, 63.017], [179.6, 65.5], [182.0, 70.2], [184.6, 78.4], [188.2, 84.0]], 'plinth'],
                 [[[181.0, 47.317], [190.0, 42.3], [200.0, 37.0], [206.0, 33.8]], 'wall'],
                 [[[176.8, 57.5], [177.242, 56.889], [184.614, 53.287], [186.185, 53.468], [187.67, 56.245]], 'wall'],
                 [[[187.67, 56.245], [190.0, 55.0], [200.0, 49.75], [206.0, 46.9]], 'plinth']]}
json.dump(out, open(os.path.join(REPO, 'src/world/b/core/_site-curry-east/r3.json'), 'w'), separators=(',', ':'))
np.save(os.path.join(REPO, '.agent/terrain/ce/field.npy'), Fx)
print('written')
