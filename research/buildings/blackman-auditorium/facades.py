# Blackman Auditorium (auditorium wing behind Ell Hall, between Ell and Curry) — headless Blender facade generator.
# usage (repo root):  blender -b --python research/buildings/blackman-auditorium/facades.py
# writes assets/blender/core/blackman-auditorium.blend (one mesh per material); export with tools/blender/blend2glb.py.
# Only Blackman's own parts (OSM w88153153): Ell Hall's south face (north party wall) belongs to ell-hall and is not
# emitted; the south party wall against Curry is hidden. Evidence + open questions: research/buildings/blackman-auditorium/spec.md
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from mathutils import Vector
from fkit import (reset_scene, masonry_image, make_mat, Geo, Frame, save_and_report)

SLUG = 'blackman-auditorium'
OUT = os.path.abspath('assets/blender/core/blackman-auditorium.blend')
coll = reset_scene(SLUG)
G = Geo(SLUG, coll)

# ------------------------------------------------------------------ materials (aerial 2026-12-01 + Commons Curry west entrance)
G.add_mat('brick_grey', make_mat('blackman_brick_lightgrey', '#c8c7c2', 0.9, image=masonry_image('blackman_brick_map', 'brick', 21)), tile=2.0)
G.add_mat('stone', make_mat('blackman_cast_stone', '#bdbab2', 0.85, image=masonry_image('blackman_stone_map', 'block', 22)), tile=2.0)
G.add_mat('metal_dark', make_mat('blackman_metal_dark', '#2f3843', 0.55, 0.45), tile=2.0)    # coping, canopy fascia, frames
G.add_mat('roof', make_mat('blackman_roof_membrane_white', '#cfcfca', 0.95), tile=4.0)
G.add_mat('roof_dark', make_mat('blackman_roof_membrane_dark', '#4e5459', 0.95), tile=4.0)  # south half of the main roof (aerial)
G.add_mat('unit', make_mat('blackman_ahu_beige', '#cbc4b2', 0.6, 0.3), tile=2.0)            # AHU casings, roof units, domes
G.add_mat('fan', make_mat('blackman_fan_rust', '#a86a3f', 0.7, 0.3), tile=2.0)              # fan tops (aerial: rust/yellow)
G.add_mat('glass', make_mat('glassLitBlackman', '#46525b', 0.1, 0.4), tile=2.0)
G.add_mat('lamp', make_mat('lampBlackman', '#d9cfb4', 0.3, emit='#ffd08a'), tile=2.0)

# ------------------------------------------------------------------ footprint frame (same as the JS module)
ELL_E, ELL_W = (117.8, -1.2), (76.6, 21.1)       # Ell Hall south face line: Blackman's north edge is snapped onto it
def snap(p):
    tx, tz = ELL_W[0] - ELL_E[0], ELL_W[1] - ELL_E[1]; L2 = tx * tx + tz * tz
    t = ((p[0] - ELL_E[0]) * tx + (p[1] - ELL_E[1]) * tz) / L2
    return (ELL_E[0] + tx * t, ELL_E[1] + tz * t)
NW, NE, SE, SW = snap((79.4, 19.6)), snap((115.0, 0.5)), (138.1, 41.9), (102.3, 61.8)
UW, VD = 40.4, 48.0          # u along Ell (W -> E), v southwards
def Q(u, v):
    s, t = u / UW, v / VD
    return ((1 - s) * (1 - t) * NW[0] + s * (1 - t) * NE[0] + s * t * SE[0] + (1 - s) * t * SW[0],
            (1 - s) * (1 - t) * NW[1] + s * (1 - t) * NE[1] + s * t * SE[1] + (1 - s) * t * SW[1])
def rect(u0, u1, v0, v1): return [Q(u0, v0), Q(u1, v0), Q(u1, v1), Q(u0, v1)]
CEN = Q(UW / 2, VD / 2)

GR = 0.0
WING, WING_ROOF = 7.8, 7.2      # BPDA 7.0-7.9 (side wings over the whole footprint)
MAIN, MAIN_ROOF = 15.0, 14.4    # BPDA 14.2-15.6 (auditorium block)
LINK = 12.0                     # BPDA link to Ell
MU0, MU1, MV0 = 7.5, 32.8, 5.5
BASE = 0.6                      # cast-stone base (Curry west entrance photo: stone surrounds/base on the same brick)

