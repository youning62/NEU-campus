"""ISEC zone 'furniture' (prefix F_): loose furniture + fittings of the ground floor, cafe fit-out, signage, lights.

Brief: research/interiors/isec/zone-furniture.md. Notes: research/interiors/isec/furniture-notes.md.
Sources: G.PU['furniture'|'cafe_seating'|'info_desk'] (traced official layout), G.L (rooms, doors, perimeter, stairs, void);
photos (reference only): img/ISEC_Atrium.jpg, news/neu_m041w475j.jpg, news/111225_AS_campus_feature_003.jpg,
news/121520_MM_ISEC_building_001.jpg, img/ISEC_Classroom.jpg.

Conventions in this file
- Furniture meshes are built once in a LOCAL frame (metres): +x = forward (where a seated person looks / the front of the
  piece), +y = left, z = up, origin on the floor at the piece's centre; every copy is a linked duplicate placed with
  place(u, v, forward=(fu, fv)) in plan coordinates.
- Small layout offsets read from the traced plan raster (relative to the traced bboxes) are local constants; every
  anchor (bbox, run ends, rect corners, doors, rooms) comes from plan.json, so the zone follows a re-trace.
- Lights and pendants hang from whatever ceiling the other zones built: a ray cast up from the floor finds the first
  visible face (helpers ignored); in a furniture-only run the nominal heights below are used.
"""
import math

P = 'F_'
FLOOR = 0.05
NOMINAL = {'arcade': 4.6, 'cafe': 3.6, 'l2': 5.25}   # fallback ceiling heights (zone-shell / zone-atrium briefs)

_bk = _G = _M = _K = None
_meshes = {}
_n = {}


# ----------------------------------------------------------------------------------------------- small geometry utils
def _uid(base):
    _n[base] = _n.get(base, 0) + 1
    return f'{P}{base}_{_n[base]}'


def _unit(du, dv):
    L = math.hypot(du, dv) or 1.0
    return du / L, dv / L


def _rot_of(fu, fv):
    """Blender z-rotation whose local +x points along plan direction (fu, fv) (same as georef.useg)."""
    TU, NV = _G.TU, _G.NV
    dx = fu * TU[0] + fv * NV[0]; dz = fu * TU[1] + fv * NV[1]
    return math.atan2(-dz, dx)


def _vline(pts, u):
    """v of a plan polyline (monotonic in u) at u (clamped)."""
    pts = sorted(pts)
    if u <= pts[0][0]: return pts[0][1]
    for (a, b), (c, d) in zip(pts, pts[1:]):
        if a <= u <= c:
            return b + (d - b) * (u - a) / ((c - a) or 1e-9)
    return pts[-1][1]


def _seg_dist(p, a, b):
    ax, ay = a; bx, by = b; px, py = p
    dx, dy = bx - ax, by - ay; L2 = dx * dx + dy * dy or 1e-9
    t = max(0.0, min(1.0, ((px - ax) * dx + (py - ay) * dy) / L2))
    return math.hypot(px - ax - t * dx, py - ay - t * dy)


def _poly_dist(p, pts, closed=False):
    segs = list(zip(pts, pts[1:])) + ([(pts[-1], pts[0])] if closed else [])
    return min(_seg_dist(p, a, b) for a, b in segs)


_zone = None


def _helix_clear():
    """Clear zone in front of the helix's first tread (lead, review-circulation): from the first tread line, 3.0 m wide
    starting at its W end toward the teardrop's S edge (circulation widens the foot to >= 3 m), 2.0 m deep against the
    walking direction. Returns (origin, along, back, width, depth)."""
    global _zone
    st = _G.L['stairs']['helix']
    tr = st['first_treads']
    a, b = tr[0]
    mid = [((p[0] + q[0]) / 2, (p[1] + q[1]) / 2) for p, q in tr]
    walk = _unit(mid[-1][0] - mid[0][0], mid[-1][1] - mid[0][1])
    _zone = (tuple(a), _unit(b[0] - a[0], b[1] - a[1]), (-walk[0], -walk[1]), 3.0, 2.0)
    return _zone


def zone_gap(u, v):
    """Distance from (u, v) to the helix clear zone (0 inside)."""
    (ou, ov), al, bk_, w, d = _zone or _helix_clear()
    du, dv = u - ou, v - ov
    s = du * al[0] + dv * al[1]; t = du * bk_[0] + dv * bk_[1]
    ds = max(-0.2 - s, 0.0, s - w); dt = max(-t, 0.0, t - d)      # 0.2 m margin past the tread's W end
    return math.hypot(ds, dt)


