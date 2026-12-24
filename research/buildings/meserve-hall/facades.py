"""Meserve Hall (35-37 Leon St, OSM w29650860): rebuild every exterior facade as modelled geometry.

Re-runnable, headless:
  blender -b --factory-startup --python research/buildings/meserve-hall/facades.py
  blender -b assets/blender/westvillage/meserve-hall.blend --python tools/blender/blend2glb.py -- assets/glb/westvillage/meserve-hall.glb
Measurements: research/buildings/meserve-hall/spec.md (+ facade-*.json). Kit: research/buildings/lake-hall/millkit.py.
"""
import bpy, math, os, random, sys
HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
sys.path.insert(0, os.path.join(REPO, 'research', 'buildings', 'lake-hall'))
import millkit as mk
from millkit import Facade, Opening, seg_arch, round_arch

mk.reset_scene()
rng = random.Random('meserve-hall')
B = mk.Builder('meserve')

# ---------------- materials (colours sampled from the references, see spec.md)
brick_img = mk.brick_image('brick_common_bond', seed=3, header_every=6)
M = {}
M['brick'] = B.mat('brick', 'brick_red_meserve', '#8f5d4f', 0.9, image=brick_img, tile=2.0)
M['stone'] = B.mat('stone', 'stone_granite_meserve', '#b3ab9c', 0.8)
M['grille'] = M['stone']                                     # AC louvre panel (light grey)
M['frame'] = B.mat('frame', 'frame_bronze_meserve', '#3b3532', 0.5, 0.3)
M['glass'] = B.mat('glass', 'glass_window_meserve', '#3f4d5a', 0.08, 0.1, night='glass')
M['glassLit'] = B.mat('glassLit', 'glassLit_window_meserve', '#3f4d5a', 0.08, 0.1, night='glassLit')
M['blind'] = B.mat('blind', 'fabric_blind_meserve', '#a8a090', 0.9)
M['ac'] = B.mat('ac', 'metal_ac_unit_white', '#d8dad7', 0.6, 0.1)
M['roof'] = B.mat('roof', 'roof_membrane_white', '#c9c9c5', 0.9)
M['metal'] = B.mat('metal', 'metal_coping_grey', '#6e7072', 0.45, 0.6)
M['awning'] = B.mat('awning', 'fabric_awning_red', '#a7424d', 0.85)
M['lamp'] = B.mat('lamp', 'lamp_globe_meserve', '#f4ecd8', 0.4, emit=('#ffe2a8', 0.05), night='lamp')


def mural_image():
    """Own abstract stand-in for the painted mural (the real artwork is privacy-blurred on Mapillary 2026 and
    is not reproduced): pale field, grey head-like shapes, red disc at the right, as its colour layout reads."""
    import numpy as np
    W, H = 512, 364
    y, x = np.mgrid[0:H, 0:W] / H
    img = np.zeros((H, W, 3), np.float32)
    img[:] = np.array([0.80, 0.80, 0.78])
    img -= 0.05 * (y[..., None])
    head = ((x - 0.62) / 0.30) ** 2 + ((y - 0.55) / 0.46) ** 2 < 1
    img[head] = np.array([0.62, 0.62, 0.62])
    eye = ((x - 0.70) / 0.08) ** 2 + ((y - 0.38) / 0.09) ** 2 < 1
    img[eye] = np.array([0.30, 0.30, 0.31])
    disc = ((x - 1.18) ** 2 + (y - 0.42) ** 2) < 0.22 ** 2
    img[disc] = np.array([0.74, 0.22, 0.20])
    img = np.clip(img, 0, 1) ** 2.2
    im = bpy.data.images.new('mural_abstract', W, H, alpha=False)
    rgba = np.ones((H, W, 4), np.float32); rgba[..., :3] = img
    im.pixels.foreach_set(rgba[::-1].ravel()); im.pack()
    return im


M['mural'] = B.mat('mural', 'paint_mural_meserve', '#ffffff', 0.9, image=mural_image(), tile=14.33)

