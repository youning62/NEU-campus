"""bkit: a small headless-bpy facade kit shared by the West Village facade generators (Shillman, Ryder, Kariotis).
Identical copies live next to each building's facades.py (every building owns its own files).

Coordinates: everything is written in GAME coordinates (metres, x east, z south, y up) and converted to Blender
(X = x, Y = -z, Z = y) when the mesh is built. A Frame is a straight wall line a -> b in game (x, z) seen from
outside: u runs from a to b, w is the outward offset (+ = proud of the wall plane), y is height.

All geometry goes into one Geo (one Blender object, one material slot per surface type), so the GLB has one
primitive (= one draw call) per material. UVs are metric, divided by the material's tile size."""
import bpy, bmesh, math, os
import numpy as np
from mathutils import Vector
from mathutils.geometry import tessellate_polygon


# ----------------------------------------------------------------------------------------------- materials
def lin(h):
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


class Mats:
    def __init__(self):
        self.m = {}      # name -> (material, tile)

    def color(self, name, hexc, rough=0.8, metal=0.0, night=None, tile=(1.0, 1.0)):
        m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
        m.use_nodes = True
        nt = m.node_tree
        for n in list(nt.nodes):
            if n.type not in ('BSDF_PRINCIPLED', 'OUTPUT_MATERIAL'):
                nt.nodes.remove(n)
        p = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
        p.inputs['Base Color'].default_value = (*lin(hexc), 1.0)
        p.inputs['Roughness'].default_value = rough
        p.inputs['Metallic'].default_value = metal
        m.diffuse_color = (*lin(hexc), 1.0)
        for k in list(m.keys()):
            del m[k]
        if night:
            m['neuNight'] = night
        self.m[name] = (m, tile)
        return m

    def texture(self, name, img, tile, rough=0.85, metal=0.0):
        """base-colour map from a numpy float image (h, w, 3) in sRGB 0..1 (procedural, never a photo)."""
        m = self.color(name, '#ffffff', rough, metal, tile=tile)
        h, w = img.shape[:2]
        iname = name + 'Map'
        old = bpy.data.images.get(iname)
        if old:
            bpy.data.images.remove(old)
        im = bpy.data.images.new(iname, w, h)
        rgba = np.concatenate([img[::-1], np.ones((h, w, 1))], axis=2).astype(np.float32)
        im.pixels.foreach_set(rgba.ravel())
        im.file_format = 'PNG'
        im.pack()
        nt = m.node_tree
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = im; t.interpolation = 'Linear'
        p = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
        nt.links.new(t.outputs['Color'], p.inputs['Base Color'])
        m['neuMapSRGB'] = 1
        return m


