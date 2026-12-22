"""Ell Hall r3 zone STAIRS. Owner: stairs specialist. Brief: research/interiors/ell-hall/zone-stairs.md; notes (positions,
method, confidence, interfaces): research/interiors/ell-hall/stairs-r3-notes.md.

The two stairs from the lobby level (L2 1.75) down to the Ground corridor / tunnel level (0.15), game-compressed to
9 risers x 0.178 (r3-brief section 4):
- EAST = Stair 1: U-turn, 5 + 4 risers around a half landing at 1.04, in a stair hall NORTH of the Ground corridor's east
  end (u 42.44-45.84). "1" landing at the west end of the north strip, entered from the elevator lobby (lobby zone)
  through a held-open black door with a teal frame (U8, U9); the lower flight runs in the south strip, open on its
  corridor side above a white half wall (U31); red end wall at the half landing with the "TU Northeastern Tunnels" and
  "EL Ell Hall" stair graphics, EXIT sign (U31, U32); turquoise X-lattice balustrade with an oak rail on the spine.
- WEST stair (Richards side): one straight flight of 9 rising north from "B" (black sign, U20) off the west vestibule of
  the Ground corridor to the PRINT GALLERY at 1.75 (grey walls, framed natural-history prints, track lights, dome light,
  black double doors held open onto the lobby zone's west passage, U18). Red east wall with the "EL" stair graphic and a
  window at the top right (U19, U20).
Why both stairs sit north of the Ground corridor: the game lobby is only 1.6 m above Ground, so no 1.75 floor can cross
the corridor band (v ~12.2-16.3); every 1.75 space (lobby, passage, elevator lobby, gallery) is north of it, and each
stair rises north from the corridor's north wall (notes section 2).
Replaces the r2 inferred stair cores of zone_corridors.py (core W/E, deleted there).
Frame: Ell plan (u, v) via G.pbox / G.pwalk / G.pcol / G.pstair; sloped parts through _mesh() (vertices through G.T).
Object names: STR_*, COL_STR_*, WALK_STR_*, STAIR_STR_*.
"""
import math

# ------------------------------------------------------------------ levels / flight
N_RISE = 9             # src: r3-brief section 4 (FINAL): 9 risers x 0.178 between Ground 0.15 and lobby 1.75
GOING = 0.28           # src: r3-brief section 4 (going 0.28)
T = 0.20               # partition (plan.json walls.partition)
EMB = 0.004            # graphics / plaques proud of the wall face
RAIL_H = 0.90          # handrail height above the nosing line (code-typical 0.86-0.97; U31/U32 rails ~ hip height) R
RAIL_R = 0.025         # oak handrail tube radius (U31/U32 ~50 mm round oak rail)

# ------------------------------------------------------------------ Ground corridor axis (shared with zone_ground/tunnel)
AX_U0, AX_V0, AX_U1, AX_V1 = 4.1, 13.97, 45.7, 14.63   # src: OSM footway layer -1 (r3-brief 3.2) S
GW = 3.40              # src: zone_tunnel.py GW (U29 solve, 3.4 +- 0.3) M -> corridor north face = axis - GW/2


def vax(u):
    return AX_V0 + (u - AX_U0) * (AX_V1 - AX_V0) / (AX_U1 - AX_U0)


# ------------------------------------------------------------------ EAST = Stair 1 (Ell plan)
E_WU0, E_U0 = 42.24, 42.44   # src: west wall = the r2 corridor_e end plane u 42.24 (plan.json corridor_e) -- the
                             # hall starts where the foyer-level corridor E ends (its closed Eend door stays) L
E_U1, E_WU1 = 45.84, 46.04   # src: Ell east face inner 46.04 (46.44 - plan.json exterior_inner_offset 0.4) S
E_WV0, E_V0 = 9.75, 9.95     # src: north wall = south wall of the elevator lobby (lobby zone; U9: black stair door in
                             # the elevator lobby's right-hand wall) -- 3.5 m half-landing + flights fit; L
