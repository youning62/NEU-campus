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
    m.arc(LBL, 1.0, 1.62, 55, 305, 0.1, 0.42, 8)      # photo x760: the curved modular sofas are a brighter blue
    m.arc(LBL, 1.62, 1.76, 55, 305, 0.1, 0.88, 8)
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
# ---------------------------------------------------------------------------------------------- F2 layout helpers
LANE = 1.3          # >= 1.2 m walking lane between furniture groups
WALL = 0.3          # gap left to room edges (too narrow to walk into)
# local footprint [lx0, lx1, ly0, ly1] of each cluster kind (scale 1)
FOOT = {'A': (-1.76, 1.5, -1.76, 1.76), 'B': (-1.62, 1.62, -1.15, 1.15), 'C': (-1.4, 0.8, -1.75, 1.75)}


def _rect_of(room):
    pts = _G.rpoly(room)
    return (min(p[0] for p in pts), max(p[0] for p in pts), min(p[1] for p in pts), max(p[1] for p in pts))


def _poly_umax(poly, v):
    xs = []
    n = len(poly)
    for i in range(n):
        (a, b), (c, d) = poly[i], poly[(i + 1) % n]
        if (b > v) != (d > v): xs.append(a + (v - b) * (c - a) / (d - b))
    return max(xs) if xs else -1e9


def _foot(kind, a, s, cu, cv):
    """plan AABB (u0, u1, v0, v1) of a cluster (rotations are multiples of 90 deg)"""
    x0, x1, y0, y1 = (f * s for f in FOOT[kind])
    pts = [loc(cu, cv, a, x, y) for x in (x0, x1) for y in (y0, y1)]
    return (min(p[0] for p in pts), max(p[0] for p in pts), min(p[1] for p in pts), max(p[1] for p in pts))


def _push_rect(c, r, gap):
    """minimal axis push of cluster c (dict with u, v, box) out of rect r expanded by gap; returns True if moved"""
    b = c['box'](c['u'], c['v'])
    ov_u = min(b[1], r[1] + gap) - max(b[0], r[0] - gap)
    ov_v = min(b[3], r[3] + gap) - max(b[2], r[2] - gap)
    if ov_u <= 0.02 or ov_v <= 0.02: return False
    cu, cv = (b[0] + b[1]) / 2, (b[2] + b[3]) / 2; ru, rv = (r[0] + r[1]) / 2, (r[2] + r[3]) / 2
    if ov_u < ov_v: c['u'] += min(ov_u, 0.1) * (1 if cu >= ru else -1)
    else: c['v'] += min(ov_v, 0.1) * (1 if cv >= rv else -1)
    return True


def layout(clusters, keep_rects, ellipse):
    """relax cluster centres until they sit inside their room (WALL margin), outside every keep-out rect, LANE apart,
    and outside the spiral keep-out ellipse (cu, cv, ru, rv)."""
    for it in range(600):
        moved = False
        for c in clusters:
            b = c['box'](c['u'], c['v']); room = c['room']
            r = _rect_of(room); poly = _G.rpoly(room)
            umax = min(_poly_umax(poly, b[2] + 0.01), _poly_umax(poly, (b[2] + b[3]) / 2), _poly_umax(poly, b[3] - 0.01))
            lim = (r[0] + WALL, min(r[1], umax) - WALL, r[2] + WALL, r[3] - WALL)
            for k, s in ((0, 1), (1, -1), (2, 1), (3, -1)):
                d = (lim[k] - b[k]) * s
                if d > 0.02:
                    if k < 2: c['u'] += s * min(d, 0.1)
                    else: c['v'] += s * min(d, 0.1)
                    moved = True
            for kr, gap in keep_rects:
                moved |= _push_rect(c, kr, gap)
            for o in clusters:            # symmetric: both clusters of an overlapping pair move apart
                if o is c: continue
                u, v = c['u'], c['v']
                if _push_rect(c, o['box'](o['u'], o['v']), LANE):
                    du, dv = (c['u'] - u) / 2, (c['v'] - v) / 2
                    c['u'] -= du; c['v'] -= dv; o['u'] -= du; o['v'] -= dv; moved = True
            eu, ev, eru, erv = ellipse
            b = c['box'](c['u'], c['v'])
            if any(((u - eu) / eru) ** 2 + ((v - ev) / erv) ** 2 < 1 for u in (b[0], (b[0] + b[1]) / 2, b[1]) for v in (b[2], (b[2] + b[3]) / 2, b[3])):
                d = math.hypot(c['u'] - eu, c['v'] - ev) or 1
                c['u'] += (c['u'] - eu) / d * 0.05; c['v'] += (c['v'] - ev) / d * 0.05; moved = True
        if not moved: break
    return it


