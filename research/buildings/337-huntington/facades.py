"""337 Huntington Ave: Opera Place + Huntington (street) facades as real geometry, facade campaign 2026-12.
Headless, re-runnable from scratch (opens the JS-imported .blend of the campaign base commit, cuts the old street
fronts out, rebuilds them, saves assets/blender/north/337-huntington.blend):
  blender -b --python research/buildings/337-huntington/facades.py
  blender -b assets/blender/north/337-huntington.blend --python tools/blender/blend2glb.py -- assets/glb/north/337-huntington.glb
Numbers: research/buildings/337-huntington/spec.md (facade-*.json). Round-3 correction: the sashes are DARK
(bronze/black, close-up 2708429382931344 and Opera Place 3797375623758294), not white.
Court walls, ROTC party wall, rear and roof stay as imported (no imagery)."""
import sys, os, math
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '303-307-huntington'))
import rowkit as K
from rowkit import Frame, Mat, Builder, wall, reveals, rusticated, dh_window, basement_window, door, strip, brackets_along

SLUG = '337-huntington'
path = K.open_pristine(SLUG)

brick = Mat('brick_salmon_red', '#a2624c', 0.88, brick='#a39484')
stone = Mat('limestone_buff_rusticated', '#cbb594', 0.8)
groove = Mat('limestone_buff_joint', '#93826a', 0.9)
plinth = Mat('limestone_buff_smooth', '#bfae90', 0.75)
trim = Mat('limestone_trim_light', '#d6c6a6', 0.7)
cornice = Mat('sheetmetal_cornice_cream', '#d9d2c2', 0.55, 0.1)
frame = Mat('paint_frame_darkbronze', '#2e2620', 0.6)
glass = Mat('glass_window', '#5b6873', 0.1, 0.35)
glass_lit = Mat('glassLit_window', '#5e6870', 0.1, 0.35)
blind = Mat('fabric_blind_offwhite', '#d9d4c8', 0.9)
iron = Mat('iron_black', '#24221f', 0.6, 0.5, double=True)
doorm = Mat('wood_door_dark', '#3a2a20', 0.6)
ac = Mat('metal_ac_unit', '#c9c6bd', 0.5, 0.2)
lampg = Mat('lamp_lantern', '#ffd9a0', 0.4, emit='#ffd9a0')
areaway = Mat('concrete_areaway_dark', '#2a2724', 0.95)
WK = K.Win(frame, glass, glass_lit, trim, ac=ac, seed=337, blind=blind, blind_frac=0.55, stiles=False, sill_faces='ftlr')

FO = Frame((11.2, -109.6), (25.9, -83.0))     # Opera Place, faces WSW
FC = Frame((25.9, -83.0), (33.0, -87.1))      # Huntington corner pavilion (1.1 m behind the main front)
FJ = Frame((33.0, -87.1), (33.5, -86.1))      # the jog
FM = Frame((33.5, -86.1), (53.5, -96.9))      # Huntington main front, faces SSE
H, TOP = 17.9, 18.2                           # roof deck, parapet coping
PLINTH, BASE, COR, LIP = 1.5, 5.5, 16.75, 17.75
SILLS = [5.95, 8.95, 11.95, 14.95]
COLS = {'O': [1.59, 2.82, 5.11, 7.05, 8.28, 10.22, 12.5, 13.6, 15.7, 18.2, 20.4, 21.7, 24.3, 27.0, 28.4],
        'C': [2.1, 3.4, 6.1],
        'M': [1.2, 3.0, 4.3, 6.2, 8.2, 10.2, 12.0, 13.3, 15.2, 17.2, 19.4, 20.7]}
DOOR_U, SPRING, AR, STEP = 8.2, 3.6, 0.85, 0.9
BALC = [('C', 2.75, [2, 5]), ('M', 3.65, [2, 3, 5]), ('M', 12.65, [2, 3, 5]), ('M', 20.05, [2, 5])]
acAt = lambda u, y: (round(u * 37) + round(y * 11)) % 5 == 0

removed = K.cut_old(SLUG, [(FO, -0.6), (FM, -1.75)])
print('cut faces', removed, 'hidden undersides', K.strip_hidden_old(SLUG))
B = Builder(SLUG)