# ---------------- plan (game x, z)
NW, SW, SE, NE = (-143.6, 221.4), (-145.7, 258.8), (-130.2, 259.7), (-128.1, 222.6)
P = [NW, SW, SE, NE]
PAR, DECK, COPE = 16.45, 16.05, 16.5
WEST = Facade(NW, SW, (-1, 0), 'west')
SOUTH = Facade(SW, SE, (0, 1), 'south')
EAST = Facade(SE, NE, (1, 0), 'east')
NORTH = Facade(NE, NW, (0, -1), 'north')

# window rows (sill, crown) above grade; segmental arches; widths
ROWS = [(0.45, 1.50, 1.45, 0.14), (2.45, 5.28, 1.55, 0.12), (6.18, 9.01, 1.55, 0.12),
        (9.91, 12.74, 1.55, 0.12), (13.64, 15.84, 1.55, 0.12)]
REC = 0.17


def bay_openings(centres, rows=ROWS):
    out = []
    for r, (ys, yc, w, rise) in enumerate(rows):
        for c in centres:
            o = Opening(c - w / 2, c + w / 2, ys, seg_arch(c - w / 2, c + w / 2, yc - rise, rise), REC)
            o.kw['row'] = r
            out.append(o)
    return out


def dress(F, ops, ac_rate, blind_rate=0.4, lit_rate=0.35):
    for o in ops:
        B.arch_ring(F, o, M['brick'])
        B.sill(F, o, M['stone'], h=0.12 if o.kw.get('row', 1) else 0.18)
        if o.kw.get('row') == 0:
            B.window(F, o, M, mull=1, rail=0.5, blind=0, lit=rng.random() < 0.2)
        else:
            B.window(F, o, M, rail=0.44, blind=(rng.uniform(0.3, 0.8) if rng.random() < blind_rate else 0),
                     lit=rng.random() < lit_rate, ac=rng.random() < ac_rate)


# ---------------- WEST / Leon St: door strip at the Holmes end + 14 bays at 2.52 m (centres 2.45 ... 35.21)
wc = [2.45 + 2.52 * k for k in range(14)]
w_ops = bay_openings(wc)
door = Opening(0.40, 1.50, 0.0, [(0.40, 2.45), (1.50, 2.45)], 0.30, 'door')
w_ops_all = w_ops + [door]
B.wall(WEST, 0.0, PAR, w_ops_all, M['brick'])
dress(WEST, w_ops, 0.55, blind_rate=0.3)
# entrance: dark bronze glazed door with transom, stone lintel, lantern, red NU name plaque (Mapillary 320000429522241)
B.window(WEST, door, M, glazed_door=True)
B.fbox(WEST, 0.40 + 0.06, 1.50 - 0.06, 2.0, 2.06, -0.30, -0.22, M['frame'])          # transom bar
B.fbox(WEST, 0.40 + 0.06, 1.50 - 0.06, 0.0, 2.0, -0.30, -0.24, M['frame'], skip=('back',))  # door leaf (solid lower)
B.fbox(WEST, 0.62, 1.28, 1.0, 1.85, -0.24, -0.235, M['glass'], skip=('back',))       # door light
B.fbox(WEST, 0.25, 1.65, 2.45, 2.75, -0.02, 0.05, M['stone'], skip=('back',))         # stone lintel
B.fbox(WEST, 0.05, 1.85, 0.0, 0.12, -0.30, 0.25, M['stone'], skip=('back',))          # threshold slab
B.fbox(WEST, 1.62, 1.98, 2.85, 3.35, 0.0, 0.025, M['awning'], skip=('back',))         # red plaque
B.text(WEST, 'Meserve Hall', 1.80, 3.15, 0.07, M['ac'], d=0.025, depth=0.006)
B.text(WEST, '35-37 Leon St', 1.80, 3.00, 0.05, M['ac'], d=0.025, depth=0.006)
B.fbox(WEST, 1.62, 1.76, 2.95, 3.25, 0.03, 0.18, M['frame'])                          # lantern bracket (left of door)
B.fbox(WEST, 1.60, 1.78, 2.70, 2.98, 0.12, 0.30, M['lamp'])                           # lantern