def table_pair(T, name, u, v, y, along_u=True, d=0.68):
    """round table + 2 cafe chairs facing each other (along u or v); COL_ box over the group"""
    place(T['table'], name, u, v, y)
    for s in (-1, 1):
        if along_u: place(T['chair'], name + '_chair', u + s * d, v, y, math.pi if s > 0 else 0.0)
        else: place(T['chair'], name + '_chair', u, v + s * d, y, -s * math.pi / 2)
    hu, hv = (d + 0.25, 0.5) if along_u else (0.5, d + 0.25)
    col_rect(f'{name}_{u:.1f}_{v:.1f}', u - hu, u + hu, v - hv, v + hv, y, y + 1.0)
    return (u - hu, u + hu, v - hv, v + hv)


# ---------------------------------------------------------------------------------------------- F2 lounges
def cluster(T, kind, cu, cv, a, s, y):
    sc = (s, s, 1)
    L = lambda lx, ly: loc(cu, cv, a, lx * s, ly * s)
    if kind == 'A':
        place(T['ringsofa'], 'ring_sofa', cu, cv, y, a, sc)
        place(T['table'], 'table', cu, cv, y, a)
        place(T['pouf'], 'pouf', *L(1.25, 0.0), y)
    elif kind == 'B':
        place(T['sofa'], 'sofa', *L(-1.6, 0), y, a, sc)
        place(T['sofa'], 'sofa', *L(1.6, 0), y, a + math.pi, sc)
        place(T['table'], 'table', *L(0, 0.45), y, a)
        for lx, ly in ((-0.4, -0.55), (0.4, -0.55), (0.0, -0.9)):
            place(T['pouf'], 'pouf', *L(lx, ly), y)
    else:   # 'C': mesh-back bench at local -X, 2 tables + yellow side table towards +X
        ox = -0.95
        place(T['meshbench'], 'mesh_bench', *L(ox - 0.2, 0), y, a, sc)
        for ly in (-0.62, 0.62):
            place(T['table'], 'table', *L(ox + 1.25, ly), y, a)
        place(T['side'], 'side_table', *L(ox + 0.55, 1.55), y)
    x0, x1, y0, y1 = (f * s for f in FOOT[kind])
    col_obb(f'cl{kind}', cu, cv, a, x0 + 0.05, x1 - 0.05, y0 + 0.05, y1 - 0.05, y, y + 1.0)


# per anchor of G.F('ideation_clusters') (in plan order): kind, plan rotation (deg), scale.
#   ideation (3, shallow room on the overlook): compact; spiral lounge (2); east lounge (3)
CLUSTER_STYLE = [('A', 0, 0.8), ('B', 0, 1.0), ('C', -90, 0.8), ('A', 0, 1.0), ('B', 90, 1.0),
                 ('C', 180, 1.0), ('A', 180, 1.0), ('B', 90, 1.0)]


def f2_room_of(u, v):
    for rid in ('ideation', 'spiral_lounge', 'cafe', 'east_lounge', 'f2_walk_w'):
        if _G.pip(u, v, _G.rpoly(_G.room(rid))): return rid
    return None


