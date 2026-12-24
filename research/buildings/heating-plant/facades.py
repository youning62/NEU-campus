"""Northeastern Central Heating Plant (41 Leon St, OSM w29650865) - headless Blender generator. Re-runnable:
  blender -b assets/blender/westvillage/heating-plant.blend --python research/buildings/heating-plant/facades.py
  blender -b assets/blender/westvillage/heating-plant.blend --python tools/blender/blend2glb.py -- assets/glb/westvillage/heating-plant.glb
Reads facade-{north,south,east,west}.json + roof.json in this folder (see spec.md).
Geometry only, no textures: red-brick walls with concrete plinth and precast coping, recessed steel-sash windows
(3 x 6 lights, frames, mullions, concrete sills, steel lintels), recessed louvres with real blades, steel doors and a
ribbed roll-up door in reveals, two flat roofs with parapet backs and the roof step, the tapered buff-brick chimney
with corbelled dark cap and flue, the aluminium breeching duct on saddles, a pipe run, hatches and vents.
"""
import json
import math
import os
import sys

import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import bkit  # noqa: E402
from bkit import Frame  # noqa: E402

J = {k: json.load(open(os.path.join(HERE, f'facade-{k}.json'))) for k in ('north', 'south', 'east', 'west')}
RJ = json.load(open(os.path.join(HERE, 'roof.json')))
S0 = J['north']

bkit.clear_scene()
M = bkit.Mesh()
BRICK = M.mat('brick_red', S0['wall']['color'], rough=0.9)
CONC = M.mat('concrete_precast_grey', S0['coping']['color'], rough=0.85)
STEEL = M.mat('steel_sash_grey', S0['window']['frame'], rough=0.55, metal=0.5)
GLASS = M.mat('glass_plant', S0['window']['glass'], rough=0.1)
GLASSL = M.mat('glassLit_plant', S0['window']['glass'], rough=0.1)
LOUV = M.mat('steel_louvre_grey', S0['louvre']['color'], rough=0.6, metal=0.4)
DOOR = M.mat('steel_door_green_grey', S0['door']['color'], rough=0.6, metal=0.3)
CHIM = M.mat('brick_buff_chimney', RJ['chimney']['color'], rough=0.9)
CAP = M.mat('brick_dark_chimney_cap', RJ['chimney']['cap_band']['color'], rough=0.9)
ROOF = M.mat('roof_membrane_grey', RJ['roof_color'], rough=0.95)
ALU = M.mat('aluminium_jacket', RJ['breeching']['color'], rough=0.4, metal=0.8)
LAMP = M.mat('lamp_plant', '#fff2d0', emit='#fff2d0')

# footprint (OSM w29650865), rounded/chamfered corners
# r3: the real OSM outline with its rounded corners (Mapillary 2056222921599488 shows the rounded SE corner); the SE
# arc is rebuilt as 3 facets on a 3.5 m radius so its middle facet can carry the round-headed window seen in that photo.
_SE_C, _SE_R = (-95.3, 210.5), 3.5
SE_ARC = [(_SE_C[0] + _SE_R * math.cos(math.radians(a)), _SE_C[1] + _SE_R * math.sin(math.radians(a))) for a in (0, 30, 60, 90)]
POLY = [(-96.1, 214.2), (-115.1, 213.1), (-115.5, 213.0), (-116.0, 212.9), (-116.5, 212.8), (-116.9, 212.5),
        (-117.3, 212.2), (-117.7, 211.9), (-118.0, 211.5), (-118.3, 211.1), (-118.5, 210.7), (-118.7, 210.2),
        (-118.8, 209.8), (-118.8, 208.9), (-118.1, 196.9), (-113.3, 197.2), (-113.1, 193.8), (-113.0, 193.3),
        (-112.9, 192.8), (-112.7, 192.3), (-112.5, 191.9), (-112.2, 191.5), (-111.9, 191.1), (-111.5, 190.8),
        (-111.1, 190.5), (-110.7, 190.3), (-110.2, 190.2), (-109.7, 190.1), (-108.8, 190.0), (-94.7, 190.8),
        (-94.2, 190.9), (-93.8, 191.0), (-93.3, 191.2), (-92.9, 191.4), (-92.5, 191.7), (-92.1, 192.0),
        (-91.8, 192.4), (-91.5, 192.8), (-91.3, 193.2), (-91.1, 193.7), (-91.0, 194.2), (-91.0, 195.1)] + SE_ARC
