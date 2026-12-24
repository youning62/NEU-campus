"""Churchill Hall (380 Huntington Ave, 1950s): every exterior facade as real geometry (facade campaign 2026-12-23).
Headless, idempotent rebuild of assets/blender/core/churchill-hall.blend:
  blender -b assets/blender/core/churchill-hall.blend --python research/buildings/churchill-hall/facades.py
  blender -b assets/blender/core/churchill-hall.blend --python tools/blender/blend2glb.py -- assets/glb/core/churchill-hall.glb
Deletes every mesh in the file (the old JS import with its window-atlas bitmaps) and rebuilds the building from the
measurements in spec.md: grey brick slab, full-height recessed steel-sash strips (2 columns x 5 pane rows per storey,
light metal floor bands, louvre panels), punched basement windows, concrete plinth and sill course, brick parapet
with metal coping, roof membrane, BPDA penthouses and rooftop units.
Facade 0 (south, Churchill Plaza) is measured on Commons "Churchill Plaza, Northeastern University.jpg"; the other
three facades repeat the measured system (no photo; listed in spec.md)."""
# Detail by height (brief 2026-12-23): full sash detail only in storeys below ~8 m; floor 3 frame + main members;
# floor 4+ one inset glass panel per sash column, flat louvres; roof equipment as plain massing.
import bpy, os, random, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import importlib, facadelib
importlib.reload(facadelib)
from facadelib import *

SLUG = 'churchill-hall'
# ------------------------------------------------------------------ measurements (spec.md)
POLY = [(8.4, 135.0), (50.1, 111.2), (40.5, 94.3), (-1.2, 118.1)]     # OSM w29618540, a..b = left..right outside
TOP = 19.45                     # coping top (BPDA 19.4-19.5)
COPE_H = 0.10                   # metal coping
ROOF = 18.9                     # roof membrane (parapet 0.55)
PAR_T = 0.30                    # parapet thickness
PLINTH = 0.60                   # light concrete plinth 0-0.6, proud 0.03
SILL = (3.25, 3.40)             # concrete sill course under the strips, proud 0.07
FL = [3.40, 7.25, 11.10, 14.95, 18.75]   # strip bottom, floor lines, strip head (4 storeys of ~3.85 m)
PITCH, SW, D = 3.84, 2.30, 0.30          # strip pitch, opening width, reveal depth to the glass
BASE = (0.65, 2.05, 2.00, 0.22)          # basement window sill, head, width, reveal
PH_A = [(25.29, 106.92), (31.49, 103.81), (33.8, 108.18), (27.65, 111.44)]   # BPDA penthouses (22.0-22.2 m)
PH_B = [(22.4, 113.94), (25.45, 112.41), (26.6, 114.59), (23.5, 116.14)]

# ------------------------------------------------------------------ scene reset
for o in list(bpy.data.objects):
    if o.type == 'MESH':
        me = o.data
        bpy.data.objects.remove(o, do_unlink=True)
        if me.users == 0:
            bpy.data.meshes.remove(me)
coll = bpy.context.scene.collection

# ------------------------------------------------------------------ materials (honest names, colours from spec.md)
# sunlit brick median #d8d5d2 (Commons Churchill Plaza); mortar a touch lighter
BRICK_MAT, BRICK_TILE = brick_mat('brick_grey_light', os.path.join(HERE, 'brick_grey_light.jpg'), '#ccc9c4', '#d8d5d0')
M = {
    'brick_grey_light': BRICK_MAT,
    'concrete_light': plain_mat('concrete_light', '#c9c5bd', 0.85),
    'roof_membrane_dark': plain_mat('roof_membrane_dark', '#66686a', 0.95),
    'steel_sash_light': plain_mat('steel_sash_light', '#b4b6b5', 0.5, 0.35),
    'metal_dark': plain_mat('metal_dark', '#3a3d40', 0.6, 0.4),
    'glassLit_churchill_sky': plain_mat('glassLit_churchill_sky', '#8e9ca6', 0.08, 0.55),
    'glass_churchill_dark': plain_mat('glass_churchill_dark', '#2f363c', 0.12, 0.45),
    'glassLit_churchill_blinds': plain_mat('glassLit_churchill_blinds', '#a69c84', 0.3, 0.15),   # beige blinds (photo)
    'lamp_churchill': bpy.data.materials.get('churchill-hall-lamp') or bpy.data.materials.get('lamp_churchill'),
}
M['lamp_churchill'].name = 'lamp_churchill'
for old in ('brick:#d3d0cb:#dcd9d4:0.08:running', 'stone:#c9c5bd:1.8:0.6:0:null', 'roof:#66686a', 'metal:#c9cbcb:0.6:0.3', 'metal:#b4b6b5:0.5:0.35', 'metal:#3a3d40:0.6:0.4', 'core-glass', 'churchill-hall-signs'):
    m = bpy.data.materials.get(old)
    if m and m.users == 0:
        bpy.data.materials.remove(m)