# ------------------------------------------------------------------------------------------------ local mesh builder
class MB:
    """Accumulates parts (local frame) into one multi-material mesh."""

    def __init__(self):
        self.parts = []   # (verts, faces, matkey)

    def box(self, mk, x0, x1, y0, y1, z0, z1):
        v = [(x, y, z) for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)]
        f = [(0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)]
        self.parts.append((v, f, mk)); return self

    def hexa(self, mk, c):
        """8 corners: bottom quad (4, ccw from above) then top quad (same order)."""
        f = [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
        self.parts.append((list(c), f, mk)); return self

    def lathe(self, mk, prof, n=12, sx=1.0, sy=1.0, cx=0.0, cy=0.0, a0=0.0, a1=2 * math.pi, cap_top=True, cap_bot=False):
        """Surface of revolution: prof = [(r, z), ...] bottom -> top; partial when (a0, a1) is not a full turn."""
        full = abs((a1 - a0) - 2 * math.pi) < 1e-6
        m = n if full else n + 1
        v = []
        for r, z in prof:
            for k in range(m):
                t = a0 + (a1 - a0) * k / n
                v.append((cx + r * sx * math.cos(t), cy + r * sy * math.sin(t), z))
        f = []
        for i in range(len(prof) - 1):
            for k in range(n):
                k2 = (k + 1) % m if full else k + 1
                f.append((i * m + k, i * m + k2, (i + 1) * m + k2, (i + 1) * m + k))
        if full and cap_top and prof[-1][0] > 1e-4:
            f.append(tuple((len(prof) - 1) * m + k for k in range(m)))
        if full and cap_bot and prof[0][0] > 1e-4:
            f.append(tuple(k for k in range(m))[::-1])
        self.parts.append((v, f, mk)); return self

    def cyl(self, mk, r, z0, z1, n=12, sx=1.0, sy=1.0, cx=0.0, cy=0.0, bot=False):
        return self.lathe(mk, [(r, z0), (r, z1)], n, sx, sy, cx, cy, cap_top=True, cap_bot=bot)

    def disc(self, mk, r, z, n=10, down=True):
        """Flat n-gon at height z (normal down by default)."""
        v = [(r * math.cos(2 * math.pi * k / n), r * math.sin(2 * math.pi * k / n), z) for k in range(n)]
        f = [tuple(range(n))[::-1]] if down else [tuple(range(n))]
        self.parts.append((v, f, mk)); return self

    def post(self, mk, p0, p1, w=0.02):
        """Thin square tube p0 -> p1 (4 sides, no caps: 8 tris)."""
        h = w / 2
        c = [(-h, -h), (h, -h), (h, h), (-h, h)]
        v = [(p0[0] + a, p0[1] + b, p0[2]) for a, b in c] + [(p1[0] + a, p1[1] + b, p1[2]) for a, b in c]
        f = [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
        self.parts.append((v, f, mk)); return self

    def surf(self, mk, rows):
        """Open grid surface from rows of points (same count per row)."""
        m = len(rows[0]); v = [p for r in rows for p in r]
        f = [(i * m + k, i * m + k + 1, (i + 1) * m + k + 1, (i + 1) * m + k) for i in range(len(rows) - 1) for k in range(m - 1)]
        self.parts.append((v, f, mk)); return self

    def build(self, name):
        import bpy
        keys = []
        for _, _, mk in self.parts:
            if mk not in keys: keys.append(mk)
        verts, faces, fmat = [], [], []
        for v, f, mk in self.parts:
            o = len(verts); verts += v
            for q in f:
                faces.append(tuple(i + o for i in q)); fmat.append(keys.index(mk))
        me = bpy.data.meshes.new(name)
        me.from_pydata(verts, [], faces)
        for mk in keys: me.materials.append(_M[mk])
        for p, mi in zip(me.polygons, fmat): p.material_index = mi
        me.validate(); me.update()
        return me


def mesh(key, builder):
    if key not in _meshes:
        _meshes[key] = builder().build(f'{P}{key}_mesh')
    return _meshes[key]


def place(key, builder, u, v, fwd=(1.0, 0.0), y=FLOOR, name=None):
    """Linked duplicate of mesh `key` at plan (u, v), floor y, local +x along plan direction fwd."""
    import bpy
    me = mesh(key, builder)
    o = bpy.data.objects.new(name or _uid(key), me)
    bpy.context.collection.objects.link(o)
    x, z = _G.W(u, v)
    o.location = (x, -z, y); o.rotation_euler = (0, 0, _rot_of(*fwd))
    return o


def _box(name, mk, u, v, fwd, lx, ly, y0, y1):
    """Oriented box via the data API (bpy.ops-based bkit.box costs ~0.2 s per call in the full scene). Same frame as
    bkit.box(rot_y=...): local x along fwd (lx), local y across (ly), y0..y1 world height."""
    import bpy
    hx, hy, hz = lx / 2, ly / 2, (y1 - y0) / 2
    vs = [(x, y, z) for x in (-hx, hx) for y in (-hy, hy) for z in (-hz, hz)]
    fs = [(0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)]
    me = bpy.data.meshes.new(name); me.from_pydata(vs, [], fs); me.update()
    if mk is not None: me.materials.append(_M[mk])
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    x, z = _G.W(u, v)
    o.location = (x, -z, (y0 + y1) / 2); o.rotation_euler = (0, 0, _rot_of(*fwd))
    return o


def col(base, u, v, fwd, lx, ly, y0=0.0, y1=0.8):
    """COL_ oriented box: lx along fwd, ly across, centred on plan (u, v)."""
    return _box(f'COL_{P}{base}', None, u, v, fwd, lx, ly, y0, y1)


def obox(name, mk, u, v, fwd, lx, ly, y0, y1):
    """Visible oriented box (single-user, joined by the exporter)."""
    return _box(name, mk, u, v, fwd, lx, ly, y0, y1)


def text(name, mk, body, u, v, y, facing, size, depth=0.0, res=3):
    """Like georef.utext (same placement/orientation) but with a coarse curve resolution and no extrusion by default
    (flat glyphs, double-sided material): the stock text costs ~400 tris per letter."""
    import bpy
    cu = bpy.data.curves.new(name, 'FONT')
    cu.body = body; cu.size = size; cu.extrude = depth / 2; cu.resolution_u = res
    cu.align_x = 'CENTER'; cu.align_y = 'BOTTOM'
    cu.materials.append(_M[mk])
    o = bpy.data.objects.new(name, cu); bpy.context.collection.objects.link(o)
    TU, NV = _G.TU, _G.NV
    fx = facing[0] * TU[0] + facing[1] * NV[0]; fz = facing[0] * TU[1] + facing[1] * NV[1]
    x, z = _G.W(u, v)
    o.rotation_euler = (math.pi / 2, 0, math.atan2(fx, fz)); o.location = (x, -z, y)
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg))
    bpy.data.objects.remove(o, do_unlink=True)
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    o.location = (x, -z, y); o.rotation_euler = (math.pi / 2, 0, math.atan2(fx, fz))
    return o


_bvh = None