E_WV1 = round(vax((E_U0 + E_U1) / 2) - GW / 2, 2)   # corridor north face at the hall centre (12.90) M
E_V1 = E_WV1 - T             # hall interior south line (12.70)
E_SPINE = (11.25, 11.37)     # spine wall between the flights (12 cm; the real well is ~15 cm, U8/U32) R
E_LAND_U = E_U1 - 1.20       # half landing u 44.64..45.84 (1.2 deep = flight width; U31 person at the landing) R
E_LOW_N, E_UP_N = 5, 4       # src: r3-brief section 4 (5 + 4 risers, keeps the U31/U32 two-flight look)
E_DOOR = (42.64, 43.64)      # src: U8/U9 single black leaf (0.9 m) + teal frame, at the "1" landing's west end L
E_DOOR_H = 2.20              # src: U9 (door head ~ elevator head ~2.1-2.2) R
E_CEIL = 4.45                # src: U8 (tile ceiling ~2.7 m above the "1" landing) R; under nothing (core E removed)
E_GRND_CEIL = 2.45           # src: plan.json ground_ceiling_max (the corridor ceiling the bulkhead starts from)

# ------------------------------------------------------------------ WEST stair + print gallery (Ell plan)
W_WU0, W_U0 = 0.40, 0.60     # src: Ell west face inner 0.40 (plan.json exterior_inner_offset) S; wall 0.4..0.6
W_SU1 = 2.00                 # flight u 0.60..2.00 (1.40 wide; U20: ~1.3-1.4 m between the rails) R
W_GU1 = 4.60                 # gallery east wall inner face (U18: room ~4 m across, 3 prints + gaps per wall) R
W_OPEN_V = round(vax(1.3) - GW / 2, 2)   # corridor / west vestibule north face at u 1.3 (12.20) M
W_B_V = 11.25                # first riser: B landing 0.95 deep (U20: ~1 m of floor before the first riser) R
W_TOP_V = round(W_B_V - (N_RISE - 1) * GOING, 2)   # last riser = gallery edge (9.01)
W_GV0 = 4.95                 # gallery north wall inner face: 4.06 m deep (U18 ~ square room) R
W_DOOR = (6.80, 8.40)        # src: U18 black double doors (2 x 0.8) in the east wall near the SE corner, held open L;
                             # centred on the expected west passage band (lobby zone; U17 passage ~2.5-3 m wide)
W_DOOR_H = 2.20              # src: U18 (door head well below the ceiling) R
W_CEIL = 4.65                # src: U18 (ceiling ~2.9 m above the gallery floor, door head 2.2) R
W_LOW_CEIL = 2.60            # src: U20 (low tile ceiling + lit panel over the B landing, then a bulkhead up) R
W_WIN = ((9.45, 10.15), (2.35, 3.45))   # src: U20 window at the top right of the flight (v, y) L -- see notes 2.2
W_GRND_CEIL = 2.40           # src: zone_tunnel.py CI (ceiling of the west vestibule / junction)

# ------------------------------------------------------------------ local materials (lead: merge into materials.py)
LOCAL_MATS = {
    # name         hex        rough metal emissive alpha   source
    'st_teal':   ('#5f9ea3', 0.45, 0.2, None, 1.0),   # U32 lattice bars raw #57868b / #4f7979, U8 newel #60969c (lit) -> lit greyish turquoise; also the stair-door frame (U8 #576a71 shaded)
    'st_grey':   ('#bdbab2', 0.85, 0.0, None, 1.0),   # U18 gallery walls raw #968d7d / #7a7262 (warm track light, shade) -> light neutral grey, clearly greyer than 'plaster'
}


