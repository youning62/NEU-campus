# fkit.py: small headless-Blender facade kit shared by the north residence halls
# (speare-hall, stetson-east, stetson-west; each imports it from research/buildings/speare-hall/).
#
# Coordinates: everything is written in GAME coordinates (x east, z south, y up, metres) through facade Frames
# that match src/world/b/north/_kit/batch.js exactly: Frame(a, b) along a footprint edge, u along a->b,
# y up, w outward (normal = (-tz, tx)). Blender gets (x, -z, y).
#
# Geometry is accumulated per material and written as one mesh object per material ("<slug>:<material>") into
# the "<slug>_facades" collection, so one material = one draw call in the game. Every mesh gets a metric UV map
# (the loader needs TEXCOORD_0). Materials are plain Principled BSDF with honest names for the phase-2 pass;
# glass is split into "glassLit_*" (warm at night) and "glass_*" (dims at night) by the GLB loader's name rules.
import bpy, bmesh, math, os
from mathutils import Vector


def lin(h):
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [((x + 0.055) / 1.055) ** 2.4 if x > 0.04045 else x / 12.92 for x in c]


class Frame:
    """Facade frame on a footprint edge (game x,z). Same convention as the JS north kit."""
    def __init__(self, a, b):
        self.a = (float(a[0]), float(a[1])); self.b = (float(b[0]), float(b[1]))
        dx, dz = b[0] - a[0], b[1] - a[1]
        self.len = math.hypot(dx, dz)
        self.tx, self.tz = dx / self.len, dz / self.len
        self.nx, self.nz = -self.tz, self.tx

    def p(self, u, y, w=0.0):
        return (self.a[0] + self.tx * u + self.nx * w, y, self.a[1] + self.tz * u + self.nz * w)

    def xz(self, u, w=0.0):
        return (self.a[0] + self.tx * u + self.nx * w, self.a[1] + self.tz * u + self.nz * w)

    def u_of(self, pt):
        return (pt[0] - self.a[0]) * self.tx + (pt[1] - self.a[1]) * self.tz

    def w_of(self, pt):
        return (pt[0] - self.a[0]) * self.nx + (pt[1] - self.a[1]) * self.nz

    def local_dir(self, d):
        """local direction (du, dy, dw) -> game vector"""
        du, dy, dw = d
        return (self.tx * du + self.nx * dw, dy, self.tz * du + self.nz * dw)


def signed_area(poly):
    return sum(poly[j][0] * poly[i][1] - poly[i][0] * poly[j][1] for i, j in ((i, i - 1) for i in range(len(poly))))


def edges_of(poly):
    """Frames with OUTWARD normals for every edge of an open ring (same rule as the JS edgesOf)."""
    pts = list(reversed(poly)) if signed_area(poly) > 0 else list(poly)
    out = []
    for i in range(len(pts)):
        a, b = pts[i], pts[(i + 1) % len(pts)]
        if math.hypot(b[0] - a[0], b[1] - a[1]) > 1e-3:
            out.append(Frame(a, b))
    return out


def bays(F, n, margin=0.0, u0=0.0, u1=None):
    u1 = F.len if u1 is None else u1
    a, b = u0 + margin, u1 - margin
    w = (b - a) / n
    return [a + w * (i + 0.5) for i in range(n)]