def brick_map(base, mortar, W=512, H=512, nb=4, nc=8, jp=4, seed=3, var=0.10, mottle=0.04):
    """running-bond brick (procedural): nb bricks per row, nc courses per tile; joint jp px; per-brick tone."""
    rng = np.random.default_rng(seed)
    b = np.array(lin(base)) ** (1 / 2.2); mo = np.array(lin(mortar)) ** (1 / 2.2)
    img = np.ones((H, W, 3)) * mo
    ch, bw = H // nc, W // nb
    for r in range(nc):
        off = (bw // 2) * (r % 2)
        for c in range(nb + 1):
            x0 = c * bw + off
            tone = 1 + rng.uniform(-var, var); hue = rng.uniform(-0.03, 0.03)
            col = np.clip(b * tone + np.array([hue, 0, -hue]), 0, 1)
            xs = np.arange(x0 + jp, x0 + bw) % W
            img[r * ch + jp:(r + 1) * ch][:, xs] = col
    img *= (1 + mottle * (rng.random((H, W)) - 0.5))[..., None]
    return np.clip(img, 0, 1)


def block_map(base, joint, W=512, H=256, nb=2, nc=2, jp=3, seed=5, var=0.04):
    """large ashlar / rusticated block courses (procedural)."""
    return brick_map(base, joint, W, H, nb, nc, jp, seed, var, 0.03)


# ----------------------------------------------------------------------------------------------- geometry
def bl(p):
    return (p[0], -p[2], p[1])


class Geo:
    def __init__(self, mats):
        self.mats = mats
        self.polys = []   # (mat, [game xyz], [metric uv])

    def poly(self, mat, pts, uv=None):
        if uv is None:
            uv = auto_uv(pts)
        self.polys.append((mat, [tuple(p) for p in pts], uv))

    def tris(self):
        return sum(len(p[1]) - 2 for p in self.polys)

    def build(self, name, coll=None):
        me = bpy.data.meshes.new(name)
        bm = bmesh.new()
        uvl = bm.loops.layers.uv.new('UVMap')
        order = []
        for mat, _, _ in self.polys:
            if mat not in order:
                order.append(mat)
        idx = {m: i for i, m in enumerate(order)}
        for mat, pts, uv in self.polys:
            vs = [bm.verts.new(bl(p)) for p in pts]
            try:
                f = bm.faces.new(vs)
            except ValueError:
                continue
            f.material_index = idx[mat]
            tw, th = self.mats.m[mat][1]
            for lp, (s, t) in zip(f.loops, uv):
                lp[uvl].uv = (s / tw, t / th)
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0005)
        bm.to_mesh(me); bm.free()
        for m in order:
            me.materials.append(self.mats.m[m][0])
        for p in me.polygons:
            p.use_smooth = False
        ob = bpy.data.objects.new(name, me)
        (coll or bpy.context.scene.collection).objects.link(ob)
        return ob


def auto_uv(pts):
    P = np.array(pts, float)
    n = np.zeros(3)
    for i in range(len(P)):
        n += np.cross(P[i], P[(i + 1) % len(P)])
    if np.linalg.norm(n) < 1e-12:
        return [(0, 0)] * len(P)
    n /= np.linalg.norm(n)
    if abs(n[1]) > 0.7:
        return [(p[0], p[2]) for p in P]
    t = np.array([-n[2], 0, n[0]]); t /= np.linalg.norm(t)
    return [(float(p @ t), p[1]) for p in P]


