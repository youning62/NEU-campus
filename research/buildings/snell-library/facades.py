"""Headless Blender: rebuild every exterior facade of Snell Library above grade as real geometry (facade campaign
2026-12-23, research/FACADE_CAMPAIGN.md). Re-runnable and idempotent.

  blender -b assets/blender/core/snell-library.blend --python research/buildings/snell-library/facades.py [-- <out.blend>]
  blender -b assets/blender/core/snell-library.blend --python tools/blender/blend2glb.py -- assets/glb/core/snell-library.glb

Pipeline order (the .blend is shared with the undercroft lane):
  JS shell (tools/export-glb.mjs + glb2blend) -> undercroft/build_undercroft.py -> THIS SCRIPT -> blend2glb.
If the undercroft lane rebuilds the .blend from a fresh JS shell, run this script again afterwards.

What it does
 1. Removes the JS shell's flat facade walls, atlas-textured window panes, sills, pier strips, parapets and copings
    from the shared shell objects (precast, core-glass, dark metal), but only faces that lie on an exterior wall line
    (|d| <= 0.62 m) ABOVE that wall's protected height. Protected = everything that belongs to the undercroft lane:
    the open ground storey / arcades / entrance voids (below F2 4.45, the 4.6 arcade head or the 7.9 soffit, per the
    undercroft plan) and the dark granite plinth below the terrace level T = 1.1 (plinth object is never touched).
    Faces that straddle a protected height or zone end are bisected first, so the undercroft geometry stays whole.
    Faces the undercroft script added (not in the JS shell) are never deleted when --shell is given; without it the
    protected zones alone keep them (checked 2026-12-23: no undercroft face lies in the deletion band).
 2. Builds new walls with real openings: every window is a hole with reveals (0.25-0.45 m), a frame, mullions /
    transoms, glass set back, precast sills; ribbons with mullions and transoms; pier strips, fascia beams, tower
    reveals (projecting ledges), slot glazing, two-storey glazed tower base, loading-dock roll-up doors with ribs,
    parapet inner faces and copings; upper (set-back) block windows recessed into the BPDA walls.
 3. New objects (one draw call each): snell-library:fx-precast (material precast_grey = the kit precast map copy),
    snell-library:fx-glass (glassLit_blue_grey), snell-library:fx-frame (alu_dark_bronze). They are deleted and
    rebuilt on every run.

Coordinates: game metres x east, z south; Blender X = x, Y = -z, Z = up. Measurements: research/buildings/snell-library/spec.md
(section "Facade campaign 2026-12-23")."""
import bpy, bmesh, json, math, os, sys
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
ARGV = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
SHELL = None
if '--shell' in ARGV:
    SHELL = os.path.abspath(ARGV[ARGV.index('--shell') + 1]); del ARGV[ARGV.index('--shell'):ARGV.index('--shell') + 2]
OUT = os.path.abspath(ARGV[0]) if ARGV else bpy.data.filepath
SLUG = 'snell-library'
PLAN = json.load(open(os.path.join(ROOT, 'src/world/b/core/_site/snell-undercroft-plan.json')))
T = PLAN['levels']['T']; F2S = PLAN['levels']['F2']; SOFFIT = PLAN['levels']['soffit']

# ------------------------------------------------------------------ massing (same polygons as src/world/b/core/snell-library.js)
TOWER = [[68.2, 136.3], [65.3, 131.7], [64.0, 128.8], [61.2, 128.0], [60.8, 128.3], [59.8, 131.1], [61.1, 132.4], [64.2, 138.1]]
NW_WING = [[111.43, 112.66], [115.1, 119.6], [87.5, 134.2], [83.5, 127.3]]
ENTRY = [[83.5, 127.3], [87.5, 134.2], [72.2, 143.2], [68.2, 136.3]]
NE_WING = [[139.7, 132.5], [142.1, 137.3], [146.7, 146.3], [149.5, 151.7], [143.0, 154.9], [133.3, 136.0]]
SW_WING = [[74.08, 195.67], [83.17, 212.71], [89.7, 209.2], [80.91, 192.0]]
MAIN = [[89.5, 208.8], [80.3, 190.8], [76.9, 183.8], [80.1, 182.1], [72.6, 169.5], [69.6, 162.0], [73.1, 160.1], [61.9, 139.3], [64.2, 138.1], [68.2, 136.3],
        [72.2, 143.2], [87.5, 134.2], [115.1, 119.6], [125.9, 140.1], [133.3, 136.0], [143.0, 154.9], [144.5, 157.6], [136.9, 161.5],
        [138.1, 164.1], [131.0, 168.1], [131.9, 170.6], [125.6, 173.8], [126.4, 176.5], [120.0, 179.9], [121.8, 182.4], [114.2, 186.4],
        [115.0, 188.8], [107.9, 192.3], [109.2, 194.4], [102.2, 198.1], [103.5, 201.1]]
# key: (polygon, top of parapet, parapet height)
MASSES = {'main': (MAIN, 20.4, 0.9), 'nw': (NW_WING, 15.8, 0.9), 'ent': (ENTRY, 19.0, 1.0), 'ne': (NE_WING, 16.0, 0.9),
          'sw': (SW_WING, 15.6, 0.9), 'tow': (TOWER, 22.8, 0.7)}

# ------------------------------------------------------------------ vertical structure (spec.md, facade campaign section)
F2 = (6.05, 7.8); F3 = (10.1, 11.85); F4 = (14.8, 16.1); G = (1.7, 4.0); F5 = (16.6, 17.8)
RIB = (9.92, 11.89)          # entrance ribbons (Commons ref 05, 37.5 px/m: 9.92-11.89, transom 10.37)
ZONE_B, ZONE_C = 8.0, 12.0   # detail by height (FACADE_CAMPAIGN.md 2026-12-23): A below 8 m, B 8-12 m, C above 12 m
J = [9.85, 12.1, 14.35, 16.6, 18.85, 21.1]   # tower horizontal reveals above the 7.5-7.9 base band (refs 01/05)


class Edge:
    """wall line a->b (game x,z) with outward normal n; P(s, y, d) -> Blender coords"""
    def __init__(self, a, b, n=None, sign=1):
        self.a = a; self.b = b
        self.L = math.hypot(b[0] - a[0], b[1] - a[1])
        self.t = ((b[0] - a[0]) / self.L, (b[1] - a[1]) / self.L)
        self.n = n or ((self.t[1], -self.t[0]) if sign > 0 else (-self.t[1], self.t[0]))

    def P(self, s, y, d=0.0):
        x = self.a[0] + self.t[0] * s + self.n[0] * d; z = self.a[1] + self.t[1] * s + self.n[1] * d
        return (x, -z, y)

    def sd(self, x, z):
        dx, dz = x - self.a[0], z - self.a[1]
        return dx * self.t[0] + dz * self.t[1], dx * self.n[0] + dz * self.n[1]

    def s_of(self, p): return self.sd(p[0], p[1])[0]
    # Blender direction vectors
    def N(self): return (self.n[0], -self.n[1], 0.0)
    def Tv(self): return (self.t[0], -self.t[1], 0.0)


def poly_area(p): return sum(p[i][0] * p[(i + 1) % len(p)][1] - p[(i + 1) % len(p)][0] * p[i][1] for i in range(len(p))) / 2


def mass_edges(key):
    poly, top, ph = MASSES[key]
    sg = 1 if poly_area(poly) > 0 else -1
    return [Edge(poly[i], poly[(i + 1) % len(poly)], sign=sg) for i in range(len(poly))]


