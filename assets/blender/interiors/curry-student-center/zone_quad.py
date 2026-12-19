"""zone 'quad' (prefix Q_), r4: Indoor Quad pit floor at L1 (pit tables), pit east wall (3 TVs, open double door to the food
court), wooden bleacher island (4 tiers x 0.40 up to bleacher_top), the TV kiosk console at L1, and every piece of Quad
furniture on the user's 2nd floor = NEU First (F1 4.3): west-strip four-tops, window two-tops, red sofa groups, dark seat
rows, booth room, F1 west counter rail + stools behind the atrium glass, curved balustrade over the entry hall, carpet
stripes. Brief: research/interiors/curry-student-center/zone-quad.md (r4 delta); notes: quad-notes.md.

Everything is read from plan.json v4 via G (rooms pit / bleachers / kiosk / atrium / quad / lounge_n / lobby_s / f1_plate /
u_stair_well, edges pit_wall_e / pit_rail / curved_balustrade, stairs, elevators, furniture anchors). Small local constants only.
Repeated furniture (tables, chairs, stools) = linked duplicates of small prototype meshes. Sofas / walls / stripes are merged
meshes built with the MB helper below.
"""
import math, random
import bpy, bmesh

# ---------------------------------------------------------------- local constants (metres)
WALL_T = 0.2          # pit east wall thickness
WAINSCOT = 1.2        # wood wainscot height on the pit face
RAIL_H = 1.07         # counter rail / balustrade / guard height
RAIL_D = 0.35         # counter rail top depth
GUARD = 1.07          # glass guard height (bleacher island)
TV_W, TV_H, TV_Y = 1.45, 0.82, 1.8     # 65" TVs, bottom 1.8 above the pit floor
DOOR_W, DOOR_H = 1.8, 2.4
STOOL_STEP = 0.6
CONSOLE_L, CONSOLE_D = 3.2, 0.8
RAIL_CLEAR = 1.2      # furniture keeps 1.2 m from every F1 rail (brief r4.4)


# ---------------------------------------------------------------- mesh builder (plan coords -> one object, one material)
class MB:
    """Accumulates closed prisms / quads in plan coordinates (u, v, y) and emits one mesh object.
    local=True: coordinates are prototype-local (Blender X = +u, Y = +v, Z = y) for linked duplicates."""
    def __init__(self, G, local=False):
        self.G, self.local, self.bm = G, local, bmesh.new()
        self.mi = 0          # material index given to new faces (multi-material prototypes)

    def P(self, u, v, y):
        if self.local: return (u, v, y)
        x, z = self.G.W(u, v); return (x, -z, y)

    def prism(self, pts, y0, y1, top=True, bottom=False, sides=True):
        pts = list(pts)
        a = sum(pts[i][0] * pts[(i + 1) % len(pts)][1] - pts[(i + 1) % len(pts)][0] * pts[i][1] for i in range(len(pts)))
        if a < 0: pts = pts[::-1]
        bm = self.bm
        b = [bm.verts.new(self.P(u, v, y0)) for u, v in pts]
        t = [bm.verts.new(self.P(u, v, y1)) for u, v in pts]
        if top: bm.faces.new(t).material_index = self.mi
        if bottom: bm.faces.new(b[::-1]).material_index = self.mi
        if sides:
            n = len(pts)
            for i in range(n):
                j = (i + 1) % n; bm.faces.new((b[i], b[j], t[j], t[i])).material_index = self.mi

    def box(self, u0, u1, v0, v1, y0, y1, **kw):
        self.prism([(u0, v0), (u1, v0), (u1, v1), (u0, v1)], y0, y1, **kw)

    def seg(self, a, b, w, y0, y1, off=0.0, **kw):
        """Box along plan segment a->b, width w centred at offset `off` to the left of a->b."""
        (u0, v0), (u1, v1) = a, b
        L = math.hypot(u1 - u0, v1 - v0); eu, ev = (u1 - u0) / L, (v1 - v0) / L; nu, nv = -ev, eu
        lo, hi = off - w / 2, off + w / 2
        self.prism([(u0 + nu * lo, v0 + nv * lo), (u1 + nu * lo, v1 + nv * lo),
                    (u1 + nu * hi, v1 + nv * hi), (u0 + nu * hi, v0 + nv * hi)], y0, y1, **kw)

    def cyl(self, u, v, r, y0, y1, n=8, **kw):
        self.prism([(u + r * math.cos(2 * math.pi * k / n), v + r * math.sin(2 * math.pi * k / n)) for k in range(n)], y0, y1, **kw)

    def quad(self, pts_uvy):
        self.bm.faces.new([self.bm.verts.new(self.P(*p)) for p in pts_uvy]).material_index = self.mi

    def mesh(self, name):
        me = bpy.data.meshes.new(name); self.bm.to_mesh(me); self.bm.free(); return me

    def obj(self, name, mat):
        if not len(self.bm.verts): self.bm.free(); return None
        me = self.mesh(name); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
        if mat is not None: me.materials.append(mat)
        return o


def proto(G, name, mat, fill):
    """Prototype mesh (local frame) for linked duplicates. mat/fill may be lists (one material slot per fill)."""
    mats, fills = (mat, fill) if isinstance(mat, (list, tuple)) else ([mat], [fill])
    mb = MB(G, local=True)
    for i, f in enumerate(fills):
        mb.mi = i; f(mb)
    me = mb.mesh(name)
    for m in mats:
        if m is not None: me.materials.append(m)
    return me