def lounges(T, extra_keep):
    G = _G; y = G.Y('f2')
    sp_c = G.stair('spiral')['center']
    ide = _rect_of(G.room('ideation')); cafe_r = _rect_of(G.room('cafe')); corr = _rect_of(G.room('f2_corridor'))
    keep = [(corr, 0.0), (cafe_r, LANE)] + [(r, LANE - 0.05) for r in extra_keep]
    for e in G.PLAN['elevators']:
        if 'f2' not in e['levels']: continue
        c = e['core']; fu, fv = e['door_face']
        keep.append((c, 0.0))
        u0, u1, v0, v1 = c                      # 1.5 m clear in front of the elevator doors
        front = ((u0 - 1.5, u0, v0, v1) if fu < 0 else (u1, u1 + 1.5, v0, v1) if fu > 0 else
                 (u0, u1, v0 - 1.5, v0) if fv < 0 else (u0, u1, v1, v1 + 1.5))
        keep.append((front, 0.0))
    for cu, cv in G.PLAN['columns_round']:
        keep.append(((cu - 0.35, cu + 0.35, cv - 0.35, cv + 0.35), 0.0))
    # spiral stair mouth (stairs zone: walk-on corner faces -v at the oval's south end): keep u 18.5..23 free to it
    keep.append(((sp_c[0] - 2.25, sp_c[0] + 2.25, corr[3], sp_c[1]), 0.0))
    # bridge door of the east lounge (PNF L2): keep its approach free (room note: u 35-40.6, v 40-44.5)
    keep.append(((35.0, 41.5, 39.5, 45.5), 0.0))
    # 1. ideation: 2-person tables along the overlook glass (v = ideation v0), evenly spaced
    n = 4; sp = (ide[1] - ide[0]) / n; tv = ide[2] + 0.62
    for i in range(n):
        keep.append((table_pair(T, 'ide_table', ide[0] + sp * (i + 0.5), tv, y), LANE))
    # 2. cafe bistro tables in the east lounge strip east of the cafe (chairs along v), see notes
    cr = G.F('cafe_counter')[0]
    bu = (cafe_r[1] + _poly_umax(G.rpoly(G.room('east_lounge')), cafe_r[2] + 3)) / 2
    for i in range(4):
        keep.append((table_pair(T, 'bistro', bu, cafe_r[2] + 1.0 + i * 2.6, y, along_u=False), LANE - 0.05))
    # 3. clusters
    sp_ = G.stair('spiral')
    ell = (sp_['center'][0], sp_['center'][1], sp_['ru'] + 1.0, sp_['rv'] + 1.0)
    cl = []
    for i, (u, v) in enumerate(G.F('ideation_clusters')):
        kind, rot, s = CLUSTER_STYLE[i % len(CLUSTER_STYLE)]
        a = math.radians(rot)
        cl.append({'u': u, 'v': v, 'au': u, 'av': v, 'kind': kind, 'a': a, 's': s, 'room': G.room(f2_room_of(u, v) or 'east_lounge'),
                   'box': (lambda kind, a, s: (lambda cu, cv: _foot(kind, a, s, cu, cv)))(kind, a, s)})
    it = layout(cl, keep, ell)
    for c in cl:
        cluster(T, c['kind'], c['u'], c['v'], c['a'], c['s'], y)
    print(f'[commons] layout iterations {it}; clusters (anchor -> placed):',
          [(c['kind'], (c['au'], c['av']), (round(c['u'], 2), round(c['v'], 2))) for c in cl])
    return cl


