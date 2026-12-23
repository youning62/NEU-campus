"""Ell Hall zone STAIRS. Owner: stairs specialist. r3 brief: research/interiors/ell-hall/zone-stairs.md, notes
research/interiors/ell-hall/stairs-r3-notes.md. r6.8 redesign (research/interiors/curry-student-center/r6.8-brief.md §4 E3;
notes + gate: research/interiors/ell-hall/r6.8-notes.md, tools/stairs_r68_gate.py).

r6.8: the Ground floor is on the sunken datum plan.json levels.ground = -2.14 (brief §2), the lobby stays at L2 1.75, so both
stairs rise 3.89 m = 24 risers x 0.162, going 0.28 (30 deg). This zone is NOT moved at export (ell-hall.py SUNK): it builds
directly on YB = levels.ground; every Ground-relative height below is YB + a local offset.
- EAST = Stair 1 (E3a, hall lengthened west = lead decision L; arrangement M from U8, U31, U32, orientation unchanged): U-turn
  12 + 12 in a stair hall NORTH of the Ground corridor's east end, interior u 39.50-45.84 x v 9.95-12.70. Lower flight in the
  south strip rising east (first riser u 41.56) to the half landing u 44.64-45.84 at YB + 12 risers (world -0.20) with the red
  end wall ("TU" / "EL" graphics, EXIT; U31, U32); upper flight in the north strip rising west to the "1" landing u 39.50-41.56
  at 1.75, entered from the elevator lobby through the held-open black "1" door with a teal frame (U8, U9), now u 40.40-41.30.
  B landing u 39.50-41.56 in the south strip, B opening in the corridor north wall u 40.30-41.56; the old B opening beside the
  lower flight is a white half wall open above toward the corridor (U31). Turquoise X-lattice balustrade + oak rail on the spine.
- WEST = "STAIR 2" (E3b, lead decision L; orientation M from stairs-r3-notes §2.3(b) + U20 "turns left at a red end wall"):
  scissor U 10 + 14 under and beside the PRINT GALLERY (1.75; U18). Bands A u 1.92-3.22 (east) and B u 0.60-1.80 (west face),
  spine 1.80-1.92. B landing u 0.60-3.22 x v 11.25-12.23 off the west vestibule (U20: B sign left, red wall + window right, low
  tile ceiling). Lower flight in band A rising north (10, first riser v 11.25, top riser 8.73) to the half landing u 0.60-3.22 x
  v 7.53-8.73 at YB + 10 risers (world -0.52) under the gallery, red north end wall; upper flight in band B rising south along
  the west face (14, v 8.73 -> 12.37) to the top landing u 0.60-3.22 x v 12.37-13.57 at 1.75 over the west vestibule; walkway at
  1.75 over band A from v 12.37 north to the gallery edge 9.01; the gallery floor is cut over band B for v 7.53-9.01 (the well,
  parapet + oak rail round it). Gallery: grey walls, framed natural-history prints, track lights, dome light, black double doors
  held open onto the lobby zone's west passage (U18).
Gate (brief E3a/E3b): headroom >= 2.05 over every tread and landing, checked on the plan (tools/stairs_r68_gate.py, before the
build) and by upward ray casts on the built scene (headroom_check() below, printed in the build log).
Frame: Ell plan (u, v) via G.pbox / G.pwalk / G.pcol / G.pstair; sloped parts through _mesh() (vertices through G.T).
Object names: STR_*, COL_STR_*, WALK_STR_*, STAIR_STR_*.
"""
import math

# ------------------------------------------------------------------ levels / flights
N_RISE = 24            # src: r6.8-brief §4 E3 -- 3.89 m (levels.L2 1.75 - levels.ground -2.14) = 24 risers x 0.162 (was 9 x 0.178)
GOING = 0.28           # src: r6.8-brief §4 E3 (going 0.28, 30 deg)
T = 0.20               # partition (plan.json walls.partition)
EMB = 0.004            # graphics / plaques proud of the wall face
RAIL_H = 0.90          # handrail height above the nosing line (code-typical 0.86-0.97; U31/U32 rails ~ hip height) R
RAIL_R = 0.025         # oak handrail tube radius (U31/U32 ~50 mm round oak rail)
HEADROOM_MIN = 2.05    # src: r6.8-brief §4 E3a gate (headroom >= 2.05 over every tread and landing)
HO = 0.06              # helper overlap (r6.8: no sliver gaps between walk helpers on the sunken floor, see helpers below)

# ------------------------------------------------------------------ Ground corridor axis (shared with zone_ground/tunnel)
AX_U0, AX_V0, AX_U1, AX_V1 = 4.1, 13.97, 45.7, 14.63   # src: OSM footway layer -1 (r3-brief 3.2) S
GW = 3.40              # src: zone_tunnel.py GW (U29 solve, 3.4 +- 0.3) M -> corridor north face = axis - GW/2
GRND_CEIL_REL = 2.25   # src: zone_tunnel.py CI 2.40 (model-local, floor 0.15): Ground corridor / vestibule ceiling = YB + 2.25
GRND_BULK_REL = 2.30   # src: plan.json ground_ceiling_max 2.45 (model-local): bulkhead bottoms over the B openings = YB + 2.30


def vax(u):
    return AX_V0 + (u - AX_U0) * (AX_V1 - AX_V0) / (AX_U1 - AX_U0)


def cside(u):
    """Ell v of the Ground corridor's north face at u (the B openings / half wall stand on it)"""
    return vax(u) - GW / 2


# ------------------------------------------------------------------ EAST = Stair 1 (Ell plan), r6.8 E3a
E_WU0, E_U0 = 39.30, 39.50   # src: r6.8-brief §4 E3a (L) -- hall interior from u 39.50 (was 42.44); new west wall 39.30-39.50 on
                             # the line of the corridor fire-door stubs (zone_ground FIRE_U 39.10-39.30); behind the corridor
                             # north wall this is void (zone_ground: north doors are fronts only, no rooms)
E_U1, E_WU1 = 45.84, 46.04   # src: Ell east face inner 46.04 (46.44 - plan.json exterior_inner_offset 0.4) S
E_WV0, E_V0 = 9.75, 9.95     # src: north wall = south wall of the elevator lobby (U9) L. r6.8: one straight wall line over the
                             # whole hall (brief: 9.80-10.00 west of 42.24 -> kept at 9.75-9.95, 5 cm, no jog; the lobby zone's
                             # PASS_E_SOUTH jog moves to u 39.30) L
E_V1 = 12.70                 # hall interior south line (r3: corridor north face at the hall centre 12.90 - T); the corridor-
                             # side wall runs from here to the sloped corridor face cside(u) (12.83 at u 39.3, 12.94 at 46.04)
E_SPINE = (11.25, 11.37)     # spine wall between the flights (12 cm; the real well is ~15 cm, U8/U32) R
E_LOW_N, E_UP_N = 12, 12     # src: r6.8-brief §4 E3a (12 + 12 U)
E_LAND_U = E_U1 - 1.20       # half landing u 44.64..45.84 (1.2 deep = flight width; U31 person at the landing) R
E_R0 = round(E_LAND_U - (E_LOW_N - 1) * GOING, 2)   # 41.56: first riser of the lower flight = last riser of the upper
                             # (src: r6.8-brief §4 E3a "first riser u 41.56", "last riser u 41.56")
E_DOOR = (40.40, 41.30)      # src: r6.8-brief §4 E3a -- "1" door moves to u 40.40-41.30 (U8/U9 single black leaf 0.9 m + teal
                             # frame, at the "1" landing's west end) L
E_BOPEN = (40.30, E_R0)      # src: r6.8-brief §4 E3a -- B opening in the corridor north wall u 40.30-41.56 L
E_DOOR_H = 2.20              # src: U9 (door head ~ elevator head ~2.1-2.2) R
E_CEIL = 4.45                # src: U8 (tile ceiling ~2.7 m above the "1" landing) R

