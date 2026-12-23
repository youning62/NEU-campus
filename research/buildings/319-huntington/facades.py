"""319 Huntington Ave: Huntington (street) facade as real geometry, facade campaign 2026-12.
Headless, re-runnable from scratch (opens the JS-imported .blend of the campaign base commit, cuts the old front out,
rebuilds it, saves assets/blender/north/319-huntington.blend):
  blender -b --python research/buildings/319-huntington/facades.py
  blender -b assets/blender/north/319-huntington.blend --python tools/blender/blend2glb.py -- assets/glb/north/319-huntington.glb
Numbers: research/buildings/319-huntington/spec.md (rectified f1_0_1449383233972390, close-ups 4764213710535015 /
1002319069038798). The light courts, party walls, rear and roof stay as imported (no imagery)."""
import sys, os, math
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '303-307-huntington'))
import rowkit as K
from rowkit import Frame, Mat, Builder, wall, reveals, rusticated, dh_window, basement_window, door, strip, brackets_along

SLUG = '319-huntington'
path = K.open_pristine(SLUG)

# ------------------------------------------------------------------ materials (colours: spec.md, shade-corrected)
brick = Mat('brick_buff', '#d8c9aa', 0.88, brick='#cdc3ae')
stone = Mat('stone_cream_rusticated', '#dcd2ba', 0.8)
groove = Mat('stone_cream_joint', '#a99f88', 0.9)
trim = Mat('stone_trim_cream', '#e3dac5', 0.7)
cornice = Mat('sheetmetal_cornice_redbrown', '#94503f', 0.55, 0.15)
frame = Mat('paint_frame_darkbrown', '#3a2e26', 0.6)
glass = Mat('glass_window', '#5b6873', 0.1, 0.35)
glass_lit = Mat('glassLit_window', '#5e6870', 0.1, 0.35)
blind = Mat('fabric_blind_offwhite', '#d9d4c8', 0.9)
iron = Mat('iron_black', '#24221f', 0.6, 0.5, double=True)
doorm = Mat('bronze_door_dark', '#2a221c', 0.45, 0.4)
ac = Mat('metal_ac_unit', '#c9c6bd', 0.5, 0.2)
lampg = Mat('lamp_lantern', '#ffd9a0', 0.4, emit='#ffd9a0')
WK = K.Win(frame, glass, glass_lit, trim, ac=ac, lit_frac=0.4, seed=319, blind=blind, blind_frac=0.5)

# ------------------------------------------------------------------ frame + measurements (spec.md)
F = Frame((100.9, -121.0), (119.9, -131.3))           # front edge, faces SSE (az 151.5)
L = F.len
H, DECK = 18.0, 17.7                                   # front parapet top, roof deck
PL, BASE, F1 = 0.25, 4.45, 1.25                        # plinth top, rusticated base top, F1 floor (7 risers)
F1S, F1H, SILLS, WH = 1.95, 1.85, [5.0, 8.0, 11.0, 14.0], 1.7
COR, LIP, BAY_LIP, CROWN = 16.75, 17.75, 18.1, 18.35
BAYS = [(0.35, 3.95), (5.65, 9.25), (12.35, 15.95), (17.65, 21.25)]
P, RUN = 0.8, 0.9                                      # bay projection, side-facet run along the wall
DOOR_U, DOOR_W, SPRING, RISE = 10.8, 2.3, 3.65, 0.45
RECESS_WIN = [[4.8], [10.05, 11.55], [16.8]]
WCUT = -0.6
# through-window AC units seen on 4764213710535015 / 1449383233972390: (part, floor index 0 = F2)
AC = {('B1', 2), ('C1', 1), ('r0', 3), ('D1', 0), ('r2', 1)}

poly = [(100.9, -121.0), (119.9, -131.3), (115.7, -139.4)]   # only the edges near the front matter for the stubs
removed = K.cut_old(SLUG, [(F, WCUT)], keep_names=['mat'])
print('cut faces', removed, 'hidden undersides', K.strip_hidden_old(SLUG))

B = Builder(SLUG)


def front_run(G, u0, u1, ops, top):
    """plinth, rusticated cream base, buff brick to `top`, reveals"""
    wall(B, trim, G, u0, u1, 0, PL, ops, w=0.0, reveal=False)
    rusticated(B, stone, groove, G, u0, u1, PL, BASE, ops, course=0.5, groove=0.05, proj=0.035)
    reveals(B, stone, G, ops, u0, u1, 0, BASE, 0.0)
    wall(B, brick, G, u0, u1, BASE, top, ops, w=0.0, reveal=brick)
    # parapet back + cap (front wall above the deck)
    B.box(brick, G, u0, u1, DECK, top, -0.3, 0.0, 'b')


