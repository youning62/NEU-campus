"""Willis Hall (50 Leon St) - headless Blender generator. Re-runnable:
  blender -b assets/blender/westvillage/willis-hall.blend --python research/buildings/willis-hall/facades.py
  blender -b assets/blender/westvillage/willis-hall.blend --python tools/blender/blend2glb.py -- assets/glb/westvillage/willis-hall.glb
Measurements: research/buildings/willis-hall/spec.md. Massing BPDA BOS-OOVXJ-8K946-MZR9P + OSM w29860318.
All facade detail is geometry: punched openings with 0.20 m reveals, black metal frames + mullions/transoms,
white blinds / AC sleeves behind the glass, recessed glazed slot, recessed entrance with canopy, parapets + coping,
stair core, roof units. No textures.
"""
import math
import os
import random
import sys

import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bkit  # noqa: E402
from bkit import Frame  # noqa: E402

bkit.clear_scene()
M = bkit.Mesh()
WALL = M.mat('paint_white_masonry', '#e4e2dc', rough=0.9)
FRAME = M.mat('metal_black_frame', '#2a2d30', rough=0.5, metal=0.3)
GLASS = M.mat('glass_willis', '#33424b', rough=0.08)
GLASSL = M.mat('glassLit_willis', '#33424b', rough=0.08)
BLIND = M.mat('blinds_white', '#e8e6df', rough=0.8)
ROOF = M.mat('roof_membrane_white', '#d6d7d3', rough=0.9)
MECH = M.mat('metal_grey_mech', '#8e9294', rough=0.6, metal=0.4)
LAMP = M.mat('lamp_willis', '#fff2d0', emit='#fff2d0')
R = random.Random(4711)

ROOF_Y, PAR_TOP, WING_TOP, WING_PAR, CORE_TOP = 31.27, 32.5, 14.8, 15.5, 36.5
T_FL = [4.0] + [3.03] * 9
W_FL = [4.0, 3.6, 3.6, 3.6]
O, TU, NV = (-184.4, 158.5), (0.4683, 0.8836), (0.8836, -0.4683)


def P(u, v):
    return (O[0] + TU[0] * u + NV[0] * v, O[1] + TU[1] * u + NV[1] * v)


SL, SD, SLOT_W, SLOT_D = 44.85, 16.2, 2.5, 1.5
CU0, CU1, CV0, CV1 = 41.5, 50.0, -12.6, -5.2
W_SW, W_SE, W_NE, W_NW, W_N = (-201.0, 230.8), (-162.0, 209.8), (-167.3, 200.2), (-208.9, 216.9), (-179.9, 201.5)

NARROW = dict(w=1.8, mv=(0.5,), mh=(0.42,), blinds='narrow')
WIDE = dict(w=4.3, mv=(0.22, 0.78), mh=(), blinds='wide')
WNARROW = dict(w=1.6, mv=(0.5,), mh=(0.42,), blinds='narrow')
WWIDE = dict(w=4.0, mv=(0.22, 0.78), mh=(), blinds='wide')


def rhythm(x0, pitch, nN, nar=NARROW, wid=WIDE):
    out = []
    for k in range(nN):
        out.append(dict(nar, x=x0 + k * pitch))
        if k < nN - 1:
            out.append(dict(wid, x=x0 + (k + 0.5) * pitch))
    return out


def win(F, ua, ub, ya, yb, t, lit, fi=0):
    lod = 'A' if fi < 2 else 'B' if fi == 2 else 'C'   # detail by height: floors 1-2 / 3 / 4+
    r = 0.2
    F.window(M, WALL, FRAME, GLASSL if lit else GLASS, ua, ub, ya, yb, recess=r, fw=0.06, fd=0.05,
             mv=t.get('mv', ()), mh=t.get('mh', ()), lod=lod)
    W, H = ub - ua, yb - ya
    g = -r + 0.012
    if t.get('blinds') == 'wide':
        for f0, f1 in ((0, t['mv'][0]), (t['mv'][1], 1)):
            if R.random() < 0.8:
                F.wall(M, BLIND, ua + W * f0 + 0.05, ua + W * f1 - 0.03, ya + 0.05, ya + H * (0.35 + R.random() * 0.35), g)
    elif t.get('blinds') == 'narrow' and R.random() < 0.6:
        s0, s1 = (0, 0.5) if R.random() < 0.5 else (0.5, 1)
        F.wall(M, BLIND, ua + W * s0 + 0.05, ua + W * s1 - 0.03, ya + 0.05, ya + H * 0.42, g)


