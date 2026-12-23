"""bkit: tiny headless-bpy facade toolkit (game coordinates in, Blender mesh out).

Copied verbatim into research/buildings/{willis-hall,heating-plant,407-huntington}/ so each facades.py stays
self-contained (agents own only their own folders). Game coords: x east, z south, y up (metres).
Blender: X = x, Y = -z, Z = y.

Facade frame F = Frame(a, b): a, b = footprint points (x, z); a is the LEFT end seen from outside.
  u along a->b, v outward (normal), y up.  F.P(u, y, v) -> game xyz.
Everything is accumulated per material in one Mesh builder and written as ONE object with material slots
(the glTF exporter makes one primitive = one draw call per material).
"""
import math
import bpy
import bmesh

ZONE_B, ZONE_C = 8.0, 12.0   # detail by height: zone A below 8 m, B floor 3, C above 12 m


def hex2rgb(h):
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [((x + 0.055) / 1.055) ** 2.4 if x > 0.04045 else x / 12.92 for x in c]   # sRGB -> linear


def material(name, color, rough=0.85, metal=0.0, emit=None, alpha=None):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    bsdf.inputs['Base Color'].default_value = (*hex2rgb(color), 1)
    bsdf.inputs['Roughness'].default_value = rough
    bsdf.inputs['Metallic'].default_value = metal
    if emit:
        for k in ('Emission Color', 'Emission'):
            if k in bsdf.inputs:
                bsdf.inputs[k].default_value = (*hex2rgb(emit), 1)
                break
        bsdf.inputs['Emission Strength'].default_value = 1.0
    return m


class Mesh:
    def __init__(self):
        self.parts = {}   # material name -> (verts list, faces list)
        self.mats = {}

    def mat(self, name, color, **kw):
        self.mats[name] = (color, kw)
        self.parts.setdefault(name, ([], []))
        return name

    # ---- raw emitters (game coords)
    def poly(self, m, pts):
        V, Fc = self.parts[m]
        i0 = len(V)
        V.extend(pts)
        Fc.append(list(range(i0, i0 + len(pts))))

    def quad(self, m, p0, p1, p2, p3):
        self.poly(m, [p0, p1, p2, p3])

    def ngon_flat(self, m, ring, y, up=True):
        """flat polygon (x,z ring) at height y; triangulated in Blender later (ngon)."""
        pts = [(x, y, z) for x, z in ring]
        # Blender normal = right-hand around order in (X, Y=-z) plane; game ring CCW in x,z is CW in X,Y
        area = sum(pts[i][0] * pts[(i + 1) % len(pts)][2] - pts[(i + 1) % len(pts)][0] * pts[i][2] for i in range(len(pts)))
        # area > 0 => ring is CCW in (x,z) => CW in (X,Y) => normal down
        if (area > 0) == up:
            pts = pts[::-1]
        self.poly(m, pts)

    def prism(self, m, ring, y0, y1, top=True, bottom=False, mtop=None):
        n = len(ring)
        area = sum(ring[i][0] * ring[(i + 1) % n][1] - ring[(i + 1) % n][0] * ring[i][1] for i in range(n))
        r = ring if area < 0 else ring[::-1]   # make CW in (x,z) == CCW in Blender XY -> outward sides
        for i in range(n):
            (xa, za), (xb, zb) = r[i], r[(i + 1) % n]
            self.quad(m, (xa, y0, za), (xb, y0, zb), (xb, y1, zb), (xa, y1, za))
        if top:
            self.ngon_flat(mtop or m, ring, y1, True)
        if bottom:
            self.ngon_flat(m, ring, y0, False)

    def cyl(self, m, cx, cz, r0, y0, y1, seg=16, r1=None, top=True, bottom=False, mtop=None):
        r1 = r0 if r1 is None else r1
        ring0 = [(cx + r0 * math.cos(2 * math.pi * i / seg), cz + r0 * math.sin(2 * math.pi * i / seg)) for i in range(seg)]
        ring1 = [(cx + r1 * math.cos(2 * math.pi * i / seg), cz + r1 * math.sin(2 * math.pi * i / seg)) for i in range(seg)]
        for i in range(seg):
            j = (i + 1) % seg
            # ring CCW in (x,z) is CW seen from above in Blender -> reverse order for outward normals
            self.quad(m, (*_xz(ring0[j], y0),), _xz(ring0[i], y0), _xz(ring1[i], y1), _xz(ring1[j], y1))
        if top:
            self.ngon_flat(mtop or m, ring1, y1, True)
        if bottom:
            self.ngon_flat(m, ring0, y0, False)

    def box(self, m, c, size, rot=0.0, faces='all'):
        """axis box centred at game c=(x,y,z), size=(sx,sy,sz), rotated rot rad about y (from +x toward -z... game yaw)."""
        cx, cy, cz = c
        sx, sy, sz = size[0] / 2, size[1] / 2, size[2] / 2
        cs, sn = math.cos(rot), math.sin(rot)
        P = lambda dx, dy, dz: (cx + dx * cs + dz * sn, cy + dy, cz - dx * sn + dz * cs)
        self._boxP(m, P, sx, sy, sz, faces)

    def _boxP(self, m, P, sx, sy, sz, faces='all'):
        c = [P(dx, dy, dz) for dx in (-sx, sx) for dy in (-sy, sy) for dz in (-sz, sz)]
        # index: dx*4 + dy*2 + dz  (0/1)
        F = {
            '+x': (4, 5, 7, 6), '-x': (0, 2, 3, 1), '+y': (2, 6, 7, 3), '-y': (0, 1, 5, 4),
            '+z': (1, 3, 7, 5), '-z': (0, 4, 6, 2)}
        for k, f in F.items():
            if faces == 'all' or k in faces:
                self.quad(m, *[c[i] for i in f[::-1]])

    # ---- build
    def build(self, name, collection=None):
        me = bpy.data.meshes.new(name)
        bm = bmesh.new()
        slots = list(self.parts.keys())
        for mi, mn in enumerate(slots):
            V, Fc = self.parts[mn]
            bv = [bm.verts.new((x, -z, y)) for x, y, z in V]
            for f in Fc:
                try:
                    face = bm.faces.new([bv[i] for i in f])
                    face.material_index = mi
                except ValueError:
                    pass
        bm.verts.ensure_lookup_table()
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0005)
        # triangulate ngons (concave roofs) robustly
        ngons = [f for f in bm.faces if len(f.verts) > 4]
        if ngons:
            bmesh.ops.triangulate(bm, faces=ngons, quad_method='BEAUTY', ngon_method='EAR_CLIP')
        # metre UVs, box projection by dominant normal
        uv = bm.loops.layers.uv.new('UVMap')
        bm.normal_update()
        for f in bm.faces:
            n = f.normal
            ax = max(range(3), key=lambda i: abs(n[i]))
            for l in f.loops:
                co = l.vert.co
                l[uv].uv = (co.y, co.z) if ax == 0 else (co.x, co.z) if ax == 1 else (co.x, co.y)
        bm.to_mesh(me)
        bm.free()
        for mn in slots:
            col, kw = self.mats[mn]
            me.materials.append(material(mn, col, **kw))
        ob = bpy.data.objects.new(name, me)
        (collection or bpy.context.scene.collection).objects.link(ob)
        return ob


