# Robinson Hall (336 Huntington Ave, Science Quad) — headless Blender facade generator.
# usage (repo root):  blender -b --python research/buildings/robinson-hall/facades.py
# writes assets/blender/core/robinson-hall.blend (one mesh per material); export with tools/blender/blend2glb.py.
# Measurements + evidence: research/buildings/robinson-hall/spec.md. Game coords in, Blender X=x, Y=-z, Z=y out.
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from mathutils import Vector
from fkit import (reset_scene, masonry_image, make_mat, Geo, Frame, rrect, arc, save_and_report)

SLUG = 'robinson-hall'
OUT = os.path.abspath('assets/blender/core/robinson-hall.blend')
coll = reset_scene(SLUG)
G = Geo(SLUG, coll)

# ------------------------------------------------------------------ materials (colours: Commons ISEC aerial 2026-12-01 midday #c4c3bd-#cac9c1 + Mapillary 2019 #cfc6b3)
G.add_mat('brick_buff', make_mat('robinson_brick_buff', '#cbc6b8', 0.9, image=masonry_image('robinson_brick_map', 'brick', 11)), tile=2.0)
G.add_mat('precast_buff', make_mat('robinson_precast_buff', '#d2cec3', 0.85, image=masonry_image('robinson_precast_map', 'block', 12)), tile=2.0)
G.add_mat('metal_dark', make_mat('robinson_metal_dark', '#3a3b39', 0.8, 0.2), tile=2.0)          # fascia top, door frames
G.add_mat('frame_white', make_mat('robinson_alu_white', '#e6e5df', 0.45, 0.3), tile=2.0)         # window frames (photo: white)
G.add_mat('glass', make_mat('glassLitRobinson', '#4f5d62', 0.1, 0.4), tile=2.0)                 # all glazing, warm at night
G.add_mat('roof', make_mat('robinson_roof_membrane', '#d6d5d0', 0.95), tile=4.0)
G.add_mat('unit', make_mat('robinson_roof_units', '#b9bcbd', 0.55, 0.35), tile=2.0)                # AHUs (2026 aerial: light grey)
G.add_mat('screen', make_mat('robinson_screen_black', '#26282a', 0.7, 0.3), tile=2.0)            # louvered equipment screen
G.add_mat('lamp', make_mat('lampRobinson', '#e8e4d8', 0.4, emit='#ffe2b0'), tile=2.0)

# ------------------------------------------------------------------ footprint & building axes
# OSM w29804783; u along the long side from the W corner, v from the NW (quad) face toward the SE (rail cut)
A = (177.6, 61.8); TU = (0.8818, -0.4715); TV = (0.4715, 0.8818)
LU, LV = 48.99, 20.49
def UV(u, v): return (A[0] + TU[0] * u + TV[0] * v, A[1] + TU[1] * u + TV[1] * v)
def RECT(u0, u1, v0, v1): return [UV(u0, v0), UV(u1, v0), UV(u1, v1), UV(u0, v1)]
def W(pts): return [UV(u, v) for u, v in pts]
CEN = UV(LU / 2, LV / 2)

TOP = 19.5            # parapet coping top (BPDA main roof level)
ROOF = 18.4           # membrane (1.1 m parapet)
PL = 0.45             # precast plinth
FAS0, FAS1 = 21.1, 23.0   # penthouse fascia (photo: band 1.9-2.2 m, top 3.5 m over the coping; BPDA ring 22.9-23.0)
MON = 23.5            # central monitor (BPDA)

F = {
    'se': Frame(UV(0, LV), UV(LU, LV), CEN),   # f0 rail cut (photo)
    'ne': Frame(UV(LU, LV), UV(LU, 0), CEN),   # f1
    'nw': Frame(UV(LU, 0), UV(0, 0), CEN),     # f2 Science Quad (entrance)
    'sw': Frame(UV(0, 0), UV(0, LV), CEN),     # f3
}
def sU(f, u, v): return F[f].s_of(*UV(u, v))