def punched(a, b, floors, cols, lit=0.35, holes=(), y0=0.0, u_end=None):
    F = Frame(a, b)
    y = y0
    for fi, fh in enumerate(floors):
        lst = cols(fi) or []
        hs = []
        for c in lst:
            ya = y + c.get('sill', 0.8)
            yb = y + min(c.get('head', 2.85), fh - 0.12)
            hs.append((c['x'] - c['w'] / 2, c['x'] + c['w'] / 2, ya, yb, c))
        for h in holes:
            if h[2] < y + fh and h[3] > y:
                hs.append((h[0], h[1], max(y, h[2]), min(y + fh, h[3]), None))
        F.wall_holes(M, WALL, 0, F.len if u_end is None else u_end(y), y, y + fh, [h[:4] for h in hs])
        for h in hs:
            if h[4]:
                win(F, h[0], h[1], h[2], h[3], h[4], R.random() < lit, fi)
        y += fh
    return F, y


def plain(a, b, y0, y1, m=WALL):
    F = Frame(a, b)
    F.wall(M, m, 0, F.len, y0, y1)
    return F


def parapet(a, b, y0, y1, cop=None, t=0.3):
    F = Frame(a, b)
    F.wall(M, WALL, 0, F.len, y0, y1)                       # outer face (flush with the wall below)
    F.wall_back(M, WALL, 0, F.len, y0 + 0.0, y1, -t)        # inner face
    F.fbox(M, cop or WALL, -0.04, F.len + 0.04, y1, y1 + 0.08, -t - 0.04, 0.05, 'nud')


def roof_unit(x, z, sx, sz, h, y, rot):
    M.box(MECH, (x, y + h / 2, z), (sx, h, sz), rot, faces=('+x', '-x', '+y', '+z', '-z'))


ROT = math.atan2(-TU[1], TU[0])   # box local +x along TU

# ================================================================ slab east face (facade 2, Leon St oval)
a, b = P(SL - SLOT_W, 0), P(0, 0)
upper = rhythm(7.2 - SLOT_W, 10.47, 4)
ENT = (8.5 - SLOT_W, 14.5 - SLOT_W, 0.0, 3.2)
ground = [dict(c, sill=0.9, head=3.0) for c in upper if c['x'] + c['w'] / 2 < ENT[0] - 0.3 or c['x'] - c['w'] / 2 > ENT[1] + 0.3]
F, _ = punched(a, b, T_FL, lambda fi: upper if fi else ground, lit=0.4, holes=[ENT])
u0, u1, h, d = ENT[0], ENT[1], ENT[3], 1.6
F.reveal(M, WALL, u0, u1, 0.0, h, d, sides='lru')
F.wall(M, GLASSL, u0, u1, 0, h, -d)
for u in (u0, u0 + 1.5, u0 + 2.5, u0 + 3.5, u0 + 4.5, u1):
    F.fbox(M, FRAME, u - 0.05, u + 0.05, 0, h, -d, -d + 0.08, 'nlr')
F.fbox(M, FRAME, u0, u1, 2.35, 2.45, -d, -d + 0.08, 'nud')
F.fbox(M, FRAME, u0 - 0.4, u1 + 0.4, h, h + 0.3, -0.05, 1.4, 'nlrud')            # flat dark canopy
for u in (u0 + 1.5, u1 - 1.5):
    p = F.P(u, h - 0.02, 0.6)
    M.box(LAMP, p, (0.3, 0.04, 0.3), F.rot, faces=('-y',))
for u in (u0 - 0.7, u1 + 0.7):                                                     # wall lanterns
    p = F.P(u, 2.3, 0.14)
    M.box(LAMP, p, (0.24, 0.42, 0.24), F.rot)
    M.box(FRAME, F.P(u, 2.6, 0.14), (0.3, 0.05, 0.3), F.rot)