def _xz(p, y):
    return (p[0], y, p[1])


class Frame:
    """facade frame: a -> b (a = left end seen from outside). n = outward normal (game xz)."""

    def __init__(self, a, b):
        self.a = a
        dx, dz = b[0] - a[0], b[1] - a[1]
        self.len = math.hypot(dx, dz)
        self.t = (dx / self.len, dz / self.len)
        self.n = (-self.t[1], self.t[0])
        # rotation (game yaw about y) mapping local +x -> t, +z -> n:  box() uses P(dx,dz)=(dx*cs+dz*sn, -dx*sn+dz*cs)
        self.rot = math.atan2(-self.t[1], self.t[0])

    def P(self, u, y, v=0.0):
        return (self.a[0] + self.t[0] * u + self.n[0] * v, y, self.a[1] + self.t[1] * u + self.n[1] * v)

    # quad in the facade plane at depth v (normal +n)
    def wall(self, M, m, u0, u1, y0, y1, v=0.0):
        M.quad(m, self.P(u0, y0, v), self.P(u1, y0, v), self.P(u1, y1, v), self.P(u0, y1, v))

    def wall_back(self, M, m, u0, u1, y0, y1, v=0.0):   # facing -n
        M.quad(m, self.P(u1, y0, v), self.P(u0, y0, v), self.P(u0, y1, v), self.P(u1, y1, v))

    def fbox(self, M, m, u0, u1, y0, y1, v0, v1, faces='all'):
        """box in facade coords. faces subset of 'n'(front +v) 's'(back) 'l'(u0 side) 'r'(u1 side) 'u'(top) 'd'(bottom)."""
        P = self.P
        c = {}
        for iu, u in enumerate((u0, u1)):
            for iy, y in enumerate((y0, y1)):
                for iv, v in enumerate((v0, v1)):
                    c[iu, iy, iv] = P(u, y, v)
        F = {'n': [(0, 0, 1), (1, 0, 1), (1, 1, 1), (0, 1, 1)],
             's': [(1, 0, 0), (0, 0, 0), (0, 1, 0), (1, 1, 0)],
             'l': [(0, 0, 0), (0, 0, 1), (0, 1, 1), (0, 1, 0)],
             'r': [(1, 0, 1), (1, 0, 0), (1, 1, 0), (1, 1, 1)],
             'u': [(0, 1, 1), (1, 1, 1), (1, 1, 0), (0, 1, 0)],
             'd': [(0, 0, 0), (1, 0, 0), (1, 0, 1), (0, 0, 1)]}
        for k in faces if faces != 'all' else 'nslrud':
            M.quad(m, *[c[i] for i in F[k]])

    def wall_holes(self, M, m, u0, u1, y0, y1, holes, v=0.0):
        """wall plane with rectangular holes [(ua, ub, ya, yb), ...]; emits merged strips."""
        hs = [(max(u0, h[0]), min(u1, h[1]), max(y0, h[2]), min(y1, h[3])) for h in holes]
        hs = [h for h in hs if h[1] > h[0] + 1e-4 and h[3] > h[2] + 1e-4]
        ys = sorted({y0, y1, *[h[2] for h in hs], *[h[3] for h in hs]})
        for ya, yb in zip(ys, ys[1:]):
            ym = (ya + yb) / 2
            cuts = sorted((h[0], h[1]) for h in hs if h[2] <= ym <= h[3])
            u = u0
            for ca, cb in cuts:
                if ca > u + 1e-4:
                    self.wall(M, m, u, ca, ya, yb, v)
                u = max(u, cb)
            if u1 > u + 1e-4:
                self.wall(M, m, u, u1, ya, yb, v)

    def reveal(self, M, m, ua, ub, ya, yb, d, v=0.0, sides='lrud'):
        """inside faces of a rectangular opening of depth d (from v down to v-d)."""
        P = self.P
        if 'l' in sides:   # left jamb faces +u
            M.quad(m, P(ua, yb, v - d), P(ua, yb, v), P(ua, ya, v), P(ua, ya, v - d))
        if 'r' in sides:
            M.quad(m, P(ub, yb, v), P(ub, yb, v - d), P(ub, ya, v - d), P(ub, ya, v))
        if 'u' in sides:   # head soffit faces down
            M.quad(m, P(ub, yb, v - d), P(ub, yb, v), P(ua, yb, v), P(ua, yb, v - d))
        if 'd' in sides:   # sill floor faces up
            M.quad(m, P(ub, ya, v), P(ub, ya, v - d), P(ua, ya, v - d), P(ua, ya, v))

    def window(self, M, mw, mframe, mglass, ua, ub, ya, yb, recess=0.2, fw=0.06, fd=0.05,
               mv=(), mh=(), sill=None, lintel=None, v=0.0, lod=None):
        """punched window: reveal, glass at the back, frame + mullions (fractions), optional sill/lintel boxes.
        sill = (material, proud, height, overhang) ; lintel = (material, proud, height, overhang).
        Detail by height (FACADE_CLOUD_BRIEF): lod 'A' (sill below ZONE_B) full detail; 'B' (floor 3) frame + main
        (vertical) mullions only; 'C' (above ZONE_C) one inset panel: reveal, dark glass, flat frame, no mullions."""
        if lod is None:
            lod = 'A' if ya < ZONE_B else 'B' if ya < ZONE_C else 'C'
        r = recess
        self.reveal(M, mw, ua, ub, ya, yb, r, v)
        self.wall(M, mglass, ua, ub, ya, yb, v - r)
        g = v - r
        W, H = ub - ua, yb - ya
        if lod == 'C':
            e = g + 0.01
            self.wall(M, mframe, ua, ub, ya, ya + fw, e)
            self.wall(M, mframe, ua, ub, yb - fw, yb, e)
            self.wall(M, mframe, ua, ua + fw, ya + fw, yb - fw, e)
            self.wall(M, mframe, ub - fw, ub, ya + fw, yb - fw, e)
        else:
            self.fbox(M, mframe, ua, ub, ya, ya + fw, g, g + fd, 'nu')
            self.fbox(M, mframe, ua, ub, yb - fw, yb, g, g + fd, 'nd')
            self.fbox(M, mframe, ua, ua + fw, ya + fw, yb - fw, g, g + fd, 'nr')
            self.fbox(M, mframe, ub - fw, ub, ya + fw, yb - fw, g, g + fd, 'nl')
            for f in mv:
                u = ua + W * f
                self.fbox(M, mframe, u - fw / 2, u + fw / 2, ya + fw, yb - fw, g, g + fd * 0.9, 'nlr')
            for f in (mh if lod == 'A' else ()):
                y = ya + H * f
                self.fbox(M, mframe, ua + fw, ub - fw, y - fw / 2, y + fw / 2, g, g + fd * 0.9, 'nud')
        faces = 'nlrud' if lod != 'C' else 'nu'
        if sill:
            sm, proud, sh, ov = sill
            self.fbox(M, sm, ua - ov, ub + ov, ya - sh, ya, v - 0.02, v + proud, faces)
        if lintel:
            lm, proud, lh, ov = lintel
            self.fbox(M, lm, ua - ov, ub + ov, yb, yb + lh, v - 0.02, v + proud, faces if lod != 'C' else 'nd')
        return lod


def clear_scene():
    for ob in list(bpy.data.objects):
        bpy.data.objects.remove(ob, do_unlink=True)
    for coll in (bpy.data.meshes, bpy.data.materials):
        for x in list(coll):
            if x.users == 0:
                coll.remove(x)


def tris(ob):
    return sum(len(p.vertices) - 2 for p in ob.data.polygons)
