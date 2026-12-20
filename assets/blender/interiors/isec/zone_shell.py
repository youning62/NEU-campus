"""ISEC zone 'shell' (prefix S_): ground slab + WALK_, terrazzo bands, drum ground glass with its doors, E connector + main
door + vestibule soffit, classroom frontage (8 doors, glass classrooms) + wood arcade soffit + IFACE fascia + round columns,
NW vestibule, west hall + auditorium 102 block (inferred), class box, board-formed curved wall, cafe enclosure.
Brief: research/interiors/isec/zone-shell.md; notes: research/interiors/isec/shell-notes.md.

Every position comes from plan.json (G.L / G.PU); local constants are door/frame sizes and heights only.
"""
import math

# ------------------------------------------------------------------------------------------------ constants
FLOOR = 0.05
HEAD = 5.25          # top of ground-floor walls / drum glass (L2 plate soffit = L2 - 0.6)
T_WALL = 0.2
DOOR_H = 2.75        # classroom door leaf height (photo ISEC_Classroom: tall wood doors)
GLASS_TOP = 3.0      # top of the classroom glass / start of the charcoal header (photo ISEC_Classroom)
CAFE_CEIL = 3.6
COL_H = 3.0          # height of the line colliders (y 0..3)
INSET = 0.12         # door units on the drum sit 0.12 m inside drum_in0 (clear of the exterior door heads)

bk = G = M = K = None
_n = {}


def nm(base):
    """unique object name with the S_ prefix"""
    k = _n.get(base, 0); _n[base] = k + 1
    return f'S_{base}_{k}'


# ------------------------------------------------------------------------------------------------ polyline helpers
def dist(a, b):
    return math.hypot(b[0] - a[0], b[1] - a[1])


def plen(pts):
    return sum(dist(a, b) for a, b in zip(pts, pts[1:]))


def cum(pts):
    out = [0.0]
    for a, b in zip(pts, pts[1:]): out.append(out[-1] + dist(a, b))
    return out


def at(pts, s):
    """point at arclength s"""
    c = cum(pts)
    s = max(0.0, min(c[-1], s))
    for i in range(len(pts) - 1):
        if s <= c[i + 1] or i == len(pts) - 2:
            L = c[i + 1] - c[i] or 1e-9; t = (s - c[i]) / L
            a, b = pts[i], pts[i + 1]
            return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)


def tangent(pts, s):
    a, b = at(pts, s - 0.05), at(pts, s + 0.05)
    L = dist(a, b) or 1e-9
    return ((b[0] - a[0]) / L, (b[1] - a[1]) / L)


def sub(pts, s0, s1):
    """sub-polyline between arclengths s0 < s1"""
    c = cum(pts); out = [at(pts, s0)]
    for i, ci in enumerate(c):
        if s0 + 1e-6 < ci < s1 - 1e-6: out.append(tuple(pts[i]))
    out.append(at(pts, s1))
    return out


def proj(pts, p):
    """arclength of the closest point of pts to p"""
    c = cum(pts); best = (1e18, 0.0)
    for i, (a, b) in enumerate(zip(pts, pts[1:])):
        du, dv = b[0] - a[0], b[1] - a[1]; L2 = du * du + dv * dv or 1e-12
        t = max(0.0, min(1.0, ((p[0] - a[0]) * du + (p[1] - a[1]) * dv) / L2))
        q = (a[0] + du * t, a[1] + dv * t); d = dist(p, q)
        if d < best[0]: best = (d, c[i] + t * math.sqrt(L2))
    return best[1]


def s_at_u(pts, u):
    """arclength where a u-monotone polyline reaches u"""
    c = cum(pts)
    for i, (a, b) in enumerate(zip(pts, pts[1:])):
        if (a[0] - u) * (b[0] - u) <= 0 and a[0] != b[0]:
            t = (u - a[0]) / (b[0] - a[0]); return c[i] + t * (c[i + 1] - c[i])
    return 0.0 if abs(pts[0][0] - u) < abs(pts[-1][0] - u) else c[-1]


def clip_u(pts, u0, u1):
    return sub(pts, s_at_u(pts, u0), s_at_u(pts, u1))


def rdp(pts, eps):
    if len(pts) < 3: return [tuple(p) for p in pts]
    a, b = pts[0], pts[-1]; L = dist(a, b) or 1e-9; dmax, k = 0, 0
    for i in range(1, len(pts) - 1):
        p = pts[i]
        d = abs((b[0] - a[0]) * (a[1] - p[1]) - (a[0] - p[0]) * (b[1] - a[1])) / L
        if d > dmax: dmax, k = d, i
    if dmax > eps: return rdp(pts[:k + 1], eps)[:-1] + rdp(pts[k:], eps)
    return [tuple(a), tuple(b)]


def moff(pts, d, toward):
    """mitred offset of an open polyline by d toward the side of point `toward`"""
    if abs(d) < 1e-9: return [tuple(p) for p in pts]
    def side(s):
        n = len(pts); out = []
        segn = []
        for a, b in zip(pts, pts[1:]):
            L = dist(a, b) or 1e-9; segn.append((-(b[1] - a[1]) / L * s, (b[0] - a[0]) / L * s))
        for i in range(n):
            n0 = segn[max(0, i - 1)]; n1 = segn[min(len(segn) - 1, i)]
            mu, mv = n0[0] + n1[0], n0[1] + n1[1]; Lm = math.hypot(mu, mv)
            if Lm < 1e-6: mu, mv, Lm = n1[0], n1[1], 1.0
            mu, mv = mu / Lm, mv / Lm
            k = d / max(0.35, mu * n1[0] + mv * n1[1])
            out.append((pts[i][0] + mu * k, pts[i][1] + mv * k))
        return out
    A, B = side(1), side(-1)
    da = min(dist(p, toward) for p in A); db = min(dist(p, toward) for p in B)
    return A if da <= db else B


def normal_toward(pts, s, toward):
    tu, tv = tangent(pts, s); nu, nv = -tv, tu
    p = at(pts, s)
    if (toward[0] - p[0]) * nu + (toward[1] - p[1]) * nv < 0: nu, nv = -nu, -nv
    return nu, nv