# ------------------------------------------------------------------ WEST = STAIR 2 + print gallery (Ell plan), r6.8 E3b
W_WU0, W_U0 = 0.40, 0.60     # src: Ell west face inner 0.40 (plan.json exterior_inner_offset) S; wall 0.4..0.6
W_BU1 = 1.80                 # src: r6.8-brief §4 E3b -- band B u 0.60-1.80 (west face; upper flight)
W_SP = (1.80, 1.92)          # src: r6.8-brief §4 E3b -- spine 0.12
W_AU0, W_AU1 = 1.92, 3.22    # src: r6.8-brief §4 E3b -- band A u 1.92-3.22 (east; lower flight, walkway)
W_RED = (3.22, 3.42)         # band A's red east wall (U19 / U20: red wall on the right of the flight)
W_GU1 = 4.60                 # gallery east wall inner face (U18: room ~4 m across, 3 prints + gaps per wall) R
W_GV0 = 4.95                 # gallery north wall inner face: 4.06 m deep (U18 ~ square room) R
W_GS = 9.01                  # gallery south edge = the walkway's start (r3 W_TOP_V; brief E3b "gallery edge v 9.01")
W_OPEN_V = round(cside(1.3), 2)   # corridor / west vestibule north face at u 1.3 (12.23) M
W_B_V = 11.25                # src: r6.8-brief §4 E3b -- first riser of the lower flight (B landing v 11.25-12.23)
W_LOW_N, W_UP_N = 10, 14     # src: r6.8-brief §4 E3b (10 + 14)
W_HV = round(W_B_V - (W_LOW_N - 1) * GOING, 2)   # 8.73: top riser of the lower flight = first riser of the upper
W_HN = round(W_HV - 1.20, 2)                     # 7.53: half landing north edge (u 0.60-3.22 x v 7.53-8.73)
W_TV = round(W_HV + (W_UP_N - 1) * GOING, 2)     # 12.37: top riser of the upper flight
W_TS = round(W_TV + 1.20, 2)                     # 13.57: top landing south edge (u 0.60-3.22 x v 12.37-13.57)
W_SLAB = 0.125               # src: r6.8-brief §4 E3b -- gallery / walkway / top landing slab: underside 1.625 world
W_DOOR = (6.80, 8.40)        # src: U18 black double doors (2 x 0.8) in the east wall near the SE corner, held open L
W_DOOR_H = 2.20              # src: U18 (door head well below the ceiling) R
W_CEIL = 4.65                # src: U18 (ceiling ~2.9 m above the gallery floor, door head 2.2) R
W_LOW_REL = 2.45             # src: U20 (low tile ceiling + lit panel over the B landing, then a bulkhead up): r3 2.60 at floor
                             # 0.15 -> YB + 2.45 R
W_WIN = ((9.10, 9.80), (0.15, 1.45))   # src: U20 window at the top right of the lower flight (v, world y) L -- on band A's
                             # red east wall, under the walkway (underside 1.625); a lit pane (notes 2.2 / r6.8 L)


# ------------------------------------------------------------------ mesh helpers (plan-space vertices (u, y, v))
def _mesh(G, name, mat, verts, faces):
    import bpy, bmesh
    me = bpy.data.meshes.new(name)
    wv = []
    for u, y, v in verts:
        x, z = G.T(u, v)
        wv.append((x, -z, y))
    me.from_pydata(wv, [], faces)
    bm = bmesh.new(); bm.from_mesh(me)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me); bm.free(); me.update()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    if mat is not None: me.materials.append(mat)
    return o


def _tube(p0, p1, r, n=6):
    d = [p1[i] - p0[i] for i in range(3)]
    ln = math.sqrt(sum(c * c for c in d)); d = [c / ln for c in d]
    a = (0.0, 1.0, 0.0) if abs(d[1]) < 0.9 else (1.0, 0.0, 0.0)
    e1 = [a[1] * d[2] - a[2] * d[1], a[2] * d[0] - a[0] * d[2], a[0] * d[1] - a[1] * d[0]]
    l1 = math.sqrt(sum(c * c for c in e1)); e1 = [c / l1 for c in e1]
    e2 = [d[1] * e1[2] - d[2] * e1[1], d[2] * e1[0] - d[0] * e1[2], d[0] * e1[1] - d[1] * e1[0]]
    vs = []
    for p in (p0, p1):
        for k in range(n):
            t = 2 * math.pi * (k + 0.5) / n
            vs.append(tuple(p[i] + r * (math.cos(t) * e1[i] + math.sin(t) * e2[i]) for i in range(3)))
    fs = [(k, (k + 1) % n, n + (k + 1) % n, n + k) for k in range(n)]
    fs += [tuple(range(n - 1, -1, -1)), tuple(range(n, 2 * n))]
    return vs, fs


class Acc:
    """accumulates (verts, faces) for one mesh"""
    def __init__(self): self.V, self.F = [], []
    def add(self, vs, fs):
        o = len(self.V); self.V += vs; self.F += [tuple(i + o for i in f) for f in fs]
    def tube(self, p0, p1, r, n=6): self.add(*_tube(p0, p1, r, n))
    def poly(self, pts, r, n=6):
        for a, b in zip(pts, pts[1:]): self.tube(a, b, r, n)
    def flush(self, G, name, mat):
        if self.F: _mesh(G, name, mat, self.V, self.F)
        n = sum(len(f) - 2 for f in self.F); self.V, self.F = [], []
        return n


def _slab_uy(acc, pts_uy, v0, v1):
    """closed prism: polygon in the (u, y) plane, extruded across v0..v1"""
    n = len(pts_uy)
    acc.add([(u, y, v0) for u, y in pts_uy] + [(u, y, v1) for u, y in pts_uy],
            [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)])


def _slab_vy(acc, pts_vy, u0, u1):
    n = len(pts_vy)
    acc.add([(u0, y, v) for v, y in pts_vy] + [(u1, y, v) for v, y in pts_vy],
            [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)])


def _nosing(acc, axis, a, up, ytop, b0, b1, d=0.035, h=0.025):
    """light band over a tread's front edge: the riser line is at axis coordinate a, the tread extends toward +up
    (up = +1/-1 along the axis); band d deep on the tread, h down the riser face, 3 mm proud"""
    lo, hi = (a - 0.003, a + d) if up > 0 else (a - d, a + 0.003)
    P = [(lo, ytop - h), (hi, ytop - h), (hi, ytop + 0.003), (lo, ytop + 0.003)]
    if axis == 'u': _slab_uy(acc, P, b0 + 0.005, b1 - 0.005)
    else: _slab_vy(acc, P, b0 + 0.005, b1 - 0.005)


