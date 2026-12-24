# Barletta Natatorium (NEU, 1969; Forsyth St behind Cabot) - facade geometry, headless Blender.
# usage (repo root): blender -b --python research/buildings/barletta-natatorium/facades.py
#   -> assets/blender/westvillage/barletta-natatorium.blend (then tools/blender/blend2glb.py -> assets/glb/westvillage/barletta-natatorium.glb)
# Spec + measurements: research/buildings/barletta-natatorium/spec.md. All geometry: projecting concrete piers, recessed
# cream brick panels with a grey plinth, a 0.4 m roof slab overhanging 1.3 m on tapered beam ends, louvre grilles as
# slats, steel doors in reveals, coping, ducts. The painted mural is a mosaic of flat tiles with vertex colours (no image).
import bpy, sys, os, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bkit
from bkit import Acc, Fr, mat, prism, ring, wbox, cyl, offset, G, parapet_inner
from mathutils import Vector

SLUG = 'barletta-natatorium'
OUT = 'assets/blender/westvillage/barletta-natatorium.blend'
random.seed(1969)
bkit.reset_scene(SLUG)

M = dict(
    brick=mat('brick_cream', '#e2ddcf', 0.85),                 # cream brick infill panels (west wing)
    conc=mat('concrete_cream', '#ebe6d8', 0.8),                # piers, roof slab fascia, beam ends, copings
    paint=mat('masonry_white_painted', '#e4e2dc', 0.9),        # front block (same paint as Cabot's rear walls)
    block=mat('block_grey_light', '#c4c3bd', 0.9),             # pool hall, link, east band (concrete block)
    plinth=mat('concrete_plinth_grey', '#9e9b93', 0.85),       # base course
    roofd=mat('roof_membrane_dark', '#5f6163', 0.95),
    roofl=mat('roof_membrane_light', '#c9c7c0', 0.92),
    metal=mat('metal_dark_grey', '#3c3f42', 0.5, 0.4),         # louvres, ducts, rails, emblem, hatches
    door=mat('steel_door_bluegrey', '#8ea2b3', 0.5, 0.3),
    mural=mat('mural_paint', '#ffffff', 0.8),                  # vertex-coloured tiles
    red=mat('canopy_red', '#c8312b', 0.6),                    # red entrance canopy fascia (f1_0)
    lamp=mat('lamp_barletta', '#fff1d0', 0.4, night={'day': ['#ffe2a8', 0.05], 'night': ['#ffe2a8', 2.2]}),
)
A = Acc()
UP = Vector((0, 0, 1))

# ------------------------------------------------------------------ massing (spec.md)
A0, E1, E2 = (-80.5, 73.7), (0.8795, -0.476), (0.476, 0.8795)
L = lambda s, r: (A0[0] + E1[0] * s + E2[0] * r, A0[1] + E1[1] * s + E2[1] * r)
WW = [L(0, 0), L(0, 41.39), L(31.1, 41.39), L(31.1, 1.65), L(19.9, 1.9), L(19.86, 0)]
FB = [(-88.4, 49.9), (-76.94, 71.77), (-63.03, 64.25), (-75.2, 42.8)]
HN, HE, HS, HW = (-46.0, 63.2), (10.5, 32.8), (26.9, 63.5), (-29.6, 93.9)
HALL = [HN, HE, HS, HW]
LINK = [L(31.1, 1.65), L(31.1, 41.39), HW, HN, HE, (13.5, 31.8), (4.1, 28.1)]
EB = [HE, (13.5, 31.8), (29.6, 62.7), HS]
WALL, SLAB0, SLAB1, OH = 10.2, 10.2, 10.6, 1.3
FB_H, LINK_H, HALL_H, EB_H = 4.9, 7.9, 15.3, 4.0
PL = 0.9          # plinth height
PIER_W, PIER_D = 0.5, 0.3


