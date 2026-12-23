"""327 Huntington Ave: Huntington (street) facade as real geometry, facade campaign 2026-12.
Headless, re-runnable from scratch (opens the JS-imported .blend of the campaign base commit, cuts the old front out,
rebuilds it, saves assets/blender/north/327-huntington.blend):
  blender -b --python research/buildings/327-huntington/facades.py
  blender -b assets/blender/north/327-huntington.blend --python tools/blender/blend2glb.py -- assets/glb/north/327-huntington.glb
Numbers: research/buildings/327-huntington/spec.md (rectified f3_0_29775189328752879; close-ups 40193735736939983,
1691706162633402). Light courts, party walls, rear, roof, light well stay as imported (no imagery)."""
import sys, os, math
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '303-307-huntington'))
import rowkit as K
from rowkit import Frame, Mat, Builder, wall, reveals, rusticated, dh_window, basement_window, door, strip, brackets_along

SLUG = '327-huntington'
path = K.open_pristine(SLUG)

brick = Mat('brick_orange_red', '#ad7356', 0.88, brick='#b9a594')
stone = Mat('paint_cream_rusticated', '#ddd4bd', 0.8)
groove = Mat('paint_cream_joint', '#a8a08a', 0.9)
trim = Mat('stone_trim_cream', '#e2dac6', 0.7)
cornice = Mat('sheetmetal_cornice_cream', '#d9cca8', 0.55, 0.1)
frame = Mat('paint_frame_white', '#e8e4da', 0.6)
glass = Mat('glass_window', '#5b6873', 0.1, 0.35)
glass_lit = Mat('glassLit_window', '#5e6870', 0.1, 0.35)
blind = Mat('fabric_blind_offwhite', '#d9d4c8', 0.9)
shopf = Mat('metal_storefront_dark', '#2b2724', 0.5, 0.4)
iron = Mat('iron_black', '#24221f', 0.6, 0.5, double=True)
doorm = Mat('wood_door_stained', '#4a2c1a', 0.6)
ac = Mat('metal_ac_unit', '#c9c6bd', 0.5, 0.2)
lampg = Mat('lamp_lantern', '#ffd9a0', 0.4, emit='#ffd9a0')
WK = K.Win(frame, glass, glass_lit, trim, ac=ac, seed=327, blind=blind, blind_frac=0.5)

F = Frame((81.1, -111.3), (100.9, -121.0))            # front, faces SSE (az 154)
L = F.len
H, DECK = 18.0, 17.7
PL, BASE, BELT = 0.2, 5.0, 5.3
SHOP, BAND = (0.2, 2.0), (2.0, 2.45)
F1, F1H = 2.85, 1.5
SILLS, WH = [5.7, 8.6, 11.5, 14.4], 1.65
COR, CROWN = 16.7, 18.4
P = 0.75
BAYS = [(0.75, 3.85), (6.35, 9.45), (13.15, 16.25), (18.5, 21.6)]
DOOR_U, AR, STEP_TOP, SPRING = 11.3, 1.1, 0.75, 2.9
WCUT = -0.95
AC = {(5.35, 1), (17.25, 3), ('B', 2), ('D', 1), (10.65, 2)}

removed = K.cut_old(SLUG, [(F, WCUT)])
print('cut faces', removed, 'hidden undersides', K.strip_hidden_old(SLUG))
B = Builder(SLUG)


def front_run(G, u0, u1, ops, top):
    wall(B, trim, G, u0, u1, 0, PL, ops, reveal=False)
    rusticated(B, stone, groove, G, u0, u1, PL, BAND[0], ops, course=0.5, groove=0.05, proj=0.04)
    wall(B, stone, G, u0, u1, BAND[0], BAND[1], ops, w=0.06, reveal=False)                  # plain sign fascia
    B.box(stone, G, u0, u1, BAND[0], BAND[1], 0.0, 0.06, 'd')
    rusticated(B, stone, groove, G, u0, u1, BAND[1] + 0.12, BASE, ops, course=0.5, groove=0.05, proj=0.04)
    wall(B, groove, G, u0, u1, BAND[1], BAND[1] + 0.12, ops, reveal=False)
    reveals(B, stone, G, ops, u0, u1, 0, BASE)
    wall(B, trim, G, u0, u1, BASE, BELT, ops, reveal=trim)
    wall(B, brick, G, u0, u1, BELT, top, ops, reveal=brick)
    if top > DECK: B.box(brick, G, u0, u1, DECK, top, -0.3, 0.0, 'b')


