"""Curry L2 part B (zone-l2.md): Indoor Quad furniture and fit-out (the pit is excluded until Q1).

Positions: QP p8 symbols, pixel-detected by colour (table fill #eaedef, red #d71400, dark #3d3d3d, tan #eec591) in
IQ-000.png (git-ignored reference) -> centre / bbox px below, mapped with Z.QP.  The detection script and the full table
with uv are in research/interiors/curry-student-center/l2-notes.md ("Trace").
Not built: the 24 four-tops QP y 177-331 (they stand on the pit level: packet "Pit ~40'x78'", "Pit existing seating 90";
see notes N-2 / Q1), bleachers, pit stairs, pit floor, the wide stair (Q3).
Names: visible L2_QUAD_*, helpers COL_L2_*.  Furniture = linked duplicates of one mesh per prototype.
"""
import math, random, bpy

Z = M = G = bk = None

# ---- QP symbols (px).  four-tops: quad_w, 3 rows x 7 (QP y 577 / 623 / 670)
FOUR_PX = [(462.5, 577.5), (533.5, 577.5), (601.5, 577.5), (667.0, 577.0), (727.0, 578.0), (787.0, 578.0), (846.0, 578.0),
           (462.5, 623.5), (533.5, 623.4), (601.5, 623.5), (668.5, 623.5), (728.0, 622.5), (788.0, 622.5), (847.0, 622.5),
           (462.5, 673.0), (533.5, 673.0), (601.5, 673.0), (668.5, 668.0), (729.0, 667.5), (789.0, 667.5), (848.0, 667.5)]
# two-tops along the gallery edge (QP y ~746), chairs on the +-v sides
TWO_PX = [(286.5, 747.0), (346.5, 746.5), (437.0, 747.0), (500.0, 746.0), (593.5, 747.0), (657.0, 747.5),
          (755.5, 747.0), (809.0, 746.5), (889.0, 745.0)]