def pier_wall(F, nbays, y_top, mural_bays=(), door_bay=None, top_y0=0.0):
    """west-wing wall: projecting concrete piers at every bay line, brick panels recessed between, grey plinth."""
    bw = F.len / nbays
    for k in range(nbays + 1):
        u = k * bw
        F.box(M['conc'], max(-0.05, u - PIER_W / 2), min(F.len + 0.05, u + PIER_W / 2), top_y0, y_top, 0, PIER_D, 'flr')
    for k in range(nbays):
        u0, u1 = k * bw + PIER_W / 2, (k + 1) * bw - PIER_W / 2
        y0 = max(top_y0, PL) if top_y0 < PL else top_y0
        if k == door_bay:
            du0, du1 = u1 - 1.4, u1 - 0.35
            F.box(M['plinth'], u0, du0, 0, PL, 0, 0.06, 'ufr'); F.box(M['plinth'], du1, u1, 0, PL, 0, 0.06, 'ufl')
            F.wall(M['brick'], u0, u1, y0, y_top, holes=[(du0, du1, y0, 2.2)], reveal=M['conc'], rdepth=0.2)
            F.side(M['conc'], du0, 0, y0, -0.2, 0, +1); F.side(M['conc'], du1, 0, y0, -0.2, 0, -1)
            F.quad(M['door'], du0, du1, 0, 2.2, -0.2)
            F.box(M['metal'], du1 - 0.18, du1 - 0.1, 0.95, 1.05, -0.2, -0.14, 'fu')
            F.box(M['lamp'], (du0 + du1) / 2 - 0.12, (du0 + du1) / 2 + 0.12, 2.5, 2.56, 0, 0.18, 'd')
            F.box(M['metal'], (du0 + du1) / 2 - 0.14, (du0 + du1) / 2 + 0.14, 2.56, 2.7, 0, 0.2, 'uflr')
        else:
            if top_y0 < PL: F.box(M['plinth'], u0, u1, 0, PL, 0, 0.06, 'uf')
            F.quad(M['brick'], u0, u1, y0, y_top)
        if k in mural_bays:
            # painted athletics mural (stylised impression of f1_0): light ground, a figure (head, torso in red / white
            # kit, dark legs) in bays 1 and 2, a red-brown wash on bay 0; 9 x 16 tiles per bay, 1.0 .. 9.0 m
            ny, nx = 16, 9
            for i in range(nx):
                for j in range(ny):
                    ua, ub = u0 + (u1 - u0) * i / nx, u0 + (u1 - u0) * (i + 1) / nx
                    ya, yb = 1.0 + 8.0 * j / ny, 1.0 + 8.0 * (j + 1) / ny
                    x, y = (i + 0.5) / nx, (j + 0.5) / ny          # 0..1 in the bay
                    c = random.choice(['#efe6d6', '#f4f1ea', '#e8dccb'])
                    if k == 0 and random.random() < 0.45: c = random.choice(['#c4553f', '#d08a6a', '#b8402f'])
                    if k in (1, 2):
                        fx = 0.45 if k == 1 else 0.55
                        if (x - fx) ** 2 / 0.02 + (y - 0.86) ** 2 / 0.006 < 1: c = '#5b3a2e'                       # head / hair
                        elif abs(x - fx) < 0.2 and 0.5 < y < 0.8: c = random.choice(['#b8402f', '#f4f1ea', '#c84a3a'])  # torso
                        elif abs(x - fx) < 0.16 and 0.12 < y < 0.5 and abs(x - fx) > 0.03: c = '#3e3a3c'            # legs
                        elif abs(x - fx - 0.28) < 0.06 and 0.55 < y < 0.95: c = '#7b5a48'                            # raised arm / stick
                    F.quad(M['mural'], ua, ub, ya, yb, 0.01, col=c)


def beam_end(F, u, y_top, depth=OH, h0=0.6, h1=0.25, w=0.3):
    """tapered concrete beam end under the slab overhang: h0 deep at the wall, h1 at the tip"""
    P = F.P
    for (ua, ub, face) in [(u - w / 2, u - w / 2, -1), (u + w / 2, u + w / 2, +1)]:
        A.face(M['conc'], [P(ua, y_top - h0, 0), P(ua, y_top - h1, depth), P(ua, y_top, depth), P(ua, y_top, 0)], F.t * face)
    A.face(M['conc'], [P(u - w / 2, y_top - h0, 0), P(u + w / 2, y_top - h0, 0), P(u + w / 2, y_top - h1, depth), P(u - w / 2, y_top - h1, depth)],
           -UP + F.n * 0.3)
    A.face(M['conc'], [P(u - w / 2, y_top - h1, depth), P(u + w / 2, y_top - h1, depth), P(u + w / 2, y_top, depth), P(u - w / 2, y_top, depth)], F.n)


