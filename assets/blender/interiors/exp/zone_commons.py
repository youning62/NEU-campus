"""EXP interior, zone COMMONS (prefix C_): furniture + fit-out of the F2 cafe / Ideation level, the ground lobby and the
makerspace seen through the F2 glass.  Brief: research/interiors/exp/zone-commons.md (rules: zone-common.md).

Every position comes from plan.json (G.F(...), G.room, G.stair, G.door, G.PLAN['elevators']); only small furniture
dimensions are local constants.  Repeated furniture (tables, chairs, poufs, sofas, globes, stools) is built ONCE as a
local-coordinate prototype mesh and placed as linked duplicates (stay instanced in the GLB).
Prototype local frame: +X = plan direction rotated by `a` from +u, +Y = 90 deg further (towards +v for a = 0), +Z up.
"""
import math

import bpy

P = 'C_'
NAV, LBL, YEL, WOOD, DARK = 'fabric_blue', 'fabric_light', 'accent_yellow', 'wood', 'sign_dark'
_G = _M = _K = None
_n = [0]


def _nm(s):
    _n[0] += 1
    return f'{P}{s}_{_n[0]}'


# ---------------------------------------------------------------------------------------------- local mesh builder
class MB:
    """small mesh builder in prototype-local coordinates (metres, Z up); one material slot per palette key used."""

    def __init__(self):
        self.v, self.f, self.fm, self.keys = [], [], [], []

    def _mi(self, key):
        if key not in self.keys: self.keys.append(key)
        return self.keys.index(key)

    def _face(self, key, idx):
        self.f.append(tuple(idx)); self.fm.append(self._mi(key))

    def box(self, key, x0, x1, y0, y1, z0, z1):
        b = len(self.v)
        for z in (z0, z1):
            for x, y in ((x0, y0), (x1, y0), (x1, y1), (x0, y1)): self.v.append((x, y, z))
        for q in ((0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)):
            self._face(key, [b + i for i in q])

    def poly_prism(self, key, pts, z0, z1, top=True, bottom=True):
        b = len(self.v); n = len(pts)
        for z in (z0, z1):
            for x, y in pts: self.v.append((x, y, z))
        if bottom: self._face(key, [b + i for i in range(n)][::-1])
        if top: self._face(key, [b + n + i for i in range(n)])
        for i in range(n):
            j = (i + 1) % n; self._face(key, (b + i, b + j, b + n + j, b + n + i))

    def cyl(self, key, cx, cy, r, z0, z1, seg=12, bottom=False):
        self.poly_prism(key, [(cx + r * math.cos(2 * math.pi * k / seg), cy + r * math.sin(2 * math.pi * k / seg)) for k in range(seg)],
                        z0, z1, bottom=bottom)

    def arc(self, key, ri, ro, a0, a1, z0, z1, seg, cx=0.0, cy=0.0):
        """ring sector (angles in degrees, CCW from local +X) as a closed prism"""
        A = [math.radians(a0 + (a1 - a0) * k / seg) for k in range(seg + 1)]
        pts = [(cx + ro * math.cos(a), cy + ro * math.sin(a)) for a in A] + [(cx + ri * math.cos(a), cy + ri * math.sin(a)) for a in A[::-1]]
        # split into convex quads (one per segment) so the n-gon caps triangulate cleanly
        for k in range(seg):
            q = [(cx + ro * math.cos(A[k]), cy + ro * math.sin(A[k])), (cx + ro * math.cos(A[k + 1]), cy + ro * math.sin(A[k + 1])),
                 (cx + ri * math.cos(A[k + 1]), cy + ri * math.sin(A[k + 1])), (cx + ri * math.cos(A[k]), cy + ri * math.sin(A[k]))]
            self.poly_prism(key, q, z0, z1)
        return pts

    def sphere(self, key, cz, r, nu=12, nv=8):
        b = len(self.v)
        self.v.append((0, 0, cz - r))
        for j in range(1, nv):
            t = math.pi * j / nv - math.pi / 2
            for i in range(nu):
                a = 2 * math.pi * i / nu; self.v.append((r * math.cos(t) * math.cos(a), r * math.cos(t) * math.sin(a), cz + r * math.sin(t)))
        top = len(self.v); self.v.append((0, 0, cz + r))
        ring = lambda j, i: b + 1 + (j - 1) * nu + i % nu
        for i in range(nu): self._face(key, (b, ring(1, i + 1), ring(1, i)))
        for j in range(1, nv - 1):
            for i in range(nu): self._face(key, (ring(j, i), ring(j, i + 1), ring(j + 1, i + 1), ring(j + 1, i)))
        for i in range(nu): self._face(key, (ring(nv - 1, i), ring(nv - 1, i + 1), top))

    def mesh(self, name):
        import bmesh
        me = bpy.data.meshes.new(name); me.from_pydata(self.v, [], self.f); me.update()
        for i, p in enumerate(me.polygons): p.material_index = self.fm[i]
        for k in self.keys: me.materials.append(_M[k])
        bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
        return me