# ------------------------------------------------------------------------------------------------ mesh helpers
def P3(u, v, y):
    x, z = G.W(u, v)
    return (x, -z, y)


def mesh(name, mat, verts, faces, recalc=True, mats=None, fmat=None):
    import bpy, bmesh
    me = bpy.data.meshes.new(name); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    bm = bmesh.new(); vv = [bm.verts.new(p) for p in verts]
    made = []
    for i, f in enumerate(faces):
        try:
            fc = bm.faces.new([vv[j] for j in f])
            if fmat: fc.material_index = fmat[i]
            made.append(fc)
        except ValueError:
            pass
    if recalc: bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me); bm.free()
    for m in (mats or [mat]):
        if m is not None: me.materials.append(m)
    return o


def strip(base, mat, pts, t, y0, y1, toward, off=0.0):
    """mitred solid band: polyline offset off..off+t toward `toward`, y0..y1 (closed, normals out)"""
    pts = [tuple(p) for p in pts]
    if len(pts) < 2 or plen(pts) < 0.02: return None
    A = moff(pts, off, toward); B = moff(pts, off + t, toward); n = len(pts)
    verts = []
    for (au, av), (bu, bv) in zip(A, B):
        verts += [P3(au, av, y0), P3(bu, bv, y0), P3(au, av, y1), P3(bu, bv, y1)]
    faces = []
    for i in range(n - 1):
        a, b = 4 * i, 4 * (i + 1)
        faces += [(a, b, b + 2, a + 2), (a + 1, a + 3, b + 3, b + 1), (a + 2, b + 2, b + 3, a + 3), (a, a + 1, b + 1, b)]
    e = 4 * (n - 1)
    faces += [(0, 2, 3, 1), (e, e + 1, e + 3, e + 2)]
    return mesh(nm(base), mat, verts, faces)


def ribbon(base, mat, pts, y0, y1):
    if len(pts) < 2 or plen(pts) < 0.02: return None
    return K.ribbon(nm(base), mat, [tuple(p) for p in pts], y0, y1)


def flat_band(base, mat, inner, outer, y):
    """flat up-facing band between two matched polylines"""
    verts = [P3(u, v, y) for u, v in inner] + [P3(u, v, y) for u, v in outer]
    n = len(inner); faces = []
    for i in range(n - 1):
        f = (i, i + 1, n + i + 1, n + i)
        # orient up (+Z in Blender)
        a, b, c = verts[f[0]], verts[f[1]], verts[f[2]]
        cz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
        faces.append(f if cz > 0 else f[::-1])
    return mesh(nm(base), mat, verts, faces, recalc=False)


def cols(base, pts, y0=0.0, y1=COL_H, t=0.2, toward=None):
    pts = rdp([tuple(p) for p in pts], 0.04)
    if plen(pts) < 0.05: return
    K.col_along(nm(base), pts, y0, y1, t=t, inside=toward)


def wall(base, pts, t, y0, y1, toward, lower, split=1.2, col=True, col_y1=COL_H):
    """visible 2-tone wall: lower=(mat below `split`, mat above)"""
    strip(base + '_lo', lower[0], pts, t, y0, split, toward)
    strip(base + '_up', lower[1], pts, t, split, y1, toward)
    if col: cols(base, pts, 0.0, col_y1, t=max(t, 0.15), toward=toward)


def wall1(base, mat, pts, t, y0, y1, toward, col=True, col_y1=COL_H):
    strip(base, mat, pts, t, y0, y1, toward)
    if col: cols(base, pts, 0.0, col_y1, t=max(t, 0.15), toward=toward)


def runs(total, gaps):
    """solid intervals of [0,total] outside the sorted gaps [(s0,s1),...]"""
    out, s = [], 0.0
    for g0, g1 in sorted(gaps):
        if g0 > s + 0.01: out.append((s, g0))
        s = max(s, g1)
    if total > s + 0.01: out.append((s, total))
    return out


# ------------------------------------------------------------------------------------------------ prototypes (linked duplicates)
def proto(name, boxes):
    """boxes: [(mat, x0, x1, y0, y1, z0, z1)] in a local game frame (x along the wall, z across, y up)."""
    mats = []
    for b in boxes:
        if b[0] not in mats: mats.append(b[0])
    verts, faces, fm = [], [], []
    for (m, x0, x1, y0, y1, z0, z1) in boxes:
        k = len(verts)
        for x in (x0, x1):
            for y in (y0, y1):
                for z in (z0, z1): verts.append((x, -z, y))
        # index = k + 4*ix + 2*iy + iz
        q = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
        for f in q: faces.append(tuple(k + i for i in f)); fm.append(mats.index(m))
    o = mesh(name, None, verts, faces, mats=mats, fmat=fm)
    return o


def cyl_proto(name, mat, r, y0, y1, n=16):
    verts = [(r * math.cos(2 * math.pi * i / n), r * math.sin(2 * math.pi * i / n), y) for y in (y0, y1) for i in range(n)]
    faces = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    faces += [tuple(range(n))[::-1], tuple(range(n, 2 * n))]
    return mesh(name, mat, verts, faces)


_protos = {}


def place(proto_obj, base, c, d, y=0.0, sx=1.0):
    """linked duplicate of proto_obj centred at plan point c, local +X along plan direction d"""
    import bpy
    if proto_obj.get('used'):
        o = bpy.data.objects.new(nm(base), proto_obj.data); bpy.context.collection.objects.link(o)
    else:
        o = proto_obj; o.name = nm(base); o['used'] = 1
    x, z = G.W(*c)
    dx = d[0] * G.TU[0] + d[1] * G.NV[0]; dz = d[0] * G.TU[1] + d[1] * G.NV[1]
    o.location = (x, -z, y); o.rotation_euler = (0, 0, math.atan2(-dz, dx)); o.scale = (sx, 1, 1)
    return o


