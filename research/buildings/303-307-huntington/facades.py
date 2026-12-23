"""303-307 Huntington Ave: Huntington (street) facade as real geometry, facade campaign 2026-12.
Headless, re-runnable from scratch (opens the JS-imported .blend of the campaign base commit, cuts the old front out,
rebuilds it, saves assets/blender/north/303-307-huntington.blend):
  blender -b --python research/buildings/303-307-huntington/facades.py
  blender -b assets/blender/north/303-307-huntington.blend --python tools/blender/blend2glb.py -- assets/glb/north/303-307-huntington.glb
Numbers: research/buildings/303-307-huntington/spec.md (refit front frame; rectified f2_0_2052587165306494 /
1018165931336109, close-ups 1583391730258030, 1671881564731355). Light wells, rear, party walls, roof stay as imported."""
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import rowkit as K
from rowkit import Frame, Mat, Builder, wall, reveals, dh_window, door, strip

SLUG = '303-307-huntington'
path = K.open_pristine(SLUG)

brick = Mat('brick_purple_red', '#7e473b', 0.88, brick='#7a6a62')
stone = Mat('stone_buff', '#c6b7a0', 0.75)
stonedk = Mat('stone_buff_plinth', '#b4a58f', 0.8)
frame = Mat('paint_frame_white', '#ece9e0', 0.6)
glass = Mat('glass_window', '#5b6873', 0.1, 0.35)
glass_lit = Mat('glassLit_window', '#5e6870', 0.1, 0.35)
blind = Mat('fabric_blind_offwhite', '#d9d4c8', 0.9)
doorm = Mat('wood_door_dark', '#3e2a1e', 0.6)
shopf = Mat('metal_storefront_dark', '#2b2724', 0.5, 0.4)
iron = Mat('iron_black', '#24221f', 0.6, 0.5, double=True)
ac = Mat('metal_ac_unit', '#c9c6bd', 0.5, 0.2)
lampg = Mat('lamp_lantern', '#ffd9a0', 0.4, emit='#ffd9a0')
roofm = Mat('roof_tar_dark', '#3f3e3b', 0.95)
WK = K.Win(frame, glass, glass_lit, stone, ac=ac, seed=303, blind=blind, blind_frac=0.45)

A0, T, N = (152.7, -150.2), (0.872, -0.490), (0.490, 0.872)
UV = lambda u, v: (A0[0] + T[0] * u + N[0] * v, A0[1] + T[1] * u + N[1] * v)
F = Frame(A0, UV(1, 0))
W1, VC, E0, E1, EP, EC = 5.43, 1.56, 12.0, 15.15, 0.85, 0.6
PL, GF, BELT = 0.4, 4.9, 5.3
SILLS, WH = [5.75, 8.75, 11.75, 14.75], 1.75
FRZ, LIP, PAR, PARC, DECK = 16.75, 17.4, 18.5, 19.0, 18.2
AC = {('w1', 1), ('w1', 2), ('w2', 0), ('w2', 1), ('c2', 0), ('c1', 2), ('ef', 1)}
WCUT = -0.8

FP = [UV(u, v) for u, v in ((0, 0), (W1, 0), (W1, VC), (E0, VC), (E0 + EC, VC + EP), (E1 - EC, VC + EP), (E1, VC))]
Fw, Fs, Fc = Frame(FP[0], FP[1]), Frame(FP[1], FP[2]), Frame(FP[2], FP[3])
Fe = [Frame(FP[3], FP[4]), Frame(FP[4], FP[5]), Frame(FP[5], FP[6])]

removed = K.cut_old(SLUG, [(F, WCUT)])
print('cut faces', removed, 'hidden undersides', K.strip_hidden_old(SLUG))
B = Builder(SLUG)


def surround(G, u, y, w, h=WH):
    """block-and-start stone window surround: flat lintel, sill, alternating long/short jamb blocks"""
    a, b = u - w / 2, u + w / 2
    B.box(stone, G, a - 0.16, b + 0.16, y + h, y + h + 0.3, -0.01, 0.06, 'ftlr')
    B.box(stone, G, a - 0.12, b + 0.12, y - 0.12, y, -0.01, 0.09, 'ftdlr')
    for i in range(4):
        y0, y1 = y + h * i / 4 + 0.02, y + h * (i + 1) / 4 - 0.02
        ext = 0.14 if i % 2 else 0.26
        B.box(stone, G, a - ext, a, y0, y1, -0.01, 0.035, 'ftdl')
        B.box(stone, G, b, b + ext, y0, y1, -0.01, 0.035, 'ftdr')


def win(G, u, y, w, key=None, j=None):
    lights = 2 if w > 1.2 else 1
    o = dh_window(B, WK, G, u, y, w, WH, sill=False, lintel=None, ac=(key, j) in AC, lights=lights)
    surround(G, u, y, w)
    return o


