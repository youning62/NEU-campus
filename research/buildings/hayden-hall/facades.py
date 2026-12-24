"""Hayden Hall (1952, 370 Huntington Ave): every exterior facade as real geometry (facade campaign 2026-12-23).
Headless, idempotent rebuild of assets/blender/core/hayden-hall.blend:
  blender -b assets/blender/core/hayden-hall.blend --python research/buildings/hayden-hall/facades.py
  blender -b assets/blender/core/hayden-hall.blend --python tools/blender/blend2glb.py -- assets/glb/core/hayden-hall.glb
Shares the steel-sash / pier-and-strip geometry helpers with Churchill Hall (research/buildings/churchill-hall/facadelib.py).
E-open C-plan block: 8 facades (OSM w29865738), roof 18.5-19.0 m, mechanical penthouse 22.5 m over the west wing (BPDA).
REFERENCES: no direct photo of any Hayden facade exists in the allowed sources (Mapillary: 0 images with line of sight;
Commons: no file). Commons "Northwest Corner of Snell Library ... August 2025" shows a strip building far behind trees
that may be Hayden or Churchill; its pose could not be solved, so it is not used. Bay
counts, doors and the stoop follow the round-2 layout (OSM + BPDA + sibling Churchill) and are UNVERIFIED - spec.md."""
# Detail by height (brief 2026-12-23): full sash detail only in storeys below ~8 m; floor 3 frame + main members;
# floor 4+ one inset glass panel per sash column, flat louvres; roof equipment as plain massing.
import bpy, os, random, sys, math
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(os.path.dirname(HERE), 'churchill-hall'))
import importlib, facadelib
importlib.reload(facadelib)
from facadelib import *

SLUG = 'hayden-hall'
POLY = [(61.3, 92.1), (91.7, 74.7), (82.0, 57.6), (68.7, 65.1), (59.0, 47.9), (72.3, 40.4), (62.3, 22.7), (32.2, 39.0)]
TOP = 19.0                      # coping top (BPDA eaves 18.5-19.0)
COPE_H = 0.12                   # limestone coping
ROOF = 18.45
PAR_T = 0.30
PLINTH = 0.55                   # limestone plinth
WATER = (2.05, 2.25)            # limestone water table
STRING = (17.85, 18.0)          # thin stone string course under the parapet
FL = [2.3, 6.1, 9.9, 13.7, 17.5]          # strip bottom, floor lines, strip head
PITCH, SW, D = 3.75, 2.15, 0.28
UP = 6.17                       # strips that start above a door / the Richards link
BASE = (0.7, 1.65, 1.85, 0.20)  # basement window sill, head, width, reveal
PENT = [(40.9, 46.3), (50.2, 41.3), (67.8, 74.8), (58.6, 79.7)]
PENT_TOP = 22.5

for o in list(bpy.data.objects):
    if o.type == 'MESH':
        me = o.data
        bpy.data.objects.remove(o, do_unlink=True)
        if me.users == 0:
            bpy.data.meshes.remove(me)
coll = bpy.context.scene.collection

BRICK_MAT, BRICK_TILE = brick_mat('brick_grey_light', os.path.join(HERE, 'brick_grey_light.jpg'), '#c4c3be', '#d3d2cd', seed=7)
M = {
    'brick_grey_light': BRICK_MAT,                                          # = Ell / Richards light grey brick
    'limestone_buff': plain_mat('limestone_buff', '#bdbab2', 0.8),
    'roof_membrane_white': plain_mat('roof_membrane_white', '#d4d3cf', 0.95),
    'steel_sash_light': plain_mat('steel_sash_light', '#a3a8ad', 0.55, 0.3),
    'metal_dark': plain_mat('metal_dark', '#3a3d40', 0.6, 0.4),
    'bronze_door': plain_mat('bronze_door', '#5b4631', 0.45, 0.6),
    'glassLit_hayden_sky': plain_mat('glassLit_hayden_sky', '#8e9ca6', 0.08, 0.55),
    'glass_hayden_dark': plain_mat('glass_hayden_dark', '#2f363c', 0.12, 0.45),
    'glassLit_hayden_blinds': plain_mat('glassLit_hayden_blinds', '#a69c84', 0.3, 0.15),
    'lamp_hayden': bpy.data.materials.get('hayden-hall-lantern') or bpy.data.materials.get('lamp_hayden'),
}
M['lamp_hayden'].name = 'lamp_hayden'
for old in ('brick:#c8c7c2:#d6d5d0:0.1:running', 'stone:#bdbab2:1.2:0.4:0:null', 'roof:#d4d3cf', 'metal:#a3a8ad:0.55:0.3',
            'metal:#3a3d40:0.6:0.4', 'core-glass', 'hayden-hall-signs'):
    m = bpy.data.materials.get(old)
    if m and m.users == 0:
        bpy.data.materials.remove(m)