EDGES = {k: mass_edges(k) for k in MASSES}


def party_of(key, i):
    """(neighbour key, neighbour top) if edge i of mass key is a whole-edge party wall (same rule as the JS module)"""
    e = EDGES[key][i]
    for k2 in MASSES:
        if k2 == key: continue
        for f in EDGES[k2]:
            off = lambda p: abs((p[0] - e.a[0]) * e.t[1] - (p[1] - e.a[1]) * e.t[0])
            if off(f.a) > 0.3 or off(f.b) > 0.3: continue
            sa, sb = e.s_of(f.a), e.s_of(f.b)
            if min(e.L, max(sa, sb)) - max(0, min(sa, sb)) < e.L - 0.5: continue
            return k2, MASSES[k2][1]
    return None


# ------------------------------------------------------------------ protected heights per wall line: [(s0, s1, y)]
def W(u, v):
    FR = PLAN['frame']
    return (FR['o'][0] + u * FR['u'][0] + v * FR['v'][0], FR['o'][1] + u * FR['u'][1] + v * FR['v'][1])


def protect_segments(key, i):
    e = EDGES[key][i]; L = e.L; top = MASSES[key][1]; ph = MASSES[key][2]
    pt = party_of(key, i)
    if pt:
        if pt[1] > top: return [(0, L, top - ph - 0.05)], 'lower'      # only the parapet / coping zone is ours
        # wall exposed above the neighbour's roof. Round 6: it starts at the neighbour's roof membrane (top - parapet), not at
        # its coping. The neighbour has no parapet on this line, so starting at the coping left a slot of parapet height,
        # open to the sky, along every party line (e.g. main over the low wing).
        return [(0, L, pt[1] - MASSES[pt[0]][2] - 0.05)], 'upper'
    sp = SPECIAL.get((key, i))
    if sp: return sp(e), 'ext'
    return [(0, L, T)], 'ext'


VOID_U = (32.3, 47.0)    # round 4: NW void front opening in plan u (both solved Commons poses; was 33.7-46.7)


def _ent3(e):
    a, b = e.s_of(W(VOID_U[1], 0)), e.s_of(W(VOID_U[0], 0))   # NW entrance void (double height to the soffit)
    return [(0, a, F2S), (a, b, SOFFIT), (b, e.L, F2S)]


def _main0(e):
    s = e.s_of((80.91, 192.0))                            # SW wing covers this wall up to its 15.6 roof
    return [(0, s, 15.6), (s, e.L, F2S)]


def _dock(s0, s1):
    return lambda e: [(0, s0, T), (s0, s1, 0.12), (s1, e.L, T)]


SPECIAL = {
    ('nw', 3): lambda e: [(0, e.L, 4.6)],       # low-wing arcade (head 4.6)
    ('ent', 3): _ent3,
    ('main', 7): lambda e: [(0, e.L, F2S)],      # classroom porch behind the tower
    ('main', 6): lambda e: [(0, e.L, F2S)],      # e1 west arcade / cafe terrace
    ('main', 5): lambda e: [(0, e.L, F2S)],      # jog
    ('main', 4): lambda e: [(0, e.L, SOFFIT)],   # e2 double-height colonnade
    ('main', 3): lambda e: [(0, e.L, SOFFIT)],   # e3 west entrance
    ('main', 2): lambda e: [(0, e.L, F2S)],      # south jog (covered terrace)
    ('main', 1): lambda e: [(0, e.L, F2S)],      # e4 (covered terrace)
    ('main', 0): _main0,
    ('main', 13): _dock(1.2, 4.8),               # loading dock roll-up door
    ('ne', 5): _dock(1.6, 5.6),                  # second roll-up door
    # tower faces away from the entrance stair: rebuilt from grade (round 2: grey granite base, not the dark red-brown
    # shell plinth); the ENE face (0) keeps the undercroft lane's plinth block along it, the W face (6) the porch
    ('tow', 1): lambda e: [(0, e.L, 0.0)], ('tow', 2): lambda e: [(0, e.L, 0.0)], ('tow', 3): lambda e: [(0, e.L, 0.0)],
    ('tow', 4): lambda e: [(0, e.L, 0.0)], ('tow', 5): lambda e: [(0, e.L, 0.0)],
}


def protect_at(segs, s):
    for s0, s1, y in segs:
        if s0 - 1e-6 <= s <= s1 + 1e-6: return y
    return segs[0][2] if s < 0 else segs[-1][2]


# ================================================================== 1. remove the shell's facade faces
SHELL_OBJS = ['stone:#aaa9a8:3:2.05:4:#8e8d8c', 'core-glass', 'metal:#2c2d2f:0.5:0.6', 'stone:#5c5551:1.2:0.55:0:null']
ALL_LINES = [(k, i, EDGES[k][i]) + protect_segments(k, i) for k in MASSES for i in range(len(EDGES[k]))]
BAND = 0.62


def g_of(co):            # Blender co -> game x, z, y
    return co[0], -co[1], co[2]


def protect_here(x, z):
    """protected height at a point near a wall line (nearest line; coincident party lines: the lowest), or None"""
    c = []
    for k, i, e, segs, kind in ALL_LINES:
        s, d = e.sd(x, z)
        if s < -0.35 or s > e.L + 0.35 or abs(d) > BAND: continue
        c.append((abs(d), protect_at(segs, s)))
    if not c: return None
    dmin = min(a for a, _ in c)
    return min(y for a, y in c if a <= dmin + 0.05)


def shell_keys():
    """centroids (rounded, 1 cm) of the JS shell's faces per object, from --shell <shell.blend>"""
    if not SHELL: return None
    keys = {}
    with bpy.data.libraries.load(SHELL, link=False) as (src, dst):
        dst.objects = [f'{SLUG}:{n}' for n in SHELL_OBJS if f'{SLUG}:{n}' in src.objects]
    for o in dst.objects:
        if o is None: continue
        me = o.data; ks = set()
        for p in me.polygons:
            c = p.center; ks.add((round(c[0], 2), round(c[1], 2), round(c[2], 2)))
        keys[o.name] = ks
        bpy.data.objects.remove(o); bpy.data.meshes.remove(me)
    return keys


def strip_shell():
    keys = shell_keys()
    removed = {}
    for n in SHELL_OBJS:
        o = bpy.data.objects.get(f'{SLUG}:{n}')
        if not o: continue
        me = o.data
        bm = bmesh.new(); bm.from_mesh(me)
        # mark JS-shell faces (layer survives bisect)
        lay = bm.faces.layers.int.get('fx_shell') or bm.faces.layers.int.new('fx_shell')
        ks = keys.get(o.name) if keys else None
        for f in bm.faces:
            c = f.calc_center_median()
            f[lay] = 1 if (ks is None or (round(c[0], 2), round(c[1], 2), round(c[2], 2)) in ks) else 0
        # bisect faces near each line at its protected heights and zone ends
        for k, i, e, segs, kind in ALL_LINES:
            cuts_y = sorted(set(round(y, 4) for _, _, y in segs if y > 0.05))
            cuts_s = sorted(set(round(s, 4) for s0, s1, _ in segs for s in (s0, s1) if 0.01 < s < e.L - 0.01))
            for y in cuts_y:
                fs = [f for f in bm.faces if _in_band(f, e)]
                if fs: _bisect(bm, fs, (0, 0, y), (0, 0, 1))
            for s in cuts_s:
                fs = [f for f in bm.faces if _in_band(f, e)]
                if fs: _bisect(bm, fs, e.P(s, 0, 0), e.Tv())
        kill = []; spared = 0
        for f in bm.faces:
            x, z, y = g_of(f.calc_center_median())
            yp = protect_here(x, z)
            if yp is None or y <= yp + 0.005: continue
            if not f[lay]: spared += 1; continue
            kill.append(f)
        bmesh.ops.delete(bm, geom=kill, context='FACES')
        bm.faces.layers.int.remove(lay)
        bm.to_mesh(me); bm.free(); me.update()
        removed[o.name] = (len(kill), spared)
    print('[fx] removed shell facade faces', removed)


