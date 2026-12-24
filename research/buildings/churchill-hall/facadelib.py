"""Shared geometry helpers for the 1950s NEU pier-and-strip buildings (Churchill Hall, Hayden Hall).
Imported by research/buildings/churchill-hall/facades.py and research/buildings/hayden-hall/facades.py
(headless bpy only). Everything is real geometry: walls with cut openings, reveals, steel-sash frames,
transoms, mullions, louvre blades, sills, bands, parapet, coping. No photo textures.

Coordinates: game (x east, z south, y up) in the parameters; Blender (X = x, Y = -z, Z = y) in the mesh.
A facade edge F runs a -> b (a = left end seen from outside); s = metres along it, y = height, d = metres out
of the wall plane (positive = outward, negative = into the reveal)."""
import bpy, math, os, random
from mathutils import Vector


# ------------------------------------------------------------------ colours / materials
def lin(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


def bsdf(m):
    return next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')


def plain_mat(name, hexcol, rough, metal=0.0):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    b = bsdf(m)
    for n in [n for n in m.node_tree.nodes if n.type in ('TEX_IMAGE', 'MAPPING', 'UVMAP')]:
        m.node_tree.nodes.remove(n)
    for k in ('neuMapLinear', 'neuMapSRGB'):
        if k in m:
            del m[k]
    b.inputs['Base Color'].default_value = (*lin(hexcol), 1.0)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    m.blend_method = 'OPAQUE'
    return m


def brick_mat(name, path, base, mortar, size=(0.813, 0.542), nb=4, nc=8, px=(768, 512), jp=5, seed=11, vary=0.045,
              rough=0.88):
    """procedural running-bond brick map (NOT a photo): nb bricks x nc courses per tile (US modular brick: 0.203 x
    0.0677 m course -> 0.813 x 0.542 m tile), per-brick tone variation, fine speckle, mortar joints jp px. The colour
    is baked into the sRGB map (neuMapSRGB = 1 tells the game loader to leave it as sRGB). Returns (mat, tile)."""
    import numpy as np
    w, h = px
    rng = np.random.default_rng(seed)
    hexrgb = lambda s: np.array([int(s[i:i + 2], 16) for i in (1, 3, 5)], float) / 255
    img = np.ones((h, w, 3)) * hexrgb(mortar)
    img *= (1 + 0.05 * (rng.random((h, w)) - 0.5))[..., None]
    bw, ch = w // nb, h // nc
    for r in range(nc):
        off = (bw // 2) * (r % 2)
        for c in range(nb + 1):
            x0 = c * bw + off
            tone = 1 + rng.uniform(-vary, vary)
            warm = rng.uniform(-0.012, 0.012)
            col = hexrgb(base) * tone * np.array([1 + warm, 1, 1 - warm])
            xs = np.arange(x0 + jp // 2, x0 + bw - (jp - jp // 2)) % w
            ys = np.arange(r * ch + jp // 2, (r + 1) * ch - (jp - jp // 2))
            blk = np.ones((len(ys), len(xs), 3)) * col
            blk *= (1 + 0.06 * (rng.random((len(ys), len(xs))) - 0.5))[..., None]
            blk[rng.random((len(ys), len(xs))) < 0.02] *= 0.86
            blk[:1] *= 1.03
            blk[-1:] *= 0.92
            img[np.ix_(ys, xs)] = blk
    img = np.clip(img, 0, 1)
    nm = os.path.basename(path)
    im = bpy.data.images.get(nm)
    if im:
        bpy.data.images.remove(im)
    im = bpy.data.images.new(nm, w, h)
    rgba = np.concatenate([img[::-1], np.ones((h, w, 1))], axis=2).astype(np.float32)
    im.pixels.foreach_set(rgba.ravel())
    im.filepath_raw = path
    im.file_format = 'JPEG'
    bpy.context.scene.render.image_settings.quality = 85
    im.save()
    im.pack()
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    for n in [n for n in nt.nodes if n.type in ('TEX_IMAGE', 'MAPPING', 'UVMAP')]:
        nt.nodes.remove(n)
    b = bsdf(m)
    b.inputs['Base Color'].default_value = (1, 1, 1, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = 0.0
    t = nt.nodes.new('ShaderNodeTexImage')
    t.image = im
    nt.links.new(t.outputs['Color'], b.inputs['Base Color'])
    m['neuMapSRGB'] = 1
    if 'neuMapLinear' in m:
        del m['neuMapLinear']
    m.blend_method = 'OPAQUE'
    return m, size


def rename_mat(old, new, linear_map=True):
    """re-use a kit material imported from the JS build (keeps its small procedural tiling map), under an honest
    name; neuMapLinear tells the game loader the map is linear data (kit canvas)"""
    m = bpy.data.materials.get(new) or bpy.data.materials.get(old)
    if m is None:
        raise KeyError(old)
    m.name = new
    if linear_map and any(n.type == 'TEX_IMAGE' for n in m.node_tree.nodes):
        m['neuMapLinear'] = 1
    m.blend_method = 'OPAQUE'
    return m


# ------------------------------------------------------------------ mesh accumulator
class Builder:
    """collects quads per material; flush() makes one mesh object per material (one draw call each)"""

    def __init__(self, prefix, uv_tile=None):
        self.prefix = prefix
        self.parts = {}
        self.uv_tile = uv_tile or {}        # material -> (tile_w, tile_h) metres: UVs = metres / tile

    def _p(self, mat):
        return self.parts.setdefault(mat, ([], [], []))

    def poly(self, mat, pts, hint=None, uv=None):
        """pts: Blender Vectors (planar polygon); hint: desired outward normal (flips winding to match)"""
        pts = [Vector(p) for p in pts]
        if hint is not None:
            n = Vector((0, 0, 0))
            for i in range(len(pts)):
                n += pts[i].cross(pts[(i + 1) % len(pts)])
            if n.dot(Vector(hint)) < 0:
                pts = pts[::-1]
        V, Fc, U = self._p(mat)
        k = len(V)
        V.extend(pts)
        Fc.append(tuple(range(k, k + len(pts))))
        if uv is None:
            uv = planar_uv(pts)
        U.append(uv)

    def flush(self, coll, mats):
        objs = []
        for mat, (V, Fc, U) in self.parts.items():
            if not Fc:
                continue
            me = bpy.data.meshes.new(f'{self.prefix}:{mat}')
            me.from_pydata([tuple(v) for v in V], [], Fc)
            uvl = me.uv_layers.new(name='UVMap')
            tw, th = self.uv_tile.get(mat, (1.0, 1.0))
            for f, uvs in zip(me.polygons, U):
                for li, t in zip(f.loop_indices, uvs):
                    uvl.data[li].uv = (t[0] / tw, t[1] / th)
            me.materials.append(mats[mat])
            me.validate()
            ob = bpy.data.objects.new(f'{self.prefix}:{mat}', me)
            coll.objects.link(ob)
            objs.append(ob)
        self.parts = {}
        return objs


def planar_uv(pts):
    """metre UVs: horizontal faces use world X/Y; vertical faces use (along-face, height)"""
    n = Vector((0, 0, 0))
    for i in range(len(pts)):
        n += pts[i].cross(pts[(i + 1) % len(pts)])
    if n.length < 1e-9:
        return [(0, 0)] * len(pts)
    n.normalize()
    if abs(n.z) > 0.7:
        return [(p.x, p.y) for p in pts]
    h = Vector((-n.y, n.x, 0)).normalized()
    return [(p.dot(h), p.z) for p in pts]


# ------------------------------------------------------------------ facade frame
def B(x, z, y):
    return Vector((x, -z, y))


class Edge:
    def __init__(self, a, b, i=0):
        self.a, self.b, self.i = a, b, i
        dx, dz = b[0] - a[0], b[1] - a[1]
        self.L = math.hypot(dx, dz)
        self.t = (dx / self.L, dz / self.L)
        self.n = (-self.t[1], self.t[0])          # outward for the polygon orientation used here (checked)

    def P(self, s, y, d=0.0):
        return B(self.a[0] + self.t[0] * s + self.n[0] * d, self.a[1] + self.t[1] * s + self.n[1] * d, y)

    @property
    def N(self):
        return B(self.n[0], self.n[1], 0)

    @property
    def T(self):
        return B(self.t[0], self.t[1], 0)


def edges_of(poly):
    """edges with outward normals (polygon orientation fixed so n = (-tz, tx) points out)"""
    area = sum(poly[i][0] * poly[(i + 1) % len(poly)][1] - poly[(i + 1) % len(poly)][0] * poly[i][1] for i in range(len(poly)))
    if area > 0:            # in x-east / z-south coords, n=(-tz,tx) is outward for negative shoelace area
        raise ValueError('polygon orientation: reverse it')
    return [Edge(poly[i], poly[(i + 1) % len(poly)], i) for i in range(len(poly))]


def edge_near(E, x, z):
    best = None
    for e in E:
        # distance of (x,z) to segment midpoint-ish
        s = (x - e.a[0]) * e.t[0] + (z - e.a[1]) * e.t[1]
        s = max(0, min(e.L, s))
        px, pz = e.a[0] + e.t[0] * s, e.a[1] + e.t[1] * s
        dd = math.hypot(px - x, pz - z)
        if best is None or dd < best[0]:
            best = (dd, e)
    return best[1]


# ------------------------------------------------------------------ primitives on a facade
def box(Bd, mat, F, s0, s1, y0, y1, d0, d1, faces='fblrtu'):
    """box in facade frame; faces: f front(d1) b back(d0) l(s0) r(s1) t top(y1) u under(y0)"""
    P = F.P
    N, T, Z = F.N, F.T, Vector((0, 0, 1))
    if 'f' in faces: Bd.poly(mat, [P(s0, y0, d1), P(s1, y0, d1), P(s1, y1, d1), P(s0, y1, d1)], N)
    if 'b' in faces: Bd.poly(mat, [P(s0, y0, d0), P(s1, y0, d0), P(s1, y1, d0), P(s0, y1, d0)], -N)
    if 'l' in faces: Bd.poly(mat, [P(s0, y0, d0), P(s0, y0, d1), P(s0, y1, d1), P(s0, y1, d0)], -T)
    if 'r' in faces: Bd.poly(mat, [P(s1, y0, d0), P(s1, y0, d1), P(s1, y1, d1), P(s1, y1, d0)], T)
    if 't' in faces: Bd.poly(mat, [P(s0, y1, d0), P(s1, y1, d0), P(s1, y1, d1), P(s0, y1, d1)], Z)
    if 'u' in faces: Bd.poly(mat, [P(s0, y0, d0), P(s1, y0, d0), P(s1, y0, d1), P(s0, y0, d1)], -Z)


def wall(Bd, mat, F, s0, s1, y0, y1, holes, d=0.0):
    """flat wall run with rectangular holes [(hs0,hs1,hy0,hy1)], as a grid of quads (no T-junction issues)"""
    ss = sorted({s0, s1, *[h[0] for h in holes], *[h[1] for h in holes]})
    ys = sorted({y0, y1, *[h[2] for h in holes], *[h[3] for h in holes]})
    ss = [s for s in ss if s0 <= s <= s1]
    ys = [y for y in ys if y0 <= y <= y1]
    for i in range(len(ss) - 1):
        for j in range(len(ys) - 1):
            cs, cy = (ss[i] + ss[i + 1]) / 2, (ys[j] + ys[j + 1]) / 2
            if any(h[0] < cs < h[1] and h[2] < cy < h[3] for h in holes):
                continue
            Bd.poly(mat, [F.P(ss[i], ys[j], d), F.P(ss[i + 1], ys[j], d), F.P(ss[i + 1], ys[j + 1], d), F.P(ss[i], ys[j + 1], d)], F.N)


def reveal(Bd, mat, F, s0, s1, y0, y1, D, sill_mat=None, d=0.0):
    """inward faces of an opening (jambs, head, sill) from the wall plane d to d-D"""
    P, N, T, Z = F.P, F.N, F.T, Vector((0, 0, 1))
    Bd.poly(mat, [P(s0, y0, d), P(s0, y0, d - D), P(s0, y1, d - D), P(s0, y1, d)], T)       # left jamb faces +t
    Bd.poly(mat, [P(s1, y0, d), P(s1, y0, d - D), P(s1, y1, d - D), P(s1, y1, d)], -T)
    Bd.poly(mat, [P(s0, y1, d), P(s1, y1, d), P(s1, y1, d - D), P(s0, y1, d - D)], -Z)      # head (soffit)
    Bd.poly(sill_mat or mat, [P(s0, y0, d), P(s1, y0, d), P(s1, y0, d - D), P(s0, y0, d - D)], Z)


# ------------------------------------------------------------------ polygon offsets / rings
def offset_poly(poly, dist):
    """mitred offset (dist > 0 outward) of a polygon with outward n = (-tz, tx)"""
    E = edges_of(poly)
    out = []
    for i in range(len(poly)):
        e0, e1 = E[i - 1], E[i]
        nx, nz = e0.n[0] + e1.n[0], e0.n[1] + e1.n[1]
        k = 1 + e0.n[0] * e1.n[0] + e0.n[1] * e1.n[1]
        out.append((poly[i][0] + nx / k * dist, poly[i][1] + nz / k * dist))
    return out


def ring(Bd, mat, poly, y0, y1, d_out, d_in, top=True, bottom=True, outer=True, inner=False):
    """band all round the building: prism between the offset polygons d_out (outer) and d_in (inner)"""
    Po, Pi = offset_poly(poly, d_out), offset_poly(poly, d_in)
    n = len(poly)
    E = edges_of(poly)
    Z = Vector((0, 0, 1))
    for i in range(n):
        j = (i + 1) % n
        if outer:
            Bd.poly(mat, [B(*Po[i], y0), B(*Po[j], y0), B(*Po[j], y1), B(*Po[i], y1)], E[i].N)
        if inner:
            Bd.poly(mat, [B(*Pi[i], y0), B(*Pi[j], y0), B(*Pi[j], y1), B(*Pi[i], y1)], -E[i].N)
        if top:
            Bd.poly(mat, [B(*Po[i], y1), B(*Po[j], y1), B(*Pi[j], y1), B(*Pi[i], y1)], Z)
        if bottom:
            Bd.poly(mat, [B(*Po[i], y0), B(*Po[j], y0), B(*Pi[j], y0), B(*Pi[i], y0)], -Z)


def cap(Bd, mat, poly, y, up=True):
    Bd.poly(mat, [B(x, z, y) for x, z in poly], Vector((0, 0, 1 if up else -1)))


def prism(Bd, wall_mat, poly, y0, y1, top_mat=None):
    """closed vertical prism (penthouse, roof unit): walls + top"""
    E = edges_of(poly)
    for e in E:
        Bd.poly(wall_mat, [e.P(0, y0), e.P(e.L, y0), e.P(e.L, y1), e.P(0, y1)], e.N)
    cap(Bd, top_mat or wall_mat, poly, y1)


def ccw_fix(poly):
    """return the polygon in the orientation edges_of() expects"""
    area = sum(poly[i][0] * poly[(i + 1) % len(poly)][1] - poly[(i + 1) % len(poly)][0] * poly[i][1] for i in range(len(poly)))
    return list(poly) if area < 0 else list(poly)[::-1]


# ------------------------------------------------------------------ the steel-sash window strip
ZONE_A, ZONE_B = 8.0, 12.0     # detail-by-height zones (mid-storey height, m)
class Sash:
    """parameters of one steel-sash glazing system (all metres)"""

    def __init__(self, frame='sash', glass=('glass_a', 'glass_b'), louvre='sash', panel='sash',
                 jamb=0.08, mull=0.10, transom=0.07, band=0.14, depth=0.07, rows=5, cols=2):
        self.frame, self.glass, self.louvre, self.panel = frame, glass, louvre, panel
        self.jamb, self.mull, self.transom, self.band, self.depth = jamb, mull, transom, band, depth
        self.rows, self.cols = rows, cols


def sash_infill(Bd, F, s0, s1, floors, D, S, rng, louvre_storeys=(), dark_bias=0.35, d=0.0, bright_from=2,
                hopper=0.25):
    """glazing of a recessed opening s0..s1, divided into storeys by the floor lines `floors` (y list, first =
    bottom of the opening, last = top). Each storey: S.cols x S.rows panes in a light steel sash; a metal floor band
    at each intermediate floor line; storeys listed in louvre_storeys get a louvre panel in their bottom pane row.
    Real members: frames are boxes standing proud of the glass plane by S.depth."""
    gD = d - D                     # glass plane
    fD = gD + S.depth              # frame front
    jw, mw, tw, bw = S.jamb, S.mull, S.transom, S.band
    W = s1 - s0
    # outer jambs (full height)
    box(Bd, S.frame, F, s0, s0 + jw, floors[0], floors[-1], gD, fD, 'fr')
    box(Bd, S.frame, F, s1 - jw, s1, floors[0], floors[-1], gD, fD, 'fl')
    # column mullions (full height)
    cw = (W - 2 * jw - (S.cols - 1) * mw) / S.cols
    cols = []
    x = s0 + jw
    for c in range(S.cols):
        cols.append((x, x + cw))
        x += cw
        if c < S.cols - 1:
            box(Bd, S.frame, F, x, x + mw, floors[0], floors[-1], gD, fD, 'flr')
            x += mw
    nst = len(floors) - 1
    for k in range(nst):
        ya = floors[k] + (bw / 2 if k > 0 else jw)
        yb = floors[k + 1] - (bw / 2 if k < nst - 1 else jw)
        # floor band (metal panel) at the bottom of storeys > 0, sill / head members at the ends
        if k == 0:
            box(Bd, S.frame, F, s0 + jw, s1 - jw, floors[0], ya, gD, fD + 0.01, 'ft')
        else:
            box(Bd, S.panel, F, s0 + jw, s1 - jw, floors[k] - bw / 2, ya, gD, fD + 0.015, 'ftu')
        if k == nst - 1:
            box(Bd, S.frame, F, s0 + jw, s1 - jw, yb, floors[-1], gD, fD, 'fu')
        h = (yb - ya - (S.rows - 1) * tw) / S.rows
        louv = k in louvre_storeys
        bright = rng.random() < (0.8 if k >= bright_from else 1 - dark_bias - 0.3)
        # blinds (3rd glass, if given): per column, the top `nb` pane rows show a lowered blind
        blinds = [0] * len(cols)
        if len(S.glass) > 2:
            for ci in range(len(cols)):
                if rng.random() < (0.1 if k >= bright_from else 0.35):
                    blinds[ci] = rng.randint(1, S.rows)
        # detail by height (brief 2026-12-23): A = full sash (mid-storey < 8 m), B = frame + main members
        # (< 12 m), C = one inset glass panel per sash column, louvre as a flat panel
        ym = (floors[k] + floors[k + 1]) / 2
        zone = 'A' if ym < ZONE_A else ('B' if ym < ZONE_B else 'C')
        if zone != 'A':
            # B / C: the photo's pane grid must still read (continuous multi-pane strip), but cheaply: transoms are
            # single front faces, every pane one glass quad, louvres a flat panel; no hoppers
            for r in range(S.rows):
                ra = ya + r * (h + tw)
                rb = ra + h
                if r > 0:
                    box(Bd, S.frame, F, s0 + jw, s1 - jw, ra - tw, ra, gD, fD - (0.02 if zone == 'B' else 0.04), 'f')
                for ci, (ca, cb) in enumerate(cols):
                    if louv and r == 0:
                        Bd.poly(S.louvre, [F.P(ca, ra, gD + 0.02), F.P(cb, ra, gD + 0.02), F.P(cb, rb, gD + 0.02), F.P(ca, rb, gD + 0.02)], F.N)
                        continue
                    g = S.glass[0] if bright else S.glass[1]
                    if rng.random() < 0.08:
                        g = S.glass[1] if bright else S.glass[0]
                    if blinds[ci] and r >= S.rows - blinds[ci]:
                        g = S.glass[2]
                    Bd.poly(g, [F.P(ca, ra, gD), F.P(cb, ra, gD), F.P(cb, rb, gD), F.P(ca, rb, gD)], F.N)
            continue
        for r in range(S.rows):
            ra = ya + r * (h + tw)
            rb = ra + h
            if r > 0:
                box(Bd, S.frame, F, s0 + jw, s1 - jw, ra - tw, ra, gD, fD - 0.02, 'ftu')
            for ci, (ca, cb) in enumerate(cols):
                if louv and r == 0:
                    # louvre panel: back plate + horizontal blades
                    Bd.poly(S.louvre, [F.P(ca, ra, gD), F.P(cb, ra, gD), F.P(cb, rb, gD), F.P(ca, rb, gD)], F.N)
                    nb = max(3, int(h / 0.16))
                    for q in range(nb):
                        yy = ra + (q + 0.35) * h / nb
                        box(Bd, S.louvre, F, ca, cb, yy, yy + 0.05, gD, gD + 0.06, 'ftu')
                    continue
                g = S.glass[0] if bright else S.glass[1]
                if rng.random() < 0.05:
                    g = S.glass[1] if bright else S.glass[0]
                if blinds[ci] and r >= S.rows - blinds[ci]:
                    g = S.glass[2]
                # bottom row of a storey: sometimes an open hopper (pane tilted in -> shows as a dark recess)
                if r == 0 and rng.random() < hopper * 0.3:
                    Bd.poly(S.glass[1], [F.P(ca, ra, gD - 0.12), F.P(cb, ra, gD - 0.12), F.P(cb, rb, gD), F.P(ca, rb, gD)], F.N)
                    continue
                Bd.poly(g, [F.P(ca, ra, gD), F.P(cb, ra, gD), F.P(cb, rb, gD), F.P(ca, rb, gD)], F.N)


def punched(Bd, F, s0, s1, y0, y1, D, frame, glass, wall_mat, sill_mat=None, v=1, h=1, fw=0.05, sill=None, d=0.0):
    """punched window: reveal + frame + v x h lights; sill = (h, depth_out, ext) projecting sill"""
    reveal(Bd, wall_mat, F, s0, s1, y0, y1, D, d=d)
    gD = d - D
    fD = gD + 0.06
    box(Bd, frame, F, s0, s0 + fw, y0, y1, gD, fD, 'fr')
    box(Bd, frame, F, s1 - fw, s1, y0, y1, gD, fD, 'fl')
    box(Bd, frame, F, s0 + fw, s1 - fw, y0, y0 + fw, gD, fD, 'ft')
    box(Bd, frame, F, s0 + fw, s1 - fw, y1 - fw, y1, gD, fD, 'fu')
    for k in range(1, v + 1):
        x = s0 + (s1 - s0) * k / (v + 1)
        box(Bd, frame, F, x - 0.025, x + 0.025, y0 + fw, y1 - fw, gD, fD, 'flr')
    for k in range(1, h + 1):
        y = y0 + (y1 - y0) * k / (h + 1)
        box(Bd, frame, F, s0 + fw, s1 - fw, y - 0.025, y + 0.025, gD, fD, 'ftu')
    Bd.poly(glass, [F.P(s0 + fw, y0 + fw, gD), F.P(s1 - fw, y0 + fw, gD), F.P(s1 - fw, y1 - fw, gD), F.P(s0 + fw, y1 - fw, gD)], F.N)
    if sill:
        sh, so, se = sill
        box(Bd, sill_mat or wall_mat, F, s0 - se, s1 + se, y0 - sh, y0, d - 0.02, d + so, 'flrtu')


def lantern(Bd, F, s, y, frame, glass):
    """black wall lantern on a pier (bracket, frame, lit glass, cap) - the Hayden / Churchill / Dodge family"""
    box(Bd, frame, F, s - 0.04, s + 0.04, y + 0.25, y + 0.31, 0, 0.36)
    box(Bd, frame, F, s - 0.07, s + 0.07, y - 0.05, y + 0.32, 0, 0.04)
    box(Bd, glass, F, s - 0.12, s + 0.12, y - 0.2, y + 0.22, 0.24, 0.48)
    box(Bd, frame, F, s - 0.15, s + 0.15, y + 0.22, y + 0.3, 0.21, 0.51)
    box(Bd, frame, F, s - 0.09, s + 0.09, y + 0.3, y + 0.42, 0.27, 0.45)
    box(Bd, frame, F, s - 0.14, s + 0.14, y - 0.26, y - 0.2, 0.22, 0.5)


def door(Bd, F, c, w, h, y, D, frame, glass, wall_mat, leaves=2, transom=None, d=0.0):
    """recessed glazed door: reveal, frame, leaves with stiles/rails and push bars, optional transom light"""
    s0, s1 = c - w / 2, c + w / 2
    top = y + h + (transom or 0)
    reveal(Bd, wall_mat, F, s0, s1, y, top, D, d=d)
    gD = d - D
    fD = gD + 0.08
    box(Bd, frame, F, s0, s0 + 0.08, y, top, gD, fD, 'fr')
    box(Bd, frame, F, s1 - 0.08, s1, y, top, gD, fD, 'fl')
    box(Bd, frame, F, s0 + 0.08, s1 - 0.08, top - 0.08, top, gD, fD, 'fu')
    if transom:
        box(Bd, frame, F, s0 + 0.08, s1 - 0.08, y + h - 0.05, y + h + 0.05, gD, fD, 'ftu')
        Bd.poly(glass, [F.P(s0 + 0.08, y + h + 0.05, gD), F.P(s1 - 0.08, y + h + 0.05, gD), F.P(s1 - 0.08, top - 0.08, gD), F.P(s0 + 0.08, top - 0.08, gD)], F.N)
    lw = (w - 0.16) / leaves
    for k in range(leaves):
        a = s0 + 0.08 + k * lw
        b = a + lw
        st = 0.1
        box(Bd, frame, F, a, a + st, y, y + h - 0.05, gD, fD - 0.02, 'flr')
        box(Bd, frame, F, b - st, b, y, y + h - 0.05, gD, fD - 0.02, 'flr')
        box(Bd, frame, F, a + st, b - st, y, y + 0.22, gD, fD - 0.02, 'ft')          # kick rail
        box(Bd, frame, F, a + st, b - st, y + h - 0.15, y + h - 0.05, gD, fD - 0.02, 'fu')
        Bd.poly(glass, [F.P(a + st, y + 0.22, gD), F.P(b - st, y + 0.22, gD), F.P(b - st, y + h - 0.15, gD), F.P(a + st, y + h - 0.15, gD)], F.N)
        box(Bd, frame, F, a + st + 0.05, b - st - 0.05, y + 0.95, y + 1.0, fD - 0.02, fD + 0.04, 'ftu')   # push bar


def clear_prefix(prefix):
    for o in list(bpy.data.objects):
        if o.name.startswith(prefix):
            me = o.data if o.type == 'MESH' else None
            bpy.data.objects.remove(o, do_unlink=True)
            if me is not None and me.users == 0:
                bpy.data.meshes.remove(me)


def tri_count(objs):
    return sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in objs)


def band(Bd, mat, poly, y0, y1, out, gaps=None, inset=0.02):
    """projecting band all round (mitred corners) with gaps: gaps = {edge index: [(s0, s1), ...]}"""
    gaps = gaps or {}
    E = edges_of(poly)
    Po, Pi = offset_poly(poly, out), offset_poly(poly, -inset)
    n = len(poly)
    Z = Vector((0, 0, 1))
    for i, e in enumerate(E):
        j = (i + 1) % n
        cuts = [0.0]
        for g in sorted(gaps.get(i, [])):
            cuts += [g[0], g[1]]
        cuts.append(e.L)
        for k in range(0, len(cuts), 2):
            p, q = cuts[k], cuts[k + 1]
            if q - p < 0.01:
                continue
            o0 = Po[i] if p == 0 else (e.a[0] + e.t[0] * p + e.n[0] * out, e.a[1] + e.t[1] * p + e.n[1] * out)
            o1 = Po[j] if q == e.L else (e.a[0] + e.t[0] * q + e.n[0] * out, e.a[1] + e.t[1] * q + e.n[1] * out)
            i0 = Pi[i] if p == 0 else (e.a[0] + e.t[0] * p - e.n[0] * inset, e.a[1] + e.t[1] * p - e.n[1] * inset)
            i1 = Pi[j] if q == e.L else (e.a[0] + e.t[0] * q - e.n[0] * inset, e.a[1] + e.t[1] * q - e.n[1] * inset)
            Bd.poly(mat, [B(*o0, y0), B(*o1, y0), B(*o1, y1), B(*o0, y1)], e.N)
            Bd.poly(mat, [B(*o0, y1), B(*o1, y1), B(*i1, y1), B(*i0, y1)], Z)
            Bd.poly(mat, [B(*o0, y0), B(*o1, y0), B(*i1, y0), B(*i0, y0)], -Z)
            if p > 0:
                Bd.poly(mat, [B(*o0, y0), B(*i0, y0), B(*i0, y1), B(*o0, y1)], -e.T)
            if q < e.L:
                Bd.poly(mat, [B(*o1, y0), B(*i1, y0), B(*i1, y1), B(*o1, y1)], e.T)


def stair(Bd, mat, F, c, W, y_top, d0, rise=0.15, run=0.33, y_bot=0.0):
    """straight flight on facade F centred at s = c, width W, from the landing edge d0 outward down to y_bot"""
    N = max(1, round((y_top - y_bot) / rise))
    r = (y_top - y_bot) / N
    for k in range(1, N):
        top = y_top - k * r
        box(Bd, mat, F, c - W / 2, c + W / 2, y_bot, top, d0 + (k - 1) * run, d0 + k * run, 'flrt')
    return d0 + (N - 1) * run


def rod(Bd, mat, p0, p1, r=0.025, n=6):
    """round bar between two Blender points (handrails, posts)"""
    p0, p1 = Vector(p0), Vector(p1)
    ax = (p1 - p0).normalized()
    u = ax.cross(Vector((0, 0, 1)))
    if u.length < 1e-6:
        u = ax.cross(Vector((1, 0, 0)))
    u.normalize()
    v = ax.cross(u)
    ring_ = [u * math.cos(2 * math.pi * k / n) * r + v * math.sin(2 * math.pi * k / n) * r for k in range(n)]
    for k in range(n):
        a, b = ring_[k], ring_[(k + 1) % n]
        mid = (a + b) / 2
        Bd.poly(mat, [p0 + a, p0 + b, p1 + b, p1 + a], mid)