BRICK, STONE, SASH, DARK, ROOFM, BRONZE = 'brick_grey_light', 'limestone_buff', 'steel_sash_light', 'metal_dark', 'roof_membrane_white', 'bronze_door'
GS, GD, GB = 'glassLit_hayden_sky', 'glass_hayden_dark', 'glassLit_hayden_blinds'
S = Sash(frame=SASH, glass=(GS, GD, GB), louvre=SASH, panel=SASH)
Bd = Builder(SLUG, uv_tile={BRICK: BRICK_TILE})
rng = random.Random(7)

E = edges_of(POLY)
F = {
    's': edge_near(E, 76.5, 83.4),    # facade 0, SSE - Centennial round plaza
    'e1': edge_near(E, 86.8, 66.1),   # facade 1, ENE - south wing end
    'c2': edge_near(E, 75.3, 61.3),   # facade 2, court (NNW face of the south wing)
    'c3': edge_near(E, 63.8, 56.5),   # facade 3, court (ENE face of the west wing)
    'c4': edge_near(E, 65.6, 44.1),   # facade 4, court (SSE face of the north wing)
    'e5': edge_near(E, 67.3, 31.5),   # facade 5, ENE - north wing end
    'n': edge_near(E, 47.2, 30.8),    # facade 6, NNW - over the one-storey Richards link
    'w': edge_near(E, 46.7, 65.5),    # facade 7, WSW - walkway front, main entrance
}
assert len({f.i for f in F.values()}) == 8
GAPS = {}


def centres(Fe, n):
    first = (Fe.L - n * PITCH) / 2
    return [first + PITCH * (k + 0.5) for k in range(n)]


def facade(Fe, n, special=None, y_from=None, basement=True):
    """wall + strips; special = {bay: dict(...)} replaces the strip bottom (doors); y_from: all strips start there"""
    special = special or {}
    cs = centres(Fe, n)
    holes = []
    for k, c in enumerate(cs):
        sp = special.get(k)
        y0 = sp['y0'] if sp else (y_from or FL[0])
        holes.append((c - SW / 2, c + SW / 2, y0, FL[-1]))
        if sp:
            holes += sp['holes']
        elif basement and y_from is None:
            holes.append((c - BASE[2] / 2, c + BASE[2] / 2, BASE[0], BASE[1]))
    wall(Bd, BRICK, Fe, 0, Fe.L, 0, TOP - COPE_H, holes)
    for k, c in enumerate(cs):
        sp = special.get(k)
        y0 = sp['y0'] if sp else (y_from or FL[0])
        s0, s1 = c - SW / 2, c + SW / 2
        reveal(Bd, BRICK, Fe, s0, s1, y0, FL[-1], D, sill_mat=STONE)
        fl = [y0] + [y for y in FL[1:] if y > y0 + 0.5]
        louv = [rng.randrange(len(fl) - 1)] if rng.random() < 0.3 else []
        sash_infill(Bd, Fe, s0, s1, fl, D, S, rng, louvre_storeys=louv, bright_from=max(0, 2 - (5 - len(fl))))
        if y0 < 3:      # stone sill at the strip foot (on the water table)
            box(Bd, STONE, Fe, s0 - 0.05, s1 + 0.05, y0 - 0.12, y0, -0.02, 0.07, 'flrtu')
        if not sp and basement and y_from is None:
            punched(Bd, Fe, c - BASE[2] / 2, c + BASE[2] / 2, BASE[0], BASE[1], BASE[3], SASH, GD, BRICK,
                    sill_mat=STONE, v=2, h=1, sill=(0.07, 0.05, 0.04))
    return cs