def _in_band(f, e):
    x, z, y = g_of(f.calc_center_median())
    s, d = e.sd(x, z)
    if not (-0.6 <= s <= e.L + 0.6 and abs(d) <= BAND + 0.3): return False
    # whole face extent must touch the band (big floor/soffit faces are skipped)
    for v in f.verts:
        xs, zs, _ = g_of(v.co); s2, d2 = e.sd(xs, zs)
        if abs(d2) > 3.0: return False
    return True


def _bisect(bm, faces, co, no):
    edges = list({ed for f in faces for ed in f.edges}); verts = list({v for f in faces for v in f.verts})
    bmesh.ops.bisect_plane(bm, geom=faces + edges + verts, dist=1e-5, plane_co=co, plane_no=no)


# ================================================================== 2. geometry builder
class Acc:
    def __init__(self): self.v = []; self.f = []; self.uv = []


ACC = {'pre': Acc(), 'glass': Acc(), 'frame': Acc(), 'joint': Acc()}


def _sub(a, b): return (a[0] - b[0], a[1] - b[1], a[2] - b[2])
def _cross(a, b): return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])
def _dot(a, b): return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]


def quad(m, pts, nrm, uvs=None):
    """add a polygon (3 or 4 pts) to material bucket m, wound so that its normal points along nrm"""
    A = ACC[m]
    c = _cross(_sub(pts[1], pts[0]), _sub(pts[2], pts[0]))
    if _dot(c, nrm) < 0: pts = pts[::-1]; uvs = uvs[::-1] if uvs else None
    i0 = len(A.v); A.v.extend(pts); A.f.append(list(range(i0, i0 + len(pts))))
    A.uv.append(uvs or [(0, 0)] * len(pts))


def box(m, F, s0, s1, y0, y1, d0, d1, faces='flrtb'):
    """box on edge frame F; faces: f front(d1) k back(d0) l(s0) r(s1) t(y1) b(y0). UVs in metres."""
    if s1 < s0: s0, s1 = s1, s0
    P = F.P; N = F.N(); Tt = F.Tv()
    if 'f' in faces: quad(m, [P(s0, y0, d1), P(s1, y0, d1), P(s1, y1, d1), P(s0, y1, d1)], N, [(s0, y0), (s1, y0), (s1, y1), (s0, y1)])
    if 'k' in faces: quad(m, [P(s0, y0, d0), P(s1, y0, d0), P(s1, y1, d0), P(s0, y1, d0)], (-N[0], -N[1], 0), [(s0, y0), (s1, y0), (s1, y1), (s0, y1)])
    if 'l' in faces: quad(m, [P(s0, y0, d0), P(s0, y0, d1), P(s0, y1, d1), P(s0, y1, d0)], (-Tt[0], -Tt[1], 0), [(d0, y0), (d1, y0), (d1, y1), (d0, y1)])
    if 'r' in faces: quad(m, [P(s1, y0, d0), P(s1, y0, d1), P(s1, y1, d1), P(s1, y1, d0)], Tt, [(d0, y0), (d1, y0), (d1, y1), (d0, y1)])
    if 't' in faces: quad(m, [P(s0, y1, d0), P(s1, y1, d0), P(s1, y1, d1), P(s0, y1, d1)], (0, 0, 1), [(s0, d0), (s1, d0), (s1, d1), (s0, d1)])
    if 'b' in faces: quad(m, [P(s0, y0, d0), P(s1, y0, d0), P(s1, y0, d1), P(s0, y0, d1)], (0, 0, -1), [(s0, d0), (s1, d0), (s1, d1), (s0, d1)])


