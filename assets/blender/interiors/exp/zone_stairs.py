"""EXP interior, zone 'stairs' (prefix VC_): vertical circulation.

1. front stair (lobby 0.0 -> F2 5.0): 2 straight flights + mid landing (plan.json stair 'front_stair'), solid white
   body + cheeks, glass balustrades, guards around the F2 slab opening 'stair_open'.
2. spiral stair (plan.json stair/void 'spiral'): rounded-triangle switchback (3 flights + 2 corner landings per 4.5 m
   storey, arrival landing + bridge to the slab edge at every floor), visual F2 -> F8 (one storey mesh, 6 linked
   duplicates), walkable F2 -> F3 (STAIR_/WALK_/COL_ helpers for the first storey + the F3 ring only).
3. oval slab openings F3..F8: ring slab + rounded white bulkhead + solid parapet + black reveal, outer ring wall with
   closed doors, a few navy chairs / yellow tables (one per-floor mesh, 6 linked duplicates).
4. F8 ceiling + skylight well (light disc) below roof_l.
All positions come from G.PLAN (stair/void records); local constants are rail heights, widths, thicknesses.
Photos (reference only): 082223_AS_EXP_Stock_1400, 053123_AS_EXP_008, EXP_Tour-Feature, neu_4f20g169s, neu_4f214x760,
090623_MM_EXP_Class_009, 061422_AS_EXP_Tour_036, 053123_AS_EXP_011.
"""
import math

RAIL = 1.07          # guard height
SOFFIT = 0.45        # stair structural depth below the ramp line
FLIGHT_W = 1.4       # spiral flight width (brief)
HANDRAIL = [(-0.08, RAIL - 0.17), (-0.03, RAIL - 0.17), (-0.03, RAIL - 0.12), (-0.08, RAIL - 0.12)]   # steel rail on the inner face of a solid balustrade
RIM = 3.0            # ring width outside the void oval (brief: outer ellipse = void + 3.0)
NE = 48              # ellipse resolution
CHAIRS = (35, 45, 140, 150, 250, 290, 300)   # ring furniture (param angles on the ring wall), chairs face the void
TABLES = (40, 145, 295)                      # yellow side tables between the chairs
CH_IN, TB_IN = 0.4, 0.75                     # inset from the ring wall (m): everything within 1.0 m of the wall

_bk = _G = _K = _M = None


# ------------------------------------------------------------------ low-level mesh helpers
def _link(o):
    import bpy
    bpy.context.collection.objects.link(o)
    return o


def mesh(name, mats, verts, faces, fmat=None, recalc=True):
    """verts in (u, v, y); mats: list of materials; fmat: per-face material index (or a callable(face) after recalc)."""
    import bpy, bmesh
    me = bpy.data.meshes.new(name)
    me.from_pydata([_K._bv(u, v, y) for u, v, y in verts], [], faces); me.update()
    for m in mats: me.materials.append(m)
    o = _link(bpy.data.objects.new(name, me))
    if recalc:
        bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
        me.update()
    if fmat is not None:
        for p in me.polygons:
            p.material_index = fmat(p) if callable(fmat) else fmat[p.index]
    return o


def area2(pts):
    return sum(pts[i][0] * pts[(i + 1) % len(pts)][1] - pts[(i + 1) % len(pts)][0] * pts[i][1] for i in range(len(pts)))


def ccw(pts):
    return list(pts) if area2(pts) > 0 else list(pts)[::-1]