# ------------------------------------------------------------------ window strips
STRIP_W = 1.4         # glass width (2026 ISEC aerial at the solved pose: ~1.6 m incl. surround)
SUR = 0.12            # precast surround each side, 0.03 proud
STRIP_Y0, STRIP_Y1 = 1.0, 17.85
ROWS = [(1.0, 3.95), (4.25, 7.55), (7.85, 11.15), (11.45, 14.75), (15.05, 17.85)]   # 5 storeys, 3.6 m pitch, 0.3 m spandrels
REC = 0.25


def strip(f, c, holes):
    Fr = F[f]
    s0, s1 = c - STRIP_W / 2, c + STRIP_W / 2
    holes.append((s0, s1, STRIP_Y0, STRIP_Y1))
    Fr.reveal(G, 'precast_buff', s0, s1, STRIP_Y0, STRIP_Y1, REC)
    # surround: two jamb bands + head band, 0.03 proud
    Fr.box(G, 'precast_buff', s0 - SUR, s0, STRIP_Y0 - 0.1, STRIP_Y1 + SUR, 0, 0.03, top=False, bottom=False)
    Fr.box(G, 'precast_buff', s1, s1 + SUR, STRIP_Y0 - 0.1, STRIP_Y1 + SUR, 0, 0.03, top=False, bottom=False)
    Fr.box(G, 'precast_buff', s0, s1, STRIP_Y1, STRIP_Y1 + SUR, 0, 0.03, ends=False, bottom=False)
    # sill (projecting precast)
    Fr.box(G, 'precast_buff', s0 - SUR - 0.04, s1 + SUR + 0.04, STRIP_Y0 - 0.22, STRIP_Y0 - 0.1, -0.02, 0.07)
    # per-storey lights (white frame) and the spandrels between them
    d = -REC
    y = STRIP_Y0
    for (a, b) in ROWS:
        if a > y + 1e-6:
            Fr.quad(G, 'precast_buff', s0, s1, y, a, d + 0.02)
            if a < 8.0:
                Fr.box(G, 'frame_white', s0, s1, a - 0.02, a + 0.02, d, d + 0.05, ends=False)
        if a < 8.0:      # zone A (floors 1-2) + zone B (floor 3, a = 7.85): boxed frames; ground light with a transom
            Fr.window(G, 'frame_white', 'glass', s0, s1, a, b, d, fw=0.07, fd=0.09, cols=1,
                      rows=[a + 0.75] if a < 2 else [])
        else:            # zone C (floors 4-5): inset dark-glass panel with a flat white frame ring
            Fr.panel(G, 'frame_white', 'glass', s0, s1, a, b, d, fw=0.07)
        y = b


holes = {k: [] for k in F}

# f0 SE: 15 strips at 3.1 m pitch, symmetric about the facade centre (24.5). Commons ISEC drone aerial 2026-12-01 at
# the solved pose (match/isec-aerial-fit.txt, rms 0.26 %) shows 10 of them (s 18-46; the west end is behind ISEC's roof),
# last strip 3.1 m from the E corner. The 2019 Mapillary photo's two strips (measured s 16.0 / 20.3 +-3 m) fall on 15.2 / 21.4.
PITCH = 3.1
SE_STRIPS = [24.5 + PITCH * (k - 7) for k in range(15)]
for u in SE_STRIPS:
    strip('se', sU('se', u, LV), holes['se'])
# f3 SW / f1 NE (no photo; Esri lean shows 5 dark marks on SW): UNVERIFIED, mirrored on NE
for v in (3.0, 7.0, 10.5, 14.0, 17.5):
    strip('sw', sU('sw', 0, v), holes['sw'])
    strip('ne', sU('ne', LU, v), holes['ne'])