class Run:
    """one exterior wall run: wall plane d = 0 from its per-segment bottom to y1, with rectangular openings"""
    def __init__(self, key, i, segs, y1, F=None):
        self.key = key; self.i = i; self.F = F or EDGES[key][i]; self.segs = segs; self.y1 = y1; self.holes = []

    def bottom(self, s): return protect_at(self.segs, s)

    def wall(self):
        F = self.F; L = F.L
        xs = {0.0, L}
        for s0, s1, _ in self.segs: xs.update([max(0, min(L, s0)), max(0, min(L, s1))])
        for h in self.holes: xs.update([max(0, min(L, h[0])), max(0, min(L, h[1]))])
        xs = sorted(xs)
        N = F.N()
        for x0, x1 in zip(xs, xs[1:]):
            if x1 - x0 < 1e-4: continue
            xm = (x0 + x1) / 2; yb = self.bottom(xm)
            hs = [h for h in self.holes if h[0] < xm < h[1]]
            ys = sorted({yb, self.y1} | {max(yb, min(self.y1, y)) for h in hs for y in (h[2], h[3])})
            run0 = None
            cells = []
            for y0, y1 in zip(ys, ys[1:]):
                if y1 - y0 < 1e-4: continue
                ym = (y0 + y1) / 2
                solid = not any(h[2] < ym < h[3] for h in hs)
                cells.append((y0, y1, solid))
            # merge vertical runs of solid cells
            k = 0
            while k < len(cells):
                if not cells[k][2]: k += 1; continue
                y0 = cells[k][0]
                while k + 1 < len(cells) and cells[k + 1][2]: k += 1
                y1 = cells[k][1]; k += 1
                quad('pre', [F.P(x0, y0), F.P(x1, y0), F.P(x1, y1), F.P(x0, y1)], N, [(x0, y0), (x1, y0), (x1, y1), (x0, y1)])

    # ---------------------------------------------------------- openings
    def hole(self, s0, s1, ya, yb, r, bottom=True, top=True, sides=True):
        """opening with precast reveals of depth r; returns nothing (fill separately)"""
        F = self.F
        if s1 < s0: s0, s1 = s1, s0
        self.holes.append((s0, s1, ya, yb))
        P = F.P; Tt = F.Tv()
        if sides:
            quad('pre', [P(s0, ya, -r), P(s0, ya, 0), P(s0, yb, 0), P(s0, yb, -r)], Tt, [(-r, ya), (0, ya), (0, yb), (-r, yb)])
            quad('pre', [P(s1, ya, -r), P(s1, ya, 0), P(s1, yb, 0), P(s1, yb, -r)], (-Tt[0], -Tt[1], 0), [(-r, ya), (0, ya), (0, yb), (-r, yb)])
        if top: quad('pre', [P(s0, yb, -r), P(s1, yb, -r), P(s1, yb, 0), P(s0, yb, 0)], (0, 0, -1), [(s0, -r), (s1, -r), (s1, 0), (s0, 0)])
        if bottom: quad('pre', [P(s0, ya, -r), P(s1, ya, -r), P(s1, ya, 0), P(s0, ya, 0)], (0, 0, 1), [(s0, -r), (s1, -r), (s1, 0), (s0, 0)])

    def glazing(self, s0, s1, ya, yb, r, vs=(), hs=(), fw=0.06, mw=0.05, fd=0.05, md=0.07, hw=None):
        """glass at depth r with a perimeter frame (fw wide, fd proud of the glass), vertical mullions at s positions vs
        and horizontal transoms at heights hs (hw = transom height, default mw)"""
        F = self.F
        if s1 < s0: s0, s1 = s1, s0
        g = -r
        quad('glass', [F.P(s0, ya, g), F.P(s1, ya, g), F.P(s1, yb, g), F.P(s0, yb, g)], F.N(), [(s0, ya), (s1, ya), (s1, yb), (s0, yb)])
        hw = hw or mw
        if ya >= ZONE_C:
            # zone C (floor 4 up, owner standard 2026-12-23): inset panel with a simple flat frame, no small mullions;
            # only heavy bars (slab / reveal bars, hw >= 0.1) stay as relief
            for a, b, c, d in ((s0, s0 + fw, ya, yb), (s1 - fw, s1, ya, yb), (s0 + fw, s1 - fw, yb - fw, yb), (s0 + fw, s1 - fw, ya, ya + fw)):
                box('frame', F, a, b, c, d, g, g + 0.02, 'f')
            for y in hs:
                if hw >= 0.1: box('frame', F, s0 + fw, s1 - fw, y - hw / 2, y + hw / 2, g, g + md, 'ftb')
            return
        # perimeter frame: front + inner side faces
        box('frame', F, s0, s0 + fw, ya, yb, g, g + fd, 'fr')
        box('frame', F, s1 - fw, s1, ya, yb, g, g + fd, 'fl')
        box('frame', F, s0 + fw, s1 - fw, yb - fw, yb, g, g + fd, 'fb')
        box('frame', F, s0 + fw, s1 - fw, ya, ya + fw, g, g + fd, 'ft')
        for y in hs: box('frame', F, s0 + fw, s1 - fw, y - hw / 2, y + hw / 2, g, g + md, 'ftb')
        for s in vs:
            # split around transoms so the bars don't overlap
            ys = [ya + fw] + [v for y in hs for v in (y - hw / 2, y + hw / 2)] + [yb - fw]
            for y0, y1 in zip(ys[0::2], ys[1::2]): box('frame', F, s - mw / 2, s + mw / 2, y0, y1, g, g + md, 'flr')

    def sill(self, s0, s1, ya, r, h=0.1, proj=0.06, ext=0.08):
        if s1 < s0: s0, s1 = s1, s0
        box('pre', self.F, s0 - ext, s1 + ext, ya - h, ya, -r, proj, 'flrtb')

    def lite(self, s0, s1, ya, yb, r=0.25, vent=0.22, transom=None):
        """punched window: hole, reveals, frame, narrow vent mullion at vent * width from the left (seen from outside)"""
        self.hole(s0, s1, ya, yb, r, bottom=False)
        w = abs(s1 - s0); lo = min(s0, s1)
        vs = [lo + w * vent] if (vent and ya < ZONE_B) else []     # vent mullion only in zone A
        self.glazing(s0, s1, ya, yb, r - 0.0, vs=vs, hs=[transom] if transom else [])

    def group(self, sc, n, w, pitch, rows, r=0.25, vent=0.22, sill=True, transom=None):
        """n lites of width w at pitch, centred at sc; one row per (ya, yb) with a continuous precast sill"""
        s0 = sc - ((n - 1) * pitch + w) / 2
        for ya, yb in rows:
            for k in range(n): self.lite(s0 + k * pitch, s0 + k * pitch + w, ya, yb, r, vent, transom)
            if sill: self.sill(s0, s0 + (n - 1) * pitch + w, ya, r)

    def lites(self, spans, row, r=0.25, vent=0.22, sill=True):
        for s0, s1 in spans: self.lite(s0, s1, row[0], row[1], r, vent)
        if sill: self.sill(min(min(a, b) for a, b in spans), max(max(a, b) for a, b in spans), row[0], r)

    def ribbon(self, s0, s1, ya, yb, n, r=0.3, transom=None, sill=True, mw=0.06):
        if s1 < s0: s0, s1 = s1, s0
        self.hole(s0, s1, ya, yb, r, bottom=not sill)
        du = (s1 - s0) / n
        self.glazing(s0, s1, ya, yb, r, vs=[s0 + du * k for k in range(1, n)], hs=[transom] if transom else [], fw=0.07, mw=mw, md=0.08)
        if sill: self.sill(s0, s1, ya, r, h=0.14, proj=0.08, ext=0.1)

    def pier(self, s0, s1, y0, y1, dp=0.06, faces='flrt'):
        box('pre', self.F, s0, s1, y0, y1, 0, dp, faces + ('b' if y0 > 0.2 else ''))

    def band(self, s0, s1, y0, y1, dp=0.08, faces='flrtb'):
        box('pre', self.F, s0, s1, y0, y1, 0, dp, faces)


def tower_ledge(F, s0, s1, y, dp=0.045, h=0.10, wash=0.035, gap=0.03):
    """round 3 (Commons 01): tower course ledge that reads at plaza distance. Front face dp (4.5 cm) proud, h tall;
    a sloped weathering top (rises wash towards the wall) that catches the sky light; flat soffit underneath; and a
    recessed dark shadow joint (gap tall, 4 mm proud) right below, standing in for the shadow line under the ledge."""
    y0, y1 = y - h / 2, y + h / 2
    box('pre', F, s0, s1, y0, y1, 0, dp, 'flrb')
    P = F.P
    t = F.N(); up = (t[0] * wash, t[1] * wash, dp)            # wash normal: outward tilt of the vertical
    n = (up[0] / (wash * wash + dp * dp) ** 0.5, up[1] / (wash * wash + dp * dp) ** 0.5, dp / (wash * wash + dp * dp) ** 0.5)
    quad('pre', [P(s0, y1, dp), P(s1, y1, dp), P(s1, y1 + wash, 0), P(s0, y1 + wash, 0)], n, [(s0, 0), (s1, 0), (s1, dp), (s0, dp)])
    Tt = F.Tv()
    for sx, sgn in ((s0, -1), (s1, 1)):                       # triangular ends of the wash
        quad('pre', [P(sx, y1, 0), P(sx, y1, dp), P(sx, y1 + wash, 0)], (sgn * Tt[0], sgn * Tt[1], 0), [(0, 0), (dp, 0), (0, wash)])
    box('joint', F, s0, s1, y0 - gap, y0, 0, 0.004, 'f')


RUNS = {}


def run(key, i):
    """the Run for edge i of mass key (created on first use, with its protected bottom and top)"""
    if (key, i) in RUNS: return RUNS[(key, i)]
    segs, kind = protect_segments(key, i)
    R = Run(key, i, segs, MASSES[key][1]); R.kind = kind
    RUNS[(key, i)] = R
    return R