class Wall:
    """2D drawing on a wall face. face = (u, v) of a point on the face plane; look = viewer's look direction ('+u', '-u',
    '+v', '-v') toward the wall. Local x = viewer's right, y = world height, z = toward the viewer (proud of the face)."""
    D = {'+u': (1, 0), '-u': (-1, 0), '+v': (0, 1), '-v': (0, -1)}

    def __init__(self, face_u, face_v, look):
        self.fu, self.fv = face_u, face_v
        self.d = self.D[look]; self.r = (-self.d[1], self.d[0])

    def p(self, x, y, z):
        """x = coordinate along the wall (absolute u or v along the wall, increasing to the viewer's right is NOT assumed):
        here x is an offset from the face point along the viewer's right"""
        return (self.fu + x * self.r[0] - z * self.d[0], y, self.fv + x * self.r[1] - z * self.d[1])

    def x_of(self, u, v):
        """viewer-right offset of plan point (u, v) from the face point"""
        return (u - self.fu) * self.r[0] + (v - self.fv) * self.r[1]

    def quad(self, acc, x0, x1, y0, y1, z0, z1):
        P = [self.p(x, y, z) for z in (z0, z1) for y in (y0, y1) for x in (x0, x1)]
        acc.add(P, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)])

    def seg(self, acc, x0, y0, x1, y1, w, z=EMB):
        """flat bar (one front-facing quad, single-sided geometry on double-sided materials) from (x0, y0) to (x1, y1)"""
        dx, dy = x1 - x0, y1 - y0; ln = math.hypot(dx, dy) or 1e-6
        nx, ny = -dy / ln * w / 2, dx / ln * w / 2
        q = [(x0 + nx, y0 + ny), (x1 + nx, y1 + ny), (x1 - nx, y1 - ny), (x0 - nx, y0 - ny)]
        acc.add([self.p(x, y, z) for x, y in q], [(0, 1, 2, 3)])

    def ring(self, acc, cx, cy, ro, ri, n=20, z=EMB):
        V = []
        for k in range(n):
            t = 2 * math.pi * k / n
            V += [self.p(cx + ro * math.cos(t), cy + ro * math.sin(t), z), self.p(cx + ri * math.cos(t), cy + ri * math.sin(t), z)]
        acc.add(V, [(2 * k, 2 * ((k + 1) % n), 2 * ((k + 1) % n) + 1, 2 * k + 1) for k in range(n)])

    def text(self, acc, body, cx, cy, h, z=EMB):
        """flat text (front faces only) centred at (cx, cy); the string's ink height = h"""
        import bpy
        cu = bpy.data.curves.new('STR_txt', 'FONT')
        cu.body = body; cu.align_x = 'CENTER'; cu.size = 1.0; cu.extrude = 0.0; cu.resolution_u = 3
        cu.fill_mode = 'FRONT'
        ob = bpy.data.objects.new('STR_txt_tmp', cu); bpy.context.collection.objects.link(ob)
        dg = bpy.context.evaluated_depsgraph_get()
        me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
        bpy.data.objects.remove(ob, do_unlink=True); bpy.data.curves.remove(cu)
        xs = [v.co.x for v in me.vertices]; ys = [v.co.y for v in me.vertices]
        k = h / (max(ys) - min(ys))
        xm, ym = (max(xs) + min(xs)) / 2, (max(ys) + min(ys)) / 2
        V = [self.p(cx + k * (v.co.x - xm), cy + k * (v.co.y - ym), z) for v in me.vertices]
        F = [tuple(p.vertices) for p in me.polygons]
        bpy.data.meshes.remove(me)
        acc.add(V, F)
        return k * (max(xs) - min(xs))

    def zigzag(self, acc, x0, y0, n, dx, dy, w):
        """stair-outline graphic: n steps (riser dy, tread dx) from (x0, y0); dx < 0 climbs to the viewer's left"""
        x, y = x0, y0
        for _ in range(n):
            self.seg(acc, x, y - w / 2, x, y + dy + w / 2, w); y += dy
            self.seg(acc, x - math.copysign(w / 2, dx), y, x + dx + math.copysign(w / 2, dx), y, w); x += dx
        return x, y

    def arrow(self, acc, x0, y0, x1, y1, w, head=0.14):
        self.seg(acc, x0, y0, x1, y1, w)
        a = math.atan2(y1 - y0, x1 - x0)
        for s in (1, -1):
            b = a + math.pi + s * math.radians(35)
            self.seg(acc, x1, y1, x1 + head * math.cos(b), y1 + head * math.sin(b), w)




# ------------------------------------------------------------------ build
def build(bk, G, M):
    # r3 I-11: all materials come from materials.py (no local keys)
    YB, YL = G.level('ground'), G.level('L2')
    RISE = (YL - YB) / N_RISE
    tris = [0]

    def box(name, mat, u0, u1, y0, y1, v0, v1):
        """plan box as a prism on the 4 T-mapped corners: exact under the bilinear frame, so wall faces and the
        graphics drawn on them (also through T) stay parallel (G.pbox's rectangle drifts ~1 cm/m from T here)"""
        tris[0] += 12
        u0, u1, v0, v1 = min(u0, u1), max(u0, u1), min(v0, v1), max(v0, v1)
        return G.pprism(name, mat, [(u0, v0), (u1, v0), (u1, v1), (u0, v1)], y0, y1)

    def qbox(name, mat, poly, y0, y1):
        tris[0] += 12
        return G.pprism(name, mat, poly, y0, y1)

    def flush(acc, name, mat):
        tris[0] += acc.flush(G, name, mat)

    build_east(G, M, box, qbox, flush, YB, YL, RISE)
    build_west(G, M, box, qbox, flush, YB, YL, RISE)
    print(f'[stairs] r6.8: rise {RISE:.4f} x {N_RISE} going {GOING} ({math.degrees(math.atan2(RISE, GOING)):.1f} deg); '
          f'east: B {E_U0}..{E_R0} at {YB:.3f}, half landing {E_LAND_U}..{E_U1} at {YB + E_LOW_N * RISE:.3f}, "1" landing at {YL}; '
          f'west: B v {W_B_V}..{W_OPEN_V}, half landing v {W_HN}..{W_HV} at {YB + W_LOW_N * RISE:.3f}, top landing v {W_TV}..{W_TS}; '
          f'~visible tris {tris[0]}')
    headroom_check(G, YB, YL, RISE)
    return []