frames = {'O': FO, 'C': FC, 'M': FM}
for key, F in frames.items():
    ops = []
    for u in COLS[key]:
        door_col = key == 'M' and abs(u - DOOR_U) < 0.1
        if not door_col:
            ops.append(basement_window(B, WK, F, u, 0.45, 0.95, 0.8, depth=0.22))
            ops.append(dh_window(B, WK, F, u, 2.9, 0.95, 1.75, depth=0.25, lintel=None))
        for j, y in enumerate(SILLS):
            ops.append(dh_window(B, WK, F, u, y, 0.95, 1.65, lintel=None if j == 3 else 'flat', lintel_h=0.22, ac=acAt(u, y)))
    if key == 'M':
        ops.append({'u0': DOOR_U - AR, 'u1': DOOR_U + AR, 'y0': STEP, 'y1': SPRING + AR, 'depth': 0.45, 'noSill': True,
                    'arch': (DOOR_U, SPRING, AR, AR)})
    L = F.len
    wall(B, plinth, F, 0, L, 0, PLINTH, ops, reveal=False)
    rusticated(B, stone, groove, F, 0, L, PLINTH, BASE, ops, course=0.5, groove=0.05, proj=0.05)
    reveals(B, plinth, F, ops, 0, L, 0, BASE)
    wall(B, brick, F, 0, L, BASE, TOP, ops, reveal=brick)
    B.box(brick, F, 0, L, H, TOP, -0.3, 0.0, 'b')
    # row cornice (331 profile): bed band, frieze with paired scroll brackets, moulding, lip
    brackets_along(B, cornice, F, 0.15, L - 0.15, COR + 0.2, LIP - 0.2, 0.62, pitch=1.05, pair=0.24, w=0.1)
    # basement areaway: sunken dark floor + iron railing 0.95 m out
    runs = [(0.3, DOOR_U - 1.45), (DOOR_U + 1.45, L - 0.3)] if key == 'M' else [(0.4, L - 0.4)]
    for a, c in runs:
        B.quad(areaway, F, [(a, 0.16, 0.0), (c, 0.16, 0.0), (c, 0.16, 0.95), (a, 0.16, 0.95)], (0, 1, 0))
        K.railing(B, iron, F, a, c, 0.15, 0.95, w=0.95, step=0.18, returns=0.95)

# jog between the pavilion and the main front: plinth, rustication, brick
wall(B, plinth, FJ, 0, FJ.len, 0, PLINTH)
rusticated(B, stone, groove, FJ, 0, FJ.len, PLINTH, BASE, [], course=0.5, groove=0.05, proj=0.05)
wall(B, brick, FJ, 0, FJ.len, BASE, TOP)

# continuous courses round the street polyline (Opera -> corner -> jog -> main)
SP = [FO.a, FO.b, FC.b, FM.a, FM.b]
strip(B, plinth, SP, PLINTH - 0.12, PLINTH, 0.08)              # water table
strip(B, trim, SP, BASE, BASE + 0.35, 0.12)                    # belt course over the base
for y in SILLS[1:]:
    strip(B, trim, SP, y - 0.1, y, 0.04)                       # sill courses
strip(B, cornice, SP, COR, COR + 0.16, 0.12)
strip(B, cornice, SP, LIP - 0.2, LIP, 0.32)
strip(B, cornice, SP, LIP, LIP + 0.25, 0.82)
strip(B, trim, SP, LIP + 0.25, LIP + 0.29, 0.86)
strip(B, trim, SP, TOP, TOP + 0.06, 0.03, d_in=-0.33)          # parapet coping

# arched entrance (main front u 8.2): limestone ring + keystone, jambs, double door, fanlight, stoop, lantern
K.arch_ring(B, trim, FM, DOOR_U, SPRING, AR, t=0.38, w0=0.0, w1=0.1, key=True)
for s in (-1, 1):
    a = DOOR_U + s * AR
    B.box(trim, FM, min(a, a + s * 0.38), max(a, a + s * 0.38), STEP, SPRING, 0.0, 0.1, 'ftlr')