_inst_n = {}
def inst(G, prefix, me, u, v, y, ang=0.0):
    """Linked duplicate of prototype mesh `me` at plan (u, v), height y, rotated `ang` (rad, from +u toward +v)."""
    k = _inst_n.get(prefix, 0); _inst_n[prefix] = k + 1
    o = bpy.data.objects.new(f'{prefix}_{k}', me); bpy.context.collection.objects.link(o)
    x, z = G.W(u, v); o.location = (x, -z, y); o.rotation_euler = (0, 0, G.ROT + ang)
    return o


# ---------------------------------------------------------------- small geometry helpers
def lerp_line(a, b, v):
    """u on the line a-b at height v (plan)."""
    (u0, v0), (u1, v1) = a, b
    t = (v - v0) / (v1 - v0); return u0 + (u1 - u0) * t

def seg_dist(p, a, b):
    (px, py), (ax, ay), (bx, by) = p, a, b
    dx, dy = bx - ax, by - ay; L2 = dx * dx + dy * dy
    t = max(0.0, min(1.0, ((px - ax) * dx + (py - ay) * dy) / L2)) if L2 else 0.0
    return math.hypot(px - ax - t * dx, py - ay - t * dy)

def inside(G, p, poly, margin):
    if not G.pip(p[0], p[1], poly): return False
    n = len(poly)
    return all(seg_dist(p, poly[i], poly[(i + 1) % n]) >= margin for i in range(n))

def in_rect(p, r, m=0.0):
    return r[0] - m <= p[0] <= r[1] + m and r[2] - m <= p[1] <= r[3] + m

def rects_overlap(a, b):
    return a[0] < b[1] and b[0] < a[1] and a[2] < b[3] and b[2] < a[3]

