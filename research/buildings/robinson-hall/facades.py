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

# ------------------------------------------------------------------ materials (colours sampled from Mapillary 2752036715108572, sunlit)
G.add_mat('brick_buff', make_mat('robinson_brick_buff', '#cfc4aa', 0.9, image=masonry_image('robinson_brick_map', 'brick', 11)), tile=2.0)
G.add_mat('precast_buff', make_mat('robinson_precast_buff', '#cfc9b9', 0.85, image=masonry_image('robinson_precast_map', 'block', 12)), tile=2.0)
G.add_mat('metal_dark', make_mat('robinson_metal_dark', '#3a3b39', 0.8, 0.2), tile=2.0)          # fascia top, door frames
G.add_mat('frame_white', make_mat('robinson_alu_white', '#e6e5df', 0.45, 0.3), tile=2.0)         # window frames (photo: white)
G.add_mat('glass', make_mat('glassLitRobinson', '#4f5d62', 0.1, 0.4), tile=2.0)                 # all glazing, warm at night
G.add_mat('roof', make_mat('robinson_roof_membrane', '#d6d5d0', 0.95), tile=4.0)
G.add_mat('unit', make_mat('robinson_roof_units', '#a9adb0', 0.55, 0.35), tile=2.0)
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
STRIP_W = 1.75        # glass width (photo: 2.1 m incl. light surround)
SUR = 0.17            # precast surround each side, 0.03 proud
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

# f0 SE (photo: strips at s 16.0 and 20.3, window edge at 29.5; blank brick 21-28). 33.8 = mirror of 16 about
# the facade centre (24.9); 4.5 / 45.3 = outer strips UNVERIFIED (trees hide s < 13 in the only photo).
for u in (4.5, 16.0, 20.3, 29.5, 33.8, 45.3):
    strip('se', sU('se', u, LV), holes['se'])
# f3 SW / f1 NE (no photo; Esri lean shows 5 dark marks on SW): UNVERIFIED, mirrored on NE
for v in (3.0, 7.0, 10.5, 14.0, 17.5):
    strip('sw', sU('sw', 0, v), holes['sw'])
    strip('ne', sU('ne', LU, v), holes['ne'])

# f2 NW (no photo): 3.6 m rhythm, skipping the entrance portal at u 23.5 (BPDA 7.0 m canopy element at u 21-26)
UE = 23.5
for k in range(13):
    u = 3.0 + 3.6 * k
    if abs(u - UE) > 3.6:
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

# ------------------------------------------------------------------ penthouse
# glazed storey set back ~1 m inside the fascia (photo: dark glazing band, mullions ~1.6 m), rounded corners r 1.0
gpoly = W(rrect(9.5, 36.0, 2.9, 17.5, 1.0))
gc = UV((9.5 + 36) / 2, (2.9 + 17.5) / 2)
n = len(gpoly)
for i in range(n):
    a, b = gpoly[i], gpoly[(i + 1) % n]
    Fr = Frame(a, b, gc)
    L = Fr.L
    hs = []
    if L >= 3:
        long_side = L > 20
        m = int((L - 0.6) // 1.6)
        off = (L - m * 1.6) / 2
        for k in range(m):
            s0 = off + k * 1.6 + 0.08; s1 = s0 + 1.44
            c = (s0 + s1) / 2
            if long_side and abs(c - L / 2) < 6.5:       # behind the mid-length boxes (BPDA 22.3)
                continue
            hs.append((s0, s1, ROOF + 0.35, FAS0 - 0.1))
            Fr.reveal(G, 'precast_buff', s0, s1, ROOF + 0.35, FAS0 - 0.1, 0.12)
            Fr.panel(G, 'metal_dark', 'glass', s0, s1, ROOF + 0.35, FAS0 - 0.1, -0.12, fw=0.05)   # zone C
    Fr.wall(G, 'precast_buff', 0, L, ROOF, FAS0, hs)

# fascia: two C-shaped rings (light concrete faces + soffit, dark top), open at u 17-27 on the long sides (BPDA)
R, r = 2.0, 0.4
cL = [(17, 1.9), *arc(8.5 + R, 1.9 + R, R, 270, 180), *arc(8.5 + R, 18.5 - R, R, 180, 90), (17, 18.5),
      (17, 16.9), *arc(10.1 + r, 16.9 - r, r, 90, 180), *arc(10.1 + r, 3.5 + r, r, 180, 270), (17, 3.5)]
cR = [(27, 18.5), *arc(37 - R, 18.5 - R, R, 90, 0), *arc(37 - R, 1.9 + R, R, 0, -90), (27, 1.9),
      (27, 3.5), *arc(35.4 - r, 3.5 + r, r, -90, 0), *arc(35.4 - r, 16.9 - r, r, 0, 90), (27, 16.9)]
for c in (cL, cR):
    G.prism('precast_buff', W(c), FAS0, FAS1, top='metal_dark', bottom='precast_buff')
    # drip/reveal line 0.3 m under the top (photo: thin dark joint along the fascia)
# mid-length plain boxes (BPDA 22.3) on both long sides; white membrane tops (BPDA 2023 ortho)
G.prism('precast_buff', RECT(17, 27, 1.9, 4.2), ROOF - 0.02, 22.3, top='roof')
G.prism('precast_buff', RECT(17, 27, 16.2, 18.5), ROOF - 0.02, 22.3, top='roof')
# penthouse roof inside the ring, central monitor, fan deck
G.slab('roof', W(rrect(10.1, 35.4, 3.5, 16.9, r)), FAS1 - 0.08)
G.prism('precast_buff', RECT(14, 28, 6, 15.7), FAS1 - 0.1, MON, top='roof')
G.prism('unit', RECT(31, 34.5, 6, 13), FAS1 - 0.1, FAS1 + 0.75, top='unit')
for a in range(2):
    for b in range(4):
        x, z = UV(31.9 + a * 1.7, 6.9 + b * 1.75)
        G.cyl('metal_dark', x, z, 0.65, FAS1 + 0.75, FAS1 + 1.0, 10, top='metal_dark')
# low screened enclosures at both ends of the main roof (Esri outlines)
G.prism('precast_buff', W(rrect(6, 9.5, 8.5, 17.5, 0.8)), ROOF - 0.02, ROOF + 2.2, top='metal_dark')
G.prism('precast_buff', W(rrect(37, 39.5, 2.5, 14.5, 0.8)), ROOF - 0.02, ROOF + 2.2, top='metal_dark')
# small roof units on the main roof
G.prism('unit', RECT(3, 4.5, 14.5, 18.5), ROOF, ROOF + 1.2, top='unit')
G.prism('unit', RECT(42, 44.5, 15, 17), ROOF, ROOF + 1.0, top='unit')

save_and_report(G, OUT)