FW = Frame(NW, SW, CEN)         # west wall (path Hayden <-> Ell/Curry)
FE = Frame(SE, NE, CEN)         # east wall (service yard toward Mugar)
def sW(v): return FW.s_of(*Q(0, v))
def sE(v): return FE.s_of(*Q(UW, v))

# ------------------------------------------------------------------ wing walls (7.8 m): blank brick, stone base, stone top band, dark coping
def wing_wall(Fr, holes):
    Fr.wall(G, 'stone', 0, Fr.L, 0, BASE, holes, d=0.04)
    Fr.box(G, 'stone', 0, Fr.L, BASE - 0.03, BASE, 0, 0.04, bottom=False, ends=False)
    Fr.wall(G, 'brick_grey', 0, Fr.L, BASE, WING - 0.5, holes)
    Fr.wall(G, 'stone', 0, Fr.L, WING - 0.5, WING, holes, d=0.02)
    Fr.sweep(G, 'metal_dark', -0.02, Fr.L + 0.02, [(0.06, WING - 0.08), (0.06, WING), (-0.32, WING), (-0.32, WING - 0.08)])
    Fr.quad(G, 'brick_grey', 0.3, Fr.L - 0.3, WING_ROOF, WING - 0.08, -0.3, facing=-1)   # parapet inner face

# west: entrance vestibule = BPDA box outside the outline (v 25.6-30.1, 2.3 m deep, 3.0 m)
VV0, VV1, VDp, VH = 25.6, 30.1, 2.3, 3.0
a0, a1 = sorted((sW(VV0), sW(VV1)))
wing_wall(FW, [(a0, a1, 0, VH)])
vpoly = [FW.game(a0, 0), FW.game(a1, 0), FW.game(a1, VDp), FW.game(a0, VDp)]
FV = Frame(vpoly[3], vpoly[2], FW.game((a0 + a1) / 2, 0))     # vestibule front (faces the path)
FV.wall(G, 'stone', 0, FV.L, 0, BASE, [(0.35, FV.L - 0.35, 0, 2.75)], d=0.04)
FV.wall(G, 'brick_grey', 0, FV.L, BASE, VH, [(0.35, FV.L - 0.35, 0, 2.75)])
FV.reveal(G, 'stone', 0.35, FV.L - 0.35, GR, 2.75, 0.15, sill=False)
m = FV.L / 2
FV.window(G, 'metal_dark', 'glass', 0.35, m - 0.9, GR, 2.75, -0.15, fw=0.06, cols=1, rows=[2.35])
FV.window(G, 'metal_dark', 'glass', m + 0.9, FV.L - 0.35, GR, 2.75, -0.15, fw=0.06, cols=1, rows=[2.35])
FV.window(G, 'metal_dark', 'glass', m - 0.9, m + 0.9, GR, 2.75, -0.15, fw=0.08, cols=2, rows=[2.35])
for side in (Frame(vpoly[0], vpoly[3], vpoly[2]), Frame(vpoly[2], vpoly[1], vpoly[0])):   # vestibule cheeks
    side.wall(G, 'stone', 0, side.L, 0, BASE, d=0.04)
    side.wall(G, 'brick_grey', 0, side.L, BASE, VH)
G.slab('roof', vpoly, VH - 0.05)
FV.box(G, 'metal_dark', -0.3, FV.L + 0.3, VH - 0.05, VH + 0.35, -VDp - 0.05, 0.6)            # dark canopy fascia
G.prism('metal_dark', [FW.game(a0 - 0.3, 0), FW.game(a1 + 0.3, 0), FW.game(a1 + 0.3, VDp + 0.6), FW.game(a0 - 0.3, VDp + 0.6)],
        VH - 0.05, VH + 0.35, top='roof', bottom='metal_dark', sides=False)
for k in (-1, 1):                                                                         # downlights
    FV.box(G, 'lamp', m + k * 1.2 - 0.15, m + k * 1.2 + 0.15, VH - 0.08, VH - 0.05, 0.1, 0.4, top=False)