def catmull(pts, n=6):
    """Smooth a polyline through its points (Catmull-Rom, n sub-steps per span)."""
    P = [pts[0]] + list(pts) + [pts[-1]]; out = []
    for i in range(1, len(P) - 2):
        p0, p1, p2, p3 = P[i - 1], P[i], P[i + 1], P[i + 2]
        for k in range(n):
            t = k / n; t2, t3 = t * t, t * t * t
            out.append(tuple(0.5 * (2 * p1[c] + (-p0[c] + p2[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t2
                                    + (-p0[c] + 3 * p1[c] - 3 * p2[c] + p3[c]) * t3) for c in (0, 1)))
    out.append(tuple(pts[-1])); return out


def shift(a, b, d):
    """Plan segment a->b moved by d to its left."""
    (u0, v0), (u1, v1) = a, b
    L = math.hypot(u1 - u0, v1 - v0); nu, nv = -(v1 - v0) / L, (u1 - u0) / L
    return (u0 + nu * d, v0 + nv * d), (u1 + nu * d, v1 + nv * d)


# ---------------------------------------------------------------- build (r4)
def build(bk, G, M):
    P = G.PLAN
    L1, F1, BTOP, CEIL1 = G.Y('L1'), G.Y('F1'), G.Y('bleacher_top'), G.Y('L1_ceiling')
    pit = G.room('pit'); pit_rect = pit['rect']; pit_poly = G.rpoly(pit)
    atr = G.room('atrium')['rect']
    ble = G.room('bleachers')['rect']
    kio = G.room('kiosk')['rect']
    pstair = G.stair('pit_stair')['rect']
    cstair = G.stair('curved_stair')['rect']
    plate = G.room('f1_plate'); cst_top = plate['curved_stair_top']
    # F1 voids (plan.json f1_plate.voids: atrium, u_stair_well, curved_stair_top), as rects
    voids = {k: tuple(plate[k] if k in plate else G.room(k)['rect']) for k in plate['voids']}
    cols = P['furniture']['columns_sq']
    col_boxes = [(c[0] - 0.43, c[0] + 0.43, c[1] - 0.43, c[1] + 0.43) for c in cols]
    # keep-clear rects on F1 given by the lead (zone-quad.md r4 item 4)
    KEEP = {'curved_stair arrival': (17.8, 22.1, 40.29, 41.8), 'Gallery 360 start': (7.3, 10.0, 54.5, 57.4),
            'elevator bridge end': (10.0, 11.64, 13.2, 16.0)}
    # r4.1 delta: f1_arrival free; 1.4 m free at the curved bench's north end (up to the north wall), 1.5 m round its south end
    cbp = G.edge('curved_balustrade')['pts']; lounge_r = G.room('lounge_n')['rect']
    KEEP['f1_arrival'] = tuple(G.room('f1_arrival')['rect'])
    KEEP['bench north end'] = (cbp[0][0] - 0.7, cbp[0][0] + 1.4, cbp[0][1], lounge_r[3])
    KEEP['bench south end'] = (cbp[-1][0] - 1.5, cbp[-1][0] + 1.5, cbp[-1][1] - 1.5, cbp[-1][1] + 1.5)

    mb = {k: MB(G) for k in ('carpet', 'wood_light', 'wall_paint', 'neu_red', 'floor_dark', 'glass', 'steel',
                             'dark_metal', 'screen', 'trim_white', 'chair', 'wood')}
    col_n = [0]
    def COL(kind, u0, u1, y0, y1, v0, v1):
        G.ubox(f'COL_Q_{kind}_{col_n[0]}', None, u0, u1, y0, y1, v0, v1); col_n[0] += 1
    def COLseg(kind, a, b, t, y0, y1, side=1):
        G.useg(f'COL_Q_{kind}_{col_n[0]}', None, a, b, t, y0, y1, side=side); col_n[0] += 1
    def COLc(kind, a, b, w, y0, y1, off=0.0):
        """COL_ box along a->b, width w centred at offset `off` to the left."""
        p, q = shift(a, b, off - w / 2); COLseg(kind, p, q, w, y0, y1, side=1)
    walk_n = [0]
    def WALK(u0, u1, v0, v1, y):
        if u1 - u0 > 0.02 and v1 - v0 > 0.02:
            G.ubox(f'WALK_Q_{walk_n[0]}', None, u0, u1, y - 0.1, y, v0, v1); walk_n[0] += 1
    moved = []

    # ================================================ 1. pit = atrium floor at L1 (carpet + WALK_, tiles <= 12 m)
    mb['carpet'].prism(pit_poly, L1 - 0.05, L1 + 0.005)
    pu0, pu1, pv0, pv1 = pit_rect
    nu_, nv_ = math.ceil((pu1 - pu0) / 12), math.ceil((pv1 - pv0) / 12)
    for i in range(nu_):
        for j in range(nv_):
            WALK(pu0 + (pu1 - pu0) * i / nu_, pu0 + (pu1 - pu0) * (i + 1) / nu_,
                 pv0 + (pv1 - pv0) * j / nv_, pv0 + (pv1 - pv0) * (j + 1) / nv_, L1)

    # ================================================ 2. pit east wall (L1 -> L1 ceiling): wainscot, 3 TVs, OPEN double door
    we = G.edge('pit_wall_e'); E_a, E_b = tuple(we['a']), tuple(we['b'])     # a north, b south; body on the +u side (left)
    Le = math.hypot(E_b[0] - E_a[0], E_b[1] - E_a[1])
    eu, ev = (E_b[0] - E_a[0]) / Le, (E_b[1] - E_a[1]) / Le
    inn = (ev, -eu)                                                          # unit normal into the pit
    pte = lambda s: (E_a[0] + eu * s, E_a[1] + ev * s)
    s_of_v = lambda v: (E_a[1] - v) / (E_a[1] - E_b[1]) * Le
    dv = max(we['door_v'], E_b[1] + 0.15 + DOOR_W / 2)                       # keep a 0.15 jamb at the wall's south end
    if abs(dv - we['door_v']) > 1e-6: moved.append(f'pit_wall_e door centre v {we["door_v"]} -> {dv:.2f} (0.15 m jamb at the wall end)')
    ds = s_of_v(dv); gap = (ds - DOOR_W / 2, ds + DOOR_W / 2)
    cuts = [(0, 0), gap, (Le, Le)]
    for (_, p1), (s0, _) in zip(cuts, cuts[1:]):
        pa, pb = pte(p1), pte(s0)
        mb['wall_paint'].seg(pa, pb, WALL_T, L1, CEIL1, off=WALL_T / 2)
        mb['wood_light'].seg(pa, pb, 0.03, L1, L1 + WAINSCOT, off=-0.015)
        mb['trim_white'].seg(pa, pb, 0.045, L1 + WAINSCOT, L1 + WAINSCOT + 0.04, off=-0.0225)
        COLseg('pitwall', pa, pb, WALL_T, L1, CEIL1, side=1)
    da, db = pte(gap[0]), pte(gap[1])
    mb['wall_paint'].seg(da, db, WALL_T, L1 + DOOR_H + 0.08, CEIL1, off=WALL_T / 2)       # lintel
    mb['dark_metal'].seg(da, db, WALL_T + 0.04, L1 + DOOR_H, L1 + DOOR_H + 0.08, off=WALL_T / 2)
    for s in gap:                                                                         # jambs
        mb['dark_metal'].seg(pte(s - 0.05), pte(s + 0.05), WALL_T + 0.04, L1, L1 + DOOR_H, off=WALL_T / 2)
    # the two leaves parked open at 90 deg into the pit, each on the outside of its jamb (no COL_ across the opening)
    LW = DOOR_W / 2 - 0.04
    for s, sg in ((gap[0] - 0.05, -1), (gap[1] + 0.05, 1)):
        p = pte(s); q = (p[0] + inn[0] * LW, p[1] + inn[1] * LW)
        mb['wood'].seg(p, q, 0.05, L1, L1 + DOOR_H - 0.02)
        mb['glass'].seg((p[0] + inn[0] * 0.2, p[1] + inn[1] * 0.2), (p[0] + inn[0] * (LW - 0.2), p[1] + inn[1] * (LW - 0.2)),
                        0.07, L1 + 1.1, L1 + 2.0)   # vision panel (proud of the leaf)
        COLc('doorleaf', p, q, 0.08, L1, L1 + DOOR_H)
    # 3 TVs (65") with a wall plate beneath each (packet), on the pit face
    for tv in we['tv_v']:
        s = s_of_v(tv)
        a, b = pte(s - TV_W / 2), pte(s + TV_W / 2)
        mb['dark_metal'].seg(a, b, 0.05, L1 + TV_Y, L1 + TV_Y + TV_H, off=-0.025)
        mb['screen'].seg(pte(s - TV_W / 2 + 0.03), pte(s + TV_W / 2 - 0.03), 0.06, L1 + TV_Y + 0.03, L1 + TV_Y + TV_H - 0.03, off=-0.03)
        mb['trim_white'].seg(pte(s - 0.15), pte(s + 0.15), 0.04, L1 + TV_Y - 0.45, L1 + TV_Y - 0.25, off=-0.02)

    # ================================================ 3. bleacher island: 4 tiers x 0.40 rising -u, cut at pit_stair
    NT = 4; tier_d = (ble[1] - ble[0]) / NT; rise = (BTOP - L1) / NT
    bv0, bv1 = ble[2], ble[3]
    blocks = [(bv0, pstair[2]), (pstair[3], bv1)]
    rng = random.Random(41)
    tiers = []
    for k in range(1, NT + 1):
        tiers.append((ble[1] - k * tier_d, ble[1] - (k - 1) * tier_d, L1 + k * rise))
    for (v0, v1) in blocks:
        for k, (ul, uh, h) in enumerate(tiers, 1):
            mb['wood_light'].box(ul, uh, v0, v1, L1, h)
            WALK(ul, uh, v0, v1, h)
            mb['floor_dark'].box(uh - 0.006, uh + 0.004, v0 + 0.01, v1 - 0.01, h - 0.03, h - 0.01, top=False)   # riser shadow line
            if k <= 3:   # red seat cushions on tiers 1-3 (photos neu_m041v018x, curry-sabo; panorama yaw 0)
                v = v0 + 0.4
                while v < v1 - 0.9:
                    if rng.random() < 0.4:
                        w = rng.choice((0.45, 0.6))
                        mb['neu_red'].box(ul + 0.1, ul + 0.55, v, v + w, h, h + 0.08)
                    v += rng.uniform(0.9, 1.6)
    # back (u = ble u0): the top tier's wood face runs down to L1 (the box above); frameless glass guard + steel rail on top
    gb_a, gb_b = (ble[0] + 0.03, bv0), (ble[0] + 0.03, bv1)
    mb['glass'].seg(gb_a, gb_b, 0.02, BTOP + 0.05, BTOP + GUARD - 0.05)
    mb['steel'].seg(gb_a, gb_b, 0.05, BTOP + GUARD - 0.05, BTOP + GUARD)
    COL('ble_back', ble[0] - 0.02, ble[0] + 0.1, L1, BTOP + GUARD, bv0, bv1)
    # both ends: guard wherever a tier is > 0.5 m above L1 (tiers 2-4), stepped glass on each tier; COL_ from L1
    hi_u = max(ul for ul, uh, h in tiers if h - L1 <= 0.5 + 1e-6) if any(h - L1 <= 0.5 + 1e-6 for _, _, h in tiers) else ble[1]
    for vv, sg in ((bv0 + 0.03, 1), (bv1 - 0.03, -1)):
        for ul, uh, h in tiers:
            if h - L1 <= 0.5 + 1e-6: continue
            mb['glass'].seg((ul, vv), (uh, vv), 0.02, h + 0.05, h + GUARD - 0.05)
            mb['steel'].seg((ul, vv), (uh, vv), 0.05, h + GUARD - 0.05, h + GUARD)
            mb['dark_metal'].box(uh - 0.03, uh + 0.0, vv - 0.025, vv + 0.025, h, h + GUARD)
        v0_, v1_ = (vv - 0.03, vv + 0.07) if sg > 0 else (vv - 0.07, vv + 0.03)
        COL('ble_end', ble[0], hi_u, L1, BTOP + GUARD, v0_, v1_)

    # ================================================ 4. TV kiosk console at L1 (against the kiosk front u1, facing the pit)
    ku1, kv1 = kio[1], kio[3]
    cv1 = kv1 - 0.15; cv0 = cv1 - CONSOLE_L; cu0, cu1 = ku1, ku1 + CONSOLE_D
    yb, yf = L1 + 1.12, L1 + 0.82   # top of the sloping face at the back / front
    prof = [(cu0, L1), (cu1, L1), (cu1, yf), (cu0, yb)]
    wb = mb['wood_light']
    vs0 = [wb.bm.verts.new(wb.P(u, cv0, y)) for u, y in prof]; vs1 = [wb.bm.verts.new(wb.P(u, cv1, y)) for u, y in prof]
    wb.bm.faces.new(vs0); wb.bm.faces.new(vs1[::-1])
    for i in range(4):
        j = (i + 1) % 4; wb.bm.faces.new((vs0[j], vs0[i], vs1[i], vs1[j]))
    mb['dark_metal'].box(cu0 - 0.01, cu1 + 0.01, cv0 + 0.05, cv1 - 0.05, L1, L1 + 0.08, top=False)   # dark plinth line
    mid = (cv0 + cv1) / 2
    for s0, s1 in ((cv0 + 0.12, mid - 0.06), (mid + 0.06, cv1 - 0.12)):
        ua, ub = cu0 + 0.12, cu1 - 0.06
        ya = yb + (yf - yb) * (ua - cu0) / (cu1 - cu0) + 0.012; yb_ = yb + (yf - yb) * (ub - cu0) / (cu1 - cu0) + 0.012
        mb['screen'].quad([(ua, s0, ya), (ub, s0, yb_), (ub, s1, yb_), (ua, s1, ya)])
        mb['dark_metal'].box(cu1 - 0.03, cu1 + 0.005, s0 + 0.3, s1 - 0.3, L1 + 0.35, L1 + 0.45, top=False)
    COL('console', cu0, cu1, L1, yb, cv0, cv1)

    # ================================================ furniture prototypes (local frame: X = +u, Y = +v)
    def chair_fill(m, dx=0.0, dy=0.0, rot=0.0):
        """Low-poly chair (24 tris): seat block, back slab (front/back/top), two sled-leg panels. Back toward local +X."""
        c, s_ = math.cos(rot), math.sin(rot)
        def R(x, y): return (dx + x * c - y * s_, dy + x * s_ + y * c)
        def face(*pts): m.quad([(*R(x, y), z) for x, y, z in pts])
        m.prism([R(x, y) for x, y in ((-0.21, -0.22), (0.21, -0.22), (0.21, 0.22), (-0.21, 0.22))], 0.42, 0.47)   # seat
        x0, x1, y0, y1, z0, z1 = 0.18, 0.23, -0.21, 0.21, 0.47, 0.86                                           # back
        face((x0, y1, z0), (x0, y0, z0), (x0, y0, z1), (x0, y1, z1)); face((x1, y0, z0), (x1, y1, z0), (x1, y1, z1), (x1, y0, z1))
        face((x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1))
        for lx in (-0.18, 0.18):                                                                                # leg panels
            face((lx, -0.18, 0.0), (lx, 0.18, 0.0), (lx, 0.18, 0.42), (lx, -0.18, 0.42))
            face((lx, 0.18, 0.0), (lx, -0.18, 0.0), (lx, -0.18, 0.42), (lx, 0.18, 0.42))
    CH_OFF = 0.62
    chair_pos4 = [(CH_OFF, 0, 0.0), (-CH_OFF, 0, math.pi), (0, CH_OFF, math.pi / 2), (0, -CH_OFF, -math.pi / 2)]
    chair_pos2 = [(0, 0.5, math.pi / 2), (0, -0.5, -math.pi / 2)]
    def base_fill(m, r):
        m.box(-0.04, 0.04, -0.04, 0.04, 0.03, 0.71, top=False)
        m.box(-r, r, -0.03, 0.03, 0.0, 0.03); m.box(-0.03, 0.03, -r, r, 0.0, 0.03)
    tableset = {}
    def table_proto(kind, keep, pos):
        """One linked-duplicate mesh per (table kind, kept chairs): top + base + chairs, 3 material slots (fewer GLB nodes)."""
        key = (kind, keep)
        if key not in tableset:
            r = 0.45 if kind == 4 else 0.35
            fills = [lambda m: m.box(-r, r, -r, r, 0.71, 0.75), lambda m: base_fill(m, 0.3 if kind == 4 else 0.25)]
            mats = [M['trim_white'] if kind == 4 else M['wood_light'], M['dark_metal']]
            if keep:
                fills.append(lambda m: [chair_fill(m, x, y, rr) for (x, y, rr) in [pos[i] for i in keep]]); mats.append(M['chair'])
            tableset[key] = proto(G, f'Q_table_{len(tableset)}', mats, fills)
        return tableset[key]
    def stool_seat_f(m): m.cyl(0, 0, 0.18, 0.72, 0.77, n=6)
    def stool_base_f(m):
        m.box(-0.025, 0.025, -0.025, 0.025, 0.03, 0.72, top=False); m.cyl(0, 0, 0.2, 0.0, 0.03, n=6, sides=False)
    stool_me = proto(G, 'Q_stool', [M['chair'], M['dark_metal']], [stool_seat_f, stool_base_f])

    # ================================================ blocking rules
    # L1 (pit): stair rects + their 1.2 m straight run-out bands (feet/heads at L1), console, columns
    RUN = 1.2
    l1_zones = []
    for st in P['stairs']:
        if st['y0'] not in ('L1', 'pit') and st['y1'] not in ('L1', 'pit', 'bleacher_top'): continue
        u0, u1, v0, v1 = st['rect']; eu_, ev_ = st['rise_dir']
        l1_zones.append(((u0, u1, v0, v1), st['id']))
        if ev_ == 0: l1_zones += [((u0 - RUN, u0, v0, v1), st['id']), ((u1, u1 + RUN, v0, v1), st['id'])]
        else: l1_zones += [((u0, u1, v0 - RUN, v0), st['id']), ((u0, u1, v1, v1 + RUN), st['id'])]
    l1_zones.append(((cu0, cu1, cv0, cv1), 'console'))
    l1_zones.append(((ble[0], ble[1], ble[2], ble[3]), 'bleachers'))
    l1_zones.append(((pit_rect[1] - 1.2, pit_rect[1] + 0.5, dv - DOOR_W / 2 - 0.4, dv + DOOR_W / 2 + 0.4), 'pit door'))
    # F1: rail bands (atrium void edges, curved stair top sides), keep-clear rects, voids
    rail_bands = [((z[0] - RAIL_CLEAR, z[1] + RAIL_CLEAR, z[2] - RAIL_CLEAR, z[3] + RAIL_CLEAR), f'{k} rail') for k, z in voids.items()]
    f1_hard = [(z, f'{k} void') for k, z in voids.items()] + [(r, k) for k, r in KEEP.items()]
    def f1_hits(r, rails=True):
        return [k for z, k in f1_hard + (rail_bands if rails else []) if rects_overlap(r, z)]
    def col_hit(r, m=0.0):
        return any(rects_overlap(r, (c[0] - m, c[1] + m, c[2] - m, c[3] + m)) for c in col_boxes)

    seats = {'pit': 0, 'F1_tables': 0, 'F1_stools': 0, 'F1_lounge': 0, 'F1_sofa': 0}
    def table(kind, u, v, y, poly, hits, zone):
        four = kind == 4
        pos = chair_pos4 if four else chair_pos2
        r = 0.45 if four else 0.35
        if hits((u - r, u + r, v - r, v + r)):   # nudge (<= 0.6 m) before dropping
            for d in [k * 0.05 for k in range(1, 13)]:
                c = next(((u + du, v + dv_) for du, dv_ in ((d, 0), (-d, 0), (0, d), (0, -d))
                          if not hits((u + du - r, u + du + r, v + dv_ - r, v + dv_ + r)) and inside(G, (u + du, v + dv_), poly, r)), None)
                if c:
                    moved.append(f'table{kind} ({u:.2f},{v:.2f}) -> ({c[0]:.2f},{c[1]:.2f}) ({hits((u - r, u + r, v - r, v + r))})'); u, v = c; break
        if hits((u - r, u + r, v - r, v + r)):
            moved.append(f'table{kind} at ({u:.2f},{v:.2f}) dropped ({hits((u - r, u + r, v - r, v + r))})'); return
        keep = []
        for i, (dx, dy, _) in enumerate(pos):
            p = (u + dx, v + dy); cr = (p[0] - 0.25, p[0] + 0.25, p[1] - 0.25, p[1] + 0.25)
            if inside(G, p, poly, 0.3) and not hits(cr) and not col_hit(cr, 0.05): keep.append(i)
            elif inside(G, p, poly, 0.3) and not col_hit(cr, 0.05):
                moved.append(f'table{kind} at ({u:.2f},{v:.2f}): chair {i} dropped ({hits(cr)})')
        keep = tuple(keep)
        inst(G, 'Q_table', table_proto(kind, keep, pos), u, v, y)
        COL('table', u - r, u + r, y, y + 0.75, v - r, v + r)
        seats[zone] += len(keep)

    # ================================================ 5. pit tables at L1 (QP 32 four-tops)
    l1_hits = lambda r: [k for z, k in l1_zones if rects_overlap(r, z)]
    for u, v in P['furniture']['pit_tables_4top']:
        table(4, u, v, L1, pit_poly, l1_hits, 'pit')

    # ================================================ 6. F1 tables: west-strip four-tops, window two-tops, booth
    quad_poly = G.rect(G.room('quad')['rect'])
    booth = tuple(P['furniture']['booth_room'])
    f1t_hits = lambda r: f1_hits(r) + (['booth'] if rects_overlap(r, booth) else [])
    for u, v in P['furniture']['upper_tables_4top']:
        table(4, u, v, F1, quad_poly, f1t_hits, 'F1_tables')
    for u, v in P['furniture']['window_tables_2top']:
        if not G.pip(u, v, quad_poly):
            moved.append(f'window table ({u:.2f},{v:.2f}) skipped (outside the F1 plate: open NW court)'); continue
        table(2, max(u, 0.9), v, F1, quad_poly, f1t_hits, 'F1_tables')

    # ================================================ 7. F1 west counter rail (pit_rail) behind the atrium glass + stools
    pr = G.edge('pit_rail')
    ra_v, rb_v = sorted((pr['a'][1], pr['b'][1]))
    CF = atr[0] - 0.19                     # counter's void-side face <= 11.45: atrium's glass stands at void edge - 0.1 (lead r4 answer 6)
    CB = CF - RAIL_D
    v_lo, v_hi = max(ra_v, atr[2]) + 0.3, min(rb_v, atr[3]) - 0.3
    blocked = sorted([(c[2] - 0.1, c[3] + 0.1) for c in col_boxes if c[1] > CB and c[0] < CF] +
                     [(z[2], z[3]) for z in KEEP.values() if z[1] > CB and z[0] < CF])
    runs = []; v = v_lo
    for b0, b1 in blocked:
        if b1 <= v: continue
        if b0 > v and b0 - v >= 1.0: runs.append((v, min(b0, v_hi)))
        v = max(v, b1)
        if v >= v_hi: break
    if v_hi - v >= 1.0: runs.append((v, v_hi))
    for v0, v1 in runs:
        mb['wood_light'].box(CB, CF, v0, v1, F1 + RAIL_H - 0.05, F1 + RAIL_H)
        mb['dark_metal'].box(CF - 0.06, CF, v0, v1, F1 + RAIL_H - 0.25, F1 + RAIL_H - 0.05)      # apron
        n = max(1, round((v1 - v0) / 1.5))
        for i in range(n + 1):
            pv = v0 + 0.05 + (v1 - v0 - 0.1) * i / n
            mb['dark_metal'].box(CF - 0.08, CF - 0.02, pv - 0.03, pv + 0.03, F1, F1 + RAIL_H - 0.05)
        COL('counter', CB, CF, F1, F1 + RAIL_H, v0, v1)
        vv = v0 + 0.4
        while vv < v1 - 0.35:
            su = CB - 0.3
            inst(G, 'Q_stool', stool_me, su, vv, F1)
            seats['F1_stools'] += 1; vv += STOOL_STEP

    # ================================================ 8. curved bench / low wall (brief r4.1 delta + plan.json r4.1: between the
    # north lounge and f1_arrival, both at F1; QP shape, 0.8 wide, ~0.8 high, open at both ends, COL_). Built as a double-sided upholstered bench round a
    # 0.8 high central back wall (QP "bench" reading + the dark seat row traced along its lounge side), on the traced pts.
    cb = [tuple(p) for p in G.edge('curved_balustrade')['pts']]          # north -> south; lounge on the left (+u)
    pts = catmull(cb, n=5)
    BW, BACK_T, SEAT_H, BACK_H = 0.8, 0.14, 0.45, 0.8
    seat_w = (BW - BACK_T) / 2
    for i in range(len(pts) - 1):
        a, b = pts[i], pts[i + 1]
        mb['wall_paint'].seg(a, b, BACK_T, F1, F1 + BACK_H - 0.03)
        mb['trim_white'].seg(a, b, BACK_T + 0.02, F1 + BACK_H - 0.03, F1 + BACK_H)
        for sg in (1, -1):
            mb['chair'].seg(a, b, seat_w, F1, F1 + SEAT_H, off=sg * (BACK_T + seat_w) / 2)
        COLc('bench', a, b, BW, F1, F1 + BACK_H)
    blen = sum(math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]) for i in range(len(pts) - 1))
    seats['F1_lounge'] += 2 * int(blen / 0.6)
    darks = [tuple(r) for r in P['furniture']['dark_seat_rows']]
    near = lambda d: min(seg_dist(((d[0] + d[1]) / 2, (d[2] + d[3]) / 2), pts[i], pts[i + 1]) for i in range(len(pts) - 1))
    bench_rows = [d for d in darks if near(d) < 1.5]     # = the lounge side of the bench (not built twice)

    # ================================================ 9. red sofa groups, dark seat rows, booth (F1)
    def rooms_center(r):
        c = ((r[0] + r[1]) / 2, (r[2] + r[3]) / 2)
        for rid in ('lounge_n', 'lobby_s', 'quad'):
            rr = G.room(rid)['rect']
            if in_rect(c, rr): return ((rr[0] + rr[1]) / 2, (rr[2] + rr[3]) / 2)
        return c
    sofa_rects = []
    def place(r, label):
        """F1 rule: keep the QP rect; if it only breaks the 1.2 m rail band, slide it straight away from that rail by the
        smallest amount (logged); if it hits a void / keep-clear rect it is dropped (lead r4: a clipped group reads wrong)."""
        r = tuple(r); r0 = r
        rb = [z for z, k in rail_bands if rects_overlap(r, z)]
        if rb and not f1_hits(r, rails=False):
            z = rb[0]
            for d in sorted([(z[3] - r[2], 1), (z[2] - r[3], 1), (z[1] - r[0], 0), (z[0] - r[1], 0)], key=lambda x: abs(x[0])):
                c = (r[0] + d[0], r[1] + d[0], r[2], r[3]) if d[1] == 0 else (r[0], r[1], r[2] + d[0], r[3] + d[0])
                if not f1_hits(c) and not col_hit(c) and not any(rects_overlap(c, s) for s in sofa_rects):
                    r = c; break
        h = f1_hits(r)
        if h: r = None
        if r != r0: moved.append(f'{label} {tuple(round(x, 2) for x in r0)} -> {tuple(round(x, 2) for x in r) if r else "dropped"} ({h or [k for z, k in rail_bands if rects_overlap(r0, z)]})')
        return r
    def sofa_row(r, along_u, back_side, red=True):
        u0, u1, v0, v1 = r
        L = (u1 - u0) if along_u else (v1 - v0); n = max(1, round(L / 0.85)); w = L / n
        m = mb['neu_red'] if red else mb['chair']
        for i in range(n):
            if along_u: m.box(u0 + i * w + 0.015, u0 + (i + 1) * w - 0.015, v0, v1, F1, F1 + 0.42)
            else: m.box(u0, u1, v0 + i * w + 0.015, v0 + (i + 1) * w - 0.015, F1, F1 + 0.42)
        if back_side:
            if along_u:
                bv = (v1 - 0.2, v1) if back_side > 0 else (v0, v0 + 0.2); m.box(u0, u1, bv[0], bv[1], F1 + 0.42, F1 + 0.8)
                for a0, a1 in ((u0, u0 + 0.15), (u1 - 0.15, u1)): m.box(a0, a1, v0, v1, F1 + 0.42, F1 + 0.62)
            else:
                bu = (u1 - 0.2, u1) if back_side > 0 else (u0, u0 + 0.2); m.box(bu[0], bu[1], v0, v1, F1 + 0.42, F1 + 0.8)
                for a0, a1 in ((v0, v0 + 0.15), (v1 - 0.15, v1)): m.box(u0, u1, a0, a1, F1 + 0.42, F1 + 0.62)
        return n
    def side_table(u, v):
        r = (u - 0.22, u + 0.22, v - 0.22, v + 0.22)
        if f1_hits(r) or col_hit(r) or any(rects_overlap(r, s) for s in sofa_rects):
            moved.append(f'side table at ({u:.2f},{v:.2f}) dropped'); return
        mb['wood_light'].box(r[0], r[1], r[2], r[3], F1, F1 + 0.45)
    for k, r in enumerate(P['furniture']['red_sofa_groups']):
        u0, u1, v0, v1 = r
        for d in darks:   # a dark seat row inside the same footprint wins (QP: red + dark modules side by side)
            if rects_overlap(r, d) and d[2] <= v0 + 0.1 and d[3] >= v1 - 0.1:
                if d[0] - u0 < u1 - d[1]: u0 = max(u0, d[1] + 0.05)
                else: u1 = min(u1, d[0] - 0.05)
        rr = place((u0, u1, v0, v1), f'red_sofa_groups[{k}]')
        if rr is None: continue
        sofa_rects.append(rr); u0, u1, v0, v1 = rr
        along_u = (u1 - u0) >= (v1 - v0); D = (v1 - v0) if along_u else (u1 - u0)
        c = rooms_center(rr); cc = ((u0 + u1) / 2, (v0 + v1) / 2)
        away = (1 if cc[1] > c[1] else -1) if along_u else (1 if cc[0] > c[0] else -1)
        Ln = max(1, round(((u1 - u0) if along_u else (v1 - v0)) / 0.85))
        if D >= 2.4:   # two rows facing each other, coffee table between
            rd = 0.85
            if along_u: sofa_row((u0, u1, v0, v0 + rd), True, -1); sofa_row((u0, u1, v1 - rd, v1), True, 1)
            else: sofa_row((u0, u0 + rd, v0, v1), False, -1); sofa_row((u1 - rd, u1, v0, v1), False, 1)
            mb['wood_light'].box(cc[0] - 0.4, cc[0] + 0.4, cc[1] - 0.4, cc[1] + 0.4, F1, F1 + 0.4)
            n_s = 2 * Ln
        elif D >= 1.4:  # back to back
            h = D / 2
            if along_u: sofa_row((u0, u1, v0, v0 + h - 0.02), True, 1); sofa_row((u0, u1, v0 + h + 0.02, v1), True, -1)
            else: sofa_row((u0, u0 + h - 0.02, v0, v1), False, 1); sofa_row((u0 + h + 0.02, u1, v0, v1), False, -1)
            n_s = 2 * Ln
        else:
            n_s = sofa_row(rr, along_u, away)
        COL('sofa', u0, u1, F1, F1 + 0.8, v0, v1)
        seats['F1_sofa'] += n_s
    for rr in sofa_rects:   # side tables (tan squares in QP) after all sofas are placed
        u0, u1, v0, v1 = rr; cc = ((u0 + u1) / 2, (v0 + v1) / 2)
        if (u1 - u0) >= (v1 - v0): side_table(u0 - 0.3, cc[1]); side_table(u1 + 0.3, cc[1])
        else: side_table(cc[0], v0 - 0.3); side_table(cc[0], v1 + 0.3)
    for d in darks:
        if d in bench_rows: continue
        rr = place(d, 'dark_seat_rows')
        if rr is None: continue
        u0, u1, v0, v1 = rr
        seats['F1_lounge'] += sofa_row(rr, (u1 - u0) >= (v1 - v0), 0, red=False)
        COL('ottoman', u0, u1, F1, F1 + 0.42, v0, v1)
    # booth room: 1.2 m solid wood + glass above, door in its west side (QP notch), table + 4 chairs inside
    bb = place(booth, 'booth_room')
    if bb:
        bu0, bu1, bv0_, bv1_ = bb; BT = 0.08; BH = 2.4
        bdv = (bv0_ + bv1_) / 2; door = (bdv - 0.45, bdv + 0.45)
        walls = [((bu0, bv0_), (bu1, bv0_)), ((bu1, bv0_), (bu1, bv1_)), ((bu1, bv1_), (bu0, bv1_)),
                 ((bu0, bv1_), (bu0, door[1])), ((bu0, door[0]), (bu0, bv0_))]
        for a, b in walls:
            mb['wood'].seg(a, b, BT, F1, F1 + 1.2, off=BT / 2)
            mb['glass'].seg(a, b, 0.02, F1 + 1.2, F1 + BH - 0.06, off=BT / 2)
            mb['dark_metal'].seg(a, b, BT, F1 + BH - 0.06, F1 + BH, off=BT / 2)
            COLseg('booth', a, b, BT, F1, F1 + BH, side=1)
        for v in door:
            mb['dark_metal'].box(bu0, bu0 + BT, v - 0.03, v + 0.03, F1, F1 + BH)
        mb['dark_metal'].box(bu0, bu0 + BT, door[0], door[1], F1 + 2.1, F1 + BH)
        table(4, (bu0 + bu1) / 2 + 0.3, bdv, F1, G.rect((bu0 + 0.1, bu1 - 0.1, bv0_ + 0.1, bv1_ - 0.1)), lambda r: [], 'F1_tables')

    # ================================================ 10. carpet stripes (flat decals along v): pit (L1) + F1 strips
    rng = random.Random(7)
    def stripes(poly, rect, y, n, holes, margin=0.4):
        placed = 0; tries = 0
        while placed < n and tries < 600:
            tries += 1
            w = rng.uniform(0.25, 0.6); L = rng.uniform(3.0, 8.0)
            u = rng.uniform(rect[0], rect[1] - w); v = rng.uniform(rect[2], rect[3] - L)
            r = (u, u + w, v, v + L)
            if not all(inside(G, p, poly, margin) for p in G.rect(r)): continue
            if any(rects_overlap(r, (h[0] - 0.2, h[1] + 0.2, h[2] - 0.2, h[3] + 0.2)) for h in holes): continue
            m = mb['neu_red'] if placed % 3 != 2 else mb['floor_dark']
            m.box(r[0], r[1], r[2], r[3], y, y + 0.005, sides=False)
            placed += 1
        return placed
    holes_pit = [z for z, k in l1_zones if k != 'pit door']
    nst = stripes(pit_poly, pit_rect, L1 + 0.006, 8, holes_pit)
    bench_bb = (min(p[0] for p in pts) - 0.5, max(p[0] for p in pts) + 0.5, min(p[1] for p in pts) - 0.5, max(p[1] for p in pts) + 0.5)
    f1_holes = list(voids.values()) + [bench_bb, (0.0, 7.3, 40.7, 46.2), booth] + sofa_rects + list(KEEP.values())
    for rid, n in (('quad', 5), ('lounge_n', 4), ('lobby_s', 3)):
        rr = G.room(rid)['rect']
        nst += stripes(G.rect(rr), rr, F1 + 0.004, n, f1_holes)

    # ================================================ emit merged meshes
    for k, m in mb.items():
        m.obj(f'Q_{k}', M[k])
    for m_ in moved: print('[quad] moved:', m_)
    print(f'[quad] seats {seats}, stripes {nst}, COL {col_n[0]}, WALK {walk_n[0]}')