# ---------------- SOUTH / plaza: windowless; mural, side door with landing, twin arched doors under a red awning
# side door: u 5.45-6.45 (Commons 2008 solved pose, 0.5 % rms; the 2026 pano estimate u 4.1-5.1 was 1.35 m short)
s_door = Opening(5.45, 6.45, 0.55, [(5.45, 2.75), (6.45, 2.75)], 0.15, 'door')
arch1 = Opening(10.20, 11.60, 0.0, seg_arch(10.20, 11.60, 2.20, 0.35, 8), 0.30, 'door')
arch2 = Opening(12.60, 14.00, 0.0, seg_arch(12.60, 14.00, 2.20, 0.35, 8), 0.30, 'door')
B.wall(SOUTH, 0.0, PAR, [s_door, arch1, arch2], M['brick'])
# side door: metal leaf, landing, 2 steps down to the west, pipe railing, wall lamp
B.fbox(SOUTH, 5.51, 6.39, 0.55, 2.72, -0.15, -0.10, M['metal'], skip=('back',))
B.fbox(SOUTH, 5.35, 6.55, 2.75, 2.95, -0.02, 0.04, M['stone'], skip=('back',))
B.fbox(SOUTH, 5.15, 6.75, 0.0, 0.55, 0.0, 1.40, M['stone'], skip=('back',))
B.fbox(SOUTH, 4.85, 5.15, 0.0, 0.37, 0.0, 1.40, M['stone'], skip=('back',))
B.fbox(SOUTH, 4.55, 4.85, 0.0, 0.18, 0.0, 1.40, M['stone'], skip=('back',))
for (u, dd) in ((6.71, 0.04), (6.71, 1.36), (5.19, 1.36)):
    B.fbox(SOUTH, u - 0.02, u + 0.02, 0.55, 1.62, dd - 0.02, dd + 0.02, M['metal'])
B.fbox(SOUTH, 5.17, 6.73, 1.60, 1.64, 1.34, 1.38, M['metal'])
B.fbox(SOUTH, 6.69, 6.73, 1.60, 1.64, 0.02, 1.38, M['metal'])
B.fbox(SOUTH, 6.60, 6.80, 2.95, 3.25, 0.0, 0.16, M['lamp'])
# twin glazed doorways (pairs of glazed leaves, transom at 2.2) with brick arch rings
for o in (arch1, arch2):
    B.arch_ring(SOUTH, o, M['brick'])
    B.window(SOUTH, o, M, glazed_door=True)
    uc = (o.u0 + o.u1) / 2
    B.fbox(SOUTH, uc - 0.035, uc + 0.035, 0.0, 2.2, -0.30, -0.22, M['frame'])
    B.fbox(SOUTH, o.u0 + 0.06, o.u1 - 0.06, 2.17, 2.23, -0.30, -0.22, M['frame'])
    B.fbox(SOUTH, o.u0 + 0.06, o.u1 - 0.06, 0.0, 0.25, -0.30, -0.22, M['frame'])      # kick plates
# quarter-barrel awning u 9.4-14.8, 2.75-3.6 m, 1.0 m deep, valance 0.2 m
N = 8
prof = [(1.0 * math.sin(math.pi / 2 * i / N), 2.75 + 0.85 * math.cos(math.pi / 2 * i / N)) for i in range(N + 1)]
for (d0, y0), (d1, y1) in zip(prof, prof[1:]):
    B.fpoly(SOUTH, [(9.4, y0, d0), (9.4, y1, d1), (14.8, y1, d1), (14.8, y0, d0)], M['awning'],
            (0, (y0 + y1) / 2 - 2.75, (d0 + d1) / 2))
for u, s in ((9.4, -1), (14.8, 1)):
    B.fpoly(SOUTH, [(u, 2.75, 0)] + [(u, y, d) for d, y in prof], M['awning'], (s, 0, 0))
B.fbox(SOUTH, 9.4, 14.8, 2.55, 2.75, 0.98, 1.0, M['awning'])
B.fbox(SOUTH, 9.4, 9.42, 2.55, 2.75, 0.0, 1.0, M['awning'])
B.fbox(SOUTH, 14.78, 14.8, 2.55, 2.75, 0.0, 1.0, M['awning'])
for u in (9.85, 14.35):
    B.fbox(SOUTH, u - 0.02, u + 0.02, 2.40, 2.44, 0.0, 0.30, M['metal'])
    p = SOUTH.p(u, 2.28, 0.30); B.sphere(p[0], p[2], -p[1], 0.13, M['lamp'])