def mats(bk, M):
    out = dict(M)
    for k, (h, r, m, e, a) in LOCAL_MATS.items():
        out[k] = bk.mat('ell_' + k, h, rough=r, metal=m, emissive=e, alpha=a)
    for k, fb in (('red_paint', 'carpet'), ('tunnel_carpet', 'dark_marble')):
        out.setdefault(k, M[fb])
    return out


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
    M = mats(bk, M)
    YB, YL = G.level('ground'), G.level('L2')
    RISE = (YL - YB) / N_RISE
    tris = [0]

    def box(name, mat, u0, u1, y0, y1, v0, v1):
        """plan box as a prism on the 4 T-mapped corners: exact under the bilinear frame, so wall faces and the
        graphics drawn on them (also through T) stay parallel (G.pbox's rectangle drifts ~1 cm/m from T here)"""
        tris[0] += 12
        u0, u1, v0, v1 = min(u0, u1), max(u0, u1), min(v0, v1), max(v0, v1)
        return G.pprism(name, mat, [(u0, v0), (u1, v0), (u1, v1), (u0, v1)], y0, y1)

    def flush(acc, name, mat):
        tris[0] += acc.flush(G, name, mat)

    build_east(G, M, box, flush, YB, YL, RISE)
    build_west(G, M, box, flush, YB, YL, RISE)
    print(f'[stairs] east: lower ramp {E_LAND_U - E_LOW_N * GOING - GOING / 2:.2f}..{E_LAND_U + GOING / 2:.2f}, '
          f'half landing y {YB + E_LOW_N * RISE:.3f}, corridor face v {E_WV1}; west: B line v {W_OPEN_V}, '
          f'top riser v {W_TOP_V}; rise {RISE:.4f} going {GOING} ({math.degrees(math.atan2(RISE, GOING)):.1f} deg); '
          f'~visible tris {tris[0]}')
    return []