def make_protos():
    dm, st, gl, wd, cd = M['dark_metal'], M['steel'], M['glass'], M['wood_door'], M['chair_dark']
    P = {}
    # classroom door: aluminium frame, tall wood leaf (photo ISEC_Classroom), unit 1.2 x 3.0, wall centred (z +-0.1)
    hw = 0.6
    P['cls'] = proto('S_proto_cls', [
        (st, -hw, -hw + 0.08, FLOOR, GLASS_TOP, -0.11, 0.11), (st, hw - 0.08, hw, FLOOR, GLASS_TOP, -0.11, 0.11),
        (st, -hw + 0.08, hw - 0.08, DOOR_H + FLOOR, GLASS_TOP, -0.11, 0.11),
        (wd, -hw + 0.09, hw - 0.09, FLOOR + 0.01, DOOR_H + FLOOR, -0.025, 0.025),
        (st, hw - 0.25, hw - 0.21, 1.0, 1.2, -0.07, 0.07)])
    # glass door pair: 1.8 x 2.7, dark metal frame + 2 framed glass leaves + steel push bars
    P['gpair'] = proto('S_proto_gpair', [
        (dm, -0.9, -0.83, FLOOR, 2.7, -0.03, 0.03), (dm, 0.83, 0.9, FLOOR, 2.7, -0.03, 0.03),
        (dm, -0.83, 0.83, 2.6, 2.7, -0.03, 0.03),
        (dm, -0.83, -0.77, FLOOR, 2.6, -0.025, 0.025), (dm, -0.06, 0.06, FLOOR, 2.6, -0.025, 0.025),
        (dm, 0.77, 0.83, FLOOR, 2.6, -0.025, 0.025),
        (dm, -0.77, 0.77, FLOOR, 0.2, -0.025, 0.025), (dm, -0.77, 0.77, 2.52, 2.6, -0.025, 0.025),
        (gl, -0.77, -0.06, 0.2, 2.52, -0.006, 0.006), (gl, 0.06, 0.77, 0.2, 2.52, -0.006, 0.006),
        (st, -0.7, -0.12, 1.0, 1.05, -0.07, 0.07), (st, 0.12, 0.7, 1.0, 1.05, -0.07, 0.07)])
    # wood double door (auditorium, lab, class box): 1.8 x 2.4 leaves, dark frame, unit to 2.5
    P['wpair'] = proto('S_proto_wpair', [
        (dm, -0.95, -0.88, FLOOR, 2.5, -0.12, 0.12), (dm, 0.88, 0.95, FLOOR, 2.5, -0.12, 0.12),
        (dm, -0.88, 0.88, 2.43, 2.5, -0.12, 0.12),
        (wd, -0.87, -0.005, FLOOR + 0.01, 2.43, -0.03, 0.03), (wd, 0.005, 0.87, FLOOR + 0.01, 2.43, -0.03, 0.03),
        (st, -0.2, -0.16, 0.95, 1.6, -0.08, 0.08), (st, 0.16, 0.2, 0.95, 1.6, -0.08, 0.08)])
    P['col30'] = cyl_proto('S_proto_col30', M['white'], 0.3, FLOOR, G.Y('soffit_lab'))
    P['col25'] = cyl_proto('S_proto_col25', M['white'], 0.25, FLOOR, HEAD)
    # glazing mullion (frontage glass, storefront)
    P['mull'] = proto('S_proto_mull', [(st, -0.025, 0.025, FLOOR, GLASS_TOP, -0.04, 0.04)])
    P['cmull'] = proto('S_proto_cmull', [(dm, -0.03, 0.03, FLOOR, CAFE_CEIL, -0.05, 0.05)])
    return P


class Protos:
    """hands out linked duplicates; the first use of each prototype IS the prototype object"""
    def __init__(self, P):
        self.P = P

    def put(self, key, base, c, d, y=0.0, sx=1.0):
        import bpy
        p = self.P[key]
        if not p.get('used'):
            return place(p, base, c, d, y, sx)
        o = bpy.data.objects.new(nm(base), p.data); bpy.context.collection.objects.link(o)
        x, z = G.W(*c)
        dx = d[0] * G.TU[0] + d[1] * G.NV[0]; dz = d[0] * G.TU[1] + d[1] * G.NV[1]
        o.location = (x, -z, y); o.rotation_euler = (0, 0, math.atan2(-dz, dx)); o.scale = (sx, 1, 1)
        return o


