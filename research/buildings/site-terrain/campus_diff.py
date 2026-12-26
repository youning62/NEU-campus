"""Terrain r1: where the game's walkable ground differs from the real ground (USGS 3DEP 2021 DEM - 3.60) by > 0.5 m,
on the 10 m campus grid (x -700..900, z -500..700). Game heights: walkable.heightAt(x, z, 2.0) sampled in the built game
(.agent/terrain/hgrid.mjs). Building footprints (in_building) are skipped.
usage: python3 -I research/buildings/site-terrain/campus_diff.py <game_h10.json> <out.png> [aerial.jpg]"""
import json, os, sys
import numpy as np
from scipy import ndimage
HERE = os.path.dirname(os.path.abspath(__file__))
D = json.load(open(os.path.join(HERE, 'dem_campus_10m.json')))
G = json.load(open(sys.argv[1]))
nx, nz = D['nx'], D['nz']
real = np.array(D['navd88_cm'], float).reshape(nz, nx) / 100 - D['source']['datum']['game_y0_navd88_m']
bld = np.array(D['in_building']).reshape(nz, nx) > 0
game = np.array(G['rows'], float)
assert game.shape == (nz, nx), game.shape
diff = real - game                                   # + = real ground higher than the game
valid = ~bld & (real > -20)
big = valid & (np.abs(diff) > 0.5)
lab, n = ndimage.label(big)
regs = []
for k in range(1, n + 1):
    m = lab == k
    if m.sum() < 4: continue
    jj, ii = np.nonzero(m)
    regs.append({'cells': int(m.sum()), 'x': [int(D['x0'] + ii.min() * 10), int(D['x0'] + ii.max() * 10)],
                 'z': [int(D['z0'] + jj.min() * 10), int(D['z0'] + jj.max() * 10)],
                 'mean_diff': round(float(diff[m].mean()), 2), 'min': round(float(diff[m].min()), 2), 'max': round(float(diff[m].max()), 2),
                 'game_mean': round(float(game[m].mean()), 2), 'real_mean': round(float(real[m].mean()), 2)})
regs.sort(key=lambda r: -r['cells'])
print('valid cells', int(valid.sum()), 'off by > 0.5 m:', int(big.sum()), '(%.0f%%)' % (100 * big.sum() / valid.sum()))
for r in regs[:30]: print(r)
json.dump({'note': __doc__.split('\n')[0], 'regions': regs}, open(os.path.join(os.path.dirname(sys.argv[2]), 'campus_diff.json'), 'w'), indent=1)
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
ext = [D['x0'] - 5, D['x0'] + (nx - 1) * 10 + 5, D['z0'] + (nz - 1) * 10 + 5, D['z0'] - 5]
fig, ax = plt.subplots(figsize=(16, 12))
if len(sys.argv) > 3:
    im = plt.imread(sys.argv[3]); ax.imshow(im, extent=[-700, -700 + im.shape[1] * 1.5, -500 + im.shape[0] * 1.5, -500], alpha=0.55)
show = np.where(valid & (np.abs(diff) > 0.25), diff, np.nan)
h = ax.imshow(show, extent=ext, cmap='RdBu_r', vmin=-3, vmax=3, alpha=0.85, interpolation='nearest')
plt.colorbar(h, ax=ax, label='real ground - game walkable (m); |d| <= 0.25 blank, buildings blank')
for r in regs[:25]:
    ax.add_patch(plt.Rectangle((r['x'][0] - 5, r['z'][0] - 5), r['x'][1] - r['x'][0] + 10, r['z'][1] - r['z'][0] + 10, fill=False, ec='k', lw=0.6))
    ax.text(r['x'][0], r['z'][0] - 7, '%+.1f' % r['mean_diff'], fontsize=7)
ax.set_xlim(-700, 900); ax.set_ylim(700, -500); ax.set_title('Campus: real ground (USGS 3DEP 2021, NAVD88 - 3.60) minus game walkable height')
plt.savefig(sys.argv[2], dpi=80, bbox_inches='tight')