def build_east(G, M, box, flush, YB, YL, RISE):
    YH = YB + E_LOW_N * RISE                       # half landing 1.039
    u_low = [E_LAND_U - GOING * (E_LOW_N - k) for k in range(E_LOW_N)]      # lower risers (west -> east) 43.52..44.64
    u_up = [E_LAND_U - GOING * j for j in range(E_UP_N)]                    # upper risers (east -> west) 44.64..43.80
    UB1 = u_low[0]                                 # B landing east edge = first riser 43.52
    U1L = u_up[-1]                                 # "1" landing east edge = top riser 43.80
    vn0, vn1 = E_V0, E_SPINE[0]                    # north strip (upper flight, "1" landing)
    vs0, vs1 = E_SPINE[1], E_V1                    # south strip (lower flight, B landing)
    car, pl, red, teal, oak = M['tunnel_carpet'], M['plaster'], M['red_paint'], M['st_teal'], M['door_wood']

    # ---- floors, treads (solid boxes down to the Ground floor), landings
    box('STR_E_floorB', car, E_U0, UB1, YB - 0.10, YB, vs0, E_V1)
    box('STR_E_threshB', M['dark_marble'], E_U0, UB1, YB - 0.10, YB + 0.006, E_V1, E_WV1 + 0.05)   # lip over ground's floor edge
    for k in range(E_LOW_N - 1):
        box(f'STR_E_low_{k + 1}', car, u_low[k], u_low[k + 1], YB - 0.10, YB + (k + 1) * RISE, vs0, vs1)
    box('STR_E_half', car, E_LAND_U, E_U1, YB - 0.10, YH, E_V0, E_V1)
    for j in range(E_UP_N - 1):
        box(f'STR_E_up_{j + 1}', car, u_up[j + 1], u_up[j], YB - 0.10, YH + (j + 1) * RISE, vn0, vn1)
    box('STR_E_land1', car, E_U0, U1L, YB - 0.10, YL, vn0, vn1)
    # light nosing bands (U31/U20: lighter carpet edge on every tread) -- one mesh
    nz = Acc()
    for k in range(E_LOW_N):
        _nosing(nz, 'u', u_low[k], +1, YB + (k + 1) * RISE, vs0, vs1)
    for j in range(E_UP_N):
        _nosing(nz, 'u', u_up[j], -1, YH + (j + 1) * RISE, vn0, vn1)
    flush(nz, 'STR_E_nosing', M['step_marble'])

    # ---- walls
    box('STR_E_wallW', pl, E_WU0, E_U0, YB - 0.10, E_CEIL, E_WV0, E_V1 + 0.10)     # meets the r2 Eend wall (v >= 12.80)
    box('STR_E_wallW_s', pl, E_WU0, E_U0, YB - 0.10, 2.55, E_V1 + 0.10, E_WV1)    # below the r2 Eend wall (y >= 2.565)
    box('STR_E_wallE', red, E_U1, E_WU1, YB - 0.10, E_CEIL, E_WV0, E_WV1)
    # north wall with the "1" door opening; red over the half landing (U32: red both sides at the landing)
    box('STR_E_wallN_a', pl, E_WU0, E_DOOR[0], YB - 0.10, E_CEIL, E_WV0, E_V0)
    box('STR_E_wallN_b', pl, E_DOOR[1], E_LAND_U, YB - 0.10, E_CEIL, E_WV0, E_V0)
    box('STR_E_wallN_c', red, E_LAND_U, E_U1, YB - 0.10, E_CEIL, E_WV0, E_V0)
    box('STR_E_wallN_lintel', pl, E_DOOR[0], E_DOOR[1], YL + E_DOOR_H, E_CEIL, E_WV0, E_V0)
    box('STR_E_wallN_under', pl, E_DOOR[0], E_DOOR[1], YB - 0.10, YL - 0.01, E_WV0, E_V0)
    # corridor side: bulkhead above the open side, white half wall + newel along the lower flight / half landing
    box('STR_E_bulk', pl, E_U0, E_U1, E_GRND_CEIL, E_CEIL, E_V1, E_WV1)
    acc = Acc()
    nose = lambda u: YB + (u - (UB1 - GOING / 2)) / GOING * RISE           # nosing/pitch line of the lower flight
    _slab_uy(acc, [(UB1, YB - 0.10), (E_U1, YB - 0.10), (E_U1, YH + RAIL_H + 0.05), (E_LAND_U, YH + RAIL_H + 0.05),
                   (UB1 + 0.12, nose(UB1 + 0.12) + RAIL_H + 0.05), (UB1 + 0.12, YB + 1.15), (UB1, YB + 1.15)], E_V1, E_WV1)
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

    # ---- ceiling (tile), shadow cap, lights
    box('STR_E_ceiling', M['ceiling'], E_U0, E_U1, E_CEIL - 0.05, E_CEIL, E_V0, E_V1)
    box('STR_E_ceiling_cap', M['ceiling'], E_WU0 - 0.2, E_WU1 + 0.2, E_CEIL + 0.6, E_CEIL + 0.9, E_WV0 - 0.2, E_WV1 + 0.2)
    box('STR_E_light_1', M['downlight'], 42.9, 43.5, E_CEIL - 0.07, E_CEIL - 0.05, 10.3, 10.9)
    box('STR_E_light_B', M['downlight'], 43.0, 44.2, E_CEIL - 0.07, E_CEIL - 0.05, 11.85, 12.15)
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
    # signs: "1" (maroon plaque, U8) on the north wall at the landing; "STAIR 1 . B" (silver, U31) on the spine at B
    wn = Wall(0.0, E_V0, '-v')           # viewer looks north; right = +u
    wn.quad(g, wn.x_of(44.15, E_V0) - 0.11, wn.x_of(44.15, E_V0) + 0.11, YL + 1.40, YL + 1.70, 0.0, 0.012)
    flush(g, 'STR_E_sign1', red)
    wn.text(g, '1', wn.x_of(44.15, E_V0), YL + 1.55, 0.14, z=0.016)
    ws = Wall(0.0, E_SPINE[1], '-v')     # spine south face (viewer at B looks north)
    ws.text(g, 'B', ws.x_of(43.05, 0.0), YB + 1.52, 0.11, z=0.016)
    flush(g, 'STR_E_signtext', M['ceiling'])
    ws.quad(g, ws.x_of(43.05, 0.0) - 0.12, ws.x_of(43.05, 0.0) + 0.12, YB + 1.30, YB + 1.70, 0.0, 0.012)
    flush(g, 'STR_E_signB', M['step_marble'])
    ws.text(g, 'STAIR 1', ws.x_of(43.05, 0.0), YB + 1.64, 0.03, z=0.016)
    flush(g, 'STR_E_signBtxt', M['dark_marble'])

    # ---- the "1" door: teal frame, black leaf held open into the hall (U8)
    d0, d1 = E_DOOR
    box('STR_E_door_jambW', teal, d0 - 0.06, d0, YL, YL + E_DOOR_H + 0.06, E_WV0 - 0.015, E_V0 + 0.015)
    box('STR_E_door_jambE', teal, d1, d1 + 0.06, YL, YL + E_DOOR_H + 0.06, E_WV0 - 0.015, E_V0 + 0.015)
    box('STR_E_door_head', teal, d0, d1, YL + E_DOOR_H, YL + E_DOOR_H + 0.06, E_WV0 - 0.015, E_V0 + 0.015)
    lw = d1 - d0 - 0.04
    box('STR_E_door_leaf', M['dark_marble'], d0 + 0.005, d0 + 0.05, YL + 0.01, YL + E_DOOR_H - 0.01, E_V0 + 0.02, E_V0 + 0.02 + lw)
    box('STR_E_door_lite', M['glass'], d0 - 0.001, d0 + 0.056, YL + 1.0, YL + 1.95, E_V0 + 0.20, E_V0 + 0.55)
    G.pcol('COL_STR_E_door_leaf', d0, d0 + 0.06, E_V0 + 0.02, E_V0 + 0.02 + lw, YL, YL + E_DOOR_H)

    # ---- helpers: walkables, ramps (ramp ends half a going past the first/last riser -> flush with both landings)
    G.pwalk('WALK_STR_E_B', E_U0, UB1 - GOING / 2, vs0, E_WV1 + 0.05, YB)
    G.pstair('STAIR_STR_E_low', UB1 - GOING / 2, E_LAND_U + GOING / 2, vs0, vs1, YB, YH, up='+u')
    G.pwalk('WALK_STR_E_half', E_LAND_U, E_U1, E_V0, E_V1, YH)
    G.pstair('STAIR_STR_E_up', U1L - GOING / 2, E_LAND_U + GOING / 2, vn0, vn1, YH, YL, up='-u')
    G.pwalk('WALK_STR_E_1', E_U0, U1L - GOING / 2 + 0.02, E_WV0 - 0.05, vn1, YL)
    G.pcol('COL_STR_E_wallW', E_WU0, E_U0, E_WV0, E_WV1, YB - 0.1, E_CEIL)
    G.pcol('COL_STR_E_wallE', E_U1, E_WU1, E_WV0, E_WV1, YB - 0.1, E_CEIL)
    G.pcol('COL_STR_E_wallN_a', E_WU0, d0, E_WV0, E_V0, YB - 0.1, E_CEIL)
    G.pcol('COL_STR_E_wallN_b', d1, E_WU1, E_WV0, E_V0, YB - 0.1, E_CEIL)
    G.pcol('COL_STR_E_wallN_under', d0, d1, E_WV0, E_V0, YB - 0.1, YL - 0.35)   # top below the passage feet + 0.3
    G.pcol('COL_STR_E_spine', E_U0, E_LAND_U, E_SPINE[0], E_SPINE[1], YB - 0.1, YL + RAIL_H + 0.05)
    G.pcol('COL_STR_E_halfwall', UB1, E_U1, E_V1, E_WV1, YB - 0.1, E_GRND_CEIL)