def place(me, name, u, v, y, a=0.0, scale=None):
    """object using mesh `me` (linked duplicate when used more than once) at plan (u, v), floor y, rotated a rad in plan"""
    o = bpy.data.objects.new(_nm(name), me); bpy.context.collection.objects.link(o)
    x, z = _G.W(u, v)
    o.location = (x, -z, y); o.rotation_euler = (0, 0, _G.ROT + a)
    if scale: o.scale = scale
    return o


def loc(cu, cv, a, lx, ly):
    """plan point of a prototype-local offset (lx, ly) for an instance at (cu, cv) rotated a"""
    c, s = math.cos(a), math.sin(a)
    return cu + lx * c - ly * s, cv + lx * s + ly * c


def col_obb(name, cu, cv, a, lx0, lx1, ly0, ly1, y0, y1):
    """COL_ oriented box covering the local rect [lx0,lx1] x [ly0,ly1] of an instance at (cu, cv) rotated a"""
    ym = (ly0 + ly1) / 2; t = ly1 - ly0
    A = loc(cu, cv, a, lx0, ym); B = loc(cu, cv, a, lx1, ym)
    ex, ev = math.cos(a), math.sin(a)
    sh = (ev * t / 2, -ex * t / 2)          # useg puts the thickness to the LEFT of a->b: shift right by t/2
    A = (A[0] + sh[0], A[1] + sh[1]); B = (B[0] + sh[0], B[1] + sh[1])
    return _K.col_seg(f'COL_{P}{name}', A, B, y0, y1, t)


def col_rect(name, u0, u1, v0, v1, y0, y1):
    return _G.ubox(f'COL_{P}{name}', None, u0, u1, y0, y1, v0, v1)


def band(name, pts, w, y, n=10):
    """flat terrazzo inlay band (0.004 thick) along a smooth Catmull-Rom curve through plan points pts, width w"""
    def cr(p0, p1, p2, p3, t):
        return tuple(0.5 * (2 * p1[i] + (-p0[i] + p2[i]) * t + (2 * p0[i] - 5 * p1[i] + 4 * p2[i] - p3[i]) * t * t
                            + (-p0[i] + 3 * p1[i] - 3 * p2[i] + p3[i]) * t ** 3) for i in (0, 1))
    Q = [pts[0]] + list(pts) + [pts[-1]]
    c = [cr(Q[i - 1], Q[i], Q[i + 1], Q[i + 2], k / n) for i in range(1, len(Q) - 2) for k in range(n)] + [pts[-1]]
    L, R = [], []
    for i, p in enumerate(c):
        a, b = c[max(0, i - 1)], c[min(len(c) - 1, i + 1)]
        du, dv = b[0] - a[0], b[1] - a[1]; l = math.hypot(du, dv) or 1
        nu, nv = -dv / l * w / 2, du / l * w / 2
        L.append((p[0] + nu, p[1] + nv)); R.append((p[0] - nu, p[1] - nv))
    out = []
    for i in range(len(c) - 1):    # one convex quad slab per step: robust against self-touching tessellation
        out.append(_K.slab(f'{P}{name}_{i}', _M['terrazzo_band'], [L[i], R[i], R[i + 1], L[i + 1]], [], y, y + 0.004))
    return out


