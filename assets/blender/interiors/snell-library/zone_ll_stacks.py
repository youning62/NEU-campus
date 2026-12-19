"""Zone LL_STACKS: Snell Library Lower Level stacks, Archives reading room and furniture (ll_stacks specialist, reviewed by the Snell lead).

Layout: research/interiors/snell-library/plan_ll_stacks.json (LL plan px of the official NEU map, mapped with G.w('LL', p)).
Rooms (classrooms, study rooms, Archives 002, 012) come from the ll_shell trace research/interiors/snell-library/plan_ll.json.
Every visible part is written into ONE mesh per material (LLS_<mat>), so the GLB carries no per-object overhead.
Quads are fine: the exported materials are double-sided and the game flat-shades from screen derivatives.
Furniture is checked against the colliders of the zones built earlier in the run (ll_shell) and against the stair-1 shaft
(G.holes('F1') + 0.3 m) and the elevator lobby; items that do not fit are dropped and logged.
Local item frame: x along the item, z = front (open / seated side), y up from G.Y['LL'].
Env: LLS_NOLIGHT=1 skips the ceiling fixtures (top-down checks).
"""
import json, math, os, random
import kit as K

FL = 'LL'
_HERE = os.path.dirname(os.path.abspath(__file__))
_RES = os.path.join(_HERE, '..', '..', '..', '..', 'research', 'interiors', 'snell-library')
STATS = {}

# periodical / book spine colours (photo snell-zoom: red, dark blue, green, yellow, black, cream, brown), weighted
SPINE = (['fab_orange'] * 5 + ['core'] * 4 + ['frame'] * 3 + ['fab_teal'] * 3 + ['plant'] * 2 + ['fab_yellow'] * 2
         + ['felt_mauve'] * 2 + ['wood'] + ['wood_lt'] + ['fab_grey'])
SHELF = 'desk_white'      # cream steel uprights / shelves (reads warm white in game light)