SE_MID = {SE_ARC[1], SE_ARC[2]}   # facet facing SE: round-headed window over a steel door (photo above)
STEP = RJ['roof_step']['line']
ROOF_N, ROOF_S = RJ['roof_step']['north_roof'], RJ['roof_step']['south_roof']
TOP_N, TOP_S = S0['wall_top'], J['south']['wall_top']          # wall tops (coping above)
COP_H, COP_OV = S0['coping']['h'], S0['coping']['overhang']
PL_H, PL_D = S0['plinth']['h'], S0['plinth']['depth']
PARA_T = 0.35


def side(p):
    """>0 south of the roof step line (z larger)."""
    (x0, z0), (x1, z1) = STEP
    return (x1 - x0) * (p[1] - z0) - (z1 - z0) * (p[0] - x0)


def cut_step(a, b):
    """split edge a-b where it crosses the step line -> list of (a, b)."""
    sa, sb = side(a), side(b)
    if sa * sb >= 0:
        return [(a, b)]
    t = sa / (sa - sb)
    m = (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)
    return [(a, m), (m, b)]


# ring with outward normals for Frame (negative shoelace in x,z)
area = sum(POLY[i][0] * POLY[(i + 1) % len(POLY)][1] - POLY[(i + 1) % len(POLY)][0] * POLY[i][1] for i in range(len(POLY)))
RING = POLY if area < 0 else POLY[::-1]


def match_json(a, b):
    """facade JSON whose edge matches a-b (midpoint within 2.5 m and parallel)."""
    m = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
    best = None
    for k, d in J.items():
        (x0, z0), (x1, z1) = d['edge']
        # distance from m to the json edge line segment
        vx, vz = x1 - x0, z1 - z0
        L2 = vx * vx + vz * vz
        t = max(0, min(1, ((m[0] - x0) * vx + (m[1] - z0) * vz) / L2))
        dd = math.hypot(x0 + vx * t - m[0], z0 + vz * t - m[1])
        if dd < 2.5 and (best is None or dd < best[0]):
            best = (dd, k)
    return best and best[1]


def window(F, ua, ub, ya, yb, lit):
    sill = S0['window']['sill']
    F.window(M, BRICK, STEEL, GLASSL if lit else GLASS, ua, ub, ya, yb, recess=S0['window']['recess'], fw=0.07, fd=0.06,
             mv=[i / 3 for i in (1, 2)], mh=[i / 6 for i in range(1, 6)],
             sill=(CONC, sill['proud'], sill['h'], 0.06), lintel=(STEEL, 0.02, 0.2, 0.15))
    # operable hopper band (centre lights of the 3rd row) tilted open on some windows
    H = yb - ya
    if lit:
        F.fbox(M, STEEL, ua + (ub - ua) / 3, ua + 2 * (ub - ua) / 3, ya + H * 2 / 6, ya + H * 3 / 6, -0.12, -0.08, 'nlrud')