# ---------------------------------------------------------------------------------------------- prototypes
def protos():
    T = {}
    m = MB(); m.cyl(WOOD, 0, 0, 0.45, 0.71, 0.75, 16); m.cyl(DARK, 0, 0, 0.045, 0.03, 0.71, 6); m.cyl(DARK, 0, 0, 0.26, 0, 0.03, 8)
    T['table'] = m.mesh('C_proto_table')
    m = MB(); m.cyl(LBL, 0, 0, 0.24, 0, 0.45, 12)
    T['pouf'] = m.mesh('C_proto_pouf')
    m = MB(); m.cyl(YEL, 0, 0, 0.22, 0.47, 0.5, 12); m.cyl(YEL, 0, 0, 0.035, 0.0, 0.47, 6); m.cyl(YEL, 0, 0, 0.18, 0, 0.02, 8)
    T['side'] = m.mesh('C_proto_side_table')
    m = MB()   # cafe chair, faces local +X
    m.box(NAV, -0.22, 0.23, -0.22, 0.22, 0.42, 0.48); m.box(NAV, -0.25, -0.2, -0.22, 0.22, 0.48, 0.88)
    m.box(DARK, -0.03, 0.03, -0.03, 0.03, 0.02, 0.42); m.box(DARK, -0.2, 0.2, -0.03, 0.03, 0, 0.02)
    T['chair'] = m.mesh('C_proto_chair')
    m = MB()   # high-back navy sofa, 2.2 long (local Y), back at x 0, seat towards +X
    m.box(DARK, 0.05, 0.75, -1.05, 1.05, 0, 0.1)
    m.box(NAV, 0, 0.18, -1.1, 1.1, 0.1, 1.2); m.box(NAV, 0.18, 0.8, -1.0, 1.0, 0.1, 0.42)
    for y0 in (-1.1, 0.98): m.box(NAV, 0.18, 0.8, y0, y0 + 0.12, 0.1, 0.62)
    T['sofa'] = m.mesh('C_proto_sofa')
    m = MB()   # lounge chair (ground lobby), faces +X
    m.box(DARK, 0.05, 0.7, -0.33, 0.33, 0, 0.08)
    m.box(NAV, 0, 0.75, -0.38, 0.38, 0.08, 0.4); m.box(NAV, 0, 0.16, -0.38, 0.38, 0.4, 0.82)
    for y0 in (-0.38, 0.26): m.box(NAV, 0.16, 0.75, y0, y0 + 0.12, 0.4, 0.6)
    T['lounge'] = m.mesh('C_proto_lounge')
    m = MB(); m.sphere('light', 0, 0.3, 12, 8)
    T['globe'] = m.mesh('C_proto_globe')
    m = MB(); m.box('steel', -0.006, 0.006, -0.006, 0.006, 0, 1)
    T['rod'] = m.mesh('C_proto_rod')
    m = MB(); m.cyl(LBL, 0, 0, 0.18, 0.6, 0.66, 8); m.cyl(DARK, 0, 0, 0.03, 0, 0.6, 4)
    T['stool'] = m.mesh('C_proto_stool')
    # cluster type A: curved navy sofa ring (open towards local +X) around a round table
    m = MB()
    m.arc(DARK, 1.12, 1.55, 55, 305, 0, 0.1, 8)
    m.arc(NAV, 1.0, 1.62, 55, 305, 0.1, 0.42, 8)
    m.arc(NAV, 1.62, 1.76, 55, 305, 0.1, 0.88, 8)
    T['ringsofa'] = m.mesh('C_proto_ring_sofa')
    # cluster type C: mesh-back curved bench (two 1.6 m segments), concave towards local +X, centre of curvature (2.2, 0)
    m = MB()
    for a0, a1 in ((141, 179.4), (180.6, 219)):
        m.arc(NAV, 1.6, 2.2, a0, a1, 0.12, 0.44, 4, cx=2.2)
        m.arc(LBL, 2.2, 2.27, a0, a1, 0.12, 1.08, 4, cx=2.2)
        for aa in (a0 + 4, a1 - 4):
            for r in (1.7, 2.12):
                x, y = 2.2 + r * math.cos(math.radians(aa)), r * math.sin(math.radians(aa))
                m.box(DARK, x - 0.02, x + 0.02, y - 0.02, y + 0.02, 0, 0.12)
    T['meshbench'] = m.mesh('C_proto_mesh_bench')
    return T