def lounge_chairs(T):
    """4 navy lounge chairs: 2 + side table at the south end of f2_walk_w (anchor lounge_f2_south), 2 + side table facing
    the east-lounge TV"""
    G = _G; y = G.Y('f2')
    w = _rect_of(G.room('f2_walk_w'))
    au, av = G.F('lounge_f2_south')[0]
    u = min(max(au, w[0] + 0.45), w[1] - 0.45); v0 = max(av, w[2])      # anchor clamped into the walkway (notes #2)
    cu = w[0] + 0.08                                                   # backs to the west wall, facing the stair hall
    for k in (0, 1):
        place(T['lounge'], 'lounge_s', cu, v0 + 0.5 + k * 1.3, y, 0.0)
    place(T['side'], 'side_s', cu + 0.35, v0 + 1.15, y)
    col_rect('lounge_s', w[0], w[1], v0, v0 + 2.25, y, y + 1.0)          # alcove at the dead end: full width
    el = G.rpoly(G.room('east_lounge')); eu0 = min(p[0] for p in el)
    tu, tv = eu0, 45.0
    for s in (-1, 1):
        place(T['lounge'], 'lounge_e', tu + 3.0, tv + s * 0.45, y, math.pi)               # facing -u (the TV)
    place(T['side'], 'side_e', tu + 2.55, tv + 1.15, y)
    col_rect('lounge_e', tu + 2.2, tu + 3.05, tv - 0.85, tv + 1.4, y, y + 1.0)
    return [(tu + 2.2, tu + 3.05, tv - 0.85, tv + 1.4)]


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
    corr = _rect_of(G.room('f2_corridor')); cm = (corr[2] + corr[3]) / 2
    fs = G.stair('front_stair')['rect']; hu = (fs[0] + fs[1]) / 2
    # 1. broad elliptical ring around the spiral stair foot (photo x760: grey band around the white oval)
    ri_u, ri_v, w = 4.6, 3.5, 0.9
    _K.slab(f'{P}band_ring', _M['terrazzo_band'], _K.ellipse(cu, cv, ri_u + w, ri_v + w, 48), [_K.ellipse(cu, cv, ri_u, ri_v, 48)], y2, y2 + 0.004)
    # 2. front-stair top -> along the corridor -> sweeps into the ring
    band('band_corr', [(hu, fs[3] + 0.4), (hu + 2.0, cm - 0.2), (cu - 11.0, cm + 0.4), (cu - 6.5, cm + 0.6), (cu - 4.6, cv - 3.6)], 0.8, y2 + 0.001)
    # 3. ring -> cafe front -> east (bridge-side) door
    cafe = G.F('cafe_counter')[0]; de = G.door('east')
    band('band_cafe', [(cu + 4.9, cv - 2.6), (cafe[0] - 0.8, cafe[2] - 1.6), (cafe[1] + 1.0, cm), (de['in'][0], de['in'][1])], 0.7, y2 + 0.002)
    # 4. ideation: corridor -> sweeping along the overlook
    ide = _rect_of(G.room('ideation'))
    band('band_ide', [(ide[0] + 0.4, ide[2] + 2.25), (ide[0] + 6.0, ide[2] + 1.95), (ide[1] - 0.4, ide[2] + 2.15)], 0.6, y2 + 0.003)
    # 5. ground: main vestibule -> west part of the stair hall -> corr_main
    hall = _rect_of(G.room('lobby')); vm = _rect_of(G.room('vest_main'))
    lu = (G.F('welcome_desk')[0][1] + fs[0]) / 2          # lane between the welcome desk and the stair
    cmg = _rect_of(G.room('corr_main')); cgm = (cmg[2] + cmg[3]) / 2
    band('band_hall', [(G.door('main')['in'][0], vm[3] + 0.15), (lu, vm[3] + 2.2), (lu, fs[2] + 2.0), (lu, hall[3] - 0.6),
                       (lu - 1.0, cgm), (lu - 4.0, cgm)], 0.9, y0)


