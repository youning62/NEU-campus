"""millkit: shared headless-Blender facade generator for the Leon St mill block (Lake, Holmes, Meserve Halls).

Imported by research/buildings/{lake,holmes,meserve}-hall/facades.py. Everything is real geometry:
walls are cut around every opening (no booleans: the wall is decomposed into columns at every opening/arch
vertex), openings get reveals of the measured depth, window units (frames, sashes, meeting rails, glass),
soldier-course arch rings, sills, keystones, quoins, cornices, parapets, coping, roof deck and roof plant.

Conventions
- Game coords: x east, z south, y up (metres). Blender: X = x, Y = -z, Z = y.
- A facade runs from end a to end b, seen from OUTSIDE (a is on the left). u = metres from a along the wall,
  y = metres above grade, d = metres outward from the wall plane (negative = into the wall).
- Materials have honest names for the phase-2 materials pass (brick_red, stone_trim, ...). Prefixes drive the
  game's night behaviour: glassLit* glows, glass* dims, lamp* lights up. Every mesh gets a UV map (metre box
  projection) so tiling maps work.
"""
import bpy, bmesh, math, random
from mathutils import Vector


def hex2rgb(h):
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [(v / 12.92) if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c]  # sRGB -> linear


NIGHT = {
    'glass': "{'day': ['#8fa3b6', 0.07], 'night': ['#20262c', 0.03], 't0': 0, 't1': 1}",
    'glassLit': "{'day': ['#8fa3b6', 0.07], 'night': ['#ffd49a', 0.95], 't0': 0, 't1': 1}",
    'lamp': "{'day': ['#ffe2a8', 0.05], 'night': ['#ffe2a8', 2.2], 't0': 0, 't1': 1}",
}


def brick_image(name, size=512, tile=2.0, seed=1, header_every=0, light=True):
    """Procedural (not photographic) brick map: near-white bricks with +-8 % value variation and light
    mortar joints; the material's base colour tints it. One tile = `tile` m square, US modular brick
    (0.203 x 0.0677 m module incl. 10 mm joints). header_every>0 draws a header course every n courses."""
    import numpy as np
    rng = np.random.default_rng(seed)
    px = size / tile
    H = W = size
    img = np.ones((H, W, 3), np.float32)
    course = 0.0677
    ncourses = int(round(tile / course))
    course_px = H / ncourses
    for c in range(ncourses):
        y0 = int(round(c * course_px)); y1 = int(round((c + 1) * course_px))
        header = header_every and (c % header_every == 0)
        blen = 0.1015 if header else 0.203
        nb = int(round(tile / blen))
        bw = W / nb
        off = (0.5 if c % 2 else 0.0) * bw if not header else (0.25 * bw if c % 2 else 0)
        for k in range(-1, nb + 1):
            x0 = int(round(k * bw + off)); x1 = int(round((k + 1) * bw + off))
            v = 0.86 + rng.normal(0, 0.06)
            tint = np.array([v * (1 + rng.normal(0, 0.02)), v, v * (1 - abs(rng.normal(0, 0.02)))])
            xs = np.clip(np.arange(x0, x1), 0, W - 1) if x0 < W and x1 > 0 else []
            if len(xs):
                img[y0:y1, xs[0]:xs[-1] + 1] = tint
        # bed joint
        j = max(1, int(round(0.010 * px)))
        img[y0:y0 + j, :] = 1.15
    # head joints
    for c in range(ncourses):
        y0 = int(round(c * course_px)); y1 = int(round((c + 1) * course_px))
        header = header_every and (c % header_every == 0)
        blen = 0.1015 if header else 0.203
        nb = int(round(tile / blen)); bw = W / nb
        off = (0.5 if c % 2 else 0.0) * bw if not header else (0.25 * bw if c % 2 else 0)
        j = max(1, int(round(0.010 * px)))
        for k in range(-1, nb + 2):
            x = int(round(k * bw + off)) % W
            img[y0:y1, x:x + j] = 1.15
    img = np.clip(img / 1.15, 0, 1)
    im = bpy.data.images.get(name) or bpy.data.images.new(name, W, H, alpha=False)
    rgba = np.ones((H, W, 4), np.float32); rgba[..., :3] = img
    im.pixels.foreach_set(rgba[::-1].ravel())
    im.file_format = 'PNG'
    im.pack()
    return im


