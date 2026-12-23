"""fkit: tiny headless-bpy facade toolkit (real geometry, no photo textures).

Shared verbatim by research/buildings/{stearns-center,cargill-hall,nightingale-hall}/fkit.py (identical copies;
each facades.py imports the copy next to it).

Coordinates: game metres (x east, z south, y up). Blender: X = x, Y = -z, Z = y.
A Frame is one wall plane: `a` and `b` are game (x, z) points, `a` is the LEFT end seen from outside, the outward
normal is n = (-t.z, t.x) (same convention as fetch_mapillary.py facades). Local coords: u along a->b, y up,
w outward (w = 0 is the wall face, negative w is inside the wall: reveals, glass).
Everything is accumulated in one Builder (one mesh, one material slot per surface type = one draw call each).
"""
import bpy, math, os
from mathutils import Vector
from mathutils.geometry import tessellate_polygon


# ------------------------------------------------------------------ materials
def srgb(h):
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c) + (1.0,)


def material(name, hexcol, rough=0.85, metal=0.0, emit=None, emit_strength=0.0):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    bsdf = next((n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'), None)
    if bsdf is None:
        bsdf = nt.nodes.new('ShaderNodeBsdfPrincipled')
        out = next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL')
        nt.links.new(bsdf.outputs[0], out.inputs[0])
    for l in list(bsdf.inputs['Base Color'].links):
        nt.links.remove(l)
    bsdf.inputs['Base Color'].default_value = srgb(hexcol)
    bsdf.inputs['Roughness'].default_value = rough
    bsdf.inputs['Metallic'].default_value = metal
    if emit:
        bsdf.inputs['Emission Color'].default_value = srgb(emit)
        bsdf.inputs['Emission Strength'].default_value = emit_strength
    m.diffuse_color = srgb(hexcol)
    return m


# ------------------------------------------------------------------ shapes (outlines in a frame's (u, y) plane, CCW)
class Rect:
    def __init__(self, u0, u1, y0, y1):
        self.u0, self.u1, self.y0, self.y1 = u0, u1, y0, y1

    def pts(self, d=0.0):
        return [(self.u0 + d, self.y0 + d), (self.u1 - d, self.y0 + d), (self.u1 - d, self.y1 - d), (self.u0 + d, self.y1 - d)]

    def top(self, u, d=0.0):
        return self.y1 - d

    @property
    def bottom(self):
        return self.y0


class Arch:
    """Rectangle with a segmental (circular-segment) head: jambs to y1 (spring line), crown at y1 + rise."""
    def __init__(self, u0, u1, y0, y1, rise, n=8):
        self.u0, self.u1, self.y0, self.y1, self.rise, self.n = u0, u1, y0, y1, rise, n

    def _circle(self, d):
        half = (self.u1 - self.u0) / 2 - d
        r = max(self.rise, 1e-3)
        R = (half * half + r * r) / (2 * r)
        cu, cy = (self.u0 + self.u1) / 2, self.y1 + r - R - d      # centre (head offset down by d)
        return cu, cy, R, half

    def top(self, u, d=0.0):
        cu, cy, R, half = self._circle(d)
        x = max(-half, min(half, u - cu))
        return cy + math.sqrt(max(R * R - x * x, 0))

    def pts(self, d=0.0):
        cu, cy, R, half = self._circle(d)
        P = [(self.u0 + d, self.y0 + d), (self.u1 - d, self.y0 + d)]
        for i in range(self.n + 1):
            u = cu + half - 2 * half * i / self.n
            P.append((u, self.top(u, d)))
        return P

    @property
    def bottom(self):
        return self.y0


class Circle:
    def __init__(self, cu, cy, r, n=32):
        self.cu, self.cy, self.r, self.n = cu, cy, r, n

    def pts(self, d=0.0):
        r = self.r - d
        return [(self.cu + r * math.cos(2 * math.pi * i / self.n - math.pi / 2), self.cy + r * math.sin(2 * math.pi * i / self.n - math.pi / 2))
                for i in range(self.n)]

    def top(self, u, d=0.0):
        r = self.r - d
        x = u - self.cu
        return self.cy + math.sqrt(max(r * r - x * x, 0))

    def bot(self, u, d=0.0):
        r = self.r - d
        x = u - self.cu
        return self.cy - math.sqrt(max(r * r - x * x, 0))

    @property
    def bottom(self):
        return self.cy - self.r


# ------------------------------------------------------------------ builder
class Builder:
    def __init__(self, name):
        self.name = name
        self.V, self.F, self.M, self.UV = [], [], [], []
        self.mats, self.mi = [], {}

    def mat(self, m):
        if m.name not in self.mi:
            self.mi[m.name] = len(self.mats)
            self.mats.append(m)
        return self.mi[m.name]

    def poly(self, pts, m, nrm=None, uv=None):
        """pts: Blender-space Vectors. nrm: wanted normal (face flipped if it disagrees). uv: per-vertex (s,t)."""
        pts = [Vector(p) for p in pts]
        if len(pts) < 3:
            return
        n = Vector((0, 0, 0))
        for i in range(len(pts)):
            a, b = pts[i], pts[(i + 1) % len(pts)]
            n += Vector(((a.y - b.y) * (a.z + b.z), (a.z - b.z) * (a.x + b.x), (a.x - b.x) * (a.y + b.y)))
        if n.length < 1e-9:
            return
        if nrm is not None and n.dot(Vector(nrm)) < 0:
            pts = pts[::-1]
            if uv:
                uv = uv[::-1]
            n = -n
        if uv is None:
            uv = auto_uv(pts, n.normalized())
        i0 = len(self.V)
        self.V.extend(pts)
        self.F.append(tuple(range(i0, i0 + len(pts))))
        self.M.append(self.mat(m))
        self.UV.append(uv)

    def box(self, c, size, m, rotz=0.0, skip=''):
        """axis-aligned (after rotz about Z) box; c = Blender centre of the BOTTOM face, size = (sx, sy, sz)."""
        sx, sy, sz = size
        ca, sa = math.cos(rotz), math.sin(rotz)
        def P(x, y, z):
            return Vector((c[0] + x * ca - y * sa, c[1] + x * sa + y * ca, c[2] + z))
        X, Y = sx / 2, sy / 2
        q = {
            'b': ([P(-X, -Y, 0), P(-X, Y, 0), P(X, Y, 0), P(X, -Y, 0)], (0, 0, -1)),
            't': ([P(-X, -Y, sz), P(X, -Y, sz), P(X, Y, sz), P(-X, Y, sz)], (0, 0, 1)),
            'x': ([P(-X, -Y, 0), P(-X, -Y, sz), P(-X, Y, sz), P(-X, Y, 0)], (-ca, -sa, 0)),
            'X': ([P(X, -Y, 0), P(X, Y, 0), P(X, Y, sz), P(X, -Y, sz)], (ca, sa, 0)),
            'y': ([P(-X, -Y, 0), P(X, -Y, 0), P(X, -Y, sz), P(-X, -Y, sz)], (sa, -ca, 0)),
            'Y': ([P(-X, Y, 0), P(-X, Y, sz), P(X, Y, sz), P(X, Y, 0)], (-sa, ca, 0)),
        }
        for k, (pts, n) in q.items():
            if k not in skip:
                self.poly(pts, m, n)

    def prism(self, base, z0, z1, m, top=True, bottom=False):
        """vertical prism over a Blender-XY polygon (list of (x, y))."""
        n = len(base)
        for i in range(n):
            a, b = base[i], base[(i + 1) % n]
            nx, ny = b[1] - a[1], -(b[0] - a[0])
            cx = sum(p[0] for p in base) / n; cy = sum(p[1] for p in base) / n
            mx, my = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
            if nx * (mx - cx) + ny * (my - cy) < 0:
                nx, ny = -nx, -ny
            self.poly([(a[0], a[1], z0), (b[0], b[1], z0), (b[0], b[1], z1), (a[0], a[1], z1)], m, (nx, ny, 0))
        if top:
            self.fill([(p[0], p[1], z1) for p in base], m, (0, 0, 1))
        if bottom:
            self.fill([(p[0], p[1], z0) for p in base], m, (0, 0, -1))

    def fill(self, pts, m, nrm, holes=()):
        """planar polygon (with holes) -> triangles. pts in Blender space."""
        loops = [[Vector(p) for p in pts]] + [[Vector(p) for p in h] for h in holes]
        flat = [p for l in loops for p in l]
        for t in tessellate_polygon(loops):
            self.poly([flat[t[0]], flat[t[1]], flat[t[2]]], m, nrm)

    def text(self, body, font, cap, origin, right, up, m, depth=0.012, align='CENTER'):
        """letters as mesh: cap height `cap` (m), baseline centre `origin` (Blender Vector), `right`/`up` unit
        vectors of the text plane (normal = right x up)."""
        cu = bpy.data.curves.new('tmp_txt', 'FONT')
        cu.body = body
        if font and os.path.exists(font):
            cu.font = bpy.data.fonts.load(font, check_existing=True)
        cu.align_x = align
        cu.size = cap / 0.72
        cu.extrude = depth / 2
        cu.resolution_u = 2
        ob = bpy.data.objects.new('tmp_txt', cu)
        bpy.context.scene.collection.objects.link(ob)
        dg = bpy.context.evaluated_depsgraph_get()
        me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
        R, U = Vector(right).normalized(), Vector(up).normalized()
        N = R.cross(U)
        O = Vector(origin) + N * (depth / 2)
        for p in me.polygons:
            pts = [O + R * me.vertices[i].co.x + U * me.vertices[i].co.y + N * me.vertices[i].co.z for i in p.vertices]
            nl = p.normal
            self.poly(pts, m, R * nl.x + U * nl.y + N * nl.z)
        bpy.data.objects.remove(ob)
        bpy.data.curves.remove(cu)
        bpy.data.meshes.remove(me)

    def build(self, coll=None, merge=0.0005):
        import bmesh
        me = bpy.data.meshes.get(self.name)
        if me:
            for o in list(bpy.data.objects):
                if o.data == me:
                    bpy.data.objects.remove(o)
            bpy.data.meshes.remove(me)
        me = bpy.data.meshes.new(self.name)
        me.from_pydata([tuple(v) for v in self.V], [], self.F)
        for m in self.mats:
            me.materials.append(m)
        for p, mi in zip(me.polygons, self.M):
            p.material_index = mi
        uvl = me.uv_layers.new(name='UVMap')
        k = 0
        for p, uv in zip(me.polygons, self.UV):
            for j, li in enumerate(p.loop_indices):
                uvl.data[li].uv = uv[j]
        me.validate()
        bm = bmesh.new(); bm.from_mesh(me)
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=merge)
        bm.to_mesh(me); bm.free()
        for p in me.polygons:
            p.use_smooth = False
        ob = bpy.data.objects.new(self.name, me)
        (coll or bpy.context.scene.collection).objects.link(ob)
        return ob

    def tris(self):
        return sum(len(f) - 2 for f in self.F)


def auto_uv(pts, n):
    """planar metre UVs: vertical faces -> (horizontal along face, z); horizontal faces -> (x, y)."""
    if abs(n.z) > 0.7:
        return [(p.x, p.y) for p in pts]
    h = Vector((-n.y, n.x, 0)).normalized()
    return [(p.dot(h), p.z) for p in pts]


# ------------------------------------------------------------------ frames
def B(x, z, y=0.0):
    """game (x, z, y) -> Blender Vector"""
    return Vector((x, -z, y))


class Frame:
    def __init__(self, bld, a, b, u_off=0.0):
        self.bld = bld
        self.a = a
        dx, dz = b[0] - a[0], b[1] - a[1]
        self.L = math.hypot(dx, dz)
        self.tx, self.tz = dx / self.L, dz / self.L
        self.nx, self.nz = -self.tz, self.tx
        self.u_off = u_off

    def P(self, u, y, w=0.0):
        u -= self.u_off
        return Vector((self.a[0] + self.tx * u + self.nx * w, -(self.a[1] + self.tz * u + self.nz * w), y))

    @property
    def N(self):
        return Vector((self.nx, -self.nz, 0.0))

    @property
    def T(self):
        return Vector((self.tx, -self.tz, 0.0))

    @property
    def rot(self):
        """Z rotation of the frame (Blender): local x -> T"""
        return math.atan2(-self.tz, self.tx)

    def _uv(self, pts2):
        return [(u, y) for u, y in pts2]

    # --- planar pieces
    def face(self, pts2, w, m, facing=1):
        self.bld.poly([self.P(u, y, w) for u, y in pts2], m, self.N * facing, uv=None)

    def quad(self, u0, u1, y0, y1, w, m, facing=1):
        self.face([(u0, y0), (u1, y0), (u1, y1), (u0, y1)], w, m, facing)

    def wall(self, u0, u1, y0, y1, m, holes=(), w=0.0, outline=None):
        """wall plane with holes (each a list of (u, y)); outline overrides the rectangle."""
        out = outline or [(u0, y0), (u1, y0), (u1, y1), (u0, y1)]
        self.bld.fill([self.P(u, y, w) for u, y in out], m, self.N, holes=[[self.P(u, y, w) for u, y in h] for h in holes])

    def hface(self, u0, u1, y, w0, w1, m, up=True):
        self.bld.poly([self.P(u0, y, w0), self.P(u1, y, w0), self.P(u1, y, w1), self.P(u0, y, w1)], m, (0, 0, 1 if up else -1))

    def side(self, u, y0, y1, w0, w1, m, facing):
        """vertical face at u (normal +-T)"""
        self.bld.poly([self.P(u, y0, w0), self.P(u, y0, w1), self.P(u, y1, w1), self.P(u, y1, w0)], m, self.T * facing)

    def box(self, u0, u1, y0, y1, w0, w1, m, skip=''):
        """u/y/w aligned box. skip letters: f(ront w1) k(back w0) l(eft u0) r(ight u1) t(op) b(ottom)"""
        if 'f' not in skip: self.quad(u0, u1, y0, y1, w1, m, 1)
        if 'k' not in skip: self.quad(u0, u1, y0, y1, w0, m, -1)
        if 'l' not in skip: self.side(u0, y0, y1, w0, w1, m, -1)
        if 'r' not in skip: self.side(u1, y0, y1, w0, w1, m, 1)
        if 't' not in skip: self.hface(u0, u1, y1, w0, w1, m, True)
        if 'b' not in skip: self.hface(u0, u1, y0, w0, w1, m, False)

    # --- openings
    def reveal(self, pts2, w0, w1, m):
        """side faces of a hole (outline pts2, CCW in (u, y)) from w0 (front) back to w1, facing into the hole."""
        n = len(pts2)
        cu = sum(p[0] for p in pts2) / n; cy = sum(p[1] for p in pts2) / n
        for i in range(n):
            (ua, ya), (ub, yb) = pts2[i], pts2[(i + 1) % n]
            # inward 2D normal: toward the centroid
            ex, ey = ub - ua, yb - ya
            nu, ny = -ey, ex
            if nu * (cu - (ua + ub) / 2) + ny * (cy - (ya + yb) / 2) < 0:
                nu, ny = -nu, -ny
            nrm = self.T * nu + Vector((0, 0, ny))
            self.bld.poly([self.P(ua, ya, w0), self.P(ub, yb, w0), self.P(ub, yb, w1), self.P(ua, ya, w1)], m, nrm)

    def ring(self, shape, d, w0, w1, m, inner_side=True):
        """flat frame ring: between shape.pts() and shape.pts(d) at w1 (front), plus its inner reveal back to w0."""
        outer, inner = shape.pts(), shape.pts(d)
        self.bld.fill([self.P(u, y, w1) for u, y in outer], m, self.N, holes=[[self.P(u, y, w1) for u, y in inner]])
        if inner_side:
            self.reveal(inner, w1, w0, m)

    def window(self, shape, depth, reveal_m, frame_m, glass_m, fw=0.06, fd=0.08, mull_u=(), mull_y=(), mw=0.05,
               sill=None, back=None, glass_w=None):
        """punched opening: reveal, frame ring at the back of the reveal, glass, mullions/transoms.
        sill = (material, height, projection, overhang each side) -> stone/metal sill under the opening.
        back = material for an opaque back panel instead of glass (e.g. louvres / spandrel)."""
        wb = -depth
        self.reveal(shape.pts(), 0.0, wb, reveal_m)
        self.ring(shape, fw, wb, wb + fd, frame_m)
        gw = glass_w if glass_w is not None else wb + fd * 0.45
        self.face(shape.pts(fw), gw, back or glass_m)
        for u in mull_u:
            yb, yt = shape.bottom + fw, shape.top(u, fw)
            self.box(u - mw / 2, u + mw / 2, yb, yt, gw, wb + fd, frame_m, skip='k')
        for y in mull_y:
            u0, u1 = self._span(shape, y, fw)
            self.box(u0, u1, y - mw / 2, y + mw / 2, gw, wb + fd, frame_m, skip='k')
        if sill:
            sm, sh, sp, so = sill
            P = shape.pts()
            u0 = min(p[0] for p in P) - so; u1 = max(p[0] for p in P) + so
            y0 = shape.bottom
            self.box(u0, u1, y0 - sh, y0, wb + 0.02, sp, sm)

    def _span(self, shape, y, d):
        P = shape.pts(d)
        us = []
        n = len(P)
        for i in range(n):
            (ua, ya), (ub, yb) = P[i], P[(i + 1) % n]
            if (ya - y) * (yb - y) < 0 or (ya == y and yb != y):
                t = (y - ya) / (yb - ya)
                us.append(ua + (ub - ua) * t)
        if len(us) < 2:
            return min(p[0] for p in P), max(p[0] for p in P)
        return min(us), max(us)


def clear_scene():
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o)
    for coll in (bpy.data.meshes, bpy.data.materials, bpy.data.curves, bpy.data.images, bpy.data.textures):
        for d in list(coll):
            if d.users == 0:
                coll.remove(d)


def stats(ob):
    me = ob.data
    return sum(len(p.vertices) - 2 for p in me.polygons), len(me.materials)