# ------------------------------------------------------------------ mesh buffers (one mesh per material)
class Buf:
    def __init__(self): self.v, self.f = [], []

    def quad(self, P):
        n = len(self.v); self.v += P; self.f.append((n, n + 1, n + 2, n + 3))

    def box(self, P, bottom=False, top=True):
        """P: 8 points, bottom ring then top ring, each ordered (x0,z0),(x1,z0),(x1,z1),(x0,z1)."""
        n = len(self.v); self.v += P
        fs = [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
        if top: fs.append((4, 5, 6, 7))
        if bottom: fs.append((0, 3, 2, 1))
        for f in fs: self.f.append(tuple(n + i for i in f))

    def tris(self):
        return 2 * len(self.f)


class Fr:
    """item frame: centre c (world x,z), unit local +x axis ex (world), local +z = ez, floor y0."""
    def __init__(self, c, ex, ez, y0):
        self.c, self.ex, self.ez, self.y0 = c, ex, ez, y0

    def P(self, lx, ly, lz):
        x = self.c[0] + lx * self.ex[0] + lz * self.ez[0]
        z = self.c[1] + lx * self.ex[1] + lz * self.ez[1]
        return (x, -z, self.y0 + ly)

    def W(self, lx, lz):
        return (self.c[0] + lx * self.ex[0] + lz * self.ez[0], self.c[1] + lx * self.ex[1] + lz * self.ez[1])

    def rot(self):
        return math.atan2(-self.ex[1], self.ex[0])


class Out:
    def __init__(self, M):
        self.b, self.M, self.ncol = {}, M, 0

    def _buf(self, m):
        return self.b.setdefault(m, Buf())

    def box(self, m, fr, x0, x1, y0, y1, z0, z1, bottom=False, top=True):
        cs = [(x0, z0), (x1, z0), (x1, z1), (x0, z1)]
        self._buf(m).box([fr.P(x, y, z) for y in (y0, y1) for x, z in cs], bottom=bottom, top=top)

    def front(self, m, fr, x0, x1, y0, y1, z):
        """vertical quad in the plane local z = const"""
        self._buf(m).quad([fr.P(x0, y0, z), fr.P(x1, y0, z), fr.P(x1, y1, z), fr.P(x0, y1, z)])

    def side(self, m, fr, z0, z1, y0, y1, x):
        """vertical quad in the plane local x = const"""
        self._buf(m).quad([fr.P(x, y0, z0), fr.P(x, y0, z1), fr.P(x, y1, z1), fr.P(x, y1, z0)])

    def flat(self, m, fr, x0, x1, z0, z1, y):
        self._buf(m).quad([fr.P(x0, y, z0), fr.P(x1, y, z0), fr.P(x1, y, z1), fr.P(x0, y, z1)])

    def col(self, fr, x0, x1, y0, y1, z0, z1, tag):
        wx, wz = fr.W((x0 + x1) / 2, (z0 + z1) / 2)
        hx, hz = (x1 - x0) / 2, (z1 - z0) / 2
        K.box('COL_' + K.uid('LLS_' + tag + '_'), None, wx - hx, wx + hx, fr.y0 + y0, fr.y0 + y1, wz - hz, wz + hz, rot_y=fr.rot())
        self.ncol += 1

    def flush(self):
        import bpy
        for m, b in self.b.items():
            if not b.f: continue
            me = bpy.data.meshes.new('LLS_' + m); me.from_pydata(b.v, [], b.f); me.update()
            o = bpy.data.objects.new('LLS_' + m, me); bpy.context.collection.objects.link(o)
            me.materials.append(self.M.get(m))

    def tris(self):
        return sum(b.tris() for b in self.b.values())


# ------------------------------------------------------------------ shelving
WIDTHS = {'detail': (0.025, 0.03, 0.035, 0.04, 0.05, 0.06, 0.07, 0.08),    # individual spines
          'medium': (0.08, 0.1, 0.12, 0.14, 0.17, 0.2),                       # runs of 2-5 same-colour volumes
          'coarse': (0.6, 0.75, 0.9, 1.05)}                             # colour blocks (2-4 per bay)
TOPQ = 1.0      # top quads only for books below this height (seen from eye level 1.6 m); higher books show their front only


def books(o, fr, rng, x0, x1, y0, top, zf, zb, mode, s):
    """Fill x0..x1 (local) of one shelf level standing on y0, below `top`, front plane near zf (s = face sign, zb = back plane).
    Front quad (+ top quad below TOPQ) per volume / block, varied heights and colours, a few gaps."""
    gap_max = top - y0 - 0.03
    ws = WIDTHS[mode]
    hmin = 0.17 if mode == 'detail' else 0.2
    x = x0
    while x < x1 - 0.02:
        w = rng.choice(ws)
        if x1 - (x + w) < min(ws) * 0.6: w = x1 - x
        if rng.random() < (0.04 if mode == 'detail' else 0.05):      # a gap (books out)
            x += min(w, 0.12); continue
        h = min(gap_max, rng.uniform(hmin, 0.27))
        m = rng.choice(SPINE)
        z = zf - s * rng.uniform(0.0, 0.025)
        e = 0.003 if mode == 'detail' else 0.006
        o.front(m, fr, x, x + w - e, y0, y0 + h, z)
        if y0 + h < TOPQ: o.flat(m, fr, x, x + w - e, z, zb, y0 + h)
        x += w


def shelving(o, fr, rng, L, D, H, levels, bay, faces, modes=None):
    """Steel shelving along local x (-L/2..L/2). faces: list of signs s (+1: books face +z). Double-faced: faces (+1, -1), spine at z=0,
    depth D overall. Single-faced: faces (+1,), back at z = -D/2 ... the shelf occupies z in [-D/2, D/2]."""
    double = len(faces) == 2
    nb = max(1, round(L / bay)); bw = L / nb
    dy = (H - 0.1 - 0.05) / levels           # level pitch (base plinth 0.1, cap 0.05)
    zs = 0.02                                 # half spine / back panel thickness
    zc = 0.0 if double else -D / 2 + zs      # spine centre
    # spine / back panel, plinth, cap, end panels
    o.box('fab_grey', fr, -L / 2, L / 2, 0.1, H - 0.05, zc - zs, zc + zs, top=False)
    zlo, zhi = (-D / 2, D / 2)
    o.box(SHELF, fr, -L / 2, L / 2, 0.0, 0.1, zlo, zhi, top=False)
    o.box(SHELF, fr, -L / 2 - 0.01, L / 2 + 0.01, H - 0.05, H, zlo - 0.01, zhi + 0.01, bottom=True)
    for ex in (-1, 1):
        xa, xb = sorted((ex * L / 2, ex * (L / 2 + 0.025)))
        o.box(SHELF, fr, xa, xb, 0.0, H - 0.05, zlo, zhi)
    for s in faces:
        zf = s * D / 2                       # face plane
        zb = zc + s * zs                     # back plane (spine face)
        for k in range(1, levels):           # boards: top quad + front lip
            y = 0.1 + k * dy
            o.flat(SHELF, fr, -L / 2, L / 2, zb, zf, y)
            o.front(SHELF, fr, -L / 2, L / 2, y - 0.03, y, zf)
        for j in range(1, nb):               # uprights between sections (front strip)
            x = -L / 2 + j * bw
            o.front(SHELF, fr, x - 0.015, x + 0.015, 0.1, H - 0.05, zf + s * 0.002)
        mode = (modes or {}).get(s, 'coarse')
        for k in range(levels):
            y = 0.1 + k * dy
            if mode == 'coarse':      # blocks run across the uprights (the 3 cm upright strips hide the joints)
                books(o, fr, rng, -L / 2 + 0.02, L / 2 - 0.02, y, y + dy, zf - s * 0.015, zb, mode, s)
            else:
                for j in range(nb):
                    books(o, fr, rng, -L / 2 + j * bw + 0.017, -L / 2 + (j + 1) * bw - 0.017, y, y + dy, zf - s * 0.015, zb, mode, s)


# ------------------------------------------------------------------ furniture prototypes
def slat_chair(o, fr, cx, cz, fx, fz, m='wood'):
    """wood chair whose sitter faces (fx, fz) (local axis-aligned unit): legs as two side frames, seat, slatted back (photo snell-zoom)."""
    bx, bz = cx - fx * 0.2, cz - fz * 0.2
    hw = 0.22
    o.box(m, fr, cx - hw, cx + hw, 0.42, 0.46, cz - hw, cz + hw, bottom=True)
    for sd in (-1, 1):       # side frames (front+back leg merged)
        if fx:
            o.box(m, fr, cx - hw, cx + hw, 0.0, 0.42, cz + sd * hw - 0.02, cz + sd * hw + 0.02, top=False)
        else:
            o.box(m, fr, cx + sd * hw - 0.02, cx + sd * hw + 0.02, 0.0, 0.42, cz - hw, cz + hw, top=False)
    if fx:
        o.box(m, fr, bx - 0.02, bx + 0.02, 0.46, 0.92, bz - hw, bz + hw)
    else:
        o.box(m, fr, bx - hw, bx + hw, 0.46, 0.92, bz - 0.02, bz + 0.02)


def task_chair(o, fr, cx, cz, fx, fz, m='frame'):
    bx, bz = cx - fx * 0.2, cz - fz * 0.2
    hw = 0.23
    o.box('frame', fr, cx - 0.04, cx + 0.04, 0.0, 0.4, cz - 0.04, cz + 0.04, top=False)
    o.box(m, fr, cx - hw, cx + hw, 0.4, 0.48, cz - hw, cz + hw, bottom=True)
    if fx:
        o.box(m, fr, bx - 0.03, bx + 0.03, 0.48, 0.9, bz - hw, bz + hw)
    else:
        o.box(m, fr, bx - hw, bx + hw, 0.48, 0.9, bz - 0.03, bz + 0.03)


def carrel(o, fr):
    """wood study carrel (photo snell-zoom): desk 0.9 x 0.6, back panel + side panels 1.3 m with a hutch shelf; back at local z = -0.3,
    chair at +z."""
    w, d = 0.45, 0.3
    o.box('wood', fr, -w, w, 0.0, 1.3, -d - 0.03, -d)                  # back panel
    for sx in (-1, 1):
        xa, xb = sorted((sx * w, sx * (w - 0.03)))
        o.box('wood', fr, xa, xb, 0.0, 1.3, -d, d)                     # side panels
    o.box('wood', fr, -w + 0.03, w - 0.03, 0.72, 0.76, -d, d, bottom=True)   # desk top
    o.box('wood', fr, -w + 0.03, w - 0.03, 1.08, 1.11, -d, -d + 0.3, bottom=True)   # hutch shelf
    o.front('wood', fr, -w + 0.03, w - 0.03, 0.4, 0.72, -d + 0.05)       # modesty panel
    slat_chair(o, fr, 0, d + 0.2, 0, -1)
    o.col(fr, -w, w, 0, 1.3, -d - 0.03, d, 'car')


# ------------------------------------------------------------------ helpers
def _unit(a, b):
    dx, dz = b[0] - a[0], b[1] - a[1]; L = math.hypot(dx, dz)
    return (dx / L, dz / L), L


def _px_dir(G, p, d):
    """world unit vector of image direction d at plan px p"""
    a = G.w(FL, p); b = G.w(FL, (p[0] + d[0] * 10, p[1] + d[1] * 10))
    return _unit(a, b)[0]


def _snap_dir(G, v):
    """snap a world direction to the closest of +-U / +-N (the ranges and walls are frame-aligned)"""
    best = None
    for ax in (G.U, G.N, (-G.U[0], -G.U[1]), (-G.N[0], -G.N[1])):
        d = ax[0] * v[0] + ax[1] * v[1]
        if best is None or d > best[0]: best = (d, ax)
    return best[1]


def _others(Gy):
    """world footprints (convex hulls) of the colliders of the zones built earlier in this run, overlapping LL heights"""
    import bpy, mathutils
    from shapely.geometry import Polygon
    bpy.context.view_layer.update()
    out = []
    for ob in bpy.data.objects:
        if not ob.name.startswith('COL_') or ob.name.startswith('COL_LLS') or ob.type != 'MESH': continue
        W = [ob.matrix_world @ mathutils.Vector(c) for c in ob.bound_box]
        zs = [v.z for v in W]
        if max(zs) < Gy + 0.1 or min(zs) > Gy + 1.8: continue
        hull = Polygon([(v.x, -v.y) for v in W]).convex_hull
        if hull.area > 1e-4: out.append(hull)
    return out


def _load(name):
    p = os.path.join(_RES, name)
    return json.load(open(p)) if os.path.exists(p) else None


# ------------------------------------------------------------------ build
def build(bk, G, M):
    from shapely.geometry import Polygon, LineString
    from shapely.ops import unary_union
    from shapely.strtree import STRtree
    plan = _load('plan_ll_stacks.json')
    shell = _load('plan_ll.json') or {}
    y0, yc = G.Y[FL], G.CEIL[FL]
    rng = random.Random(4207)
    o = Out(M)
    env = G.envelope(FL)
    shaft = unary_union(G.holes('F1')).buffer(0.3) if G.holes('F1') else None
    oth = _others(y0)
    tree = STRtree(oth) if oth else None

    def blocked(fp, pad=0.03):
        q = fp.buffer(pad)
        if not env.buffer(-0.05).contains(fp): return 'envelope'
        if shaft is not None and shaft.intersects(fp): return 'shaft'
        if tree is not None and any(oth[i].intersects(q) for i in tree.query(q)): return 'collider'
        return None

    U, N = G.U, G.N
    R = plan['range']
    D, H, LV, BAY = R['depth'], R['height'], R['levels'], R['bay']
    t0 = o.tris()

    # ---- double-faced ranges: long axis along the image y (= building N), faces toward image +-x (= building -+U)
    aisle_mode = {float(k): v for k, v in plan.get('aisle_books', {}).items()}
    for r in plan['ranges']:
        a, b = G.w(FL, (r['x'], r['y0'])), G.w(FL, (r['x'], r['y1']))
        c = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
        ex = _snap_dir(G, _unit(a, b)[0])
        L = abs((b[0] - a[0]) * ex[0] + (b[1] - a[1]) * ex[1])
        ez = _snap_dir(G, _px_dir(G, (r['x'], r['y0']), (1, 0)))      # local +z = image +x
        fr = Fr(c, ex, ez, y0)
        modes = {s: m for s in (1, -1) for x, m in aisle_mode.items() if abs(r['x'] + s * 5.75 - x) < 2.5}
        shelving(o, fr, rng, L, D, H, LV, BAY, (1, -1), modes)
        o.col(fr, -L / 2 - 0.03, L / 2 + 0.03, 0, H, -D / 2, D / 2, 'rng')
    STATS['ranges'] = (len(plan['ranges']), o.tris() - t0); t0 = o.tris()

    # ---- single-faced wall shelving, snapped to the shell walls (back 0.03 m off the nearest collider)
    SD = 0.34
    for ws in plan['wall_shelves']:
        a, b = G.w(FL, ws['a']), G.w(FL, ws['b'])
        ex = _snap_dir(G, _unit(a, b)[0])
        L = abs((b[0] - a[0]) * ex[0] + (b[1] - a[1]) * ex[1])
        ez = _snap_dir(G, _px_dir(G, ws['a'], ws['face']))
        mid = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
        def foot(d):
            c = (mid[0] + ez[0] * (SD / 2 + d), mid[1] + ez[1] * (SD / 2 + d))
            fr = Fr(c, ex, ez, y0)
            return fr, Polygon([fr.W(x, z) for x, z in ((-L / 2, -SD / 2), (L / 2, -SD / 2), (L / 2, SD / 2), (-L / 2, SD / 2))])
        d = 0.03
        if tree is not None:
            hit = lambda d: any(oth[i].intersects(foot(d)[1]) for i in tree.query(foot(d)[1]))
            while hit(d) and d < 0.6: d += 0.02                   # out of the wall
            while not hit(d - 0.02) and d > -0.4: d -= 0.02       # toward the wall
            d += 0.03
        fr, fp = foot(d)
        shelving(o, fr, rng, L, SD, H, LV, BAY, (1,), ())
        o.col(fr, -L / 2 - 0.03, L / 2 + 0.03, 0, H, -SD / 2, SD / 2, 'wsh')
    STATS['wall_shelves'] = (len(plan['wall_shelves']), o.tris() - t0); t0 = o.tris()

    # ---- carrels at the aisle ends
    kept = 0
    for cr in plan.get('carrels', []):
        c = G.w(FL, cr['p'])
        ez = _snap_dir(G, _px_dir(G, cr['p'], (-cr['face'][0], -cr['face'][1])))   # chair side = toward the aisle (opposite 'face')
        ex = (-ez[1], ez[0])
        fr = Fr(c, ex, ez, y0)
        fp = Polygon([fr.W(x, z) for x, z in ((-0.45, -0.33), (0.45, -0.33), (0.45, 0.7), (-0.45, 0.7))])
        if blocked(fp): continue
        carrel(o, fr); kept += 1
    STATS['carrels'] = (kept, o.tris() - t0); t0 = o.tris()

    # ---- aisle troffer rows (photo: continuous rows of 2x4 troffers along the aisles), under the acoustic ceiling
    if not os.environ.get('LLS_NOLIGHT'):
        area = shell.get('stacks_area')
        area = Polygon(G.poly(FL, area)) if area else None
        rows = {}
        for r in plan['ranges']:
            rows.setdefault(r['row'], []).append(r)
        lines = []
        for rr in rows.values():
            rr.sort(key=lambda r: r['x'])
            for p, q in zip(rr, rr[1:]):
                lines.append([(p['x'] + q['x']) / 2, min(p['y0'], q['y0']), max(p['y1'], q['y1'])])
        lines.sort()
        merged = []
        for ln in lines:      # aisles that line up across the two rows become one continuous row through the cross aisle
            m = next((g for g in merged if abs(g[0] - ln[0]) < 2.0), None)
            if m: m[1], m[2] = min(m[1], ln[1]), max(m[2], ln[2])
            else: merged.append(list(ln))
        nl = 0
        for x, ya, yb in merged:
            a, b = G.w(FL, (x, ya - 2)), G.w(FL, (x, yb + 2))
            seg = LineString([a, b])
            if area is not None: seg = seg.intersection(area.buffer(-0.3))
            for g in getattr(seg, 'geoms', [seg]):
                if g.is_empty or g.length < 1.0: continue
                p, q = g.coords[0], g.coords[-1]
                ex = _snap_dir(G, _unit(p, q)[0]); L = abs((q[0] - p[0]) * ex[0] + (q[1] - p[1]) * ex[1])
                fr = Fr(((p[0] + q[0]) / 2, (p[1] + q[1]) / 2), ex, (-ex[1], ex[0]), 0.0)
                o.box('light', fr, -L / 2, L / 2, yc - 0.03, yc, -0.25, 0.25, top=False, bottom=True)
                for k in range(1, int(L / 1.22) + 1):      # troffer joints
                    xx = -L / 2 + k * 1.22
                    if xx < L / 2 - 0.1: o.flat('wall', fr, xx - 0.025, xx + 0.025, -0.25, 0.25, yc - 0.032)
                o.flat('wall', fr, -L / 2, L / 2, -0.012, 0.012, yc - 0.032)    # centre bar
                nl += 1
        STATS['lights'] = (nl, o.tris() - t0); t0 = o.tris()

    o.flush()
    STATS['total'] = o.tris()
    print(f'[ll_stacks] {STATS}, colliders {o.ncol}, materials {sorted(o.b)}')