# ---------------------------------------------------------------------------------------------- F2 Ideation
def cluster(T, kind, cu, cv, a, y):
    """returns the local half extents used for its COL_ box"""
    if kind == 'A':
        place(T['ringsofa'], 'ring_sofa', cu, cv, y, a)
        place(T['table'], 'table', cu, cv, y, a)
        place(T['pouf'], 'pouf', *loc(cu, cv, a, 1.25, 0.0), y)
        col_obb('ring', cu, cv, a, -1.7, 1.45, -1.7, 1.7, y, y + 1.0)
    elif kind == 'B':
        place(T['sofa'], 'sofa', *loc(cu, cv, a, -1.6, 0), y, a)
        place(T['sofa'], 'sofa', *loc(cu, cv, a, 1.6, 0), y, a + math.pi)
        place(T['table'], 'table', *loc(cu, cv, a, 0, 0.45), y, a)
        for lx, ly in ((-0.3, -0.62), (0.32, -0.8), (0.0, 1.5)):
            place(T['pouf'], 'pouf', *loc(cu, cv, a, lx, ly), y)
        col_obb('pair', cu, cv, a, -1.62, 1.62, -1.15, 1.15, y, y + 1.0)
        col_obb('pouf', cu, cv, a, -0.55, 0.55, -1.1, 1.75, y, y + 1.0)
    else:   # 'C': bench at local -X, tables + yellow side table towards +X; group centred on (cu, cv)
        ox = -0.95
        place(T['meshbench'], 'mesh_bench', *loc(cu, cv, a, ox - 0.2, 0), y, a)
        for ly in (-0.62, 0.62):
            place(T['table'], 'table', *loc(cu, cv, a, ox + 1.25, ly), y, a)
        place(T['side'], 'side_table', *loc(cu, cv, a, ox + 0.6, 1.95), y)
        col_obb('bench', cu, cv, a, ox - 0.45, ox + 1.75, -1.75, 1.75, y, y + 1.0)


def ideation(T):
    G = _G; y = G.Y('f2')
    core = G.room('elev_g')['rect']           # u 15.5..21.5, v 32..41.5, doors face +u
    door_clear = core[1] + 2.5
    sp = G.stair('spiral'); keep_u, keep_v = sp['ru'] + 1.0, sp['rv'] + 1.0
    kinds = 'ABCAB'
    # per-cluster plan rotation (deg): opening/seat side faces the nearest walking lane
    rots = (-90, 0, 180, 0, 90)
    half = {'A': 1.75, 'B': 1.75, 'C': 1.2}
    placed = []
    for i, (u, v) in enumerate(G.F('ideation_clusters')):
        k = kinds[i % len(kinds)]; h = half[k]
        if core[2] - h < v < core[3] + h:                  # beside the elevator core: keep the door fronts / west lane free
            if u > core[1]: u = max(u, door_clear + h)
            else: u = min(u, core[0] - 1.25 - h)
        # spiral stair base: stay >= 1.0 m clear of the stair oval (check the footprint corners)
        cu, cv = sp['center']
        for _ in range(40):
            if all(((u + du - cu) / keep_u) ** 2 + ((v + dv - cv) / keep_v) ** 2 > 1 for du in (-h, 0, h) for dv in (-h, 0, h)): break
            d = math.hypot(u - cu, v - cv); u += (u - cu) / d * 0.1; v += (v - cv) / d * 0.1
        cluster(T, k, u, v, math.radians(rots[i % len(rots)]), y)
        placed.append((k, round(u, 2), round(v, 2)))
    print('[commons] clusters', placed)
    # loose round tables + 2 chairs: 3 along the robotics overlook glass (u 30.3), 3 along the lobby-void guard (v 12)
    ov = G.room('robotics')['poly']; ou = min(p[0] for p in ov)            # 30.3
    vg = G.void('lobby_void')['rect'][3]                                     # 12.0
    so = G.void('stair_open')['rect']                                         # u 12..17
    for v in (13.6, 16.8, 20.0):
        u = ou - 1.7
        place(T['table'], 'table_ov', u, v, y)
        for s in (-1, 1): place(T['chair'], 'chair_ov', u, v + s * 0.72, y, math.pi / 2 * (-s))
        col_rect(f'ovtable_{v}', u - 0.5, u + 0.5, v - 1.0, v + 1.0, y, y + 1.0)
    for u in (so[1] + 1.8, so[1] + 4.8, so[1] + 7.8):
        v = vg + 1.4
        place(T['table'], 'table_gd', u, v, y)
        for s in (-1, 1): place(T['chair'], 'chair_gd', u + s * 0.72, v, y, math.pi if s > 0 else 0.0)
        col_rect(f'gdtable_{u}', u - 1.0, u + 1.0, v - 0.5, v + 0.5, y, y + 1.0)