def build_east(G, M, box, qbox, flush, YB, YL, RISE):
    YH = YB + E_LOW_N * RISE                                               # half landing -0.195
    u_low = [E_R0 + GOING * k for k in range(E_LOW_N)]                     # lower risers (west -> east) 41.56 .. 44.64
    u_up = [E_LAND_U - GOING * j for j in range(E_UP_N)]                   # upper risers (east -> west) 44.64 .. 41.56
    UB1 = u_low[0]                                 # B landing east edge = first riser 41.56
    U1L = u_up[-1]                                 # "1" landing east edge = top riser 41.56
    vn0, vn1 = E_V0, E_SPINE[0]                    # north strip (upper flight, "1" landing)
    vs0, vs1 = E_SPINE[1], E_V1                    # south strip (lower flight, B landing)
    YBK = YB + GRND_BULK_REL                       # bulkhead bottom over the corridor side (0.16)
    car, pl, red, teal, oak = M['tunnel_carpet'], M['plaster'], M['red_paint'], M['teal_steel'], M['door_wood']

    def cwall(name, mat, u0, u1, y0, y1, v0=E_V1, ext=0.0):
        """corridor-side piece: v0 .. the sloped corridor north face cside(u) (+ ext into the corridor)"""
        return qbox(name, mat, [(u0, v0), (u1, v0), (u1, cside(u1) + ext), (u0, cside(u0) + ext)], y0, y1)

    # ---- floors, treads (solid boxes down to the Ground floor), landings
    box('STR_E_floorB', car, E_U0, UB1, YB - 0.10, YB, vs0, E_V1)
    cwall('STR_E_threshB', M['dark_marble'], E_BOPEN[0], E_BOPEN[1], YB - 0.10, YB + 0.006, ext=0.05)   # lip over ground's floor
    for k in range(E_LOW_N - 1):
        box(f'STR_E_low_{k + 1}', car, u_low[k], u_low[k + 1], YB - 0.10, YB + (k + 1) * RISE, vs0, vs1)
    box('STR_E_half', car, E_LAND_U, E_U1, YB - 0.10, YH, E_V0, E_V1)
    for j in range(E_UP_N - 1):
        box(f'STR_E_up_{j + 1}', car, u_up[j + 1], u_up[j], YB - 0.10, YH + (j + 1) * RISE, vn0, vn1)
    box('STR_E_land1', car, E_U0, U1L, YB - 0.10, YL, vn0, vn1)
    nz = Acc()                                     # light nosing bands (U31/U20: lighter carpet edge on every tread)
    for k in range(E_LOW_N):
        _nosing(nz, 'u', u_low[k], +1, YB + (k + 1) * RISE, vs0, vs1)
    for j in range(E_UP_N):
        _nosing(nz, 'u', u_up[j], -1, YH + (j + 1) * RISE, vn0, vn1)
    flush(nz, 'STR_E_nosing', M['step_marble'])

    # ---- walls
    qbox('STR_E_wallW', pl, [(E_WU0, E_WV0), (E_U0, E_WV0), (E_U0, cside(E_U0)), (E_WU0, cside(E_WU0))], YB - 0.10, E_CEIL)
    qbox('STR_E_wallE', red, [(E_U1, E_WV0), (E_WU1, E_WV0), (E_WU1, cside(E_WU1)), (E_U1, cside(E_U1))], YB - 0.10, E_CEIL)
    d0, d1 = E_DOOR
    # north wall with the "1" door opening; red over the half landing (U32: red both sides at the landing)
    box('STR_E_wallN_a', pl, E_WU0, d0, YB - 0.10, E_CEIL, E_WV0, E_V0)
    box('STR_E_wallN_b', pl, d1, E_LAND_U, YB - 0.10, E_CEIL, E_WV0, E_V0)
    box('STR_E_wallN_c', red, E_LAND_U, E_U1, YB - 0.10, E_CEIL, E_WV0, E_V0)
    box('STR_E_wallN_lintel', pl, d0, d1, YL + E_DOOR_H, E_CEIL, E_WV0, E_V0)
    box('STR_E_wallN_under', pl, d0, d1, YB - 0.10, YL - 0.01, E_WV0, E_V0)
    # corridor side (r6.8 E3a): wall behind the corridor's MEN door u 39.50-40.30, B opening 40.30-41.56, white half wall
    # (newel + pitch-line top, U31 "open on the right toward the corridor") from 41.56, bulkhead over all of it
    cwall('STR_E_wallS_w', pl, E_U0, E_BOPEN[0], YB - 0.10, E_CEIL)
    cwall('STR_E_bulk', pl, E_BOPEN[0], E_U1, YBK, E_CEIL)
    acc = Acc()
    nose = lambda u: YB + (u - (UB1 - GOING / 2)) / GOING * RISE           # nosing/pitch line of the lower flight
    hw_v1 = cside((UB1 + E_U1) / 2)                                         # half wall corridor face (+-3 cm over its length)
    top_a = nose(UB1 + 0.12) + RAIL_H + 0.05
    u_cap = min(E_U1, UB1 + 0.12 + (YBK - top_a) / RISE * GOING)            # where the pitch-line top meets the bulkhead
    _slab_uy(acc, [(UB1, YB - 0.10), (E_U1, YB - 0.10), (E_U1, YBK), (u_cap, YBK), (UB1 + 0.12, top_a),
                   (UB1 + 0.12, YB + 1.15), (UB1, YB + 1.15)], E_V1, hw_v1)
    flush(acc, 'STR_E_halfwall', pl)
    # spine between the flights: solid up to the upper flight's string line, lattice + oak rail above
    nose_up = lambda u: YH + (E_LAND_U + GOING / 2 - u) / GOING * RISE      # pitch line of the upper flight
    sp_top = [(E_U0, YL + 0.05), (U1L - GOING / 2, YL + 0.05), (E_LAND_U, nose_up(E_LAND_U) + 0.05), (E_LAND_U, YB - 0.10), (E_U0, YB - 0.10)]
    _slab_uy(acc, sp_top, E_SPINE[0], E_SPINE[1])
    flush(acc, 'STR_E_spine', pl)

    # ---- turquoise X-lattice balustrade on the spine (one mesh), oak top rail
    vm = (E_SPINE[0] + E_SPINE[1]) / 2
    bot = lambda u: YL + 0.05 if u <= U1L - GOING / 2 else nose_up(u) + 0.05
    top = lambda u: bot(u) + RAIL_H - 0.05
    pa, pb = E_U0 + 0.06, E_LAND_U - 0.04          # posts ~0.45 m apart (U32: one X per ~0.45 m panel)
    npan = max(1, round((pb - pa) / 0.45))
    posts = [pa + i * (pb - pa) / npan for i in range(npan + 1)]
    for p in posts:
        acc.add(*_tube((p, bot(p), vm), (p, top(p), vm), 0.022, 4))
    for a, b in zip(posts, posts[1:]):
        acc.add(*_tube((a, bot(a) + 0.03, vm), (b, top(b) - 0.06, vm), 0.012, 4))      # X diagonals
        acc.add(*_tube((a, top(a) - 0.06, vm), (b, bot(b) + 0.03, vm), 0.012, 4))
        acc.add(*_tube((a, bot(a) + 0.02, vm), (b, bot(b) + 0.02, vm), 0.015, 4))      # bottom chord
    flush(acc, 'STR_E_lattice', teal)
    acc.poly([(p, top(p) + 0.02, vm) for p in (E_U0 + 0.02, U1L - GOING / 2, E_LAND_U - 0.02)], RAIL_R)
    # wall rails (oak): north wall along the upper flight, spine south face + half wall along the lower flight
    vr = E_V0 + 0.07
    acc.poly([(U1L - GOING, YL + RAIL_H, vr), (U1L - GOING / 2, YL + RAIL_H, vr), (E_LAND_U, nose_up(E_LAND_U) + RAIL_H, vr),
              (E_LAND_U + 0.25, YH + RAIL_H, vr)], RAIL_R)
    for vrr in (E_SPINE[1] + 0.07, E_V1 - 0.06):
        acc.poly([(UB1 - 0.25, YB + RAIL_H, vrr), (UB1 - GOING / 2, YB + RAIL_H, vrr), (E_LAND_U, nose(E_LAND_U) + RAIL_H, vrr),
                  (E_LAND_U + 0.25, YH + RAIL_H, vrr)], RAIL_R)
    flush(acc, 'STR_E_rails', oak)

    # ---- ceiling (tile), shadow cap (kept north of corridor_e's north wall v 12.8-13.0), lights
    box('STR_E_ceiling', M['ceiling'], E_U0, E_U1, E_CEIL - 0.05, E_CEIL, E_V0, E_V1)
    box('STR_E_ceiling_cap', M['ceiling'], E_WU0 - 0.2, E_WU1 + 0.2, E_CEIL + 0.6, E_CEIL + 0.9, E_WV0 - 0.2, 12.95)
    box('STR_E_light_1', M['downlight'], 39.95, 40.55, E_CEIL - 0.07, E_CEIL - 0.05, 10.3, 10.9)
    box('STR_E_light_B', M['downlight'], 39.95, 41.15, E_CEIL - 0.07, E_CEIL - 0.05, 11.85, 12.15)
    box('STR_E_light_mid', M['downlight'], 42.80, 43.40, E_CEIL - 0.07, E_CEIL - 0.05, 10.3, 12.15)
    # linear wall light over the landing end wall (U32: surface strip above the EXIT sign)
    box('STR_E_light_end', M['downlight'], E_U1 - 0.10, E_U1, YH + 2.75, YH + 2.85, 10.05, 11.15)

    # ---- red end wall graphics (U31: "EL Ell Hall" seen from B; U32: "TU Northeastern Tunnels" over the upper flight)
    w = Wall(E_U1, 0.0, '+u')            # viewer looks east at the end wall; right = +v (south)
    g = Acc()
    x_tu, y_tu = w.x_of(E_U1, 10.55), YH + 1.45
    w.ring(g, x_tu, y_tu, 0.34, 0.30)
    w.text(g, 'TU', x_tu, y_tu, 0.20)
    w.zigzag(g, x_tu + 0.40, y_tu - 0.30, 4, 0.10, 0.10, 0.035)
    w.arrow(g, x_tu - 0.05, y_tu - 0.42, x_tu - 0.42, y_tu - 0.62, 0.035, 0.12)        # down-left arrow (U32 "TU ↙")
    w.text(g, 'Northeastern Tunnels', x_tu + 0.10, y_tu + 0.48, 0.06)
    x_el, y_el = w.x_of(E_U1, 12.20), YH + 1.75
    w.ring(g, x_el, y_el, 0.30, 0.26)
    w.text(g, 'EL', x_el, y_el, 0.18)
    w.zigzag(g, x_el - 0.65, y_el - 0.55, 4, 0.10, 0.10, 0.035)
    w.text(g, 'Ell Hall', x_el, y_el - 0.42, 0.06)
    flush(g, 'STR_E_graphics', M['ceiling'])
    w.quad(g, x_tu - 0.17, x_tu + 0.17, YH + 2.35, YH + 2.55, 0.0, 0.07)                   # EXIT sign (U32: white box,
    flush(g, 'STR_E_exit', M['ceiling'])                                                    # red letters)
    w.text(g, 'EXIT', x_tu, YH + 2.45, 0.11, z=0.074)
    flush(g, 'STR_E_exit_txt', red)
    # signs: "1" (maroon plaque, U8) on the north wall just east of the door; "STAIR 1 . B" (silver, U31) on the spine at B
    wn = Wall(0.0, E_V0, '-v')           # viewer looks north; right = +u
    u_1 = d1 + 0.45
    wn.quad(g, wn.x_of(u_1, E_V0) - 0.11, wn.x_of(u_1, E_V0) + 0.11, YL + 1.40, YL + 1.70, 0.0, 0.012)
    flush(g, 'STR_E_sign1', red)
    wn.text(g, '1', wn.x_of(u_1, E_V0), YL + 1.55, 0.14, z=0.016)
    ws = Wall(0.0, E_SPINE[1], '-v')     # spine south face (viewer at B looks north)
    u_b = (E_BOPEN[0] + E_BOPEN[1]) / 2
    ws.text(g, 'B', ws.x_of(u_b, 0.0), YB + 1.52, 0.11, z=0.016)
    flush(g, 'STR_E_signtext', M['ceiling'])
    ws.quad(g, ws.x_of(u_b, 0.0) - 0.12, ws.x_of(u_b, 0.0) + 0.12, YB + 1.30, YB + 1.70, 0.0, 0.012)
    flush(g, 'STR_E_signB', M['step_marble'])
    ws.text(g, 'STAIR 1', ws.x_of(u_b, 0.0), YB + 1.64, 0.03, z=0.016)
    flush(g, 'STR_E_signBtxt', M['dark_marble'])

    # ---- the "1" door: teal frame, black leaf held open into the hall (U8)
    box('STR_E_door_jambW', teal, d0 - 0.06, d0, YL, YL + E_DOOR_H + 0.06, E_WV0 - 0.015, E_V0 + 0.015)
    box('STR_E_door_jambE', teal, d1, d1 + 0.06, YL, YL + E_DOOR_H + 0.06, E_WV0 - 0.015, E_V0 + 0.015)
    box('STR_E_door_head', teal, d0, d1, YL + E_DOOR_H, YL + E_DOOR_H + 0.06, E_WV0 - 0.015, E_V0 + 0.015)
    lw = d1 - d0 - 0.04
    box('STR_E_door_leaf', M['dark_marble'], d0 + 0.005, d0 + 0.05, YL + 0.01, YL + E_DOOR_H - 0.01, E_V0 + 0.02, E_V0 + 0.02 + lw)
    box('STR_E_door_lite', M['glass'], d0 - 0.001, d0 + 0.056, YL + 1.0, YL + 1.95, E_V0 + 0.20, E_V0 + 0.55)
    G.pcol('COL_STR_E_door_leaf', d0, d0 + 0.06, E_V0 + 0.02, E_V0 + 0.02 + lw, YL, YL + E_DOOR_H)

    # ---- helpers: walkables, ramps (ramp ends half a going past the first/last riser -> flush with both landings).
    # r6.8: every landing walk overlaps the ramp / next walk by HO: on the sunken floor a sliver gap between two helpers is
    # "outside every own surface" for sunken.js -> the engine's y 0 -> the player pops up 2.14 m (r6.8 walk test)
    vcs = max(cside(E_BOPEN[0]), cside(E_BOPEN[1]))
    G.pwalk('WALK_STR_E_B', E_U0, UB1 - GOING / 2 + HO, vs0, vcs + 0.10, YB)
    G.pstair('STAIR_STR_E_low', UB1 - GOING / 2, E_LAND_U + GOING / 2, vs0, vs1, YB, YH, up='+u')
    G.pwalk('WALK_STR_E_half', E_LAND_U, E_U1, E_V0, E_V1, YH)
    G.pstair('STAIR_STR_E_up', U1L - GOING / 2, E_LAND_U + GOING / 2, vn0, vn1, YH, YL, up='-u')
    G.pwalk('WALK_STR_E_1', E_U0, U1L - GOING / 2 + HO, E_WV0 - 0.05, vn1, YL)
    G.pcol('COL_STR_E_wallW', E_WU0, E_U0, E_WV0, cside(E_U0), YB - 0.1, E_CEIL)
    G.pcol('COL_STR_E_wallE', E_U1, E_WU1, E_WV0, cside(E_WU1), YB - 0.1, E_CEIL)
    G.pcol('COL_STR_E_wallN_a', E_WU0, d0, E_WV0, E_V0, YB - 0.1, E_CEIL)
    G.pcol('COL_STR_E_wallN_b', d1, E_WU1, E_WV0, E_V0, YB - 0.1, E_CEIL)
    G.pcol('COL_STR_E_wallN_under', d0, d1, E_WV0, E_V0, YB - 0.1, YL - 0.35)   # top below the passage feet + 0.3
    G.pcol('COL_STR_E_spine', E_U0, E_LAND_U, E_SPINE[0], E_SPINE[1], YB - 0.1, YL + RAIL_H + 0.05)
    G.pcol('COL_STR_E_wallS_w', E_U0, E_BOPEN[0], E_V1, cside((E_U0 + E_BOPEN[0]) / 2), YB - 0.1, E_CEIL)
    G.pcol('COL_STR_E_halfwall', UB1, E_U1, E_V1, hw_v1, YB - 0.1, YBK)