# ---- facade 7 (WSW walkway front, 60.6 m): 15 bays, main entrance in bay 9 on the BPDA stoop (landing 1.35 m)
Fw = F['w']
cw0 = centres(Fw, 15)
c9, yL = cw0[9], 1.35
DW, DH, DT = 1.9, 2.6, 0.6
door_w = {'y0': UP, 'holes': [(c9 - DW / 2, c9 + DW / 2, yL, yL + DH + DT), (c9 - SW / 2, c9 + SW / 2, yL + 3.25, UP - 0.07)]}
facade(Fw, 15, special={9: door_w})
door(Bd, Fw, c9, DW, DH, yL, 0.4, BRONZE, GD, BRICK, leaves=2, transom=DT)
punched(Bd, Fw, c9 - SW / 2, c9 + SW / 2, yL + 3.25, UP - 0.07, D, SASH, GS, BRICK, v=1, h=1)
top = yL + DH + DT
box(Bd, STONE, Fw, c9 - DW / 2 - 0.3, c9 - DW / 2, yL, top, 0, 0.1, 'flrt')                 # stone surround
box(Bd, STONE, Fw, c9 + DW / 2, c9 + DW / 2 + 0.3, yL, top, 0, 0.1, 'flrt')
box(Bd, STONE, Fw, c9 - DW / 2 - 0.3, c9 + DW / 2 + 0.3, top, top + 0.55, 0, 0.1, 'flrtu')
# stoop: landing, straight flight out to the walkway, cheek walls, centre rail
SWd, SD = 3.2, 2.4
box(Bd, STONE, Fw, c9 - SWd / 2, c9 + SWd / 2, 0, yL, 0, SD, 'flrt')
dEnd = stair(Bd, STONE, Fw, c9, SWd - 0.6, yL, SD)
for a, b in ((c9 - SWd / 2 - 0.3, c9 - SWd / 2 + 0.3), (c9 + SWd / 2 - 0.3, c9 + SWd / 2 + 0.3)):
    box(Bd, STONE, Fw, a, b, 0, yL + 0.45, 0, SD, 'flrt')
    box(Bd, STONE, Fw, a, b, 0, 0.6, SD, dEnd, 'flrtu')
rod(Bd, DARK, Fw.P(c9, yL + 0.9, SD - 0.2), Fw.P(c9, 0.15 + 0.9 + 0.15, dEnd))
rod(Bd, DARK, Fw.P(c9, yL, SD - 0.2), Fw.P(c9, yL + 0.9, SD - 0.2))
rod(Bd, DARK, Fw.P(c9, 0.0, dEnd), Fw.P(c9, 0.15 + 0.9 + 0.15, dEnd))
for s in (c9 - PITCH / 2, c9 + PITCH / 2):
    lantern(Bd, Fw, s, 4.1, DARK, 'lamp_hayden')
GAPS[Fw.i] = [(c9 - 1.3, c9 + 1.3)]

# ---- facade 0 (SSE, round plaza, 35.0 m): 8 bays, side door in bay 3 under a slab hood
Fs = F['s']
cs0 = centres(Fs, 8)
c3 = cs0[3]
door_s = {'y0': UP, 'holes': [(c3 - 0.85, c3 + 0.85, 0.15, 0.15 + 2.4 + 0.5), (c3 - SW / 2, c3 + SW / 2, 3.6, UP - 0.07)]}
facade(Fs, 8, special={3: door_s})
door(Bd, Fs, c3, 1.7, 2.4, 0.15, 0.35, DARK, GD, BRICK, leaves=2, transom=0.5)
punched(Bd, Fs, c3 - SW / 2, c3 + SW / 2, 3.6, UP - 0.07, D, SASH, GS, BRICK, v=1, h=2)
box(Bd, STONE, Fs, c3 - 1.1, c3 - 0.85, 0, 3.05, 0, 0.08, 'flrt')
box(Bd, STONE, Fs, c3 + 0.85, c3 + 1.1, 0, 3.05, 0, 0.08, 'flrt')
box(Bd, STONE, Fs, c3 - 1.3, c3 + 1.3, 3.15, 3.3, 0, 0.6, 'flrtu')                       # slab hood
box(Bd, STONE, Fs, c3 - 1.2, c3 + 1.2, 0, 0.15, 0, 1.0, 'flrt')                           # step
lantern(Bd, Fs, c3 - 1.55, 2.9, DARK, 'lamp_hayden')
GAPS[Fs.i] = [(c3 - 1.15, c3 + 1.15)]