class Frame:
    """straight wall line a -> b (game x,z) seen from outside; s0 = texture u offset (run length before a)."""

    def __init__(self, a, b, s0=0.0):
        self.a = np.array(a, float); self.b = np.array(b, float)
        d = self.b - self.a
        self.len = float(np.hypot(*d)); self.t = d / self.len
        self.n = np.array([-self.t[1], self.t[0]])        # outward normal: a is the left end seen from outside
        self.s0 = s0

    def flip(self):
        self.n = -self.n
        return self

    def P(self, u, y, w=0.0):
        p = self.a + self.t * u + self.n * w
        return (float(p[0]), float(y), float(p[1]))

    def xz(self, u, w=0.0):
        p = self.a + self.t * u + self.n * w
        return (float(p[0]), float(p[1]))

    @property
    def rot(self):
        """yaw (radians, Blender Z) that maps local +x -> t, local -y(Blender) -> n."""
        return math.atan2(-self.t[1], self.t[0])

    # --- faces in frame coordinates: 'n' front (+w), 's' back, 'l' (-u side), 'r' (+u side), 'u' top, 'd' bottom
    def face(self, g, mat, f, u0, u1, y0, y1, w0, w1):
        P, s = self.P, self.s0
        if f == 'n':
            g.poly(mat, [P(u0, y0, w1), P(u1, y0, w1), P(u1, y1, w1), P(u0, y1, w1)], [(s + u0, y0), (s + u1, y0), (s + u1, y1), (s + u0, y1)])
        elif f == 's':
            g.poly(mat, [P(u1, y0, w0), P(u0, y0, w0), P(u0, y1, w0), P(u1, y1, w0)], [(s + u1, y0), (s + u0, y0), (s + u0, y1), (s + u1, y1)])
        elif f == 'l':
            g.poly(mat, [P(u0, y0, w0), P(u0, y0, w1), P(u0, y1, w1), P(u0, y1, w0)], [(-w0, y0), (-w1, y0), (-w1, y1), (-w0, y1)])
        elif f == 'r':
            g.poly(mat, [P(u1, y0, w1), P(u1, y0, w0), P(u1, y1, w0), P(u1, y1, w1)], [(w1, y0), (w0, y0), (w0, y1), (w1, y1)])
        elif f == 'u':
            g.poly(mat, [P(u0, y1, w1), P(u1, y1, w1), P(u1, y1, w0), P(u0, y1, w0)], [(s + u0, w1), (s + u1, w1), (s + u1, w0), (s + u0, w0)])
        elif f == 'd':
            g.poly(mat, [P(u0, y0, w0), P(u1, y0, w0), P(u1, y0, w1), P(u0, y0, w1)], [(s + u0, w0), (s + u1, w0), (s + u1, w1), (s + u0, w1)])

    def box(self, g, mat, u0, u1, y0, y1, w0, w1, faces='nlrud'):
        if u1 - u0 < 1e-6 or y1 - y0 < 1e-6 or w1 - w0 < 1e-6:
            return
        for f in faces:
            self.face(g, mat, f, u0, u1, y0, y1, w0, w1)

    def wall(self, g, mat, u0, u1, y0, y1, holes=(), w=0.0):
        """flat wall u0..u1 x y0..y1 at offset w with rectangular holes [(ua, ub, ya, yb), ...]"""
        hs = [(max(h[0], u0), min(h[1], u1), max(h[2], y0), min(h[3], y1)) for h in holes]
        hs = [h for h in hs if h[1] - h[0] > 1e-4 and h[3] - h[2] > 1e-4]
        ys = sorted({y0, y1, *[v for h in hs for v in (h[2], h[3])]})
        for ya, yb in zip(ys, ys[1:]):
            cut = sorted((h[0], h[1]) for h in hs if h[2] <= ya + 1e-6 and h[3] >= yb - 1e-6)
            u = u0
            for ha, hb in cut:
                if ha > u + 1e-6:
                    self.face(g, mat, 'n', u, ha, ya, yb, w, w)
                u = max(u, hb)
            if u < u1 - 1e-6:
                self.face(g, mat, 'n', u, u1, ya, yb, w, w)


# ----------------------------------------------------------------------------------------------- openings
# detail by height (owner standard 2026-12-23): zone A below ZB full detail; zone B (floor 3) frame + main
# mullions, no transoms; zone C (floor 4 and up) one inset panel with a flat frame, no mullions.
ZB, ZC = 7.8, 10.8


def zone(ya):
    return 'C' if ya >= ZC else ('B' if ya >= ZB else 'A')


