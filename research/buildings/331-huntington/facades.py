"""331 Huntington Ave: Huntington (street) facade as real geometry, facade campaign 2026-12.
Headless, re-runnable from scratch (opens the JS-imported .blend of the campaign base commit, cuts the old front out,
rebuilds it, saves assets/blender/north/331-huntington.blend):
  blender -b --python research/buildings/331-huntington/facades.py
  blender -b assets/blender/north/331-huntington.blend --python tools/blender/blend2glb.py -- assets/glb/north/331-huntington.glb
Numbers: research/buildings/331-huntington/spec.md (rectified f2_0_1133122639361141, close-up 1693092152394105).
Round-3 correction from 1693092152394105: the WHOLE front is channel-jointed cream stone (not only the base).
Doorway: round arch (frontal 1133122639361141) between the two columns carrying the F2 balcony."""
import sys, os, math
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '303-307-huntington'))
import rowkit as K
from rowkit import Frame, Mat, Builder, wall, reveals, rusticated, dh_window, basement_window, door, strip, brackets_along

SLUG = '331-huntington'
path = K.open_pristine(SLUG)

stone = Mat('stone_cream_rusticated', '#d5ccb6', 0.8)
groove = Mat('stone_cream_joint', '#a59c87', 0.9)
trim = Mat('stone_trim_cream', '#ddd5c2', 0.7)
cornice = Mat('sheetmetal_cornice_cream', '#dcd2b8', 0.55, 0.1)
frame = Mat('paint_frame_white', '#e8e4da', 0.6)
glass = Mat('glass_window', '#5b6873', 0.1, 0.35)
glass_lit = Mat('glassLit_window', '#5e6870', 0.1, 0.35)
blind = Mat('fabric_blind_offwhite', '#d9d4c8', 0.9)
shopf = Mat('metal_storefront_dark', '#2b2724', 0.5, 0.4)
iron = Mat('iron_black', '#24221f', 0.6, 0.5, double=True)
doorm = Mat('wood_door_oak_dark', '#3a2416', 0.6)
ac = Mat('metal_ac_unit', '#c9c6bd', 0.5, 0.2)
lampg = Mat('lamp_lantern', '#ffd9a0', 0.4, emit='#ffd9a0')
WK = K.Win(frame, glass, glass_lit, trim, ac=ac, seed=331, blind=blind, blind_frac=0.5)

F = Frame((67.5, -104.4), (81.1, -111.3))             # front, faces SSE (az 153)
L = F.len
H, DECK = 18.0, 17.7
PL, BASE = 0.2, 5.3
F1S, F1H, SILLS, WH = 2.6, 1.85, [5.7, 8.6, 11.5, 14.4], 1.65
COR, LIP, BAY_LIP, CROWN = 16.75, 17.75, 18.1, 18.35
BAYS, P = [(0.35, 4.95), (10.6, 15.2)], 0.9
DOOR_U, DW, STEP_TOP, SPRING = 8.15, 2.7, 0.72, 2.9
AR = DW / 2
WCUT = -0.95
AC = {(0, 2, 'F1'), (0, 1, 1), (1, 1, 2), (1, 2, 0), ('c', 2)}     # (bay, facet, floor) seen in the photos

removed = K.cut_old(SLUG, [(F, WCUT)])
print('cut faces', removed, 'hidden undersides', K.strip_hidden_old(SLUG))
B = Builder(SLUG)


def front_run(G, u0, u1, ops, top):
    wall(B, trim, G, u0, u1, 0, PL, ops, reveal=False)
    rusticated(B, stone, groove, G, u0, u1, PL, top, ops, course=0.51, groove=0.045, proj=0.035)
    reveals(B, stone, G, ops, u0, u1, 0, top)
    if top > DECK: B.box(stone, G, u0, u1, DECK, top, -0.3, 0.0, 'b')


runs = [(0, BAYS[0][0]), (BAYS[0][1], BAYS[1][0]), (BAYS[1][1], L)]
ops = []
for u in (DOOR_U - 1.1, DOOR_U, DOOR_U + 1.1):
    ops.append(dh_window(B, WK, F, u, SILLS[0], 0.65, 1.55, lintel=None, sill=False))
for u in (DOOR_U - 0.85, DOOR_U + 0.85):
    for j, y in enumerate(SILLS[1:]):
        ops.append(dh_window(B, WK, F, u, y, 0.95, WH, lintel_h=0.22, ac=u > DOOR_U and j == 1))