class Kit:
    def __init__(self, slug):
        self.slug = slug
        self.mats = {}
        self.geo = {}          # material key -> [verts(list of game xyz), faces(list of index tuples)]

    # ------------------------------------------------------------------ materials
    def mat(self, key, hexcol, rough=0.85, metal=0.0, name=None, props=None):
        name = name or key
        m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
        m.use_nodes = True
        b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
        c = lin(hexcol)
        b.inputs['Base Color'].default_value = (*c, 1)
        b.inputs['Roughness'].default_value = rough
        b.inputs['Metallic'].default_value = metal
        m.diffuse_color = (*c, 1)
        for k, v in (props or {}).items():
            m[k] = v
        self.mats[key] = m
        return m

    # ------------------------------------------------------------------ raw geometry (game coords)
    def _acc(self, key):
        if key not in self.mats:
            raise KeyError(f'material {key} not defined')
        return self.geo.setdefault(key, [[], []])

    def face(self, key, pts, normal=None):
        """polygon from game points; if normal (game vector) is given the winding is made to face it"""
        if len(pts) < 3:
            return
        if normal is not None:
            a, b, c = Vector(pts[0]), Vector(pts[1]), Vector(pts[2])
            n = (b - a).cross(c - a)
            if n.length < 1e-12 and len(pts) > 3:
                n = (c - a).cross(Vector(pts[3]) - a)
            if n.dot(Vector(normal)) < 0:
                pts = list(reversed(pts))
        V, Fc = self._acc(key)
        i0 = len(V)
        V.extend(tuple(p) for p in pts)
        Fc.append(tuple(range(i0, i0 + len(pts))))

    def quad(self, key, F, pts, normal=None):
        """local (u, y, w) points on frame F; normal: local (du, dy, dw) or None = keep winding.
        Default facing (normal None) is outward (+w) for vertical quads."""
        g = [F.p(*p) for p in pts]
        self.face(key, g, F.local_dir(normal) if normal is not None else F.local_dir((0, 0, 1)))

    def quad_any(self, key, F, pts, normal):
        self.face(key, [F.p(*p) for p in pts], F.local_dir(normal))

    def box(self, key, F, u0, u1, y0, y1, w0, w1, faces='fblrtd'):
        """axis box in frame space. faces: f front(+w) b back(-w) l (u0) r (u1) t top d bottom"""
        if u1 < u0: u0, u1 = u1, u0
        if y1 < y0: y0, y1 = y1, y0
        if w1 < w0: w0, w1 = w1, w0
        q = self.quad_any
        if 'f' in faces: q(key, F, [(u0, y0, w1), (u1, y0, w1), (u1, y1, w1), (u0, y1, w1)], (0, 0, 1))
        if 'b' in faces: q(key, F, [(u0, y0, w0), (u1, y0, w0), (u1, y1, w0), (u0, y1, w0)], (0, 0, -1))
        if 'l' in faces: q(key, F, [(u0, y0, w0), (u0, y0, w1), (u0, y1, w1), (u0, y1, w0)], (-1, 0, 0))
        if 'r' in faces: q(key, F, [(u1, y0, w0), (u1, y0, w1), (u1, y1, w1), (u1, y1, w0)], (1, 0, 0))
        if 't' in faces: q(key, F, [(u0, y1, w0), (u1, y1, w0), (u1, y1, w1), (u0, y1, w1)], (0, 1, 0))
        if 'd' in faces: q(key, F, [(u0, y0, w0), (u1, y0, w0), (u1, y0, w1), (u0, y0, w1)], (0, -1, 0))

    def hpoly(self, key, poly, y, up=True):
        """horizontal polygon (game x,z ring) at height y"""
        self.face(key, [(x, y, z) for x, z in poly], (0, 1 if up else -1, 0))

    def prism(self, key, poly, y0, y1, top=True, sides=True):
        pts = list(poly)
        if signed_area(pts) > 0: pts.reverse()
        if sides:
            for F in edges_of(pts):
                self.quad_any(key, F, [(0, y0, 0), (F.len, y0, 0), (F.len, y1, 0), (0, y1, 0)], (0, 0, 1))
        if top:
            self.hpoly(key, pts, y1)

    def rot_box(self, key, cx, cz, along, L, W, y0, y1, faces='fblrt'):
        """box centred (cx, cz), long side L along unit game direction `along` (x,z), width W"""
        tx, tz = along
        nx, nz = -tz, tx
        a = (cx - tx * L / 2 - nx * W / 2, cz - tz * L / 2 - nz * W / 2)
        F = Frame(a, (a[0] + tx * L, a[1] + tz * L))
        self.box(key, F, 0, L, y0, y1, 0, W, faces)
        return F

    # ------------------------------------------------------------------ facade pieces
    def wall(self, key, F, u0, u1, y0, y1, ops=(), reveal=None, w=0.0, back=None):
        """Wall plane at w with rectangular openings ops = [dict(u0,u1,y0,y1,depth[,sill])].
        The plane is split on the opening edges (rows merged per run); every opening gets 4 reveal faces
        (jambs, head, sill unless it starts at/below y0) of material `reveal` (default: the wall's), and an
        optional back panel material `back` at -depth."""
        reveal = reveal or key
        ops = [o for o in ops if o['u1'] > u0 + 1e-4 and o['u0'] < u1 - 1e-4 and o['y1'] > y0 + 1e-4 and o['y0'] < y1 - 1e-4]
        us = sorted({u0, u1, *[min(max(o['u0'], u0), u1) for o in ops], *[min(max(o['u1'], u0), u1) for o in ops]})
        ys = sorted({y0, y1, *[min(max(o['y0'], y0), y1) for o in ops], *[min(max(o['y1'], y0), y1) for o in ops]})
        def inside(u, y):
            return any(o['u0'] < u < o['u1'] and o['y0'] < y < o['y1'] for o in ops)
        rows = []
        for j in range(len(ys) - 1):
            ya, yb = ys[j], ys[j + 1]
            if yb - ya < 1e-5: continue
            ym = (ya + yb) / 2
            run = None; runs = []
            for i in range(len(us) - 1):
                ua, ub = us[i], us[i + 1]
                if ub - ua < 1e-5: continue
                solid = not inside((ua + ub) / 2, ym)
                if solid:
                    run = [run[0], ub] if run else [ua, ub]
                else:
                    if run: runs.append(tuple(run)); run = None
            if run: runs.append(tuple(run))
            rows.append((ya, yb, runs))
        # merge identical consecutive rows vertically
        merged = []
        for ya, yb, runs in rows:
            if merged and merged[-1][2] == runs and abs(merged[-1][1] - ya) < 1e-6:
                merged[-1] = (merged[-1][0], yb, runs)
            else:
                merged.append((ya, yb, runs))
        for ya, yb, runs in merged:
            for a, b in runs:
                self.quad(key, F, [(a, ya, w), (b, ya, w), (b, yb, w), (a, yb, w)], (0, 0, 1))
        for o in ops:
            d = o.get('depth', 0.15)
            a, b = max(o['u0'], u0), min(o['u1'], u1)
            c, e = max(o['y0'], y0), min(o['y1'], y1)
            wd = w - d
            if o['u0'] >= u0 - 1e-6:
                self.quad_any(reveal, F, [(a, c, w), (a, c, wd), (a, e, wd), (a, e, w)], (1, 0, 0))
            if o['u1'] <= u1 + 1e-6:
                self.quad_any(reveal, F, [(b, c, w), (b, c, wd), (b, e, wd), (b, e, w)], (-1, 0, 0))
            if o['y1'] <= y1 + 1e-6:
                self.quad_any(reveal, F, [(a, e, w), (b, e, w), (b, e, wd), (a, e, wd)], (0, -1, 0))
            if o['y0'] > y0 + 1e-6 or o.get('sill_face'):
                self.quad_any(o.get('sill_mat', reveal), F, [(a, c, w), (b, c, w), (b, c, wd), (a, c, wd)], (0, 1, 0))
            if back or o.get('back'):
                self.quad(o.get('back', back), F, [(a, c, wd), (b, c, wd), (b, e, wd), (a, e, wd)], (0, 0, 1))

    def arch_front(self, key, F, u, spring, r, w=0.0, seg=12):
        """spandrel infill between a semicircular arch (centre u, spring, radius r) and its bounding rectangle top"""
        top = spring + r
        for k in range(seg):
            a0, a1 = math.pi * k / seg, math.pi * (k + 1) / seg
            p0 = (u - math.cos(a0) * r, spring + math.sin(a0) * r)
            p1 = (u - math.cos(a1) * r, spring + math.sin(a1) * r)
            self.quad(key, F, [(p0[0], p0[1], w), (p1[0], p1[1], w), (p1[0], top, w), (p0[0], top, w)], (0, 0, 1))

    def arch_soffit(self, key, F, u, spring, r, w0, w1, seg=12):
        for k in range(seg):
            a0, a1 = math.pi * k / seg, math.pi * (k + 1) / seg
            p0 = (u - math.cos(a0) * r, spring + math.sin(a0) * r)
            p1 = (u - math.cos(a1) * r, spring + math.sin(a1) * r)
            mid = math.pi * (k + 0.5) / seg
            self.quad_any(key, F, [(p0[0], p0[1], w0), (p1[0], p1[1], w0), (p1[0], p1[1], w1), (p0[0], p0[1], w1)],
                          (math.cos(mid), -math.sin(mid), 0))

    def arch_ring(self, key, F, u, spring, r, t, w0, w1, seg=12):
        """projecting semicircular band (stone surround) r..r+t, from w0 to w1 (front at w1)"""
        for k in range(seg):
            a0, a1 = math.pi * k / seg, math.pi * (k + 1) / seg
            c0, s0, c1, s1 = math.cos(a0), math.sin(a0), math.cos(a1), math.sin(a1)
            i0, i1 = (u - c0 * r, spring + s0 * r), (u - c1 * r, spring + s1 * r)
            o0, o1 = (u - c0 * (r + t), spring + s0 * (r + t)), (u - c1 * (r + t), spring + s1 * (r + t))
            self.quad(key, F, [(i0[0], i0[1], w1), (o0[0], o0[1], w1), (o1[0], o1[1], w1), (i1[0], i1[1], w1)], (0, 0, 1))
            mid = math.pi * (k + 0.5) / seg
            self.quad_any(key, F, [(o0[0], o0[1], w0), (o1[0], o1[1], w0), (o1[0], o1[1], w1), (o0[0], o0[1], w1)],
                          (-math.cos(mid), math.sin(mid), 0))

    # ------------------------------------------------------------------ output
    def flush(self, collection_name=None):
        cname = collection_name or f'{self.slug}_facades'
        col = bpy.data.collections.get(cname)
        if col is None:
            col = bpy.data.collections.new(cname); bpy.context.scene.collection.children.link(col)
        tris = 0
        for key, (V, Fc) in self.geo.items():
            if not Fc: continue
            m = self.mats[key]
            bm = bmesh.new()
            verts = [bm.verts.new((x, -z, y)) for (x, y, z) in V]
            for f in Fc:
                try:
                    bm.faces.new([verts[i] for i in f])
                except ValueError:
                    pass
            bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
            uv = bm.loops.layers.uv.new('UVMap')
            for f in bm.faces:
                n = f.normal
                ax = max(range(3), key=lambda k: abs(n[k]))
                for l in f.loops:
                    p = l.vert.co
                    if ax == 2: l[uv].uv = (p.x, p.y)
                    elif ax == 0: l[uv].uv = (p.y, p.z)
                    else: l[uv].uv = (p.x, p.z)
            tris += sum(len(f.verts) - 2 for f in bm.faces)
            me = bpy.data.meshes.new(f'{self.slug}:{m.name}')
            bm.to_mesh(me); bm.free()
            me.materials.append(m)
            o = bpy.data.objects.new(f'{self.slug}:{m.name}', me)
            col.objects.link(o)
        print(f'[fkit] {self.slug}: {len(self.geo)} materials, {tris} tris')
        return tris