def shop(G, s0, s1, door_at=None):
    return K.storefront(B, G, s0, s1, SHOP[0], SHOP[1], glass_lit, shopf, shopf, depth=0.28, n=max(1, round((s1 - s0) / 1.1)),
                        door_at=door_at, door_w=0.9, transom_y=SHOP[1] - 0.42, riser=0.35)


# ------------------------------------------------------------------ flat runs
runs = [(0, BAYS[0][0])] + [(BAYS[i][1], BAYS[i + 1][0]) for i in range(3)] + [(BAYS[3][1], L)]
ops = []
for u in (5.35, 17.25):
    ops.append(dh_window(B, WK, F, u, F1, 0.95, F1H, lintel=None))
    for j, y in enumerate(SILLS):
        ops.append(dh_window(B, WK, F, u, y, 0.95, WH, lintel_h=0.22, ac=(u, j) in AC))
    ops.append(shop(F, u - 0.95, u + 0.95, door_at=u))
for u in (DOOR_U - 0.65, DOOR_U + 0.65):
    for j, y in enumerate(SILLS[1:]):
        ops.append(dh_window(B, WK, F, u, y, 0.95, WH, lintel_h=0.22, ac=(round(u, 2), j + 1) in AC))
F2Y = SILLS[0] + 0.1
ops.append(dh_window(B, WK, F, DOOR_U, F2Y, 1.9, 1.75, lights=2, sill=False, lintel=None))
ops.append({'u0': DOOR_U - AR, 'u1': DOOR_U + AR, 'y0': STEP_TOP, 'y1': SPRING + AR, 'depth': 0.8, 'noSill': True,
            'arch': (DOOR_U, SPRING, AR, AR)})
for u0, u1 in runs:
    front_run(F, u0, u1, ops, H)

# entrance: rusticated arch ring + keystone + cartouche, jamb blocks, recessed double door with side panels + fanlight
K.arch_ring(B, trim, F, DOOR_U, SPRING, AR, t=0.34, w0=0.0, w1=0.09, key=True)
B.box(trim, F, DOOR_U - 0.32, DOOR_U + 0.32, SPRING + AR + 0.45, SPRING + AR + 0.95, 0.04, 0.16, 'ftdlr')     # cartouche
B.box(cornice, F, DOOR_U - 0.2, DOOR_U + 0.2, SPRING + AR + 0.55, SPRING + AR + 0.85, 0.16, 0.2, 'ftdlr')
for s in (-1, 1):
    c = DOOR_U + s * (AR + 0.17)
    for k in range(4):                                                                    # block-and-start jamb
        y0 = STEP_TOP + (SPRING - STEP_TOP) * k / 4 + 0.02; y1 = STEP_TOP + (SPRING - STEP_TOP) * (k + 1) / 4 - 0.02
        ext = 0.2 if k % 2 == 0 else 0.13
        B.box(trim, F, c - ext, c + ext, y0, y1, 0.0, 0.1, 'ftdlr')
door(B, F, DOOR_U, STEP_TOP, 1.6, SPRING - STEP_TOP, doorm, doorm, glass, depth=0.8, leaves=2)
for a, c in ((DOOR_U - AR, DOOR_U - 0.8), (DOOR_U + 0.8, DOOR_U + AR)):
    B.rect(doorm, F, a, c, STEP_TOP, SPRING, -0.79)
B.box(doorm, F, DOOR_U - AR, DOOR_U + AR, SPRING - 0.1, SPRING, -0.8, -0.74, 'ftd')
K.fan(B, glass, F, DOOR_U, SPRING, AR, -0.8)
for k in range(1, 6):
    a = math.pi * k / 6
    B.quad(doorm, F, [(DOOR_U, SPRING, -0.78), (DOOR_U - math.cos(a) * AR, SPRING + math.sin(a) * AR, -0.78),
                      (DOOR_U - math.cos(a) * AR + 0.03, SPRING + math.sin(a) * AR, -0.78), (DOOR_U + 0.03, SPRING, -0.78)])
B.box(trim, F, DOOR_U - AR, DOOR_U + AR, 0, STEP_TOP, -0.8, 0.0, 't')
K.stoop(B, trim, F, DOOR_U, STEP_TOP, 2.4, 0.3, 4, cheek=trim, rail=iron)
for s in (-1, 1):
    K.lamp(B, iron, lampg, F, DOOR_U + s * (AR + 0.55), 2.45, w=0.08, s=0.8)