# east: service canopy = BPDA box outside the outline (v 21.8-25.6, 3.2 m deep, 2.6 m): slab on two posts
c0, c1 = sorted((sE(25.6), sE(21.8)))
wing_wall(FE, [])
FE.box(G, 'metal_dark', c0, c1, 2.45, 2.7, 0, 3.1)
for s in (c0 + 0.15, c1 - 0.15):
    x, z = FE.game(s, 2.95)
    G.cyl('metal_dark', x, z, 0.07, 0, 2.45, 8)

# ------------------------------------------------------------------ wing roofs (white membrane, aerial)
G.slab('roof', rect(0.3, MU0, 0.3, VD - 0.3), WING_ROOF)
G.slab('roof', rect(MU1, UW - 0.3, 0.3, VD - 0.3), WING_ROOF)
# east-wing roof enclosure (BPDA 8.7 m box u 35.8-38.3, v 19.7-27.8) with 4 condenser fans
G.prism('unit', rect(35.8, 38.3, 19.7, 27.8), WING_ROOF, 8.7, top='unit')
for k in range(4):
    x, z = Q(37.05, 21.0 + k * 1.9)
    G.cyl('metal_dark', x, z, 0.55, 8.7, 8.95, 12, top='metal_dark')
# west-wing bulkhead (Esri) and a small unit
G.prism('brick_grey', rect(1.5, 5.5, 34.0, 38.5), WING_ROOF, WING_ROOF + 2.6, top='roof')
G.prism('unit', rect(2.0, 4.6, 10.0, 12.0), WING_ROOF, WING_ROOF + 1.2, top='unit')

# ------------------------------------------------------------------ link to Ell (12 m) and auditorium block (15 m)
def block(poly, y0, y1, roof_y, hide, roof_key='roof', band=0.45):
    n = len(poly)
    c = (sum(p[0] for p in poly) / n, sum(p[1] for p in poly) / n)
    for i in range(n):
        if i in hide:
            continue
        Fr = Frame(poly[i], poly[(i + 1) % n], c)
        Fr.wall(G, 'brick_grey', 0, Fr.L, y0, y1 - band)
        Fr.wall(G, 'stone', 0, Fr.L, y1 - band, y1, d=0.02)
        Fr.sweep(G, 'metal_dark', -0.02, Fr.L + 0.02, [(0.06, y1 - 0.08), (0.06, y1), (-0.32, y1), (-0.32, y1 - 0.08)])
        Fr.quad(G, 'brick_grey', 0.3, Fr.L - 0.3, roof_y, y1 - 0.08, -0.3, facing=-1)

# link: north side = Ell party wall (edge 0 of rect is v = 0 -> hidden), south side meets the main block (hidden)
block(rect(MU0, MU1, 0, MV0), WING_ROOF, LINK, LINK - 0.5, hide=(0, 2))
G.slab('roof', rect(MU0 + 0.3, MU1 - 0.3, 0.3, MV0), LINK - 0.5)
# main block: south side = Curry party wall (BPDA: Curry >= 15.5 all along) -> hidden
block(rect(MU0, MU1, MV0, VD), WING_ROOF, MAIN, MAIN_ROOF, hide=(2,))
# roof membrane: white north part (v 5.5-31), dark grey south part (aerial 2026-12-01)
G.slab('roof', rect(MU0 + 0.3, MU1 - 0.3, MV0 + 0.3, 31.0), MAIN_ROOF)
G.slab('roof_dark', rect(MU0 + 0.3, MU1 - 0.3, 31.0, VD - 0.3), MAIN_ROOF)

# penthouse (BPDA u 14-26.2, v 26.6-31, 16.6 m): grey brick, light coping, one window at the WEST end of its north face (aerial)
ph = rect(14.0, 26.2, 26.6, 31.0)
pc = Q(20.1, 28.8)
for i in range(4):
    Fr = Frame(ph[i], ph[(i + 1) % 4], pc)
    hs = []
    if i == 0:      # north face
        s_a, s_b = sorted((Fr.s_of(*Q(15.2, 26.6)), Fr.s_of(*Q(16.8, 26.6))))
        hs = [(s_a, s_b, MAIN_ROOF + 0.9, MAIN_ROOF + 1.9)]
        Fr.reveal(G, 'stone', s_a, s_b, MAIN_ROOF + 0.9, MAIN_ROOF + 1.9, 0.1)
        Fr.window(G, 'metal_dark', 'glass', s_a, s_b, MAIN_ROOF + 0.9, MAIN_ROOF + 1.9, -0.1, fw=0.05, cols=2)
        Fr.box(G, 'stone', s_a - 0.05, s_b + 0.05, MAIN_ROOF + 0.8, MAIN_ROOF + 0.9, -0.02, 0.05)
    Fr.wall(G, 'brick_grey', 0, Fr.L, MAIN_ROOF, 16.35, hs)
    Fr.box(G, 'stone', -0.04, Fr.L + 0.04, 16.35, 16.6, -0.04, 0.04, back=False, bottom=True)