def _ceiling_tree():
    """One BVH over every visible face of the other zones that lies above 2.2 m (ceilings, soffits, plates)."""
    global _bvh
    import bpy
    from mathutils.bvhtree import BVHTree
    verts, polys = [], []
    for o in bpy.data.objects:
        if o.type != 'MESH' or o.name.startswith(('COL_', 'WALK_', 'STAIR_', P)): continue
        mw = o.matrix_world; me = o.data
        wv = None
        for f in me.polygons:
            if wv is None: wv = [mw @ v.co for v in me.vertices]
            pts = [wv[i] for i in f.vertices]
            if max(p.z for p in pts) < 2.2: continue
            k = len(verts); verts += pts; polys.append(tuple(range(k, k + len(pts))))
    _bvh = BVHTree.FromPolygons(verts, polys) if polys else False


def _ceiling(u, v, nominal, y_from=2.2, max_up=8.0):
    """Height of the first visible face above (u, v) (other zones' ceilings); nominal if nothing is there."""
    from mathutils import Vector
    if _bvh is None: _ceiling_tree()
    if not _bvh: return nominal
    x, z = _G.W(u, v)
    loc, _n, _i, _d = _bvh.ray_cast(Vector((x, -z, y_from)), Vector((0, 0, 1)), max_up)
    return loc.z if loc is not None else nominal


# --------------------------------------------------------------------------------------------------- furniture models
def m_red_armchair():      # lounge_red_top: upholstered club chair, 0.72 x 0.72
    b = MB()
    b.box('red_chair', -0.34, 0.36, -0.36, 0.36, 0.0, 0.42)            # seat block
    b.box('red_chair', -0.36, -0.16, -0.36, 0.36, 0.42, 0.80)          # back
    b.box('red_chair', -0.36, 0.36, 0.22, 0.36, 0.42, 0.62)            # arms
    b.box('red_chair', -0.36, 0.36, -0.36, -0.22, 0.42, 0.62)
    return b


def m_side_table():        # purple round side table (plan)
    return MB().cyl('magenta', 0.24, 0.0, 0.52, n=12)


def m_lounge_dark():       # "existing colored furniture": low-back lounge chair, 0.8 x 0.8
    b = MB()
    b.box('dark_metal', -0.30, 0.30, -0.30, 0.30, 0.0, 0.12)
    b.hexa('chair_dark', [(-0.38, -0.40, 0.12), (0.40, -0.40, 0.12), (0.40, 0.40, 0.12), (-0.38, 0.40, 0.12),
                          (-0.38, -0.40, 0.44), (0.40, -0.36, 0.44), (0.40, 0.36, 0.44), (-0.38, 0.40, 0.44)])
    b.hexa('chair_dark', [(-0.40, -0.40, 0.44), (-0.18, -0.40, 0.44), (-0.18, 0.40, 0.44), (-0.40, 0.40, 0.44),
                          (-0.46, -0.36, 0.86), (-0.32, -0.36, 0.86), (-0.32, 0.36, 0.86), (-0.46, 0.36, 0.86)])
    for s in (-1, 1):
        y0, y1 = (0.28, 0.40) if s > 0 else (-0.40, -0.28)
        b.box('chair_dark', -0.30, 0.34, y0, y1, 0.44, 0.62)
    return b


def m_bloom():             # red "Bloom"-type hooded lounge chair (photos): open horseshoe shell, plum seat
    b = MB()
    b.cyl('dark_metal', 0.24, 0.0, 0.08, n=10)
    b.cyl('dark_metal', 0.05, 0.08, 0.22, n=6)
    b.cyl('magenta', 0.34, 0.22, 0.42, n=12, sx=1.0, sy=0.95)          # seat cushion
    rows = []
    # (z, r, half-opening at the front in degrees): low rows wrap round to the armrests, the hood narrows upward
    prof = [(0.22, 0.40, 62), (0.42, 0.46, 58), (0.62, 0.47, 70), (0.85, 0.44, 95), (1.02, 0.36, 112), (1.12, 0.24, 125)]
    n = 12
    for z, r, op in prof:
        a0, a1 = math.radians(op), math.radians(360 - op)
        rows.append([(-0.06 + r * math.cos(a0 + (a1 - a0) * k / n), r * 0.95 * math.sin(a0 + (a1 - a0) * k / n), z)
                     for k in range(n + 1)])
    b.surf('red_chair', rows)
    return b


def m_pouf():              # white round pouf / footstool (photos)
    return MB().lathe('white', [(0.33, 0.0), (0.35, 0.08), (0.34, 0.30), (0.26, 0.40)], n=12)


def m_study_table():       # tall wood study table, top 2.35 x 1.10, h 1.05
    b = MB()
    b.box('wood_door', -1.175, 1.175, -0.55, 0.55, 1.00, 1.05)
    for sx in (-1, 1):
        b.box('dark_metal', sx * 0.95 - 0.04, sx * 0.95 + 0.04, -0.40, 0.40, 0.0, 1.0)   # panel-ish leg frames
        b.box('dark_metal', sx * 0.95 - 0.04, sx * 0.95 + 0.04, -0.45, 0.45, 0.0, 0.04)
    b.box('dark_metal', -0.95, 0.95, -0.03, 0.03, 0.30, 0.36)                            # stretcher
    return b


def m_stool():             # bar stool, seat 0.75
    b = MB()
    b.cyl('dark_metal', 0.20, 0.0, 0.02, n=8)
    b.cyl('dark_metal', 0.025, 0.02, 0.70, n=4)
    b.cyl('dark_metal', 0.19, 0.70, 0.76, n=10)
    return b


def m_sofa(L):             # lime sofa, length L (along local y), depth 0.82, front +x
    def f():
        b = MB(); h = L / 2
        b.box('accent_lime', -0.41, 0.41, -h, h, 0.08, 0.44)
        b.box('accent_lime', -0.41, -0.19, -h, h, 0.44, 0.80)
        for s in (-1, 1):
            y0, y1 = (h - 0.16, h) if s > 0 else (-h, -h + 0.16)
            b.box('accent_lime', -0.19, 0.41, y0, y1, 0.44, 0.62)
        b.box('dark_metal', -0.36, 0.36, -h + 0.1, h - 0.1, 0.0, 0.08)
        return b
    return f