# f2 NW (no photo): UNVERIFIED. Same strip system as the photographed SE face (3.1 m pitch, symmetric), the centre
# three bays replaced by the entrance portal at u 24.5 (BPDA 7.0 m canopy element at u 21-26).
UE = 24.5
for u in SE_STRIPS:
    if abs(u - UE) > 3.3:
        strip('nw', sU('nw', u, 0), holes['nw'])

# ------------------------------------------------------------------ NW entrance portal (UNVERIFIED design, BPDA position)
Fn = F['nw']
sD = sU('nw', UE, 0)
P0, P1, D = sD - 2.7, sD + 2.7, 1.2
ho = (P0 + 0.35, P1 - 0.35, 0.0, 6.45)
holes['nw'].append(ho)
Fn.reveal(G, 'precast_buff', ho[0], ho[1], ho[2], ho[3], 0.6, sill=False)
dg = -0.6
Fn.box(G, 'precast_buff', P0, P0 + 0.35, 0, 7.0, -0.01, D, back=False)            # portal jambs
Fn.box(G, 'precast_buff', P1 - 0.35, P1, 0, 7.0, -0.01, D, back=False)
Fn.box(G, 'precast_buff', P0 - 0.1, P1 + 0.1, 6.45, 7.0, -0.01, D + 0.1)          # canopy slab / head
Fn.box(G, 'precast_buff', ho[0], ho[1], 3.25, 3.55, dg, dg + 0.25)                 # floor-2 spandrel band
# ground floor storefront + double doors, floor-2 glazing
Fn.window(G, 'metal_dark', 'glass', ho[0], sD - 1.0, 0.15, 3.25, dg, fw=0.06, cols=2, rows=[2.5])
Fn.window(G, 'metal_dark', 'glass', sD + 1.0, ho[1], 0.15, 3.25, dg, fw=0.06, cols=2, rows=[2.5])
Fn.window(G, 'metal_dark', 'glass', sD - 1.0, sD + 1.0, 0.15, 3.25, dg, fw=0.08, cols=2, rows=[2.6])
for k in (-1, 1):   # door pulls
    Fn.box(G, 'metal_dark', sD + k * 0.12 - 0.02, sD + k * 0.12 + 0.02, 0.9, 1.9, dg + 0.06, dg + 0.12)
Fn.window(G, 'metal_dark', 'glass', ho[0], ho[1], 3.55, 6.45, dg, fw=0.06, cols=3, rows=[5.0])
Fn.box(G, 'precast_buff', ho[0], ho[1], 0.0, 0.15, dg - 0.02, D, top=True)         # threshold / landing
for k in (-1.4, 0.0, 1.4):                                                       # downlights in the canopy soffit
    Fn.box(G, 'lamp', sD + k - 0.2, sD + k + 0.2, 6.42, 6.45, 0.4, 0.8, top=False)

# ------------------------------------------------------------------ main walls, plinth, parapet, coping
for k, Fr in F.items():
    Fr.wall(G, 'brick_buff', 0, Fr.L, PL, TOP, holes[k])
    Fr.wall(G, 'precast_buff', 0, Fr.L, 0, PL, holes[k], d=0.05)                  # plinth face 5 cm proud
    Fr.box(G, 'precast_buff', -0.05, Fr.L + 0.05, PL - 0.02, PL, 0, 0.05, back=False, bottom=False)   # plinth wash
    # parapet inner face (0.3 m wall) and coping (overhangs 0.06 outside)
    Fr.quad(G, 'brick_buff', 0.3, Fr.L - 0.3, ROOF, TOP - 0.1, -0.3, facing=-1)
    Fr.sweep(G, 'precast_buff', -0.06, Fr.L + 0.06, [(0.06, TOP - 0.12), (0.06, TOP), (-0.36, TOP), (-0.36, TOP - 0.12)])
G.slab('roof', [UV(0.3, 0.3), UV(LU - 0.3, 0.3), UV(LU - 0.3, LV - 0.3), UV(0.3, LV - 0.3)], ROOF)