BRICK, CONC, SASH, DARK, ROOFM = 'brick_grey_light', 'concrete_light', 'steel_sash_light', 'metal_dark', 'roof_membrane_dark'
S = Sash(frame=SASH, glass=('glassLit_churchill_sky', 'glass_churchill_dark', 'glassLit_churchill_blinds'), louvre=SASH, panel=SASH)
Bd = Builder(SLUG, uv_tile={'brick_grey_light': BRICK_TILE})
rng = random.Random(380)

E = edges_of(POLY)
Fs = edge_near(E, 29.25, 123.1)    # facade 0, az 150 - Churchill Plaza (photo)
Fe = edge_near(E, 45.3, 102.75)    # facade 1, az 60  - east end
Fn = edge_near(E, 19.65, 106.2)    # facade 2, az 330 - walk to Barletta / Hayden
Fw = edge_near(E, 3.6, 126.55)     # facade 3, az 240 - service road
assert len({Fs.i, Fe.i, Fn.i, Fw.i}) == 4


def strips(F, n):
    first = F.L / 2 - (n - 1) * PITCH / 2
    return [first + k * PITCH for k in range(n)]


def facade(F, n, doors=()):
    """one facade: wall with strip + basement openings, reveals, sash infill, basement windows, doors"""
    cs = strips(F, n)
    holes = []
    for k, c in enumerate(cs):
        holes.append((c - SW / 2, c + SW / 2, FL[0], FL[-1]))
        if k not in [dd[0] for dd in doors]:
            holes.append((c - BASE[2] / 2, c + BASE[2] / 2, BASE[0], BASE[1]))
    for (k, w, h, tr) in doors:
        holes.append((cs[k] - w / 2, cs[k] + w / 2, 0.15, 0.15 + h + tr))
    wall(Bd, BRICK, F, 0, F.L, 0, TOP - COPE_H, holes)
    for k, c in enumerate(cs):
        s0, s1 = c - SW / 2, c + SW / 2
        reveal(Bd, BRICK, F, s0, s1, FL[0], FL[-1], D, sill_mat=CONC)
        louv = []
        if rng.random() < 0.45: louv.append(rng.randrange(4))
        if rng.random() < 0.15: louv.append(rng.randrange(4))
        sash_infill(Bd, F, s0, s1, FL, D, S, rng, louvre_storeys=louv)
        if k not in [dd[0] for dd in doors]:
            punched(Bd, F, c - BASE[2] / 2, c + BASE[2] / 2, BASE[0], BASE[1], BASE[3], SASH, 'glass_churchill_dark',
                    BRICK, sill_mat=CONC, v=1, h=1, sill=(0.08, 0.05, 0.04))
    return cs


cs_s = facade(Fs, 12)
cs_n = facade(Fn, 12)
# end facades: 4 strips; doors under strip 1 (east) / strip 2 (west) - positions UNVERIFIED (no photo), kept from round 2
cs_e = facade(Fe, 4, doors=[(1, 1.9, 2.55, 0.55)])
cs_w = facade(Fw, 4, doors=[(2, 1.8, 2.4, 0.0)])


def entrance(F, c, w, h, tr, surround, hood, lanterns):
    door(Bd, F, c, w, h, 0.15, 0.4, DARK, 'glass_churchill_dark', BRICK, leaves=2, transom=tr or None)
    top = 0.15 + h + tr
    sw, sd, st = surround
    box(Bd, CONC, F, c - w / 2 - sw, c - w / 2, 0, top, 0, sd, 'flrt')
    box(Bd, CONC, F, c + w / 2, c + w / 2 + sw, 0, top, 0, sd, 'flrt')
    box(Bd, CONC, F, c - w / 2 - sw, c + w / 2 + sw, top, min(top + st, SILL[0]), 0, sd, 'flrtu')
    box(Bd, CONC, F, c - w / 2 - 0.3, c + w / 2 + 0.3, 0, 0.15, 0, 1.2, 'flrt')          # door step / landing
    if hood:
        box(Bd, CONC, F, c - 1.35, c + 1.35, 3.0, 3.12, 0, 0.9, 'flrtu')                # slab hood
    for s in lanterns:
        lantern(Bd, F, c + s, 2.2, DARK, 'lamp_churchill')