# ---- ends and court
facade(F['e1'], 4)
facade(F['e5'], 4)
facade(F['c2'], 3)
facade(F['c3'], 4)
facade(F['c4'], 3)
# ---- facade 6 (NNW): the Richards link (other module) covers it to 5.1 m; strips from the 2nd storey up
facade(F['n'], 8, y_from=UP, basement=False)

# ---- bands, parapet, roof
band(Bd, STONE, POLY, 0.0, PLINTH, 0.03)
band(Bd, STONE, POLY, WATER[0], WATER[1], 0.06, gaps=GAPS)
band(Bd, STONE, POLY, STRING[0], STRING[1], 0.04)
ring(Bd, STONE, POLY, TOP - COPE_H, TOP, 0.05, -(PAR_T + 0.05), inner=True)
ring(Bd, BRICK, POLY, ROOF, TOP - COPE_H, -PAR_T, -PAR_T, top=False, bottom=False, outer=False, inner=True)
cap(Bd, ROOFM, offset_poly(POLY, -PAR_T), ROOF)
# opaque inner core behind the deepest reveal: glass casts no shadow in the game, so without it sunlight would
# pass through the strips of the hollow shell and draw light stripes inside the building's shadow
for e in edges_of(offset_poly(POLY, -0.45)):
    Bd.poly(BRICK, [e.P(0, 0.1), e.P(e.L, 0.1), e.P(e.L, ROOF), e.P(0, ROOF)], e.N)

# ---- rooftop: brick mechanical penthouse over the west wing (BPDA 22.5 m) with louvre bands
q = ccw_fix(PENT)
for e in edges_of(q):
    ops = []
    if e.L > 20:
        s = 3.0
        while s + 3.2 < e.L - 2:
            ops.append((s, s + 3.2)); s += 6.5
    else:
        ops.append((e.L / 2 - 1.6, e.L / 2 + 1.6))
    y0, y1 = ROOF + 0.9, PENT_TOP - 0.9
    wall(Bd, BRICK, e, 0, e.L, ROOF, PENT_TOP - 0.08, [(a, b, y0, y1) for a, b in ops])
    for a, b in ops:
        reveal(Bd, BRICK, e, a, b, y0, y1, 0.1, sill_mat=STONE)
        Bd.poly(DARK, [e.P(a, y0, -0.1), e.P(b, y0, -0.1), e.P(b, y1, -0.1), e.P(a, y1, -0.1)], e.N)
cap(Bd, ROOFM, offset_poly(q, -0.3), PENT_TOP - 0.3)
ring(Bd, BRICK, q, PENT_TOP - 0.3, PENT_TOP - 0.08, -0.3, -0.3, top=False, bottom=False, outer=False, inner=True)
ring(Bd, STONE, q, PENT_TOP - 0.08, PENT_TOP, 0.04, -0.34, inner=True)


def unit(poly, h, grille=False):   # zone C: rough massing only
    q = ccw_fix(poly)
    prism(Bd, SASH, q, ROOF, h)
    if grille:
        for e in edges_of(q):
            if e.L > 2.5:
                for k in range(int((h - ROOF - 0.4) / 0.18)):
                    yy = ROOF + 0.2 + k * 0.18
                    box(Bd, DARK, e, 0.2, e.L - 0.2, yy, yy + 0.05, 0, 0.03, 'ft')


unit([(62.0, 40.8), (65.0, 39.3), (66.0, 41.3), (63.0, 42.8)], 22.0)                 # BPDA box
unit([(58.6, 33.4), (62.6, 31.2), (64.2, 34.0), (60.2, 36.2)], ROOF + 1.4)            # condenser banks (ortho)
unit([(53.6, 36.2), (57.2, 34.2), (58.6, 36.8), (55.0, 38.8)], ROOF + 1.4)
unit([(75.0, 76.0), (77.6, 74.6), (78.6, 76.4), (76.0, 77.8)], ROOF + 1.1)

objs = Bd.flush(coll, M)
print('HAYDEN objects', len(objs), 'tris', tri_count(objs))
bpy.ops.wm.save_mainfile()