def pendants(T):
    G = _G; top = 8.85
    drops = (7.35, 7.7, 7.2, 7.55, 7.8, 7.4)
    for i, (u, v) in enumerate(G.F('pendant_globes')):
        cy = drops[i % len(drops)]
        place(T['globe'], 'globe', u, v, cy)
        place(T['rod'], 'rod', u, v, cy + 0.3, 0, scale=(1, 1, top - cy - 0.3))


def floor_bands():
    G = _G; y2 = G.Y('f2'); y0 = G.Y('ground')
    cu, cv = G.stair('spiral')['center']
    core = G.room('elev_g')['rect']
    # 1. broad elliptical ring around the spiral stair base (photo x760: grey band around the white oval)
    ri_u, ri_v, w = 4.6, 3.5, 0.9
    ro_v = min(ri_v + w, core[2] - 0.15 - cv)
    _K.slab(f'{P}band_ring', _M['terrazzo_band'], _K.ellipse(cu, cv, ri_u + w, ro_v, 48), [_K.ellipse(cu, cv, ri_u, ri_v, 48)], y2, y2 + 0.004)
    # 2. front-stair head -> sweeps into the ring
    fs = G.stair('front_stair'); hu = (fs['rect'][0] + fs['rect'][1]) / 2; hv = fs['rect'][3]
    band('band_stair', [(hu, hv + 0.6), (hu + 0.6, hv + 3.5), (cu - 3.2, cv - 4.4)], 0.8, y2 + 0.001)
    # 3. cafe front -> along the lobby-void edge -> robotics overlook
    cafe = G.F('cafe_counter')[0]; ou = 30.3 - 0.6
    band('band_overlook', [(cafe[1] + 0.9, cafe[2] + 3.0), (hu + 2.5, hv + 1.9), (hu + 8.0, hv + 0.4), (ou, hv - 0.3)], 0.7, y2 + 0.002)
    # 4. ground lobby: front-stair foot -> Columbus door -> on to link_n
    d = G.door('columbus'); dl = d['door_line'][1] + d['vestibule']['depth']; wu = d['glass'][0] - d['opening_w'] / 2
    ln = G.room('link_n')['rect']; lu = (ln[0] + ln[1]) / 2
    desk = G.F('security_desk')[0]
    pts = [(hu, fs['rect'][2] - 0.7), (wu - 1.2, fs['rect'][2] - 0.35), (wu - 0.6, dl + 0.3), (d['glass'][0] - 0.6, dl + 2.4),
           (desk[0] - 1.3, desk[2] - 1.0), (desk[0] - 1.0, desk[3] + 4.0), (lu, ln[2] - 2.0), (lu, ln[2] + 1.5)]
    band('band_lobby', pts, 1.0, y0)


