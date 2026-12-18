"""zone 'quad' (prefix Q_): Indoor Quad pit floor + pit walls (3 TVs), wooden bleachers, TV kiosk block + 2-screen console,
pit rail counter with bar stools, curved balustrade + bench, carpet stripes, and all Quad / north lounge / south strip
furniture. Brief: research/interiors/curry-student-center/zone-quad.md; notes: quad-notes.md.

Everything is read from plan.json via G (rooms pit / bleachers / kiosk / atrium / quad / lounge_n / lobby_s / entry_hall,
edges pit_wall_* / pit_rail / curved_balustrade, stairs, elevators, furniture anchors). Small local constants only.
Repeated furniture (tables, chairs, stools) = linked duplicates of small prototype meshes (one material per object,
glb.js merges per material). Sofas / ottomans / stripes / walls are merged meshes built with the MB helper below.
"""
import math, random
import bpy, bmesh

# ---------------------------------------------------------------- local constants (metres)
WALL_T = 0.2          # pit wall thickness
WAINSCOT = 1.2        # wood wainscot height on the pit face
RAIL_H = 1.07         # counter rail / balustrade height above the upper floor
RAIL_D = 0.35         # counter rail top depth
GUARD = 1.07          # glass balustrade height
TV_W, TV_H, TV_Y = 1.45, 0.82, 1.8
DOOR_W, DOOR_H = 1.8, 2.4
TIERS = 7             # bleacher tiers (7 x 0.15 = upper 1.05)
STOOL_STEP = 0.6
CONSOLE_L, CONSOLE_D = 3.2, 0.8


# ---------------------------------------------------------------- mesh builder (plan coords -> one object, one material)
class MB:
    """Accumulates closed prisms / quads in plan coordinates (u, v, y) and emits one mesh object.
    local=True: coordinates are prototype-local (Blender X = +u, Y = +v, Z = y) for linked duplicates."""
    def __init__(self, G, local=False):
        self.G, self.local, self.bm = G, local, bmesh.new()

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
        if top: bm.faces.new(t)
        if bottom: bm.faces.new(b[::-1])
        if sides:
            n = len(pts)
            for i in range(n):
                j = (i + 1) % n; bm.faces.new((b[i], b[j], t[j], t[i]))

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
        self.bm.faces.new([self.bm.verts.new(self.P(*p)) for p in pts_uvy])

    def mesh(self, name):
        me = bpy.data.meshes.new(name); self.bm.to_mesh(me); self.bm.free(); return me

    def obj(self, name, mat):
        if not len(self.bm.verts): self.bm.free(); return None
        me = self.mesh(name); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
        if mat is not None: me.materials.append(mat)
        return o


def proto(G, name, mat, fill):
    """Prototype mesh (local frame) for linked duplicates."""
    mb = MB(G, local=True); fill(mb); me = mb.mesh(name)
    if mat is not None: me.materials.append(mat)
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