def reset_keep(site_collection):
    """remove every object/collection except `site_collection` (and its objects)"""
    keep = bpy.data.collections.get(site_collection)
    keep_objs = set(keep.objects) if keep else set()
    for o in list(bpy.data.objects):
        if o not in keep_objs:
            bpy.data.objects.remove(o, do_unlink=True)
    for c in list(bpy.data.collections):
        if c is not keep:
            bpy.data.collections.remove(c)
    for blk in (bpy.data.meshes, bpy.data.materials, bpy.data.images):
        for x in list(blk):
            if x.users == 0:
                blk.remove(x)
    return keep


def import_site(glb, prefix, site_collection):
    """import the JS-built site/landscape/sign meshes (objects named '<prefix>:*') from an export-glb.mjs file"""
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=glb)
    col = bpy.data.collections.new(site_collection); bpy.context.scene.collection.children.link(col)
    for o in list(bpy.data.objects):
        if o in before: continue
        if o.type == 'MESH' and o.name.startswith(prefix + ':'):
            for c in list(o.users_collection): c.objects.unlink(o)
            col.objects.link(o)
            o.parent = None
        else:
            bpy.data.objects.remove(o, do_unlink=True)
    print('[fkit] site objects', [o.name for o in col.objects])
    return col


def setup(slug, site_glb):
    """open-file entry: keep/import the site collection, wipe the rest; returns the site collection"""
    sc = bpy.context.scene
    sc['neu_slug'] = slug
    sc['neu_axes'] = 'X=east Y=north Z=up, metres, origin 42.3398N 71.0892W'
    sc.unit_settings.system = 'METRIC'
    name = f'{slug}_site_js'
    keep = reset_keep(name)
    if keep is None or not len(keep.objects):
        if keep is not None: bpy.data.collections.remove(keep)
        if not site_glb or not os.path.exists(site_glb):
            raise SystemExit(f'site collection missing: pass the export-glb.mjs file of {slug} (got {site_glb})')
        keep = import_site(site_glb, f'{slug}-site', name)
    return keep


def save(path):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    try: bpy.ops.file.pack_all()
    except Exception as e: print('pack', e)
    bpy.ops.wm.save_as_mainfile(filepath=path, compress=True)
    print('[fkit] SAVED', path)
