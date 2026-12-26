"""Terrain r1: height map for the owner - real ground (USGS 3DEP 2021 1 m DEM) in GAME metres (y = NAVD88 - 3.60) as
colour + 0.25 m contours over the BPDA 2023 ortho, buildings masked, key points labelled.
usage: python3 -I heightmap.py <dem.npz> <aerial.jpg> <AX0,AZ0,res> <x0,z0,x1,z1> <out.png> [step] [pointsize]"""
import json, os, sys
import numpy as np, matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
from matplotlib.path import Path
HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..')); sys.path.insert(0, HERE)
from dem import DEM
D = DEM(sys.argv[1]); img = plt.imread(sys.argv[2]); AX0, AZ0, AR = [float(v) for v in sys.argv[3].split(',')]
x0, z0, x1, z1 = [float(v) for v in sys.argv[4].split(',')]; out = sys.argv[5]
step = float(sys.argv[6]) if len(sys.argv) > 6 else 0.25; big = len(sys.argv) > 7
g = 0.5 if (x1 - x0) < 400 else 2.0
xs = np.arange(x0, x1, g); zs = np.arange(z0, z1, g); XX, ZZ = np.meshgrid(xs, zs); H = D(XX, ZZ) - 3.60
OSM = json.load(open(os.path.join(REPO, 'src/data/osm.json'))); P = np.c_[XX.ravel(), ZZ.ravel()]; M = np.zeros(len(P), bool)
for b in OSM['buildings']:
    p = np.array(b['p'])
    if p[:, 0].max() < x0 or p[:, 0].min() > x1 or p[:, 1].max() < z0 or p[:, 1].min() > z1: continue
    M |= Path(p).contains_points(P)
Hm = np.ma.array(H, mask=M.reshape(H.shape))
W = 18; fig, ax = plt.subplots(figsize=(W, W * (z1 - z0) / (x1 - x0)))
ax.imshow(img, extent=(AX0, AX0 + img.shape[1] * AR, AZ0 + img.shape[0] * AR, AZ0))
lo, hi = (-2.6, 1.0) if not big else (-4, 3)
im = ax.imshow(Hm, extent=(x0, x1, z1, z0), cmap='RdYlBu_r', alpha=0.45, vmin=lo, vmax=hi)
cs = ax.contour(XX, ZZ, Hm, levels=np.arange(-6, 12, step), colors='k', linewidths=0.5)
ax.clabel(cs, cs.levels[::2] if step < 0.5 else cs.levels, fontsize=6, fmt='%+.2f')
for b in OSM['buildings']:
    p = np.array(b['p'] + [b['p'][0]])
    if p[:, 0].max() < x0 or p[:, 0].min() > x1 or p[:, 1].max() < z0 or p[:, 1].min() > z1: continue
    ax.plot(p[:, 0], p[:, 1], color='#333', lw=0.6)
if not big:
    S = json.load(open(os.path.join(HERE, 'dem_samples_core.json')))['points']
    for n, v in S.items():
        if not (x0 < v['x'] < x1 and z0 < v['z'] < z1): continue
        ax.plot(v['x'], v['z'], 'o', ms=4, mfc='w', mec='k')
        ax.annotate('%s  %+.2f' % (n.split(' (')[0], v['game_y']), (v['x'], v['z']), xytext=(4, 3), textcoords='offset points', fontsize=6.5,
                    bbox=dict(boxstyle='round,pad=0.15', fc='white', ec='none', alpha=0.75))
ax.set_xlim(x0, x1); ax.set_ylim(z1, z0)
ax.set_title('Real ground height in game metres (0 = Krentzman quad / Richards-Ell platform = 3.60 m NAVD88). USGS 3DEP 1 m DEM 2021 (public domain), '
             'contours %.2f m, buildings masked; aerial BPDA 2023 ortho (PDDL). x east, z south.' % step, fontsize=9)
plt.colorbar(im, shrink=0.45, label='game y (m)'); plt.savefig(out, dpi=100 if not big else 70, bbox_inches='tight')
print('wrote', out)