def prism(name, mtop, mside, poly, y0, y1):
    """closed vertical prism from a plan polygon; up-facing top face gets mtop, the rest mside."""
    poly = ccw(poly); n = len(poly)
    verts = [(u, v, y0) for u, v in poly] + [(u, v, y1) for u, v in poly]
    faces = [tuple(range(n))[::-1], tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    mats = [mtop] if mtop is mside else [mtop, mside]
    return mesh(name, mats, verts, faces, None if mtop is mside else (lambda p: 0 if p.normal.z > 0.5 else 1))


def sweep(name, mat, path, sec, closed=False, kmax=1.6):
    """Sweep a closed cross-section along a plan path with per-point heights.
    path: [(u, v, y)]; sec: closed polygon [(lat, dy)], lat > 0 = to the RIGHT of the walking direction
    (= outward for a CCW path), dy added to the path height. Miter joints (scale clamped to kmax)."""
    n = len(path); m = len(sec)
    segn = []
    for i in range(n if closed else n - 1):
        a, b = path[i], path[(i + 1) % n]
        du, dv = b[0] - a[0], b[1] - a[1]; L = math.hypot(du, dv) or 1e-9
        segn.append((dv / L, -du / L))
    verts = []
    for i in range(n):
        if closed:
            n1, n2 = segn[i - 1], segn[i % len(segn)]
        else:
            n1 = segn[max(0, i - 1)]; n2 = segn[min(i, len(segn) - 1)]
        mx, mv = n1[0] + n2[0], n1[1] + n2[1]; ml = math.hypot(mx, mv) or 1e-9; mx /= ml; mv /= ml
        k = 1 / max(mx * n1[0] + mv * n1[1], 1 / kmax)
        u, v, y = path[i]
        for lat, dy in sec:
            verts.append((u + mx * k * lat, v + mv * k * lat, y + dy))
    faces = []
    for i in range(n if closed else n - 1):
        i2 = (i + 1) % n
        for j in range(m):
            j2 = (j + 1) % m
            faces.append((i * m + j, i * m + j2, i2 * m + j2, i2 * m + j))
    if not closed:
        faces.append(tuple(range(m))); faces.append(tuple(range((n - 1) * m, n * m)))
    return mesh(name, [mat], verts, faces)


def box(name, mat, u0, u1, y0, y1, v0, v1):
    return _G.ubox(name, mat, u0, u1, y0, y1, v0, v1)


def join(objs, name):
    import bpy
    objs = [o for o in objs if o is not None]
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    j = bpy.context.view_layer.objects.active
    j.name = j.data.name = name
    return j


def dup(o, name, dy):
    """linked duplicate shifted up by dy (shared mesh: counts once in the file)."""
    o2 = o.copy(); o2.name = name; o2.location.z += dy
    return _link(o2)


def ell(cu, cv, ru, rv, t0=0.0, t1=2 * math.pi, n=NE, closed=True):
    """ellipse points (CCW); open arc from t0 to t1 if closed=False (both ends included)."""
    if closed:
        return [(cu + ru * math.cos(t0 + 2 * math.pi * k / n), cv + rv * math.sin(t0 + 2 * math.pi * k / n)) for k in range(n)]
    seg = max(2, int(math.ceil(abs(t1 - t0) / (2 * math.pi) * n)))
    return [(cu + ru * math.cos(t0 + (t1 - t0) * k / seg), cv + rv * math.sin(t0 + (t1 - t0) * k / seg)) for k in range(seg + 1)]


# ------------------------------------------------------------------ helpers (COL_/WALK_/STAIR_)
def col(name, a, b, y0, y1, side, t=0.15):
    return _K.col_seg('COL_VC_' + name, a, b, y0, y1, t, side)


def walk_obb(name, a, b, w, y, side):
    """oriented WALK_ rectangle: along a->b, width w to the left (side=1) / right (side=-1), top at y."""
    return _G.useg('WALK_VC_' + name, None, a, b, w, y - 0.1, y, side)


# ------------------------------------------------------------------ 1. front stair
def front_stair(M):
    st = _G.stair('front_stair')
    u0, u1, v0, v1 = st['rect']; y0, y1 = st['y0'], st['y1']
    l0, l1 = st['landing'][2], st['landing'][3]
    ym = (y0 + y1) / 2; n = st['risers'] // 2
    _K.stair_run('VC_front_f1', M, M['terrazzo'], u0, u1, v0, l0, y0, ym, (0, 1), n, nosing=M['dark_metal'])
    _K.stair_run('VC_front_f2', M, M['terrazzo'], u0, u1, l1, v1, ym, y1, (0, 1), n, nosing=M['dark_metal'])
    # landing (solid block with a terrazzo top) + its WALK_
    box('VC_front_landing_top', M['terrazzo'], u0, u1, ym - 0.05, ym, l0, l1)
    box('VC_front_landing_body', M['wall_white'], u0, u1, y0, ym - 0.05, l0, l1)
    _K.walk_rect('WALK_VC_front_landing', u0, u1, l0, l1, ym)
    h = (ym - y0) / n
    # solid body under the steps (closed underside: the stair reads as one white monolith, photo-free inference)
    def vprof(name, mat, ua, ub, prof):
        prof = ccw(prof); k = len(prof)
        verts = [(ua, v, y) for v, y in prof] + [(ub, v, y) for v, y in prof]
        faces = [tuple(range(k)), tuple(range(k, 2 * k))[::-1]] + [(i, (i + 1) % k, k + (i + 1) % k, k + i) for i in range(k)]
        return mesh(name, [mat], verts, faces)
    vprof('VC_front_body1', M['wall_white'], u0, u1, [(v0, y0), (l0, y0), (l0, ym - h)])
    vprof('VC_front_body2', M['wall_white'], u0, u1, [(l1, y0), (v1, y0), (v1, y1 - h), (l1, ym - h)])
    # white cheeks (stringers) on both sides, 0.15 above the ramp line, down to the floor
    cheek = [(v0, y0), (v1, y0), (v1, y1 + 0.15), (l1, ym + 0.15), (l0, ym + 0.15), (v0, y0 + 0.15)]
    ct = 0.12
    vprof('VC_front_cheek_w', M['wall_white'], u0 - ct, u0, cheek)
    vprof('VC_front_cheek_e', M['wall_white'], u1, u1 + ct, cheek)
    # WEST side (u0, facing the open stair hall): sloped glass balustrade + steel handrail on the cheek
    uc = u0 - ct / 2
    path = [(uc, v0, y0 + 0.15), (uc, l0, ym + 0.15), (uc, l1, ym + 0.15), (uc, v1, y1 + 0.15)]
    sweep('VC_front_glass_w', M['glass'], path, [(-0.01, 0.0), (0.01, 0.0), (0.01, RAIL - 0.2), (-0.01, RAIL - 0.2)])
    sweep('VC_front_rail_w', M['steel'], path, [(-0.035, RAIL - 0.2), (0.035, RAIL - 0.2), (0.035, RAIL - 0.15), (-0.035, RAIL - 0.15)])
    # EAST side (u1, next to the robotics glass wall, which is the robotics zone's): handrail on posts at 0.9
    uc = u1 + ct / 2
    path = [(uc, v0, y0 + 0.9), (uc, l0, ym + 0.9), (uc, l1, ym + 0.9), (uc, v1, y1 + 0.9)]
    sweep('VC_front_rail_e', M['steel'], path, [(-0.025, -0.05), (0.025, -0.05), (0.025, 0.0), (-0.025, 0.0)])
    ramp = lambda v: (y0 + (ym - y0) * (v - v0) / (l0 - v0)) if v < l0 else ym if v < l1 else ym + (y1 - ym) * (v - l1) / (v1 - l1)
    for k in range(9):
        v = v0 + 0.15 + (v1 - v0 - 0.3) * k / 8; yr = ramp(v)
        box(f'VC_front_post_e{k}', M['steel'], uc - 0.02, uc + 0.02, yr + 0.15, yr + 0.85, v - 0.02, v + 0.02)
    # colliders: both sides for the full run, from the hall floor to 1.5 m above the top (bottom v0 / top v1 open)
    col('front_w', (u0, v0), (u0, v1), y0, y1 + 1.5, 1, 0.2)
    col('front_e', (u1, v0), (u1, v1), y0, y1 + 1.5, -1, 0.3)     # reaches the robotics glass (u 0.54)
    # rear of the stair body (corr_main behind it must not walk into it)
    col('front_back', (u0, v1), (u1, v1), y0, y1 - 0.4, -1, 0.2)
    # F2: guard on the void edge v1 between the F2 walkway (lobby_void west edge, shell's guard on it) and the stair
    lv = _G.void('lobby_void')['rect']
    f2 = _G.Y('f2')
    _K.guard('VC_open_n', M, [(lv[0], v1), (u0 - ct, v1)], f2, RAIL, 'glass')
    # slab-edge fascia inside the opening is the shell's (F2 slab sides)


# ------------------------------------------------------------------ 2. spiral stair geometry (plan)
class Spiral:
    def __init__(self):
        st = _G.stair('spiral'); vo = _G.void('spiral')
        self.cu, self.cv = st['center']
        self.sru, self.srv = st['ru'], st['rv']          # stair footprint oval
        self.vru, self.vrv = vo['ru'], vo['rv']          # slab opening oval
        W = FLIGHT_W
        # inner "eye" triangle (inner edges of the 3 flights), CCW, floor corner C0 toward -v (front stair / lobby side):
        # every outer point (eye + W) stays inside the stair oval (photo: one long flight + two shorter ones)
        ai, bi = self.sru - W, self.srv - W
        L = lambda a, b: (self.cu + a, self.cv + b)
        c30 = math.cos(math.radians(30))
        self.C = [L(0, -bi), L(ai * c30, bi * 0.5), L(-ai * c30, bi * 0.5)]
        self.d, self.n, self.len = [], [], []
        for i in range(3):
            a, b = self.C[i], self.C[(i + 1) % 3]
            du, dv = b[0] - a[0], b[1] - a[1]; l = math.hypot(du, dv)
            self.d.append((du / l, dv / l)); self.n.append((dv / l, -du / l)); self.len.append(l)
        self.H = _G.Y('f3') - _G.Y('f2')                   # storey height 4.5
        tot = sum(self.len); risers = round(self.H / 0.1667)
        # risers per flight proportional to the flight length (8 / 11 / 8 for the default oval)
        r = [round(risers * l / tot) for l in self.len]; r[1] += risers - sum(r)
        self.r = r; self.h = self.H / risers
        cum = [0, r[0], r[0] + r[1], risers]
        self.yc = [c * self.h for c in cum]                # heights (above the storey floor) at C0, C1, C2, C0'
        self.W = W
        # bridge from the floor corner C0 to the slab edge: parallel walls through the flights' outer corners
        self.Ao = self.P(0, 0, W)                          # flight A outer start corner
        self.Co = self.P(2, self.len[2], W)                # flight C outer end corner
        self.bw = abs((self.Ao[0] - self.cu))              # half-width of the bridge (along u)
        bv = lambda uu: self.cv - self.vrv * math.sqrt(max(0.0, 1 - ((uu - self.cu) / self.vru) ** 2))
        self.Bl = (self.Co[0], bv(self.Co[0]))             # left wall meets the void edge
        self.Br = (self.Ao[0], bv(self.Ao[0]))             # right wall meets the void edge

    def P(self, i, s, w):
        """point at distance s along flight i's inner edge, w outward."""
        c = self.C[i]; d = self.d[i]; n = self.n[i]
        return (c[0] + d[0] * s + n[0] * w, c[1] + d[1] * s + n[1] * w)

    def arc(self, ci, n_in, n_out, rad, seg=8):
        a0 = math.atan2(n_in[1], n_in[0]); a1 = math.atan2(n_out[1], n_out[0])
        while a1 < a0: a1 += 2 * math.pi
        c = self.C[ci]
        return [(c[0] + rad * math.cos(a0 + (a1 - a0) * k / seg), c[1] + rad * math.sin(a0 + (a1 - a0) * k / seg)) for k in range(seg + 1)]

    def outer_path(self, y):
        """outer edge of one storey (flight A, landing V1, flight B, landing V2, flight C, bridge left wall)."""
        W = self.W; yc = self.yc; p = []
        p += [(*self.P(0, 0, W), y + yc[0])]
        p += [(*q, y + yc[1]) for q in self.arc(1, self.n[0], self.n[1], W)]
        p += [(*q, y + yc[2]) for q in self.arc(2, self.n[1], self.n[2], W)]
        p += [(*self.Co, y + yc[3]), (*self.Bl, y + yc[3])]
        return p

    def inner_path(self, y):
        return [(*self.C[0], y + self.yc[0]), (*self.C[1], y + self.yc[1]), (*self.C[2], y + self.yc[2]), (*self.C[0], y + self.yc[3])]

    def landing_poly(self, ci):
        nin, nout = self.n[(ci - 1) % 3], self.n[ci]
        return [self.C[ci]] + self.arc(ci, nin, nout, self.W)

    def bridge_poly(self):
        t0 = math.atan2((self.Bl[1] - self.cv) / self.vrv, (self.Bl[0] - self.cu) / self.vru)
        t1 = math.atan2((self.Br[1] - self.cv) / self.vrv, (self.Br[0] - self.cu) / self.vru)
        while t1 < t0: t1 += 2 * math.pi
        edge = ell(self.cu, self.cv, self.vru, self.vrv, t0, t1, closed=False)
        return [self.C[0], self.Co] + edge + [self.Ao]


def flight_solid(name, M, sp, i, y0):
    """sawtooth solid for flight i (terrazzo treads + risers, white soffit/sides) + dark nosing strips (separate)."""
    r = sp.r[i]; L = sp.len[i]; t = L / r; h = sp.h; W = sp.W
    ya = y0 + sp.yc[i]
    prof = [(0, ya - SOFFIT)]
    for k in range(r):
        prof += [(k * t, ya + (k + 1) * h), ((k + 1) * t, ya + (k + 1) * h)]
    prof += [(L, ya + r * h - SOFFIT)]
    m = len(prof)
    verts = [(*sp.P(i, s, 0.0), y) for s, y in prof] + [(*sp.P(i, s, W), y) for s, y in prof]
    faces = [tuple(range(m)), tuple(range(m, 2 * m))[::-1]] + [(j, (j + 1) % m, m + (j + 1) % m, m + j) for j in range(m)]
    dvec = _K._bv(*sp.P(i, 1, 0), 0); d0 = _K._bv(*sp.P(i, 0, 0), 0)
    dx, dy = dvec[0] - d0[0], dvec[1] - d0[1]
    def fm(p):
        nz = p.normal.z
        if nz > 0.5: return 0
        if abs(nz) < 0.1 and -(p.normal.x * dx + p.normal.y * dy) > 0.9: return 0     # riser (faces down-stair)
        return 1
    o = mesh(name, [M['terrazzo'], M['stair_white']], verts, faces, fm)
    # two grey anti-slip grooves per tread near the nosing (photos stock / Class_009), single up-facing quads
    nv, nf = [], []
    for k in range(r - 1):
        yk = ya + (k + 1) * h + 0.004
        for s0 in (0.03, 0.09):
            q = [sp.P(i, k * t + s0, 0.08), sp.P(i, k * t + s0 + 0.03, 0.08), sp.P(i, k * t + s0 + 0.03, W - 0.08), sp.P(i, k * t + s0, W - 0.08)]
            q = ccw(q); b = len(nv)
            nv += [(u, v, yk) for u, v in q]; nf.append((b, b + 1, b + 2, b + 3))
    nos = mesh(name + '_nose', [M['terrazzo_band']], nv, nf, recalc=False)
    return [o, nos]


def spiral_storey(M, sp, y):
    """visual objects of one storey (floor y -> y + H), joined into one multi-material mesh."""
    parts = []
    for i in range(3):
        parts += flight_solid(f'VC_sp_fl{i}', M, sp, i, y)
    for ci in (1, 2):
        yl = y + sp.yc[ci]
        parts.append(prism(f'VC_sp_land{ci}', M['terrazzo'], M['stair_white'], sp.landing_poly(ci), yl - SOFFIT, yl))
    # outer solid white balustrade/stringer band + steel cap rail
    op = sp.outer_path(y)
    parts.append(sweep('VC_sp_outer', M['stair_white'], op, [(0, -SOFFIT - 0.05), (0.12, -SOFFIT - 0.05), (0.12, RAIL), (0, RAIL)]))
    parts.append(sweep('VC_sp_outer_rail', M['steel'], op, HANDRAIL))
    # inner (eye) side: white stringer, stainless mesh guard (translucent panel + top rail + posts)
    ip = sp.inner_path(y)
    parts.append(sweep('VC_sp_inner', M['stair_white'], ip, [(-0.12, -SOFFIT - 0.05), (0, -SOFFIT - 0.05), (0, 0.12), (-0.12, 0.12)], kmax=1.3))
    parts.append(sweep('VC_sp_mesh', M['glass'], ip, [(-0.07, 0.12), (-0.05, 0.12), (-0.05, RAIL - 0.06), (-0.07, RAIL - 0.06)], kmax=1.3))
    parts.append(sweep('VC_sp_irail', M['steel'], ip, [(-0.09, RAIL - 0.06), (-0.03, RAIL - 0.06), (-0.03, RAIL), (-0.09, RAIL)], kmax=1.3))
    for i in range(3):
        L = sp.len[i]; k = max(2, int(L / 1.1))
        for j in range(k + 1):
            s = min(max(L * j / k, 0.12), L - 0.12)
            pu, pv = sp.P(i, s, -0.06); yy = y + sp.yc[i] + (sp.yc[i + 1] - sp.yc[i]) * s / L
            parts.append(box(f'VC_sp_post{i}_{j}', M['steel'], pu - 0.02, pu + 0.02, yy + 0.1, yy + RAIL - 0.03, pv - 0.02, pv + 0.02))
    o = join(parts, 'VC_spiral_storey_0')
    # nothing of a storey may hang below its own floor (F2 slab / ground-lobby ceiling under the stair base)
    for vtx in o.data.vertices:
        if vtx.co.z < y: vtx.co.z = y
    return o


# ------------------------------------------------------------------ 3. ring floors, bulkheads, ring wall
def ring_floor(M, sp, y):
    """one floor (y = F3..F8 level) of the oval opening: ring slab, bulkhead + parapet + reveal, bridge slab + right
    bridge wall, closed doors on the ring wall, a few chairs/tables. Joined; duplicated per floor."""
    cu, cv, ru, rv = sp.cu, sp.cv, sp.vru, sp.vrv
    hole = ell(cu, cv, ru, rv); outer = ell(cu, cv, ru + RIM, rv + RIM)
    parts = [_K.slab('VC_ring_top', M['terrazzo_band'], outer, [hole], y - 0.05, y),
             _K.slab('VC_ring_under', M['ceiling_white'], outer, [hole], y - 0.35, y - 0.05)]
    # bulkhead (rounded bottom edge) + parapet: lathe along the void ellipse, profile (outward offset, dy)
    prof = [(0.32, -0.30), (0.32, -0.86), (0.24, -0.90), (0.12, -0.89), (0.05, -0.85), (0.01, -0.78), (0.0, -0.70)]
    parts.append(sweep('VC_bulkhead', M['stair_white'], [(u, v, y) for u, v in hole], prof + [(0.0, -0.02), (0.30, -0.02)], closed=True))
    # parapet: open arc from the bridge's right wall, the long way round, to its left wall
    t0 = math.atan2((sp.Br[1] - cv) / rv, (sp.Br[0] - cu) / ru); t1 = math.atan2((sp.Bl[1] - cv) / rv, (sp.Bl[0] - cu) / ru)
    while t1 < t0: t1 += 2 * math.pi
    arc = [(u, v, y) for u, v in ell(cu, cv, ru, rv, t0, t1, closed=False)]
    # walking along the arc CCW = right side is outward (the floor side)
    parts.append(sweep('VC_parapet', M['stair_white'], arc, [(0.0, -0.02), (0.15, -0.02), (0.15, RAIL), (0.0, RAIL)]))
    parts.append(sweep('VC_reveal', M['sign_dark'], arc, [(-0.014, RAIL - 0.05), (0.0, RAIL - 0.05), (0.0, RAIL + 0.008), (-0.014, RAIL + 0.008)]))
    # arrival landing at C0 + bridge to the slab edge (terrazzo top, white underside)
    parts.append(prism('VC_bridge', M['terrazzo'], M['stair_white'], sp.bridge_poly(), y - SOFFIT, y))
    parts.append(sweep('VC_bridge_wr', M['stair_white'], [(*sp.Br, y), (*sp.Ao, y)], [(0, -SOFFIT - 0.05), (0.12, -SOFFIT - 0.05), (0.12, RAIL), (0, RAIL)]))
    parts.append(sweep('VC_bridge_wr_rail', M['steel'], [(*sp.Br, y), (*sp.Ao, y)], HANDRAIL))
    # closed doors (dark leaves + frames) on the ring wall and a few navy chairs / yellow tables (photos stock/008)
    oru, orv = ru + RIM, rv + RIM
    def on_wall(t, inset):
        x, z = math.cos(t), math.sin(t)
        p = (cu + oru * x, cv + orv * z); nn = (x / oru, z / orv); l = math.hypot(*nn); nn = (nn[0] / l, nn[1] / l)
        tg = (-nn[1], nn[0])
        return (p[0] - nn[0] * inset, p[1] - nn[1] * inset), tg, nn
    for k, deg in enumerate((15, 70, 120, 165, 215, 320)):
        p, tg, nn = on_wall(math.radians(deg), 0.0)
        a = (p[0] - tg[0] * 0.55, p[1] - tg[1] * 0.55); b = (p[0] + tg[0] * 0.55, p[1] + tg[1] * 0.55)
        parts.append(_G.useg(f'VC_door{k}', M['wall_dark'], a, b, 0.06, y, y + 2.3, 1))
        a2 = (p[0] - tg[0] * 0.65, p[1] - tg[1] * 0.65); b2 = (p[0] + tg[0] * 0.65, p[1] + tg[1] * 0.65)
        parts.append(_G.useg(f'VC_doorf{k}', M['dark_metal'], a2, b2, 0.04, y + 2.3, y + 2.42, 1))
    for k, deg in enumerate(CHAIRS):
        p, tg, nn = on_wall(math.radians(deg), CH_IN)
        a = (p[0] - tg[0] * 0.35, p[1] - tg[1] * 0.35); b = (p[0] + tg[0] * 0.35, p[1] + tg[1] * 0.35)
        parts.append(_G.useg(f'VC_chair_s{k}', M['fabric_blue'], a, b, 0.6, y + 0.05, y + 0.45, 1))
        parts.append(_G.useg(f'VC_chair_b{k}', M['fabric_blue'], a, b, 0.15, y + 0.45, y + 0.95, 1))
    for k, deg in enumerate(TABLES):
        p, tg, nn = on_wall(math.radians(deg), TB_IN)
        parts.append(_K.cyl(f'VC_table{k}', M['accent_yellow'], p[0], p[1], 0.25, y + 0.0, y + 0.5, 10))
    return join(parts, 'VC_ring_floor_0')


def ring_furniture_cols(sp, y):
    """COL_ for the F3 chairs/tables (same placement as ring_floor)."""
    cu, cv = sp.cu, sp.cv; oru, orv = sp.vru + RIM, sp.vrv + RIM
    for name, degs, inset, half, th in (('chair', CHAIRS, CH_IN, 0.35, 0.6), ('table', TABLES, TB_IN - 0.25, 0.25, 0.5)):
        for k, deg in enumerate(degs):
            t = math.radians(deg); x, z = math.cos(t), math.sin(t)
            nn = (x / oru, z / orv); l = math.hypot(*nn); nn = (nn[0] / l, nn[1] / l); tg = (-nn[1], nn[0])
            p = (cu + oru * x - nn[0] * inset, cv + orv * z - nn[1] * inset)
            a = (p[0] - tg[0] * half, p[1] - tg[1] * half); b = (p[0] + tg[0] * half, p[1] + tg[1] * half)
            col(f'F3_{name}_{k}', a, b, y, y + 1.0, 1, th)


# ------------------------------------------------------------------ build
def build(bk, G, M, K):
    global _bk, _G, _K, _M
    _bk, _G, _K, _M = bk, G, K, M
    front_stair(M)

    sp = Spiral()
    f2, f3, f8 = G.Y('f2'), G.Y('f3'), G.Y('f8')
    levels = ['f3', 'f4', 'f5', 'f6', 'f7', 'f8']
    H = sp.H

    # spiral stair: one storey mesh at F2, linked duplicates for F3..F7 (6 storeys F2 -> F8)
    st0 = spiral_storey(M, sp, f2)
    for k in range(1, 6):
        dup(st0, f'VC_spiral_storey_{k}', H * k)

    # ring floors F3..F8
    rf = ring_floor(M, sp, f3)
    for k, lv in enumerate(levels[1:], start=1):
        dup(rf, f'VC_ring_floor_{k}', G.Y(lv) - f3)

    # F8 (top): no flight above -> close the start of flight A with a solid guard
    sweep('VC_f8_stop', M['stair_white'], [(*sp.C[0], f8), (*sp.Ao, f8)], [(-0.12, -0.02), (0.0, -0.02), (0.0, RAIL), (-0.12, RAIL)])

    # outer ring wall (closed lathe), F3 slab underside -> F8 ceiling
    cu, cv = sp.cu, sp.cv; oru, orv = sp.vru + RIM, sp.vrv + RIM
    ytop = G.Y('roof_l') - 0.2                       # 38.3: nothing reaches the exterior L roof (38.5)
    sweep('VC_ring_wall', M['wall_white'], [(u, v, 0.0) for u, v in ell(cu, cv, oru, orv)],
          [(0.0, f3 - 0.35), (0.15, f3 - 0.35), (0.15, ytop), (0.0, ytop)], closed=True)

    # F8 ceiling (black, photo 011) with the oval skylight well: white rounded collar, well top, glowing disc
    yc0, yc1 = 37.6, ytop
    hole = ell(cu, cv, sp.vru, sp.vrv)
    K.slab('VC_f8_ceiling', M['ceiling_dark'], ell(cu, cv, oru + 0.05, orv + 0.05), [hole], yc0, yc1)
    sweep('VC_sky_collar', M['stair_white'], [(u, v, 0.0) for u, v in hole],
          [(0.0, yc0 - 0.15), (0.12, yc0 - 0.2), (0.3, yc0 - 0.2), (0.3, yc0 + 0.01), (0.0, yc0 + 0.01)], closed=True)
    sweep('VC_sky_well', M['stair_white'], [(u, v, 0.0) for u, v in hole], [(-0.02, yc0), (0.0, yc0), (0.0, yc1), (-0.02, yc1)], closed=True)
    K.slab('VC_sky_top', M['ceiling_white'], hole, [ell(cu, cv, sp.vru * 0.55, sp.vrv * 0.6)], yc1 - 0.12, yc1 - 0.06)
    K.slab('VC_sky_disc', M['light'], ell(cu, cv, sp.vru * 0.56, sp.vrv * 0.61), [], yc1 - 0.1, yc1 - 0.08)

    # ---------------- helpers: walkable spiral F2 -> F3 + F3 ring
    W = sp.W; yc = sp.yc
    for i, nm in enumerate('ABC'):
        G.useg(f'STAIR_VC_sp_{nm}', None, sp.C[i], sp.C[(i + 1) % 3], W, f2 + yc[i], f2 + yc[i + 1], -1)
    # corner landings V1, V2 (two oriented squares each, see notes) and the arrival corner C0 at F3
    for ci in (1, 2):
        yl = f2 + yc[ci]; din, dout = sp.d[ci - 1], sp.d[ci]; c = sp.C[ci]
        walk_obb(f'sp_V{ci}a', c, (c[0] + din[0] * W, c[1] + din[1] * W), W, yl, -1)
        walk_obb(f'sp_V{ci}b', (c[0] - dout[0] * W, c[1] - dout[1] * W), c, W, yl, -1)
    c = sp.C[0]
    walk_obb('sp_V0a', c, (c[0] + sp.d[2][0] * W, c[1] + sp.d[2][1] * W), W, f3, -1)
    walk_obb('sp_V0b', (c[0] - sp.d[0][0] * W, c[1] - sp.d[0][1] * W), c, W, f3, -1)
    K.walk_rect('WALK_VC_sp_bridge', sp.Co[0] + 0.01, sp.Ao[0] - 0.01, cv - sp.vrv - 0.3, sp.Ao[1] + 0.05, f3)
    # outer balustrade / skirt colliders (from the F2 floor so nobody walks under the stair on F2)
    op = sp.outer_path(f2)
    for k in range(len(op) - 2):          # up to the flight-C outer end (the last piece is the bridge wall)
        a, b = op[k], op[k + 1]
        if math.hypot(b[0] - a[0], b[1] - a[1]) < 0.02: continue
        col(f'sp_out_{k}', a[:2], b[:2], f2, max(a[2], b[2]) + 1.5, -1)
    for i in range(3):                    # inner (eye) guards
        col(f'sp_in_{i}', sp.C[i], sp.C[(i + 1) % 3], f2, f2 + yc[i + 1] + 1.5, 1)
    col('sp_skirt_C0', sp.C[0], sp.Co, f2, f2 + 1.5, 1)                 # F2 mouth: no walking under flight C
    col('sp_bridge_l', sp.Co, sp.Bl, f3, f3 + 1.5, -1)
    col('sp_bridge_r', sp.Br, sp.Ao, f3, f3 + 1.5, -1)
    # F3 gate at the foot of flight A (F3 -> F4 closed): glass + steel frame, collider
    ga, gb = sp.C[0], sp.Ao
    G.useg('VC_gate_glass', M['glass'], ga, gb, 0.02, f3 + 0.1, f3 + 1.0, 1)
    G.useg('VC_gate_top', M['steel'], ga, gb, 0.05, f3 + 1.0, f3 + 1.05, 1)
    G.useg('VC_gate_bot', M['steel'], ga, gb, 0.05, f3 + 0.05, f3 + 0.1, 1)
    for k, p in enumerate((ga, gb)):
        box(f'VC_gate_post{k}', M['steel'], p[0] - 0.03, p[0] + 0.03, f3, f3 + 1.05, p[1] - 0.03, p[1] + 0.03)
    col('sp_gate', ga, gb, f3, f3 + 1.8, 1, 0.12)
    # F3 ring: parapet on the void side (bridge opening left free), outer wall
    t0 = math.atan2((sp.Br[1] - cv) / sp.vrv, (sp.Br[0] - cu) / sp.vru); t1 = math.atan2((sp.Bl[1] - cv) / sp.vrv, (sp.Bl[0] - cu) / sp.vru)
    while t1 < t0: t1 += 2 * math.pi
    par = ell(cu, cv, sp.vru + 0.15, sp.vrv + 0.15, t0, t1, closed=False)
    for k in range(len(par) - 1):
        col(f'F3_parapet_{k}', par[k], par[k + 1], f3, f3 + 1.5, 1, 0.15)
    wl = ell(cu, cv, oru, orv)
    for k in range(len(wl)):
        col(f'F3_wall_{k}', wl[k], wl[(k + 1) % len(wl)], f3, f3 + 2.5, -1, 0.2)
    ring_furniture_cols(sp, f3)
    # F3 ring WALK_: plan-aligned rectangles stepped around the void oval (each rectangle's inner corner on the oval)
    steps = 9
    for qx in (1, -1):
        for qy in (1, -1):
            for j in range(steps):
                th = math.radians(90 * j / steps)
                a0 = sp.vru * math.cos(th); b0 = sp.vrv * math.sin(th)
                ua, ub = sorted((cu + qx * a0, cu + qx * oru)); va, vb = sorted((cv + qy * b0, cv + qy * orv))
                if j == 0 and qy == -1: continue           # the j=0 rects of both v-halves are one rect
                if j == 0: va, vb = cv - orv, cv + orv
                K.walk_rect(f'WALK_VC_F3_ring_{"p" if qx > 0 else "m"}{"p" if qy > 0 else "m"}{j}', ua, ub, va, vb, f3)
    K.walk_rect('WALK_VC_F3_ring_n', cu - oru, cu + oru, cv + sp.vrv, cv + orv, f3)
    K.walk_rect('WALK_VC_F3_ring_s', cu - oru, cu + oru, cv - orv, cv - sp.vrv, f3)