def pier(G, u0, u1, y0, y1):
    """cream stone pier with long-and-short purple brick blocks set in it (alternating left / right)"""
    B.box(stone, G, u0, u1, y0, y1, -0.01, 0.05, 'flr')
    wd, y, k = u1 - u0, y0 + 0.12, 0
    while y < y1 - 0.4:
        a, b = (u0 + 0.08, u0 + wd * 0.65) if k % 2 == 0 else (u0 + wd * 0.35, u1 - 0.08)
        B.rect(brick, G, a, b, y, y + 0.3, 0.052)
        y += 0.5; k += 1


def run(G, ops, top):
    wall(B, stonedk, G, 0, G.len, 0, PL, ops, reveal=False)
    wall(B, brick, G, 0, G.len, PL, top, ops, reveal=stone)
    reveals(B, stonedk, G, ops, 0, G.len, 0, PL)
    B.box(brick, G, 0, G.len, DECK, top, -0.3, 0.0, 'b')


def storefront(G, s0, s1):
    o = K.storefront(B, G, s0, s1, PL, 4.0, glass_lit, shopf, shopf, depth=0.3, n=max(1, round((s1 - s0) / 1.2)),
                     door_at=(s0 + s1) / 2, door_w=1.0, transom_y=3.1, riser=0.45)
    B.box(stone, G, s0, s1, 4.0, GF, -0.01, 0.05, 'ftd')                  # blank stone sign band
    return o


def hooded_door(G, u, w=1.0, h=2.5):
    """stone doorway with an elliptical arched hood on consoles and a carved panel above"""
    o = door(B, G, u, PL - 0.25, w, h + 0.25, doorm, doorm, glass, depth=0.35, leaves=1, transom=0.45)
    for s in (-1, 1):
        B.box(stone, G, min(u + s * w / 2, u + s * (w / 2 + 0.28)), max(u + s * w / 2, u + s * (w / 2 + 0.28)), 0, PL + h, -0.01, 0.12, 'ftlr')
    y, r, seg = PL + h, w / 2 + 0.5, 8
    for k in range(seg):
        a0, a1 = math.pi * (0.15 + 0.7 * k / seg), math.pi * (0.15 + 0.7 * (k + 1) / seg)
        ua, ub = u - math.cos(a0) * r, u - math.cos(a1) * r
        ya, yb = y + math.sin(a0) * 0.45, y + math.sin(a1) * 0.45
        B.box(stone, G, min(ua, ub), max(ua, ub), min(ya, yb), max(ya, yb) + 0.22, -0.01, 0.32, 'ftdlr')
    for s in (-1, 1):
        B.box(stone, G, u + s * r - 0.14, u + s * r + 0.14, y - 0.55, y + 0.25, -0.01, 0.3, 'fdlr')
    B.box(stone, G, u - 0.75, u + 0.75, y + 0.75, y + 1.45, -0.01, 0.06, 'ftlr')
    B.box(stone, G, u - 0.25, u + 0.25, y + 0.85, y + 1.35, 0.06, 0.1, 'ftdlr')
    return o


# ------------------------------------------------------------------ W section: single + pair, hooded door, arched main entrance
ops = []
for j, y in enumerate(SILLS):
    ops.append(win(Fw, 1.4, y, 0.95, 'w1', j))
    ops.append(win(Fw, 3.9, y, 1.75, 'w2', j))
ops.append(hooded_door(Fw, 1.4))
u, R, SP = 3.9, 0.78, 3.0
ops.append({'u0': u - R, 'u1': u + R, 'y0': 0.15, 'y1': SP + R, 'depth': 0.7, 'noSill': True, 'arch': (u, SP, R, R)})
run(Fw, ops, PAR)
K.arch_ring(B, stone, Fw, u, SP, R, t=0.3, w0=0.0, w1=0.06, key=True)
door(B, Fw, u, 0.15, 1.4, SP - 0.15, doorm, doorm, glass, depth=0.7, leaves=2)
B.rect(doorm, Fw, u - R, u - 0.7, 0.15, SP, -0.69); B.rect(doorm, Fw, u + 0.7, u + R, 0.15, SP, -0.69)
K.fan(B, glass, Fw, u, SP, R, -0.7)
for s in (-1, 1):
    B.box(stone, Fw, u + s * R - 0.15, u + s * R + 0.15, 0, SP, -0.01, 0.08, 'flr')
for k in range(11):                                                    # garland swag between two rosettes + drops
    t0 = k / 10; uu = u - 1.05 + 2.1 * t0; yy = SP + R + 0.75 - 0.35 * math.sin(math.pi * t0)
    B.box(stone, Fw, uu - 0.12, uu + 0.12, yy - 0.09, yy + 0.09, 0.02, 0.15, 'ftdlr')
for s in (-1, 1):
    B.box(stone, Fw, u + s * 1.1 - 0.12, u + s * 1.1 + 0.12, SP + R + 0.55, SP + R + 0.95, 0.02, 0.17, 'ftdlr')
    B.box(stone, Fw, u + s * 1.1 - 0.06, u + s * 1.1 + 0.06, SP + R + 0.1, SP + R + 0.55, 0.02, 0.12, 'fdlr')
K.lamp(B, iron, lampg, Fw, u + 1.05, 2.4, w=0.05, s=0.75)
for a, c in ((0, 0.5), (2.3, 2.8), (W1 - 0.42, W1)):
    pier(Fw, a, c, BELT, FRZ)