# ---------------------------------------------------------------------------------------------- cafe
def cafe():
    G = _G; M = _M; y = G.Y('f2')
    u0, u1, v0, v1 = G.F('cafe_counter')[0]       # 5..10.5, 15..22
    room = G.room('cafe')['rect']                  # 4..11, 13..24
    d = 0.75; h = 1.05
    # L counter: long front run facing +u (customers) + short return along v0 facing -v (pastry end)
    G.ubox(f'{P}counter_run', M['wood'], u1 - d, u1, y, y + h - 0.04, v0, v1)
    G.ubox(f'{P}counter_ret', M['wood'], u0 + 2.0, u1 - d, y, y + h - 0.04, v0, v0 + d)
    G.ubox(f'{P}counter_top_run', M['terrazzo_band'], u1 - d - 0.02, u1 + 0.05, y + h - 0.04, y + h, v0 - 0.05, v1 + 0.03)
    G.ubox(f'{P}counter_top_ret', M['terrazzo_band'], u0 + 1.97, u1 - d, y + h - 0.04, y + h, v0 - 0.05, v0 + d + 0.02)
    G.ubox(f'{P}counter_kick', M['sign_dark'], u1 + 0.001, u1 + 0.01, y, y + 0.1, v0, v1)
    # pastry case on the counter (south end) + 2 espresso machines + register
    G.ubox(f'{P}pastry_base', M['steel'], u1 - 0.7, u1 - 0.02, y + h, y + h + 0.06, v0 + 0.9, v0 + 2.7)
    G.ubox(f'{P}pastry_glass', M['glass'], u1 - 0.68, u1 - 0.04, y + h + 0.06, y + h + 0.5, v0 + 0.92, v0 + 2.68)
    G.ubox(f'{P}pastry_shelf', M['wood'], u1 - 0.62, u1 - 0.1, y + h + 0.25, y + h + 0.27, v0 + 0.95, v0 + 2.65)
    for k, vv in enumerate((v1 - 2.6, v1 - 1.4)):
        G.ubox(f'{P}espresso_{k}', M['steel'], u1 - 0.7, u1 - 0.25, y + h, y + h + 0.5, vv, vv + 0.75)
        G.ubox(f'{P}espresso_top_{k}', M['sign_dark'], u1 - 0.7, u1 - 0.25, y + h + 0.5, y + h + 0.53, vv, vv + 0.75)
    G.ubox(f'{P}register', M['sign_dark'], u1 - 0.5, u1 - 0.3, y + h, y + h + 0.3, v0 + 3.2, v0 + 3.6)
    # back bar along the west wall (u 4): base cabinets + top + open shelves
    bu = room[0] + 0.12; bv0, bv1 = room[2] + 1.0, room[3] - 1.0
    G.ubox(f'{P}backbar_base', M['wood'], bu, bu + 0.62, y, y + 0.9, bv0, bv1)
    G.ubox(f'{P}backbar_top', M['terrazzo_band'], bu, bu + 0.66, y + 0.9, y + 0.94, bv0, bv1)
    G.ubox(f'{P}backbar_kick', M['sign_dark'], bu + 0.62, bu + 0.63, y, y + 0.1, bv0, bv1)
    for k, hh in enumerate((1.55, 2.0)):
        G.ubox(f'{P}shelf_{k}', M['wood'], bu, bu + 0.3, y + hh, y + hh + 0.04, bv0 + 0.5, bv1 - 0.5)
    G.ubox(f'{P}backbar_fridge', M['steel'], bu, bu + 0.62, y, y + 1.9, bv1 - 1.2, bv1)
    for k in range(6):   # cups / jars on the shelves (small dark/white boxes)
        vv = bv0 + 0.9 + k * 1.15
        G.ubox(f'{P}jar_{k}', M['wall_white'] if k % 2 else M['sign_dark'], bu + 0.05, bu + 0.22, y + 1.59, y + 1.8, vv, vv + 0.35)
    # 3 menu boards at 7.2..8.2 + CAFE sign above
    mb = (bv1 - bv0 - 0.8) / 3
    for k in range(3):
        a = bv0 + 0.4 + k * mb + 0.1; b = a + mb - 0.2
        G.ubox(f'{P}menu_{k}', M['sign_dark'], bu, bu + 0.05, 7.2, 8.2, a, b)
        for j in range(5):
            ln = (b - a - 0.3) * (0.9 if j == 0 else 0.55 + 0.3 * ((j * 7 + k * 3) % 5) / 4)
            yy = 8.0 - 0.17 * j - (0.04 if j else 0)
            G.ubox(f'{P}menu_{k}_l{j}', M['light'], bu + 0.05, bu + 0.06, yy - (0.05 if j == 0 else 0.03), yy, a + 0.15, a + 0.15 + ln)
    G.utext(f'{P}cafe_sign', M['light'], 'CAFE', bu + 0.04, (bv0 + bv1) / 2, 8.25, (1, 0), 0.42, depth=0.04)
    # colliders: counter (run + return) and back bar
    col_rect('counter_run', u1 - d, u1 + 0.05, v0 - 0.05, v1 + 0.03, y, y + 1.2)
    col_rect('counter_ret', u0 + 1.97, u1 - d, v0 - 0.05, v0 + d + 0.02, y, y + 1.2)
    col_rect('backbar', bu, bu + 0.66, bv0, bv1, y, y + 2.2)


def tvs():
    G = _G; M = _M; y = G.Y('f2')
    core = G.room('elev_g')['rect']
    um = core[0] + 2.0; vf = core[2]                    # core south face (towards the spiral), left of centre
    G.ubox(f'{P}tv1_panel', M['wall_dark'], um - 1.1, um + 1.1, y + 0.9, y + 2.6, vf - 0.03, vf + 0.1)
    G.ubox(f'{P}tv1', M['sign_dark'], um - 0.82, um + 0.82, y + 1.35, y + 2.3, vf - 0.09, vf - 0.03)
    ue = 30.3 - 0.25; ve = 35.0                         # east wall (u 30.3, shell) between the 2 closed doors
    G.ubox(f'{P}tv2_panel', M['wall_dark'], ue, 30.3, y + 0.9, y + 2.6, ve - 1.1, ve + 1.1)
    G.ubox(f'{P}tv2', M['sign_dark'], ue - 0.06, ue, y + 1.35, y + 2.3, ve - 0.82, ve + 0.82)