# ================================================================== 3. facade layouts (s = metres from edge start a)
def layouts():
    # ---------------- NW low wing, north face (plaza): 5 bays x 6.31 over the arcade (owner photo snell-33, Commons 01)
    R = run('nw', 3); L = R.F.L; bw = L / 5
    for k in range(5):
        R.group((k + 0.5) * bw, 3, 1.3, 1.95, [F2, F3], r=0.28)
    for k in range(1, 5): R.pier(k * bw - 0.35, k * bw + 0.35, 5.3, MASSES['nw'][1] - 0.02, 0.06)
    R.band(0, L, 4.6, 5.3, 0.10, 'flrb')                 # arcade fascia beam
    # NE end of the low wing
    R = run('nw', 0); R.group(R.F.L / 2, 2, 1.3, 1.95, [F2, F3], r=0.28)

    # ---------------- NW entrance block (Commons ref 05 rectified at 35 px/m, s from the tower end)
    for k in MASSES:
        for i in range(len(EDGES[k])):
            if protect_segments(k, i)[1] != 'lower': run(k, i)      # every exposed wall line gets a wall
    R = run('ent', 3); L = R.F.L
    f4 = [(15.25, 16.45), (13.36, 14.56), (11.42, 12.65), (9.50, 10.73), (6.76, 7.99), (4.88, 6.07), (2.96, 4.16), (1.07, 2.30)]
    R.lites(f4[:4], F4, r=0.25, vent=0); R.lites(f4[4:], F4, r=0.25, vent=0)
    R.ribbon(0.95, 16.45, RIB[0], RIB[1], 11, r=0.32, transom=10.37)
    R.pier(0.0, 0.95, F2S, MASSES['ent'][1] - 0.02, 0.12)
    pl = R.F.s_of(W(VOID_U[0], 0))                       # round 4: left pier u 31.4-32.3 (Commons 01/05 solved poses)
    R.pier(pl, min(L, pl + 0.9), F2S, MASSES['ent'][1] - 0.02, 0.12)
    R.pier(8.42, 9.05, 13.6, 17.0, 0.05)                 # pilaster between the two F4 groups
    s0, s1 = R.F.s_of(W(VOID_U[1], 0)), R.F.s_of(W(VOID_U[0], 0))
    R.band(s0, s1, SOFFIT, SOFFIT + 0.16, 0.08, 'flrb')  # soffit edge
    box('frame', R.F, 16.8, 17.2, MASSES['ent'][1], MASSES['ent'][1] + 0.45, 0.05, 0.35)   # parapet floodlight (refs 00/01/05)

    # ---------------- NW corner tower (refs 01/05, owner snell-34): slot glazing on the 0.5 m NW corner face, two-storey
    # glazed base on the N, NNE, WNW faces, ground window on the ENE face, projecting reveals every 2.25 m
    top = MASSES['tow'][1]
    R = run('tow', 3); R.hole(0, R.F.L, T + 0.15, top - 0.35, 0.45)
    R.glazing(0, R.F.L, T + 0.15, top - 0.35, 0.45, hs=[4.45, 7.6] + J, fw=0.05, hw=0.12, md=0.06)
    # round 2 (Commons 01): the base glazing is a two-storey glazed corner set INTO the tower, slightly recessed (0.12),
    # with granite corner piers (0.3-0.35) left standing at the outer corners; it wraps the slot corner. Slim frames.
    for i, a_, b_ in ((1, 0.40, 0.30), (2, 0.30, 0.0), (4, 0.0, 0.35)):
        R = run('tow', i); L = R.F.L
        a, b = a_, L - b_
        R.hole(a, b, T + 0.15, 6.9, 0.12, bottom=True)
        n = 2 if (b - a) > 2.2 else 1
        R.glazing(a, b, T + 0.15, 6.9, 0.12, vs=[a + (b - a) * k / n for k in range(1, n)], hs=[4.45], fw=0.05, mw=0.05, hw=0.22, md=0.06)
    R = run('tow', 0)
    R.hole(0.45, 4.35, T + 0.15, 4.3, 0.2); R.glazing(0.45, 4.35, T + 0.15, 4.3, 0.2, vs=[1.75, 3.05], hs=[3.4], fw=0.07)
    R = run('tow', 6); R.group(3.25, 1, 0.9, 1, [F3, F4], r=0.25, vent=0)
    for i in (0, 1, 2, 4, 5, 6, 7):
        R = run('tow', i); L = R.F.L
        yb0 = 20.4 if i == 7 else 7.5
        if i != 7: tower_ledge(R.F, -0.02, L + 0.02, 7.6)                         # first reveal over the glazed base
        if i in (1, 2, 4, 5): R.band(-0.02, L + 0.02, 0.0, T, 0.025, 'flrt')     # grey granite base course (round 2: no red-brown plinth)
        for y in J:
            if y > yb0: tower_ledge(R.F, -0.02, L + 0.02, y)
        R.band(-0.03, L + 0.03, top - 0.35, top - 0.05, 0.06, 'flrb')   # cap band

    # ---------------- W side (Commons ref 04, owner snell-45, isec-exp-22)
    # e1 (main 6): s from (73.1,160.1); piers on the plan column lines v 4.4 / 10.6 / 16.8 / 22.55 (s = L - (v + 0.55))
    R = run('main', 6); L = R.F.L
    piers = [L - (v + 0.55) for v in (4.4, 10.6, 16.8, 22.55)]
    for k in range(3):
        c = (piers[k] + piers[k + 1]) / 2
        R.group(c, 3, 1.3, 1.95, [F2, F3]); R.group(c, 4, 1.05, 1.5, [F4], vent=0)
    R.group(L - 2.45, 1, 1.0, 1, [F2, F3, F4], vent=0)
    for sp in piers: R.pier(sp - 0.45, sp + 0.45, F2S + 0.1, MASSES['main'][1] - 0.02, 0.07)
    R.band(0, L, F2S, F2S + 0.1, 0.10, 'flrb')
    # jog e1 -> e2 (main 5) and porch face (main 7)
    R = run('main', 5); R.group(R.F.L / 2, 1, 1.0, 1, [F3, F4], vent=0); R.band(0, R.F.L, F2S, F2S + 0.1, 0.10, 'flrb')
    R = run('main', 7); R.group(R.F.L / 2, 1, 0.9, 1, [F3, F4], vent=0)
    # e2 (main 4) + e3 (main 3): 7.1 m bays between 1.2 m pilasters (columns below), F3 ribbon + F4 group of 4 per bay
    R = run('main', 4); L = R.F.L                     # s from (72.6,169.5) (e3 corner) to (69.6,162.0)
    R.ribbon(0.75, L - 0.6, RIB[0], RIB[1], 6, r=0.3, transom=10.37)
    R.group((0.75 + L - 0.6) / 2, 4, 1.0, 1.52, [F4], vent=0)
    R.band(0, L, SOFFIT, SOFFIT + 0.16, 0.08, 'flrb')
    R.pier(L - 0.6, L, SOFFIT + 0.16, MASSES['main'][1] - 0.02, 0.10)
    R = run('main', 3); L = R.F.L                     # s from (80.1,182.1) (jog corner) to (72.6,169.5); u = L - s
    for u in (0.2, 7.3): R.pier(L - u - 0.6, min(L, L - u + 0.6), SOFFIT + 0.16, MASSES['main'][1] - 0.02, 0.12)
    for u0, u1, n in ((0.8, 6.7, 7), (7.9, 14.1, 7)):
        R.ribbon(L - u1, L - u0, RIB[0], RIB[1], n, r=0.3, transom=10.37)
        R.group(L - (u0 + u1) / 2, 4, 1.0, 1.52, [F4], vent=0)
    R.band(0, L, SOFFIT, SOFFIT + 0.16, 0.08, 'flrb')
    # south jog + e4 (over the covered terrace)
    R = run('main', 2); R.band(0, R.F.L, F2S, F2S + 0.1, 0.10, 'flrb')
    R = run('main', 1); L = R.F.L
    R.group(L - 3.9, 2, 1.3, 1.95, [F2, F3, F4]); R.band(0, L, F2S, F2S + 0.1, 0.10, 'flrb')

    # ---------------- SW low wing (west wall over the light well, south and north faces): no close references
    R = run('sw', 0)
    for k in range(3): R.group(3.0 + k * 6.65, 3, 1.3, 1.95, [G, F2, F3])
    R = run('sw', 1); R.group(3.7, 3, 1.3, 1.95, [G, F2, F3])
    R = run('sw', 3); R.group(3.9, 3, 1.3, 1.95, [G, F2, F3])

    # ---------------- SSE sawtooth on the rail cut (Mapillary 4110086665720649, partial): facets > 6 m get 3-lite groups on
    # every floor, short returns a full-height vertical slot
    for i in range(15, 31):
        R = run('main', i); L = R.F.L
        if L > 6:
            n = 2 if L > 12 else 1
            for j in range(n): R.group(L * (j + 0.5) / n, 3, 1.3, 1.95, [G, F2, F3, F4])
        elif L > 2.4:
            R.hole(L / 2 - 0.3, L / 2 + 0.3, 5.2, 16.1, 0.25)
            R.glazing(L / 2 - 0.3, L / 2 + 0.3, 5.2, 16.1, 0.25, hs=[9.3, 13.4], hw=0.3, fw=0.05)
    R = run('ne', 3); R.group(R.F.L / 2, 2, 1.3, 1.95, [G, F2, F3])

    # ---------------- NE / service side (toward Curry; no references): structural bays with pier strips
    for i in (0, 1, 2):
        R = run('ne', i); L = R.F.L
        n = max(1, round(L / 4.3))
        for k in range(n): R.group(L * (k + 0.5) / n, 2, 1.3, 1.95, [G, F2, F3])
        for k in range(1, n): R.pier(L * k / n - 0.3, L * k / n + 0.3, T, MASSES['ne'][1] - 0.02)
        if i: R.pier(-0.3, 0.3, T, MASSES['ne'][1] - 0.02)
    R = run('ne', 5); L = R.F.L
    R.group(3.6, 2, 1.3, 1.95, [F2, F3]); rollup(R, 1.6, 5.6, 0.12, 4.0)
    R = run('main', 13); L = R.F.L
    rollup(R, 1.2, 4.8, 0.12, 4.2); R.group(6.4, 1, 1.0, 1, [F2, F3, F4], vent=0)
    box('frame', R.F, 0.8, 5.2, 4.4, 4.6, 0, 1.6, 'flrtb')          # dock canopy
    R = run('main', 12); L = R.F.L
    for k in range(5): R.group(2.33 + k * 4.66, 2, 1.3, 1.95, [G, F2, F3, F4])
    for k in range(1, 5): R.pier(k * 4.66 - 0.3, k * 4.66 + 0.3, T, MASSES['main'][1] - 0.02)
    # main faces above the low wings
    R = run('main', 11); L = R.F.L
    for k in range(5): R.group(L - (3.1 + k * 6.26), 3, 1.05, 1.5, [F5], vent=0)