class Facade:
    """Straight wall run a -> b (game x,z), outward normal n (unit, game x,z)."""

    def __init__(self, a, b, outward_hint=None, name=''):
        self.a = a; self.b = b; self.name = name
        dx, dz = b[0] - a[0], b[1] - a[1]
        self.L = math.hypot(dx, dz)
        self.t = (dx / self.L, dz / self.L)
        # outside is on the right of a->b when seen from outside with a on the left -> n = (t.z, -t.x)?? decide by hint
        n1 = (self.t[1], -self.t[0])
        if outward_hint is not None and (n1[0] * outward_hint[0] + n1[1] * outward_hint[1]) < 0:
            n1 = (-n1[0], -n1[1])
        self.n = n1

    def p(self, u, y, d=0.0):
        """facade-local -> Blender world (X, Y, Z)."""
        x = self.a[0] + self.t[0] * u + self.n[0] * d
        z = self.a[1] + self.t[1] * u + self.n[1] * d
        return (x, -z, y)

    def dirv(self, du, dy, dd):
        x = self.t[0] * du + self.n[0] * dd
        z = self.t[1] * du + self.n[1] * dd
        return Vector((x, -z, dy))


def seg_arch(u0, u1, ys, rise, n=6):
    """Top polyline (list of (u, y)) of a segmental arch springing at ys with the given rise."""
    w = u1 - u0
    if rise <= 1e-4:
        return [(u0, ys), (u1, ys)]
    R = (w * w / 4 + rise * rise) / (2 * rise)
    cu = (u0 + u1) / 2; cy = ys + rise - R
    th = math.asin(min(1.0, (w / 2) / R))
    pts = []
    for i in range(n + 1):
        a = -th + 2 * th * i / n
        pts.append((cu + R * math.sin(a), cy + R * math.cos(a)))
    pts[0] = (u0, ys); pts[-1] = (u1, ys)
    return pts


def round_arch(u0, u1, ys, n=10):
    r = (u1 - u0) / 2; cu = (u0 + u1) / 2
    pts = [(cu - r * math.cos(math.pi * i / n), ys + r * math.sin(math.pi * i / n)) for i in range(n + 1)]
    pts[0] = (u0, ys); pts[-1] = (u1, ys)
    return pts


def offset_poly(pts, off, u0, u1, ys, kind_rise=None):
    """Offset an arch top polyline outward by `off` along vertex normals; the ends are cut radially (skewbacks),
    like a real soldier-course segmental arch, so the ring never droops to the springing line beside the opening."""
    out = []
    n = len(pts)
    for i, (u, y) in enumerate(pts):
        pu, py = pts[max(0, i - 1)]; nu, ny = pts[min(n - 1, i + 1)]
        tu, ty = nu - pu, ny - py
        l = math.hypot(tu, ty) or 1
        nx_, ny_ = -ty / l, tu / l       # left normal of the left->right direction = up
        out.append((u + nx_ * off, y + ny_ * off))
    return out


ZONE_A, ZONE_B = 8.0, 12.0


def zone_of(o):
    """Detail zone of an opening by its sill height: A pedestrian level (and all doors), B floor 3, C above."""
    if o.kind != 'window' or o.ys < ZONE_A:
        return 'A'
    return 'B' if o.ys < ZONE_B else 'C'


class Opening:
    def __init__(self, u0, u1, ys, top, recess=0.22, kind='window', **kw):
        """top: polyline [(u, y), ...] from (u0, yt) to (u1, yt) (rectangle: two points)."""
        self.u0, self.u1, self.ys, self.top, self.recess, self.kind = u0, u1, ys, top, recess, kind
        self.kw = kw

    def top_at(self, u):
        pts = self.top
        if u <= pts[0][0]:
            return pts[0][1]
        for (ua, ya), (ub, yb) in zip(pts, pts[1:]):
            if ua - 1e-6 <= u <= ub + 1e-6:
                return ya + (yb - ya) * (u - ua) / ((ub - ua) or 1)
        return pts[-1][1]