def louvre(F, u0, u1, y0, y1, n=None):
    if y0 >= 12.0:   # zone C (detail by height): one inset dark panel in a simple frame, no slats
        F.quad(M['metal'], u0, u1, y0, y1, -0.1)
        for (a, b, c, d) in [(u0 - 0.05, u0, y0, y1), (u1, u1 + 0.05, y0, y1), (u0 - 0.05, u1 + 0.05, y1, y1 + 0.05), (u0 - 0.05, u1 + 0.05, y0 - 0.05, y0)]:
            F.box(M['metal'], a, b, c, d, -0.1, 0.03, 'fudlr')
        return
    F.box(M['metal'], u0, u1, y0, y1, -0.12, -0.1, 'f')
    n = n or max(2, int((y1 - y0) / 0.12))
    for j in range(n):
        y = y0 + (y1 - y0) * (j + 0.5) / n
        P = F.P
        A.face(M['metal'], [P(u0, y - 0.05, -0.1), P(u1, y - 0.05, -0.1), P(u1, y + 0.03, 0.0), P(u0, y + 0.03, 0.0)], F.n + UP)
    for (a, b, c, d) in [(u0 - 0.05, u0, y0, y1), (u1, u1 + 0.05, y0, y1), (u0 - 0.05, u1 + 0.05, y1, y1 + 0.05), (u0 - 0.05, u1 + 0.05, y0 - 0.05, y0)]:
        F.box(M['metal'], a, b, c, d, -0.12, 0.03, 'fudlr')


# ================================================================== WEST WING (original natatorium block, 10.2 m)
FW = Fr(A, L(0, 0), L(0, 41.39))                          # W = Forsyth, 9 bays x 4.6 m
pier_wall(FW, 9, WALL, mural_bays=(0, 1, 2), door_bay=6)
FN = Fr(A, L(19.86, 0), L(0, 0))                          # N, visible above the front block (4.9 m)
FN.quad(M['brick'], 0, FN.len, FB_H, WALL)
FN.box(M['conc'], FN.len - PIER_W / 2 - 0.05, FN.len + 0.05, FB_H, WALL, 0, PIER_D, 'fl')
# Husky emblem (black metal, high near the west corner; stylised outline: head + ears as a dark plate)
cx, cy = FN.len - 3.2, 7.6
FN.box(M['metal'], cx - 0.6, cx + 0.6, cy - 0.7, cy + 0.5, 0, 0.06, 'fudlr')
for s_ in (-1, 1):
    P = FN.P
    A.face(M['metal'], [P(cx + s_ * 0.6, cy + 0.5, 0.06), P(cx + s_ * 0.15, cy + 0.5, 0.06), P(cx + s_ * 0.5, cy + 1.05, 0.06)], FN.n)
FS = Fr(A, L(0, 41.39), L(31.1, 41.39))                   # S: no photo -> same pier system, 7 bays (inferred)
pier_wall(FS, 7, WALL)
FE = Fr(A, L(31.1, 41.39), L(31.1, 1.65))                 # E above the link roof
FE.quad(M['brick'], 0, FE.len, LINK_H, WALL)
# roof slab: 0.4 m fascia overhanging 1.3 m on W / N(west part) / S, flush on E; beam ends every 2.3 m
SL = [L(-OH, -OH), L(-OH, 41.39 + OH), L(31.1, 41.39 + OH), L(31.1, 1.65), L(19.9, 1.9), L(19.86, -OH)]
prism(A, M['conc'], SL, SLAB0, SLAB1, top=False)
prism(A, M['roofd'], SL, SLAB1, SLAB1, sides=False)
prism(A, M['conc'], SL, SLAB0, SLAB0, top=False, sides=False, bottom=True)
ring(A, M['conc'], SL, SLAB1, SLAB1 + 0.15, out=0.0, inn=0.25)
for F_ in (FW, FS):
    n = round(F_.len / 2.3)
    for k in range(n + 1): beam_end(F_, F_.len * k / n, SLAB0)