# ---------------------------------------------------------------------------------------------- ground lobby
def lobby(T):
    G = _G; M = _M; y = G.Y('ground')
    # security / welcome desk: curved (convex towards -v, the entrance), white body, grey terrazzo top, 2 monitors
    u0, u1, v0, v1 = G.F('security_desk')[0]
    cu = (u0 + u1) / 2; ro = 3.2; ri = ro - 0.6; cv = v0 + ro
    th = math.degrees(math.asin((u1 - u0) / 2 / ro))
    m = MB()
    m.arc('wall_white', ri, ro, -90 - th, -90 + th, 0, 1.0, 8)
    m.arc('terrazzo_band', ri - 0.05, ro + 0.04, -90 - th - 1, -90 + th + 1, 1.0, 1.05, 8)
    m.arc('sign_dark', ri + 0.05, ro - 0.05, -90 - th, -90 + th, 0, 0.08, 8)
    place(m.mesh('C_desk'), 'security_desk', cu, cv, y)
    for s in (-0.7, 0.7):
        mu = cu + s; mv = cv - ri + 0.25
        G.ubox(f'{P}desk_monitor_{s}', M['sign_dark'], mu - 0.3, mu + 0.3, y + 1.08, y + 1.45, mv, mv + 0.04)
        G.ubox(f'{P}desk_mstand_{s}', M['sign_dark'], mu - 0.04, mu + 0.04, y + 1.05, y + 1.1, mv, mv + 0.12)
    for k in range(4):   # chord colliders along the arc
        a0 = math.radians(-90 - th + 2 * th * k / 4); a1 = math.radians(-90 - th + 2 * th * (k + 1) / 4)
        A = (cu + ro * math.cos(a0), cv + ro * math.sin(a0)); B = (cu + ro * math.cos(a1), cv + ro * math.sin(a1))
        _K.col_seg(f'COL_{P}desk_{k}', A, B, y, y + 1.2, 0.65, side=1)
    # 2 benches (wood top on steel legs). The vestibule of the Columbus door (shell) occupies the anchor area: benches
    # that would overlap it are turned along v and moved beside it (see commons-notes.md request #1).
    d = G.door('columbus'); vw = d['opening_w'] / 2
    vest = (d['door_line'][0] - vw, d['door_line'][0] + vw, d['door_line'][1], d['door_line'][1] + d['vestibule']['depth'])
    fs = G.stair('front_stair')['rect']
    for i, (u, v) in enumerate(G.F('lobby_benches')):
        L, W = 2.4, 0.5
        if vest[0] - L / 2 - 0.3 < u < vest[1] + L / 2 + 0.3:      # would hit the vestibule -> along v, beside it
            if u < d['door_line'][0]:      # west: against the east side of the front stair (keeps the stair-foot lane free)
                bu = fs[1] + 0.05 + W / 2; bv = fs[2] + 4.3
            else:
                bu = vest[1] + 1.4 + W / 2; bv = v
            r = (bu - W / 2, bu + W / 2, bv - L / 2, bv + L / 2)
        else:
            r = (u - L / 2, u + L / 2, v - W / 2, v + W / 2)
        G.ubox(f'{P}bench_top_{i}', M['wood'], r[0], r[1], y + 0.4, y + 0.46, r[2], r[3])
        along_v = r[3] - r[2] > r[1] - r[0]
        for s in (0.12, 0.88):
            if along_v:
                vv = r[2] + (r[3] - r[2]) * s
                G.ubox(f'{P}bench_leg_{i}_{s}', M['steel'], r[0] + 0.04, r[1] - 0.04, y, y + 0.4, vv - 0.03, vv + 0.03)
            else:
                uu = r[0] + (r[1] - r[0]) * s
                G.ubox(f'{P}bench_leg_{i}_{s}', M['steel'], uu - 0.03, uu + 0.03, y, y + 0.4, r[2] + 0.04, r[3] - 0.04)
        col_rect(f'bench_{i}', r[0], r[1], r[2], r[3], y, y + 0.9)
    # 4 navy lounge chairs facing the robotics glass wall (u 30.3), 2 yellow side tables between them
    gu = min(p[0] for p in G.room('robotics')['poly'])
    cu_ = gu - 2.1
    for k, v in enumerate((6.0, 6.95, 8.75, 9.7)):
        place(T['lounge'], 'lounge', cu_, v, y, 0.0)
    place(T['side'], 'side_lobby', cu_ + 0.4, 7.85, y)
    place(T['side'], 'side_lobby', cu_ + 0.4, 10.55, y)
    col_rect('lounge', cu_ - 0.1, cu_ + 0.85, 5.55, 10.85, y, y + 1.0)
    # free-standing digital directory (dark kiosk) facing the entrance
    ku, kv = fs[1] + 2.6, fs[2] + 11.0
    G.ubox(f'{P}directory', M['sign_dark'], ku - 0.45, ku + 0.45, y + 0.05, y + 1.95, kv, kv + 0.12)
    G.ubox(f'{P}directory_foot', M['sign_dark'], ku - 0.3, ku + 0.3, y, y + 0.05, kv - 0.2, kv + 0.32)
    G.ubox(f'{P}directory_screen', M['wall_dark'], ku - 0.36, ku + 0.36, y + 0.7, y + 1.85, kv - 0.005, kv)
    col_rect('directory', ku - 0.45, ku + 0.45, kv - 0.2, kv + 0.32, y, y + 2.0)