def rollup(R, s0, s1, y0, y1):
    """loading-dock roll-up door: recess with a ribbed steel curtain (frame material) and a precast head"""
    r = 0.3
    R.hole(s0, s1, y0, y1, r, bottom=False)
    F = R.F
    box('frame', F, s0, s1, y0, y1, -r - 0.02, -r, 'f')
    y = y0 + 0.25
    while y < y1 - 0.1:
        box('frame', F, s0 + 0.02, s1 - 0.02, y - 0.02, y + 0.02, -r, -r + 0.03, 'ftb'); y += 0.3
    box('frame', F, s0 - 0.12, s0, y0, y1, 0, 0.08, 'flrt'); box('frame', F, s1, s1 + 0.12, y0, y1, 0, 0.08, 'flrt')   # bumper guides


# ================================================================== 4. parapets and copings
def offset_poly(poly, d, sign):
    """offset polygon edges outward by d (inward if d < 0); sign = orientation (+1 area > 0)"""
    n = len(poly); lines = []
    for i in range(n):
        e = Edge(poly[i], poly[(i + 1) % n], sign=sign)
        lines.append(((e.a[0] + e.n[0] * d, e.a[1] + e.n[1] * d), e.t))
    out = []
    for i in range(n):
        (p1, t1), (p2, t2) = lines[i - 1], lines[i]
        den = t1[0] * t2[1] - t1[1] * t2[0]
        if abs(den) < 1e-6: out.append(p2); continue
        u = ((p2[0] - p1[0]) * t2[1] - (p2[1] - p1[1]) * t2[0]) / den
        out.append((p1[0] + t1[0] * u, p1[1] + t1[1] * u))
    return out


def parapets():
    for key, (poly, top, ph) in MASSES.items():
        sg = 1 if poly_area(poly) > 0 else -1
        inner = offset_poly(poly, -0.3, sg); outer = offset_poly(poly, 0.05, sg); inn2 = offset_poly(poly, -0.32, sg)
        yR = top - ph; ch = 0.1
        n = len(poly)
        for i in range(n):
            pt = party_of(key, i)
            if pt and pt[1] > top + 0.5:
                # against a taller neighbour: no coping, a flat precast strip closes the gap between the roof membrane and the wall
                a, b = poly[i], poly[(i + 1) % n]; ia, ib = inner[i], inner[(i + 1) % n]
                quad('pre', [(a[0], -a[1], yR + 0.01), (b[0], -b[1], yR + 0.01), (ib[0], -ib[1], yR + 0.01), (ia[0], -ia[1], yR + 0.01)], (0, 0, 1))
                continue
            e = Edge(inner[i], inner[(i + 1) % n], sign=sg)
            nin = (-e.N()[0], -e.N()[1], 0)
            quad('pre', [e.P(0, yR), e.P(e.L, yR), e.P(e.L, top), e.P(0, top)], nin, [(0, yR), (e.L, yR), (e.L, top), (0, top)])
            o0, o1, i0, i1 = outer[i], outer[(i + 1) % n], inn2[i], inn2[(i + 1) % n]
            P3 = lambda p, y: (p[0], -p[1], y)
            quad('pre', [P3(o0, top + ch), P3(o1, top + ch), P3(i1, top + ch), P3(i0, top + ch)], (0, 0, 1))
            eo = Edge(o0, o1, sign=sg)
            quad('pre', [P3(o0, top - 0.04), P3(o1, top - 0.04), P3(o1, top + ch), P3(o0, top + ch)], eo.N())
            quad('pre', [P3(i0, top), P3(i1, top), P3(i1, top + ch), P3(i0, top + ch)], nin)
            quad('pre', [P3(o0, top - 0.04), P3(o1, top - 0.04), P3(o1, top), P3(o0, top)], (0, 0, -1))  # drip underside (outer lip)