nN = round(FN.len / 2.3)
for k in range(nN + 1): beam_end(FN, FN.len * k / nN, SLAB0)
# twin supply ducts along the wing's east side on the link roof (BPDA ortho)
for r in (8.0, 9.4):
    p0, p1 = L(32.2, 4.0), L(32.2, 39.0)
    pa, pb = L(32.2 + (r - 8.0), 4.0), L(32.2 + (r - 8.0), 39.0)
    mx, mz = (pa[0] + pb[0]) / 2, (pa[1] + pb[1]) / 2
    wbox(A, M['metal'], mx, mz, 35.0, 0.9, LINK_H, LINK_H + 0.9, rot=math.atan2(-(pb[1] - pa[1]), pb[0] - pa[0]), faces='ubflr')

# ================================================================== RED ENTRANCE CANOPY at the SW corner (f1_0; Esri roof
# outline ~(-69..-63, 105.7..112)): a low kiosk with a red fascia band facing Forsyth, and a higher flat canopy with a
# 0.6 m red fascia on two white round columns over the walk to the south end of the wing. Plan approximate (Esri only).
FC = Fr(A, L(-6.6, 34.0), L(-6.6, 41.6))       # canopy front, facing Forsyth (outward = west), u southward
# kiosk (north part, f1_0 left): 2.8 (along) x 2.4 (deep) x 2.8 m, white with dark ATM glass, red band 2.8-3.4
FC.box(M['paint'], 0.2, 3.0, 0, 2.8, -2.4, 0, 'uflr')
FC.quad(M['metal'], 0.6, 2.6, 0.9, 2.2, 0.005)
FC.box(M['red'], 0.1, 3.1, 2.8, 3.4, -2.5, 0.1, 'udflr')
# canopy over the walk (south part, higher): u 3.0..7.6, 5.2 deep towards the wing, slab 3.6-4.2 with red fascia
FC.box(M['red'], 3.0, 7.6, 3.6, 4.2, -5.2, 0.1, 'dflr')
FC.box(M['conc'], 3.0, 7.6, 4.2, 4.25, -5.2, 0.1, 'u')
FC.box(M['conc'], 3.1, 7.5, 3.58, 3.6, -5.1, 0.0, 'd')
for u in (3.4, 7.2):
    pa = FC.P(u, 0, -0.4); cyl(A, M['conc'], pa.x, -pa.y, 0.14, 0.0, 3.6, 10, top=False)
FC.box(M['lamp'], 4.8, 5.8, 3.56, 3.58, -3.0, -2.0, 'd')

# ================================================================== FRONT BLOCK (Forsyth, white-painted, 4.9 m)
FF = Fr(A, FB[0], FB[1])                                   # W face on Forsyth, 24.7 m
ko0, ko1 = 8.2, 14.4                                       # faint outline of the former kiosk opening (f0_0)
FF.wall(M['paint'], 0, FF.len, 0, FB_H, holes=[(ko0, ko1, 0.25, 2.85)], reveal=M['paint'], rdepth=0.03)
FF.quad(M['paint'], ko0, ko1, 0.25, 2.85, -0.03)
gd0, gd1 = FF.len - 4.4, FF.len - 1.2                     # gated service recess at the south end (f0_0)
FF.box(M['metal'], gd0, gd1, 0, 1.1, 0.6, 0.64, 'fb')
for k in range(9): FF.box(M['metal'], gd0 + k * (gd1 - gd0) / 8 - 0.015, gd0 + k * (gd1 - gd0) / 8 + 0.015, 0, 1.15, 0.6, 0.65, 'flr')
for u in (gd0 - 3.0, gd0 - 6.6):                           # small red signs (f0_0)
    FF.box(M['mural'], u - 0.18, u + 0.18, 1.6, 2.0, 0, 0.02, 'f'); A.c[M['mural']][-1] = '#c8312b'
FN2 = Fr(A, FB[3], FB[0])                                  # N face (to Cabot's generators), plain
FN2.quad(M['paint'], 0, FN2.len, 0, FB_H)
ring(A, M['conc'], FB, FB_H, FB_H + 0.12, out=0.04, inn=0.3)
prism(A, M['roofd'], [tuple(p) for p in offset(FB, -0.3)], FB_H - 0.1, FB_H - 0.1, sides=False)
parapet_inner(A, M['paint'], FB, 0.3, FB_H - 0.1, FB_H)
# (the generator boxes in front of this block belong to cabot-center)