# ---------------------------------------------------------------------------------------------- makerspace (visual only)
def makerspace(T):
    G = _G; M = _M; y = G.Y('f2')
    mk = G.room('makerspace')['rect']; core = G.room('elev_g')['rect']
    vg = G.room('f2_commons')['rect'][3]          # glass line v 41
    vb0, vb1 = vg + 2.0, vg + 3.0                  # bench row
    for i, uc in enumerate((7.0, 11.8, core[1] + 2.6, core[1] + 6.4)):
        G.ubox(f'{P}mk_bench_{i}', M['wood'], uc - 1.5, uc + 1.5, y + 0.86, y + 0.92, vb0, vb1)
        for s in (-1.4, 1.4):
            G.ubox(f'{P}mk_leg_{i}_{s}', M['wall_white'], uc + s - 0.04, uc + s + 0.04, y, y + 0.86, vb0 + 0.05, vb1 - 0.05)
        G.ubox(f'{P}mk_rail_{i}', M['wall_white'], uc - 1.4, uc + 1.4, y + 0.15, y + 0.2, (vb0 + vb1) / 2 - 0.02, (vb0 + vb1) / 2 + 0.02)
        for s in (-0.8, 0.8):
            for vv in (vb0 - 0.35, vb1 + 0.35):
                place(T['stool'], 'mk_stool', uc + s, vv, y)
    # tool wall (steel pegboard + a few dark tools) on the back wall, 2 laser cutters
    bw = min(mk[3], vg + 6.0) - 0.15
    G.ubox(f'{P}mk_toolwall', M['steel'], 6.0, 12.0, y + 0.9, y + 2.6, bw - 0.03, bw)
    for k in range(8):
        uu = 6.4 + k * 0.7
        G.ubox(f'{P}mk_tool_{k}', M['sign_dark'], uu, uu + 0.08, y + 1.5 + 0.2 * (k % 3), y + 2.2, bw - 0.06, bw - 0.03)
    for k in range(2):
        uu = core[1] + 1.0 + k * 1.8
        G.ubox(f'{P}mk_laser_{k}', M['wall_white'], uu, uu + 1.4, y, y + 1.0, bw - 1.0, bw - 0.1)
        G.ubox(f'{P}mk_laser_lid_{k}', M['sign_dark'], uu + 0.05, uu + 1.35, y + 1.0, y + 1.08, bw - 0.95, bw - 0.15)
    G.utext(f'{P}mk_sign', M['light'], 'MAKERSPACE', 8.5, vg - 0.15, y + 2.3, (0, -1), 0.26, depth=0.01)


def build(bk, G, M, K):
    global _G, _M, _K
    _G, _M, _K = G, M, K
    T = protos()
    ideation(T)
    pendants(T)
    floor_bands()
    cafe()
    tvs()
    lobby(T)
    makerspace(T)