# F2 stone balustrade balcony on consoles + segmental hood with keystone over the paired window
K.stone_balcony(B, trim, F, 9.4, 13.2, 5.05, d=0.75, h=0.9, consoles=[(9.6, 9.9), (12.7, 13.0)])
K.arch_ring(B, trim, F, DOOR_U, F2Y + 1.75, 1.0, t=0.24, w0=0.0, w1=0.07, key=True, rise=0.38)
K.fan(B, trim, F, DOOR_U, F2Y + 1.75, 1.0, 0.012, rise=0.38)                              # hood tympanum (stone)
B.box(trim, F, DOOR_U - 1.12, DOOR_U + 1.12, F2Y + 1.75, F2Y + 1.87, 0.0, 0.1, 'ftdlr')


# flat-run bracketed cornice (cream sheet metal): frieze band, single brackets @0.62, bed mould, corona, cap
def flat_cornice(u0, u1):
    pts = [F.g(u0), F.g(u1)]
    y, h, pr = COR, 1.2, 0.7
    strip(B, cornice, pts, y - 0.45, y - 0.33, 0.08)
    strip(B, cornice, pts, y, y + h * 0.42, 0.1, caps=True)
    brackets_along(B, cornice, F, u0, u1, y - h * 0.25, y + h * 0.6, pr * 0.6, pitch=0.62, pair=0, w=0.14)
    strip(B, cornice, pts, y + h * 0.6, y + h * 0.7, pr * 0.6)
    strip(B, cornice, pts, y + h * 0.7, y + h * 0.92, pr)
    strip(B, trim, pts, y + h * 0.92, y + h, pr - 0.06)


for u0, u1 in runs:
    if u1 - u0 > 0.2: flat_cornice(u0, u1)

# ------------------------------------------------------------------ canted bays to bracketed crowns
for bi, (u0, u1) in enumerate(BAYS):
    pts = [F.g(u0, 0), F.g(u0 + P, P), F.g(u1 - P, P), F.g(u1, 0)]
    for k in range(3):
        G = Frame(pts[k], pts[k + 1])
        m, front = G.len / 2, k == 1
        w = 1.0 if front else 0.55
        bops = [shop(G, m - 0.62, m + 0.62)] if front else [basement_window(B, WK, G, m, 0.6, 0.45, 1.1, depth=0.25)]
        bops.append(dh_window(B, WK, G, m, F1, w, F1H, lintel=None))
        for j, y in enumerate(SILLS):
            bops.append(dh_window(B, WK, G, m, y, w, WH, lintel_h=0.22, ac=front and ('ABCD'[bi], j) in AC))
        front_run(G, 0, G.len, bops, CROWN - 1.5)
    y, h, pr = CROWN - 1.5, 1.5, 0.62
    strip(B, cornice, pts, y, y + h * 0.42, 0.1, d_in=-0.02)
    for k in range(3):
        G = Frame(pts[k], pts[k + 1])
        n = max(2, round(G.len / 0.55))
        brackets_along(B, cornice, G, 0, G.len, y - h * 0.28, y + h * 0.6, pr * 0.55, pitch=G.len / n, pair=0, w=0.14)
    strip(B, cornice, pts, y + h * 0.6, y + h * 0.7, pr * 0.6, d_in=-0.02)
    strip(B, cornice, pts, y + h * 0.7, y + h * 0.92, pr, d_in=-0.02)
    strip(B, trim, pts, y + h * 0.92, y + h, pr - 0.06, d_in=-0.02)
    top = K.offset_poly(pts, 0.55)
    B.face(cornice, [K.blend_pt(x, z, CROWN) for x, z in top + [F.g(u1, -0.3), F.g(u0, -0.3)]], K.Vector((0, 0, 1)))
    B.box(brick, F, u0, u1, DECK, CROWN, -0.3, 0.0, 'b')

FP = [F.g(0)]
for u0, u1 in BAYS:
    FP += [F.g(u0), F.g(u0 + P, P), F.g(u1 - P, P), F.g(u1)]
FP.append(F.g(L))
strip(B, trim, FP, PL - 0.06, PL, 0.06)
strip(B, trim, FP, BAND[1], BAND[1] + 0.12, 0.12)          # sign-band cap
strip(B, trim, FP, BASE, BELT, 0.12)                       # belt course
for u0, u1 in runs:                                         # frieze band below the flat cornices
    pass

# ------------------------------------------------------------------ fire escapes (black iron) F2..F5, recess stairs, drop ladders
WF, Y = P + 0.6, [5.25, 8.15, 11.05, 13.95]