# ================================================================== LINK + STRIP ALONG CABOT (7.9 m)
prism(A, M['block'], LINK, 0, LINK_H, top=False)
prism(A, M['roofd'], LINK, LINK_H, LINK_H, sides=False)
ring(A, M['conc'], LINK, LINK_H, LINK_H + 0.1, out=0.03, inn=0.25)

# ================================================================== POOL HALL (15.3 m, light grey block)
FHN = Fr(A, HE, HN)       # N face (above the link): louvre band near the top on the east half (Commons 2008)
FHE = Fr(A, HS, HE)       # E face: above the 4 m east band
FHS = Fr(A, HW, HS)       # S face (garden side): no photo
FHW = Fr(A, HN, HW)       # W face above the link
for F_, y0 in ((FHN, LINK_H), (FHE, EB_H), (FHS, 0.0), (FHW, LINK_H)):
    if y0 == 0.0:
        F_.box(M['plinth'], 0, F_.len, 0, 0.6, 0, 0.05, 'uf')
        F_.quad(M['block'], 0, F_.len, 0.6, HALL_H)
    else:
        F_.quad(M['block'], 0, F_.len, y0, HALL_H)
    # block coursing read as faint horizontal reveals every 1.2 m (shallow grooves)
    for y in [y_ for y_ in (9.6, 10.8, 12.0, 13.2) if y_ > y0 + 0.5]:
        F_.box(M['plinth'], 0, F_.len, y - 0.02, y + 0.02, -0.01, 0.005, 'f')
for k in range(6):
    u = FHN.len * 0.08 + k * 4.2
    louvre(FHN, u, u + 3.0, 12.6, 14.4)
for k in range(3):
    u = 6.0 + k * 9.0
    louvre(FHE, u, u + 2.4, 11.8, 13.6)
# S face (inferred): a few louvres high up, two egress doors with lamps
for k in range(4):
    u = 8.0 + k * 14.0
    louvre(FHS, u, u + 2.4, 12.2, 14.0)
for u in (12.0, 44.0):
    FHS.quad(M['door'], u - 0.5, u + 0.5, 0.0, 2.3, 0.02)
    FHS.box(M['conc'], u - 0.6, u + 0.6, 2.3, 2.45, 0, 0.06, 'ufd')
    FHS.box(M['lamp'], u - 0.1, u + 0.1, 2.6, 2.65, 0, 0.16, 'd'); FHS.box(M['metal'], u - 0.12, u + 0.12, 2.65, 2.78, 0, 0.18, 'uflr')
ring(A, M['conc'], HALL, HALL_H, HALL_H + 0.15, out=0.04, inn=0.3)
prism(A, M['roofl'], [tuple(p) for p in offset(HALL, -0.3)], HALL_H - 0.1, HALL_H - 0.1, sides=False)
parapet_inner(A, M['block'], HALL, 0.3, HALL_H - 0.1, HALL_H)
# roof hatches / units (Esri reference)
for (x, z) in [(-10.0, 55.0), (2.0, 50.0), (-18.0, 76.0), (8.0, 66.0)]:
    wbox(A, M['metal'], x, z, 1.6, 1.6, HALL_H - 0.1, HALL_H + 0.6, rot=math.radians(28.3), faces='ubflr')

# ================================================================== EAST LOW BAND (4.0 m, inferred)
FEB = Fr(A, (29.6, 62.7), (13.5, 31.8))
FEB.box(M['plinth'], 0, FEB.len, 0, 0.6, 0, 0.05, 'uf')
FEB.quad(M['block'], 0, FEB.len, 0.6, EB_H)
FEB.quad(M['door'], FEB.len / 2 - 0.9, FEB.len / 2 + 0.9, 0, 2.4, 0.02)
FES = Fr(A, HS, (29.6, 62.7)); FES.quad(M['block'], 0, FES.len, 0, EB_H)
ring(A, M['conc'], EB, EB_H, EB_H + 0.1, out=0.03, inn=0.25)
prism(A, M['roofd'], EB, EB_H, EB_H, sides=False)

bkit.bake(A, SLUG, 'barletta_export')
bkit.save(OUT)
