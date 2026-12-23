"""bkit: small headless-bpy geometry kit for the Columbus facade scripts (columbus-716, columbus-780, squashbusters).

It mirrors the semantics of src/world/lib/facadeKit.js (frame / quad / fbox / wallWithHoles / window) so the
measured layouts of the earlier JS rounds port 1:1, but the result is real Blender geometry saved in the .blend and
exported to the GLB. Everything is plain geometry + flat PBR colours (no photo textures).

Coordinates: all inputs are GAME coords [x east, y up, z south] in metres; flush() converts to Blender
(X = x, Y = -z, Z = y). A facade frame F = frame(a, b) has origin a, t along a->b, outward normal n = (-t.z, t.x)
(the footprint ring must be ordered so that the outside is on the right of a->b, as in the JS modules).
L(u, y, w): u along the facade, y up, w outward (negative = into the wall).
Usage inside a facades.py:
    import sys, os; sys.path.insert(0, os.path.join(<repo>, 'research/buildings/columbus-716')); from bkit import Kit
"""
import bpy, bmesh, math, os
from mathutils import Vector
from mathutils.geometry import tessellate_polygon


def srgb2lin(h):
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c]


class Frame:
    def __init__(self, a, b):
        dx, dz = b[0] - a[0], b[1] - a[1]
        self.len = math.hypot(dx, dz)
        self.a = a
        self.t = (dx / self.len, dz / self.len)
        self.n = (-self.t[1], self.t[0])

    def L(self, u, y, w):
        a, t, n = self.a, self.t, self.n
        return (a[0] + t[0] * u + n[0] * w, y, a[1] + t[1] * u + n[1] * w)