# ================================================================== 5. upper (set-back) block windows: recessed into the BPDA walls
def upper_block():
    """The JS shell puts the set-back top floor's windows as atlas quads 3 cm in front of the BPDA walls (21.5-22.8 m).
    Replace them: remove those quads (glass + dark backing + sills), cut real openings into the BPDA wall faces and fill
    them like the other punched windows."""
    pre = bpy.data.objects.get(f'{SLUG}:stone:#aaa9a8:3:2.05:4:#8e8d8c')
    glass = bpy.data.objects.get(f'{SLUG}:core-glass')
    dark = bpy.data.objects.get(f'{SLUG}:metal:#2c2d2f:0.5:0.6')
    if not pre: return
    scn = bpy.context.scene
    if scn.get('neu_fx_upper_rects'):
        for w0, w1, off, hx, hy in json.loads(scn['neu_fx_upper_rects']): _upper_window(w0, w1, off, Vector((hx, hy, 0)))
        print('[fx] upper block windows rebuilt from the stored rectangles')
        return
    # (1) collect window rectangles from the old glass quads at 21.5-22.8, then delete them
    rects = []
    for o in (glass, dark, pre):
        if not o: continue
        me = o.data; bm = bmesh.new(); bm.from_mesh(me)
        kill = []
        for f in bm.faces:
            zs = [v.co[2] for v in f.verts]
            if o is pre:
                if 21.30 < min(zs) and max(zs) < 21.55 and _inside_main(f): kill.append(f)
            elif 21.45 < min(zs) and max(zs) < 22.85 and _inside_main(f):
                if o is glass and abs(f.normal[2]) < 0.1: rects.append([tuple(v.co) for v in f.verts] + [tuple(f.normal)])
                kill.append(f)
        bmesh.ops.delete(bm, geom=kill, context='FACES'); bm.to_mesh(me); bm.free(); me.update()
        print('[fx] upper block: removed', len(kill), 'faces from', o.name)
    # (2) cut holes into the BPDA wall faces behind each rectangle and fill with recessed windows
    me = pre.data; bm = bmesh.new(); bm.from_mesh(me)
    made = []; seen = set()
    for rc in rects:
        pts, nrm = rc[:-1], Vector(rc[-1])
        hz = Vector((nrm[0], nrm[1], 0)).normalized()
        tv = Vector((-hz[1], hz[0], 0))
        ss = [Vector(p).dot(tv) for p in pts]; w0, w1 = min(ss), max(ss)
        y0, y1 = 21.5, 22.8
        plane_off = sum(Vector(p).dot(hz) for p in pts) / len(pts) - 0.03   # the quads stood 3 cm proud of the wall
        key = (round(w0, 2), round(w1, 2), round(plane_off, 2), round(hz[0], 3), round(hz[1], 3))
        if key in seen: continue
        seen.add(key)
        # wall faces on that plane covering the window: split them at the window rectangle, delete the inside
        def on_plane(f):
            if abs(Vector(f.normal).dot(hz)) < 0.98: return False
            cc = f.calc_center_median(); return abs(cc.dot(hz) - plane_off) < 0.12
        for co, no in ((tv * w0, tv), (tv * w1, tv), (Vector((0, 0, y0)), Vector((0, 0, 1))), (Vector((0, 0, y1)), Vector((0, 0, 1)))):
            fs = [f for f in bm.faces if on_plane(f) and _overlap(f, tv, w0 - 0.5, w1 + 0.5)]
            if fs: _bisect(bm, fs, co, no)
        kill = []
        for f in bm.faces:
            if not on_plane(f): continue
            cc = f.calc_center_median(); s = cc.dot(tv)
            if w0 + 1e-3 < s < w1 - 1e-3 and y0 + 1e-3 < cc[2] < y1 - 1e-3: kill.append(f)
        if not kill:
            print('[fx] upper: no BPDA wall behind atlas lite', [round(w0, 2), round(w1, 2), round(plane_off, 2)], '(JS window run extended past the wall; dropped)')
            continue
        bmesh.ops.delete(bm, geom=kill, context='FACES')
        made.append((w0, w1, plane_off, hz[0], hz[1]))
    bm.to_mesh(me); bm.free(); me.update()
    scn['neu_fx_upper_rects'] = json.dumps(made)
    for w0, w1, off, hx, hy in made: _upper_window(w0, w1, off, Vector((hx, hy, 0)))
    print('[fx] upper block windows cut and rebuilt:', len(made))


def _upper_window(w0, w1, plane_off, hz):
    tv = Vector((-hz[1], hz[0], 0)); base = hz * plane_off
    a3 = base + tv * w0; b3 = base + tv * w1
    F = Edge((a3[0], -a3[1]), (b3[0], -b3[1]), n=(hz[0], -hz[1]))
    R = Run('upper', 0, [(0, F.L, 0)], 0, F=F)
    R.hole(0, F.L, 21.5, 22.8, 0.22, bottom=False); R.glazing(0, F.L, 21.5, 22.8, 0.22, vs=[F.L * 0.22], fw=0.06)
    R.sill(0, F.L, 21.5, 0.22, h=0.12, proj=0.05, ext=0.06)


def _inside_main(f):
    x, z, _ = g_of(f.calc_center_median())
    e = Edge((0, 0), (1, 0))
    # inside MAIN and more than 1.0 m from its outline = the set-back block
    if not _pip(x, z, MAIN): return False
    for i in range(len(MAIN)):
        a, b = MAIN[i], MAIN[(i + 1) % len(MAIN)]
        ex, ez = b[0] - a[0], b[1] - a[1]; L2 = ex * ex + ez * ez
        t = max(0, min(1, ((x - a[0]) * ex + (z - a[1]) * ez) / L2))
        if math.hypot(x - a[0] - ex * t, z - a[1] - ez * t) < 1.0: return False
    return True


def _pip(x, z, p):
    c = False; j = len(p) - 1
    for i in range(len(p)):
        if (p[i][1] > z) != (p[j][1] > z) and x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]: c = not c
        j = i
    return c


def _overlap(f, tv, a, b):
    ss = [v.co.dot(tv) for v in f.verts]
    return max(ss) > a and min(ss) < b


# ================================================================== 6. materials + objects
def material(name, color, rough, metal, base=None):
    m = bpy.data.materials.get(name)
    if base is not None:
        if m: bpy.data.materials.remove(m)
        m = base.copy(); m.name = name
        # no neuMapLinear: the shell's own precast renders with the map decoded as sRGB; match it (b1 test was 1.5x too bright)
        return m
    m = m or bpy.data.materials.new(name)
    m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial'); bs = nt.nodes.new('ShaderNodeBsdfPrincipled')
    nt.links.new(bs.outputs['BSDF'], out.inputs['Surface'])
    srgb = lambda h: tuple(((int(h[i:i + 2], 16) / 255) / 12.92 if int(h[i:i + 2], 16) / 255 <= 0.04045 else ((int(h[i:i + 2], 16) / 255 + 0.055) / 1.055) ** 2.4) for i in (1, 3, 5))
    bs.inputs['Base Color'].default_value = (*srgb(color), 1); bs.inputs['Roughness'].default_value = rough; bs.inputs['Metallic'].default_value = metal
    m['neuFacade'] = 1
    return m


