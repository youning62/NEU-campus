# Facade kit for headless Blender (bpy) building generators — robinson-hall / blackman-auditorium.
# Geometry is accumulated per material and emitted as ONE mesh object per material (one draw call each).
# Coordinates: callers use GAME (x east, z south, y up) metres; Blender gets X = x, Y = -z, Z = y.
# Every face is oriented explicitly (outward normal given), every mesh gets a metre-based UV map.
import bpy, bmesh, math
import numpy as np
from mathutils import Vector


# ------------------------------------------------------------------ materials
def srgb2lin(c):
    return ((c + 0.055) / 1.055) ** 2.4 if c > 0.04045 else c / 12.92


def hex2lin(h):
    h = h.lstrip('#')
    return [srgb2lin(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4)]


def reset_scene(slug):
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    for c in list(bpy.data.collections):
        bpy.data.collections.remove(c)
    for blk in (bpy.data.meshes, bpy.data.curves, bpy.data.materials, bpy.data.images):
        for x in list(blk):
            blk.remove(x)
    sc = bpy.context.scene
    sc['neu_slug'] = slug
    sc['neu_axes'] = 'X=east Y=north Z=up, metres, origin 42.3398N 71.0892W'
    col = bpy.data.collections.new(slug)
    sc.collection.children.link(col)
    return col


def masonry_image(name, kind='brick', seed=1, W=512):
    """small tiling grey modulation map (multiplied onto the base colour); 1 tile = 2 m x 2 m.
    brick: running bond 0.2 x 0.0667 m courses (10 x 30 per tile); block: 1.2 x 0.4 m (precast / stone joints)."""
    rng = np.random.default_rng(seed)
    yy, xx = np.mgrid[0:W, 0:W]
    if kind == 'brick':
        rows, cols, joint = 30, 10, 1.6
    elif kind == 'block':
        rows, cols, joint = 5, 2, 1.4      # 2 m tile -> 0.4 m courses, 1.0 m blocks
    else:
        rows, cols, joint = 1, 1, 0.0
    rh, cw = W / rows, W / cols
    r = (yy / rh).astype(int)
    off = np.where(r % 2 == 1, cw / 2, 0)
    c = (((xx + off) % W) / cw).astype(int)
    tone = rng.normal(1.0, 0.045 if kind == 'brick' else 0.015, (rows + 1, cols + 2))
    face = tone[r, c]
    if joint > 0:
        jy = (yy % rh) < joint
        jx = ((xx + off) % cw) < joint
        face = np.where(jy | jx, 1.07 if kind == 'brick' else 0.9, face)
    face = face * rng.normal(1.0, 0.015, (W, W))
    img = np.ones((W, W, 4), np.float32)
    for k in range(3):
        img[:, :, k] = np.clip(face * 0.92, 0, 1)
    im = bpy.data.images.new(name, W, W, alpha=False)
    im.pixels.foreach_set(img[::-1].ravel())
    im.pack()
    return im