def prof(u):
    for b0, b1 in BAYS:
        if b0 < u < b1: return min(P, u - b0, b1 - u)
    return 0.0


def fe_platform(s0, s1, y):
    us = [s0] + [u for b in BAYS for u in (b[0], b[0] + P, b[1] - P, b[1]) if s0 < u < s1] + [s1]
    ring = [(s0, WF), (s1, WF)] + [(u, prof(u) + 0.02) for u in reversed(us)]
    B.face(iron, [F.p(u, y, w) for u, w in ring], F.nrm((0, 1, 0)))
    B.face(iron, [F.p(u, y - 0.05, w) for u, w in ring], F.nrm((0, -1, 0)))
    B.box(iron, F, s0, s1, y - 0.12, y, WF - 0.04, WF, 'fbtd')
    K.railing(B, iron, F, s0, s1, y, 0.95, w=WF - 0.02, step=0.15)
    for s, sg in ((s0, -1), (s1, 1)):
        w0 = prof(s)
        G = Frame(F.g(s, w0), F.g(s, WF)) if sg > 0 else Frame(F.g(s, WF), F.g(s, w0))
        K.railing(B, iron, G, 0, G.len, y, 0.95, step=0.15)
    u = s0 + 0.4
    while u < s1:                                                     # diagonal brackets to the wall
        w0 = prof(u)
        B.quad(iron, F, [(u, y - 0.6, w0), (u, y - 0.05, WF - 0.1), (u, y - 0.1, WF - 0.1), (u, y - 0.65, w0)], (1, 0, 0))
        B.quad(iron, F, [(u, y - 0.6, w0), (u, y - 0.05, WF - 0.1), (u, y - 0.1, WF - 0.1), (u, y - 0.65, w0)], (-1, 0, 0))
        u += 1.6


def fe_stair(ua, ya, ub, yb, w):
    for ww in (w - 0.3, w + 0.3):
        for dn in ((0, 0, 1), (0, 0, -1)):
            B.quad(iron, F, [(ua, ya, ww), (ub, yb, ww), (ub, yb + 0.12, ww), (ua, ya + 0.12, ww)], dn)
            B.quad(iron, F, [(ua, ya + 0.9, ww), (ub, yb + 0.9, ww), (ub, yb + 0.94, ww), (ua, ya + 0.94, ww)], dn)
    n = round((yb - ya) / 0.21)
    for i in range(1, n):
        t = i / n; u = ua + (ub - ua) * t; y = ya + (yb - ya) * t
        s = 0.2 if ub > ua else -0.2
        B.box(iron, F, min(u, u + s), max(u, u + s), y - 0.03, y, w - 0.3, w + 0.3, 'td')


spans = [[(0.1, 9.0), (13.7, 20.8)], [(0.1, 20.8)], [(0.1, 18.9)], [(0.1, 18.9)]]
for i, ss in enumerate(spans):
    for s0, s1 in ss:
        fe_platform(s0, s1, Y[i])
for i in range(3):
    d = -1 if i % 2 else 1
    for r0, r1 in ((BAYS[0][1], BAYS[1][0]), (BAYS[2][1], BAYS[3][0])):
        a, c = (r0 + 0.15, r1 - 0.15) if d > 0 else (r1 - 0.15, r0 + 0.15)
        fe_stair(a, Y[i], c, Y[i + 1], 0.75)
for u in (4.3, 16.7):                                                  # stowed drop ladders under F2
    for s in (-0.22, 0.22):
        B.box(iron, F, u + s - 0.02, u + s + 0.02, 2.75, Y[0] - 0.1, WF - 0.35, WF - 0.31, 'flrb')
    yy = 2.9
    while yy < Y[0] - 0.15:
        B.box(iron, F, u - 0.22, u + 0.22, yy, yy + 0.03, WF - 0.35, WF - 0.31, 'ftb')
        yy += 0.3

# ------------------------------------------------------------------ deck strip + party stubs in the cut zone
ring = [(77.2, -118.7), (81.1, -111.3), (100.9, -121.0), (96.6, -129.2)]
deck = K.clip_half(K.clip_half(ring, F, WCUT), F, -0.3, keep_front=False)
B.face(Mat('roof_tar_dark', '#454543', 0.95), [K.blend_pt(x, z, DECK) for x, z in deck], K.Vector((0, 0, 1)))
K.side_stubs(B, brick, ring, F, WCUT, H, inset=0.08, skip=lambda a, b: abs(a[0] - 81.1) < 0.1 and abs(b[0] - 100.9) < 0.1)

B.flush()
K.report(SLUG)
K.save(path)