for u in (5.55, 10.2):
    ops.append(basement_window(B, WK, F, u, 0.35, 0.55, 0.75, grille=iron))
ops.append({'u0': DOOR_U - AR, 'u1': DOOR_U + AR, 'y0': STEP_TOP, 'y1': SPRING + AR, 'depth': 0.8, 'noSill': True,
            'arch': (DOOR_U, SPRING, AR, AR)})
for u0, u1 in runs:
    front_run(F, u0, u1, ops, H)

# doorway: moulded arch ring + keystone, recessed panelled double door + side panels + fanlight, stoop, columns, lamps
K.arch_ring(B, trim, F, DOOR_U, SPRING, AR, t=0.32, w0=0.0, w1=0.07, key=True)
door(B, F, DOOR_U, STEP_TOP, 1.7, SPRING - STEP_TOP, doorm, doorm, glass, depth=0.8, leaves=2)
for a, c in ((DOOR_U - AR, DOOR_U - 0.85), (DOOR_U + 0.85, DOOR_U + AR)):
    B.rect(doorm, F, a, c, STEP_TOP, SPRING, -0.79)
B.box(doorm, F, DOOR_U - AR, DOOR_U + AR, SPRING - 0.08, SPRING, -0.8, -0.74, 'ftd')
K.fan(B, glass, F, DOOR_U, SPRING, AR, -0.8)
for k in range(1, 6):
    a = math.pi * k / 6
    B.quad(doorm, F, [(DOOR_U, SPRING, -0.78), (DOOR_U - math.cos(a) * AR, SPRING + math.sin(a) * AR, -0.78),
                      (DOOR_U - math.cos(a) * AR + 0.03, SPRING + math.sin(a) * AR, -0.78), (DOOR_U + 0.03, SPRING, -0.78)])
B.box(trim, F, DOOR_U - DW / 2, DOOR_U + DW / 2, 0, STEP_TOP, -0.8, 0.0, 't')
K.stoop(B, trim, F, DOOR_U, STEP_TOP, 2.7, 0.35, 4, rail=iron)
for s in (-1, 1):
    uc = DOOR_U + s * 1.8
    B.box(stone, F, uc - 0.3, uc + 0.3, 0, STEP_TOP + 0.5, 0.0, 0.62, 'ftlr')            # pedestal
    K.column(B, stone, F, uc, 0.31, STEP_TOP + 0.5, 4.45, r=0.2)
    K.lamp(B, iron, lampg, F, DOOR_U + s * (AR + 0.12), 2.5, w=0.08, s=0.8)
B.box(trim, F, DOOR_U - 2.25, DOOR_U + 2.25, 4.45, 4.85, 0.0, 0.72, 'ftdlr')              # entablature on the columns
K.stone_balcony(B, stone, F, DOOR_U - 2.35, DOOR_U + 2.35, 5.05, d=0.78, h=0.9)
K.stone_balcony(B, stone, F, DOOR_U - 2.15, DOOR_U + 2.15, SILLS[1] - 0.1, d=0.7, h=0.9,
                consoles=[(DOOR_U - 1.85, DOOR_U - 1.6), (DOOR_U - 0.13, DOOR_U + 0.13), (DOOR_U + 1.6, DOOR_U + 1.85)])
K.stone_balcony(B, stone, F, DOOR_U - 1.75, DOOR_U + 1.75, SILLS[3] - 0.1, d=0.65, h=0.9,
                consoles=[(DOOR_U - 1.45, DOOR_U - 1.2), (DOOR_U + 1.2, DOOR_U + 1.45)])


def cornice_run(pts, yb, yl, caps=True):
    strip(B, cornice, pts, yb, yb + 0.16, 0.12, caps=caps)
    strip(B, cornice, pts, yb + 0.16, yl - 0.2, 0.03, caps=caps)
    strip(B, cornice, pts, yl - 0.2, yl, 0.32, caps=caps)
    strip(B, cornice, pts, yl, yl + 0.25, 0.82, caps=caps)
    strip(B, cornice, pts, yl + 0.25, yl + 0.29, 0.86, caps=caps)


for u0, u1 in runs:
    a, c = max(0, u0 - 0.3), min(L, u1 + 0.3)
    cornice_run([F.g(a), F.g(c)], COR, LIP)
    if c - a > 1.2:
        brackets_along(B, cornice, F, a + 0.3, c - 0.3, COR + 0.2, LIP - 0.2, 0.62, pitch=1.05, pair=0.24, w=0.1)

