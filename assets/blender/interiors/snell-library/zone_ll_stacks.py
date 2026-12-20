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
          'coarse': (0.18, 0.22, 0.27, 0.32, 0.38, 0.45)}                # colour blocks (2-4 per bay, front quad only)
TOPQ = 0.7      # top quads only for books below this height (the two lowest levels, seen from above at eye level 1.6 m)


def books(o, fr, rng, x0, x1, y0, top, zf, zb, mode, s):
    """Fill x0..x1 (local) of one shelf level standing on y0, below `top`, front plane near zf (s = face sign, zb = back plane).
    Front quad (+ top quad below TOPQ) per volume / block, varied heights and colours, a few gaps."""
    gap_max = top - y0 - 0.03
    ws = WIDTHS[mode]
    hmin = 0.21 if mode == 'detail' else 0.23
    x = x0
    while x < x1 - 0.02:
        w = rng.choice(ws)
        if x1 - (x + w) < min(ws) * 0.6: w = x1 - x
        if rng.random() < (0.04 if mode == 'detail' else 0.05):      # a gap (books out)
            x += min(w, 0.12); continue
        h = min(gap_max, rng.uniform(hmin, 0.28))
        m = rng.choice(SPINE)
        z = zf - s * rng.uniform(0.0, 0.025)
        e = 0.003 if mode == 'detail' else 0.006
        o.front(m, fr, x, x + w - e, y0, y0 + h, z)
        if mode != 'coarse' and y0 + h < TOPQ: o.flat(m, fr, x, x + w - e, z, zb, y0 + h)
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
    o.box('core', fr, -L / 2, L / 2, 0.1, H - 0.05, zc - zs, zc + zs, top=False)   # slate back: reads as the shadow behind the books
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


def chair(o, fr, cx, cz, fz, m):
    """light chair (seat box + back panel), sitter faces local -fz*... : fz = +1 -> the chair is on the +z side and faces -z (22 tris)"""
    hw = 0.22
    o.box(m, fr, cx - hw, cx + hw, 0.0, 0.46, cz - hw, cz + hw)                 # seat block (legs read as the seat's skirt)
    bz = cz + fz * hw
    o.box(m, fr, cx - hw, cx + hw, 0.46, 0.88, bz - 0.025, bz + 0.025, bottom=True)


def chair_light(o, fr, cx, cz, fz, m):
    """classroom chair from double-sided quads (8 tris): seat, back, two dark leg frames. fz = side of the back rest."""
    hw = 0.21
    o.flat(m, fr, cx - hw, cx + hw, cz - hw, cz + hw, 0.46)
    bz = cz + fz * (hw - 0.02)
    o.front(m, fr, cx - hw, cx + hw, 0.5, 0.86, bz)
    o.side('frame', fr, cz - hw + 0.03, cz + hw - 0.02, 0.0, 0.46, cx - hw + 0.03)
    o.side('frame', fr, cz - hw + 0.03, cz + hw - 0.02, 0.0, 0.46, cx + hw - 0.03)


def table(o, fr, cx, cz, w, d, top, chairs, cmat, h=0.74, legs='frame'):
    """table centred (cx, cz), w along local x, d along z; chairs: list of z-sides (+1/-1) that get chairs (one per 0.75 m)."""
    o.box(top, fr, cx - w / 2, cx + w / 2, h - 0.04, h, cz - d / 2, cz + d / 2, bottom=True)
    for sx in (-1, 1):            # two end leg panels (quads)
        o.side(legs, fr, cz - d / 2 + 0.06, cz + d / 2 - 0.06, 0.0, h - 0.04, cx + sx * (w / 2 - 0.08))
    for sz in chairs:
        n = max(1, int(w / 0.75))
        for k in range(n):
            x = cx - w / 2 + (k + 0.5) * w / n
            m = cmat[(k + (sz > 0)) % len(cmat)] if isinstance(cmat, (list, tuple)) else cmat
            chair_light(o, fr, x, cz + sz * (d / 2 + 0.3), sz, m)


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