def build_west(G, M, box, qbox, flush, YB, YL, RISE):
    YH = YB + W_LOW_N * RISE                                   # half landing -0.519
    YS = YL - W_SLAB                                           # gallery / walkway / top landing underside 1.625
    YLOW = YB + W_LOW_REL                                      # B landing low tile ceiling 0.31
    YG = YB + GRND_CEIL_REL + 0.035                            # just over the west vestibule's ceiling slab (0.11 + 0.03)
    v_lo = [W_B_V - GOING * k for k in range(W_LOW_N)]         # lower risers (south -> north) 11.25 .. 8.73, band A
    v_up = [W_HV + GOING * j for j in range(W_UP_N)]           # upper risers (north -> south) 8.73 .. 12.37, band B
    car, pl, red, grey, oak, blk = M['tunnel_carpet'], M['plaster'], M['red_paint'], M['grey'], M['door_wood'], M['dark_marble']
    VN = W_GV0 - T                                             # gallery north wall outer face
    pitch_lo = lambda v: YB + (W_B_V + GOING / 2 - v) / GOING * RISE   # nosing line, lower flight (rises -v)
    pitch_up = lambda v: YH + (v - (W_HV - GOING / 2)) / GOING * RISE  # nosing line, upper flight (rises +v)

    # ---- B landing, lower flight (band A), half landing, upper flight (band B), slabs at 1.75
    box('STR_W_floorB', M['step_marble'], W_U0, W_AU1, YB - 0.10, YB, W_B_V, W_OPEN_V)
    box('STR_W_threshB', blk, W_U0, W_AU1, YB - 0.10, YB + 0.006, W_OPEN_V - 0.05, W_OPEN_V + 0.05)
    for k in range(W_LOW_N - 1):
        box(f'STR_W_low_{k + 1}', car, W_AU0, W_AU1, YB - 0.10, YB + (k + 1) * RISE, v_lo[k + 1], v_lo[k])
    box('STR_W_half', car, W_U0, W_AU1, YB - 0.10, YH, W_HN, W_HV)
    for j in range(W_UP_N - 1):
        y0 = YB - 0.10 if v_up[j + 1] <= W_B_V + 1e-6 else YLOW      # over the B landing: down to its low ceiling only
        box(f'STR_W_up_{j + 1}', car, W_U0, W_BU1, y0, YH + (j + 1) * RISE, v_up[j], v_up[j + 1])
    box('STR_W_top', car, W_U0, W_AU1, YS, YL, W_TV, W_TS)                          # top landing over the vestibule
    box('STR_W_walkway', car, W_AU0, W_AU1, YS, YL, W_GS, W_TV)                     # walkway over band A
    box('STR_W_gallery_floor', car, W_U0, W_GU1, YS, YL, W_GV0, W_HN)               # gallery, north of the well
    box('STR_W_gallery_floorA', car, W_AU0, W_GU1, YS, YL, W_HN, W_GS)              # gallery over the half landing
    nz = Acc()
    for k in range(W_LOW_N):
        _nosing(nz, 'v', v_lo[k], -1, YB + (k + 1) * RISE, W_AU0, W_AU1)
    for j in range(W_UP_N):
        _nosing(nz, 'v', v_up[j], +1, YH + (j + 1) * RISE, W_U0, W_BU1)
    flush(nz, 'STR_W_nosing', M['step_marble'])
    # hidden fills: under the gallery north of the half landing, east of band A, under the top landing (over the vestibule)
    box('STR_W_fillN', pl, W_U0, W_GU1, YB - 0.10, YS, W_GV0, W_HN - T)
    box('STR_W_fillE', pl, W_RED[1], W_GU1, YB - 0.10, YS, W_HN - T, W_GS + T)
    box('STR_W_fillTop', pl, W_U0, W_AU1, YG, YS, W_OPEN_V, W_TS)

    # ---- walls: red end wall of the half landing (U20 "turns left at a red end wall"), red east wall of band A, spine,
    #      west face (white, B sign), top-landing south wall, gallery (grey)
    box('STR_W_endwall', red, W_U0, W_RED[1], YB - 0.10, YS, W_HN - T, W_HN)
    (wv0, wv1), (wy0, wy1) = W_WIN
    box('STR_W_red_a', red, W_RED[0], W_RED[1], YB - 0.10, YS, W_HN, W_GS)
    box('STR_W_red_b', red, W_RED[0], W_RED[1], YB - 0.10, W_CEIL, W_GS, wv0)
    box('STR_W_red_c', red, W_RED[0], W_RED[1], YB - 0.10, W_CEIL, wv1, W_OPEN_V)
    box('STR_W_red_win_lo', red, W_RED[0], W_RED[1], YB - 0.10, wy0, wv0, wv1)
    box('STR_W_red_win_hi', red, W_RED[0], W_RED[1], wy1, W_CEIL, wv0, wv1)
    box('STR_W_red_s', red, W_RED[0], W_RED[1], YG, W_CEIL, W_OPEN_V, W_TS + T)
    box('STR_W_spine', pl, W_SP[0], W_SP[1], YB - 0.10, YL, W_HV, W_B_V)
    box('STR_W_spine_hi', pl, W_SP[0], W_SP[1], YLOW, YL, W_B_V, W_TV)
    box('STR_W_wallW_lo', pl, W_WU0, W_U0, YB - 0.10, YL - 0.02, VN, W_HN)
    box('STR_W_wallW_gal', grey, W_WU0, W_U0, YL - 0.02, W_CEIL, VN, W_HN)
    box('STR_W_wallW_stair', pl, W_WU0, W_U0, YB - 0.10, W_CEIL, W_HN, W_OPEN_V)
    box('STR_W_wallW_s', pl, W_WU0, W_U0, YG, W_CEIL, W_OPEN_V, W_TS + T)
    box('STR_W_wallS', pl, W_WU0, W_RED[1], YG, W_CEIL, W_TS, W_TS + T)
    box('STR_W_wallS_gal', grey, W_RED[1], W_GU1 + T, YL - 0.02, W_CEIL, W_GS, W_GS + T)
    box('STR_W_wallN_gal', grey, W_WU0, W_GU1 + T, YL - 0.02, W_CEIL, VN, W_GV0)
    box('STR_W_wallE_gal_a', grey, W_GU1, W_GU1 + T, YL - 0.02, W_CEIL, W_GV0, W_DOOR[0])
    box('STR_W_wallE_gal_b', grey, W_GU1, W_GU1 + T, YL - 0.02, W_CEIL, W_DOOR[1], W_GS + T)
    box('STR_W_wallE_gal_lintel', grey, W_GU1, W_GU1 + T, YL + W_DOOR_H, W_CEIL, W_DOOR[0], W_DOOR[1])
    # parapets round the well (white, 0.12 thick, oak cap rail): spine line v 7.53-12.37 (over the half landing it hangs
    # from the gallery slab's underside), north edge of the well u 0.60-1.92
    PH = YL + RAIL_H + 0.05
    box('STR_W_parapet_well', pl, W_SP[0], W_SP[1], YS, PH, W_HN, W_HV)
    box('STR_W_parapet_spine', pl, W_SP[0], W_SP[1], YL, PH, W_HV, W_TV)
    box('STR_W_parapet_N', pl, W_U0, W_SP[1], YL, PH, W_HN - 0.12, W_HN)
    # skirting (U18: black base on the grey walls; U20: none on the stair)
    for nm, a in (('N', (W_U0, W_GU1, W_GV0, W_GV0 + 0.012)), ('W', (W_U0, W_U0 + 0.012, W_GV0, W_HN - 0.12)),
                  ('Ea', (W_GU1 - 0.012, W_GU1, W_GV0, W_DOOR[0])), ('Eb', (W_GU1 - 0.012, W_GU1, W_DOOR[1], W_GS)),
                  ('S', (W_RED[1], W_GU1, W_GS - 0.012, W_GS))):
        box(f'STR_W_skirt_{nm}', blk, a[0], a[1], YL, YL + 0.10, a[2], a[3])

    # ---- ceilings: low tile ceiling over B + bulkhead up to the walkway, high ceiling over the gallery / stair, caps, lights
    box('STR_W_ceil_low', M['ceiling'], W_U0, W_AU1, YLOW - 0.04, YLOW, W_B_V, W_OPEN_V)
    box('STR_W_bulk_low', M['ceiling'], W_AU0, W_AU1, YLOW - 0.04, YS, W_B_V - 0.05, W_B_V)
    box('STR_W_bulk_open', pl, W_U0, W_AU1, YB + GRND_CEIL_REL, YLOW + 0.10, W_OPEN_V - 0.05, W_OPEN_V + 0.15)
    box('STR_W_ceil', M['ceiling'], W_U0, W_GU1, W_CEIL - 0.05, W_CEIL, W_GV0, W_GS)
    box('STR_W_ceil_s', M['ceiling'], W_U0, W_AU1, W_CEIL - 0.05, W_CEIL, W_GS, W_TS)
    box('STR_W_ceil_cap', M['ceiling'], W_WU0 - 0.2, W_GU1 + 0.4, W_CEIL + 0.6, W_CEIL + 0.9, VN - 0.2, W_GS + T + 0.2)
    box('STR_W_ceil_cap_s', M['ceiling'], W_WU0 - 0.2, W_RED[1] + 0.2, W_CEIL + 0.6, W_CEIL + 0.9, W_GS + T + 0.2, W_TS + T + 0.2)
    box('STR_W_light_B', M['downlight'], 1.9, 2.6, YLOW - 0.06, YLOW - 0.04, 11.55, 12.05)
    box('STR_W_light_flight', M['downlight'], 2.25, 2.90, YS - 0.02, YS, 9.9, 10.5)
    box('STR_W_light_up', M['downlight'], 0.9, 1.5, W_CEIL - 0.07, W_CEIL - 0.05, 10.2, 10.8)
    acc = Acc()
    # dome light (U18 flush mount) in the gallery centre
    cu, cv, n = 2.6, 6.9, 10
    V = [(cu + 0.22 * math.cos(2 * math.pi * k / n), W_CEIL - 0.05, cv + 0.22 * math.sin(2 * math.pi * k / n)) for k in range(n)]
    V += [(cu + 0.15 * math.cos(2 * math.pi * k / n), W_CEIL - 0.14, cv + 0.15 * math.sin(2 * math.pi * k / n)) for k in range(n)]
    acc.add(V, [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(k, (k + 1) % n, n + (k + 1) % n, n + k) for k in range(n)])
    flush(acc, 'STR_W_domelight', M['downlight'])
    # track lights (U18: one track along the far wall + one over the stair head) + exposed pipe along the north wall
    for i, (tv, us) in enumerate(((8.55, (2.5, 3.2, 3.9)), (5.55, (1.3, 2.3, 3.3)))):
        acc.add(*_tube((W_U0 + 0.5, W_CEIL - 0.07, tv), (W_GU1 - 0.4, W_CEIL - 0.07, tv), 0.02, 4))
        for u in us:
            acc.add(*_tube((u, W_CEIL - 0.10, tv), (u + 0.05, W_CEIL - 0.24, tv + (0.08 if tv > 7 else -0.08)), 0.04, 6))
    flush(acc, 'STR_W_tracks', blk)
    acc.add(*_tube((W_U0, W_CEIL - 0.25, W_GV0 + 0.18), (W_GU1, W_CEIL - 0.25, W_GV0 + 0.18), 0.06, 6))
    acc.add(*_tube((W_GU1 - 0.2, W_CEIL - 0.25, W_GV0 + 0.18), (W_GU1 - 0.2, W_CEIL - 0.25, W_DOOR[0] - 0.3), 0.06, 6))
    flush(acc, 'STR_W_pipe', pl)

    # ---- window at the top right of the lower flight (U20): opening in band A's red wall, white deep reveal + sill, over a
    #      lit pane (the wall backs onto unmodelled space: stairs-r3-notes 2.3(b), r6.8 L)
    WR = W_RED[0]
    box('STR_W_win_pane', M['downlight'], WR + 0.14, WR + T, wy0, wy1, wv0, wv1)          # U20: bright daylight pane
    box('STR_W_win_bar', pl, WR + 0.12, WR + 0.14, (wy0 + wy1) / 2 - 0.02, (wy0 + wy1) / 2 + 0.02, wv0, wv1)
    for nm, a in (('t', (wy1 - 0.02, wy1, wv0, wv1)), ('l', (wy0, wy1, wv0, wv0 + 0.02)), ('r', (wy0, wy1, wv1 - 0.02, wv1))):
        box(f'STR_W_win_{nm}', pl, WR - 0.005, WR + 0.16, a[0], a[1], a[2], a[3])
    box('STR_W_win_sill', pl, WR - 0.06, WR + 0.16, wy0 - 0.04, wy0 + 0.01, wv0 - 0.06, wv1 + 0.06)

    # ---- oak handrails: lower flight on the spine east face + red wall, upper flight on the west wall + spine west face,
    #      cap rails on the parapets
    for u in (W_SP[1] + 0.07, W_RED[0] - 0.07):
        acc.poly([(u, YB + RAIL_H, W_B_V + 0.30), (u, pitch_lo(W_B_V) + RAIL_H, W_B_V), (u, pitch_lo(W_HV) + RAIL_H, W_HV),
                  (u, YH + RAIL_H, W_HV - 0.30)], RAIL_R)
    for u in (W_U0 + 0.07, W_SP[0] - 0.07):
        acc.poly([(u, YH + RAIL_H, W_HV - 0.30), (u, pitch_up(W_HV) + RAIL_H, W_HV), (u, pitch_up(W_TV) + RAIL_H, W_TV),
                  (u, YL + RAIL_H, W_TV + 0.30)], RAIL_R)
    um = (W_SP[0] + W_SP[1]) / 2
    acc.poly([(W_U0 + 0.02, PH + 0.02, W_HN - 0.06), (um, PH + 0.02, W_HN - 0.06), (um, PH + 0.02, W_TV - 0.02)], RAIL_R)
    flush(acc, 'STR_W_rails', oak)

    # ---- red wall graphic (U19: big "EL" roundel + stair outline climbing to the left + arrow up the stair), on band A's
    #      red wall facing the lower flight, under the walkway
    w = Wall(W_RED[0], 0.0, '+u')        # viewer looks east at the red wall; right = +v (south, down the stair)
    g = Acc()
    xe, ye = w.x_of(W_RED[0], 10.45), YB + 2.05
    w.ring(g, xe, ye, 0.50, 0.45)
    w.text(g, 'EL', xe, ye, 0.30)
    w.text(g, 'Ell Hall', xe, ye - 0.72, 0.07)
    x2, y2 = w.zigzag(g, xe + 0.20, ye + 0.55, 4, -0.13, 0.13, 0.04)
    w.arrow(g, x2, y2, x2 - 0.25, y2 + 0.12, 0.04, 0.12)
    flush(g, 'STR_W_graphics', M['ceiling'])
    # "B" sign (U20: black plaque, white B) on the west wall at the foot
    wb = Wall(W_U0, 0.0, '-u')           # viewer looks west; right = -v
    xb = wb.x_of(W_U0, 11.75)
    wb.quad(g, xb - 0.13, xb + 0.13, YB + 1.30, YB + 1.72, 0.0, 0.012)
    flush(g, 'STR_W_signB', blk)
    wb.text(g, 'B', xb, YB + 1.58, 0.12, z=0.016)
    wb.text(g, 'STAIR 2', xb, YB + 1.69, 0.025, z=0.016)
    flush(g, 'STR_W_signBtxt', M['ceiling'])

    # ---- print gallery: framed natural-history prints (U18: dark frames, cream mats, eel/fish/snake figures)
    prints = []
    # (wall, centre along-wall plan coord, y centre above the floor, w, h)
    for c in (1.55, 2.6, 3.65):                    # north wall (seen from the stair head, U19): 2 rows x 3
        for yc in (1.30, 1.85): prints.append(('N', c, yc, 0.62, 0.44))
    for yc in (1.30, 1.85): prints.append(('S', 4.00, yc, 0.62, 0.44))   # south wall east of the walkway (r6.8: 1 column)
    for c in (5.60, 6.35, 7.10):                   # west wall: column of 3 pairs (U18 right wall), north of the well
        for yc in (1.30, 1.85): prints.append(('W', c, yc, 0.44, 0.60))
    for c in (5.60, 6.30):                         # east wall north of the doors (U18 left wall)
        prints.append(('E', c, 1.55, 0.50, 0.70))
    walls = {'N': Wall(0.0, W_GV0, '-v'), 'S': Wall(0.0, W_GS, '+v'), 'W': Wall(W_U0, 0.0, '-u'), 'E': Wall(W_GU1, 0.0, '+u')}
    fr, mt, fig = Acc(), Acc(), Acc()
    for i, (side, c, yc, pw, ph) in enumerate(prints):
        wl = walls[side]
        x = wl.x_of(c, wl.fv) if side in 'NS' else wl.x_of(wl.fu, c)
        y = YL + yc
        wl.quad(fr, x - pw / 2, x + pw / 2, y - ph / 2, y + ph / 2, 0.0, 0.03)
        wl.seg(mt, x - pw / 2 + 0.045, y, x + pw / 2 - 0.045, y, ph - 0.09, 0.034)
        fl = (pw if pw > ph else ph) * 0.45        # the figure: a long thin fish / eel body (alternating), a dark ink sliver
        if pw > ph:
            wl.seg(fig, x - fl / 2, y - 0.01 * (i % 3), x + fl / 2, y + 0.02 * ((i % 2) * 2 - 1), 0.035 + 0.02 * (i % 2), 0.036)
        else:
            wl.seg(fig, x - 0.02, y - fl / 2, x + 0.02, y + fl / 2, 0.04, 0.036)
    flush(fr, 'STR_W_print_frames', blk)
    flush(mt, 'STR_W_print_mats', M['floor_marble'])
    flush(fig, 'STR_W_print_figures', M['door_wood'])
    box('STR_W_alarm', red, W_U0, W_U0 + 0.06, YL + 1.95, YL + 2.20, 5.10, 5.30)   # fire-alarm pull + horn (U18 right wall)

    # ---- black double doors held open into the gallery (U18), black frame
    d0, d1 = W_DOOR
    box('STR_W_door_jambN', blk, W_GU1 - 0.015, W_GU1 + T + 0.015, YL, YL + W_DOOR_H + 0.06, d0 - 0.06, d0)
    box('STR_W_door_jambS', blk, W_GU1 - 0.015, W_GU1 + T + 0.015, YL, YL + W_DOOR_H + 0.06, d1, d1 + 0.06)
    box('STR_W_door_head', blk, W_GU1 - 0.015, W_GU1 + T + 0.015, YL + W_DOOR_H, YL + W_DOOR_H + 0.06, d0, d1)
    lw = (d1 - d0) / 2 - 0.01
    for nm, (va, vb) in (('N', (d0 + 0.005, d0 + 0.05)), ('S', (d1 - 0.05, d1 - 0.005))):
        box(f'STR_W_door_leaf{nm}', blk, W_GU1 - lw, W_GU1, YL + 0.01, YL + W_DOOR_H - 0.01, va, vb)
        box(f'STR_W_door_lite{nm}', M['glass'], W_GU1 - lw + 0.15, W_GU1 - 0.15, YL + 1.05, YL + 1.95, va - 0.003, vb + 0.003)
        G.pcol(f'COL_STR_W_door_leaf{nm}', W_GU1 - lw, W_GU1, va - 0.005, vb + 0.005, YL, YL + W_DOOR_H)

    # ---- helpers (ramps end half a going past the first / last riser -> flush with both landings)
    G.pwalk('WALK_STR_W_B', W_U0, W_AU1, W_B_V + GOING / 2 - HO, W_OPEN_V + 0.10, YB)
    G.pstair('STAIR_STR_W_low', W_AU0, W_AU1, W_HV - GOING / 2, W_B_V + GOING / 2, YB, YH, up='-v')
    G.pwalk('WALK_STR_W_half', W_U0, W_AU1, W_HN, W_HV + HO, YH)
    G.pstair('STAIR_STR_W_up', W_U0, W_BU1, W_HV - GOING / 2, W_TV + GOING / 2, YH, YL, up='+v')
    G.pwalk('WALK_STR_W_top', W_U0, W_AU1, W_TV - HO, W_TS, YL)
    G.pwalk('WALK_STR_W_walkway', W_SP[0], W_AU1, W_GS - HO, W_TV + HO, YL)
    G.pwalk('WALK_STR_W_gallery', W_U0, W_GU1, W_GV0, W_HN + HO, YL)
    G.pwalk('WALK_STR_W_galleryA', W_SP[0], W_GU1, W_HN - HO, W_GS + HO, YL)
    G.pwalk('WALK_STR_W_door', W_GU1 - 0.05, W_GU1 + T + 0.05, d0, d1, YL)
    G.pcol('COL_STR_W_wallW', W_WU0, W_U0, VN, W_OPEN_V, YB - 0.1, W_CEIL)
    G.pcol('COL_STR_W_wallW_s', W_WU0, W_U0, W_OPEN_V, W_TS + T, YG, W_CEIL)
    G.pcol('COL_STR_W_wallS', W_WU0, W_RED[1], W_TS, W_TS + T, YG, W_CEIL)
    G.pcol('COL_STR_W_red_a', W_RED[0], W_RED[1], W_HN - T, W_GS, YB - 0.1, YL - 0.2)      # under the gallery floor only
    G.pcol('COL_STR_W_red_b', W_RED[0], W_RED[1], W_GS, W_OPEN_V, YB - 0.1, W_CEIL)
    G.pcol('COL_STR_W_red_s', W_RED[0], W_RED[1], W_OPEN_V, W_TS + T, YG, W_CEIL)
    G.pcol('COL_STR_W_endwall', W_U0, W_RED[0], W_HN - T, W_HN, YB - 0.1, YL - 0.2)
    G.pcol('COL_STR_W_parapet_N', W_U0, W_SP[1], W_HN - 0.12, W_HN, YL - 0.2, PH)           # half-landing heads (1.28) pass
    G.pcol('COL_STR_W_parapet_well', W_SP[0], W_SP[1], W_HN, W_HV, YL - 0.2, PH)
    G.pcol('COL_STR_W_spine', W_SP[0], W_SP[1], W_HV, W_B_V, YB - 0.1, PH)
    G.pcol('COL_STR_W_spine_hi', W_SP[0], W_SP[1], W_B_V, W_TV, YLOW - 0.1, PH)            # B-landing heads (-0.34) pass
    # under the upper flight in band B, north of the B landing: blocks B-landing walkers (knee -1.84), its top stays under the
    # knee of an upper-flight walker over it (feet >= pitch_up(9.6) = +0.07)
    G.pcol('COL_STR_W_understair', W_U0, W_BU1, 9.60, W_B_V, YB - 0.1, YB + 1.50)
    G.pcol('COL_STR_W_wallN_gal', W_WU0, W_GU1 + T, VN, W_GV0, YB - 0.1, W_CEIL)
    G.pcol('COL_STR_W_wallE_gal_a', W_GU1, W_GU1 + T, VN, d0, YB - 0.1, W_CEIL)
    G.pcol('COL_STR_W_wallE_gal_b', W_GU1, W_GU1 + T, d1, W_GS + T, YB - 0.1, W_CEIL)
    G.pcol('COL_STR_W_wallE_gal_under', W_GU1, W_GU1 + T, d0, d1, YB - 0.1, YL - 0.35)
    G.pcol('COL_STR_W_wallS_gal', W_RED[1], W_GU1 + T, W_GS, W_GS + T, YB - 0.1, W_CEIL)