# ---------------------------------------------------------------- build
def build(bk, G, M):
    P = G.PLAN
    UP, PIT, F2 = G.Y('upper'), G.Y('pit'), G.Y('f2')
    pit = G.room('pit'); pit_poly = G.rpoly(pit)
    atr = G.room('atrium')['rect']
    ble = G.room('bleachers')['rect']
    kio = G.room('kiosk')['rect']
    elev = P['elevators'][0]['rect']
    pstair = G.stair('pit_stair')['rect']
    cstair = G.stair('curved_stair')['rect']
    stair_rects = [s['rect'] for s in P['stairs']]
    cols = P['furniture']['columns_sq']

    # merged visible meshes, one per material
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
    def guard(kind, a, b, y_floor, y_col0):
        """Frameless glass balustrade along a->b on y_floor (+ steel handrail) and its COL_ from y_col0."""
        mb['glass'].seg(a, b, 0.02, y_floor + 0.05, y_floor + GUARD - 0.05)
        mb['steel'].seg(a, b, 0.06, y_floor + GUARD - 0.05, y_floor + GUARD)
        COLc(kind, a, b, 0.2, y_col0, y_floor + GUARD + 0.6)
    walk_n = [0]
    def WALK(u0, u1, v0, v1, y):
        if u1 - u0 > 0.02 and v1 - v0 > 0.02:
            G.ubox(f'WALK_Q_{walk_n[0]}', None, u0, u1, y - 0.1, y, v0, v1); walk_n[0] += 1

    # ------------------------------------------------ 1. pit floor (carpet) at 0.0 (top 0.01: no z-fight with the ground)
    PITY = PIT + 0.01
    mb['carpet'].prism(pit_poly, PIT - 0.05, PITY)

    # pit wall faces: S and N walls sit where the atrium rect (= shell floor hole) begins, so the shell's upper floor never
    # sticks out of the wall into the pit (plan lines v 10.50-10.64 / 38.98-39.05, atrium rect v 10.66 / 38.98)
    wn, we, ws = G.edge('pit_wall_n'), G.edge('pit_wall_e'), G.edge('pit_wall_s')
    S_V = max(ws['a'][1], ws['b'][1], atr[2]) + 0.02
    N_V = min(wn['a'][1], wn['b'][1], atr[3]) - 0.02
    E_a, E_b = (lerp_line(we['a'], we['b'], N_V), N_V), (lerp_line(we['a'], we['b'], S_V), S_V)   # east face, north -> south

    # ------------------------------------------------ 3. pit walls (0 -> f2), wainscot, TVs, door to the food court
    def wall(name, a, b, y0, y1, side, wains_y0=PIT, gaps=()):
        """Wall body of WALL_T on the outer side (side) of face line a->b, wood wainscot on the pit face, COL_ (gaps: (s0,s1) along a->b)."""
        (u0, v0), (u1, v1) = a, b
        L = math.hypot(u1 - u0, v1 - v0); eu, ev = (u1 - u0) / L, (v1 - v0) / L
        pt = lambda s: (u0 + eu * s, v0 + ev * s)
        cuts = [(0, 0)] + sorted(gaps) + [(L, L)]
        for (_, p1), (s0, _) in zip(cuts, cuts[1:]):
            if s0 - p1 < 0.05: continue
            pa, pb = pt(p1), pt(s0)
            mb['wall_paint'].seg(pa, pb, WALL_T, y0, y1, off=side * WALL_T / 2)
            mb['wood_light'].seg(pa, pb, 0.03, wains_y0, wains_y0 + WAINSCOT, off=-side * 0.015)
            mb['trim_white'].seg(pa, pb, 0.045, wains_y0 + WAINSCOT, wains_y0 + WAINSCOT + 0.04, off=-side * 0.0225)
            COLseg('wall', pa, pb, WALL_T, y0, y1, side=side)
        for s0, s1 in gaps:   # lintel over each gap
            mb['wall_paint'].seg(pt(s0), pt(s1), WALL_T, y0 + DOOR_H + 0.05, y1, off=side * WALL_T / 2)
        return pt

    # north wall: face from the east wall to edge b (u 21.5, the curved stair), body toward +v
    wall('n', (E_a[0], N_V), (wn['b'][0], N_V), PIT, F2, side=-1)
    # east wall with the door near its south end (door_v; kept clear of the south wall face)
    dv = max(we['door_v'], S_V + 0.15 + DOOR_W / 2)
    Le = math.hypot(E_b[0] - E_a[0], E_b[1] - E_a[1])
    ds = (E_a[1] - dv) / (E_a[1] - E_b[1]) * Le
    pte = wall('e', E_a, E_b, PIT, F2, side=1, gaps=[(ds - DOOR_W / 2, ds + DOOR_W / 2)])
    # closed double door (food court is at the upper level: no walkable link from the pit) + frame
    da, db = pte(ds - DOOR_W / 2), pte(ds + DOOR_W / 2)
    mb['dark_metal'].seg(da, db, 0.12, PIT + DOOR_H, PIT + DOOR_H + 0.08, off=0.06)
    for s in (ds - DOOR_W / 2, ds + DOOR_W / 2, ds):
        p, q = pte(s - 0.04), pte(s + 0.04)
        mb['dark_metal'].seg(p, q, 0.12, PIT, PIT + DOOR_H, off=0.06)
    for s0, s1 in ((ds - DOOR_W / 2 + 0.04, ds - 0.04), (ds + 0.04, ds + DOOR_W / 2 - 0.04)):
        mb['wood'].seg(pte(s0), pte(s1), 0.05, PIT, PIT + DOOR_H, off=0.08)
        mb['glass'].seg(pte(s0 + 0.2), pte(s1 - 0.2), 0.06, PIT + 1.1, PIT + 2.0, off=0.08)   # vision panels (proud of the leaf)
        m = (s0 + s1) / 2
        mb['steel'].seg(pte(m - 0.02), pte(m + 0.02), 0.03, PIT + 0.6, PIT + 1.6, off=-0.0)  # push bars hint
    COLseg('door', da, db, 0.3, PIT, PIT + DOOR_H + 0.1, side=1)
    # 3 TVs (65") + wall plates beneath, on the pit face
    for i, tv in enumerate(we['tv_v']):
        s = (E_a[1] - tv) / (E_a[1] - E_b[1]) * Le
        a, b = pte(s - TV_W / 2), pte(s + TV_W / 2)
        mb['dark_metal'].seg(a, b, 0.05, TV_Y, TV_Y + TV_H, off=-0.025)
        a2, b2 = pte(s - TV_W / 2 + 0.03), pte(s + TV_W / 2 - 0.03)
        mb['screen'].seg(a2, b2, 0.06, TV_Y + 0.03, TV_Y + TV_H - 0.03, off=-0.03)
        a3, b3 = pte(s - 0.15), pte(s + 0.15)
        mb['trim_white'].seg(a3, b3, 0.04, TV_Y - 0.45, TV_Y - 0.25, off=-0.02)
    # south wall: from the east face to the kiosk's west edge; behind the kiosk block the wainscot starts at the upper floor
    k_u0 = kio[0]
    # QP: the solid S wall only runs from the east wall to u ~21.75 (thick line x 988, y 178..330); west of it the pit edge and
    # the kiosk's south side are a counter rail with bar stools on the south-strip side (double line x 988..1008, circles x 1008),
    # which is also what the photos show (view into the pit from the south strip). plan.json has no field yet: request 6.
    S_CNT_U = ws['counter_u']
    s_e = (E_b[0], S_V); s_c = (S_CNT_U, S_V); s_k = (kio[1], S_V); s_w = (k_u0, S_V)
    wall('s', s_e, s_c, PIT, F2, side=1)
    # pit edge u kiosk..S_CNT_U: wall 0 -> upper (body outside), wainscot on the pit face
    mb['wall_paint'].seg(s_c, s_k, WALL_T, PIT, UP, off=WALL_T / 2)
    mb['wood_light'].seg(s_c, s_k, 0.03, PIT, UP - 0.02, off=-0.015)
    # counter rail on the upper level along the S edge (pit part + kiosk part)
    def counter(a, b, y):
        mb['wood_light'].seg(a, b, RAIL_D, y + RAIL_H - 0.05, y + RAIL_H)
        mb['glass'].seg(a, b, 0.02, y + 0.1, y + RAIL_H - 0.08)
        mb['dark_metal'].seg(a, b, 0.05, y + RAIL_H - 0.08, y + RAIL_H - 0.05)
        L = math.hypot(b[0] - a[0], b[1] - a[1]); n = max(1, round(L / 1.5))
        for i in range(n + 1):
            p = (a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n)
            mb['dark_metal'].box(p[0] - 0.03, p[0] + 0.03, p[1] - 0.03, p[1] + 0.03, y, y + RAIL_H - 0.05)
    cS = shift(s_c, s_w, WALL_T / 2)          # centred on the wall body line (outside the pit face)
    counter(cS[0], cS[1], UP)
    COLc('s_counter', cS[0], cS[1], RAIL_D, PIT, UP + RAIL_H + 0.6)

    # ------------------------------------------------ 5. kiosk block (upper level) + console; upper strip inside the atrium rect
    ku0, ku1, kv0, kv1 = kio[0], kio[1], max(kio[2], S_V), kio[3]
    eu0, eu1, ev0, ev1 = elev
    a_u0 = atr[0]
    # walkable tiles at 1.05 around the elevator rect (west strip u a_u0..ku0 joins the south strip)
    tiles = [(a_u0, ku1, kv0, ev0), (a_u0, ku1, ev1, kv1), (a_u0, eu0, ev0, ev1), (eu1, ku1, ev0, ev1)]
    for t in tiles:
        WALK(t[0], t[1], t[2], t[3], UP)
        mb['wood_light'].box(t[0], t[1], t[2], t[3], PIT, UP - 0.01)
        mb['carpet'].box(t[0], t[1], t[2], t[3], UP - 0.01, UP, sides=False)
    # west strip between the rail and the bleachers' top tier (north of the kiosk), widened at the pit stair head
    b_u0 = ble[0]
    strip = [(a_u0, b_u0, kv1, pstair[2]), (a_u0, pstair[0], pstair[2], pstair[3]), (a_u0, b_u0, pstair[3], N_V)]
    for t in strip:
        WALK(t[0], t[1], t[2], t[3], UP)
        mb['carpet'].box(t[0], t[1], t[2], t[3], PIT, UP)
    # kiosk pit faces: front (u = ku1) and north face over the pit (u bleachers' foot .. ku1): glass guard + COL_
    front_a, front_b = (ku1, kv0), (ku1, kv1)
    guard('kiosk', (ku1 - 0.05, kv0), (ku1 - 0.05, kv1), UP, PIT)
    tier_d = (ble[1] - ble[0]) / TIERS
    n_low = math.ceil((UP - 0.55 - PIT) / 0.15 - 1e-6) - 1      # tiers more than 0.55 below the kiosk top (k = 1..n_low)
    u_step = ble[1] - n_low * tier_d - 0.05
    guard('kiosk', (ku1, kv1 - 0.05), (u_step, kv1 - 0.05), UP, PIT)
    # console against the kiosk front, standing on the pit floor, 2 inclined screens facing the pit (photo neu_m041v018x)
    cv1 = kv1 - 0.15; cv0 = cv1 - CONSOLE_L; cu0, cu1 = ku1, ku1 + CONSOLE_D
    yb, yf = 1.12, 0.82   # top of the sloping face at the back / front
    for v0_, v1_ in ((cv0, cv1),):
        prof = [(cu0, PIT), (cu1, PIT), (cu1, yf), (cu0, yb)]
        # extrude the (u, y) profile along v
        bm = mb['wood_light']
        vs0 = [bm.bm.verts.new(bm.P(u, v0_, y)) for u, y in prof]; vs1 = [bm.bm.verts.new(bm.P(u, v1_, y)) for u, y in prof]
        bm.bm.faces.new(vs0); bm.bm.faces.new(vs1[::-1])
        for i in range(4):
            j = (i + 1) % 4; bm.bm.faces.new((vs0[j], vs0[i], vs1[i], vs1[j]))
    mb['dark_metal'].box(cu0, cu1 + 0.01, cv0 + 0.05, cv1 - 0.05, PIT, PIT + 0.08, top=False)   # dark plinth line
    mid = (cv0 + cv1) / 2
    for s0, s1 in ((cv0 + 0.12, mid - 0.06), (mid + 0.06, cv1 - 0.12)):
        ua, ub = cu0 + 0.12, cu1 - 0.06
        ya = yb + (yf - yb) * (ua - cu0) / (cu1 - cu0) + 0.012; yb_ = yb + (yf - yb) * (ub - cu0) / (cu1 - cu0) + 0.012
        mb['screen'].quad([(ua, s0, ya), (ub, s0, yb_), (ub, s1, yb_), (ua, s1, ya)])
        mb['dark_metal'].box(cu1 - 0.03, cu1 + 0.005, s0 + 0.3, s1 - 0.3, 0.35, 0.45, top=False)    # cable slot / vent line
    COL('console', cu0, cu1, PIT, yb, cv0, cv1)

    # ------------------------------------------------ 4. bleachers: 7 tiers (pit -> upper, rising toward -u), cut at the pit stair
    bv0, bv1 = kv1, N_V
    blocks = [(bv0, pstair[2]), (pstair[3], bv1)]
    rng = random.Random(41)
    for (v0, v1) in blocks:
        for k in range(1, TIERS + 1):
            uh = ble[1] - (k - 1) * tier_d; ul = ble[1] - k * tier_d; h = PIT + k * 0.15
            mb['wood_light'].box(ul, uh, v0, v1, PIT, h)
            WALK(ul, uh, v0, v1, h)
            # dark nosing line on every riser (photo: thin shadow line)
            mb['floor_dark'].box(uh - 0.006, uh + 0.004, v0 + 0.01, v1 - 0.01, h - 0.03, h - 0.01, top=False)
            if k in (2, 3, 5) and k < TIERS:   # red seat cushions (photos)
                v = v0 + 0.4
                while v < v1 - 0.9:
                    if rng.random() < 0.35:
                        w = rng.choice((0.45, 0.6))
                        mb['neu_red'].box(ul + 0.08, ul + 0.08 + 0.42, v, v + w, h, h + 0.08)
                    v += rng.uniform(0.9, 1.6)
    # north end: wall under a glass guard from the rail to the curved stair (bleacher end + pit NW edge), COL_
    na, nb = (b_u0 - 0.1, N_V + 0.08), (cstair[0], N_V + 0.08)
    mb['wall_paint'].seg(na, nb, 0.16, PIT, UP)
    mb['wood_light'].seg(((ble[1]), N_V + 0.08), nb, 0.18, PIT, WAINSCOT, off=0.0)
    guard('ble_north', (b_u0 + 0.3, N_V + 0.08), nb, UP, PIT)

    # ------------------------------------------------ 6. pit rail counter (whole edge, open at gap_v) + bar stools
    pr = G.edge('pit_rail'); ra, rb = pr['a'], pr['b']   # a north, b south
    g0, g1 = sorted(pr['gap_v'])
    def rpt(v): return (lerp_line(ra, rb, v), v)
    runs = [(rb[1], g0), (g1, ra[1])]
    for v0, v1 in runs:
        a, b = rpt(v0), rpt(v1)
        mb['wood_light'].seg(a, b, RAIL_D, UP + RAIL_H - 0.05, UP + RAIL_H)
        mb['glass'].seg(a, b, 0.02, UP + 0.1, UP + RAIL_H - 0.08)
        mb['dark_metal'].seg(a, b, 0.05, UP + RAIL_H - 0.08, UP + RAIL_H - 0.05)
        L = v1 - v0; n = max(1, round(L / 1.5))
        for i in range(n + 1):
            p = rpt(v0 + L * i / n)
            mb['dark_metal'].box(p[0] - 0.03, p[0] + 0.03, p[1] - 0.03, p[1] + 0.03, UP, UP + RAIL_H - 0.05)
        COLc('rail', a, b, RAIL_D, PIT, UP + RAIL_H + 0.6)

    # ------------------------------------------------ furniture prototypes (local frame: X = +u, Y = +v)
    def chair_fill(m, dx=0.0, dy=0.0, rot=0.0):
        # one chair: seat at origin, back toward local +X (the sitter faces -X); rotated by rot about the origin of the set
        c, s = math.cos(rot), math.sin(rot)
        def R(pts): return [(dx + x * c - y * s, dy + x * s + y * c) for x, y in pts]
        def b(x0, x1, y0, y1, z0, z1): m.prism(R([(x0, y0), (x1, y0), (x1, y1), (x0, y1)]), z0, z1, bottom=False)
        b(-0.21, 0.21, -0.22, 0.22, 0.42, 0.47)        # seat shell
        b(0.18, 0.23, -0.21, 0.21, 0.47, 0.86)         # back
        for lx in (-0.18, 0.18):
            for ly in (-0.18, 0.18):
                b(lx - 0.015, lx + 0.015, ly - 0.015, ly + 0.015, 0.0, 0.42)
    CH_OFF = 0.62
    chair_pos4 = [(CH_OFF, 0, 0.0), (-CH_OFF, 0, math.pi), (0, CH_OFF, math.pi / 2), (0, -CH_OFF, -math.pi / 2)]
    chair_pos2 = [(0, 0.5, math.pi / 2), (0, -0.5, -math.pi / 2)]
    chairset = {}
    def chairs_proto(key, pos):
        if key not in chairset:
            chairset[key] = proto(G, f'Q_chairs_{len(chairset)}', M['chair'],
                                  lambda m: [chair_fill(m, x, y, r) for (x, y, r) in pos])
        return chairset[key]
    top4 = proto(G, 'Q_tabletop4', M['trim_white'], lambda m: m.box(-0.45, 0.45, -0.45, 0.45, 0.71, 0.75, bottom=True))
    top2 = proto(G, 'Q_tabletop2', M['wood_light'], lambda m: m.box(-0.35, 0.35, -0.35, 0.35, 0.71, 0.75, bottom=True))
    def base_fill(m, r):
        m.box(-0.04, 0.04, -0.04, 0.04, 0.03, 0.71, top=False)
        m.box(-r, r, -0.03, 0.03, 0.0, 0.03, bottom=False); m.box(-0.03, 0.03, -r, r, 0.0, 0.03, bottom=False)
    base4 = proto(G, 'Q_tablebase4', M['dark_metal'], lambda m: base_fill(m, 0.3))
    base2 = proto(G, 'Q_tablebase2', M['dark_metal'], lambda m: base_fill(m, 0.25))
    stool_seat = proto(G, 'Q_stoolseat', M['chair'], lambda m: m.cyl(0, 0, 0.18, 0.72, 0.77, n=8))
    def stool_base(m):
        m.box(-0.025, 0.025, -0.025, 0.025, 0.03, 0.72, top=False); m.cyl(0, 0, 0.2, 0.0, 0.03, n=8)
        m.cyl(0, 0, 0.16, 0.28, 0.3, n=8, top=True)   # foot ring
    stool_base_me = proto(G, 'Q_stoolbase', M['dark_metal'], stool_base)

    col_boxes = [(c[0] - 0.43, c[0] + 0.43, c[1] - 0.43, c[1] + 0.43) for c in cols]
    def chair_ok(p, poly, holes):
        if not inside(G, p, poly, 0.3): return False
        if any(in_rect(p, h, 0.3) for h in holes): return False
        return not any(in_rect(p, cb, 0.3) for cb in col_boxes)

    # stair run-outs: every stairs[] rect keeps >= 1.2 m clear in front of its foot and beyond its head (lead rule r1)
    RUN = 1.2
    zones = []
    for st in P['stairs']:
        u0, u1, v0, v1 = st['rect']; eu, ev = st['rise_dir']
        # run-out bands, widened by RUN to each side (diagonal clearance at the stair corners, lead r2 note)
        if ev == 0: zones += [(u0 - RUN, u0, v0 - RUN, v1 + RUN, st['id']), (u1, u1 + RUN, v0 - RUN, v1 + RUN, st['id'])]
        else: zones += [(u0 - RUN, u1 + RUN, v0 - RUN, v0, st['id']), (u0 - RUN, u1 + RUN, v1, v1 + RUN, st['id'])]
    # tables / chairs / stools only need the straight run-out band (narrow); sofas, ottomans, booth use the widened one
    zones_n = []
    for st in P['stairs']:
        u0, u1, v0, v1 = st['rect']; eu, ev = st['rise_dir']
        if ev == 0: zones_n += [(u0 - RUN, u0, v0, v1, st['id']), (u1, u1 + RUN, v0, v1, st['id'])]
        else: zones_n += [(u0, u1, v0 - RUN, v0, st['id']), (u0, u1, v1, v1 + RUN, st['id'])]
    moved = []
    def hits(r):
        return [z[4] for z in zones_n if rects_overlap(r, z)]
    def hits_w(r):
        return [z[4] for z in zones if rects_overlap(r, z)]
    def clear_rect(r, label):
        """Clip (or shift) a furniture rect out of every stair run-out; logs what changed."""
        r0 = tuple(r); r = list(r)
        # first choice: slide the piece sideways (across the stair's run) until the whole run-out band is free, <= 3.5 m, >= 1 m from piers
        zs = [z for z in zones if rects_overlap(r, z)]
        if zs:
            z = zs[0]; st = G.stair(z[4]); across_v = st['rise_dir'][1] == 0
            lo, hi = (z[2], z[3]) if across_v else (z[0], z[1])
            a0, a1 = (r[2], r[3]) if across_v else (r[0], r[1])
            for d in sorted((lo - a1, hi - a0), key=abs):
                c = list(r)
                if across_v: c[2] += d; c[3] += d
                else: c[0] += d; c[1] += d
                if abs(d) <= 3.5 and not any(rects_overlap(c, zz) for zz in zones) \
                        and not any(rects_overlap(c, (cb[0] - 1.0, cb[1] + 1.0, cb[2] - 1.0, cb[3] + 1.0)) for cb in col_boxes) \
                        and not any(rects_overlap(c, o) for o in P['furniture']['red_sofa_groups'] if list(o) != list(r0)):
                    r = c; break
        for _ in range(4):
            zs = [z for z in zones if rects_overlap(r, z)]
            if not zs: break
            z = zs[0]
            opts = [(r[1] - z[1], 0, z[1]), (z[0] - r[0], 1, z[0]), (r[3] - z[3], 2, z[3]), (z[2] - r[2], 3, z[2])]
            keep, side, val = max(opts)   # keep the largest remaining part
            if keep >= 0.9: r[side if side in (0, 2) else side] = val
            else:   # shift past the zone along the axis with the smaller move
                du = z[1] - r[0] if abs(z[1] - r[0]) < abs(r[1] - z[0]) else z[0] - r[1]
                dv = z[3] - r[2] if abs(z[3] - r[2]) < abs(r[3] - z[2]) else z[2] - r[3]
                if abs(du) <= abs(dv): r[0] += du; r[1] += du
                else: r[2] += dv; r[3] += dv
        if tuple(r) != r0:
            moved.append(f'{label} {tuple(round(x, 2) for x in r0)} -> {tuple(round(x, 2) for x in r)} (clear of {hits_w(r0)})')
        return tuple(r)

    seats = {'pit': 0, 'upper': 0, 'stools': 0, 'lounge': 0, 'soft': 0}
    def table(kind, u, v, y, poly, holes, zone):
        four = kind == 4
        pos = chair_pos4 if four else chair_pos2
        r = 0.45 if four else 0.35
        if hits((u - r, u + r, v - r, v + r)):   # nudge the table (<= 0.6 m) out of the run-out before dropping it
            for d in [k * 0.05 for k in range(1, 13)]:
                c = next(((u + du, v + dv) for du, dv in ((d, 0), (-d, 0), (0, d), (0, -d))
                          if not hits((u + du - r, u + du + r, v + dv - r, v + dv + r)) and inside(G, (u + du, v + dv), poly, r)), None)
                if c:
                    moved.append(f'table{kind} ({u:.2f},{v:.2f}) -> ({c[0]:.2f},{c[1]:.2f}) (stair run-out)'); u, v = c; break
        if hits((u - r, u + r, v - r, v + r)):
            moved.append(f'table{kind} at ({u:.2f},{v:.2f}) dropped (stair run-out {hits((u - r, u + r, v - r, v + r))})'); return
        keep = tuple(i for i, (dx, dy, _) in enumerate(pos) if chair_ok((u + dx, v + dy), poly, holes)
                     and not hits((u + dx - 0.25, u + dx + 0.25, v + dy - 0.25, v + dy + 0.25)))
        lost = [i for i, (dx, dy, _) in enumerate(pos) if chair_ok((u + dx, v + dy), poly, holes) and i not in keep]
        if lost: moved.append(f'table{kind} at ({u:.2f},{v:.2f}): {len(lost)} chair(s) dropped (stair run-out)')
        inst(G, 'Q_top', top4 if four else top2, u, v, y)
        inst(G, 'Q_base', base4 if four else base2, u, v, y)
        if keep: inst(G, 'Q_chairs', chairs_proto((kind, keep), [pos[i] for i in keep]), u, v, y)
        COL('table', u - r, u + r, y, y + 0.75, v - r, v + r)
        seats[zone] += len(keep)

    # stair feet kept free (1.2 m run-out in front of each pit stair's bottom tread)
    feet = [(pstair[1], pstair[1] + 1.2, pstair[2], pstair[3]), (cstair[0], cstair[1], cstair[2] - 1.2, cstair[2])]
    holes_pit = [pstair, cstair, (cu0, cu1, cv0, cv1)] + feet
    for u, v in P['furniture']['pit_tables_4top']:
        table(4, u, v, PIT, pit_poly, holes_pit, 'pit')
    quad = G.room('quad')['rect']; quad_poly = G.rect(quad)
    up_holes = stair_rects + [atr, G.room('entry_hall')['rect'], tuple(P['furniture']['booth_room'])]
    for u, v in P['furniture']['upper_tables_4top']:
        table(4, u, v, UP, quad_poly, up_holes, 'upper')
    # window 2-tops along the old west wall (chairs along v); skip anchors in the open NW court (outside, exterior wins)
    for u, v in P['furniture']['window_tables_2top']:
        if not G.pip(u, v, quad_poly): continue
        table(2, max(u, 0.9), v, UP, quad_poly, up_holes, 'upper')

    # bar stools on the south-strip side of the S counter, along the kiosk (QP circles x 1008)
    u = s_k[0] - 0.4
    while u > s_w[0] + 0.3:
        v = S_V - WALL_T / 2 - RAIL_D / 2 - 0.3
        if hits((u - 0.2, u + 0.2, v - 0.2, v + 0.2)): u -= STOOL_STEP; continue
        inst(G, 'Q_stoolS', stool_seat, u, v, UP); inst(G, 'Q_stoolB', stool_base_me, u, v, UP)
        seats['stools'] += 1; u -= STOOL_STEP
    # bar stools on the upper side of the rail, every 0.6 m, clear of columns and the stair gap
    for v0, v1 in runs:
        v = v0 + 0.45
        while v < v1 - 0.4:
            u = lerp_line(ra, rb, v) - RAIL_D / 2 - 0.3
            if not any(in_rect((u, v), cb, 0.25) for cb in col_boxes) and not hits((u - 0.2, u + 0.2, v - 0.2, v + 0.2)):
                inst(G, 'Q_stoolS', stool_seat, u, v, UP); inst(G, 'Q_stoolB', stool_base_me, u, v, UP)
                seats['stools'] += 1
            v += STOOL_STEP

    # ------------------------------------------------ 7. curved balustrade + bench (north lounge | entry hall)
    cb = G.edge('curved_balustrade')['pts']
    es = G.stair('entry_stair')['rect']; eh = G.room('entry_hall')['rect']
    pts = catmull([tuple(p) for p in cb], n=5)
    # clip at the entry stair's top edge (v = es[3]) and extend north to the entry hall's north edge along the end tangent
    pts = [p for p in pts if p[1] >= es[3]]
    a0, a1 = pts[1], pts[0]; t = (eh[3] - a1[1]) / (a1[1] - a0[1]) if a1[1] != a0[1] else 0
    pts.insert(0, (a1[0] + (a1[0] - a0[0]) * t, eh[3]))
    if pts[-1][1] > es[3] + 0.01:   # close to the stair edge
        p, q = pts[-2], pts[-1]; t = (es[3] - q[1]) / (q[1] - p[1]); pts.append((q[0] + (q[0] - p[0]) * t, es[3]))
    SILL = G.Y('sill'); BAL_T = 0.25; BAL_TOP = UP + 1.1
    for i in range(len(pts) - 1):
        a, b = pts[i], pts[i + 1]
        mb['wall_paint'].seg(a, b, BAL_T, SILL, BAL_TOP - 0.05, off=0.0)
        mb['trim_white'].seg(a, b, BAL_T + 0.06, BAL_TOP - 0.05, BAL_TOP, off=0.0)
        # upholstered bench on the lounge side (left of a->b = +u = lounge): seat + back cushion against the parapet
        mb['chair'].seg(a, b, 0.5, UP, UP + 0.45, off=BAL_T / 2 + 0.25)
        mb['chair'].seg(a, b, 0.12, UP + 0.45, UP + 0.85, off=BAL_T / 2 + 0.06)
        COLc('bal', a, b, BAL_T + 0.5, SILL, BAL_TOP, off=0.25)   # parapet + bench seat
    n_bench = int(sum(math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]) for i in range(len(pts) - 1)) / 0.6)
    seats['lounge'] += n_bench

    # ------------------------------------------------ 8. sofas (red, modular), dark ottoman rows, booth
    lounge = G.room('lounge_n')['rect']; lc = ((lounge[0] + lounge[1]) / 2, (lounge[2] + lounge[3]) / 2)
    darks = [r for r in P['furniture']['dark_seat_rows']]
    def rooms_center(r):
        for rid in ('lounge_n', 'lobby_s', 'quad'):
            rr = G.room(rid)['rect']
            c = ((r[0] + r[1]) / 2, (r[2] + r[3]) / 2)
            if in_rect(c, rr): return ((rr[0] + rr[1]) / 2, (rr[2] + rr[3]) / 2)
        return lc
    def sofa_row(r, along_u, back_side, red=True):
        """Row of modules filling rect r; back on back_side (+1 = max side of the short axis, -1 = min side, 0 = none)."""
        u0, u1, v0, v1 = r
        L = (u1 - u0) if along_u else (v1 - v0); n = max(1, round(L / 0.85)); w = L / n
        m = mb['neu_red'] if red else mb['chair']
        for i in range(n):
            a0, a1 = (u0 + i * w + 0.015, u0 + (i + 1) * w - 0.015)
            if along_u: m.box(a0, a1, v0, v1, UP, UP + 0.42)
            else: m.box(u0, u1, v0 + i * w + 0.015, v0 + (i + 1) * w - 0.015, UP, UP + 0.42)
        if back_side:
            if along_u:
                bv = (v1 - 0.2, v1) if back_side > 0 else (v0, v0 + 0.2)
                m.box(u0, u1, bv[0], bv[1], UP + 0.42, UP + 0.8)
            else:
                bu = (u1 - 0.2, u1) if back_side > 0 else (u0, u0 + 0.2)
                m.box(bu[0], bu[1], v0, v1, UP + 0.42, UP + 0.8)
            # arms at both row ends (0.15 wide, up to 0.62)
            if along_u:
                for a0, a1 in ((u0, u0 + 0.15), (u1 - 0.15, u1)): m.box(a0, a1, v0, v1, UP + 0.42, UP + 0.62)
            else:
                for a0, a1 in ((v0, v0 + 0.15), (v1 - 0.15, v1)): m.box(u0, u1, a0, a1, UP + 0.42, UP + 0.62)
        return n
    def side_table(u, v):
        if hits_w((u - 0.22, u + 0.22, v - 0.22, v + 0.22)) or any(in_rect((u, v), cb, 0.22) for cb in col_boxes):
            moved.append(f'side table at ({u:.2f},{v:.2f}) dropped'); return
        mb['wood_light'].box(u - 0.22, u + 0.22, v - 0.22, v + 0.22, UP, UP + 0.45)
    for k, r in enumerate(P['furniture']['red_sofa_groups']):
        u0, u1, v0, v1 = r
        # a dark seat row inside the same footprint wins (QP: red + dark modules side by side; trace merged them)
        for d in darks:
            if rects_overlap(r, d) and d[2] <= v0 + 0.1 and d[3] >= v1 - 0.1:
                if d[0] - u0 < u1 - d[1]: u0 = max(u0, d[1] + 0.05)
                else: u1 = min(u1, d[0] - 0.05)
        # keep clear of the pit walls
        if v0 < N_V + WALL_T + 0.1 < v1 and u1 > E_a[0] - 8: v0 = max(v0, N_V + WALL_T + 0.1)
        if v0 < S_V - WALL_T - 0.1 < v1 and u1 > s_w[0]: v1 = min(v1, S_V - WALL_T - 0.1)
        rr = clear_rect((u0, u1, v0, v1), f'red_sofa_groups[{k}]'); u0, u1, v0, v1 = rr
        along_u = (u1 - u0) >= (v1 - v0); D = (v1 - v0) if along_u else (u1 - u0)
        c = rooms_center(rr); cc = ((u0 + u1) / 2, (v0 + v1) / 2)
        away = (1 if cc[1] > c[1] else -1) if along_u else (1 if cc[0] > c[0] else -1)
        if D >= 2.4:   # two rows facing each other, coffee table between
            rd = 0.85
            if along_u:
                sofa_row((u0, u1, v0, v0 + rd), True, -1); sofa_row((u0, u1, v1 - rd, v1), True, 1)
            else:
                sofa_row((u0, u0 + rd, v0, v1), False, -1); sofa_row((u1 - rd, u1, v0, v1), False, 1)
            mb['wood_light'].box(cc[0] - 0.4, cc[0] + 0.4, cc[1] - 0.4, cc[1] + 0.4, UP, UP + 0.4)
            seats_n = 2 * max(1, round(((u1 - u0) if along_u else (v1 - v0)) / 0.85))
        elif D >= 1.4:  # back to back
            h = D / 2
            if along_u:
                sofa_row((u0, u1, v0, v0 + h - 0.02), True, 1); sofa_row((u0, u1, v0 + h + 0.02, v1), True, -1)
            else:
                sofa_row((u0, u0 + h - 0.02, v0, v1), False, 1); sofa_row((u0 + h + 0.02, u1, v0, v1), False, -1)
            seats_n = 2 * max(1, round(((u1 - u0) if along_u else (v1 - v0)) / 0.85))
        else:
            seats_n = sofa_row(rr, along_u, away)
        # side tables at both ends (tan squares in QP)
        if along_u:
            side_table(u0 - 0.3, cc[1]); side_table(u1 + 0.3, cc[1])
        else:
            side_table(cc[0], v0 - 0.3); side_table(cc[0], v1 + 0.3)
        COL('sofa', u0, u1, UP, UP + 0.8, v0, v1)
        seats['soft'] += seats_n
    # dark upholstered ottoman rows (no backs); the row along the curved balustrade is the curved bench itself
    for d in darks:
        u0, u1, v0, v1 = d
        if any(seg_dist(((u0 + u1) / 2, (v0 + v1) / 2), pts[i], pts[i + 1]) < 1.5 for i in range(len(pts) - 1)): continue
        u0, u1, v0, v1 = d = clear_rect(d, 'dark_seat_rows')
        along_u = (u1 - u0) >= (v1 - v0)
        seats['lounge'] += sofa_row(d, along_u, 0, red=False)
        COL('ottoman', u0, u1, UP, UP + 0.42, v0, v1)
    # booth room: 1.2 m solid wood + glass above, door in its west side (QP notch), table + 4 chairs inside
    bu0, bu1, bv0, bv1 = clear_rect(P['furniture']['booth_room'], 'booth_room'); BT = 0.08; BH = 2.4
    bdv = (bv0 + bv1) / 2; door = (bdv - 0.45, bdv + 0.45)
    walls = [((bu0, bv0), (bu1, bv0)), ((bu1, bv0), (bu1, bv1)), ((bu1, bv1), (bu0, bv1)),
             ((bu0, bv1), (bu0, door[1])), ((bu0, door[0]), (bu0, bv0))]
    for a, b in walls:
        mb['wood'].seg(a, b, BT, UP, UP + 1.2, off=BT / 2)
        mb['glass'].seg(a, b, 0.02, UP + 1.2, UP + BH - 0.06, off=BT / 2)
        mb['dark_metal'].seg(a, b, BT, UP + BH - 0.06, UP + BH, off=BT / 2)
        COLseg('booth', a, b, BT, UP, UP + BH, side=1)
    for v in door:   # door jambs up to the header
        mb['dark_metal'].box(bu0, bu0 + BT, v - 0.03, v + 0.03, UP, UP + BH)
    mb['dark_metal'].box(bu0, bu0 + BT, door[0], door[1], UP + 2.1, UP + BH)
    booth_poly = G.rect((bu0 + 0.1, bu1 - 0.1, bv0 + 0.1, bv1 - 0.1))
    table(4, (bu0 + bu1) / 2 + 0.3, bdv, UP, booth_poly, [], 'upper')

    # ------------------------------------------------ 2. carpet stripes (flat decals, along v) on pit + upper carpets
    rng = random.Random(7)
    def stripes(poly, rect, y, n, holes, margin=0.4):
        placed = 0; tries = 0
        while placed < n and tries < 400:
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
    nst = stripes(pit_poly, pit['rect'], PITY, 8, holes_pit)
    upper_holes = stair_rects + [atr, G.room('entry_hall')['rect'], (0.0, 7.3, 40.7, 46.2),
                                 tuple(P['furniture']['booth_room'])] + [tuple(r) for r in P['furniture']['red_sofa_groups']]
    for rid, n in (('quad', 5), ('lounge_n', 4), ('lobby_s', 3)):
        rr = G.room(rid)['rect']
        nst += stripes(G.rect(rr), rr, UP + 0.003, n, upper_holes)

    # ------------------------------------------------ emit merged meshes
    for k, m in mb.items():
        m.obj(f'Q_{k}', M[k])
    for m_ in moved: print('[quad] moved:', m_)
    print(f'[quad] seats {seats}, stripes {nst}, COL {col_n[0]}, WALK {walk_n[0]}')