def basement(G, u, w):
    return basement_window(B, WK, G, u, 0.32, w, 0.62, grille=iron, depth=0.22)


# ------------------------------------------------------------------ flat runs
runs = [(0, BAYS[0][0])] + [(BAYS[i][1], BAYS[i + 1][0]) for i in range(3)] + [(BAYS[3][1], L)]
ops = []
for ri, us in enumerate(RECESS_WIN):
    for u in us:
        for j, y in enumerate(SILLS):
            ops.append(dh_window(B, WK, F, u, y, 0.9, WH, lintel_h=0.2, ac=(f'r{ri}', j) in AC))
        if ri != 1:
            ops.append(dh_window(B, WK, F, u, F1S, 0.9, F1H, lintel_h=0.2, sill_h=0.12))
            ops.append(basement(F, u, 0.8))
# entrance: segmental (elliptical) arched opening, deep reveal
R = DOOR_W / 2
ops.append({'u0': DOOR_U - R, 'u1': DOOR_U + R, 'y0': F1, 'y1': SPRING + RISE, 'depth': 0.5, 'noSill': True,
            'arch': (DOOR_U, SPRING, R, RISE)})
for u0, u1 in runs:
    front_run(F, u0, u1, ops, H)
# entrance detail: moulded arch ring + keystone, jamb pilasters, glazed bronze double door, sidelights, fanlight
K.arch_ring(B, trim, F, DOOR_U, SPRING, R, t=0.28, w0=0.0, w1=0.08, key=True, rise=RISE)
for s in (-1, 1):
    a = DOOR_U + s * R
    B.box(trim, F, min(a, a + s * 0.24), max(a, a + s * 0.24), F1, SPRING, 0.0, 0.08, 'ftlr')
door(B, F, DOOR_U, F1, 1.7, SPRING - F1 - 0.05, doorm, doorm, glass, depth=0.5, leaves=2)
for s in (-1, 1):
    a, c = (DOOR_U - R, DOOR_U - 0.85) if s < 0 else (DOOR_U + 0.85, DOOR_U + R)
    B.rect(doorm, F, a, c, F1, F1 + 0.85, -0.49)
    B.rect(glass, F, a + 0.04, c - 0.04, F1 + 0.9, SPRING - 0.1, -0.5)
    B.box(doorm, F, a, c, F1 + 0.85, F1 + 0.9, -0.5, -0.45, 'ftd')
B.box(doorm, F, DOOR_U - R, DOOR_U + R, SPRING - 0.1, SPRING, -0.5, -0.44, 'ftd')       # transom bar
K.fan(B, glass, F, DOOR_U, SPRING, R, -0.5, rise=RISE)
for k in range(1, 6):                                                                     # fanlight muntins
    a = math.pi * k / 6
    B.quad(doorm, F, [(DOOR_U, SPRING, -0.48), (DOOR_U - math.cos(a) * R, SPRING + math.sin(a) * RISE, -0.48),
                      (DOOR_U - math.cos(a) * R + 0.03, SPRING + math.sin(a) * RISE, -0.48), (DOOR_U + 0.03, SPRING, -0.48)])
K.lamp(B, iron, lampg, F, DOOR_U, SPRING - 0.3, w=-0.5, s=0.8)
B.box(trim, F, DOOR_U - R, DOOR_U + R, 0, F1, -0.5, 0.0, 't')                             # recess floor (landing)
K.stoop(B, trim, F, DOOR_U, F1, 2.6, P + 0.05, 7, w=0.0, cheek=trim, rail=iron)

# flat-run sheet-metal cornice (row standard of 331): bed band, frieze with paired scroll brackets, bed mould, lip, cap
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