def make_mat(name, hexcol, rough=0.85, metal=0.0, image=None, emit=None, alpha=None):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    lin = hex2lin(hexcol)
    b.inputs['Base Color'].default_value = (*lin, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if image is not None:
        t = nt.nodes.new('ShaderNodeTexImage')
        t.image = image
        mix = nt.nodes.new('ShaderNodeMix')
        mix.data_type = 'RGBA'
        mix.blend_type = 'MULTIPLY'
        mix.inputs['Factor'].default_value = 1.0
        mix.inputs[6].default_value = (*lin, 1)
        nt.links.new(t.outputs['Color'], mix.inputs[7])
        nt.links.new(mix.outputs[2], b.inputs['Base Color'])
        m['neuMapSRGB'] = 1
    if emit is not None:
        b.inputs['Emission Color'].default_value = (*hex2lin(emit), 1)
        b.inputs['Emission Strength'].default_value = 0.0
    m.diffuse_color = (*lin, 1)
    return m


# ------------------------------------------------------------------ geometry accumulator
def B(x, y, z):
    """game (x, y up, z south) -> Blender Vector"""
    return Vector((x, -z, y))


class Geo:
    def __init__(self, slug, coll):
        self.slug, self.coll = slug, coll
        self.buf = {}      # mat name -> [verts, faces, uvs]
        self.mats = {}
        self.tex = {}      # mat name -> UV metres per tile

    def add_mat(self, key, mat, tile=2.0):
        self.mats[key] = mat
        self.tex[key] = tile
        self.buf.setdefault(key, [[], [], []])

    def face(self, key, pts, normal=None):
        """pts: Blender Vectors (planar polygon). normal: desired outward normal (Vector) or None = keep order."""
        if len(pts) < 3:
            return
        if normal is not None:
            n = (pts[1] - pts[0]).cross(pts[2] - pts[0])
            if n.length < 1e-12 and len(pts) > 3:
                n = (pts[2] - pts[0]).cross(pts[3] - pts[0])
            if n.dot(normal) < 0:
                pts = list(reversed(pts))
        V, F, U = self.buf[key]
        n = normal if normal is not None else (pts[1] - pts[0]).cross(pts[2] - pts[0])
        n = n.normalized() if n.length > 0 else Vector((0, 0, 1))
        T = self.tex[key]
        base = len(V)
        if abs(n.z) > 0.7:
            uv = [(p.x / T, p.y / T) for p in pts]
        else:
            h = Vector((0, 0, 1)).cross(n)
            h = h.normalized() if h.length > 1e-9 else Vector((1, 0, 0))
            uv = [(p.dot(h) / T, p.z / T) for p in pts]
        V.extend(pts)
        U.extend(uv)
        F.append(tuple(range(base, base + len(pts))))

    def emit(self):
        out = []
        for key, (V, F, U) in self.buf.items():
            if not F:
                continue
            me = bpy.data.meshes.new(f'{self.slug}:{key}')
            me.from_pydata([tuple(v) for v in V], [], F)
            uvl = me.uv_layers.new(name='UVMap')
            for poly in me.polygons:
                for li in poly.loop_indices:
                    vi = me.loops[li].vertex_index
                    uvl.data[li].uv = U[vi]
            me.materials.append(self.mats[key])
            me.validate(clean_customdata=False)
            me.update()
            # weld coincident verts per face-set is not needed; keep flat shading
            for p in me.polygons:
                p.use_smooth = False
            o = bpy.data.objects.new(f'{self.slug}:{key}', me)
            self.coll.objects.link(o)
            out.append(o)
        return out

    def tris(self):
        return sum(sum(len(f) - 2 for f in F) for (V, F, U) in self.buf.values())

    # -------------------------------------------------------------- solids in world (game) coords
    def prism(self, key, poly, y0, y1, top=None, bottom=None, sides=True, skip=()):
        """vertical prism over a game (x,z) polygon; top/bottom = material key or None; skip = edge indices w/o side"""
        n = len(poly)
        area = 0.0
        for i in range(n):
            x0, z0 = poly[i]; x1, z1 = poly[(i + 1) % n]
            area += x0 * z1 - x1 * z0
        # area > 0 in (x,z) means clockwise seen from above (z south) ... compute orientation in Blender XY instead
        P = [B(x, 0, z) for x, z in poly]
        a2 = sum(P[i].x * P[(i + 1) % n].y - P[(i + 1) % n].x * P[i].y for i in range(n))
        ccw = a2 > 0
        if sides:
            for i in range(n):
                if i in skip:
                    continue
                p, q = poly[i], poly[(i + 1) % n]
                A0, B0 = B(p[0], y0, p[1]), B(q[0], y0, q[1])
                A1, B1 = B(p[0], y1, p[1]), B(q[0], y1, q[1])
                e = B0 - A0
                out = Vector((e.y, -e.x, 0)) if ccw else Vector((-e.y, e.x, 0))
                self.face(key, [A0, B0, B1, A1], out)
        if top:
            self.face(top, [B(x, y1, z) for x, z in poly], Vector((0, 0, 1)))
        if bottom:
            self.face(bottom, [B(x, y0, z) for x, z in poly], Vector((0, 0, -1)))

    def slab(self, key, poly, y, up=True):
        self.face(key, [B(x, y, z) for x, z in poly], Vector((0, 0, 1 if up else -1)))

    def cyl(self, key, x, z, r, y0, y1, seg=10, top=None):
        poly = [(x + r * math.cos(2 * math.pi * k / seg), z + r * math.sin(2 * math.pi * k / seg)) for k in range(seg)]
        self.prism(key, poly, y0, y1, top=top)


class Frame:
    """facade frame on game edge a->b. s along the edge (from the end that is LEFT seen from outside),
    y up, d outward (+) / inward (-). `inside` = any game (x,z) point inside the building."""

    def __init__(self, a, b, inside):
        A, Bv = Vector((a[0], -a[1], 0)), Vector((b[0], -b[1], 0))
        t = (Bv - A).normalized()
        n = t.cross(Vector((0, 0, 1)))
        I = Vector((inside[0], -inside[1], 0))
        if n.dot(I - A) > 0:          # n points inside: swap ends so that n = outward and a = left end
            A, Bv = Bv, A
            t = -t
            n = t.cross(Vector((0, 0, 1)))
        self.A, self.t, self.n = A, t, n
        self.L = (Bv - A).length
        self.Z = Vector((0, 0, 1))

    def P(self, s, y, d=0.0):
        return self.A + self.t * s + self.n * d + self.Z * y

    def game(self, s, d=0.0):
        p = self.A + self.t * s + self.n * d
        return (p.x, -p.y)

    def s_of(self, x, z):
        return (Vector((x, -z, 0)) - self.A).dot(self.t)

    # ---- primitives in the frame
    def quad(self, G, key, s0, s1, y0, y1, d, facing=+1):
        """facade-parallel quad at depth d, facing outward (+1) or inward (-1)"""
        G.face(key, [self.P(s0, y0, d), self.P(s1, y0, d), self.P(s1, y1, d), self.P(s0, y1, d)], self.n * facing)

    def box(self, G, key, s0, s1, y0, y1, d0, d1, back=False, bottom=True, top=True, ends=True):
        if s1 < s0: s0, s1 = s1, s0
        if d1 < d0: d0, d1 = d1, d0
        P = self.P
        G.face(key, [P(s0, y0, d1), P(s1, y0, d1), P(s1, y1, d1), P(s0, y1, d1)], self.n)        # front
        if back:
            G.face(key, [P(s0, y0, d0), P(s1, y0, d0), P(s1, y1, d0), P(s0, y1, d0)], -self.n)
        if top:
            G.face(key, [P(s0, y1, d0), P(s1, y1, d0), P(s1, y1, d1), P(s0, y1, d1)], self.Z)
        if bottom:
            G.face(key, [P(s0, y0, d0), P(s1, y0, d0), P(s1, y0, d1), P(s0, y0, d1)], -self.Z)
        if ends:
            G.face(key, [P(s0, y0, d0), P(s0, y0, d1), P(s0, y1, d1), P(s0, y1, d0)], -self.t)
            G.face(key, [P(s1, y0, d0), P(s1, y0, d1), P(s1, y1, d1), P(s1, y1, d0)], self.t)

    def wall(self, G, key, s0, s1, y0, y1, holes=(), d=0.0):
        """facade face s0..s1 x y0..y1 at depth d minus rectangular holes [(a, b, c, e)] (s a..b, y c..e)"""
        hs = [(max(a, s0), min(b, s1), max(c, y0), min(e, y1)) for a, b, c, e in holes
              if b > s0 and a < s1 and e > y0 and c < y1]
        xs = sorted({s0, s1, *[h[0] for h in hs], *[h[1] for h in hs]})
        for i in range(len(xs) - 1):
            xa, xb = xs[i], xs[i + 1]
            if xb - xa < 1e-6:
                continue
            xm = (xa + xb) / 2
            cov = sorted((h[2], h[3]) for h in hs if h[0] <= xm <= h[1])
            y = y0
            for c, e in cov:
                if c > y + 1e-6:
                    self.quad(G, key, xa, xb, y, c, d)
                y = max(y, e)
            if y1 > y + 1e-6:
                self.quad(G, key, xa, xb, y, y1, d)

    def reveal(self, G, key, s0, s1, y0, y1, depth, d=0.0, sill=True):
        """the four inner faces of a recessed opening from d to d - depth"""
        P = self.P
        d0, d1 = d - depth, d
        G.face(key, [P(s0, y0, d0), P(s0, y0, d1), P(s0, y1, d1), P(s0, y1, d0)], self.t)      # left jamb faces +s
        G.face(key, [P(s1, y0, d0), P(s1, y0, d1), P(s1, y1, d1), P(s1, y1, d0)], -self.t)
        G.face(key, [P(s0, y1, d0), P(s1, y1, d0), P(s1, y1, d1), P(s0, y1, d1)], -self.Z)     # head faces down
        if sill:
            G.face(key, [P(s0, y0, d0), P(s1, y0, d0), P(s1, y0, d1), P(s0, y0, d1)], self.Z)

    def window(self, G, frame_key, glass_key, s0, s1, y0, y1, d, fw=0.06, fd=0.08, cols=1, rows=(), mw=0.05):
        """glazed unit in the plane d (glass at d - 0.03): perimeter frame fw wide / fd deep,
        `cols` equal lights, `rows` = transom heights (absolute y)."""
        self.quad(G, glass_key, s0, s1, y0, y1, d - 0.03)
        self.box(G, frame_key, s0, s0 + fw, y0, y1, d - 0.03, d + fd - 0.03, ends=False, top=False, bottom=False)
        self.box(G, frame_key, s1 - fw, s1, y0, y1, d - 0.03, d + fd - 0.03, ends=False, top=False, bottom=False)
        self.box(G, frame_key, s0 + fw, s1 - fw, y1 - fw, y1, d - 0.03, d + fd - 0.03, ends=False, top=False)
        self.box(G, frame_key, s0 + fw, s1 - fw, y0, y0 + fw, d - 0.03, d + fd - 0.03, ends=False, bottom=False)
        for k in range(1, cols):
            c = s0 + (s1 - s0) * k / cols
            self.box(G, frame_key, c - mw / 2, c + mw / 2, y0 + fw, y1 - fw, d - 0.03, d + fd - 0.03 - 0.01, ends=False, top=False, bottom=False)
        for yy in rows:
            self.box(G, frame_key, s0 + fw, s1 - fw, yy - mw / 2, yy + mw / 2, d - 0.03, d + fd - 0.03 - 0.01, ends=False)

    def panel(self, G, frame_key, glass_key, s0, s1, y0, y1, d, fw=0.06):
        """zone C window (floor 4+): one dark-glass inset panel with a flat frame ring (no boxes, no mullions)"""
        self.quad(G, glass_key, s0 + fw, s1 - fw, y0 + fw, y1 - fw, d - 0.03)
        e = d - 0.01
        self.quad(G, frame_key, s0, s1, y0, y0 + fw, e)
        self.quad(G, frame_key, s0, s1, y1 - fw, y1, e)
        self.quad(G, frame_key, s0, s0 + fw, y0 + fw, y1 - fw, e)
        self.quad(G, frame_key, s1 - fw, s1, y0 + fw, y1 - fw, e)
        # the frame ring sits 2 cm in front of the glass: close the gap with the inner sides
        P = self.P
        G.face(glass_key, [P(s0 + fw, y0 + fw, d - 0.03), P(s1 - fw, y0 + fw, d - 0.03), P(s1 - fw, y0 + fw, e), P(s0 + fw, y0 + fw, e)], self.Z)

    def sweep(self, G, key, s0, s1, prof, ends=True):
        """profile [(d, y), ...] (closed, CCW seen from +s end) swept along s0..s1 (cornices, copings)"""
        n = len(prof)
        P = self.P
        cd = sum(p[0] for p in prof) / n
        cy = sum(p[1] for p in prof) / n
        for k in range(n):
            (da, ya), (db, yb) = prof[k], prof[(k + 1) % n]
            nn = self.n * (yb - ya) - self.Z * (db - da)       # candidate normal of segment
            mid = Vector((0, 0, 0)) + self.n * ((da + db) / 2 - cd) + self.Z * ((ya + yb) / 2 - cy)
            if nn.dot(mid) < 0:
                nn = -nn
            G.face(key, [P(s0, ya, da), P(s1, ya, da), P(s1, yb, db), P(s0, yb, db)], nn)
        if ends:
            G.face(key, [P(s0, y, dd) for dd, y in prof], -self.t)
            G.face(key, [P(s1, y, dd) for dd, y in prof], self.t)


def arc(cu, cv, r, a0, a1, n=7):
    out = []
    for k in range(n + 1):
        a = math.radians(a0 + (a1 - a0) * k / n)
        out.append((cu + r * math.cos(a), cv + r * math.sin(a)))
    return out


def rrect(u0, u1, v0, v1, r, n=7):
    return [*arc(u1 - r, v0 + r, r, -90, 0, n), *arc(u1 - r, v1 - r, r, 0, 90, n),
            *arc(u0 + r, v1 - r, r, 90, 180, n), *arc(u0 + r, v0 + r, r, 180, 270, n)]


def save_and_report(G, path):
    objs = G.emit()
    print('GEO', G.slug, 'objects', len(objs), 'tris', G.tris())
    for o in objs:
        print('  ', o.name, sum(len(p.vertices) - 2 for p in o.data.polygons))
    bpy.ops.wm.save_as_mainfile(filepath=path, compress=True)
    return objs