# ---------------------------------------------------------------------------------------------- cafe
def cafe():
    G = _G; M = _M; y = G.Y('f2')
    u0, u1, v0, v1 = G.F('cafe_counter')[0]       # straight run along u, front facing -v
    room = _rect_of(G.room('cafe'))
    d = 0.75; h = 1.05; ret = 1.5
    # L counter: 6 m run (front at v0) + 1.5 m return at the east end (running +v)
    G.ubox(f'{P}counter_run', M['wood'], u0, u1, y, y + h - 0.04, v0, v0 + d)
    G.ubox(f'{P}counter_ret', M['wood'], u1 - d, u1, y, y + h - 0.04, v0 + d, v0 + ret)
    G.ubox(f'{P}counter_top_run', M['terrazzo_band'], u0 - 0.03, u1 + 0.05, y + h - 0.04, y + h, v0 - 0.05, v0 + d + 0.02)
    G.ubox(f'{P}counter_top_ret', M['terrazzo_band'], u1 - d - 0.02, u1 + 0.05, y + h - 0.04, y + h, v0 + d + 0.02, v0 + ret)
    G.ubox(f'{P}counter_kick', M['sign_dark'], u0, u1, y, y + 0.1, v0 - 0.01, v0)
    # pastry case (west end of the counter), 2 espresso machines + register
    G.ubox(f'{P}pastry_base', M['steel'], u0 + 0.3, u0 + 2.1, y + h, y + h + 0.06, v0 + 0.02, v0 + 0.7)
    G.ubox(f'{P}pastry_glass', M['glass'], u0 + 0.32, u0 + 2.08, y + h + 0.06, y + h + 0.5, v0 + 0.04, v0 + 0.68)
    G.ubox(f'{P}pastry_shelf', M['wood'], u0 + 0.35, u0 + 2.05, y + h + 0.25, y + h + 0.27, v0 + 0.1, v0 + 0.62)
    for k, uu in enumerate((u0 + 3.4, u0 + 4.4)):
        G.ubox(f'{P}espresso_{k}', M['steel'], uu, uu + 0.75, y + h, y + h + 0.5, v0 + 0.25, v0 + 0.7)
        G.ubox(f'{P}espresso_top_{k}', M['sign_dark'], uu, uu + 0.75, y + h + 0.5, y + h + 0.53, v0 + 0.25, v0 + 0.7)
    G.ubox(f'{P}register', M['sign_dark'], u0 + 2.5, u0 + 2.9, y + h, y + h + 0.3, v0 + 0.3, v0 + 0.5)
    # back bar along the cafe's north side (v = room v1, u 30..37): base cabinets + top + open shelves + fridge
    bv = room[3] - 0.12; ba, bb = room[0] + 0.5, room[1] - 0.5
    G.ubox(f'{P}backbar_base', M['wood'], ba, bb, y, y + 0.9, bv - 0.62, bv)
    G.ubox(f'{P}backbar_top', M['terrazzo_band'], ba, bb, y + 0.9, y + 0.94, bv - 0.66, bv)
    G.ubox(f'{P}backbar_kick', M['sign_dark'], ba, bb, y, y + 0.1, bv - 0.63, bv - 0.62)
    for k, hh in enumerate((1.55, 2.0)):
        G.ubox(f'{P}shelf_{k}', M['wood'], ba + 0.5, bb - 1.7, y + hh, y + hh + 0.04, bv - 0.3, bv)
    G.ubox(f'{P}backbar_fridge', M['steel'], bb - 1.2, bb, y, y + 1.9, bv - 0.62, bv)
    for k in range(6):   # cups / jars on the shelves
        uu = ba + 0.9 + k * 0.85
        G.ubox(f'{P}jar_{k}', M['wall_white'] if k % 2 else M['sign_dark'], uu, uu + 0.35, y + 1.59, y + 1.8, bv - 0.22, bv - 0.05)
    # wall behind the back bar (the cafe is an open area of the east lounge): a white screen wall up to the slats (8.8)
    G.ubox(f'{P}backbar_wall', M['wall_white'], ba - 0.1, bb + 0.1, y, 8.8, bv, bv + 0.12)
    # 3 menu boards at 7.2..8.2 + CAFE sign
    mb = (bb - ba - 0.8) / 3
    for k in range(3):
        a = ba + 0.4 + k * mb + 0.1; b = a + mb - 0.2
        G.ubox(f'{P}menu_{k}', M['sign_dark'], a, b, 7.2, 8.2, bv - 0.05, bv)
        for j in range(5):
            ln = (b - a - 0.3) * (0.9 if j == 0 else 0.55 + 0.3 * ((j * 7 + k * 3) % 5) / 4)
            yy = 8.0 - 0.17 * j - (0.04 if j else 0)
            G.ubox(f'{P}menu_{k}_l{j}', M['light'], a + 0.15, a + 0.15 + ln, yy - (0.05 if j == 0 else 0.03), yy, bv - 0.06, bv - 0.05)
    G.utext(f'{P}cafe_sign', M['light'], 'CAFE', (ba + bb) / 2, bv - 0.04, 8.28, (0, -1), 0.4, depth=0.04)
    G.utext(f'{P}cafe_sign_front', M['light'], 'CAFE', (u0 + u1) / 2, v0 - 0.02, y + 0.45, (0, -1), 0.3, depth=0.02)
    # colliders
    col_rect('counter_run', u0 - 0.03, u1 + 0.05, v0 - 0.05, v0 + d + 0.02, y, y + 1.2)
    col_rect('counter_ret', u1 - d - 0.02, u1 + 0.05, v0 + d, v0 + ret, y, y + 1.2)
    col_rect('backbar', ba - 0.1, bb + 0.1, bv - 0.66, bv + 0.12, y, y + 2.2)