def write_objects():
    col = bpy.data.collections.get(SLUG) or bpy.context.scene.collection
    root = bpy.data.objects.get('b-core-snell-library')
    base = bpy.data.materials.get('stone:#aaa9a8:3:2.05:4:#8e8d8c')
    mats = {
        'pre': material('precast_grey', '#aaa9a8', 0.92, 0.0, base=base),
        'glass': material('glassLit_blue_grey', '#5d7488', 0.03, 0.5),       # round 3: lighter, more reflective blue-grey (Commons 01/04/05)
        'frame': material('alu_dark_bronze', '#33312e', 0.45, 0.55),        # dark bronze / black aluminium frames, mullions
        'joint': material('precast_shadow_joint', '#55534f', 0.95, 0.0),    # round 3: dark recessed joint under the tower ledges
    }
    for k, A in ACC.items():
        name = f'{SLUG}:fx-{k}'
        old = bpy.data.objects.get(name)
        if old:
            me_old = old.data; bpy.data.objects.remove(old)
            if me_old and me_old.users == 0: bpy.data.meshes.remove(me_old)
        if not A.f: continue
        me = bpy.data.meshes.new(name)
        me.from_pydata(A.v, [], A.f)
        uvl = me.uv_layers.new(name='UVMap')
        li = 0
        for p, uv in zip(me.polygons, A.uv):
            for j, l in enumerate(p.loop_indices): uvl.data[l].uv = uv[j]
        me.materials.append(mats[k])
        for p in me.polygons: p.use_smooth = False
        me.validate(); me.update()
        bm = bmesh.new(); bm.from_mesh(me)
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0005)
        bm.to_mesh(me); bm.free()
        o = bpy.data.objects.new(name, me); col.objects.link(o)
        if root: o.parent = root
        o['neuFacadeCampaign'] = 'research/buildings/snell-library/facades.py'
        print('[fx]', name, 'tris', sum(len(p.vertices) - 2 for p in me.polygons))


# ================================================================== 7. roof heights follow BPDA (round 6)
def _bpda_roof_tris(lo, hi, poly):
    """flat-ish BPDA roof triangles (game x, z, y) with all heights in [lo, hi] and centroid inside poly"""
    V, T = [], []
    for l in open(os.path.join(HERE, 'bpda.obj')):
        q = l.split()
        if not q: continue
        if q[0] == 'v': V.append(tuple(map(float, q[1:4])))
        elif q[0] == 'f':
            t = [V[int(k.split('/')[0]) - 1] for k in q[1:4]]
            ys = [v[1] for v in t]
            if min(ys) < lo or max(ys) > hi or max(ys) - min(ys) > 1.6: continue
            a = (t[1][0] - t[0][0]) * (t[2][2] - t[0][2]) - (t[2][0] - t[0][0]) * (t[1][2] - t[0][2])
            if abs(a) < 0.5: continue
            if _pip(sum(v[0] for v in t) / 3, sum(v[2] for v in t) / 3, poly): T.append(t)
    return T


def _surface(T):
    """BPDA roof height at (x, z): barycentric on the triangle that contains it, else the plane of the nearest one"""
    def f(x, z):
        best = None
        for t in T:
            (x0, z0, y0), (x1, z1, y1), (x2, z2, y2) = [(v[0], v[2], v[1]) for v in t]
            d = (z1 - z2) * (x0 - x2) + (x2 - x1) * (z0 - z2)
            l0 = ((z1 - z2) * (x - x2) + (x2 - x1) * (z - z2)) / d
            l1 = ((z2 - z0) * (x - x2) + (x0 - x2) * (z - z2)) / d
            l2 = 1 - l0 - l1
            y = l0 * y0 + l1 * y1 + l2 * y2
            if min(l0, l1, l2) >= -1e-6: return y
            out = -min(l0, l1, l2)
            if best is None or out < best[0]: best = (out, y)
        return best[1]
    return f


def _dist_poly(x, z, p):
    m = 1e9
    for i in range(len(p)):
        a, b = p[i], p[(i + 1) % len(p)]
        ex, ez = b[0] - a[0], b[1] - a[1]; L2 = ex * ex + ez * ez
        t = max(0, min(1, ((x - a[0]) * ex + (z - a[1]) * ez) / L2))
        m = min(m, math.hypot(x - a[0] - ex * t, z - a[1] - ez * t))
    return m


def _inside_by(x, z, p, d):
    """inside p and more than d from its outline"""
    return _pip(x, z, p) and _dist_poly(x, z, p) > d


def warp_roofs():
    """Round 6 (coordinator decision after the round-5 measurements, Commons 01/04 + BPDA): the main block's roof
    edge and the NW low wing's top follow the BPDA roof surface instead of one flat height.
      main: coping top = BPDA (19.1-19.5 on the W/NW faces e1/e2/main-N, about 20.0 on e3, 20.5-20.7 in the E),
            only ever lowered (delta = min(0, BPDA - 20.5)); every vertex of the main outline zone between 18.6 and
            21.2 m moves (walls' tops, piers, parapets, copings, the roof membrane, the rooftop units, the upper
            block's wall feet). Ent, tower, wings keep their heights; the ent coping (19.1) is a floor for main's
            vertices along the ent party line.
      nw:   coping top = BPDA, 14.87 at the W end (ent corner) grading to 16.0 at the E end; band 13.5-16.6.
    Facade objects are rebuilt each run and always warped; shell objects only once (scene flag), so a rerun on an
    already-warped .blend does not lower them twice."""
    fM = _surface(_bpda_roof_tris(18.5, 21.0, MAIN))
    fN = _surface(_bpda_roof_tris(14.0, 16.6, NW_WING))
    topM = MASSES['main'][1] + 0.1; topN = MASSES['nw'][1] + 0.1; entC = MASSES['ent'][1] + 0.1
    others_M = [ENTRY, TOWER, NW_WING, NE_WING, SW_WING]
    scn = bpy.context.scene
    shell_done = bool(scn.get('neu_fx_roof_warp'))
    moved = {}
    for o in bpy.data.objects:
        if o.type != 'MESH' or not o.name.startswith(SLUG + ':'): continue
        if ':uc-' in o.name: continue                                   # undercroft lane objects: never touched
        is_fx = o.name.startswith(SLUG + ':fx-')
        if not is_fx and shell_done: continue
        mw = o.matrix_world; mi = mw.inverted(); n = 0
        for v in o.data.vertices:
            w = mw @ v.co; x, z, y = w.x, -w.y, w.z
            dy = 0.0
            if 18.6 <= y <= 21.2 and _dist_poly(x, z, MAIN) < 0.6 or (18.6 <= y <= 21.2 and _pip(x, z, MAIN)):
                if any(_inside_by(x, z, P, 0.4) for P in others_M): pass
                elif _dist_poly(x, z, TOWER) < 0.12: pass                   # tower ledges / walls
                elif _dist_poly(x, z, ENTRY) < 0.6 and y < 19.3: pass       # ent's own parapet / coping / floodlight
                else:
                    d = min(0.0, fM(x, z) - topM)
                    ny = y + d
                    if _dist_poly(x, z, ENTRY) < 0.6: ny = max(ny, entC)
                    dy = ny - y
            elif 13.5 <= y <= 16.6 and _dist_poly(x, z, NW_WING) < 0.6 or (13.5 <= y <= 16.6 and _pip(x, z, NW_WING)):
                if not (_inside_by(x, z, MAIN, 0.4) or _inside_by(x, z, ENTRY, 0.4)):
                    dy = fN(x, z) - topN
            if abs(dy) > 1e-4:
                w.z += dy; v.co = mi @ w; n += 1
        if n: o.data.update(); moved[o.name] = n
    scn['neu_fx_roof_warp'] = 1
    print('[fx] roof warp (BPDA) moved vertices', moved, '(shell already warped)' if shell_done else '')


# ================================================================== main
strip_shell()      # idempotent: a second run finds nothing left to delete
upper_block()
layouts()
for R in RUNS.values(): R.wall()
parapets()
write_objects()
warp_roofs()
bpy.context.scene['neu_facades_shell_stripped'] = 1
bpy.context.scene['neu_facades'] = 'research/buildings/snell-library/facades.py'
bpy.ops.wm.save_as_mainfile(filepath=OUT, compress=True)
print('WROTE', OUT)