# ------------------------------------------------------------------------------------------------ build
def build(_bk, _G, _M, _K):
    global bk, G, M, K
    bk, G, M, K = _bk, _G, _M, _K
    _n.clear()
    L, PU = G.L, G.PU
    PR = Protos(make_protos())
    rooms = L['rooms']
    CEN = (30.0, 8.0)                     # a point well inside the atrium

    drum = [tuple(p) for p in L['perimeter']['drum_in0']['pts']]
    frontage = [tuple(p) for p in L['perimeter']['frontage']['pts']]
    iface = [tuple(p) for p in L['perimeter']['iface']['pts']]
    econ = [tuple(p) for p in L['perimeter']['east_connector_in']['pts']]
    nwcon = [tuple(p) for p in L['perimeter']['nw_connector_in']['pts']]
    slab = [tuple(p) for p in L['slab_outline']['pts']]
    cafe = [tuple(p) for p in rooms['cafe']['poly']]
    aud = [tuple(p) for p in rooms['aud_102']['poly']]
    service = [tuple(p) for p in rooms['service']['poly']]
    print_room = [tuple(p) for p in rooms['print_room']['poly']]
    wst = rooms['west_stair']['poly']
    st_u0, st_u1 = min(p[0] for p in wst), max(p[0] for p in wst)      # 8.1 .. 18.9
    st_v0, st_v1 = min(p[1] for p in wst), max(p[1] for p in wst)      # 3.45 .. 7.6
    conc = [tuple(p) for p in PU['concrete_wall']]
    hall = [tuple(p) for p in rooms['west_hall']['poly']]
    L2 = G.Y('L2'); SOFF = G.Y('soffit_lab')
    PR_H = GLASS_TOP                                    # print room height (see notes: kept below the stair's N guard)

    # key plan points of the west part (BCDC: west_hall / service / print_room polygons, plan.json r2)
    hall_ne = max((p for p in hall if p[1] < -1.5), key=lambda p: p[0])          # (16.18, -2.18) vestibule S wall E end
    vest_sw = min((p for p in hall if p[1] < -2.5 and p[0] > 13), key=lambda p: p[0])  # (13.9, -2.55)
    hall_nw = min((p for p in hall if p[1] < -2), key=lambda p: p[0])              # (0.15, -2.4)
    cor_s = max(p[1] for p in hall if p[1] < 0)                                  # -0.2: corridor S wall line
    lob_e = min(p[0] for p in service)                                            # 4.0: lobby E wall line
    svc_e = max(p[0] for p in service if p[1] < 0)                                # 11.6: service | print room
    pr_se = (hall_ne[0], cor_s)                                                   # (16.18, -0.2)
    gw = sorted([p for p in print_room if p[0] > 16.0 and p[1] > 0], key=lambda p: p[1])   # (16.18,1.06),(16.64,1.05),(16.9,3.42)
    w_wall = [pr_se, gw[0], gw[1]]
    w_glass = [gw[1], gw[2]]
    slab_w = tuple(slab[0])                                                       # (0, -0.15): NW connector foot

    # ========================================================== 1. floor, WALK_, terrazzo bands
    K.slab('S_floor', M['floor'], slab, [], -0.2, FLOOR)
    under = [(st_u0, st_v0), (15.0, st_v0), (15.0, st_v1), (st_u0, st_v1)]          # under the stair's upper run
    nwalk = K.walk_fill('S_floor', slab, FLOOR, holes=[aud, service, print_room, under])

    # terrazzo bands: concentric arcs around the helix / cafe zone (ISEC_Atrium lower left), clipped to the atrium
    hc = tuple(L['stairs']['helix']['centre']); atr = rooms['atrium']['poly']
    def free(u, v):
        return v > 1.0 and G.pip(u, v, atr) and not G.pip(u, v, cafe) and not G.pip(u, v, aud)
    for (r0, r1) in [(5.2, 6.0), (7.4, 8.4), (10.4, 11.0)]:
        run = []
        for k in range(0, 361, 3):
            a = math.radians(k); rm = (r0 + r1) / 2
            ok = all(free(hc[0] + r * math.cos(a), hc[1] + r * math.sin(a)) for r in (r0, rm, r1))
            if ok: run.append(a)
            if (not ok or k == 360) and len(run) > 2:
                inner = [(hc[0] + r0 * math.cos(t), hc[1] + r0 * math.sin(t)) for t in run]
                outer = [(hc[0] + r1 * math.cos(t), hc[1] + r1 * math.sin(t)) for t in run]
                flat_band('band', M['floor_band'], inner, outer, FLOOR + 0.004)
            if not ok: run = []
    ring = [math.radians(k) for k in range(0, 361, 10)]
    flat_band('helix_ring', M['floor_band'], [(hc[0] + 2.9 * math.cos(t), hc[1] + 2.9 * math.sin(t)) for t in ring],
              [(hc[0] + 3.2 * math.cos(t), hc[1] + 3.2 * math.sin(t)) for t in ring], FLOOR + 0.004)

    # ========================================================== 2. drum glass + doors on it
    D = rdp(drum, 0.03); DL = plen(D)
    def fr_s(frame):
        a, b = proj(D, frame[0]), proj(D, frame[1]); return (min(a, b), max(a, b))
    gaps = []                                           # (s0, s1, kind)
    for k in ('west', 'cafe'):
        s0, s1 = fr_s(L['doors'][k]['frame']); m = (s0 + s1) / 2; w = max(1.8, s1 - s0)
        gaps.append((m - w / 2, m + w / 2, 'gpair'))
    # plan glass door pair at the E end, on the exterior line (exterior wins; plan glass is ~2 m outside GL0)
    eg = PU['east_glass_door']; sm = proj(D, ((eg[0][0] + eg[1][0]) / 2, (eg[0][1] + eg[1][1]) / 2))
    sm = max(sm, 1.05); gaps.append((sm - 0.9, sm + 0.9, 'gpair'))
    # 4-leaf plaza entry (plan v 11.2 .. 16.7) on drum_in0: two glass pairs from v 11.2 (requests.md #16)
    ep = L['doors']['east_plaza']['frame']; vs = min(ep[0][1], ep[1][1])
    s_ent = next(s for s in [i * 0.05 for i in range(int(DL / 0.05))] if at(D, s)[1] >= vs)
    gaps.append((s_ent, s_ent + 1.85, 'gpair')); gaps.append((s_ent + 1.95, s_ent + 3.8, 'gpair'))
    gaps.sort()
    for (a, b) in runs(DL, [(g[0], g[1]) for g in gaps]):
        seg = sub(D, a, b)
        ribbon('drum_glass', M['glass'], seg, FLOOR + 0.12, 4.95)
        strip('drum_sill', M['dark_metal'], seg, 0.06, FLOOR, FLOOR + 0.12, CEN)
    strip('drum_head', M['white'], D, 0.1, 4.95, HEAD, CEN)
    for (a, b, kind) in gaps:
        pa, pb = at(D, a), at(D, b)
        na = normal_toward(D, a, CEN); nb = normal_toward(D, b, CEN)
        qa = (pa[0] + na[0] * INSET, pa[1] + na[1] * INSET); qb = (pb[0] + nb[0] * INSET, pb[1] + nb[1] * INSET)
        c = ((qa[0] + qb[0]) / 2, (qa[1] + qb[1]) / 2); d = (qb[0] - qa[0], qb[1] - qa[1])
        PR.put(kind, 'drum_door', c, d, 0.0, dist(qa, qb) / 1.8)
        ribbon('drum_transom', M['glass'], [qa, qb], 2.7, 4.95)
        ribbon('drum_return', M['glass'], [pa, qa], FLOOR, 4.95)
        ribbon('drum_return', M['glass'], [pb, qb], FLOOR, 4.95)
    cols('drum', D, 0.0, COL_H, t=0.2, toward=CEN)
    # east columns (plan columns_east) pulled inside the exterior glass line (the plan's E glass is outside GL0)
    for k, s in enumerate([s_ent - 0.45, s_ent + 4.25]):
        p = at(D, s); n = normal_toward(D, s, CEN); c = (p[0] + n[0] * 0.5, p[1] + n[1] * 0.5)
        PR.put('col25', 'col_east', c, (1, 0))
        G.ubox(nm('COL_S_col_east'), None, c[0] - 0.25, c[0] + 0.25, 0, HEAD, c[1] - 0.25, c[1] + 0.25)

    # ========================================================== 3. east connector + main door + vestibule soffit
    ef = L['doors']['east_recess']['frame']
    E = econ; EL = plen(E)
    s0, s1 = sorted((proj(E, ef[0]), proj(E, ef[1])))
    ecen = (45.0, 3.0)
    for (a, b) in runs(EL, [(s0, s1)]):
        seg = sub(E, a, b)
        ribbon('econ_glass', M['glass'], seg, FLOOR + 0.12, L2)
        strip('econ_sill', M['dark_metal'], seg, 0.06, FLOOR, FLOOR + 0.12, ecen)
    pa, pb = at(E, s0), at(E, s1)
    n = normal_toward(E, (s0 + s1) / 2, ecen)
    qa = (pa[0] + n[0] * 0.1, pa[1] + n[1] * 0.1); qb = (pb[0] + n[0] * 0.1, pb[1] + n[1] * 0.1)
    PR.put('gpair', 'main_door', ((qa[0] + qb[0]) / 2, (qa[1] + qb[1]) / 2), (qb[0] - qa[0], qb[1] - qa[1]), 0.0, dist(qa, qb) / 1.8)
    ribbon('main_transom', M['glass'], [qa, qb], 2.7, L2)
    ribbon('main_return', M['glass'], [pa, qa], FLOOR, L2)
    ribbon('main_return', M['glass'], [pb, qb], FLOOR, L2)
    strip('econ_transom', M['dark_metal'], [p for p in E], 0.06, 2.7, 2.78, ecen)
    cols('econ', E, 0.0, COL_H, t=0.2, toward=ecen)
    # vestibule soffit enclosing the exterior's door canopy (requests.md #18): along the canopy line, 0.17 .. 2.6 m in
    ca, cb = G.UV(203.0, 253.2), G.UV(200.6, 254.7)        # exterior canopy segBox ends (isec.js, recess door canopy)
    du, dv = cb[0] - ca[0], cb[1] - ca[1]; Lc = math.hypot(du, dv); eu, ev = du / Lc, dv / Lc
    nu, nv = -ev, eu
    if (ecen[0] - ca[0]) * nu + (ecen[1] - ca[1]) * nv < 0: nu, nv = -nu, -nv
    a0 = (ca[0] - eu * 0.25, ca[1] - ev * 0.25); b0 = (cb[0] + eu * 0.25, cb[1] + ev * 0.25)
    poly = [(a0[0] + nu * 0.17, a0[1] + nv * 0.17), (b0[0] + nu * 0.17, b0[1] + nv * 0.17),
            (b0[0] + nu * 2.6, b0[1] + nv * 2.6), (a0[0] + nu * 2.6, a0[1] + nv * 2.6)]
    K.slab('S_vest_soffit', M['white'], poly, [], 4.10, 4.55)

    # ========================================================== 4. frontage, classroom doors, glass classrooms, arcade
    F = frontage; FL = plen(F); north = (30.0, -12.0)
    u_vest = hall_ne[0]                                  # 16.18: E edge of the NW vestibule
    s_vest = s_at_u(F, u_vest)
    door_u = [min(u, F[-1][0] - 0.7) for u in L['doors']['classroom_u']]
    door_s = [s_at_u(F, u) for u in door_u]
    nw_top = PU['doors_nw'][0]; s_nwd = proj(F, nw_top)       # closed door in the vestibule's top wall
    doors_all = door_s + [s_nwd]
    gaps = [(s - 0.6, s + 0.6) for s in doors_all]
    # bay types between doors (plan: red chairs against solid wall at the ends, glass classrooms in the middle)
    pairs = list(zip(door_s, door_s[1:]))
    dark = [(a + 0.6, b - 0.6) for (a, b) in pairs if b - a < 3.5]                       # short bays between door pairs
    glass = [(a + 0.6, b - 0.6) for (a, b) in pairs if b - a > 5.0 and 25 < at(F, a)[0] < 45]
    special = sorted(dark + glass)
    solid = [r for r in runs(FL, gaps + special)]
    for (a, b) in solid:
        top = SOFF if b <= s_vest + 0.01 else GLASS_TOP
        seg = sub(F, a, b)
        if a < s_vest < b:
            strip('front_wall', M['wall_paint'], sub(F, a, s_vest), T_WALL, FLOOR, SOFF, north)
            strip('front_wall', M['wall_paint'], sub(F, s_vest, b), T_WALL, FLOOR, GLASS_TOP, north)
        else:
            strip('front_wall', M['wall_paint'], seg, T_WALL, FLOOR, top, north)
    for (a, b) in dark:
        strip('front_dark', M['chair_dark'], sub(F, a, b), T_WALL, FLOOR, GLASS_TOP, north)
    for (a, b) in glass:
        seg = sub(F, a, b); mid = moff(seg, 0.1, north)
        ribbon('front_glass', M['glass'], mid, FLOOR + 0.1, GLASS_TOP)
        strip('front_sill', M['steel'], seg, T_WALL, FLOOR, FLOOR + 0.1, north)
        nm_ = max(1, round((b - a) / 1.5))
        for k in range(1, nm_):
            s = a + (b - a) * k / nm_; p = at(F, s); nn = normal_toward(F, s, north)
            PR.put('mull', 'front_mull', (p[0] + nn[0] * 0.1, p[1] + nn[1] * 0.1), tangent(F, s))
        # a shallow classroom behind the glass (photo ISEC_Classroom): carpet, white back wall, screens, lit ceiling
        a2, b2 = a - 0.65, b + 0.65
        front = moff(sub(F, a2, b2), T_WALL, north); back = moff(sub(F, a2, b2), 6.0, north)
        room = front + back[::-1]
        K.slab(nm('cls_floor'), M['concrete'], room, [], -0.1, FLOOR)
        K.slab(nm('cls_ceil'), M['white'], room, [], GLASS_TOP, GLASS_TOP + 0.05)
        strip('cls_back', M['wall_paint'], back, 0.12, FLOOR, GLASS_TOP, north)
        for e in (0, -1):
            strip('cls_side', M['wall_paint'], [front[e], back[e]], 0.12, FLOOR, GLASS_TOP, at(F, (a2 + b2) / 2))
        bl = plen(back)
        for f in (0.3, 0.7):
            s = bl * f; p = at(back, s); nn = normal_toward(back, s, at(F, (a2 + b2) / 2)); tg = tangent(back, s)
            c = (p[0] + nn[0] * 0.03, p[1] + nn[1] * 0.03)
            G.useg(nm('cls_screen'), M['light'], (c[0] - tg[0] * 0.9, c[1] - tg[1] * 0.9), (c[0] + tg[0] * 0.9, c[1] + tg[1] * 0.9),
                   0.03, 1.1, 2.2, side=1)
        for f in (0.25, 0.5, 0.75):
            s0_ = (b2 - a2) * f + a2; p = at(F, s0_); nn = normal_toward(F, s0_, north); tg = tangent(F, s0_)
            c = (p[0] + nn[0] * 3.1, p[1] + nn[1] * 3.1)
            G.useg(nm('cls_light'), M['light'], (c[0] - nn[0] * 2.2, c[1] - nn[1] * 2.2), (c[0] + nn[0] * 2.2, c[1] + nn[1] * 2.2),
                   0.25, GLASS_TOP - 0.02, GLASS_TOP, side=1)
    strip('front_header', M['chair_dark'], sub(F, s_vest, FL), T_WALL, GLASS_TOP, SOFF, north)
    for s in doors_all:
        p = at(F, s); nn = normal_toward(F, s, north)
        PR.put('cls', 'front_door', (p[0] + nn[0] * 0.1, p[1] + nn[1] * 0.1), tangent(F, s))
        if s < s_vest:   # vestibule wall above the door
            strip('front_wall', M['wall_paint'], sub(F, s - 0.6, s + 0.6), T_WALL, GLASS_TOP, SOFF, north)
    cols('front', F, 0.0, COL_H, t=0.2, toward=north)
    # arcade east end wall (frontage end -> E connector start, slab outline)
    e_end = [F[-1], E[0]]
    wall1('arcade_end', M['wall_paint'], e_end, T_WALL, FLOOR, SOFF, (45.0, -2.0))

    # arcade soffit (wood, 4.6) between the frontage and IFACE + 0.35 (fascia front), incl. the NW vestibule
    io = moff(iface, 0.35, CEN)
    io_c = clip_u(io, u_vest + 0.05, min(E[0][0], F[-1][0]) - 0.3)
    vest_s = [vest_sw, hall_ne]                                       # vestibule S wall line (W -> E)
    soff = F + [io_c[-1]] + io_c[::-1][1:] + [hall_ne, (F[0][0], vest_sw[1] - 0.12)]
    K.slab('S_arcade_soffit', M['wood'], soff, [], SOFF, SOFF + 0.05)
    # IFACE fascia (white, 4.0 .. 4.6) and the round columns
    ic = clip_u(iface, u_vest, min(E[0][0], F[-1][0]) - 0.3)
    strip('iface_fascia', M['white'], moff(ic, -0.05, (30, -10)), 0.4, 4.0, SOFF, CEN)
    for (cu, cv) in PU['columns_iface']:
        PR.put('col30', 'col_iface', (cu, cv), (1, 0))
        G.ubox(nm('COL_S_col_iface'), None, cu - 0.3, cu + 0.3, 0, SOFF, cv - 0.3, cv + 0.3)

    # ========================================================== 5. NW vestibule, back-of-house corridor, W-tip lobby (BCDC L1)
    wl = (M['wall_dark'], M['wall_paint'])
    hcen = (8.0, -1.3)                                   # a point inside the corridor
    # vestibule W wall (frontage start -> vestibule S wall W end)
    vw = [F[0], (F[0][0], vest_sw[1] - 0.12)]
    wall1('vest_w', M['wall_paint'], vw, 0.2, FLOOR, SOFF, (10.0, -3.5))
    # vestibule S wall with the open doorway (doors_nw[1]) into the corridor
    vs_line = [(F[0][0], vest_sw[1] - 0.12), hall_ne]
    dw = PU['doors_nw'][1]; sd = proj(vs_line, dw); VL = plen(vs_line)
    for (a, b) in runs(VL, [(sd - 0.5, sd + 0.5)]):
        wall('vest_s', sub(vs_line, a, b), 0.15, FLOOR, SOFF, hcen, lower=wl)
    strip('vest_lintel', M['wall_paint'], sub(vs_line, sd - 0.5, sd + 0.5), 0.15, 2.6, SOFF, hcen)
    for (a, b) in [(sd - 0.58, sd - 0.5), (sd + 0.5, sd + 0.58)]:
        strip('vest_jamb', M['dark_metal'], sub(vs_line, a, b), 0.17, FLOOR, 2.6, hcen, off=-0.01)
    # corridor E end wall + print room front (wall, then glass down to the stair foot)
    wall('hall_e', [hall_ne, pr_se], 0.2, FLOOR, SOFF, hcen, lower=wl)
    wall('print_e', [pr_se, w_wall[1], w_wall[2]], 0.2, FLOOR, PR_H, (14.0, 1.5), lower=wl)
    ribbon('print_glass', M['glass'], w_glass, FLOOR + 0.12, PR_H - 0.3)
    strip('print_sill', M['dark_metal'], w_glass, 0.08, FLOOR, FLOOR + 0.12, (14.0, 1.5))
    strip('print_head', M['white'], w_glass, 0.2, PR_H - 0.3, PR_H, (14.0, 1.5))
    cols('print_glass', w_glass, 0.0, COL_H, t=0.15, toward=(14.0, 1.5))
    # print room: S wall on the stair's N edge (low: the stair keeps its glass guard + open view N, photo ISEC_Atrium),
    # W wall = service E wall, lid at PR_H; a counter visible through the glass
    ps = [w_glass[1], (svc_e, st_v0)]
    strip('print_s', M['wall_paint'], ps, 0.12, FLOOR, PR_H, (14.0, 1.5))
    K.slab('S_print_lid', M['white'], print_room, [], PR_H, PR_H + 0.05)
    G.ubox(nm('print_counter'), M['white'], w_glass[0][0] - 1.6, w_glass[0][0] - 0.9, FLOOR, 1.0, 1.4, 3.0)
    # corridor N wall (lab block) with the loading dock / staging double door (u ~2), W end wall
    cn = [(slab_w[0], hall_nw[1]), vest_sw]
    CL = plen(cn); sdk = proj(cn, (2.0, hall_nw[1]))
    for (a, b) in runs(CL, [(sdk - 0.95, sdk + 0.95)]):
        wall('hall_n', sub(cn, a, b), 0.2, FLOOR, SOFF, (6.0, -8.0), lower=wl, col=False)
    strip('hall_n_over', M['wall_paint'], sub(cn, sdk - 0.95, sdk + 0.95), 0.2, 2.5, SOFF, (6.0, -8.0))
    p = at(cn, sdk); nn = normal_toward(cn, sdk, (6.0, -8.0))
    PR.put('wpair', 'dock_door', (p[0] + nn[0] * 0.1, p[1] + nn[1] * 0.1), tangent(cn, sdk))
    cols('hall_n', cn, 0.0, COL_H, t=0.2, toward=(6.0, -8.0))
    ww = [slab_w, (slab_w[0], hall_nw[1])]
    wall('hall_w', ww, 0.2, FLOOR, SOFF, (-4.0, -1.0), lower=wl)
    # corridor S wall (v -0.2) = service + print room fronts, closed doors at u ~6, ~10 (service), ~14 (print room)
    cs = [(lob_e, cor_s), (hall_ne[0], cor_s)]
    CS = plen(cs); dss = [s_at_u(cs, u) for u in (6.0, 10.0, 14.0)]
    for (a, b) in runs(CS, [(s - 0.6, s + 0.6) for s in dss]):
        seg = sub(cs, a, b); top = HEAD if at(cs, b)[0] <= svc_e + 0.01 else PR_H
        if at(cs, a)[0] < svc_e < at(cs, b)[0]:
            sm_ = s_at_u(cs, svc_e)
            wall('hall_s', sub(cs, a, sm_), 0.2, FLOOR, HEAD, (8.0, 3.0), lower=wl, col=False)
            wall('hall_s', sub(cs, sm_, b), 0.2, FLOOR, PR_H, (8.0, 3.0), lower=wl, col=False)
        else:
            wall('hall_s', seg, 0.2, FLOOR, top, (8.0, 3.0), lower=wl, col=False)
    for s in dss:
        p = at(cs, s); nn = normal_toward(cs, s, (8.0, 3.0))
        PR.put('cls', 'svc_door', (p[0] + nn[0] * 0.1, p[1] + nn[1] * 0.1), tangent(cs, s))
        strip('hall_s_over', M['wall_paint'], sub(cs, s - 0.6, s + 0.6), 0.2, GLASS_TOP, HEAD if at(cs, s)[0] < svc_e else PR_H, (8.0, 3.0))
    cols('hall_s', cs, 0.0, COL_H, t=0.2, toward=(8.0, 3.0))
    # service box: E wall above the print room / corridor ceiling, S wall beside the stair's upper run, lid
    strip('svc_e', M['wall_paint'], [(svc_e, hall_nw[1]), (svc_e, st_v0)], 0.2, GLASS_TOP, HEAD, (8.0, 1.5))
    strip('svc_s', M['wall_paint'], [(st_u0, st_v0), (svc_e, st_v0)], 0.12, FLOOR, HEAD, (8.0, 1.5))
    K.slab('S_svc_lid', M['white'], service, [], 5.13, 5.17)
    # corridor ceiling (white 3.0, BCDC back-of-house) + W-tip lobby ceiling (white 4.6, under the L2 plate)
    corr = [(lob_e, hall_nw[1]), vest_sw, (F[0][0], vest_sw[1] - 0.12), hall_ne, (hall_ne[0], cor_s), (lob_e, cor_s)]
    K.slab('S_corr_ceil', M['white'], corr, [], GLASS_TOP, GLASS_TOP + 0.05)
    strip('corr_bulk', M['wall_paint'], [(lob_e, hall_nw[1]), (lob_e, cor_s)], 0.15, GLASS_TOP, SOFF, (8.0, -1.3))
    s_l = proj(D, aud[-1]); dtail = sub(D, s_l, DL)
    lobby = [slab_w, (slab_w[0], hall_nw[1]), (lob_e, hall_nw[1]), (lob_e, cor_s), aud[-1]] + dtail[1:] + nwcon
    K.slab('S_lobby_ceil', M['white'], lobby, [], SOFF, SOFF + 0.05)
    # lobby E wall (u 4): service W wall + auditorium W wall, auditorium W door pair at v ~14
    le = [(lob_e, cor_s), aud[0], aud[-1]]
    s14 = proj(le, (lob_e, 14.0))
    for (a, b) in runs(plen(le), [(s14 - 0.95, s14 + 0.95)]):
        wall('lobby_e', sub(le, a, b), 0.2, FLOOR, HEAD, (9.0, 8.0), lower=wl, col=False)
    strip('lobby_e_over', M['wall_paint'], sub(le, s14 - 0.95, s14 + 0.95), 0.2, 2.5, HEAD, (9.0, 8.0))
    p = at(le, s14); nn = normal_toward(le, s14, (9.0, 8.0))
    PR.put('wpair', 'aud_w_door', (p[0] + nn[0] * 0.1, p[1] + nn[1] * 0.1), tangent(le, s14))
    cols('lobby_e', le, 0.0, COL_H, t=0.2, toward=(9.0, 8.0))
    # NW connector glass (exterior full-height glass; interior face)
    ribbon('nwcon_glass', M['glass'], nwcon, FLOOR + 0.12, 4.95)
    strip('nwcon_sill', M['dark_metal'], nwcon, 0.06, FLOOR, FLOOR + 0.12, (8.0, 2.0))
    strip('nwcon_head', M['white'], nwcon, 0.1, 4.95, HEAD, (8.0, 2.0))
    cols('nwcon', nwcon, 0.0, COL_H, t=0.2, toward=(8.0, 2.0))

    # ========================================================== 7. auditorium 102 (closed; E end = the event plan's "class box")
    acen = (14.0, 16.0)
    an = aud[:3]                                           # N wall (faces the closed service space): one plain strip
    strip('aud_n', M['wall_paint'], an, 0.2, FLOOR, HEAD, acen)
    # E side (atrium): dark operable-partition look (photo ISEC_Atrium left), door pair at v ~15
    i3 = next(i for i, p in enumerate(aud) if p[0] > 22.5)          # (22.87, 13.61)
    ce = [aud[i3], aud[i3 + 1], aud[i3 + 2]]
    ce[-1] = at(ce, plen(ce) - 0.12)
    sc = proj(ce, (22.8, 15.0))
    for (a, b) in runs(plen(ce), [(sc - 0.95, sc + 0.95)]):
        wall1('aud_e', M['wall_dark'], sub(ce, a, b), 0.2, FLOOR, HEAD, acen, col=False)
    strip('aud_e_over', M['wall_dark'], sub(ce, sc - 0.95, sc + 0.95), 0.2, 2.5, HEAD, acen)
    p = at(ce, sc); nn = normal_toward(ce, sc, acen)
    PR.put('wpair', 'aud_e_door', (p[0] + nn[0] * 0.1, p[1] + nn[1] * 0.1), tangent(ce, sc))
    cols('aud_e', ce, 0.0, COL_H, t=0.2, toward=acen)
    # dark lining behind the drum glass along the auditorium (closed room seen from the plaza)
    s_a0, s_a1 = sorted((proj(D, aud[-1]), proj(D, aud[i3 + 2])))
    strip('aud_lining', M['wall_dark'], sub(D, s_a0, s_a1), 0.05, FLOOR, 4.9, CEN, off=0.35)
    K.slab('S_aud_lid', M['white'], aud, [], 5.13, 5.17)

    # ========================================================== 8. board-formed concrete wall (stair S side + curve)
    cw_line = [(st_u0, st_v1)] + [(conc[0][0], st_v1)] + conc[1:]
    strip('concrete', M['concrete'], cw_line, 0.4, FLOOR, L2 + 1.1, (16.0, 10.5))
    # board-formed look: shallow horizontal reveals every 0.6 m on the atrium face of the curved part
    curve = conc
    for k in range(1, 11):
        y = FLOOR + 0.6 * k
        if y > L2 + 1.0: break
        strip('conc_reveal', M['floor_band'], curve, 0.012, y, y + 0.025, (16.0, 10.5), off=-0.008)
    cols('concrete', cw_line, 0.0, COL_H, t=0.4, toward=(16.0, 10.5))

    # ========================================================== 9. cafe enclosure
    i_end = min(range(len(cafe)), key=lambda i: dist(cafe[i], PU['cafe_east_curve'][-1]))
    front = cafe[:i_end + 2]                        # storefront + middle + E curve + closing edge to the drum
    w_end = cafe[-1]                                # closing edge from the drum to the storefront start
    front = [w_end] + front
    # pull both ends 0.12 m off the drum glass
    front[0] = at(front, 0.12); front[-1] = at(front[::-1], 0.12)
    front = rdp(front, 0.02)
    FCL = plen(front); inside_c = (37.0, 19.5)
    s_store = proj(front, cafe[0]); s_jog = proj(front, (29.465, 18.49))
    s_pat1 = proj(front, (36.684, 15.893)); s_mid0 = proj(front, (36.266, 14.775))
    s_mid1 = proj(front, PU['cafe_east_curve'][0])
    # plan pattern on the storefront (solid/dotted pieces, metres along the drawing): S .65 D .9 S 1.4 D .87 S 1.5 D .76 S .65
    pat = [('S', .65), ('G', .9), ('S', 1.4), ('G', .87), ('S', 1.5), ('G', .76), ('S', .65)]
    k_ = (s_pat1 - s_jog) / sum(w for _, w in pat)
    pieces = [('S', 0.0, s_jog)]
    s = s_jog
    for t, w in pat:
        pieces.append((t, s, s + w * k_)); s += w * k_
    pieces.append(('S', s_pat1, s_mid0))
    # middle (36.3,14.8)->(44.3,12.4): pier, glass, 3 m opening at u 37.5..40.5, glass, pier, glass (dotted end)
    mid = front
    so0 = s_mid0 + (proj(front, (37.5, 14.4)) - s_mid0); so1 = proj(front, (40.5, 13.55))
    pieces += [('S', s_mid0, s_mid0 + 0.6), ('G', s_mid0 + 0.6, so0), ('O', so0, so1), ('G', so1, s_mid1 - 2.9),
               ('S', s_mid1 - 2.9, s_mid1 - 2.3), ('G', s_mid1 - 2.3, s_mid1), ('S', s_mid1, FCL)]
    for (t, a, b) in pieces:
        if b - a < 0.02: continue
        seg = sub(front, a, b)
        if t == 'S':
            strip('cafe_pier', M['wall_dark'], seg, T_WALL, FLOOR, CAFE_CEIL, inside_c)
        elif t == 'G':
            ribbon('cafe_glass', M['glass'], moff(seg, 0.1, inside_c), FLOOR + 0.1, CAFE_CEIL)
            strip('cafe_sill', M['dark_metal'], seg, T_WALL, FLOOR, FLOOR + 0.1, inside_c)
            for s_ in (a, b):
                p = at(front, s_); nn = normal_toward(front, s_, inside_c)
                PR.put('cmull', 'cafe_mull', (p[0] + nn[0] * 0.1, p[1] + nn[1] * 0.1), tangent(front, s_))
        if t != 'O':
            cols('cafe', seg, 0.0, COL_H, t=0.2, toward=inside_c)
    strip('cafe_fascia', M['white'], front, T_WALL, CAFE_CEIL, HEAD, inside_c)
    K.slab('S_cafe_ceil', M['wood'], cafe, [], CAFE_CEIL, CAFE_CEIL + 0.05)

    import bpy
    for o in [o for o in bpy.data.objects if o.name.startswith('S_proto_') and not o.get('used')]:
        bpy.data.objects.remove(o, do_unlink=True)
    print(f'[shell] WALK_ strips {nwalk}')