G.slab('roof', ph, 16.6)

# AHU north of the penthouse (aerial 2026-12-01): casing of 7 modules u 19-27, fan section with 2x2 rust/yellow fan
# tops at its WEST end (u 16.5-19), small grey unit at its east end (u 27-28.5)
G.prism('unit', rect(19.0, 27.0, 21.8, 25.0), MAIN_ROOF, MAIN_ROOF + 2.3, top='unit')
G.prism('unit', rect(16.5, 19.0, 21.6, 25.2), MAIN_ROOF, MAIN_ROOF + 2.5, top='unit')
for i in range(2):
    for j in range(2):
        x, z = Q(17.1 + i * 1.25, 22.5 + j * 1.8)
        G.cyl('fan', x, z, 0.5, MAIN_ROOF + 2.5, MAIN_ROOF + 2.7, 12, top='fan')
Fa = Frame(Q(19.0, 21.8), Q(27.0, 21.8), Q(23, 23.4))       # casing seams on the north face
for q in range(1, 7):
    s = q * Fa.L / 7
    Fa.box(G, 'metal_dark', s - 0.04, s + 0.04, MAIN_ROOF + 0.1, MAIN_ROOF + 2.2, 0, 0.04, top=False, bottom=False)
G.prism('unit', rect(27.0, 28.5, 22.2, 24.4), MAIN_ROOF, MAIN_ROOF + 1.3, top='unit')

# south roof (dark membrane, aerial 2026-12-01 sunlit #5d646b): 8 large white acrylic dome skylights in two rows of 4
# and two packaged units between the rows. u from ray-casting the aerial at its solved pose (match/ell-aerial-fit.txt,
# +-1 m); v is foreshortened at that range (+-3 m): rows at v 35.5 / 44, units between them.
def dome(u, v):
    G.prism('stone', rect(u - 1.2, u + 1.2, v - 0.8, v + 0.8), MAIN_ROOF, MAIN_ROOF + 0.3, top='stone')   # curb (aerial: ~2.3 m wide)
    for (rx, rz, y0, y1) in ((1.1, 0.72, 0.3, 0.62), (0.9, 0.58, 0.62, 0.86), (0.6, 0.38, 0.86, 1.02), (0.3, 0.19, 1.02, 1.1)):
        G.prism('roof', [Q(u + rx * math.cos(2 * math.pi * k / 12), v + rz * math.sin(2 * math.pi * k / 12)) for k in range(12)],
                MAIN_ROOF + y0, MAIN_ROOF + y1, top='roof')
for u in (22.6, 15.3, 11.7, 8.3):
    dome(u, 35.5)
for u in (26.0, 22.7, 15.3, 11.7):
    dome(u, 44.0)
# unit A (u 24.1-28.1): tall cream casing with a rust front panel (aerial)
G.prism('unit', rect(24.1, 28.1, 38.5, 41.5), MAIN_ROOF, MAIN_ROOF + 2.5, top='unit')
Fu = Frame(Q(28.1, 38.5), Q(24.1, 38.5), Q(26, 40))
Fu.box(G, 'fan', 0.3, Fu.L - 0.3, MAIN_ROOF + 0.3, MAIN_ROOF + 2.2, 0, 0.03, top=False, bottom=False, ends=False)
# unit B (u 16.3-20.6, BPDA 17.1 m box): packaged unit with fan tops (aerial)
G.prism('unit', rect(16.3, 20.6, 38.8, 41.6), MAIN_ROOF, 16.9, top='unit')
for i in range(3):
    x, z = Q(17.0 + i * 1.4, 40.2)
    G.cyl('metal_dark', x, z, 0.5, 16.9, 17.05, 10, top='fan')

save_and_report(G, OUT)
