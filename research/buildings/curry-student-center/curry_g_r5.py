"""Repair r5: Curry's base-lowering field for curry_base_r4.py. Terrain r3's G (.agent/terrain/sc/curry_g.npy: the terrain
lowering sampled on a 1 m grid, x 40..200, z -10..140) put Curry's court / sculpture-court sides at -1.44..-1.51. With the
photo levels (court-28/29: the Curry walk ring is 4 risers = 0.6 m below the plaza, the sculpture court's west part at the same
level, sc_delta_r5.py) those sides only drop 0.60: inside the Snell-Curry court area (south of the canopy landing, z > 69) G is
replaced by YC - Y0 = -0.60, and inside the sculpture court's offset domain G = the r5 offset (court-sc-delta.json, already
scaled). Elsewhere (Lane A corridor, Curry-east lane, the canopy-door group) G is unchanged.
usage: python3 -I research/buildings/curry-student-center/curry_g_r5.py <curry_g.npy> <curry_g.json> <out.npy>"""
import json, sys, os
import numpy as np
from matplotlib.path import Path
REPO = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..')
G = np.load(sys.argv[1]); M = json.load(open(sys.argv[2]))
C = json.load(open(os.path.join(REPO, 'src/world/b/core/_site/snell-curry-court-plan.json')))
S = json.load(open(os.path.join(REPO, 'src/world/b/core/_site/court-sc-delta.json')))
SD = np.array(S['d'], float).reshape(S['nz'], S['nx']) / 1000.0
area = Path(C['area']); yc = C['pocket']['yc'] - C['levels']['Y0']
G2 = G.copy(); n1 = n2 = 0
for j in range(G.shape[0]):
    for i in range(G.shape[1]):
        x, z = M['x0'] + i * M['step'], M['z0'] + j * M['step']
        near = any(area.contains_point((x + dx, z + dz)) for dx in (-1.5, 0, 1.5) for dz in (-1.5, 0, 1.5))
        if near and z > 69 and x < 113: G2[j, i] = yc; n1 += 1; continue
        si, sj = (x - S['x0']) / S['c'], (z - S['z0']) / S['c']
        if 0 <= si < S['nx'] and 0 <= sj < S['nz']:
            # sculpture-court domain incl. a 2.5 m rim (Curry's S / SW faces stand on its outline)
            win = SD[max(0, int(sj) - 5):int(sj) + 6, max(0, int(si) - 5):int(si) + 6]
            nz_ = win[np.abs(win) > 1e-4]
            if nz_.size and x < 160: G2[j, i] = float(nz_.min()); n2 += 1
np.save(sys.argv[3], G2)
print('curry_g_r5: court cells', n1, 'sculpture cells', n2)