def m_oval_table(a, bb):   # white oval table with pedestal, axes a (x) x bb (y), h 0.74
    def f():
        b = MB()
        b.cyl('white', 0.5, 0.71, 0.74, n=20, sx=a, sy=bb)
        b.cyl('white', 0.05, 0.04, 0.71, n=6)
        b.cyl('white', 0.28, 0.0, 0.04, n=12)
        return b
    return f


def m_cafe_table():        # round white cafe table r 0.38 (photo: white top + white pedestal)
    b = MB()
    b.cyl('white', 0.38, 0.715, 0.745, n=14, bot=True)
    b.cyl('white', 0.035, 0.03, 0.715, n=4)
    b.cyl('white', 0.25, 0.0, 0.03, n=10)
    return b


def m_shell_chair(shell, legs):   # moulded shell chair on 4 thin legs (photo: dark or white shells)
    def f():
        b = MB()
        for sx in (-1, 1):                                            # 4 splayed thin legs
            for sy in (-1, 1):
                b.post(legs, (sx * 0.22, sy * 0.21, 0.0), (sx * 0.17, sy * 0.17, 0.44))
        b.hexa(shell, [(-0.23, -0.23, 0.44), (0.24, -0.22, 0.44), (0.24, 0.22, 0.44), (-0.23, 0.23, 0.44),
                       (-0.23, -0.23, 0.47), (0.24, -0.22, 0.47), (0.24, 0.22, 0.47), (-0.23, 0.23, 0.47)])
        b.hexa(shell, [(-0.25, -0.22, 0.46), (-0.21, -0.22, 0.46), (-0.21, 0.22, 0.46), (-0.25, 0.22, 0.46),
                       (-0.33, -0.21, 0.86), (-0.29, -0.21, 0.86), (-0.29, 0.21, 0.86), (-0.33, 0.21, 0.86)])
        return b
    return f


def m_disc(r, mk='light'):   # flush downlight disc (top at z 0, hangs 0.03 below)
    def f():
        return MB().disc(mk, r, -0.012, n=12)
    return f


def m_pendant(r):            # big pendant disc: white rim + glowing underside; origin = top of the rim
    def f():
        b = MB()
        b.lathe('white', [(r, -0.10), (r, 0.0), (r * 0.25, 0.04)], n=20, cap_top=True)
        b.cyl('light', r - 0.03, -0.11, -0.10, n=20, bot=True)
        return b
    return f


def m_rod(L):
    def f():
        return MB().box('steel', -0.006, 0.006, -0.006, 0.006, 0.0, L)
    return f


def m_blade():             # plain wayfinding blade sign 0.60 x 0.22 (projects along +x from the wall)
    b = MB()
    b.box('sign_bg', 0.04, 0.64, -0.02, 0.02, -0.11, 0.11)
    b.box('dark_metal', 0.0, 0.06, -0.015, 0.015, -0.03, 0.03)
    b.box('sign_text', 0.12, 0.56, -0.022, 0.022, -0.012, 0.012)     # lit stripe (plain plate, no invented text)
    return b


# ------------------------------------------------------------------------------------------------------------ builders
def _lounge_runs(PU):
    r = PU['furniture']['lounge_red_top']
    runs = [(r[0], r[1]), (r[2], r[3])]
    for i, (a, b) in enumerate(runs):
        tu, tv = _unit(b[0] - a[0], b[1] - a[1]); fwd = (-tv, tu) if tu > 0 else (tv, -tu)   # toward +v (atrium)
        if fwd[1] < 0: fwd = (-fwd[0], -fwd[1])
        L = math.hypot(b[0] - a[0], b[1] - a[1]); n = 7; step = (L - 0.7) / (n - 1)
        for k in range(n):
            d = 0.35 + k * step
            u, v = a[0] + tu * d + fwd[0] * 0.15, a[1] + tv * d + fwd[1] * 0.15
            if k % 2 == 0: place('armchair_red', m_red_armchair, u, v, fwd)
            else: place('side_table', m_side_table, u, v, fwd)
        mu, mv = (a[0] + b[0]) / 2 + fwd[0] * 0.15, (a[1] + b[1]) / 2 + fwd[1] * 0.15
        col(f'lounge_red_{i}', mu, mv, (tu, tv), L + 0.05, 0.76)


# traced from the plan raster (colour blobs, both clusters averaged): u relative to the lounge_dark bbox min u; v as an
# offset from the frontage line (the rows follow the wall)
DARK_TOP = [0.58, 2.13, 3.66, 5.03]; DARK_TOP_V = 0.82
DARK_BOT = [0.50, 2.10, 3.47, 4.99]; DARK_BOT_V = 2.00
DARK_TAB = [(1.28, 1.42), (4.27, 1.51)]


def _lounge_dark(G):
    fr = G.L['perimeter']['frontage']['pts']
    for i, (p, q) in enumerate(G.PU['furniture']['lounge_dark']):
        u0 = min(p[0], q[0])
        def at(du, dv):
            return u0 + du, _vline(fr, u0 + du) + dv
        for k, du in enumerate(DARK_TOP):
            fw = _unit(0.15 * (1 if k < 2 else -1), 1.0); u, v = at(du, DARK_TOP_V)
            place('lounge_dark', m_lounge_dark, u, v, fw)
            col(f'lounge_dark_{i}_t{k}', u, v, fw, 0.84, 0.82)
        for k, du in enumerate(DARK_BOT):
            fw = _unit(0.2 * (1 if k < 2 else -1), -1.0); u, v = at(du, DARK_BOT_V)
            place('lounge_dark', m_lounge_dark, u, v, fw)
            col(f'lounge_dark_{i}_b{k}', u, v, fw, 0.84, 0.82)
        for k, (du, dv) in enumerate(DARK_TAB):
            u, v = at(du, dv)
            place('side_table', m_side_table, u, v)
            col(f'lounge_dark_{i}_tab{k}', u, v, (1, 0), 0.5, 0.5, 0.0, 0.6)