def opening(g, F, ua, ub, ya, yb, recess, wall, glass, frame, cols=1, rows=1, fw=0.07, mw=0.045, fd=0.07,
            colx=None, rowy=None, sill=None, lintel=None, reveal=True, w0=0.0, heavy=None, lod=True):
    """recessed window/door in hole (ua..ub, ya..yb) of a wall at offset w0:
    reveals (wall material), glass plane at -recess, perimeter frame + mullions/transoms (boxes, fd deep).
    colx/rowy: explicit fractions 0..1 of the mullion/transom lines (else equal).
    sill = (mat, depth_out, h, ext); lintel = (mat, h, ext, proj); heavy = {fraction: width} for thick mullions."""
    r = recess
    if reveal:
        F.face(g, wall, 'r', ua - 1, ua, ya, yb, w0 - r, w0)
        F.face(g, wall, 'l', ub, ub + 1, ya, yb, w0 - r, w0)
        F.face(g, wall, 'u', ua, ub, ya - 1, ya, w0 - r, w0)
        F.face(g, wall, 'd', ua, ub, yb, yb + 1, w0 - r, w0)
    F.face(g, glass, 'n', ua, ub, ya, yb, w0 - r, w0 - r)
    d0, d1 = w0 - r, w0 - r + fd
    z = zone(ya) if lod else 'A'
    if z == 'C':                                   # flat frame faces only, no mullions
        for a_, b_, c_, e_ in ((ua, ub, ya, ya + fw), (ua, ub, yb - fw, yb), (ua, ua + fw, ya + fw, yb - fw), (ub - fw, ub, ya + fw, yb - fw)):
            F.face(g, frame, 'n', a_, b_, c_, e_, d0 + 0.02, d0 + 0.02)
        if sill:
            m, out, h, ext = sill
            F.box(g, m, ua - ext, ub + ext, ya - h, ya, w0 - r, w0 + out, 'nu')
        if lintel:
            m, h, ext, proj = lintel
            F.box(g, m, ua - ext, ub + ext, yb, yb + h, w0 - 0.02, w0 + proj, 'nd')
        return
    if z == 'B':
        rows, rowy = 1, []
    F.box(g, frame, ua, ub, ya, ya + fw, d0, d1, 'nu')
    F.box(g, frame, ua, ub, yb - fw, yb, d0, d1, 'nd')
    F.box(g, frame, ua, ua + fw, ya + fw, yb - fw, d0, d1, 'nr')
    F.box(g, frame, ub - fw, ub, ya + fw, yb - fw, d0, d1, 'nl')
    cx = colx if colx is not None else [i / cols for i in range(1, cols)]
    ry = rowy if rowy is not None else [i / rows for i in range(1, rows)]
    for f in cx:
        u = ua + (ub - ua) * f
        w = (heavy or {}).get(round(f, 3), mw)
        F.box(g, frame, u - w / 2, u + w / 2, ya + fw, yb - fw, d0, d1 + (0.02 if w > mw else 0), 'nlr')
    for f in ry:
        y = ya + (yb - ya) * f
        F.box(g, frame, ua + fw, ub - fw, y - mw / 2, y + mw / 2, d0, d1 - 0.01, 'nud')
    if sill:
        m, out, h, ext = sill
        F.box(g, m, ua - ext, ub + ext, ya - h, ya, w0 - r, w0 + out, 'nlru' if out > 0 else 'nu')
    if lintel:
        m, h, ext, proj = lintel
        F.box(g, m, ua - ext, ub + ext, yb, yb + h, w0 - 0.02, w0 + proj, 'nlrud')


# ----------------------------------------------------------------------------------------------- curved runs
class Run:
    """polyline of facets; s = run length.  frames[i] covers s in [S[i], S[i+1]]."""

    def __init__(self, pts, s_start=0.0):
        self.pts = [np.array(p, float) for p in pts]
        self.frames, self.S = [], [s_start]
        for a, b in zip(self.pts, self.pts[1:]):
            F = Frame(a, b, self.S[-1])
            self.frames.append(F); self.S.append(self.S[-1] + F.len)
        self.tot = self.S[-1] - s_start
        self.s_start = s_start

    def pieces(self, s0, s1):
        """[(F, u0, u1)] of facets covering s0..s1"""
        out = []
        for F, a in zip(self.frames, self.S):
            b = a + F.len
            lo, hi = max(s0, a), min(s1, b)
            if hi - lo > 1e-6:
                out.append((F, lo - a, hi - a))
        return out

    def at(self, s):
        for F, a in zip(self.frames, self.S):
            if s <= a + F.len + 1e-6:
                return F, s - a
        return self.frames[-1], s - self.S[-2]

    def box(self, g, mat, s0, s1, y0, y1, w0, w1, faces='nud'):
        ps = self.pieces(s0, s1)
        for i, (F, u0, u1) in enumerate(ps):
            f = faces
            if i > 0:
                f = f.replace('l', '')
            if i < len(ps) - 1:
                f = f.replace('r', '')
            F.box(g, mat, u0, u1, y0, y1, w0, w1, f)

    def wall(self, g, mat, s0, s1, y0, y1, holes=(), w=0.0):
        for F, u0, u1 in self.pieces(s0, s1):
            a = F.s0
            F.wall(g, mat, u0, u1, y0, y1, [(h[0] - a, h[1] - a, h[2], h[3]) for h in holes], w)