def arched_window(F, ua, ub, ya, ys):
    """round-headed steel window (springing at ys) in a 0.25 m brick reveal, brick arch ring, concrete sill."""
    r, n = 0.25, 10
    w = ub - ua
    uc, rr = (ua + ub) / 2, w / 2
    arc = [(uc - rr * math.cos(math.pi * i / n), ys + rr * math.sin(math.pi * i / n)) for i in range(n + 1)]
    yb = ys + rr
    for corner, part in (((ua, yb), arc[:n // 2 + 1]), ((ub, yb), arc[n // 2:])):     # spandrels to the hole top
        for (u_a, y_a), (u_b, y_b) in zip(part, part[1:]):
            tri = [F.P(corner[0], corner[1]), F.P(u_a, y_a), F.P(u_b, y_b)]
            cr = (u_a - corner[0]) * (y_b - corner[1]) - (u_b - corner[0]) * (y_a - corner[1])
            M.poly(BRICK, tri if cr > 0 else tri[::-1])
    F.reveal(M, BRICK, ua, ub, ya, ys, r, sides='lrd')
    for (u_a, y_a), (u_b, y_b) in zip(arc, arc[1:]):
        M.quad(BRICK, F.P(u_b, y_b, -r), F.P(u_b, y_b, 0), F.P(u_a, y_a, 0), F.P(u_a, y_a, -r))
    F.wall(M, GLASS, ua, ub, ya, ys, -r)
    M.poly(GLASS, [F.P(u, y, -r) for (u, y) in arc][::-1])
    for k in (1, 2):
        F.fbox(M, STEEL, ua + w * k / 3 - 0.03, ua + w * k / 3 + 0.03, ya, ys + 0.5, -r, -r + 0.05, 'nlr')
    y = ya + 0.6
    while y < ys:
        F.fbox(M, STEEL, ua, ub, y - 0.03, y + 0.03, -r, -r + 0.05, 'nud')
        y += 0.6
    for (u_a, y_a), (u_b, y_b) in zip(arc, arc[1:]):                                    # brick arch ring (rowlock)
        M.quad(BRICK, F.P(u_a, y_a, 0.03), F.P(u_b, y_b, 0.03),
               F.P(uc + (u_b - uc) * 1.3, ys + (y_b - ys) * 1.3, 0.03), F.P(uc + (u_a - uc) * 1.3, ys + (y_a - ys) * 1.3, 0.03))
    F.fbox(M, CONC, ua - 0.08, ub + 0.08, ya - 0.12, ya, -0.02, 0.06, 'nlrud')


def louvre(F, ua, ub, ya, yb):
    r = S0['louvre']['recess']
    F.reveal(M, BRICK, ua, ub, ya, yb, r)
    F.wall(M, DOOR, ua, ub, ya, yb, -r - 0.15)                 # dark plenum behind
    F.fbox(M, LOUV, ua, ub, ya, ya + 0.06, -r, -r + 0.08, 'nu')
    F.fbox(M, LOUV, ua, ub, yb - 0.06, yb, -r, -r + 0.08, 'nd')
    F.fbox(M, LOUV, ua, ua + 0.06, ya, yb, -r, -r + 0.08, 'nr')
    F.fbox(M, LOUV, ub - 0.06, ub, ya, yb, -r, -r + 0.08, 'nl')
    p = S0['louvre']['blade_pitch']
    y = ya + 0.06 + p / 2
    while y < yb - 0.06:
        # blade sloping down outwards: front face low, back face high
        M.quad(LOUV, F.P(ua + 0.06, y - 0.05, -r + 0.06), F.P(ub - 0.06, y - 0.05, -r + 0.06),
               F.P(ub - 0.06, y + 0.05, -r - 0.06), F.P(ua + 0.06, y + 0.05, -r - 0.06))
        y += p
    F.fbox(M, CONC, ua - 0.06, ub + 0.06, ya - 0.12, ya, -0.02, 0.05, 'nlrud')


def door(F, ua, ub, ya, yb, kind, lamp):
    r = 0.2
    F.reveal(M, BRICK, ua, ub, ya, yb, r, sides='lru')
    F.fbox(M, STEEL, ua - 0.08, ub + 0.08, yb, yb + 0.2, -0.02, 0.02, 'nlrud')      # steel lintel
    if kind == 'overhead_door':
        F.wall(M, DOOR, ua, ub, ya, yb, -r)
        y = ya + 0.5
        while y < yb - 0.1:                                                      # horizontal ribs
            F.fbox(M, DOOR, ua, ub, y - 0.025, y + 0.025, -r, -r + 0.04, 'nud')
            y += 0.5
        F.fbox(M, STEEL, ua - 0.05, ub + 0.05, yb - 0.45, yb, -r, -r + 0.35, 'nd')   # coil box
        for u in (ua + 0.05, ub - 0.05):                                            # guides
            F.fbox(M, STEEL, u - 0.05, u + 0.05, ya, yb - 0.45, -r, -r + 0.12, 'nlr')
        for u in (ua - 0.25, ub + 0.25):                                            # bollards
            M.cyl(CONC, *F.P(u, 0, 0.4)[::2], 0.11, 0, 1.0, seg=8)
    else:
        leaves = 2 if kind == 'door2' else 1
        F.wall(M, DOOR, ua, ub, ya, yb, -r)
        F.fbox(M, STEEL, ua, ub, yb - 0.06, yb, -r, -r + 0.05, 'nd')
        for i in range(leaves + 1):
            u = ua + (ub - ua) * i / leaves
            F.fbox(M, STEEL, u - 0.04, u + 0.04, ya, yb - 0.06, -r, -r + 0.05, 'nlr')
        for i in range(leaves):                                                     # vision panels + push bars
            uc = ua + (ub - ua) * (i + 0.5) / leaves
            F.wall(M, GLASS, uc - 0.12, uc + 0.12, ya + 1.45, ya + 2.0, -r + 0.01)
            F.fbox(M, STEEL, uc - 0.3, uc + 0.3, ya + 0.95, ya + 1.0, -r, -r + 0.08, 'nud')
        F.fbox(M, CONC, ua - 0.4, ub + 0.4, 0, 0.15, 0, 0.9, 'nlru')                # concrete stoop
    if lamp:
        uc = (ua + ub) / 2
        M.box(STEEL, F.P(uc, yb + 0.55, 0.12), (0.3, 0.3, 0.24), F.rot)
        M.box(LAMP, F.P(uc, yb + 0.37, 0.16), (0.24, 0.06, 0.18), F.rot, faces=('-y', '+z'))


lit_i = 0
for i in range(len(RING)):
    a, b = RING[i], RING[(i + 1) % len(RING)]
    key = match_json(a, b)
    ops = J[key]['openings'] if key else []
    F = Frame(a, b)
    # spans of this edge north / south of the roof step (different wall tops and roof levels)
    spans, u = [], 0.0
    for p, q in cut_step(a, b):
        L = math.dist(p, q)
        mid = ((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)
        spans.append((u, u + L, TOP_S if side(mid) > 0 else TOP_N, ROOF_S if side(mid) > 0 else ROOF_N))
        u += L
    low = min(sp[2] for sp in spans)
    holes, items = [], []
    ax = 0 if key and J[key]['coord'] == 'x' else 1
    for o in ops:
        def u_of(c):
            (x0, z0), (x1, z1) = J[key]['edge']
            t = (c - (x0, z0)[ax]) / ((x1, z1)[ax] - (x0, z0)[ax])
            px, pz = x0 + (x1 - x0) * t, z0 + (z1 - z0) * t
            return (px - a[0]) * F.t[0] + (pz - a[1]) * F.t[1]
        ua, ub = sorted((u_of(o['c0']), u_of(o['c1'])))
        if ua < -0.05 or ub > F.len + 0.05:
            continue
        holes.append((ua, ub, o['z0'], o['z1']))
        items.append((o, ua, ub))
    # wall (brick above the concrete plinth), extra height on the taller span, parapet back, coping, brick band
    if {a, b} == SE_MID:   # rounded SE corner, middle facet (Mapillary 2056222921599488, solved pose)
        uc = F.len / 2
        AW = (uc - 0.65, uc + 0.65, 4.2, 6.85)      # round-headed window: sill 4.2, springing 6.85, crown 7.5
        DR = (uc - 0.55, uc + 0.55, 0.0, 2.6)       # steel door below
        holes += [(AW[0], AW[1], AW[2], AW[3] + 0.65), DR]
    F.wall_holes(M, BRICK, 0, F.len, PL_H, low, holes)
    F.wall_holes(M, CONC, 0, F.len, 0, PL_H, [h for h in holes if h[2] < PL_H], v=PL_D)
    F.fbox(M, CONC, 0, F.len, PL_H - 0.04, PL_H, 0, PL_D, 'u')
    for (ua, ub, ya, yb) in holes:
        if ya < PL_H:
            F.fbox(M, CONC, ua, ub, 0, min(PL_H, yb), 0, PL_D, 'lr')
    for (u0, u1, top, roof_y) in spans:
        if top > low + 1e-3:
            F.wall(M, BRICK, u0, u1, low, top)
        F.wall_back(M, BRICK, u0, u1, roof_y, top, -PARA_T)
        F.fbox(M, CONC, u0 - (COP_OV if u0 == 0 else 0), u1 + (COP_OV if u1 >= F.len - 1e-6 else 0), top, top + COP_H,
               -PARA_T - COP_OV, COP_OV, 'nsud')
        F.fbox(M, BRICK, u0, u1, top - 1.2, top - 1.0, 0, 0.04, 'nud')                      # corbelled brick band
    for (o, ua, ub) in items:
        t = o['type']
        if t == 'window':
            lit_i += 1
            window(F, ua, ub, o['z0'], o['z1'], lit_i % 3 == 1)
        elif t == 'louvre':
            louvre(F, ua, ub, o['z0'], o['z1'])
        else:
            door(F, ua, ub, o['z0'], o['z1'], t, o.get('lamp', False))
    if {a, b} == SE_MID:
        arched_window(F, AW[0], AW[1], AW[2], AW[3])
        door(F, DR[0], DR[1], DR[2], DR[3], 'door', True)
        # white downpipe at the joint with the south wall (photo)
        p = F.P(F.len - 0.15, 0, 0.12)
        M.cyl(ALU, p[0], p[2], 0.06, 0, low + 0.1, seg=6, top=False)
    print('EDGE', key, round(F.len, 1), 'openings', len(items))

# ---------------------------------------------------------------- roofs, step wall
north, south = [], []          # split the outline at the roof step line
for i in range(len(POLY)):
    for p, q in cut_step(POLY[i], POLY[(i + 1) % len(POLY)]):
        h = south if side(((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)) > 0 else north
        if not h or math.dist(h[-1], p) > 1e-6:
            h.append(p)
        if abs(side(q)) < 1e-6:
            for hh in (north, south):
                if not hh or math.dist(hh[-1], q) > 1e-6:
                    hh.append(q)
parts = [north, south]
for ring in parts:
    cz = sum(p[1] for p in ring) / len(ring)
    cx = sum(p[0] for p in ring) / len(ring)
    y = ROOF_S if side((cx, cz)) > 0 else ROOF_N
    M.ngon_flat(ROOF, ring, y)
# step wall (north block's south parapet face, seen from the lower roof)
(x0, z0), (x1, z1) = STEP
F = Frame((x1, z1), (x0, z0)) if Frame((x1, z1), (x0, z0)).n[1] > 0 else Frame((x0, z0), (x1, z1))
F.wall(M, BRICK, 0, F.len, ROOF_S, TOP_N)
F.fbox(M, CONC, 0, F.len, TOP_N, TOP_N + COP_H, -0.3, COP_OV, 'nud')

# ---------------------------------------------------------------- chimney (tapered buff brick, dark corbelled cap, flue)
C = RJ['chimney']
cx, cz = C['c']
r0, r1, top = C['d0'] / 2, C['d1'] / 2, C['top']
cb = C['cap_band']['h']
ytaper = top - cb
rk = lambda y: r0 + (r1 - r0) * y / top
M.cyl(CHIM, cx, cz, r0 + 0.12, 0, 1.2, seg=24, top=True)                     # concrete-capped base course
M.cyl(CHIM, cx, cz, r0, 1.2, ytaper, seg=24, r1=rk(ytaper), top=False)
for yb in (ROOF_N + 3.0, 22.0, 32.0):                                         # steel bands
    M.cyl(STEEL, cx, cz, rk(yb) + 0.04, yb, yb + 0.12, seg=24, r1=rk(yb + 0.12) + 0.04, top=False)
M.cyl(CAP, cx, cz, rk(ytaper), ytaper, top - 0.35, seg=24, r1=r1, top=False)  # dark cap band
M.cyl(CAP, cx, cz, r1 + 0.15, top - 0.35, top, seg=24, top=False)            # corbel
fr = C['flue_d'] / 2
M.cyl(CAP, cx, cz, r1 + 0.15, top, top, seg=24, top=False)
ring_o = [(cx + (r1 + 0.15) * math.cos(2 * math.pi * i / 24), cz + (r1 + 0.15) * math.sin(2 * math.pi * i / 24)) for i in range(24)]
ring_i = [(cx + fr * math.cos(2 * math.pi * i / 24), cz + fr * math.sin(2 * math.pi * i / 24)) for i in range(24)]
for i in range(24):                                                            # top ring (annulus)
    j = (i + 1) % 24
    M.quad(CAP, (ring_o[i][0], top, ring_o[i][1]), (ring_i[i][0], top, ring_i[i][1]), (ring_i[j][0], top, ring_i[j][1]), (ring_o[j][0], top, ring_o[j][1]))
M.cyl(STEEL, cx, cz, fr, top - 2.0, top + 0.6, seg=16, top=False)              # steel flue liner
M.ngon_flat(DOOR, ring_i, top - 1.0)
# ladder on the east side (two rails)
lx = cx + rk(10) + 0.25
for dz in (-0.25, 0.25):
    M.box(STEEL, (lx, (ROOF_N + top) / 2, cz + dz), (0.05, top - ROOF_N, 0.05))

# ---------------------------------------------------------------- breeching duct + pipe on saddles
def tube(m, p0, p1, r, seg=12):
    dx, dy, dz = p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]
    L = math.sqrt(dx * dx + dy * dy + dz * dz)
    ax = (dx / L, dy / L, dz / L)
    up = (0, 1, 0) if abs(ax[1]) < 0.9 else (1, 0, 0)
    e1 = (ax[1] * up[2] - ax[2] * up[1], ax[2] * up[0] - ax[0] * up[2], ax[0] * up[1] - ax[1] * up[0])
    n1 = math.sqrt(sum(c * c for c in e1)); e1 = tuple(c / n1 for c in e1)
    e2 = (ax[1] * e1[2] - ax[2] * e1[1], ax[2] * e1[0] - ax[0] * e1[2], ax[0] * e1[1] - ax[1] * e1[0])
    ring = lambda p, i: tuple(p[k] + r * (math.cos(2 * math.pi * i / seg) * e1[k] + math.sin(2 * math.pi * i / seg) * e2[k]) for k in range(3))
    for i in range(seg):
        M.quad(m, ring(p0, i), ring(p0, i + 1), ring(p1, i + 1), ring(p1, i))
    M.poly(m, [ring(p1, i) for i in range(seg)])
    M.poly(m, [ring(p0, i) for i in range(seg)][::-1])


B = RJ['breeching']
yb = B['z']
p0 = (B['from'][0], yb, B['from'][1])
p1 = (B['to'][0], yb, B['to'][1])
tube(ALU, p0, p1, B['d'] / 2, seg=16)
M.box(ALU, (p1[0], (ROOF_N + yb) / 2 + 0.3, p1[2]), (B['d'] * 1.1, yb - ROOF_N + 0.6, B['d'] * 1.1))   # drop into the roof
for t in (0.25, 0.55, 0.85):                                                                         # steel saddles
    x, z = p0[0] + (p1[0] - p0[0]) * t, p0[2] + (p1[2] - p0[2]) * t
    rot = math.atan2(-(p1[2] - p0[2]), p1[0] - p0[0])
    M.box(STEEL, (x, (ROOF_N + yb - B['d'] / 2) / 2, z), (0.2, yb - B['d'] / 2 - ROOF_N, B['d'] * 0.9), rot)
pts = RJ['pipe']['pts']
pr = RJ['pipe']['d'] / 2
py = ROOF_S + 0.7
for (xa, za), (xb, zb) in zip(pts, pts[1:]):
    tube(STEEL, (xa, py, za), (xb, py, zb), pr, seg=8)
    for t in (0.2, 0.5, 0.8):
        x, z = xa + (xb - xa) * t, za + (zb - za) * t
        M.box(STEEL, (x, (ROOF_S + py) / 2, z), (0.08, py - ROOF_S, 0.4))
# hatches and vents
for (x, z, w, d) in RJ['hatches']:
    yr = ROOF_S if side((x, z)) > 0 else ROOF_N
    M.box(STEEL, (x, yr + 0.35, z), (w, 0.7, d), faces=('+x', '-x', '+y', '+z', '-z'))
for (x, z, d) in RJ['vents']:
    yr = ROOF_S if side((x, z)) > 0 else ROOF_N
    M.cyl(ALU, x, z, d / 2, yr, yr + 0.9, seg=10)
    M.cyl(ALU, x, z, d / 2 + 0.15, yr + 0.9, yr + 1.1, seg=10)

ob = M.build('heating_plant')
print('HEATING TRIS', bkit.tris(ob), 'materials', len(ob.data.materials))
bpy.ops.wm.save_mainfile()