def _study_tables(PU):
    for i, (p, q) in enumerate(PU['furniture']['tables_8ft']):
        cu, cv = (p[0] + q[0]) / 2, (p[1] + q[1]) / 2
        place('study_table', m_study_table, cu, cv, (1, 0))
        col(f'study_table_{i}', cu, cv, (1, 0), 2.4, 1.15, 0.0, 1.05)
        for s in (-1, 1):
            for du in (-0.75, 0.0, 0.75):
                place('stool', m_stool, cu + du, cv + s * 0.80, (0, -s))
            col(f'stools_{i}_{s + 1}', cu, cv + s * 0.80, (1, 0), 1.95, 0.45, 0.0, 0.8)


# sofa group layout, traced from the plan raster (colour blobs, both groups averaged) relative to the sofa_groups bbox
# centre: ovals (centre, axis u, axis v) with their chairs (offset from the oval centre, facing)
SOFA_OVALS = [((-2.31, -0.27), 0.92, 1.12, [((0.10, -0.82), (0, 1)), ((0.14, 0.92), (0, -1))]),
              ((-0.13, -1.36), 1.54, 0.88, [((-0.55, -0.60), (0, 1)), ((0.0, -0.62), (0, 1)), ((0.55, -0.60), (0, 1))]),
              ((-0.25, 1.28), 1.50, 0.88, [((-0.55, 0.60), (0, -1)), ((0.0, 0.62), (0, -1)), ((0.55, 0.60), (0, -1))])]
SOFA_MAIN = [((-0.23, -0.42), (0, -1)), ((-0.23, 0.36), (0, 1))]      # back to back, length 2.9, depth 0.78
SOFA_ANGLED = [((2.02, -0.74), (0.866, -0.5)), ((1.87, 1.0), (0.77, 0.64))]   # (centre, direction of the long axis)


def _sofa_groups(PU):
    groups = PU['furniture']['sofa_groups']
    east = max(range(len(groups)), key=lambda i: groups[i][0][0] + groups[i][1][0])
    for i, (p, q) in enumerate(groups):
        cu, cv = (p[0] + q[0]) / 2, (p[1] + q[1]) / 2
        ang_du = -0.3 if i == east else 0.0                           # lead: more room at the main-door in-point
        k = 0
        for j, ((du, dv), a, bb, chairs) in enumerate(SOFA_OVALS):
            ou, ov = cu + du, cv + dv
            if bb > a: place('oval_v', m_oval_table(0.92, 1.12), ou, ov, (1, 0))
            else: place('oval_h', m_oval_table(1.52, 0.88), ou, ov, (1, 0))
            col(f'sofa_{i}_oval{j}', ou, ov, (1, 0), a, bb, 0.0, 1.0)
            for (eu, ev), fw in chairs:
                key = 'shell_dark' if k % 2 else 'shell_white'
                place(key, m_shell_chair('chair_dark', 'steel') if k % 2 else m_shell_chair('white', 'steel'),
                      ou + eu, ov + ev, fw)
                col(f'sofa_{i}_ch{k}', ou + eu, ov + ev, fw, 0.5, 0.5); k += 1
        for (du, dv), fw in SOFA_MAIN:
            place('sofa_lime_29', m_sofa(2.9), cu + du, cv + dv, fw)
        col(f'sofa_{i}_main', cu - 0.23, cv - 0.03, (1, 0), 2.95, 1.6)
        for j, ((du, dv), ax) in enumerate(SOFA_ANGLED):
            fw = (-ax[1], ax[0])
            if fw[0] < 0: fw = (-fw[0], -fw[1])          # seats open toward +u (the V's mouth)
            place('sofa_lime_16', m_sofa(1.6), cu + du + ang_du, cv + dv, fw)
            col(f'sofa_{i}_ang{j}', cu + du + ang_du, cv + dv, fw, 0.8, 1.62)


def _cafe_seating(PU):
    A, B, C, D = PU['cafe_seating']
    su = (B[0] - A[0], B[1] - A[1]); sv = (D[0] - A[0], D[1] - A[1])
    def at(s, t): return (A[0] + su[0] * s + sv[0] * t, A[1] + su[1] * s + sv[1] * t)
    # the 10 tables of the plan raster (teal blobs; rect coords s along A->B, t along A->D); row 2 has 4 chairs
    st = [(0.182, 0.113), (0.423, 0.118), (0.668, 0.137), (0.913, 0.173),
          (0.274, 0.499), (0.516, 0.524), (0.771, 0.564),
          (0.190, 0.864), (0.456, 0.887), (0.753, 0.908)]
    fw_s = _unit(*su); fw_t = _unit(*sv)
    dropped = 0
    for k, (s, t) in enumerate(st):
        u, v = at(s, t)
        # tables near the helix foot: nudge (<= 0.3 m, plan tolerance) away from the clear zone
        for _ in range(6):
            if zone_gap(u, v) >= 0.62: break
            u += fw_s[0] * 0.05; v += fw_s[1] * 0.05
        place('cafe_table', m_cafe_table, u, v)
        col(f'cafe_tab_{k}', u, v, fw_s, 0.8, 0.8, 0.0, 1.0)
        seats = [(sgn * fw_s[0], sgn * fw_s[1]) for sgn in (-1, 1)]
        if 4 <= k <= 6:                                               # middle row: 2 more chairs across
            seats += [(sgn * fw_t[0], sgn * fw_t[1]) for sgn in (-1, 1)]
        for j, (eu, ev) in enumerate(seats):
            cu_, cv_ = u + eu * 0.62, v + ev * 0.62
            if zone_gap(cu_, cv_) < 0.42:
                dropped += 1; continue
            key = 'shell_dark' if (k + j) % 2 else 'shell_white'
            place(key, m_shell_chair('chair_dark', 'steel') if key == 'shell_dark' else m_shell_chair('white', 'steel'),
                  cu_, cv_, (-eu, -ev))
            col(f'cafe_ch_{k}_{j}', cu_, cv_, (-eu, -ev), 0.52, 0.5, 0.0, 0.8)
    return dropped