def arc_pts(c, r, th0, th1, breaks=(), maxseg=1.5):
    """points on a circle (game x,z; angles in degrees, atan2(z - cz, x - cx)) from th0 to th1, with facet
    boundaries forced at the given angles and no facet longer than maxseg metres."""
    angs = sorted({th0, th1, *[b for b in breaks if min(th0, th1) < b < max(th0, th1)]}, reverse=th1 < th0)
    out = [angs[0]]
    for a, b in zip(angs, angs[1:]):
        n = max(1, math.ceil(abs(b - a) * math.pi / 180 * r / maxseg))
        out += [a + (b - a) * k / n for k in range(1, n + 1)]
    return [(c[0] + r * math.cos(math.radians(t)), c[1] + r * math.sin(math.radians(t))) for t in out]


def flat(g, mat, outer, y, holes=(), down=False):
    """horizontal polygon (game x,z rings) at height y, with holes; triangulated."""
    rings = [[Vector((p[0], p[1], 0)) for p in outer]] + [[Vector((p[0], p[1], 0)) for p in h] for h in holes]
    allp = [p for r in rings for p in r]
    for tri in tessellate_polygon(rings):
        pts = [(allp[i].x, y, allp[i].y) for i in tri]
        # orient: normal up (game) unless down
        a, b, c = (np.array(p) for p in pts)
        ny = np.cross(b - a, c - a)[1]
        if (ny < 0) != down:
            pts = pts[::-1]
        g.poly(mat, pts)


def prism(g, mat, ring, y0, y1, top=True, bottom=False):
    """vertical extrusion of a closed ring (game x,z), outward normals assumed for a CCW-in-game... auto-fixed."""
    a = 0.0
    for i in range(len(ring)):
        x0, z0 = ring[i]; x1, z1 = ring[(i + 1) % len(ring)]
        a += x0 * z1 - x1 * z0
    R = ring if a < 0 else ring[::-1]       # make it clockwise in game x,z (z south) -> walls face out
    for i in range(len(R)):
        p, q = R[i], R[(i + 1) % len(R)]
        F = Frame(p, q)
        F.face(g, mat, 'n', 0, F.len, y0, y1, 0, 0)
    if top:
        flat(g, mat, R, y1)
    if bottom:
        flat(g, mat, R, y0, down=True)


def cyl(g, mat, cx, cz, r, y0, y1, n=12, top=True):
    ring = [(cx + r * math.cos(2 * math.pi * k / n), cz + r * math.sin(2 * math.pi * k / n)) for k in range(n)]
    prism(g, mat, ring, y0, y1, top)


def lathe(g, mat, cx, cz, profile, n=16):
    """surface of revolution: profile = [(r, y), ...] bottom to top."""
    for k in range(n):
        a0, a1 = 2 * math.pi * k / n, 2 * math.pi * (k + 1) / n
        for (r0, y0), (r1, y1) in zip(profile, profile[1:]):
            p = [(cx + r0 * math.cos(a0), y0, cz + r0 * math.sin(a0)), (cx + r0 * math.cos(a1), y0, cz + r0 * math.sin(a1)),
                 (cx + r1 * math.cos(a1), y1, cz + r1 * math.sin(a1)), (cx + r1 * math.cos(a0), y1, cz + r1 * math.sin(a0))]
            if r0 < 1e-6:
                p = [p[0], p[2], p[3]]
            elif r1 < 1e-6:
                p = p[:3]
            # outward: game x,z angle increases clockwise when seen from above (z south) -> fix by normal check
            P = np.array(p); nrm = np.cross(P[1] - P[0], P[-1] - P[0])
            mid = P.mean(0); out = np.array([mid[0] - cx, 0, mid[2] - cz])
            if abs(nrm[1]) > 0.9 * np.linalg.norm(nrm):          # horizontal ring / cap: up if the profile steps in
                if (nrm[1] > 0) != (r1 < r0):
                    p = p[::-1]
            elif nrm @ out < 0:
                p = p[::-1]
            g.poly(mat, p, [(k / n * 2 * math.pi * max(r0, r1), q[1]) for q in p])