class Kit:
    def __init__(self, slug):
        self.slug = slug
        self.mats = {}      # name -> dict(color, rough, metal, alpha)
        self.b = {}         # name -> [verts (flat list of tuples), uvs]

    # ------------------------------------------------------------------ materials / buckets
    def mat(self, name, color, rough=0.85, metal=0.0, emit=None):
        self.mats[name] = dict(color=color, rough=rough, metal=metal, emit=emit)
        self.b.setdefault(name, ([], []))
        return name

    def tri(self, m, a, b, c, n, ua=(0, 0), ub=(1, 0), uc=(1, 1)):
        e1 = (b[0] - a[0], b[1] - a[1], b[2] - a[2]); e2 = (c[0] - a[0], c[1] - a[1], c[2] - a[2])
        cr = (e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0])
        if cr[0] * n[0] + cr[1] * n[1] + cr[2] * n[2] < 0:
            b, c = c, b; ub, uc = uc, ub
        V, U = self.b[m]
        V.extend((a, b, c)); U.extend((ua, ub, uc))

    def poly3(self, m, pts, n=None):
        """planar convex-or-concave polygon (list of 3D game points) -> triangles; n = facing normal"""
        if n is None:
            n = newell(pts)
        # project on dominant plane for UVs and tessellation
        ax = max(range(3), key=lambda i: abs(n[i]))
        i0, i1 = [(1, 2), (0, 2), (0, 1)][ax]
        p2 = [Vector((p[i0], p[i1], 0)) for p in pts]
        for tri in tessellate_polygon([p2]):
            A, B, C = (pts[k] for k in tri)
            self.tri(m, A, B, C, n, (A[i0], A[i1]), (B[i0], B[i1]), (C[i0], C[i1]))

    # ------------------------------------------------------------------ facade-frame primitives (facadeKit.js)
    def frame(self, a, b):
        return Frame(a, b)

    def quad(self, F, m, face, u0, u1, y0, y1, w0, w1):
        L, t, n = F.L, F.t, F.n
        if face in 'ns':
            w = w1 if face == 'n' else w0
            P = [L(u0, y0, w), L(u1, y0, w), L(u1, y1, w), L(u0, y1, w)]
            N = (n[0], 0, n[1]) if face == 'n' else (-n[0], 0, -n[1])
            UV = [(u0, y0), (u1, y0), (u1, y1), (u0, y1)]
        elif face in 'lr':
            u = u0 if face == 'l' else u1
            P = [L(u, y0, w1), L(u, y0, w0), L(u, y1, w0), L(u, y1, w1)]
            N = (-t[0], 0, -t[1]) if face == 'l' else (t[0], 0, t[1])
            UV = [(w1, y0), (w0, y0), (w0, y1), (w1, y1)]
        else:
            y = y1 if face == 'u' else y0
            P = [L(u0, y, w1), L(u1, y, w1), L(u1, y, w0), L(u0, y, w0)]
            N = (0, 1, 0) if face == 'u' else (0, -1, 0)
            UV = [(u0, w1), (u1, w1), (u1, w0), (u0, w0)]
        self.tri(m, P[0], P[1], P[2], N, UV[0], UV[1], UV[2])
        self.tri(m, P[0], P[2], P[3], N, UV[0], UV[2], UV[3])

    def fbox(self, F, m, u0, u1, y0, y1, w0, w1, faces='nlrud'):
        for f in faces:
            self.quad(F, m, f, u0, u1, y0, y1, w0, w1)

    def wall_holes(self, F, m, u0, u1, y0, y1, holes, w=0.0):
        ys = sorted({y0, y1, *[h[2] for h in holes], *[h[3] for h in holes]})
        ys = [y for y in ys if y0 <= y <= y1]
        for i in range(len(ys) - 1):
            ya, yb = ys[i], ys[i + 1]
            cut = sorted((h[0], h[1]) for h in holes if h[2] <= ya + 1e-6 and h[3] >= yb - 1e-6)
            u = u0
            for ha, hb in cut:
                if ha > u:
                    self.quad(F, m, 'n', u, ha, ya, yb, w, w)
                u = max(u, hb)
            if u < u1:
                self.quad(F, m, 'n', u, u1, ya, yb, w, w)

    def reveal(self, F, m, ua, ub, ya, yb, r, w=0.0):
        self.quad(F, m, 'r', ua - 0.001, ua, ya, yb, w - r, w)
        self.quad(F, m, 'l', ub, ub + 0.001, ya, yb, w - r, w)
        self.quad(F, m, 'u', ua, ub, ya - 0.001, ya, w - r, w)
        self.quad(F, m, 'd', ua, ub, yb, yb + 0.001, w - r, w)

    def panel(self, F, rev, back, ua, ub, ya, yb, r, w=0.0):
        """recessed panel: reveals + back face"""
        self.reveal(F, rev, ua, ub, ya, yb, r, w)
        self.quad(F, back, 'n', ua, ub, ya, yb, w - r, w - r)

    def window(self, F, ua, ub, ya, yb, *, reveal, glass, frame, recess=0.15, mv=1, mh=1, transom_at=None,
               fw=0.06, fd=0.05, sill=None, sill_depth=0.06, sill_h=0.08, sill_ext=0.08, lintel=None, w=0.0, zone=None):
        """recessed window unit: reveals (in `reveal`), glass at -recess, perimeter frame, mullions/transoms,
        projecting sill (in `sill`), optional lintel (dict(m, h, ext, d)).
        Detail by height (FACADE_CLOUD_BRIEF zones; zone defaults from the sill height ya):
          A (ya < 8 m, pedestrian level): everything;
          B (8-12 m): perimeter frame + main (vertical) mullions, no transoms, simple sill;
          C (>= 12 m): one inset panel (reveals + dark glass) + simple sill, no frame, no mullions."""
        zone = zone or zone_of(ya)
        r = recess
        if zone == 'C':
            self.reveal(F, reveal, ua, ub, ya, yb, r, w)
            self.quad(F, glass, 'n', ua, ub, ya, yb, w - r, w - r)
            if sill and sill_depth > 0:
                self.fbox(F, sill, ua - sill_ext, ub + sill_ext, ya - sill_h, ya, w, w + sill_depth, 'nud')
            if lintel:
                e = lintel.get('ext', 0.1)
                self.fbox(F, lintel['m'], ua - e, ub + e, yb, yb + lintel.get('h', 0.25), w, w + lintel.get('d', 0.04), 'nd')
            return zone
        if zone == 'B':
            transom_at, mh = [], 0
        self.reveal(F, reveal, ua, ub, ya, yb, r, w)
        self.quad(F, glass, 'n', ua, ub, ya, yb, w - r, w - r)
        z0, z1 = w - r, w - r + fd
        self.fbox(F, frame, ua, ub, ya, ya + fw, z0, z1, 'nu')
        self.fbox(F, frame, ua, ub, yb - fw, yb, z0, z1, 'nd')
        self.fbox(F, frame, ua, ua + fw, ya + fw, yb - fw, z0, z1, 'nr')
        self.fbox(F, frame, ub - fw, ub, ya + fw, yb - fw, z0, z1, 'nl')
        for k in range(1, mv + 1):
            u = ua + (ub - ua) * k / (mv + 1)
            self.fbox(F, frame, u - fw / 2, u + fw / 2, ya + fw, yb - fw, z0, z1, 'nlr')
        hs = transom_at if transom_at is not None else [ya + (yb - ya) * k / (mh + 1) for k in range(1, mh + 1)]
        for y in hs:
            self.fbox(F, frame, ua + fw, ub - fw, y - fw / 2, y + fw / 2, z0, z1, 'nud')
        if sill and sill_depth > 0:
            self.fbox(F, sill, ua - sill_ext, ub + sill_ext, ya - sill_h, ya, w - r, w + sill_depth, 'nlrud')
        if lintel:
            e = lintel.get('ext', 0.1)
            self.fbox(F, lintel['m'], ua - e, ub + e, yb, yb + lintel.get('h', 0.25), w, w + lintel.get('d', 0.04), 'nlrd')
        return zone

    def strips(self, F, m, u0, u1, ya, yb, d, holes, faces='nud', w=0.0):
        """horizontal projecting strip (band/rustication) broken by the holes it would cover"""
        cut = sorted((h[0], h[1]) for h in holes if h[2] < yb - 1e-3 and h[3] > ya + 1e-3)
        u = u0
        for ha, hb in cut:
            if ha > u + 0.01:
                self.fbox(F, m, u, ha, ya, yb, w, w + d, faces + 'lr')
            u = max(u, hb)
        if u1 > u + 0.01:
            self.fbox(F, m, u, u1, ya, yb, w, w + d, faces + ('l' if u > u0 else ''))

    def tri_f(self, F, m, pts, w):
        """planar polygon in the facade plane at depth w (pts: [(u, y)])"""
        N = (F.n[0], 0, F.n[1])
        self.poly3(m, [F.L(u, y, w) for u, y in pts], N)

    # ------------------------------------------------------------------ world-space helpers
    def flat(self, m, poly, y, up=True):
        pts = [(x, y, z) for x, z in poly]
        self.poly3(m, pts, (0, 1 if up else -1, 0))

    def prism_walls(self, m, poly, y0, y1):
        """walls of a prism; poly in the outward-right orientation"""
        for i in range(len(poly)):
            F = Frame(poly[i], poly[(i + 1) % len(poly)])
            self.quad(F, m, 'n', 0, F.len, y0, y1, 0, 0)

    def prism(self, m, poly, y0, y1, top=None):
        self.prism_walls(m, poly, y0, y1)
        self.flat(top or m, poly, y1)

    def box(self, m, cx, cz, sx, sz, y0, y1, ang=0.0, top=None, faces='nsewu'):
        """box centred (cx, cz), size sx (along ang) x sz, rotation ang (radians, from +x toward +z)"""
        c, s = math.cos(ang), math.sin(ang)
        q = [(-sx / 2, -sz / 2), (sx / 2, -sz / 2), (sx / 2, sz / 2), (-sx / 2, sz / 2)]
        P = [(cx + c * a - s * b, cz + s * a + c * b) for a, b in q]
        ring = orient_right(P)
        self.prism_walls(m, ring, y0, y1)
        if 'u' in faces:
            self.flat(top or m, P, y1)

    def obox(self, m, o, X, Y, Z, x0, x1, y0, y1, z0, z1):
        """oriented box: origin o, orthonormal axes X, Y, Z (game coords), local extents"""
        def P(a, b, c):
            return tuple(o[i] + X[i] * a + Y[i] * b + Z[i] * c for i in range(3))
        neg = lambda v: tuple(-c for c in v)
        faces = [((x1, y0, z0), (x1, y1, z0), (x1, y1, z1), (x1, y0, z1), X), ((x0, y0, z0), (x0, y0, z1), (x0, y1, z1), (x0, y1, z0), neg(X)),
                 ((x0, y1, z0), (x0, y1, z1), (x1, y1, z1), (x1, y1, z0), Y), ((x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1), neg(Y)),
                 ((x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1), Z), ((x0, y0, z0), (x0, y1, z0), (x1, y1, z0), (x1, y0, z0), neg(Z))]
        for a, b, c, d, n in faces:
            A, B, C, D = P(*a), P(*b), P(*c), P(*d)
            self.tri(m, A, B, C, n); self.tri(m, A, C, D, n)

    def cyl(self, m, cx, cz, r, y0, y1, seg=12, top=True, cap=None):
        pts = [(cx + r * math.cos(2 * math.pi * k / seg), cz + r * math.sin(2 * math.pi * k / seg)) for k in range(seg)]
        ring = orient_right(pts)
        for i in range(seg):
            a, b = ring[i], ring[(i + 1) % seg]
            mx, mz = (a[0] + b[0]) / 2 - cx, (a[1] + b[1]) / 2 - cz
            l = math.hypot(mx, mz)
            N = (mx / l, 0, mz / l)
            A, B, C, D = (a[0], y0, a[1]), (b[0], y0, b[1]), (b[0], y1, b[1]), (a[0], y1, a[1])
            uu = 2 * math.pi * r / seg
            self.tri(m, A, B, C, N, (i * uu, y0), ((i + 1) * uu, y0), ((i + 1) * uu, y1))
            self.tri(m, A, C, D, N, (i * uu, y0), ((i + 1) * uu, y1), (i * uu, y1))
        if top:
            self.flat(cap or m, pts, y1)

    def text(self, F, m, s, u, y, h, d=0.03, w=0.0, align='CENTER', width=None, bold=False):
        """real 3D lettering: Blender text -> mesh, cap height ~h, extruded d outward from depth w, centred at u
        (or left-aligned at u), baseline-ish at y. width: squeeze to at most this length."""
        cu = bpy.data.curves.new('tmp_txt', 'FONT'); cu.body = s
        cu.align_x = align; cu.size = h / 0.72; cu.extrude = d / 2; cu.resolution_u = 2
        if bold:
            try:
                cu.font = bpy.data.fonts.load(bold)
            except Exception:
                pass
        ob = bpy.data.objects.new('tmp_txt', cu); bpy.context.scene.collection.objects.link(ob)
        dg = bpy.context.evaluated_depsgraph_get()
        me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
        xs = [v.co.x for v in me.vertices]
        sx = 1.0
        if width and xs and (max(xs) - min(xs)) > width:
            sx = width / (max(xs) - min(xs))
        bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.triangulate(bm, faces=bm.faces)
        for f in bm.faces:
            P = []
            for v in f.verts:
                lx, ly, lz = v.co.x * sx, v.co.y, v.co.z + d / 2   # text plane: x along, y up, z out
                P.append(F.L(u + lx, y + ly, w + lz))
            nn = f.normal
            N = (F.t[0] * nn.x + F.n[0] * nn.z, nn.y, F.t[1] * nn.x + F.n[1] * nn.z)
            self.tri(m, P[0], P[1], P[2], N)
        bm.free(); bpy.data.objects.remove(ob); bpy.data.curves.remove(cu); bpy.data.meshes.remove(me)

    # ------------------------------------------------------------------ output
    def ntris(self):
        return sum(len(V) // 3 for V, _ in self.b.values())

    def flush(self, collection_name=None):
        """one object per material (= one draw call each) in collection <slug>"""
        cn = collection_name or self.slug
        col = bpy.data.collections.get(cn) or bpy.data.collections.new(cn)
        if col.name not in bpy.context.scene.collection.children:
            bpy.context.scene.collection.children.link(col)
        report = {}
        for name, (V, U) in self.b.items():
            if not V:
                continue
            spec = self.mats[name]
            mt = bpy.data.materials.get(name) or bpy.data.materials.new(name)
            mt.use_nodes = True
            bsdf = next(nd for nd in mt.node_tree.nodes if nd.type == 'BSDF_PRINCIPLED')
            bsdf.inputs['Base Color'].default_value = (*srgb2lin(spec['color']), 1)
            bsdf.inputs['Roughness'].default_value = spec['rough']
            bsdf.inputs['Metallic'].default_value = spec['metal']
            if spec.get('emit'):
                bsdf.inputs['Emission Color'].default_value = (*srgb2lin(spec['emit']), 1)
                bsdf.inputs['Emission Strength'].default_value = 1.0
            mt.diffuse_color = (*srgb2lin(spec['color']), 1)
            n = len(V)
            verts = [(p[0], -p[2], p[1]) for p in V]
            faces = [(i, i + 1, i + 2) for i in range(0, n, 3)]
            me = bpy.data.meshes.new(name)
            me.from_pydata(verts, [], faces)
            uvl = me.uv_layers.new(name='UVMap')
            flat_uv = [c for uv in U for c in uv]
            uvl.data.foreach_set('uv', flat_uv)
            # weld coincident verts (same position + same uv not needed for flat shading): keep faces split, just
            # merge by distance per face-island so the GLB stays small
            bm = bmesh.new(); bm.from_mesh(me)
            bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
            bm.to_mesh(me); bm.free()
            for p in me.polygons:
                p.use_smooth = False
            me.materials.append(mt)
            ob = bpy.data.objects.new(f'{self.slug}_{name}', me)
            col.objects.link(ob)
            report[name] = n // 3
        return report


def zone_of(y):
    """detail zone by height above grade (FACADE_CLOUD_BRIEF): A < 8 m, B 8-12 m, C >= 12 m"""
    return 'A' if y < 8.0 else ('B' if y < 12.0 else 'C')


def newell(pts):
    nx = ny = nz = 0.0
    for i in range(len(pts)):
        a, b = pts[i], pts[(i + 1) % len(pts)]
        nx += (a[1] - b[1]) * (a[2] + b[2]); ny += (a[2] - b[2]) * (a[0] + b[0]); nz += (a[0] - b[0]) * (a[1] + b[1])
    l = math.sqrt(nx * nx + ny * ny + nz * nz) or 1
    return (nx / l, ny / l, nz / l)


def signed_area(poly):
    return sum(poly[i][0] * poly[(i + 1) % len(poly)][1] - poly[(i + 1) % len(poly)][0] * poly[i][1] for i in range(len(poly))) / 2


def orient_right(poly):
    """order a ring so that the outside is on the right of a->b with n = (-t.z, t.x) (facadeKit convention)"""
    # n = (-tz, tx) points outward when the ring has positive signed area in (x, z) ... check with a square
    P = list(poly)
    a, b = P[0], P[1]
    cx = sum(p[0] for p in P) / len(P); cz = sum(p[1] for p in P) / len(P)
    F = Frame(a, b)
    mx, mz = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
    if (mx - cx) * F.n[0] + (mz - cz) * F.n[1] < 0:
        P.reverse()
    return P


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