def _bloom(G):
    """Red Bloom chairs + white poufs at the helix foot (photo-based), on two arcs round the helix centre, north of the
    bottom flight, clear of its first treads."""
    st = G.L['stairs']['helix']; hc = st['centre']; tail = st['tail']
    tr = [((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) for a, b in st['first_treads']]
    foot = (sum(p[0] for p in tr) / 3, sum(p[1] for p in tr) / 3)
    walk = _unit(tr[2][0] - tr[0][0], tr[2][1] - tr[0][1])          # walking direction up the first treads
    approach = (foot[0] - walk[0] * 1.6, foot[1] - walk[1] * 1.6)    # where you stand before the first tread
    # (radius from the helix centre, angle in degrees from +u toward -v, facing tweak in degrees)
    spec = [(5.3, 62, 15), (5.4, 86, -25), (5.3, 110, 30),
            (7.4, 44, -20), (7.3, 62, 25), (7.5, 79, -15), (7.3, 96, 20), (7.4, 113, -30),
            (9.6, 54, 0), (9.5, 69, 35), (9.7, 84, -20), (9.5, 99, 10), (9.6, 114, 25)]
    chairs = []
    for k, (r, ang, tw) in enumerate(spec):
        a = math.radians(ang); u = hc[0] + r * math.cos(a); v = hc[1] - r * math.sin(a)
        if _poly_dist((u, v), tail) < 1.2 or math.hypot(u - approach[0], v - approach[1]) < 2.0 \
                or math.hypot(u - foot[0], v - foot[1]) < 2.2 or zone_gap(u, v) < 0.6:
            continue
        # face roughly toward the helix (tangent-ish, alternating)
        base = math.atan2(hc[1] - v, hc[0] - u) + math.radians(tw + (40 if k % 2 else -40))
        fw = (math.cos(base), math.sin(base))
        place('bloom', m_bloom, u, v, fw)
        col(f'bloom_{k}', u, v, fw, 0.92, 0.90, 0.0, 0.9)
        chairs.append((u, v, fw))
    n_pouf = 0
    for k, (u, v, fw) in enumerate(chairs):
        if k % 3 == 2 or n_pouf >= 8: continue
        pu, pv = u + fw[0] * 0.95, v + fw[1] * 0.95
        if _poly_dist((pu, pv), tail) < 1.0 or math.hypot(pu - approach[0], pv - approach[1]) < 1.8 \
                or zone_gap(pu, pv) < 0.45: continue
        if any(math.hypot(pu - c[0], pv - c[1]) < 0.85 for c in chairs): continue
        place('pouf', m_pouf, pu, pv)
        col(f'pouf_{k}', pu, pv, (1, 0), 0.7, 0.7, 0.0, 0.8)
        n_pouf += 1
    return len(chairs), n_pouf


def _info_desk(PU):
    q = PU['info_desk']
    cu = sum(p[0] for p in q) / 4; cv = sum(p[1] for p in q) / 4
    e1 = (q[1][0] - q[0][0], q[1][1] - q[0][1]); e2 = (q[3][0] - q[0][0], q[3][1] - q[0][1])
    L1, L2 = math.hypot(*e1), math.hypot(*e2)
    ax = _unit(*e2) if L2 >= L1 else _unit(*e1)                      # long axis
    Ll, Ls = max(L1, L2), min(L1, L2)
    # front = side facing the atrium (toward +u: away from the concrete wall)
    fw = (ax[1], -ax[0]) if ax[1] < 0 else (-ax[1], ax[0])
    if fw[0] < 0: fw = (-fw[0], -fw[1])
    obox('F_info_desk_body', 'wall_dark', cu, cv, fw, Ls * 0.62, Ll * 0.92, FLOOR, 1.0)
    obox('F_info_desk_top', 'white', cu, cv, fw, Ls * 0.62 + 0.08, Ll * 0.92 + 0.08, 1.0, 1.05)
    # screen on the desk, facing the atrium
    su, sv = cu - fw[0] * 0.05, cv - fw[1] * 0.05
    obox('F_info_desk_screen', 'sign_bg', su, sv, fw, 0.04, 0.62, 1.15, 1.52)
    obox('F_info_desk_stand', 'dark_metal', su - fw[0] * 0.04, sv - fw[1] * 0.04, fw, 0.04, 0.06, 1.05, 1.16)
    col('info_desk', cu, cv, fw, Ls * 0.62 + 0.1, Ll * 0.92 + 0.1, 0.0, 1.05)


def _cafe(G):
    """Caffe Strega fit-out (inferred): counter behind the W storefront run, back bar along the drum, menu boards,
    espresso machine, pastry case, sign over the 3 m opening, a few tables in the E part."""
    cafe = G.L['rooms']['cafe']; sf = cafe['storefront']; poly = cafe['poly']
    drum = G.L['perimeter']['drum_in0']['pts']
    inside = (34.0, 20.0)
    # counter: straight, parallel to the storefront run sf[5] -> sf[7], 1.5 m behind it (toward the drum)
    a, b = sf[5], sf[7]
    tu, tv = _unit(b[0] - a[0], b[1] - a[1])
    nu, nv = (-tv, tu) if (-tv * (inside[0] - a[0]) + tu * (inside[1] - a[1])) > 0 else (tv, -tu)
    off = 1.5 + 0.35                                                  # counter centre line
    e_u, e_v = b[0] + nu * off - tu * 0.3, b[1] + nv * off - tv * 0.3  # E end of the counter
    Lc = 6.8
    cu, cv = e_u - tu * Lc / 2, e_v - tv * Lc / 2
    front = (-nu, -nv)                                                # customers' side = toward the storefront
    obox('F_cafe_counter', 'wood_door', cu, cv, front, 0.70, Lc, FLOOR, 1.0)
    obox('F_cafe_counter_top', 'white', cu + front[0] * 0.03, cv + front[1] * 0.03, front, 0.80, Lc + 0.06, 1.0, 1.05)
    col('cafe_counter', cu, cv, front, 0.8, Lc + 0.06, 0.0, 1.05)
    # pastry case on the E end of the counter
    pu, pv = e_u - tu * 1.0, e_v - tv * 1.0
    obox('F_cafe_pastry_base', 'steel', pu, pv, front, 0.62, 1.5, 1.05, 1.10)
    obox('F_cafe_pastry_case', 'glass', pu, pv, front, 0.60, 1.48, 1.10, 1.52)
    obox('F_cafe_register', 'sign_bg', e_u - tu * 2.6, e_v - tv * 2.6, front, 0.30, 0.36, 1.05, 1.30)
    # back bar: 0.62 deep, 1.2 m aisle behind the counter, clipped so it stays >= 0.25 m inside the drum glass
    bb_off = 0.35 + 1.2 + 0.31
    Lb = Lc - 0.4
    bu, bv = cu - front[0] * bb_off, cv - front[1] * bb_off
    dmin = min(_poly_dist((bu + tu * s - front[0] * 0.31, bv + tv * s - front[1] * 0.31), drum) for s in (-Lb / 2, 0, Lb / 2))
    if dmin < 0.3:
        bu, bv = bu + front[0] * (0.3 - dmin), bv + front[1] * (0.3 - dmin)
    obox('F_cafe_backbar', 'wall_dark', bu, bv, front, 0.62, Lb, FLOOR, 0.92)
    obox('F_cafe_backbar_top', 'white', bu, bv, front, 0.66, Lb + 0.04, 0.92, 0.95)
    col('cafe_backbar', bu, bv, front, 0.66, Lb + 0.04, 0.0, 0.95)
    obox('F_cafe_espresso', 'steel', bu + tu * 0.8, bv + tv * 0.8, front, 0.50, 0.85, 0.95, 1.45)
    obox('F_cafe_espresso_top', 'dark_metal', bu + tu * 0.8, bv + tv * 0.8, front, 0.52, 0.87, 1.45, 1.50)
    obox('F_cafe_grinder', 'dark_metal', bu - tu * 0.2, bv - tv * 0.2, front, 0.25, 0.22, 0.95, 1.40)
    # 2 menu boards hung from the cafe ceiling over the back bar, facing the counter
    ceil = _ceiling(bu, bv, NOMINAL['cafe'])
    for k, s in enumerate((-1.2, 1.2)):
        mu, mv = bu + tu * s + front[0] * 0.05, bv + tv * s + front[1] * 0.05
        obox(f'F_cafe_menu_{k}', 'sign_bg', mu, mv, front, 0.05, 1.7, 2.15, 3.05)
        for j in range(6):
            yy = 2.85 - j * 0.12
            w = 1.3 if j else 0.8
            obox(f'F_cafe_menu_{k}_l{j}', 'sign_text', mu + front[0] * 0.03, mv + front[1] * 0.03, front, 0.012,
                 w, yy, yy + (0.035 if j else 0.07))
        for j, d in enumerate((-0.7, 0.7)):
            obox(f'F_cafe_menu_{k}_rod{j}', 'steel', mu + tu * d, mv + tv * d, front, 0.012, 0.012, 3.05, ceil)
    # sign over the 3 m storefront opening (u 37.5 .. 40.5 on the segment poly toward the E curve)
    p0 = sf[-1]; p1 = next(p for p in poly if p[0] > p0[0] + 2.0 and p[1] < p0[1])
    du_, dv_ = _unit(p1[0] - p0[0], p1[1] - p0[1])
    t = (39.0 - p0[0]) / (du_ or 1e-9)
    ou, ov = p0[0] + du_ * t, p0[1] + dv_ * t
    out = (dv_, -du_) if (dv_ * (30 - ou) - du_ * (8 - ov)) > 0 else (-dv_, du_)   # toward the atrium
    bu2, bv2 = ou + out[0] * 0.05, ov + out[1] * 0.05             # shell's fascia: atrium face on the line
    obox('F_cafe_sign_band', 'sign_bg', bu2, bv2, out, 0.06, 3.4, 3.72, 4.32)
    text('F_cafe_sign_text', 'sign_text', 'Caffè Strega', bu2 + out[0] * 0.04, bv2 + out[1] * 0.04, 3.84, out, 0.36)
    # a few tables in the E part of the cafe, off the opening -> cafe door path
    door = G.L['doors']['cafe']['frame']; dm = ((door[0][0] + door[1][0]) / 2, (door[0][1] + door[1][1]) / 2)
    path = [(ou, ov), dm]
    n = 0
    for (u, v) in [(44.6, 14.4), (45.9, 15.9), (43.4, 16.9), (42.4, 15.0)]:
        if not G.pip(u, v, poly) or _poly_dist((u, v), poly, closed=True) < 0.9 or _poly_dist((u, v), path) < 1.6:
            continue
        place('cafe_table', m_cafe_table, u, v)
        for j, sgn in enumerate((-1, 1)):
            key = 'shell_dark' if j else 'shell_white'
            place(key, m_shell_chair('chair_dark', 'steel') if j else m_shell_chair('white', 'steel'),
                  u + sgn * 0.62, v, (-sgn, 0))
        col(f'cafe_in_set_{n}', u, v, (1, 0), 1.75, 0.80, 0.0, 1.0); n += 1
    # downlights in the cafe ceiling
    for i in range(30):
        for j in range(12):
            u, v = 27.5 + i * 2.2, 12.5 + j * 2.0
            if not G.pip(u, v, poly) or _poly_dist((u, v), poly, closed=True) < 0.7: continue
            h = _ceiling(u, v, NOMINAL['cafe'])
            if h > 4.5: continue
            place('downlight_s', m_disc(0.16), u, v, y=h - 0.005)
    return n


def _signs(G):
    L = G.L; PU = G.PU
    fr = L['perimeter']['frontage']['pts']
    # plain blade signs over each classroom door (projecting from the frontage wall into the arcade)
    for k, u in enumerate(PU['doors_top_u']):
        v = _vline(fr, u)
        place('blade', m_blade, u, v + 0.2, (0, 1), y=3.05)
    # EXIT signs just inside the 3 exterior doors (+ the main door), facing in
    for key in ('east_recess', 'west', 'cafe'):
        (a, b), (c, d) = L['doors'][key]['frame']
        mu, mv = (a + c) / 2, (b + d) / 2
        tu, tv = _unit(c - a, d - b)
        n = (-tv, tu)
        if n[0] * (30 - mu) + n[1] * (8 - mv) < 0: n = (tv, -tu)
        su, sv = mu + n[0] * 0.45, mv + n[1] * 0.45
        obox(f'F_exit_{key}', 'sign_bg', su, sv, n, 0.06, 0.42, 2.72, 2.95)
        obox(f'F_exit_{key}_rod', 'steel', su, sv, n, 0.012, 0.012, 2.95, _ceiling(su, sv, 3.6, y_from=2.96))
        text(f'F_exit_{key}_txt', 'sign_text', 'EXIT', su + n[0] * 0.04, sv + n[1] * 0.04, 2.76, n, 0.15)
    # "Auditorium 102" over the auditorium's E door pair (atrium side, u ~22.8, v 14..16) and its W door (lobby, u 4)
    aud = G.L['rooms']['aud_102']['poly']
    segs = list(zip(aud, aud[1:] + aud[:1]))
    def wall_u(v, east):
        us = [a[0] + (b[0] - a[0]) * (v - a[1]) / (b[1] - a[1]) for a, b in segs
              if (a[1] - v) * (b[1] - v) <= 0 and a[1] != b[1]]
        return max(us) if east else min(us)
    for tag, v, east in (('e', 15.0, True), ('w', 14.0, False)):
        fw = (1, 0) if east else (-1, 0)
        su = wall_u(v, east) + fw[0] * 0.06
        obox(f'F_aud102_sign_{tag}', 'sign_bg', su, v, fw, 0.04, 1.9, 2.72, 3.12)
        text(f'F_aud102_txt_{tag}', 'sign_text', 'Auditorium 102', su + fw[0] * 0.03, v, 2.83, fw, 0.2)


def _lights(G):
    """Arcade: flush downlights every 2.5 m (frontage-side row) + big pendant discs (IFACE-side row, photo ISEC_Atrium
    right / ISEC_Classroom); 3 pendants under the L2 plate at the cafe seating's E corner (outside the void)."""
    fr = G.L['perimeter']['frontage']['pts']; ifc = G.L['perimeter']['iface']['pts']
    nd = npd = 0
    u = 16.8
    while u < 52.3:
        vf = _vline(fr, u) + 0.2; vi = _vline(ifc, u)
        for frac in (0.28, 0.72):
            v = vf + (vi - vf) * frac
            h = _ceiling(u, v, NOMINAL['arcade'])
            if h > 5.0: continue
            place('downlight', m_disc(0.2), u, v, y=h - 0.005); nd += 1
        u += 2.5
    # pendants: between the downlight rows, over the lounge / study-table zones, every ~4.4 m
    u = 18.9
    k = 0
    while u < 51.5:
        vf = _vline(fr, u) + 0.2; vi = _vline(ifc, u)
        v = vf + (vi - vf) * 0.5
        h = _ceiling(u, v, NOMINAL['arcade'])
        if h <= 5.0:
            r = 0.6 if k % 2 == 0 else 0.45
            key = 'pendant_l' if r > 0.5 else 'pendant_m'
            y = h - 0.65
            place(key, m_pendant(r), u, v, y=y)
            place('rod_arcade', m_rod(0.65), u, v, y=y)
            npd += 1
        u += 4.4; k += 1
    # L2-plate pendants near the cafe seating's E corner (only where a ceiling <= 6 m is found or the plate is nominal)
    A, B, C, D = G.PU['cafe_seating']
    edge = G.L['void']['edge_default']
    for (s, t) in [(0.93, 0.75), (0.80, 0.93), (0.98, 0.40)]:
        uu = A[0] + (B[0] - A[0]) * s + (D[0] - A[0]) * t
        vv = A[1] + (B[1] - A[1]) * s + (D[1] - A[1]) * t
        if _poly_dist((uu, vv), edge) < 1.2: continue
        # outside the void = on the drum side of the edge polyline (farther from the IFACE than the edge)
        h = _ceiling(uu, vv, NOMINAL['l2'])
        if h > 6.0: continue
        y = h - 1.3
        place('pendant_l', m_pendant(0.6), uu, vv, y=y)
        place('rod_l2', m_rod(1.3), uu, vv, y=y)
        npd += 1
    return nd, npd


def build(bk, G, M, K):
    global _bk, _G, _M, _K
    _bk, _G, _M, _K = bk, G, M, K
    global _bvh, _zone
    _meshes.clear(); _n.clear(); _bvh = None; _zone = None
    PU = G.PU
    _lounge_runs(PU)
    _lounge_dark(G)
    _study_tables(PU)
    _sofa_groups(PU)
    ndrop = _cafe_seating(PU)
    nb, npf = _bloom(G)
    _info_desk(PU)
    nci = _cafe(G)
    _signs(G)
    nd, npd = _lights(G)
    print(f'[furniture] cafe chairs dropped at the helix foot {ndrop}, bloom {nb} + poufs {npf}, cafe inner sets {nci}, downlights {nd}, pendants {npd}')