# ------------------------------------------------------------------ recess balconies F2..F5 (black iron, hexagonal platform)
def recess_balcony(r0, r1, y, d=0.88):
    ring = [(r0, 0.02), (r1, 0.02), (r1 + RUN, P), (r1 + RUN, d), (r0 - RUN, d), (r0 - RUN, P)]
    t = 0.08
    B.face(iron, [F.p(u, y, w) for u, w in ring], F.nrm((0, 1, 0)))
    B.face(iron, [F.p(u, y - t, w) for u, w in ring], F.nrm((0, -1, 0)))
    for k in range(2, 5):
        (ua, wa), (ub, wb) = ring[k], ring[k + 1]
        B.face(iron, [F.p(ua, y - t, wa), F.p(ub, y - t, wb), F.p(ub, y, wb), F.p(ua, y, wa)])
    K.railing(B, iron, F, r0 - RUN + 0.03, r1 + RUN - 0.03, y, 0.95, w=d - 0.03, step=0.15)
    for uu, sgn in ((r0 - RUN + 0.03, -1), (r1 + RUN - 0.03, 1)):
        G = Frame(F.g(uu, P - 0.05), F.g(uu, d)) if sgn > 0 else Frame(F.g(uu, d), F.g(uu, P - 0.05))
        K.railing(B, iron, G, 0, G.len, y, 0.95, step=0.15)
    for uu in (r0 + 0.1, r1 - 0.1):
        B.box(iron, F, uu - 0.015, uu + 0.015, y - 0.25, y - t, 0.0, 0.06, 'fdlr')


for ri in range(3):
    for y in SILLS:
        recess_balcony(BAYS[ri][1], BAYS[ri + 1][0], y - 0.4)

# ------------------------------------------------------------------ canted bays to raised crowns
for bi, (u0, u1) in enumerate(BAYS):
    pts = [F.g(u0, 0), F.g(u0 + RUN, P), F.g(u1 - RUN, P), F.g(u1, 0)]
    for k in range(3):
        G = Frame(pts[k], pts[k + 1])
        m, front = G.len / 2, k == 1
        w = 1.05 if front else 0.6
        bops = [basement(G, m, 1.0 if front else 0.5),
                dh_window(B, WK, G, m, F1S, w, F1H, lintel_h=0.2, sill_h=0.12)]
        for j, y in enumerate(SILLS):
            bops.append(dh_window(B, WK, G, m, y, w, WH, lintel_h=0.2, ac=(f'{"ABCD"[bi]}{k}', j) in AC))
        wall(B, trim, G, 0, G.len, 0, PL, bops, reveal=False)
        rusticated(B, stone, groove, G, 0, G.len, PL, BASE, bops)
        reveals(B, stone, G, bops, 0, G.len, 0, BASE)
        wall(B, brick, G, 0, G.len, BASE, CROWN, bops, reveal=brick)
    cornice_run(pts, COR, BAY_LIP)
    for k, n in zip(range(3), (1, 2, 1)):
        G = Frame(pts[k], pts[k + 1])
        brackets_along(B, cornice, G, 0, G.len, COR + 0.2, BAY_LIP - 0.2, 0.62, pitch=G.len / n, pair=0.24, w=0.1)
    # crown roof cap + back face above the main parapet
    B.face(cornice, [K.blend_pt(x, z, CROWN) for x, z in pts], K.Vector((0, 0, 1)))
    B.box(brick, F, u0, u1, H - 0.3, CROWN, -0.3, 0.0, 'b')

# ------------------------------------------------------------------ continuous string courses along the whole front polyline
FP = [F.g(0)]
for u0, u1 in BAYS:
    FP += [F.g(u0), F.g(u0 + RUN, P), F.g(u1 - RUN, P), F.g(u1)]
FP.append(F.g(L))
strip(B, trim, FP, PL - 0.08, PL, 0.06)                     # plinth cap
strip(B, trim, FP, BASE, BASE + 0.3, 0.12)                  # moulded belt course over the base
strip(B, trim, FP, BASE + 0.3, BASE + 0.36, 0.16)           # belt drip

# ------------------------------------------------------------------ roof deck strip + party-wall stubs (cut zone)
deck = K.clip_half([(100.9, -121.0), (119.9, -131.3), (115.7, -139.4), (96.6, -129.2)], F, WCUT)
deck = K.clip_half(deck, F, -0.3, keep_front=False)
B.face(Mat('roof_membrane_grey', '#bdbcb6', 0.9), [K.blend_pt(x, z, DECK) for x, z in deck], K.Vector((0, 0, 1)))
party = Mat('brick_common_redbrown', '#94654e', 0.9, brick='#8a7d70')
K.side_stubs(B, party, [(96.6, -129.2), (100.9, -121.0), (119.9, -131.3), (115.7, -139.4)], F, WCUT, H, inset=0.08,
             skip=lambda a, b: abs(a[0] - 100.9) < 0.1 and abs(b[0] - 119.9) < 0.1)

objs = B.flush()
K.report(SLUG)
K.save(path)