def tvs():
    G = _G; M = _M; y = G.Y('f2')
    sl = _rect_of(G.room('spiral_lounge'))
    um, vf = (sl[0] + sl[1]) / 2 - 1.2, sl[3]            # spiral_lounge north wall, u ~19
    G.ubox(f'{P}tv1_panel', M['wall_dark'], um - 1.1, um + 1.1, y + 0.9, y + 2.6, vf - 0.03, vf + 0.1)
    G.ubox(f'{P}tv1', M['sign_dark'], um - 0.82, um + 0.82, y + 1.35, y + 2.3, vf - 0.09, vf - 0.03)
    el = G.rpoly(G.room('east_lounge')); ue = min(p[0] for p in el); ve = 45.0   # east lounge inner (west) wall
    G.ubox(f'{P}tv2_panel', M['wall_dark'], ue - 0.1, ue + 0.03, y + 0.9, y + 2.6, ve - 1.1, ve + 1.1)
    G.ubox(f'{P}tv2', M['sign_dark'], ue + 0.03, ue + 0.09, y + 1.35, y + 2.3, ve - 0.82, ve + 0.82)


# ---------------------------------------------------------------------------------------------- ground stair hall
def lobby(T):
    G = _G; M = _M; y = G.Y('ground')
    hall = _rect_of(G.room('lobby')); vm = _rect_of(G.room('vest_main'))
    # welcome desk: straight along the west wall, front facing +u, white body, grey terrazzo top, 2 monitors
    u0, u1, v0, v1 = G.F('welcome_desk')[0]
    du = 0.7; fu = u1 - du                                       # desk body u1-0.7..u1 (staff sit behind, at u0..fu)
    G.ubox(f'{P}desk_body', M['wall_white'], fu, u1, y, y + 1.0, v0, v1)
    G.ubox(f'{P}desk_top', M['terrazzo_band'], fu - 0.05, u1 + 0.05, y + 1.0, y + 1.05, v0 - 0.05, v1 + 0.05)
    G.ubox(f'{P}desk_kick', M['sign_dark'], u1, u1 + 0.01, y, y + 0.1, v0, v1)
    G.ubox(f'{P}desk_work', M['wall_white'], fu - 0.45, fu, y + 0.7, y + 0.74, v0 + 0.1, v1 - 0.1)
    G.ubox(f'{P}desk_return', M['wall_white'], u0, fu, y, y + 1.0, v1 - 0.6, v1)
    for k, vv in enumerate(((v0 + v1) / 2 - 0.8, (v0 + v1) / 2 + 0.6)):
        G.ubox(f'{P}desk_monitor_{k}', M['sign_dark'], fu - 0.04, fu, y + 1.08, y + 1.45, vv, vv + 0.6)
        G.ubox(f'{P}desk_mstand_{k}', M['sign_dark'], fu - 0.12, fu, y + 1.05, y + 1.1, vv + 0.26, vv + 0.34)
    col_rect('desk', fu - 0.05, u1 + 0.05, v0 - 0.05, v1 + 0.05, y, y + 1.2)
    col_rect('desk_ret', u0, fu, v1 - 0.6, v1, y, y + 1.2)
    # 2 benches along the west wall at lobby_benches (wood top on steel legs)
    L, W = 2.0, 0.5
    for i, (u, v) in enumerate(G.F('lobby_benches')):
        r = (u - W / 2, u + W / 2, v - L / 2, v + L / 2)
        G.ubox(f'{P}bench_top_{i}', M['wood'], r[0], r[1], y + 0.4, y + 0.46, r[2], r[3])
        for s in (0.12, 0.88):
            vv = r[2] + (r[3] - r[2]) * s
            G.ubox(f'{P}bench_leg_{i}_{s}', M['steel'], r[0] + 0.04, r[1] - 0.04, y, y + 0.4, vv - 0.03, vv + 0.03)
        col_rect(f'bench_{i}', r[0], r[1], r[2], r[3], y, y + 0.9)
    # free-standing digital directory just inside the vestibule, against the west wall, facing +u
    ku, kv = hall[0] + 0.25, vm[3] + 0.5
    G.ubox(f'{P}directory', M['sign_dark'], ku - 0.06, ku + 0.06, y + 0.05, y + 1.95, kv - 0.35, kv + 0.35)
    G.ubox(f'{P}directory_foot', M['sign_dark'], ku - 0.2, ku + 0.2, y, y + 0.05, kv - 0.25, kv + 0.25)
    G.ubox(f'{P}directory_screen', M['wall_dark'], ku + 0.06, ku + 0.065, y + 0.7, y + 1.85, kv - 0.28, kv + 0.28)
    col_rect('directory', ku - 0.2, ku + 0.2, kv - 0.35, kv + 0.35, y, y + 2.0)