for bi, (u0, u1) in enumerate(BAYS):
    pts = [F.g(u0, 0), F.g(u0 + P, P), F.g(u1 - P, P), F.g(u1, 0)]
    for k in range(3):
        G = Frame(pts[k], pts[k + 1])
        m, front = G.len / 2, k == 1
        w = 1.1 if front else 0.6
        if front:
            bops = [K.storefront(B, G, m - 1.0, m + 1.0, PL, 1.55, glass_lit, shopf, shopf, depth=0.25, n=2, transom_y=1.2, riser=0.1)]
        else:
            bops = [basement_window(B, WK, G, m, 0.4, w - 0.1, 0.75, grille=iron)]
        bops.append(dh_window(B, WK, G, m, F1S, w, F1H, lintel=None, ac=(bi, k, 'F1') in AC))
        for j, y in enumerate(SILLS):
            bops.append(dh_window(B, WK, G, m, y, w, WH, lintel_h=0.22, ac=(bi, k, j) in AC))
        front_run(G, 0, G.len, bops, CROWN)
        if front and bi == 0: K.iron_balcony(B, iron, G, m - 0.8, m + 0.8, SILLS[2] - 0.05, d=0.55)
        if front and bi == 1:
            for y in SILLS[:3]: K.iron_balcony(B, iron, G, m - 0.8, m + 0.8, y - 0.05, d=0.55)
    cornice_run(pts, COR, BAY_LIP)
    for k, n in zip(range(3), (1, 3, 1)):
        G = Frame(pts[k], pts[k + 1])
        brackets_along(B, cornice, G, 0, G.len, COR + 0.2, BAY_LIP - 0.2, 0.62, pitch=G.len / n, pair=0.24, w=0.1)
    B.face(cornice, [K.blend_pt(x, z, CROWN) for x, z in pts], K.Vector((0, 0, 1)))
    B.box(stone, F, u0, u1, H - 0.3, CROWN, -0.3, 0.0, 'b')

FP = [F.g(0)]
for u0, u1 in BAYS:
    FP += [F.g(u0), F.g(u0 + P, P), F.g(u1 - P, P), F.g(u1)]
FP.append(F.g(L))
strip(B, trim, FP, PL - 0.06, PL, 0.06)
strip(B, trim, FP, 1.62, 1.78, 0.08)          # sign-band cap over the basement shops
strip(B, trim, FP, BASE, BASE + 0.3, 0.1)     # belt course

# E-bay fire escape: landings F2..F5 at the centre / E-bay junction, steep stairs, stowed drop ladder
u0f, u1f, dfe = BAYS[1][0] - 0.05, BAYS[1][0] + 1.55, 1.5
Ys = [y - 0.75 for y in SILLS]
for i, y in enumerate(Ys):
    K.iron_balcony(B, iron, F, u0f, u1f, y, d=dfe)
    if i:
        ya, yb = Ys[i - 1], y
        n = 12
        for k in range(n):
            t0 = k / n
            uu = u0f + 0.2 + (u1f - u0f - 0.4) * (t0 if i % 2 else 1 - t0)
            yy = ya + (yb - ya) * (k + 1) / n
            B.box(iron, F, uu - 0.1, uu + 0.1, yy - 0.03, yy, dfe - 0.75, dfe - 0.15, 'td')
for s in (-0.22, 0.22):
    B.box(iron, F, u0f + 0.6 + s - 0.02, u0f + 0.6 + s + 0.02, 2.3, Ys[0] - 0.1, dfe - 0.3, dfe - 0.26, 'flrb')

ring = [(63.0, -112.7), (67.5, -104.4), (81.1, -111.3), (77.2, -118.7)]
deck = K.clip_half(K.clip_half(ring, F, WCUT), F, -0.3, keep_front=False)
B.face(Mat('roof_tar_dark', '#4a4b4a', 0.95), [K.blend_pt(x, z, DECK) for x, z in deck], K.Vector((0, 0, 1)))
K.side_stubs(B, stone, ring, F, WCUT, H, inset=0.08, skip=lambda a, b: abs(a[0] - 67.5) < 0.1 and abs(b[0] - 81.1) < 0.1)

B.flush()
K.report(SLUG)
K.save(path)