F.fbox(M, FRAME, (u0 + u1) / 2 - 0.5, (u0 + u1) / 2 + 0.5, h + 0.45, h + 0.75, 0, 0.03, 'nlrud')  # dark plaque
parapet(a, b, ROOF_Y, PAR_TOP)

# ================================================================ slab north end (facade 3; no public view)
a, b = P(0, 0), P(0, -SD)
punched(a, b, T_FL, lambda fi: [dict(NARROW, x=SD / 2, sill=0.8, head=2.85 if fi else 3.0)])
parapet(a, b, ROOF_Y, PAR_TOP)

# ================================================================ slab west face (facade 4, courtyard; Esri only)
a, b = P(0, -SD), P(SL, -SD)
cols = rhythm(SL - 7.2 - 3 * 10.47, 10.47, 4)
wingU = 40.1
F = Frame(a, b)
y = 0.0
for fi, fh in enumerate(T_FL):
    hs = [(c['x'] - c['w'] / 2, c['x'] + c['w'] / 2, y + 0.8, y + (2.85 if fi else 3.0), c) for c in cols]
    if y < WING_PAR - 0.1 and y + fh > WING_PAR:
        F.wall_holes(M, WALL, 0, wingU, y, y + fh, [x[:4] for x in hs])
        F.wall(M, WALL, wingU, SL, WING_PAR, y + fh)
    else:
        F.wall_holes(M, WALL, 0, wingU if y < WING_PAR - 0.1 else SL, y, y + fh, [x[:4] for x in hs])
    for x in hs:
        if x[0] < (wingU if y < WING_PAR - 0.1 else SL):
            win(F, x[0], x[1], x[2], x[3], x[4], R.random() < 0.35, fi)
    y += fh
parapet(a, b, ROOF_Y, PAR_TOP)

# ================================================================ dark glazed slot (south end of the east face)
sa, sb = P(SL, -SLOT_D), P(SL - SLOT_W, -SLOT_D)
F = Frame(sa, sb)
F.wall(M, GLASSL, 0.05, F.len - 0.05, 0, ROOF_Y)
y = 0.0
for fh in T_FL:   # light metal transom band at every floor (f1_0), dark mullion each side
    F.fbox(M, MECH, 0, F.len, y, y + 0.25, 0, 0.06, 'nud')
    y += fh
for u in (0.03, F.len - 0.03):
    F.fbox(M, FRAME, u - 0.05, u + 0.05, 0, ROOF_Y, 0, 0.07, 'nlr')
parapet(sa, sb, ROOF_Y, PAR_TOP)
plain(sb, P(SL - SLOT_W, 0), 0, PAR_TOP)          # north reveal of the slot
plain(P(SL, -4.3), sa, 0, PAR_TOP)                 # white return south of the slot
plain(P(SL, CV1), P(SL, -4.3), WING_PAR, PAR_TOP)
plain(P(SL, -SD), P(SL, CV0), WING_PAR, ROOF_Y)
parapet(P(SL, -SD), P(SL, CV0), ROOF_Y, PAR_TOP)
parapet(P(SL, CV1), P(SL, -4.3), ROOF_Y, PAR_TOP)

# slab roof + units
M.ngon_flat(ROOF, [P(0, 0), P(0, -SD), P(SL, -SD), P(SL, -SLOT_D), P(SL - SLOT_W, -SLOT_D), P(SL - SLOT_W, 0)], ROOF_Y)
for (u, v, sx, sz, hh) in ((12, -8, 2.0, 1.4, 1.0), (25, -9, 1.2, 1.2, 0.8), (33, -6, 1.6, 2.4, 1.2), (6, -4, 0.8, 0.8, 0.7)):
    x, z = P(u, v)
    roof_unit(x, z, sx, sz, hh, ROOF_Y, ROT)