# ---------------------------------------------------------------------------------------------- makerspace (visual only)
def makerspace(T):
    G = _G; M = _M; y = G.Y('f2')
    mk = _rect_of(G.room('makerspace'))                 # glass on v0 (corridor side) and u1 (spiral lounge side)
    vb0 = mk[2] + 1.8; vb1 = vb0 + 1.0
    n = 4; sp = (mk[1] - mk[0] - 2.5) / n
    for i in range(n):
        uc = mk[0] + 1.0 + sp * (i + 0.5)
        G.ubox(f'{P}mk_bench_{i}', M['wood'], uc - 1.5, uc + 1.5, y + 0.86, y + 0.92, vb0, vb1)
        for s in (-1.4, 1.4):
            G.ubox(f'{P}mk_leg_{i}_{s}', M['wall_white'], uc + s - 0.04, uc + s + 0.04, y, y + 0.86, vb0 + 0.05, vb1 - 0.05)
        G.ubox(f'{P}mk_rail_{i}', M['wall_white'], uc - 1.4, uc + 1.4, y + 0.15, y + 0.2, (vb0 + vb1) / 2 - 0.02, (vb0 + vb1) / 2 + 0.02)
        for s in (-0.8, 0.8):
            for vv in (vb0 - 0.35, vb1 + 0.35):
                place(T['stool'], 'mk_stool', uc + s, vv, y)
    # second row of 2 benches seen through the u1 glass (spiral lounge side), along v
    for i, vc in enumerate((mk[2] + 5.5, mk[2] + 9.0)):
        uc = mk[1] - 2.2
        G.ubox(f'{P}mk_bench2_{i}', M['wood'], uc - 0.5, uc + 0.5, y + 0.86, y + 0.92, vc - 1.5, vc + 1.5)
        for s in (-1.4, 1.4):
            G.ubox(f'{P}mk_leg2_{i}_{s}', M['wall_white'], uc - 0.45, uc + 0.45, y, y + 0.86, vc + s - 0.04, vc + s + 0.04)
        for s in (-0.8, 0.8):
            for uu in (uc - 0.85, uc + 0.85):
                place(T['stool'], 'mk_stool', uu, vc + s, y)
    # tool wall (steel pegboard + dark tools) on the north wall, 2 laser cutters along the west part
    bw = mk[3] - 0.15
    G.ubox(f'{P}mk_toolwall', M['steel'], mk[0] + 4.0, mk[0] + 10.0, y + 0.9, y + 2.6, bw - 0.03, bw)
    for k in range(8):
        uu = mk[0] + 4.4 + k * 0.7
        G.ubox(f'{P}mk_tool_{k}', M['sign_dark'], uu, uu + 0.08, y + 1.5 + 0.2 * (k % 3), y + 2.2, bw - 0.06, bw - 0.03)
    for k in range(2):
        uu = mk[0] + 11.0 + k * 1.8
        G.ubox(f'{P}mk_laser_{k}', M['wall_white'], uu, uu + 1.4, y, y + 1.0, bw - 1.0, bw - 0.1)
        G.ubox(f'{P}mk_laser_lid_{k}', M['sign_dark'], uu + 0.05, uu + 1.35, y + 1.0, y + 1.08, bw - 0.95, bw - 0.15)
    G.utext(f'{P}mk_sign', M['light'], 'MAKERSPACE', (mk[0] + mk[1]) / 2, mk[2] - 0.15, y + 2.3, (0, -1), 0.26, depth=0.01)


def build(bk, G, M, K):
    global _G, _M, _K
    _G, _M, _K = G, M, K
    T = protos()
    extra = lounge_chairs(T)
    lounges(T, extra)
    pendants(T)
    floor_bands()
    cafe()
    tvs()
    lobby(T)
    makerspace(T)