# ------------------------------------------------------------------ rooftop mechanical (2026 drone aerial + BPDA + orthos)
# The 2026 aerial shows NO concrete fascia ring / glazed storey (seen in the 2019 photo): a black louvered screen on the
# BPDA ring outline (top 23.0, dark C-bands in the orthos) around light-grey AHUs; light-grey AHU boxes at mid-length
# on both long sides (BPDA 22.3), the central AHU block (BPDA 23.5), a guard rail along the SE roof edge.
R, t = 2.0, 0.2
cL = [(17, 1.9), *arc(8.5 + R, 1.9 + R, R, 270, 180), *arc(8.5 + R, 18.5 - R, R, 180, 90), (17, 18.5),
      (17, 18.5 - t), *arc(8.5 + R, 18.5 - R, R - t, 90, 180), *arc(8.5 + R, 1.9 + R, R - t, 180, 270), (17, 1.9 + t)]
cR = [(27, 18.5), *arc(37 - R, 18.5 - R, R, 90, 0), *arc(37 - R, 1.9 + R, R, 0, -90), (27, 1.9),
      (27, 1.9 + t), *arc(37 - R, 1.9 + R, R - t, -90, 0), *arc(37 - R, 18.5 - R, R - t, 0, 90), (27, 18.5 - t)]
for c in (cL, cR):
    G.prism('screen', W(c), ROOF - 0.02, FAS1, top='metal_dark')
G.prism('unit', RECT(17, 27, 1.9, 4.2), ROOF - 0.02, 22.3, top='unit')          # AHUs at mid-length
G.prism('unit', RECT(17, 27, 16.2, 18.5), ROOF - 0.02, 22.3, top='unit')
Fm = Frame(UV(17, 18.5), UV(27, 18.5), UV(22, 10))
for k in range(3):                                                             # louvre panels on the SE AHU
    c = Fm.L * (k + 0.5) / 3
    Fm.box(G, 'screen', c - 1.0, c + 1.0, ROOF + 0.8, 21.6, 0, 0.03, top=False, bottom=False, ends=False)
G.prism('unit', RECT(14, 28, 6, 15.7), ROOF - 0.02, MON, top='unit')               # central AHU block
G.prism('unit', RECT(29, 34.5, 6, 13), ROOF - 0.02, 21.5, top='unit')              # fan section
for a in range(2):
    for b in range(4):
        x, z = UV(30.4 + a * 2.2, 6.9 + b * 1.75)
        G.cyl('metal_dark', x, z, 0.65, 21.5, 21.75, 10, top='metal_dark')
Fg = Frame(UV(5, 19.6), UV(40, 19.6), UV(22, 10))                              # guard rail, SE roof edge
Fg.box(G, 'metal_dark', 0, Fg.L, ROOF + 1.0, ROOF + 1.07, -0.03, 0.03)
for k in range(int(Fg.L // 2.5) + 1):
    Fg.box(G, 'metal_dark', k * 2.5 - 0.03, k * 2.5 + 0.03, ROOF, ROOF + 1.0, -0.03, 0.03, top=False, bottom=False)
# low screened enclosures at both ends of the main roof (Esri outlines)
G.prism('screen', W(rrect(6, 9.5, 8.5, 17.5, 0.8)), ROOF - 0.02, ROOF + 2.2, top='metal_dark')
G.prism('screen', W(rrect(37, 39.5, 2.5, 14.5, 0.8)), ROOF - 0.02, ROOF + 2.2, top='metal_dark')
# small roof units on the main roof
G.prism('unit', RECT(3, 4.5, 14.5, 18.5), ROOF, ROOF + 1.2, top='unit')
G.prism('unit', RECT(42, 44.5, 15, 17), ROOF, ROOF + 1.0, top='unit')

save_and_report(G, OUT)