# ================================================================ stair / elevator core
CT = CORE_TOP - 0.6
plain(P(CU1, CV1), P(SL, CV1), WING_PAR, CT)
plain(P(SL, CV1), P(CU0, CV1), ROOF_Y, CT)
plain(P(CU1, CV0), P(CU1, CV1), WING_PAR, CT)
plain(P(SL, CV0), P(CU1, CV0), WING_PAR, CT)
plain(P(CU0, CV0), P(SL, CV0), ROOF_Y, CT)
plain(P(CU0, CV1), P(CU0, CV0), ROOF_Y, CT)
core = [P(CU1, CV1), P(CU0, CV1), P(CU0, CV0), P(CU1, CV0)]
for a, b in ((P(CU1, CV1), P(CU0, CV1)), (P(CU1, CV0), P(CU1, CV1)), (P(CU0, CV0), P(CU1, CV0)), (P(CU0, CV1), P(CU0, CV0))):
    parapet(a, b, CT, CORE_TOP, cop=FRAME)
M.ngon_flat(ROOF, core, CT)
mx, mz = P((CU0 + CU1) / 2, (CV0 + CV1) / 2)
roof_unit(mx, mz, 1.6, 1.6, 0.9, CT, ROT)
M.cyl(MECH, mx + 1.2, mz, 0.05, CT, CT + 3.0, seg=6)

# ================================================================ 4-storey wing
# south face (facade 0): narrow/wide rhythm, pitch 9.5 m; black service door with downlight near the east end
cols = rhythm(8.7, 9.5, 4, WNARROW, WWIDE)
DOOR = (38.0, 39.2, 0.0, 2.4)
F, _ = punched(W_SW, W_SE, W_FL, lambda fi: [dict(c, sill=0.8, head=2.8) for c in (cols if fi else [c for c in cols if c['x'] < 36])], holes=[DOOR])
F.reveal(M, WALL, DOOR[0], DOOR[1], 0, DOOR[3], 0.15, sides='lru')
F.wall(M, FRAME, DOOR[0], DOOR[1], 0, DOOR[3], -0.15)
M.box(LAMP, F.P((DOOR[0] + DOOR[1]) / 2, DOOR[3] + 0.35, 0.12), (0.18, 0.05, 0.18), F.rot)
parapet(W_SW, W_SE, WING_TOP, WING_PAR, cop=FRAME)
# east end (facade 1): one column of 2x2 windows 3.6 m from the south corner
punched(W_SE, W_NE, W_FL, lambda fi: [dict(WNARROW, x=3.6, sill=0.8 if fi else 0.45, head=2.8 if fi else 3.2)])   # taller ground opening (f1_0)
parapet(W_SE, W_NE, WING_TOP, WING_PAR, cop=FRAME)
# north face (facade 5, courtyard; no public view): wing rhythm
L = math.hypot(W_NW[0] - W_N[0], W_NW[1] - W_N[1])
cols = [dict(c, sill=0.8, head=2.8) for c in rhythm(L - 8.7 - 2 * 9.5, 9.5, 3, WNARROW, WWIDE)]
punched(W_N, W_NW, W_FL, lambda fi: cols)
parapet(W_N, W_NW, WING_TOP, WING_PAR, cop=FRAME)
# west end (facade 6; no public view): single column like the east end
L = math.hypot(W_SW[0] - W_NW[0], W_SW[1] - W_NW[1])
punched(W_NW, W_SW, W_FL, lambda fi: [dict(WNARROW, x=L / 2, sill=0.8, head=2.8)])
parapet(W_NW, W_SW, WING_TOP, WING_PAR, cop=FRAME)
M.ngon_flat(ROOF, [W_SW, W_SE, W_NE, P(SL, -4.3), P(SL, -SD), W_N, W_NW], WING_TOP)
for (x, z, sx, sz, hh) in ((-190.0, 219.0, 1.4, 1.0, 0.8), (-180.5, 214.5, 1.0, 1.0, 0.7), (-197.5, 222.0, 2.2, 1.4, 1.0), (-170.5, 207.5, 1.2, 1.2, 0.8)):
    roof_unit(x, z, sx, sz, hh, WING_TOP, ROT)

ob = M.build('willis_hall')
print('WILLIS TRIS', bkit.tris(ob), 'materials', len(ob.data.materials))
bpy.ops.wm.save_mainfile()