# sofa modules: (colour, cx, cy, bbox x0, y0, x1, y1, principal angle deg (px), elongation)
SOFA = [
    # pods at the column pairs (QP 376/1025 x 200/303)
    ('red', 384.0, 228.5, 378, 223, 390, 234, 0, 1.0), ('red', 400.5, 232.0, 393, 223, 408, 241, 90, 1.19),
    ('red', 400.5, 254.5, 393, 245, 408, 264, 90, 1.25), ('red', 400.5, 276.0, 393, 267, 408, 285, 90, 1.19),
    ('red', 384.0, 281.0, 378, 275, 390, 287, 0, 1.0),
    ('red', 1018.5, 229.5, 1013, 224, 1024, 235, 0, 1.0), ('red', 1001.5, 234.5, 994, 225, 1009, 244, 90, 1.25),
    ('red', 1001.5, 256.5, 994, 247, 1009, 266, 90, 1.25), ('red', 1001.5, 278.5, 994, 269, 1009, 288, 90, 1.25),
    ('red', 1018.5, 282.5, 1013, 277, 1024, 288, 0, 1.0),
    # SW pods (QP 980-1110 x 600-665)
    ('red', 1003.0, 605.5, 997, 600, 1009, 611, 0, 1.0), ('red', 986.5, 610.5, 979, 601, 994, 620, 90, 1.25),
    ('red', 986.5, 632.5, 979, 623, 994, 642, 90, 1.25), ('red', 986.5, 655.0, 979, 646, 994, 664, 90, 1.19),
    ('red', 1003.0, 658.5, 997, 653, 1009, 664, 0, 1.0),
    ('red', 1078.5, 605.5, 1073, 600, 1084, 611, 0, 1.0), ('red', 1095.5, 609.0, 1088, 600, 1103, 618, 90, 1.19),
    ('red', 1095.5, 631.0, 1088, 622, 1103, 640, 90, 1.19), ('red', 1095.5, 653.0, 1088, 644, 1103, 662, 90, 1.19),
    ('red', 1078.5, 657.5, 1073, 652, 1084, 663, 0, 1.0),
    # north lounge (QP 80-235 x 325-515)
    ('dark', 115.0, 332.5, 106, 325, 124, 340, 0, 1.19), ('dark', 139.5, 332.5, 130, 325, 149, 340, 0, 1.25),
    ('dark', 163.5, 332.5, 154, 325, 173, 340, 0, 1.25),
    ('dark', 88.5, 359.0, 81, 350, 96, 368, 90, 1.19), ('dark', 88.5, 385.0, 81, 376, 96, 394, 90, 1.19),
    ('dark', 88.5, 411.5, 81, 402, 96, 421, 90, 1.25), ('dark', 88.5, 436.5, 81, 427, 96, 446, 90, 1.25),
    ('dark', 88.5, 461.0, 81, 452, 96, 470, 90, 1.19), ('dark', 89.5, 487.0, 82, 478, 97, 496, 90, 1.19),
    ('red', 115.0, 380.5, 106, 373, 124, 388, 0, 1.19), ('red', 139.0, 380.5, 130, 373, 148, 388, 0, 1.19),
    ('red', 163.5, 380.5, 154, 373, 173, 388, 0, 1.25), ('red', 115.0, 401.5, 106, 394, 124, 409, 0, 1.19),
    ('red', 139.0, 401.5, 130, 394, 148, 409, 0, 1.19), ('red', 163.5, 401.5, 154, 394, 173, 409, 0, 1.25),
    ('red', 115.0, 482.5, 106, 475, 124, 490, 0, 1.19), ('red', 139.0, 482.5, 130, 475, 148, 490, 0, 1.19),
    ('red', 163.5, 482.5, 154, 475, 173, 490, 0, 1.25),
    ('dark', 115.0, 503.5, 106, 496, 124, 511, 0, 1.19), ('dark', 139.5, 503.5, 130, 496, 149, 511, 0, 1.25),
    ('dark', 163.5, 503.5, 154, 496, 173, 511, 0, 1.25),
    ('red', 205.5, 355.5, 198, 346, 213, 365, 90, 1.25), ('red', 224.5, 355.5, 217, 346, 232, 365, 90, 1.25),
    ('red', 205.5, 380.0, 198, 371, 213, 389, 90, 1.19), ('red', 224.5, 380.0, 217, 371, 232, 389, 90, 1.19),
    ('red', 205.5, 401.5, 198, 392, 213, 411, 90, 1.25), ('red', 224.5, 401.5, 217, 392, 232, 411, 90, 1.25),
    ('red', 205.5, 455.5, 198, 446, 213, 465, 90, 1.25), ('red', 224.5, 455.5, 217, 446, 232, 465, 90, 1.25),
    ('red', 205.5, 479.0, 198, 470, 213, 488, 90, 1.19), ('red', 224.5, 479.0, 217, 470, 232, 488, 90, 1.19),
    ('red', 205.5, 504.0, 198, 495, 213, 513, 90, 1.19), ('red', 224.5, 504.0, 217, 495, 232, 513, 90, 1.19),
    # quad_nw (QP 80-210 x 545-600, the two dark units follow the bench curve)
    ('red', 89.5, 557.5, 82, 548, 97, 567, 90, 1.25), ('red', 89.5, 585.0, 82, 576, 97, 594, 90, 1.19),
    ('dark', 115.0, 592.5, 106, 585, 124, 600, 0, 1.19), ('dark', 142.5, 592.5, 133, 585, 152, 600, 0, 1.25),
    ('dark', 170.7, 583.5, 160, 574, 182, 593, 165.7, 1.23), ('dark', 196.7, 573.8, 185, 563, 208, 585, 151.1, 1.22),
]
TAN_PX = [(375.0, 245.0), (1018.0, 246.0), (375.0, 264.0), (1028.0, 265.0), (205.0, 332.0), (139.0, 359.0), (157.0, 359.0),
          (149.5, 432.0), (126.0, 446.5), (143.0, 455.5), (115.0, 556.5), (139.0, 568.0), (1003.0, 622.0), (1069.0, 622.0),
          (1013.0, 641.0), (1069.0, 641.0)]
# curved bench / low wall (QP 78-228 x 575-632): centreline of the drawn band, depth ~19 px = 0.74 m
BENCH_PX = [(80, 620), (115, 617), (150, 611), (185, 600), (227, 586)]
PX_M = 1 / 25.61