def build_west(G, M, box, flush, YB, YL, RISE):
    v_r = [W_B_V - GOING * k for k in range(N_RISE)]          # risers (south -> north) 11.25 .. 9.01
    car, pl, red, grey, oak, blk = M['tunnel_carpet'], M['plaster'], M['red_paint'], M['st_grey'], M['door_wood'], M['dark_marble']
    VN = W_GV0 - T                                             # gallery north wall outer face

    # ---- B landing, flight, gallery floor block
    box('STR_W_floorB', M['corridor_floor'], W_U0, W_SU1, YB - 0.10, YB, W_B_V, W_OPEN_V)
    box('STR_W_threshB', blk, W_U0, W_SU1, YB - 0.10, YB + 0.006, W_OPEN_V - 0.05, W_OPEN_V + 0.05)
    for k in range(N_RISE - 1):
        box(f'STR_W_step_{k + 1}', car, W_U0, W_SU1, YB - 0.10, YB + (k + 1) * RISE, v_r[k + 1], v_r[k])
    box('STR_W_gallery_floor', car, W_U0, W_GU1, YB - 0.10, YL, W_GV0, W_TOP_V)
    nz = Acc()
    for k in range(N_RISE):
        _nosing(nz, 'v', v_r[k], -1, YB + (k + 1) * RISE, W_U0, W_SU1)
    flush(nz, 'STR_W_nosing', M['step_marble'])

    # ---- walls: stair hall (white west wall with the B sign, red east wall), gallery (grey)
    box('STR_W_wallW_stair', pl, W_WU0, W_U0, YB - 0.10, W_CEIL, W_TOP_V, W_OPEN_V)
    box('STR_W_wallW_gal', grey, W_WU0, W_U0, YL - 0.02, W_CEIL, VN, W_TOP_V)
    (wv0, wv1), (wy0, wy1) = W_WIN
    box('STR_W_wallE_stair_a', red, W_SU1, W_SU1 + T, YB - 0.10, W_CEIL, W_TOP_V + T, wv0)
    box('STR_W_wallE_stair_b', red, W_SU1, W_SU1 + T, YB - 0.10, W_CEIL, wv1, W_OPEN_V)
    box('STR_W_wallE_stair_c', red, W_SU1, W_SU1 + T, YB - 0.10, wy0, wv0, wv1)
    box('STR_W_wallE_stair_d', red, W_SU1, W_SU1 + T, wy1, W_CEIL, wv0, wv1)
    box('STR_W_wallS_gal', grey, W_SU1, W_GU1 + T, YB - 0.10, W_CEIL, W_TOP_V, W_TOP_V + T)
    box('STR_W_wallN_gal', grey, W_WU0, W_GU1 + T, YL - 0.02, W_CEIL, VN, W_GV0)
    box('STR_W_wallE_gal_a', grey, W_GU1, W_GU1 + T, YL - 0.02, W_CEIL, W_GV0, W_DOOR[0])
    box('STR_W_wallE_gal_b', grey, W_GU1, W_GU1 + T, YL - 0.02, W_CEIL, W_DOOR[1], W_TOP_V)
    box('STR_W_wallE_gal_lintel', grey, W_GU1, W_GU1 + T, YL + W_DOOR_H, W_CEIL, W_DOOR[0], W_DOOR[1])
    # skirting (U18: black base on the grey walls; U20: none on the stair)
    for nm, a in (('N', (W_U0, W_GU1, W_GV0, W_GV0 + 0.012)), ('W', (W_U0, W_U0 + 0.012, W_GV0, W_TOP_V)),
                  ('Ea', (W_GU1 - 0.012, W_GU1, W_GV0, W_DOOR[0])), ('Eb', (W_GU1 - 0.012, W_GU1, W_DOOR[1], W_TOP_V)),
                  ('S', (W_SU1, W_GU1, W_TOP_V - 0.012, W_TOP_V))):
        box(f'STR_W_skirt_{nm}', blk, a[0], a[1], YL, YL + 0.10, a[2], a[3])

    # ---- ceilings: low tile ceiling over B + bulkhead, high ceiling over the flight + gallery, caps, lights
    box('STR_W_ceil_low', M['ceiling'], W_U0, W_SU1, W_LOW_CEIL - 0.04, W_LOW_CEIL, W_B_V, W_OPEN_V)
    box('STR_W_bulk_low', M['ceiling'], W_U0, W_SU1, W_LOW_CEIL - 0.04, W_CEIL, W_B_V - 0.05, W_B_V)
    box('STR_W_bulk_open', pl, W_U0, W_SU1, W_GRND_CEIL, W_LOW_CEIL + 0.10, W_OPEN_V - 0.05, W_OPEN_V + 0.15)
    box('STR_W_ceil', M['ceiling'], W_U0, W_GU1, W_CEIL - 0.05, W_CEIL, W_GV0, W_B_V)
    box('STR_W_ceil_cap', M['ceiling'], W_WU0 - 0.2, W_GU1 + 0.4, W_CEIL + 0.6, W_CEIL + 0.9, VN - 0.2, W_OPEN_V + 0.2)
    box('STR_W_light_B', M['downlight'], 1.0, 1.6, W_LOW_CEIL - 0.06, W_LOW_CEIL - 0.04, 11.55, 12.1)
    box('STR_W_light_flight', M['downlight'], 1.0, 1.6, W_CEIL - 0.07, W_CEIL - 0.05, 9.9, 10.5)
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

    # ---- window at the top right of the flight (U20): opening in the red wall, white deep reveal + sill, glass over a
    #      lit pane (in the compressed layout the wall backs onto unmodelled space: notes 2.2)
    box('STR_W_win_pane', M['downlight'], W_SU1 + 0.14, W_SU1 + T, wy0, wy1, wv0, wv1)    # U20: bright daylight pane
    box('STR_W_win_bar', pl, W_SU1 + 0.12, W_SU1 + 0.14, (wy0 + wy1) / 2 - 0.02, (wy0 + wy1) / 2 + 0.02, wv0, wv1)
    for nm, a in (('t', (wy1 - 0.02, wy1, wv0, wv1)), ('l', (wy0, wy1, wv0, wv0 + 0.02)), ('r', (wy0, wy1, wv1 - 0.02, wv1))):
        box(f'STR_W_win_{nm}', pl, W_SU1 - 0.005, W_SU1 + 0.16, a[0], a[1], a[2], a[3])
    box('STR_W_win_sill', pl, W_SU1 - 0.06, W_SU1 + 0.16, wy0 - 0.04, wy0 + 0.01, wv0 - 0.06, wv1 + 0.06)

    # ---- oak handrails on both walls along the flight (U19, U20)
    pitch = lambda v: YB + (W_B_V + GOING / 2 - v) / GOING * RISE
    for u in (W_U0 + 0.07, W_SU1 - 0.07):
        acc.poly([(u, YB + RAIL_H, W_B_V + 0.30), (u, pitch(W_B_V) + RAIL_H, W_B_V), (u, pitch(W_TOP_V) + RAIL_H, W_TOP_V),
                  (u, YL + RAIL_H, W_TOP_V - 0.30)], RAIL_R)
    flush(acc, 'STR_W_rails', oak)

    # ---- red wall graphic (U19: big "EL" roundel + stair outline climbing to the left + arrow up the stair)
    w = Wall(W_SU1, 0.0, '+u')           # viewer looks east at the red wall; right = +v (south, down the stair)
    g = Acc()
    xe, ye = w.x_of(W_SU1, 11.00), 2.35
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
    for c in (1.55, 2.6, 3.65):                    # north wall (seen at the top of the stair, U19): 2 rows x 3
        for yc in (1.30, 1.85): prints.append(('N', c, yc, 0.62, 0.44))
    for c in (2.95, 3.95):                         # south wall (far wall in U18): 2 x 2
        for yc in (1.30, 1.85): prints.append(('S', c, yc, 0.62, 0.44))
    for c in (5.75, 6.65, 7.55):                   # west wall: column of 3 pairs (U18 right wall)
        for yc in (1.30, 1.85): prints.append(('W', c, yc, 0.44, 0.60))
    for c in (5.60, 6.30):                         # east wall north of the doors (U18 left wall)
        prints.append(('E', c, 1.55, 0.50, 0.70))
    walls = {'N': Wall(0.0, W_GV0, '-v'), 'S': Wall(0.0, W_TOP_V, '+v'), 'W': Wall(W_U0, 0.0, '-u'), 'E': Wall(W_GU1, 0.0, '+u')}
    fr, mt, fig = Acc(), Acc(), Acc()
    for i, (side, c, yc, pw, ph) in enumerate(prints):
        wl = walls[side]
        x = wl.x_of(c, wl.fv) if side in 'NS' else wl.x_of(wl.fu, c)
        y = YL + yc
        wl.quad(fr, x - pw / 2, x + pw / 2, y - ph / 2, y + ph / 2, 0.0, 0.03)
        wl.seg(mt, x - pw / 2 + 0.045, y, x + pw / 2 - 0.045, y, ph - 0.09, 0.034)
        # the figure: a long thin fish / eel body (alternating), a dark ink sliver
        fl = (pw if pw > ph else ph) * 0.45
        if pw > ph:
            wl.seg(fig, x - fl / 2, y - 0.01 * (i % 3), x + fl / 2, y + 0.02 * ((i % 2) * 2 - 1), 0.035 + 0.02 * (i % 2), 0.036)
        else:
            wl.seg(fig, x - 0.02, y - fl / 2, x + 0.02, y + fl / 2, 0.04, 0.036)
    flush(fr, 'STR_W_print_frames', blk)
    flush(mt, 'STR_W_print_mats', M['floor_marble'])
    flush(fig, 'STR_W_print_figures', M['door_wood'])
    # fire-alarm pull + horn on the west wall (U18 right)
    box('STR_W_alarm', red, W_U0, W_U0 + 0.06, YL + 1.95, YL + 2.20, 8.45, 8.65)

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

    # ---- helpers
    G.pwalk('WALK_STR_W_B', W_U0, W_SU1, W_B_V + GOING / 2, W_OPEN_V + 0.05, YB)
    G.pstair('STAIR_STR_W_flight', W_U0, W_SU1, W_TOP_V - GOING / 2, W_B_V + GOING / 2, YB, YL, up='-v')
    G.pwalk('WALK_STR_W_gallery', W_U0, W_GU1, W_GV0, W_TOP_V - GOING / 2 + 0.02, YL)
    G.pwalk('WALK_STR_W_door', W_GU1 - 0.05, W_GU1 + T + 0.05, d0, d1, YL)
    G.pcol('COL_STR_W_wallW', W_WU0, W_U0, VN, W_OPEN_V, YB - 0.1, W_CEIL)
    G.pcol('COL_STR_W_wallE_stair', W_SU1, W_SU1 + T, W_TOP_V, W_OPEN_V, YB - 0.1, W_CEIL)
    G.pcol('COL_STR_W_wallS_gal', W_SU1, W_GU1 + T, W_TOP_V, W_TOP_V + T, YB - 0.1, W_CEIL)
    G.pcol('COL_STR_W_wallN_gal', W_WU0, W_GU1 + T, VN, W_GV0, YB - 0.1, W_CEIL)
    G.pcol('COL_STR_W_wallE_gal_a', W_GU1, W_GU1 + T, VN, d0, YB - 0.1, W_CEIL)
    G.pcol('COL_STR_W_wallE_gal_b', W_GU1, W_GU1 + T, d1, W_TOP_V + T, YB - 0.1, W_CEIL)
    G.pcol('COL_STR_W_wallE_gal_under', W_GU1, W_GU1 + T, d0, d1, YB - 0.1, YL - 0.35)