for a, c in ((0, 0.5), (W1 - 0.42, W1)):
    pier(Fw, a, c, PL, GF)
K.railing(B, iron, Fw, 0.25, u - 0.95, 0.15, 1.0, w=1.2, step=0.13, returns=1.2)        # areaway railing
K.railing(B, iron, Fw, u + 0.95, W1 - 0.05, 0.15, 1.0, w=1.2, step=0.13, returns=1.2)
for a, c in ((0.25, u - 0.95), (u + 0.95, W1 - 0.05)):
    B.quad(Mat('concrete_areaway_dark', '#2c2a27', 0.95), Fw, [(a, 0.156, 0), (c, 0.156, 0), (c, 0.156, 1.18), (a, 0.156, 1.18)], (0, 1, 0))
B.box(stonedk, Fw, u - 0.95, u + 0.95, 0.15, 0.3, 0.0, 0.45, 'ftlr')                       # entrance step
B.box(stonedk, Fw, u - R, u + R, 0, 0.15, -0.7, 0.0, 't')

# central bay W side face: narrow windows, blind stone panels in the shop storey
ops, m = [], Fs.len / 2
for y in SILLS:
    ops.append(win(Fs, m, y, 0.5))
run(Fs, ops, PAR)
B.box(stone, Fs, m - 0.4, m + 0.4, 1.0, 2.3, -0.01, 0.06, 'ftdlr')
B.box(stone, Fs, m - 0.4, m + 0.4, 2.8, 4.2, -0.01, 0.06, 'ftdlr')
pier(Fs, Fs.len - 0.25, Fs.len, PL, FRZ)

# central bay front: two pairs over a storefront shell
ops = []
for j, y in enumerate(SILLS):
    ops.append(win(Fc, 1.78, y, 1.75, 'c1', j))
    ops.append(win(Fc, 4.79, y, 1.75, 'c2', j))
ops.append(storefront(Fc, 0.55, Fc.len - 0.55))
run(Fc, ops, PARC)
for a, c in ((0, 0.55), (3.0, 3.55), (Fc.len - 0.55, Fc.len)):
    pier(Fc, a, c, BELT, FRZ)
for a, c in ((0, 0.55), (Fc.len - 0.55, Fc.len)):
    pier(Fc, a, c, PL, GF)

# E canted bay: single windows on every facet, hooded doorway on the front facet
for k, G in enumerate(Fe):
    ops, m, front = [], G.len / 2, k == 1
    for j, y in enumerate(SILLS):
        ops.append(win(G, m, y, 0.95 if front else 0.5, 'ef' if front else None, j))
    if front: ops.append(hooded_door(G, m, w=0.95))
    run(G, ops, PAR)
    pier(G, 0, 0.2, PL, FRZ); pier(G, G.len - 0.2, G.len, PL, FRZ)

# continuous courses: plinth cap, shop cornice / belt, stone frieze with modillions under a corona, parapet copings
strip(B, stone, FP, PL - 0.06, PL, 0.1)
strip(B, stone, FP, GF, BELT, 0.16)
strip(B, stone, FP, FRZ, FRZ + 0.14, 0.1)
strip(B, stone, FP, FRZ + 0.14, LIP - 0.12, 0.04)
strip(B, stone, FP, LIP - 0.12, LIP, 0.22)
strip(B, stone, FP, LIP, LIP + 0.2, 0.5)
strip(B, stone, FP, LIP + 0.2, LIP + 0.25, 0.54)
for i in range(len(FP) - 1):
    G = Frame(FP[i], FP[i + 1])
    K.modillions_along(B, stone, G, 0, G.len, LIP - 0.42, LIP - 0.12, 0.4, pitch=0.55, w=0.14)
strip(B, stone, FP[:3], PAR, PAR + 0.12, 0.06, d_in=-0.3)
strip(B, stone, FP[3:], PAR, PAR + 0.12, 0.06, d_in=-0.3)
strip(B, stone, FP[2:4], PARC, PARC + 0.12, 0.06, d_in=-0.3)
B.box(stone, Fc, 2.2, 4.35, PAR + 0.05, PARC - 0.1, -0.01, 0.05, 'ftlr')            # raised panel in the crown
B.box(brick, Fc, 0, 0.3, PAR + 0.12, PARC, -0.3, 0.0, 'l')
B.box(brick, Fc, Fc.len - 0.3, Fc.len, PAR + 0.12, PARC, -0.3, 0.0, 'r')

# deck strip in the cut zone + party stubs (W: 309-311, E: corner building)
deck = FP + [UV(E1, WCUT), UV(0, WCUT)]
B.face(roofm, [K.blend_pt(x, z, DECK) for x, z in deck], K.Vector((0, 0, 1)))
for a, b in ((UV(0, WCUT), UV(0, 0)), (UV(E1, VC), UV(E1, WCUT))):
    G = Frame(a, b)
    B.rect(brick, G, 0, G.len, 0, PAR, -0.08)

B.flush()
K.report(SLUG)
K.save(path)