def headroom_check(G, YB, YL, RISE):
    """r6.8 E3 gate on the BUILT scene (all zones present in a full build): from every WALK_STR_ / STAIR_STR_ helper (landings
    and pitch lines), inset 0.15 m, cast rays straight up and take the first downward-facing visible face. Samples that start
    inside a solid (first hit faces up, e.g. a riser block or a wall the helper runs under) are skipped. Prints the minimum
    per helper and PASS / FAIL against HEADROOM_MIN; returns the overall minimum."""
    import bpy
    from mathutils import Vector
    dg = bpy.context.evaluated_depsgraph_get()
    sc = bpy.context.scene
    helpers = [o for o in bpy.data.objects if o.type == 'MESH' and o.name.startswith(('WALK_STR_', 'STAIR_STR_'))]
    # rays pass through helpers and through the handrails / lattice (beside the flight at rail height, not overhead)
    hidden = {o.name for o in bpy.data.objects if o.name.startswith(('COL_', 'WALK_', 'STAIR_'))
              or o.name in ('STR_E_rails', 'STR_E_lattice', 'STR_W_rails')}
    worst = 1e9
    for o in sorted(helpers, key=lambda o: o.name):
        vs = [v.co for v in o.data.vertices]
        lo = Vector([min(v[i] for v in vs) for i in range(3)]); hi = Vector([max(v[i] for v in vs) for i in range(3)])
        best, n_ok, n_in = 1e9, 0, 0
        for i in range(7):
            for k in range(7):
                lx = lo.x + 0.15 + (hi.x - lo.x - 0.30) * i / 6 if hi.x - lo.x > 0.4 else (lo.x + hi.x) / 2
                ly = lo.y + 0.15 + (hi.y - lo.y - 0.30) * k / 6 if hi.y - lo.y > 0.4 else (lo.y + hi.y) / 2
                if o.name.startswith('STAIR_'):           # ramp rises along local +X from lo.z to hi.z
                    lz = lo.z + (hi.z - lo.z) * (lx - lo.x) / max(hi.x - lo.x, 1e-6)
                else:
                    lz = hi.z
                p = o.matrix_world @ Vector((lx, ly, lz))
                # ramps: start 0.30 over the pitch line (tread tops / nosing bands are <= rise/2 + 3 mm above it)
                org = p + Vector((0, 0, 0.30 if o.name.startswith('STAIR_') else 0.01)); d = 0.01
                for _ in range(12):
                    hit, loc, nrm, idx, ob, mx = sc.ray_cast(dg, org, Vector((0, 0, 1)))
                    if not hit: d = None; break
                    if ob.name in hidden:
                        org = loc + Vector((0, 0, 1e-4)); continue
                    d = loc.z - p.z
                    if nrm.z > 0: d = -1.0                # started inside a solid
                    break
                if d is None: continue
                if d < 0: n_in += 1; continue
                n_ok += 1; best = min(best, d)
        worst = min(worst, best)
        print(f'[stairs] headroom {o.name:26s} min {best:6.3f} m over {n_ok} samples ({n_in} inside solids skipped) '
              f'{"OK" if best >= HEADROOM_MIN else "FAIL"}')
    print(f'[stairs] r6.8 E3 headroom gate (>= {HEADROOM_MIN}): min {worst:.3f} -> {"PASS" if worst >= HEADROOM_MIN else "FAIL"}')
    return worst