entrance(Fe, cs_e[1], 1.9, 2.55, 0.55, (0.28, 0.10, 0.25), True, (-1.55, 1.55))
entrance(Fw, cs_w[2], 1.8, 2.4, 0.0, (0.20, 0.08, 0.30), False, (1.4,))

# ------------------------------------------------------------------ bands, parapet, roof
P = POLY
ring(Bd, CONC, P, 0.0, PLINTH, 0.03, -0.02, bottom=False)                       # plinth
ring(Bd, CONC, P, SILL[0], SILL[1], 0.07, -0.02)                                # sill course
ring(Bd, SASH, P, TOP - COPE_H, TOP, 0.05, -(PAR_T + 0.05), inner=True)         # metal coping
ring(Bd, BRICK, P, ROOF, TOP - COPE_H, -PAR_T, -PAR_T, top=False, bottom=False, outer=False, inner=True)  # parapet back
cap(Bd, ROOFM, offset_poly(P, -PAR_T), ROOF)
# opaque inner core behind the deepest reveal: glass casts no shadow in the game, so without it sunlight would
# pass through the strips of the hollow shell and draw light stripes inside the building's shadow
for e in edges_of(offset_poly(P, -0.45)):
    Bd.poly(BRICK, [e.P(0, 0.1), e.P(e.L, 0.1), e.P(e.L, ROOF), e.P(0, ROOF)], e.N)
# ------------------------------------------------------------------ rooftop
for ph, h in ((PH_A, 22.2), (PH_B, 22.1)):
    q = ccw_fix(ph)
    for e in edges_of(q):
        wall(Bd, BRICK, e, 0, e.L, ROOF, h - 0.08, [] if e.L < 4 else [(e.L / 2 - 1.0, e.L / 2 + 1.0, ROOF + 0.6, h - 0.9)])
        if e.L >= 4:            # louvre opening in the long walls
            reveal(Bd, BRICK, e, e.L / 2 - 1.0, e.L / 2 + 1.0, ROOF + 0.6, h - 0.9, 0.08)
            Bd.poly(DARK, [e.P(e.L / 2 - 1.0, ROOF + 0.6, -0.08), e.P(e.L / 2 + 1.0, ROOF + 0.6, -0.08), e.P(e.L / 2 + 1.0, h - 0.9, -0.08), e.P(e.L / 2 - 1.0, h - 0.9, -0.08)], e.N)
    cap(Bd, ROOFM, q, h - 0.08)
    ring(Bd, SASH, q, h - 0.08, h + 0.02, 0.04, -0.2, inner=True)


def roof_box(F, s0, s1, d0, d1, h, louvres=False):   # zone C: rough massing only
    box(Bd, SASH, F, s0, s1, ROOF, ROOF + h, -d1, -d0, 'fblrt')
    if louvres:           # fan / condenser grille on the long face
        for k in range(int((h - 0.3) / 0.15)):
            yy = ROOF + 0.15 + k * 0.15
            box(Bd, DARK, F, s0 + 0.1, s1 - 0.1, yy, yy + 0.04, -d0, -d0 + 0.03, 'ft')


roof_box(Fs, 6.0, 8.2, 8.0, 10.0, 1.3)
roof_box(Fs, 13.5, 15.0, 12.5, 14.0, 0.9)
roof_box(Fs, 25.0, 27.5, 5.0, 6.6, 1.4)
roof_box(Fs, 36.5, 38.0, 9.0, 10.5, 0.8)
for (s0, s1, d0, d1) in ((4.0, 4.3, 3.0, 13.0), (4.0, 13.0, 3.0, 3.3)):        # dunnage frame (Esri ortho)
    box(Bd, SASH, Fe, s0, s1, ROOF + 0.9, ROOF + 1.05, -d1, -d0, 'fblrt')
for (s, dd) in ((4.15, 3.15), (4.15, 8.0), (4.15, 13.0), (8.5, 3.15), (13.0, 3.15)):
    box(Bd, SASH, Fe, s - 0.06, s + 0.06, ROOF, ROOF + 0.9, -dd - 0.06, -dd + 0.06, 'fblr')
# exhaust fan (octagonal drum)
import math
oct_ = [(36.0 + 0.55 * math.cos(a * math.pi / 4), 106.0 + 0.55 * math.sin(a * math.pi / 4)) for a in range(8)]
prism(Bd, SASH, ccw_fix(oct_), ROOF, ROOF + 0.9, top_mat=DARK)

objs = Bd.flush(coll, M)
print('CHURCHILL objects', len(objs), 'tris', tri_count(objs))
bpy.ops.wm.save_mainfile()
