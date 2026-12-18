#!/usr/bin/env python3
"""Grid the BPDA 2011 terrain meshes (NAVD88 ft) into research/raw/bpda/terrain_grid.npz (game coords, 4 m cells).
Usage: python3 -I bpda_terrain.py
API:   from bpda_terrain import load_terrain; G = load_terrain(); G(x, z) -> ground elevation (m, NAVD88)
"""
import os, sys, glob
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import BPDA_RAW, FT, bpda_local_to_game

OUT = os.path.join(BPDA_RAW, 'terrain_grid.npz')
CELL = 4.0


def build():
    from scipy.interpolate import griddata
    pts = []
    for fn in glob.glob(os.path.join(BPDA_RAW, 'terrain', '*', '*.obj')):
        a = [l.split()[1:4] for l in open(fn) if l.startswith('v ')]
        pts.append(np.array(a, float))
    P = np.concatenate(pts)
    gx, gz = bpda_local_to_game(P[:, 0], P[:, 1])
    y = P[:, 2] * FT
    x0, x1, z0, z1 = gx.min(), gx.max(), gz.min(), gz.max()
    xs = np.arange(x0, x1, CELL); zs = np.arange(z0, z1, CELL)
    XX, ZZ = np.meshgrid(xs, zs)
    G = griddata((gx, gz), y, (XX, ZZ), method='linear')
    Gn = griddata((gx, gz), y, (XX, ZZ), method='nearest')
    G = np.where(np.isnan(G), Gn, G).astype(np.float32)
    np.savez_compressed(OUT, G=G, x0=x0, z0=z0, cell=CELL)
    print('terrain grid', G.shape, 'elev range', np.nanmin(G), np.nanmax(G), file=sys.stderr)


def load_terrain():
    d = np.load(OUT)
    G, x0, z0, c = d['G'], float(d['x0']), float(d['z0']), float(d['cell'])

    def f(x, z):
        x = np.asarray(x, float); z = np.asarray(z, float)
        fx = np.clip((x - x0) / c, 0, G.shape[1] - 1.001); fz = np.clip((z - z0) / c, 0, G.shape[0] - 1.001)
        i = fx.astype(int); j = fz.astype(int); u = fx - i; v = fz - j
        return (G[j, i] * (1 - u) * (1 - v) + G[j, i + 1] * u * (1 - v) + G[j + 1, i] * (1 - u) * v + G[j + 1, i + 1] * u * v)
    return f


if __name__ == '__main__':
    build()