def box_cart(o, fr, rng):
    """archive book cart (grey steel, 2 shelves) loaded with Iron Mountain boxes (white body, grey lid), photo neu_4f233p611"""
    o.box('fab_grey', fr, -0.45, 0.45, 0.28, 0.31, -0.27, 0.27, bottom=True)
    o.box('fab_grey', fr, -0.45, 0.45, 0.72, 0.75, -0.27, 0.27, bottom=True)
    for sx in (-1, 1):
        o.side('frame', fr, -0.27, 0.27, 0.05, 0.75, sx * 0.44)
    for yb in (0.31, 0.75):
        for sx in (-1, 1):
            for sz in ((-1, 1) if yb > 0.5 else (0,)):
                bx, bz = sx * 0.21, sz * 0.13
                hb = 0.26
                o.box('desk_white', fr, bx - 0.19, bx + 0.19, yb, yb + hb, bz - 0.13 if sz else -0.25, bz + 0.13 if sz else 0.25, top=False)
                o.box('fab_grey', fr, bx - 0.2, bx + 0.2, yb + hb, yb + hb + 0.04, (bz - 0.14) if sz else -0.26, (bz + 0.14) if sz else 0.26)
    o.col(fr, -0.47, 0.47, 0, 1.1, -0.28, 0.28, 'cart')