# ----------------------------------------------------------------------------------------------- lettering
_glyphs = {}


def glyph(ch, font_path, depth):
    key = (ch, font_path, depth)
    if key in _glyphs:
        return _glyphs[key]
    cu = bpy.data.curves.new('glyph', 'FONT')
    cu.body = ch
    if font_path and os.path.exists(font_path):          # else Blender's built-in font
        cu.font = bpy.data.fonts.load(font_path, check_existing=True)
    cu.extrude = depth / 2
    cu.resolution_u = 2
    cu.size = 1.0
    ob = bpy.data.objects.new('glyph', cu)
    bpy.context.scene.collection.objects.link(ob)
    dg = bpy.context.evaluated_depsgraph_get()
    me = ob.evaluated_get(dg).to_mesh()
    vs = [tuple(v.co) for v in me.vertices]
    fs = [tuple(p.vertices) for p in me.polygons]
    ob.evaluated_get(dg).to_mesh_clear()
    bpy.data.objects.remove(ob); bpy.data.curves.remove(cu)
    if vs:
        xs = [v[0] for v in vs]; x0, x1 = min(xs), max(xs)
    else:
        x0 = x1 = 0
    _glyphs[key] = (vs, fs, x0, x1)
    return _glyphs[key]


def text_width(text, h, font, track, cap=0.70):
    """approximate set width of caps text at cap height h (metres)."""
    sc = h / cap
    tot = 0.0
    for ch in text:
        if ch == ' ':
            tot += 0.30 * sc + track
            continue
        vs, fs, x0, x1 = glyph(ch, font, 0.02)
        tot += (x1 - x0) * sc + track
    return tot - track


def letters(g, mat, place, text, s_center, y0, h, font, track=0.05, depth=0.04, cap=0.70, w0=0.0):
    """raised letters (real geometry) centred at run position s_center; place(s) -> (Frame, u).
    h = cap height (m); letters stand on y0 and project `depth` from w=0."""
    sc = h / cap
    W = text_width(text, h, font, track, cap)
    s = s_center - W / 2
    for ch in text:
        if ch == ' ':
            s += 0.30 * sc + track
            continue
        vs, fs, x0, x1 = glyph(ch, font, depth / sc)
        cw = (x1 - x0) * sc
        F, u = place(s + cw / 2)
        for f in fs:
            pts = []
            for i in f:
                x, y, z = vs[i]
                pts.append(F.P(u + (x - (x0 + x1) / 2) * sc, y0 + y * sc, w0 + (z + depth / sc / 2) * sc))
            g.poly(mat, pts)
        s += cw + track


def save_and_report(path, objs):
    bpy.ops.wm.save_as_mainfile(filepath=path, compress=True)
    for o in objs:
        me = o.data
        print('OBJ', o.name, 'tris', sum(len(p.vertices) - 2 for p in me.polygons), 'materials', len(me.materials))


def reset_scene():
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o)
    for coll in (bpy.data.meshes, bpy.data.materials, bpy.data.images, bpy.data.curves):
        for x in list(coll):
            if x.users == 0 or True:
                try:
                    coll.remove(x)
                except Exception:
                    pass
