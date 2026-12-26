"""Terrain r1: sample real ground elevations (USGS 3DEP 1 m DEM, MA_CentralEastern_2021_B21 tiles x32y469 + x32y470,
public domain) on game grids and at named points. Game datum: y = NAVD88 - 3.60 m (the Krentzman quad / Richards-Ell
platform paving, where the game's flat ground y = 0 sits; Huntington Ave sidewalk at Richards = 3.45 -> -0.15).
Inputs: the DEM window written by dem_fetch.py (not committed; re-fetch: python3 -I dem_fetch.py <out.npz> <tile urls>).
Outputs (committed): dem_samples_core.json (5 m grid x -40..200, z -40..180 + points), dem_campus_10m.json (10 m grid
x -700..900, z -500..700, cm ints). Building footprints (osm.json) are flagged: the DEM there is interpolated (bare earth).
usage: python3 -I research/buildings/site-terrain/dem_sample.py <dem.npz>"""
import json, os, sys
import numpy as np
from matplotlib.path import Path
HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
sys.path.insert(0, HERE)
from dem import DEM
D = DEM(sys.argv[1]); DATUM = 3.60
OSM = json.load(open(os.path.join(REPO, 'src/data/osm.json')))
SRC = {'dataset': 'USGS 3DEP 1 m DEM, project MA_CentralEastern_2021_B21 (lidar 2021), tiles USGS_1M_19_x32y469 / x32y470',
       'url': 'https://prd-tnm.s3.amazonaws.com/StagedProducts/Elevation/1m/Projects/MA_CentralEastern_2021_B21/TIFF/',
       'licence': 'US public domain (USGS); no restrictions', 'vertical': 'NAVD88 metres', 'horizontal': 'UTM 19N (EPSG:26919) resampled bilinear at game coords',
       'check': 'USGS EPQS point service (epqs.nationalmap.gov) agrees to <0.04 m at 3 test points',
       'datum': {'game_y0_navd88_m': DATUM, 'why': 'Krentzman quad / Richards-Ell platform paving = game grade 0 (Richards stair foot 3.45, quad paving 3.5-3.75)'}}
def mask(XX, ZZ):
    P = np.c_[XX.ravel(), ZZ.ravel()]; M = np.zeros(len(P), bool)
    x0, x1, z0, z1 = XX.min(), XX.max(), ZZ.min(), ZZ.max()
    for b in OSM['buildings']:
        p = np.array(b['p'])
        if p[:, 0].max() < x0 or p[:, 0].min() > x1 or p[:, 1].max() < z0 or p[:, 1].min() > z1: continue
        M |= Path(p).contains_points(P)
    return M.reshape(XX.shape)
PTS = {
    'Krentzman quad centre (lawn mound edge)': (75, -30), 'Krentzman quad paving W': (62, -25), 'Huntington sidewalk @Richards': (30, -52),
    'Huntington sidewalk @Krentzman': (70, -55), 'Huntington sidewalk @Dodge': (115, -95),
    'Richards front stair landing (v1 1.75)': (47, -17.1), 'Richards front stair foot': (53.4, -20.7), 'Ell front stair landing (v1 1.75)': (87.4, -9.6),
    'Ell front stair foot': (84.2, -15.5), 'Richards-Ell passage (S)': (64.2, 0.2), 'mural stair top (Dunkin 360 Huntington)': (67.5, 13.3),
    'mural stair foot / corridor N': (69.5, 21), 'corridor (Hayden-Blackman) mid': (77.9, 32.8), 'corridor S': (85.9, 51.8),
    'Blackman vestibule (W door)': (88.5, 43.5), 'Curry canopy door front (NW)': (103.2, 64.6), 'Curry canopy ramp foot': (101.5, 62.0),
    'Snell-Curry court sunken landing': (98.5, 61.0), 'court neck (Hayden SE corner - Curry)': (95, 76), 'Snell-Curry plaza rose centre': (82, 99.2),
    'rose E edge (4-step stair top)': (94, 96), 'lowered Curry walk (4-step stair foot)': (100, 96), 'Curry west addition door': (104.2, 94.6),
    'Snell Library N stair foot': (89, 121), 'Snell NW entrance stair foot': (70.4, 128.1), 'walk Curry addition - Snell NW wing': (115, 112),
    'Curry SE face strip (sculpture court N)': (140, 108), 'sculpture court S path mid': (160, 98), 'Curry/Snell glass doors (court)': (119.3, 114.9),
    'garage footbridge landing': (192.3, 114.2), 'Ell ramp top (Dodge side)': (116.2, -8.7), 'Ell ramp foot': (131.5, -1.8),
    'lane behind Blackman/Curry': (142.3, 17.7), 'red-awning court (Mugar S / Curry)': (154.5, 31), 'Curry east entrance (canopy)': (167.4, 45.9),
    'Curry east drive': (175, 50), 'Dodge Hall N entrance (Huntington)': (115, -90), 'Dodge Hall S side': (120, -18),
    'Mugar plaza (Ell-Dodge-Mugar)': (120, -12), 'Hayden NW (Richards S side)': (30, 32), 'Snell Engineering N (Churchill walk)': (40, 125),
    'ISEC bridge N landing (Snell SW plaza)': (120, 215), 'Robinson lane': (185, 35), 'rail cut (Orange Line) @Curry': (190, 140),
}
out = {'source': SRC, 'points': {}}
for n, (x, z) in PTS.items():
    h = float(D(x, z)); inb = bool(mask(np.array([[x]]), np.array([[z]]))[0, 0])
    out['points'][n] = {'x': x, 'z': z, 'navd88': round(h, 2), 'game_y': round(h - DATUM, 2), 'in_building_footprint': inb}
xs = np.arange(-40, 200.1, 5); zs = np.arange(-40, 180.1, 5); XX, ZZ = np.meshgrid(xs, zs); H = D(XX, ZZ); M = mask(XX, ZZ)
out['grid5'] = {'x0': -40, 'z0': -40, 'step': 5, 'nx': len(xs), 'nz': len(zs), 'navd88_cm': [int(round(v * 100)) for v in H.ravel()],
                'in_building': [int(v) for v in M.ravel()]}
json.dump(out, open(os.path.join(HERE, 'dem_samples_core.json'), 'w'), indent=0, separators=(',', ':'))
xs = np.arange(-700, 900.1, 10); zs = np.arange(-500, 700.1, 10); XX, ZZ = np.meshgrid(xs, zs); H = D(XX, ZZ); M = mask(XX, ZZ)
json.dump({'source': SRC, 'x0': -700, 'z0': -500, 'step': 10, 'nx': len(xs), 'nz': len(zs), 'navd88_cm': [int(round(v * 100)) for v in H.ravel()],
           'in_building': [int(v) for v in M.ravel()]}, open(os.path.join(HERE, 'dem_campus_10m.json'), 'w'), separators=(',', ':'))
for n, v in out['points'].items(): print('%-45s %7.1f %7.1f  %5.2f  y %+5.2f%s' % (n, v['x'], v['z'], v['navd88'], v['game_y'], '  (in bldg)' if v['in_building_footprint'] else ''))