def monitor(o, fr, cx, cz):
    """PC monitor on a stand, screen facing +z"""
    o.box('frame', fr, cx - 0.28, cx + 0.28, 0.98, 1.32, cz - 0.02, cz + 0.02, bottom=True)
    o.side('frame', fr, cz - 0.08, cz - 0.02, 0.76, 0.98, cx)
    o.flat('frame', fr, cx - 0.12, cx + 0.12, cz - 0.15, cz + 0.05, 0.765)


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
    from shapely.geometry import Polygon, LineString, Point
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
    U, N = G.U, G.N
    drops = {}
    # elevator lobby: 1.4 m in front of the core S face (plan_ll_vc.json elevators_main_LL face, F1 px)
    lobby = None
    vc = _load('plan_ll_vc.json') or {}
    em = vc.get('elevators_main_LL')
    if em:
        a, b = G.w(em['plan_floor'], em['face'][0]), G.w(em['plan_floor'], em['face'][1])
        ov = _px_dir(G, (480, 419), em['out'])
        lobby = Polygon([a, b, (b[0] + ov[0] * 1.6, b[1] + ov[1] * 1.6), (a[0] + ov[0] * 1.6, a[1] + ov[1] * 1.6)])

    def hits(fp, pad=0.03):
        q = fp.buffer(pad)
        return tree is not None and any(oth[i].intersects(q) for i in tree.query(q))

    def blocked(fp, pad=0.03, why_tag=''):
        why = None
        if not env.buffer(-0.005).contains(fp): why = 'envelope'     # the shell's perimeter wall face is the envelope edge
        elif shaft is not None and shaft.intersects(fp): why = 'shaft'
        elif lobby is not None and lobby.intersects(fp): why = 'lobby'
        elif hits(fp, pad): why = 'collider'
        if why: drops[why_tag + why] = drops.get(why_tag + why, 0) + 1
        return why

    def foot(fr, x0, x1, z0, z1):
        return Polygon([fr.W(x, z) for x, z in ((x0, z0), (x1, z0), (x1, z1), (x0, z1))])

    def snap_back(fr, x0, x1, z0, z1, maxd=0.6):
        """slide the item along -ez until its back (z0) is 0.03 m off the colliders behind it; returns the moved frame or None"""
        if tree is None: return fr
        mv = lambda d: Fr((fr.c[0] - fr.ez[0] * d, fr.c[1] - fr.ez[1] * d), fr.ex, fr.ez, fr.y0)
        d = 0.0
        while hits(foot(mv(d), x0 + 0.15, x1 - 0.15, z0, z1), 0.0) and d > -0.6: d -= 0.02
        while not hits(foot(mv(d + 0.02), x0 + 0.15, x1 - 0.15, z0, z1), 0.0) and d < maxd: d += 0.02
        return mv(d - 0.04) if d < maxd else fr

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
        if blocked(foot(fr, -L / 2, L / 2, -D / 2, D / 2), 0.0, 'range_'): continue
        modes = {s: m for s in (1, -1) for x, m in aisle_mode.items() if abs(r['x'] + s * 5.75 - x) < 2.5}
        shelving(o, fr, rng, L, D, H, LV, BAY, (1, -1), modes)
        o.col(fr, -L / 2 - 0.03, L / 2 + 0.03, 0, H, -D / 2, D / 2, 'rng')
    STATS['ranges'] = o.tris() - t0; t0 = o.tris()

    # ---- single-faced wall shelving, snapped to the shell wall behind (back 0.03 m off the collider)
    SD = 0.34
    for ws in plan['wall_shelves']:
        a, b = G.w(FL, ws['a']), G.w(FL, ws['b'])
        ex = _snap_dir(G, _unit(a, b)[0])
        L = abs((b[0] - a[0]) * ex[0] + (b[1] - a[1]) * ex[1])
        ez = _snap_dir(G, _px_dir(G, ws['a'], ws['face']))
        mid = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
        fr = Fr((mid[0] + ez[0] * SD / 2, mid[1] + ez[1] * SD / 2), ex, ez, y0)
        fr = snap_back(fr, -L / 2, L / 2, -SD / 2, SD / 2, maxd=4.0)
        fp = foot(fr, -L / 2, L / 2, -SD / 2, SD / 2)
        if not env.buffer(0.1).contains(fp) or (shaft is not None and shaft.intersects(fp)):
            drops['wall_shelf'] = drops.get('wall_shelf', 0) + 1; continue
        shelving(o, fr, rng, L, SD, H, LV, BAY, (1,), ())
        o.col(fr, -L / 2 - 0.03, L / 2 + 0.03, 0, H, -SD / 2, SD / 2, 'wsh')
    STATS['wall_shelves'] = o.tris() - t0; t0 = o.tris()

    # ---- carrels (aisle ends + perimeter)
    for cr in plan.get('carrels', []):
        c = G.w(FL, cr['p'])
        ez = _snap_dir(G, _px_dir(G, cr['p'], (-cr['face'][0], -cr['face'][1])))   # chair side = opposite the back panel
        fr = Fr(c, (-ez[1], ez[0]), ez, y0)
        if cr.get('snap'): fr = snap_back(fr, -0.45, 0.45, -0.33, 0.3, maxd=1.5)
        if blocked(foot(fr, -0.45, 0.45, -0.33, 0.7), 0.02, 'carrel_'): continue
        carrel(o, fr)
    STATS['carrels'] = o.tris() - t0; t0 = o.tris()

    # ---- open-area 4-seat tables by the elevators (F1 open-study style: wood top, coloured chairs)
    for it in plan.get('open_tables', []):
        fr = Fr(G.w(FL, it['p']), _snap_dir(G, _px_dir(G, it['p'], (1, 0))), _snap_dir(G, _px_dir(G, it['p'], (0, 1))), y0)
        if blocked(foot(fr, -0.8, 0.8, -1.0, 1.0), 0.05, 'open_'): continue
        table(o, fr, 0, 0, 1.6, 0.9, 'wood', (-1, 1), ('fab_orange', 'fab_teal', 'fab_yellow'))
        o.col(fr, -0.8, 0.8, 0, 0.74, -0.45, 0.45, 'tab')
    STATS['open_tables'] = o.tris() - t0; t0 = o.tris()

    # ---- self check-out kiosk + water fountain (map icons), against the restroom block W face
    fx = plan.get('fixtures', {})
    for k in ('self_checkout', 'water_fountain'):
        if k not in fx: continue
        it = fx[k]
        ez = _snap_dir(G, _px_dir(G, it['p'], it['face']))
        fr = Fr(G.w(FL, it['p']), (-ez[1], ez[0]), ez, y0)
        if k == 'self_checkout':
            fr = snap_back(fr, -0.35, 0.35, -0.25, 0.25, maxd=1.5)
            if blocked(foot(fr, -0.35, 0.35, -0.25, 0.25), 0.0, 'fix_'): continue
            o.box('desk_white', fr, -0.3, 0.3, 0.0, 0.95, -0.25, 0.2)                     # pedestal
            o.box('frame', fr, -0.28, 0.28, 0.95, 1.45, -0.25, -0.17)                      # screen housing
            o.front('sign', fr, -0.24, 0.24, 1.0, 1.4, -0.168)                             # lit touch screen
            o.box('frame', fr, -0.3, 0.3, 0.95, 0.98, -0.17, 0.2, bottom=False)           # scan shelf
            o.box('sign', fr, -0.3, 0.3, 1.5, 1.68, -0.25, -0.2)                            # teal "Self Check-out" header
            o.col(fr, -0.3, 0.3, 0, 1.5, -0.25, 0.2, 'fix')
        else:
            fr = snap_back(fr, -0.45, 0.45, -0.2, 0.2, maxd=1.5)
            if blocked(foot(fr, -0.45, 0.45, -0.2, 0.2), 0.0, 'fix_'): continue
            for xx, yy in ((-0.2, 0.9), (0.2, 0.75)):        # hi-lo bottle-filler fountain (steel)
                o.box('fab_grey', fr, xx - 0.2, xx + 0.2, yy - 0.2, yy, -0.2, 0.15, bottom=True)
            o.box('fab_grey', fr, -0.2, 0.2, 1.05, 1.75, -0.2, -0.08)                      # bottle filler
            o.col(fr, -0.4, 0.4, 0, 1.0, -0.2, 0.15, 'fix')
    STATS['fixtures'] = o.tris() - t0; t0 = o.tris()

    # ---- rooms (ll_shell polygons + doors)
    rooms = shell.get('rooms', {})
    doors = [LineString(G.poly(FL, d['line'])) for d in shell.get('doors', []) + shell.get('solid_doors', [])]
    for g in shell.get('glass', []):
        if g.get('door'): doors.append(LineString(G.poly(FL, g['door'])))
    door_zone = unary_union([d.buffer(0.95) for d in doors]) if doors else None
    kinds = {r: k for k, lst in plan.get('rooms', {}).items() if isinstance(lst, list) for r in lst}
    for rid, kind in kinds.items():
        if rid not in rooms: drops['room_missing_' + rid] = 1; continue
        poly = Polygon(G.poly(FL, rooms[rid])).buffer(0).intersection(env)     # the perimeter wall face is the envelope edge
        if poly.geom_type != 'Polygon': poly = max(getattr(poly, 'geoms', [poly]), key=lambda g: g.area)
        poly = poly.simplify(0.05)
        if kind == 'archives':
            archives(o, G, plan['archives'], poly, y0, yc, rng, blocked, snap_back, foot, door_zone)
        else:
            furnish(o, G, rid, kind, poly, y0, doors, door_zone, blocked, foot, snap_back)
    STATS['rooms'] = o.tris() - t0; t0 = o.tris()

    # ---- aisle troffer rows (photo: continuous rows of 2x4 troffers along the aisles) across the stacks area
    if not os.environ.get('LLS_NOLIGHT'):
        area = shell.get('stacks_area')
        area = Polygon(G.poly(FL, area)).intersection(env) if area else env
        solids = unary_union([Polygon(G.poly(FL, s_['poly'])).buffer(0) for s_ in shell.get('solids', [])]) if shell.get('solids') else None
        if solids is not None: area = area.difference(solids)
        area = area.buffer(-0.4)
        rows = {}
        for r in plan['ranges']:
            rows.setdefault(r['row'], []).append(r)
        xs = list(plan.get('lights_extra_x', []))
        for rr in rows.values():
            rr.sort(key=lambda r: r['x'])
            xs += [(p['x'] + q['x']) / 2 for p, q in zip(rr, rr[1:])]
        xs.sort()
        merged = []
        for x in xs:
            if not merged or abs(merged[-1] - x) > 2.0: merged.append(x)
        ys = [p[1] for p in (shell.get('stacks_area') or [[0, 20], [0, 240]])]
        nl = 0
        for x in merged:
            seg = LineString([G.w(FL, (x, min(ys) - 5)), G.w(FL, (x, max(ys) + 5))]).intersection(area)
            for g in getattr(seg, 'geoms', [seg]):
                if g.is_empty or g.geom_type != 'LineString' or g.length < 1.0: continue
                p, q = g.coords[0], g.coords[-1]
                ex = _snap_dir(G, _unit(p, q)[0]); L = abs((q[0] - p[0]) * ex[0] + (q[1] - p[1]) * ex[1])
                fr = Fr(((p[0] + q[0]) / 2, (p[1] + q[1]) / 2), ex, (-ex[1], ex[0]), 0.0)
                o.box('light', fr, -L / 2, L / 2, yc - 0.03, yc, -0.25, 0.25, top=False, bottom=True)
                for k in range(1, int(L / 1.22) + 1):      # troffer joints
                    xx = -L / 2 + k * 1.22
                    if xx < L / 2 - 0.1: o.flat('wall', fr, xx - 0.025, xx + 0.025, -0.25, 0.25, yc - 0.032)
                o.flat('wall', fr, -L / 2, L / 2, -0.012, 0.012, yc - 0.032)    # centre bar
                nl += 1
        STATS['lights'] = o.tris() - t0; STATS['light_rows'] = nl; t0 = o.tris()

    o.flush()
    STATS['total'] = o.tris()
    STATS['dropped'] = drops
    print(f'[ll_stacks] {STATS}, colliders {o.ncol}, checked against {len(oth)} colliders of earlier zones, materials {sorted(o.b)}')