door(B, FM, DOOR_U, STEP, 1.7, SPRING - STEP, doorm, doorm, glass, depth=0.45, leaves=2)
K.fan(B, glass, FM, DOOR_U, SPRING, AR, -0.45)
for k in range(1, 6):
    a = math.pi * k / 6
    B.quad(doorm, FM, [(DOOR_U, SPRING, -0.43), (DOOR_U - math.cos(a) * AR, SPRING + math.sin(a) * AR, -0.43),
                       (DOOR_U - math.cos(a) * AR + 0.03, SPRING + math.sin(a) * AR, -0.43), (DOOR_U + 0.03, SPRING, -0.43)])
B.box(plinth, FM, DOOR_U - AR, DOOR_U + AR, 0, STEP, -0.45, 0.0, 't')
K.stoop(B, plinth, FM, DOOR_U, STEP, 2.4, 1.0, 5, rail=iron)
K.lamp(B, iron, lampg, FM, DOOR_U + 1.55, 3.2, w=0.05)

# balconies on the paired-window bays: F2 stone slab on consoles with a solid balustrade, upper floors iron rails
FS = {2: SILLS[0], 3: SILLS[1], 4: SILLS[2], 5: SILLS[3]}
for key, uc, floors in BALC:
    F = frames[key]
    for f in floors:
        y = FS[f] - 0.05
        B.box(trim, F, uc - 1.5, uc + 1.5, y - 0.2, y, 0.0, 0.8, 'ftdlr')
        for s in (-1.1, 1.1):
            B.box(trim, F, uc + s - 0.12, uc + s + 0.12, y - 0.65, y - 0.2, 0.0, 0.62, 'fdlr')
        if f == 2:
            B.box(trim, F, uc - 1.45, uc + 1.45, y, y + 0.9, 0.62, 0.76, 'ftblr')
            for s in (-1, 1):
                B.box(trim, F, uc + s * 1.45 - 0.07, uc + s * 1.45 + 0.07, y, y + 0.9, 0.0, 0.76, 'lrt')
            B.box(cornice, F, uc - 1.5, uc + 1.5, y + 0.9, y + 0.98, 0.0, 0.8, 'ftdlr')
        else:
            K.railing(B, iron, F, uc - 1.42, uc + 1.42, y, 0.95, w=0.72, step=0.15, returns=0.72)

# deck strips in the cut zones + side stubs (ROTC party wall / rear wall ends)
ring = [(11.2, -109.6), (36.5, -123.2), (42.5, -111.9), (31.3, -105.9), (30.6, -107.1), (27.3, -105.3), (31.1, -98.2),
        (35.9, -100.7), (35.4, -101.7), (43.8, -106.4), (44.3, -105.3), (48.1, -107.4), (49.2, -105.3), (53.5, -96.9),
        (33.5, -86.1), (33.0, -87.1), (25.9, -83.0)]
roofm = Mat('roof_membrane_white', '#d4d3cf', 0.9)
dO = K.clip_half(ring, FO, -0.6)
dM = K.clip_half(K.clip_half(ring, FM, -1.75), FO, -0.6, keep_front=False)
for d in (dO, dM):
    if len(d) >= 3: B.face(roofm, [K.blend_pt(x, z, H) for x, z in d], K.Vector((0, 0, 1)))
rear = Mat('brick_common_red', '#94604c', 0.9, brick='#8c7c6c')
street = {((11.2, -109.6), (25.9, -83.0)), ((25.9, -83.0), (33.0, -87.1)), ((33.0, -87.1), (33.5, -86.1)), ((33.5, -86.1), (53.5, -96.9))}
iss = lambda a, b: any((abs(a[0] - p[0]) < 0.1 and abs(b[0] - q[0]) < 0.1) or (abs(a[0] - q[0]) < 0.1 and abs(b[0] - p[0]) < 0.1) for p, q in street)
K.side_stubs(B, rear, ring, FO, -0.6, H, inset=0.06, skip=iss)
K.side_stubs(B, rear, ring, FM, -1.75, H, inset=0.06, skip=iss)

B.flush()
K.report(SLUG)
K.save(path)