# mural: painted layer (5 mm proud) u 0.6-14.93, y 5.0-15.2
B.fpoly(SOUTH, [(0.6, 5.0, 0.005), (14.93, 5.0, 0.005), (14.93, 15.2, 0.005), (0.6, 15.2, 0.005)], M['mural'], (0, 0, 1),
        uvs=[(0, 0), (1, 0), (1, 1), (0, 1)])
# downspout u 0.9 and two floodlights on the parapet
p = SOUTH.p(0.9, 0, 0.10); B.cyl(p[0], -p[1], 0.3, PAR - 0.1, 0.06, M['metal'], n=8)
B.fbox(SOUTH, 0.84, 0.96, 0.0, 0.3, 0.0, 0.25, M['metal'])
for u in (4.5, 11.5):
    B.fbox(SOUTH, u - 0.03, u + 0.03, COPE, 16.95, 0.0, 0.06, M['metal'])
    B.fbox(SOUTH, u - 0.18, u + 0.18, 16.95, 17.25, -0.05, 0.25, M['metal'])
    B.fbox(SOUTH, u - 0.15, u + 0.15, 16.98, 17.22, 0.25, 0.26, M['lamp'])

# ---------------- EAST / service alley: 14 bays in groups 2 | 6 | 6 from the SE corner, 2 chimney pilasters
ec = [1.6, 4.12] + [7.39 + 2.52 * k for k in range(6)] + [23.27 + 2.52 * k for k in range(6)]
e_ops = bay_openings(ec)
B.wall(EAST, 0.0, PAR, e_ops, M['brick'])
dress(EAST, e_ops, 0.35)
for uc in (5.755, 21.635):
    B.fbox(EAST, uc - 0.375, uc + 0.375, 0.0, 17.30, 0.0, 0.30, M['brick'], skip=('back',))
    B.fbox(EAST, uc - 0.43, uc + 0.43, 17.30, 17.42, -0.60, 0.36, M['stone'], skip=('back',))
    B.fbox(EAST, uc - 0.375, uc + 0.375, PAR, 17.30, -0.55, 0.0, M['brick'], skip=('front', 'top'))
# areaway parapet wall + railing (matches the module's collider: z 248 -> 261, 3.35-3.6 m out, return at z 248)
u_lo, u_hi = -1.3, 11.7
B.fbox(EAST, u_lo, u_hi, 0.0, 0.50, 3.35, 3.60, M['stone'])
B.fbox(EAST, u_hi - 0.25, u_hi, 0.0, 0.50, 0.0, 3.35, M['stone'])
for k in range(int((u_hi - u_lo) / 1.6) + 1):
    u = u_lo + 0.1 + k * 1.6
    B.fbox(EAST, u - 0.02, u + 0.02, 0.5, 1.5, 3.455, 3.495, M['metal'])
B.fbox(EAST, u_lo, u_hi, 1.48, 1.52, 3.45, 3.50, M['metal'])
B.fbox(EAST, u_lo, u_hi, 1.0, 1.03, 3.46, 3.49, M['metal'])

# ---------------- NORTH: party wall with Holmes Hall (plain brick; Holmes rises ~4 m above it)
B.wall(NORTH, 0.0, PAR, [], M['brick'])

# ---------------- roof: deck, parapet, metal coping, hatch, 2 exhaust fans (ortho)
B.roof(P, DECK, PAR, M['roof'], M['brick'], M['metal'], inset=0.35, cope_over=0.04, cope_h=0.10)
B.wbox(-138.6, -137.6, 238.0, 239.0, DECK, DECK + 0.7, M['metal'])
for z in (232.0, 248.5):
    B.cyl(-136.5, z, DECK, DECK + 0.6, 0.45, M['metal'], n=10)
    B.cyl(-136.5, z, DECK + 0.6, DECK + 0.75, 0.55, M['metal'], n=10)

ob = B.finish('meserve_hall')
blend = os.path.join(REPO, 'assets', 'blender', 'westvillage', 'meserve-hall.blend')
bpy.ops.wm.save_as_mainfile(filepath=blend, compress=True)
print('SAVED', blend)