def _room_frame(G, poly, y0, board_dir):
    """frame-aligned room frame: origin at the middle of the board wall (on the wall line), ez into the room (away from the board),
    returns (fr, width along ex, depth along ez)"""
    U, N = G.U, G.N
    ez = (-board_dir[0], -board_dir[1])
    ex = (-ez[1], ez[0])
    cs = list(poly.exterior.coords)
    xs = [p[0] * ex[0] + p[1] * ex[1] for p in cs]; zs = [p[0] * ez[0] + p[1] * ez[1] for p in cs]
    xm, z0 = (min(xs) + max(xs)) / 2, min(zs)
    c = (ex[0] * xm + ez[0] * z0, ex[1] * xm + ez[1] * z0)
    return Fr(c, ex, ez, y0), max(xs) - min(xs), max(zs) - min(zs)


def furnish(o, G, rid, kind, poly, y0, doors, door_zone, blocked, foot, snap_back):
    """classroom / instruction / group / seminar room furniture inside poly (wall centre lines). The board / screen wall is the
    frame-aligned side farthest from the room's door; tables in rows facing it; >= 0.3 m off walls, door zones (1.05 m) kept clear."""
    U, N = G.U, G.N
    c = poly.centroid
    near = [d for d in doors if d.distance(poly) < 0.6]
    dm = min(near, key=lambda d: d.distance(c)).interpolate(0.5, normalized=True) if near else c
    best = None
    for ax in (U, N, (-U[0], -U[1]), (-N[0], -N[1])):     # board direction from the centre
        far = max(p[0] * ax[0] + p[1] * ax[1] for p in poly.exterior.coords)
        side_mid = (c.x + ax[0] * (far - (c.x * ax[0] + c.y * ax[1])), c.y + ax[1] * (far - (c.x * ax[0] + c.y * ax[1])))
        dd = math.hypot(side_mid[0] - dm.x, side_mid[1] - dm.y)
        if best is None or dd > best[0]: best = (dd, ax)
    fr, W, Dp = _room_frame(G, poly, y0, best[1])
    inner = poly.buffer(-0.38)

    def ok(x0, x1, z0, z1):
        fp = foot(fr, x0, x1, z0, z1)
        if not inner.contains(fp): return False
        if door_zone is not None and door_zone.intersects(fp): return False
        return not blocked(fp, 0.03, 'room_')

    # board / screen on the board wall (0.1 m inside the wall centre line, snapped off the wall collider)
    bw = min(4.2, W * 0.55)
    bfr = snap_back(Fr(fr.W(0, 0.1), fr.ex, fr.ez, y0), -bw / 2, bw / 2, -0.02, 0.0, maxd=0.5)
    if kind in ('classroom', 'instruction'):
        o.box('frame', bfr, -bw / 2 - 0.04, bw / 2 + 0.04, 0.86, 2.24, -0.02, 0.0)
        o.front('desk_white', bfr, -bw / 2, bw / 2, 0.9, 2.2, 0.003)
        o.box('frame', bfr, -bw / 2, bw / 2, 0.86, 0.9, 0.0, 0.07)
    if kind == 'instruction':      # pull-down projection screen in front of the board (ceiling-hung)
        sw = min(2.6, W * 0.45)
        o.box('frame', bfr, -sw / 2 - 0.05, sw / 2 + 0.05, 2.75, 2.85, 0.12, 0.22)
        o.front('desk_white', bfr, -sw / 2, sw / 2, 1.25, 2.75, 0.17)
    if kind == 'group':            # wall screen
        o.box('frame', bfr, -0.65, 0.65, 1.0, 1.75, -0.02, 0.04)
    STATS.setdefault('rooms_n', {})
    n = 0
    if kind in ('classroom', 'instruction'):
        small = min(W, Dp) < 7.0                            # the 041-049 rooms (~5.6 m): compact 2-seat tables
        tw, td, pitch, cp, z = (1.4, 0.6, 2.0, 2.25, 1.6) if small else (1.8, 0.6, 2.2, 2.65, 1.9)
        ncol = max(1, int((W - 0.76 + cp - tw) // cp))      # >= 0.85 m between tables: every row is walkable (player r 0.35)
        mats = ('fab_orange', 'fab_teal', 'fab_yellow') if kind == 'classroom' else ('frame',)
        while z + td / 2 + 0.75 < Dp - 0.3 and n < 9:       # <= 9 tables (18 seats) per room: tri budget
            for j in range(ncol):
                if n >= 9: break
                x = (j - (ncol - 1) / 2) * cp
                if ok(x - tw / 2, x + tw / 2, z - td / 2, z + td / 2 + 0.55):
                    table(o, fr, x, z, tw, td, 'desk_white', (1,), mats)
                    o.col(fr, x - tw / 2, x + tw / 2, 0, 0.74, z - td / 2, z + td / 2, 'tab'); n += 1
            z += pitch
        if kind == 'instruction':  # instructor desk by the board
            x = -bw / 2 - 0.9
            if ok(x - 0.7, x + 0.7, 0.6, 1.3):
                table(o, fr, x, 0.95, 1.4, 0.7, 'wood', (-1,), 'frame')
                monitor(o, Fr(fr.W(x, 0.95), fr.ex, (-fr.ez[0], -fr.ez[1]), y0), 0, 0.0)
                o.col(fr, x - 0.7, x + 0.7, 0, 0.74, 0.6, 1.3, 'tab')
    elif kind == 'group':
        for tw in (2.4, 1.8, 1.4):
            for z in sorted((0.4 + 0.1 * i for i in range(int(Dp * 10))), key=lambda z: abs(z - Dp / 2)):
                if ok(-tw / 2 - 0.1, tw / 2 + 0.1, z - 0.95, z + 0.95):
                    table(o, fr, 0, z, tw, 0.9, 'desk_white', (-1, 1), 'frame')
                    o.col(fr, -tw / 2, tw / 2, 0, 0.74, z - 0.45, z + 0.45, 'tab'); n = 1
                    break
            if n: break
    elif kind == 'seminar':
        for zi in range(6):
            for xi in range(-2, 3):
                x, z = xi * 2.9, 1.6 + zi * 2.6
                if ok(x - 0.85, x + 0.85, z - 1.0, z + 1.0):
                    table(o, fr, x, z, 1.6, 0.9, 'wood', (-1, 1), ('fab_orange', 'fab_teal', 'fab_yellow'))
                    o.col(fr, x - 0.8, x + 0.8, 0, 0.74, z - 0.45, z + 0.45, 'tab'); n += 1
    STATS['rooms_n'][rid] = n


def archives(o, G, A, poly, y0, yc, rng, blocked, snap_back, foot, door_zone):
    """Archives & Special Collections reading room 002 (inferred, brief-ll §3), photo neu_4f233p611."""
    from shapely.geometry import LineString
    n = {}
    # mustard accent wall on the far wall (0.02 m proud of the wall face)
    ac = A['accent']
    a, b = G.w(FL, ac['a']), G.w(FL, ac['b'])
    ex = _snap_dir(G, _unit(a, b)[0]); L = abs((b[0] - a[0]) * ex[0] + (b[1] - a[1]) * ex[1])
    ez = _snap_dir(G, _px_dir(G, ac['a'], ac['face']))
    fr = snap_back(Fr(((a[0] + b[0]) / 2 + ez[0] * 0.1, (a[1] + b[1]) / 2 + ez[1] * 0.1), ex, ez, y0), -L / 2, L / 2, -0.02, 0.0, maxd=0.6)
    o.box('fab_yellow', fr, -L / 2 + 0.1, L / 2 - 0.1, 0.0, yc - y0 - 0.01, -0.02, 0.0)
    # monitor counter along the N wall
    ct = A['counter']
    a, b = G.w(FL, ct['a']), G.w(FL, ct['b'])
    ex = _snap_dir(G, _unit(a, b)[0]); L = abs((b[0] - a[0]) * ex[0] + (b[1] - a[1]) * ex[1])
    ez = _snap_dir(G, _px_dir(G, ct['a'], ct['face']))
    fr = snap_back(Fr(((a[0] + b[0]) / 2 + ez[0] * 0.4, (a[1] + b[1]) / 2 + ez[1] * 0.4), ex, ez, y0), -L / 2, L / 2, -0.35, 0.35, maxd=1.0)
    if not blocked(foot(fr, -L / 2, L / 2, -0.35, 0.35), 0.0, 'arch_'):
        o.box('frame', fr, -L / 2, L / 2, 0.72, 0.76, -0.35, 0.35, bottom=True)
        o.front('frame', fr, -L / 2 + 0.05, L / 2 - 0.05, 0.0, 0.72, -0.3)
        for sx in (-1, 1): o.side('frame', fr, -0.33, 0.33, 0.0, 0.72, sx * (L / 2 - 0.03))
        k = ct.get('monitors', 5)
        for i in range(k):
            x = -L / 2 + (i + 0.5) * L / k
            monitor(o, fr, x, -0.1)
            chair(o, fr, x, 0.75, 1, 'fab_grey')
        o.col(fr, -L / 2, L / 2, 0, 0.76, -0.35, 0.35, 'arch'); n['counter'] = 1
    # long dark tables with grey chairs
    for t in A['tables']:
        a, b = G.w(FL, t['a']), G.w(FL, t['b'])
        ex = _snap_dir(G, _unit(a, b)[0]); L = abs((b[0] - a[0]) * ex[0] + (b[1] - a[1]) * ex[1])
        fr = Fr(((a[0] + b[0]) / 2, (a[1] + b[1]) / 2), ex, (-ex[1], ex[0]), y0)
        if blocked(foot(fr, -L / 2, L / 2, -1.1, 1.1), 0.03, 'arch_'): continue
        o.box('frame', fr, -L / 2, L / 2, 0.71, 0.75, -0.5, 0.5, bottom=True)
        for j in range(4): o.side('frame', fr, -0.42, 0.42, 0.0, 0.71, -L / 2 + 0.1 + j * (L - 0.2) / 3)
        for sz in (-1, 1):
            m = max(1, int(L / 1.0))
            for i in range(m):
                chair(o, fr, -L / 2 + (i + 0.5) * L / m, sz * 0.78, sz, 'fab_grey')
        o.col(fr, -L / 2, L / 2, 0, 0.75, -0.5, 0.5, 'arch'); n['tables'] = n.get('tables', 0) + 1
    # carts with archive boxes
    for cr in A['carts']:
        c = G.w(FL, cr['p'])
        ex = _snap_dir(G, _px_dir(G, cr['p'], (math.cos(math.radians(cr['a'])), math.sin(math.radians(cr['a'])))))
        fr = Fr(c, ex, (-ex[1], ex[0]), y0)
        fp = foot(fr, -0.47, 0.47, -0.28, 0.28)
        if blocked(fp, 0.05, 'arch_') or (door_zone is not None and door_zone.intersects(fp)): continue
        box_cart(o, fr, rng); n['carts'] = n.get('carts', 0) + 1
    # linear LEDs crossing at angles under the acoustic ceiling
    inner = poly.buffer(-0.5)
    for la, lb in A['leds']:
        seg = LineString([G.w(FL, la), G.w(FL, lb)]).intersection(inner)
        if seg.is_empty or seg.geom_type != 'LineString': continue
        p, q = seg.coords[0], seg.coords[-1]
        ex, L = _unit(p, q)
        fr = Fr(((p[0] + q[0]) / 2, (p[1] + q[1]) / 2), ex, (-ex[1], ex[0]), 0.0)
        o.box('light', fr, -L / 2, L / 2, yc - 0.06, yc - 0.03, -0.04, 0.04, top=False, bottom=True)
        n['leds'] = n.get('leds', 0) + 1
    STATS['archives'] = n