PROTO = {}
def _join(objs, name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join(); o = bpy.context.view_layer.objects.active
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    me = o.data; me.name = name
    bpy.data.objects.remove(o, do_unlink=True)
    return me

def _b(mat, x0, x1, y0, y1, z0, z1, rot=0.0, piv=None):
    return bk.box('L2_QUAD_proto_part', mat, x0, x1, y0, y1, z0, z1, rot_y=rot, pivot=piv)

def _chair(x, z, out):
    """simple chair (seat, back, pedestal) at (x, z), back on the side `out` (rad in the xz plane)"""
    D, S = M['dark_metal'], M['steel']; r = -out
    return [_b(D, x - 0.21, x + 0.21, 0.43, 0.47, z - 0.21, z + 0.21, r, (x, z)),
            _b(D, x + 0.17, x + 0.21, 0.47, 0.86, z - 0.21, z + 0.21, r, (x, z)),
            _b(S, x - 0.025, x + 0.025, 0.0, 0.43, z - 0.025, z + 0.025)]

def build_protos():
    W, S = M['trim_white'], M['steel']
    def table():
        return [_b(W, -0.375, 0.375, 0.72, 0.75, -0.375, 0.375), _b(S, -0.03, 0.03, 0.0, 0.72, -0.03, 0.03),
                _b(S, -0.25, 0.25, 0.0, 0.03, -0.25, 0.25)]
    objs = table()
    for (x, z, f) in ((0.6, 0, 0), (-0.6, 0, math.pi), (0, 0.6, math.pi / 2), (0, -0.6, -math.pi / 2)):
        objs += _chair(x, z, f)
    PROTO['four'] = _join(objs, 'L2_QUAD_four')
    objs = table()
    for (x, z, f) in ((0.6, 0, 0), (-0.6, 0, math.pi)):
        objs += _chair(x, z, f)
    PROTO['two'] = _join(objs, 'L2_QUAD_two')

def inst(proto, u, v, yaw_uv=0.0):
    o = bpy.data.objects.new(Z.nm('L2_QUAD_F_' + proto), PROTO[proto]); bpy.context.collection.objects.link(o)
    x, z = G.W(u, v); o.location = (x, -z, Z.L2); o.rotation_euler = (0, 0, G.ROT + yaw_uv)
    return o

def px_dir(cx, cy, ang):
    """unit plan vector of the image direction `ang` (deg, image x/y axes) at px (cx, cy)"""
    a = math.radians(ang)
    p0 = Z.QP(cx, cy); p1 = Z.QP(cx + math.cos(a), cy + math.sin(a))
    du, dv = p1[0] - p0[0], p1[1] - p0[1]; L = math.hypot(du, dv)
    return du / L, dv / L

def build_sofas():
    tans = [Z.QP(*p) for p in TAN_PX]
    for (col, cx, cy, x0, y0, x1, y1, ang, el) in SOFA:
        mat = M['neu_red'] if col == 'red' else M['floor_dark']
        c = Z.QP(cx, cy)
        if ang in (0, 90):          # axis-aligned: exact bbox
            lx, ly = (x1 - x0 + 1) * PX_M, (y1 - y0 + 1) * PX_M
            L, Sh = (lx, ly) if ang == 0 else (ly, lx)
        else:
            n = (x1 - x0) * (y1 - y0) * 0.62; L = math.sqrt(n * el) * PX_M; Sh = math.sqrt(n / el) * PX_M
        eu, ev = px_dir(cx, cy, ang)                 # long axis
        nu, nv = -ev, eu                             # short axis
        # back on the long edge facing away from the low tables near it (centroid of tan tables within 3 m)
        near = [t for t in tans if math.dist(t, c) < 3.0] or [min(tans, key=lambda t: math.dist(t, c))]
        tu = sum(t[0] for t in near) / len(near) - c[0]; tv = sum(t[1] for t in near) / len(near) - c[1]
        sgn = -1 if (tu * nu + tv * nv) > 0 else 1
        a = (c[0] - eu * L / 2, c[1] - ev * L / 2); b = (c[0] + eu * L / 2, c[1] + ev * L / 2)
        Z.seg('L2_QUAD_sofa', mat, a, b, Sh, Z.L2, Z.L2 + 0.42)
        off = sgn * (Sh / 2 - 0.09)
        Z.seg('L2_QUAD_sofa_back', mat, (a[0] + nu * off, a[1] + nv * off), (b[0] + nu * off, b[1] + nv * off), 0.18, Z.L2 + 0.42, Z.L2 + 0.82)
    for p in tans:
        Z.box('L2_QUAD_low_table', M['wood_light'], p[0] - 0.17, p[0] + 0.17, Z.L2, Z.L2 + 0.45, p[1] - 0.17, p[1] + 0.17)
    # colliders: one box per cluster of neighbouring modules (bbox gap <= 8 px; QP draws ~3 px seams) in uv
    cl = []
    for s in SOFA:
        bb = list(s[3:7])
        hit = [k for k, c in enumerate(cl) if bb[0] <= c[2] + 8 and c[0] <= bb[2] + 8 and bb[1] <= c[3] + 8 and c[1] <= bb[3] + 8]
        for k in sorted(hit, reverse=True):
            c = cl.pop(k); bb = [min(bb[0], c[0]), min(bb[1], c[1]), max(bb[2], c[2]), max(bb[3], c[3])]
        cl.append(bb)
    for (x0, y0, x1, y1) in cl:
        p, q = Z.QP(x0, y0), Z.QP(x1 + 1, y1 + 1)
        Z.box('COL_L2_sofa', None, min(p[0], q[0]), max(p[0], q[0]), Z.L2 - 0.1, Z.L2 + 1.2, min(p[1], q[1]), max(p[1], q[1]))
    return len(cl)

def rail(name, a, b, h=1.05, glass=True, ledge=False):
    """glass + steel guard (N1: frameless glass, stainless top rail); visual only (colliders: l2_shell / here)"""
    L = math.dist(a, b); n = max(1, int(L / 1.6))
    if glass: Z.seg('L2_QUAD_' + name + '_glass', M['glass'], a, b, 0.03, Z.L2, Z.L2 + h - 0.05)
    Z.seg('L2_QUAD_' + name + '_top', M['steel'], a, b, 0.06, Z.L2 + h - 0.05, Z.L2 + h)
    if ledge: Z.seg('L2_QUAD_' + name + '_ledge', M['wood_light'], a, b, 0.28, Z.L2 + h, Z.L2 + h + 0.04)
    for k in range(n + 1):
        t = k / n; p = (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)
        Z.box('L2_QUAD_' + name + '_post', M['steel'], p[0] - 0.03, p[0] + 0.03, Z.L2, Z.L2 + h, p[1] - 0.03, p[1] + 0.03)

def build(bk_, G_, M_, Z_):
    global Z, M, G, bk
    Z, M, G, bk = Z_, M_, G_, bk_
    build_protos()
    L2, CE = Z.L2, Z.L2_CEIL
    ncol = 0
    # ---- quad_w: 21 four-tops (QP), chairs on all four sides
    for p in FOUR_PX:
        u, v = Z.QP(*p); inst('four', u, v)
        Z.box('COL_L2_table', None, u - 0.4, u + 0.4, L2 - 0.1, L2 + 1.0, v - 0.4, v + 0.4); ncol += 1
    # ---- gallery 2-tops (QP y ~746) on the counter rail at the QP gallery line (y 757, u 7.82)
    uG = Z.QP(600, 757)[0]
    for p in TWO_PX:
        u, v = Z.QP(*p); inst('two', u, v, math.pi / 2)
        Z.box('COL_L2_table', None, u - 0.4, u + 0.4, L2 - 0.1, L2 + 1.0, v - 0.4, v + 0.4); ncol += 1
    V0, V1, VV0, VV1 = Z.VOID
    rail('gallery', (uG, VV0), (uG, VV1), ledge=True)
    Z.box('COL_L2_gallery', None, V1, uG + 0.1, L2 - 0.1, L2 + 2.4, VV0, VV1); ncol += 1
    # ---- sofas, low tables (QP colour symbols)
    ncol += build_sofas()
    # ---- curved bench / low wall (QP 78-228 x 575-632): trim_white body, wood_light top, colliders per chord
    pts = [Z.QP(*p) for p in BENCH_PX]
    for a, b in zip(pts, pts[1:]):
        Z.seg('L2_QUAD_bench', M['trim_white'], a, b, 0.74, L2, L2 + 0.42)
        Z.seg('L2_QUAD_bench_top', M['wood_light'], a, b, 0.8, L2 + 0.42, L2 + 0.47)
        Z.seg('COL_L2_bench', None, a, b, 0.74, L2 - 0.1, L2 + 1.0); ncol += 1
    # ---- pit fence (Q1): glass + steel 1.05 m on the pit edges traced by l2_shell (its colliders)
    for k, (a, b) in enumerate(getattr(Z, 'PIT_EDGES', [])):
        rail('pit_rail', a, b)
    # ---- carpet bars (N1: sparse neu_red bars + floor_dark rectangles, ~10 % of the carpet); fixed seed, inside rooms
    T = lambda y: Z.QP(600, y)[0]; S = lambda x: Z.QP(x, 500)[1]
    rooms = [(Z.VOID[1] + 1.2, T(520) - 0.2, 11.0, 40.5), (T(757) + 0.4, T(520) - 0.2, S(1110) + 0.3, 10.4),
             (T(520) + 0.2, T(178) - 0.3, 34.6, 40.4), (T(729) + 0.2, T(520) - 0.2, 41.8, 47.2), (T(520) + 0.2, T(225) - 0.3, 40.9, 47.1),
             (T(520) + 0.2, T(190) - 0.3, S(1110) + 0.3, S(1010) - 0.2)]
    rng = random.Random(2016)
    quads_red, quads_dark = [], []
    for (u0, u1, v0, v1) in rooms:
        area = (u1 - u0) * (v1 - v0); acc = 0.0
        while acc < 0.10 * area:
            dark = rng.random() < 0.4
            a_, b_ = (rng.uniform(0.9, 1.5), rng.uniform(1.8, 2.6)) if dark else (rng.uniform(0.22, 0.32), rng.uniform(1.2, 2.4))
            if rng.random() < 0.5: a_, b_ = b_, a_
            if a_ > u1 - u0 - 0.2 or b_ > v1 - v0 - 0.2: continue
            u = rng.uniform(u0, u1 - a_); v = rng.uniform(v0, v1 - b_)
            (quads_dark if dark else quads_red).append([(u, v), (u + a_, v), (u + a_, v + b_), (u, v + b_)]); acc += a_ * b_
    import l2_shell as SH
    SH.Z = Z; SH.G = G; SH.M = M
    SH.mesh_quads('L2_QUAD_carpet_red', M['neu_red'], quads_red, L2 + 0.004, up=True)
    SH.mesh_quads('L2_QUAD_carpet_dark', M['floor_dark'], quads_dark, L2 + 0.003, up=True)
    # ---- coffered ceiling over quad_e (YV Atrium): red 0.6 m squares in a 1.2 m white grid at L2_CEIL, downlights between
    cu0, cu1, cv0, cv1 = T(330) + 0.05, T(178) - 0.05, S(990), S(247)
    cof, dl = [], []
    nu, nv = int((cu1 - cu0) / 1.2), int((cv1 - cv0) / 1.2)
    ou, ov = cu0 + ((cu1 - cu0) - nu * 1.2) / 2, cv0 + ((cv1 - cv0) - nv * 1.2) / 2
    for i in range(nu):
        for j in range(nv):
            u, v = ou + 1.2 * i + 0.6, ov + 1.2 * j + 0.6
            cof.append([(u - 0.3, v - 0.3), (u + 0.3, v - 0.3), (u + 0.3, v + 0.3), (u - 0.3, v + 0.3)])
            if i % 2 == 1 and j % 2 == 1:
                dl.append(SH.disc_quads(u - 0.6, v - 0.6, 0.1))
    SH.mesh_quads('L2_QUAD_coffer', M['neu_red'], cof, CE - 0.01)
    SH.mesh_quads('L2_QUAD_coffer_light', M['light'], dl, CE - 0.012)
    print(f'[l2 quad] four-tops {len(FOUR_PX)}, two-tops {len(TWO_PX)}, sofa modules {len(SOFA)}, coffers {len(cof)}, '
          f'carpet bars {len(quads_red)}+{len(quads_dark)}, COL {ncol}')