class Builder:
    def __init__(self, name):
        self.name = name
        self.bm = bmesh.new()
        self.mats = []          # list of bpy materials, index = slot
        self.mkey = {}
        self.uv_tile = {}       # mat index -> UV scale (1/tile metres)
        self.uv = self.bm.loops.layers.uv.new('UVMap')
        self.uvset = self.bm.faces.layers.int.new('uvset')   # 1 = explicit UVs given at creation

    # ---------- materials
    def mat(self, key, name, hexcol, rough=0.85, metal=0.0, image=None, tile=2.0, night=None, emit=None, alpha=None):
        m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
        m.use_nodes = True
        nt = m.node_tree
        bsdf = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
        rgb = hex2rgb(hexcol)
        bsdf.inputs['Base Color'].default_value = (*rgb, 1)
        bsdf.inputs['Roughness'].default_value = rough
        bsdf.inputs['Metallic'].default_value = metal
        for n in [n for n in nt.nodes if n.type == 'TEX_IMAGE']:
            nt.nodes.remove(n)
        if image is not None:
            tex = nt.nodes.new('ShaderNodeTexImage'); tex.image = image
            mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'
            mix.inputs['Factor'].default_value = 1.0
            mix.inputs[6].default_value = (*rgb, 1)
            nt.links.new(tex.outputs['Color'], mix.inputs[7])
            nt.links.new(mix.outputs[2], bsdf.inputs['Base Color'])
            m['neuMapSRGB'] = 1
        if emit:
            bsdf.inputs['Emission Color'].default_value = (*hex2rgb(emit[0]), 1)
            bsdf.inputs['Emission Strength'].default_value = emit[1]
        if night:
            m['neuNight'] = NIGHT[night]
        m.diffuse_color = (*rgb, 1)
        self.mkey[key] = len(self.mats)
        self.mats.append(m)
        self.uv_tile[self.mkey[key]] = 1.0 / tile
        return self.mkey[key]

    def m(self, key):
        return self.mkey[key]

    # ---------- primitives (Blender world coords)
    def poly(self, pts, mi, normal=None, uvs=None):
        if len(pts) < 3:
            return
        vs = [self.bm.verts.new(p) for p in pts]
        try:
            f = self.bm.faces.new(vs)
        except ValueError:
            return
        f.material_index = mi
        if uvs is not None:
            for l, t in zip(f.loops, uvs):
                l[self.uv].uv = t
            f[self.uvset] = 1
        if normal is not None:
            f.normal_update()
            if f.normal.dot(Vector(normal)) < 0:
                f.normal_flip()
        return f

    def fpoly(self, F, uvd, mi, nrm, uvs=None):
        """polygon from facade-local (u, y, d) points; nrm = facade-local (du, dy, dd) desired normal."""
        return self.poly([F.p(u, y, d) for (u, y, d) in uvd], mi, F.dirv(*nrm), uvs)

    def fbox(self, F, u0, u1, y0, y1, d0, d1, mi, skip=()):
        """axis-aligned box in facade frame. skip: subset of {'back','bottom','top','left','right','front'}."""
        if u1 - u0 < 1e-4 or y1 - y0 < 1e-4 or d1 - d0 < 1e-4:
            return
        q = self.fpoly
        if 'front' not in skip: q(F, [(u0, y0, d1), (u1, y0, d1), (u1, y1, d1), (u0, y1, d1)], mi, (0, 0, 1))
        if 'back' not in skip: q(F, [(u0, y0, d0), (u0, y1, d0), (u1, y1, d0), (u1, y0, d0)], mi, (0, 0, -1))
        if 'top' not in skip: q(F, [(u0, y1, d0), (u0, y1, d1), (u1, y1, d1), (u1, y1, d0)], mi, (0, 1, 0))
        if 'bottom' not in skip: q(F, [(u0, y0, d0), (u1, y0, d0), (u1, y0, d1), (u0, y0, d1)], mi, (0, -1, 0))
        if 'left' not in skip: q(F, [(u0, y0, d0), (u0, y0, d1), (u0, y1, d1), (u0, y1, d0)], mi, (-1, 0, 0))
        if 'right' not in skip: q(F, [(u1, y0, d0), (u1, y1, d0), (u1, y1, d1), (u1, y0, d1)], mi, (1, 0, 0))

    def wbox(self, x0, x1, gz0, gz1, y0, y1, mi):
        """world axis-aligned box from game coords (x east, z south, y up)."""
        X0, X1 = sorted((x0, x1)); Z0, Z1 = sorted((gz0, gz1))
        c = lambda x, z, y: (x, -z, y)
        P = self.poly
        P([c(X0, Z0, y1), c(X1, Z0, y1), c(X1, Z1, y1), c(X0, Z1, y1)], mi, (0, 0, 1))
        P([c(X0, Z0, y0), c(X1, Z0, y0), c(X1, Z1, y0), c(X0, Z1, y0)], mi, (0, 0, -1))
        P([c(X0, Z0, y0), c(X1, Z0, y0), c(X1, Z0, y1), c(X0, Z0, y1)], mi, (0, 1, 0))
        P([c(X0, Z1, y0), c(X1, Z1, y0), c(X1, Z1, y1), c(X0, Z1, y1)], mi, (0, -1, 0))
        P([c(X0, Z0, y0), c(X0, Z1, y0), c(X0, Z1, y1), c(X0, Z0, y1)], mi, (-1, 0, 0))
        P([c(X1, Z0, y0), c(X1, Z1, y0), c(X1, Z1, y1), c(X1, Z0, y1)], mi, (1, 0, 0))

    def cyl(self, cx, cz, y0, y1, r, mi, n=12, cap=True):
        c = lambda x, z, y: (x, -z, y)
        ring = [(cx + r * math.cos(2 * math.pi * i / n), cz + r * math.sin(2 * math.pi * i / n)) for i in range(n)]
        for i in range(n):
            (xa, za), (xb, zb) = ring[i], ring[(i + 1) % n]
            nx, nz = (xa + xb) / 2 - cx, (za + zb) / 2 - cz
            self.poly([c(xa, za, y0), c(xb, zb, y0), c(xb, zb, y1), c(xa, za, y1)], mi, (nx, -nz, 0))
        if cap:
            self.poly([c(x, z, y1) for x, z in ring], mi, (0, 0, 1))

    def sphere(self, cx, cy, cz, r, mi):
        bm2 = bmesh.new()
        bmesh.ops.create_icosphere(bm2, subdivisions=1, radius=r)
        for f in bm2.faces:
            self.poly([(cx + v.co.x, -cz + v.co.y, cy + v.co.z) for v in f.verts], mi,
                      (f.normal.x, f.normal.y, f.normal.z))
        bm2.free()

    # ---------- facade wall with openings
    def wall(self, F, y0, y1, openings, mi, u0=0.0, u1=None, d=0.0, reveals=True):
        """Wall plane (at offset d) from u0..u1 x y0..y1 with openings cut out; adds reveals (jambs, sill,
        arched head soffit) of each opening's recess depth unless reveals=False. Openings must not overlap."""
        if u1 is None:
            u1 = F.L
        ops = [o for o in openings if o.u1 > u0 and o.u0 < u1 and o.ys < y1 and max(y for _, y in o.top) > y0]
        brk = {u0, u1}
        for o in ops:
            for (u, _) in o.top:
                if u0 < u < u1:
                    brk.add(u)
            brk.add(max(u0, o.u0)); brk.add(min(u1, o.u1))
        brk = sorted(brk)
        clamp = lambda v: max(y0, min(y1, v))
        for ua, ub in zip(brk, brk[1:]):
            if ub - ua < 1e-5:
                continue
            um = (ua + ub) / 2
            col = sorted([o for o in ops if o.u0 < um < o.u1], key=lambda o: o.ys)
            lo_a = lo_b = y0
            for o in col:
                ya = clamp(o.ys)
                if ya > lo_a + 1e-5 or ya > lo_b + 1e-5:
                    self.fpoly(F, [(ua, lo_a, d), (ub, lo_b, d), (ub, max(ya, lo_b), d), (ua, max(ya, lo_a), d)], mi, (0, 0, 1))
                lo_a, lo_b = max(lo_a, clamp(o.top_at(ua))), max(lo_b, clamp(o.top_at(ub)))
            if y1 > lo_a + 1e-5 or y1 > lo_b + 1e-5:
                self.fpoly(F, [(ua, lo_a, d), (ub, lo_b, d), (ub, y1, d), (ua, y1, d)], mi, (0, 0, 1))
        if reveals:
            for o in ops:
                self.reveal(F, o, mi, d)

    def reveal(self, F, o, mi, d=0.0):
        r = o.recess
        yt0, yt1 = o.top[0][1], o.top[-1][1]
        q = self.fpoly
        q(F, [(o.u0, o.ys, d), (o.u0, yt0, d), (o.u0, yt0, d - r), (o.u0, o.ys, d - r)], mi, (1, 0, 0))
        q(F, [(o.u1, o.ys, d), (o.u1, o.ys, d - r), (o.u1, yt1, d - r), (o.u1, yt1, d)], mi, (-1, 0, 0))
        q(F, [(o.u0, o.ys, d), (o.u1, o.ys, d), (o.u1, o.ys, d - r), (o.u0, o.ys, d - r)], mi, (0, 1, 0))
        for (ua, ya), (ub, yb) in zip(o.top, o.top[1:]):
            q(F, [(ua, ya, d), (ua, ya, d - r), (ub, yb, d - r), (ub, yb, d)], mi, (0, -1, 0))

    # ---------- details
    def band_poly(self, F, inner, outer, d0, d1, mi):
        """A projecting band between two polylines (arch ring / soldier course): front face + outer edge + ends."""
        for (a, b), (c, e) in zip(zip(inner, inner[1:]), zip(outer, outer[1:])):
            self.fpoly(F, [(a[0], a[1], d1), (b[0], b[1], d1), (e[0], e[1], d1), (c[0], c[1], d1)], mi, (0, 0, 1))
            # outer edge (faces up/out)
            self.fpoly(F, [(c[0], c[1], d0), (c[0], c[1], d1), (e[0], e[1], d1), (e[0], e[1], d0)], mi,
                       (-(e[1] - c[1]), (e[0] - c[0]), 0))
            # inner edge (soffit of the projection)
            self.fpoly(F, [(a[0], a[1], d0), (b[0], b[1], d0), (b[0], b[1], d1), (a[0], a[1], d1)], mi,
                       ((b[1] - a[1]), -(b[0] - a[0]), 0))
        for (p, q_) in ((inner[0], outer[0]), (inner[-1], outer[-1])):
            self.fpoly(F, [(p[0], p[1], d0), (q_[0], q_[1], d0), (q_[0], q_[1], d1), (p[0], p[1], d1)], mi, (0, -1, 0))

    def window(self, F, o, mats, rail=0.44, mull=0, blind=0.0, lit=False, ac=False, frame_w=0.06,
               transom=None, glazed_door=False):
        """Window unit at the back of the opening: frame (jambs, head following the arch, sill rail),
        double-hung sashes with meeting rail, glass, optional roller blind, optional window AC unit.
        Detail by height (owner, 2026-12-23): zone A (sill < 8 m, and every door) gets everything; zone B
        (8-12 m) frame + meeting rail + blind, AC casing without grille; zone C (>= 12 m) one dark-glass inset
        panel at the reveal depth plus the AC casing (relief/colour as seen from the street), nothing else."""
        zone = zone_of(o)
        r = o.recess
        dg = -r                       # glass plane
        df = -r + 0.07                # frame front
        fm, gm = mats['frame'], mats['glassLit' if lit else 'glass']
        top = o.top
        # glass (the whole opening outline)
        pts = [(o.u1, o.ys, dg)] + [(u, y, dg) for (u, y) in reversed(top)] + [(o.u0, o.ys, dg)]
        self.fpoly(F, pts, gm, (0, 0, 1))
        # blind (inside the upper sash)
        ytop = min(y for _, y in top)
        H = ytop - o.ys
        if zone == 'C':
            if ac and not glazed_door:
                w = min(0.66, (o.u1 - o.u0) - 0.2); uc = (o.u0 + o.u1) / 2; y0 = o.ys + rail * H - 0.42
                self.fbox(F, uc - w / 2, uc + w / 2, y0, y0 + 0.40, dg + 0.08, 0.30, mats['ac'], skip=('back', 'bottom'))
            return
        if blind > 0:
            yb = ytop - blind * H * 0.9
            inner = [(max(o.u0 + frame_w, min(o.u1 - frame_w, u)), y - frame_w) for (u, y) in top]
            poly = [(o.u0 + frame_w, yb, dg + 0.012), (o.u1 - frame_w, yb, dg + 0.012)] + \
                   [(u, y, dg + 0.012) for (u, y) in reversed(inner)]
            self.fpoly(F, poly, mats['blind'], (0, 0, 1))
        # frame: jambs + bottom rail
        self.fbox(F, o.u0, o.u0 + frame_w, o.ys, ytop, dg, df, fm, skip=('back', 'left'))
        self.fbox(F, o.u1 - frame_w, o.u1, o.ys, ytop, dg, df, fm, skip=('back', 'right'))
        self.fbox(F, o.u0, o.u1, o.ys, o.ys + frame_w * 1.4, dg, df, fm, skip=('back', 'bottom'))
        # head: flat band following the arch
        inner = [(u, y - frame_w) for (u, y) in top]
        inner[0] = (o.u0, top[0][1] - frame_w); inner[-1] = (o.u1, top[-1][1] - frame_w)
        self.band_poly(F, inner, top, dg, df, fm)
        if glazed_door:
            return
        # meeting rail and sash stiles (upper sash sits 3 cm proud of the lower one)
        ym = o.ys + rail * H
        self.fbox(F, o.u0 + frame_w, o.u1 - frame_w, ym - 0.035, ym + 0.035, dg, df + 0.02, fm, skip=('back',))
        if transom is not None:
            yt = o.ys + transom
            self.fbox(F, o.u0 + frame_w, o.u1 - frame_w, yt - 0.03, yt + 0.03, dg, df, fm, skip=('back',))
        if mull:
            for k in range(1, mull + 1):
                uc = o.u0 + (o.u1 - o.u0) * k / (mull + 1)
                self.fbox(F, uc - 0.03, uc + 0.03, o.ys, ytop, dg, df, fm, skip=('back',))
        if ac:
            w = min(0.66, (o.u1 - o.u0) - 0.2); uc = (o.u0 + o.u1) / 2
            y0 = ym - 0.42
            am = mats['ac']
            self.fbox(F, uc - w / 2, uc + w / 2, y0, y0 + 0.40, dg + 0.08, 0.30, am, skip=('back',))
            # grille: shallow inset panel framed by the casing (zone A only)
            if zone == 'A':
                self.fbox(F, uc - w / 2 + 0.04, uc + w / 2 - 0.04, y0 + 0.05, y0 + 0.33, 0.30, 0.305, mats['grille'],
                          skip=('back',))

    def arch_ring(self, F, o, mi, ring=0.22, proj=0.025, ext=0.0):
        inner = [(u, y) for (u, y) in o.top]
        inner[0] = (o.u0 - ext, inner[0][1]); inner[-1] = (o.u1 + ext, inner[-1][1])
        outer = offset_poly(inner, ring, o.u0, o.u1, o.ys)
        if zone_of(o) == 'C':      # zone C: the ring's front face only (relief reads from its proud plane)
            for (a, b), (c, e) in zip(zip(inner, inner[1:]), zip(outer, outer[1:])):
                self.fpoly(F, [(a[0], a[1], proj), (b[0], b[1], proj), (e[0], e[1], proj), (c[0], c[1], proj)], mi, (0, 0, 1))
            return
        self.band_poly(F, inner, outer, 0.0, proj, mi)

    def sill(self, F, o, mi, ext=0.08, h=0.12, proj=0.06):
        skip = ('back', 'bottom') if zone_of(o) == 'C' else ('back',)
        self.fbox(F, o.u0 - ext, o.u1 + ext, o.ys - h, o.ys + 0.015, -o.recess + 0.08, proj, mi, skip=skip)

    def keystone(self, F, o, mi, h=0.42, w0=0.22, w1=0.32, proj=0.05):
        uc = (o.u0 + o.u1) / 2; yk = max(y for _, y in o.top) - 0.06
        self.fpoly(F, [(uc - w0 / 2, yk, proj), (uc + w0 / 2, yk, proj), (uc + w1 / 2, yk + h, proj),
                       (uc - w1 / 2, yk + h, proj)], mi, (0, 0, 1))
        for (ua, ya, ub, yb, s) in ((uc - w0 / 2, yk, uc - w1 / 2, yk + h, -1), (uc + w0 / 2, yk, uc + w1 / 2, yk + h, 1)):
            self.fpoly(F, [(ua, ya, 0), (ub, yb, 0), (ub, yb, proj), (ua, ya, proj)], mi, (s, 0, 0))
        self.fpoly(F, [(uc - w1 / 2, yk + h, 0), (uc - w1 / 2, yk + h, proj), (uc + w1 / 2, yk + h, proj),
                       (uc + w1 / 2, yk + h, 0)], mi, (0, 1, 0))

    def quoins(self, F, uc, y0, y1, mi, long=0.62, short=0.40, course=0.34, proj=0.03, side=0):
        """Toothed quoin strip centred at uc (side=-1: flush at left edge uc, growing right; +1 the other way)."""
        y = y0; k = 0
        while y < y1 - 0.05:
            w = long if k % 2 == 0 else short
            h = min(course - 0.02, y1 - y)
            if side == 0:
                a, b = uc - w / 2, uc + w / 2
            elif side < 0:
                a, b = uc, uc + w
            else:
                a, b = uc - w, uc
            self.fbox(F, a, b, y, y + h, -0.02, proj, mi, skip=('back',))
            y += course; k += 1

    def text(self, F, s, u, y, h, mi, d=0.0, depth=0.03, align='CENTER', font=None):
        """Raised letters (real geometry) on the facade plane; u = anchor, y = baseline."""
        cu = bpy.data.curves.new('txt', 'FONT')
        cu.body = s; cu.size = h / 0.72; cu.extrude = depth / 2; cu.align_x = align
        if font:
            cu.font = font
        ob = bpy.data.objects.new('txt', cu)
        bpy.context.scene.collection.objects.link(ob)
        dg = bpy.context.evaluated_depsgraph_get()
        me = ob.evaluated_get(dg).to_mesh()
        for f in me.polygons:
            pts = []
            for vi in f.vertices:
                v = me.vertices[vi].co
                pts.append(F.p(u + v.x, y + v.y, d + depth / 2 + v.z))
            nn = f.normal
            self.poly(pts, mi, F.dirv(nn.x, nn.y, nn.z))
        ob.evaluated_get(dg).to_mesh_clear()
        bpy.data.objects.remove(ob); bpy.data.curves.remove(cu)

    # ---------- roof
    @staticmethod
    def offset_polygon(poly, off):
        """Offset a simple polygon (game x,z) by `off` metres: positive = inward."""
        n = len(poly)
        def area(p):
            return sum(p[i][0] * p[(i + 1) % len(p)][1] - p[(i + 1) % len(p)][0] * p[i][1] for i in range(len(p))) / 2
        def shift(k):
            out = []
            for i in range(n):
                a0, b0 = poly[i - 1], poly[i]
                a1, b1 = poly[i], poly[(i + 1) % n]
                def nrm(a, b):
                    dx, dz = b[0] - a[0], b[1] - a[1]; L = math.hypot(dx, dz)
                    return (-dz / L * k, dx / L * k)
                n0, n1 = nrm(a0, b0), nrm(a1, b1)
                p0 = (a0[0] + n0[0], a0[1] + n0[1]); d0 = (b0[0] - a0[0], b0[1] - a0[1])
                p1 = (a1[0] + n1[0], a1[1] + n1[1]); d1 = (b1[0] - a1[0], b1[1] - a1[1])
                den = d0[0] * d1[1] - d0[1] * d1[0]
                if abs(den) < 1e-9:
                    out.append(p1); continue
                t = ((p1[0] - p0[0]) * d1[1] - (p1[1] - p0[1]) * d1[0]) / den
                out.append((p0[0] + d0[0] * t, p0[1] + d0[1] * t))
            return out
        A = abs(area(poly)); pa, pb = shift(abs(off)), shift(-abs(off))
        small, big = (pa, pb) if abs(area(pa)) < abs(area(pb)) else (pb, pa)
        return small if off > 0 else big

    def roof(self, poly, y_deck, y_par, mi_roof, mi_wall, mi_cope, inset=0.35, cope_over=0.05, cope_h=0.10):
        """Deck at y_deck inset by `inset`, parapet inner faces up to y_par, metal coping (top, outer lip,
        underside of the lip, inner lip)."""
        n = len(poly)
        ip = self.offset_polygon(poly, inset)
        op = self.offset_polygon(poly, -cope_over)
        ci = self.offset_polygon(poly, inset + 0.03)
        cx = sum(p[0] for p in poly) / n; cz = sum(p[1] for p in poly) / n
        self.poly([(x, -z, y_deck) for x, z in ip], mi_roof, (0, 0, 1))
        yt = y_par + 0.03
        for i in range(n):
            j = (i + 1) % n
            a, b = ip[i], ip[j]; oa, ob = poly[i], poly[j]; ca, cb = op[i], op[j]; ia, ib = ci[i], ci[j]
            out = ((oa[0] + ob[0]) / 2 - (a[0] + b[0]) / 2, -((oa[1] + ob[1]) / 2 - (a[1] + b[1]) / 2), 0)
            inn = (-out[0], -out[1], 0)
            P = self.poly
            # parapet inner face (brick), seen from the roof
            P([(a[0], -a[1], y_deck), (b[0], -b[1], y_deck), (b[0], -b[1], y_par), (a[0], -a[1], y_par)], mi_wall, inn)
            # coping: top, outer lip, lip underside, inner lip
            P([(ca[0], -ca[1], yt), (cb[0], -cb[1], yt), (ib[0], -ib[1], yt), (ia[0], -ia[1], yt)], mi_cope, (0, 0, 1))
            P([(ca[0], -ca[1], y_par - cope_h), (cb[0], -cb[1], y_par - cope_h), (cb[0], -cb[1], yt), (ca[0], -ca[1], yt)],
              mi_cope, out)
            P([(ca[0], -ca[1], y_par - cope_h), (cb[0], -cb[1], y_par - cope_h), (ob[0], -ob[1], y_par - cope_h),
               (oa[0], -oa[1], y_par - cope_h)], mi_cope, (0, 0, -1))
            P([(ia[0], -ia[1], y_par - 0.06), (ib[0], -ib[1], y_par - 0.06), (ib[0], -ib[1], yt), (ia[0], -ia[1], yt)],
              mi_cope, inn)
        return ip

    # ---------- finish
    def finish(self, obj_name, collection=None):
        bm = self.bm
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0005)
        uv = self.uv
        for f in bm.faces:
            if f[self.uvset]:
                continue
            s = self.uv_tile.get(f.material_index, 0.5)
            nrm = f.normal
            ax = max(range(3), key=lambda i: abs(nrm[i]))
            for l in f.loops:
                co = l.vert.co
                if ax == 2:
                    l[uv].uv = (co.x * s, co.y * s)
                elif ax == 0:
                    l[uv].uv = ((co.y if nrm.x > 0 else -co.y) * s, co.z * s)
                else:
                    l[uv].uv = ((-co.x if nrm.y > 0 else co.x) * s, co.z * s)
        # walls: align U along the facade direction instead of the dominant axis (better brick courses)
        me = bpy.data.meshes.new(obj_name)
        bm.to_mesh(me); bm.free()
        for m in self.mats:
            me.materials.append(m)
        ob = bpy.data.objects.new(obj_name, me)
        (collection or bpy.context.scene.collection).objects.link(ob)
        tris = sum(len(p.vertices) - 2 for p in me.polygons)
        print(f'[millkit] {obj_name}: {len(me.polygons)} faces, {tris} tris, {len(self.mats)} materials')
        return ob


def reset_scene():
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    for c in list(bpy.data.collections):
        bpy.data.collections.remove(c)
    for blk in (bpy.data.meshes, bpy.data.materials, bpy.data.images, bpy.data.curves):
        for x in list(blk):
            try:
                blk.remove(x)
            except Exception:
                pass
