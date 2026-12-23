"""Small bmesh facade kit shared by this building's facades.py (headless bpy, no photo textures).

Coordinates: everything is given in GAME plan coords (x east, z south) and heights y (m above grade); the kit
converts to Blender (X = x, Y = -z, Z = y). One Blender object per material (= one draw call per material).
Every face gets a metric UV (u along the face's horizontal direction, v = 1 - y), the same convention the JS kit
used, so tiling kit maps (brick, stone) keep their scale."""
import bpy, bmesh, math, random
from mathutils import Vector

D2R = math.pi / 180


def srgb(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


def mat(name, color, rough=0.6, metal=0.0, night=None, alpha=1.0, emit=None):
    """Principled material with a plain colour (phase-2 PBR pass finds it by its honest name)."""
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    for n in [n for n in nt.nodes if n.type not in ('BSDF_PRINCIPLED', 'OUTPUT_MATERIAL')]:
        nt.nodes.remove(n)
    b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (*srgb(color), 1.0)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    b.inputs['Alpha'].default_value = alpha
    if emit:
        b.inputs['Emission Color'].default_value = (*srgb(emit[0]), 1.0)
        b.inputs['Emission Strength'].default_value = emit[1]
    m.blend_method = 'BLEND' if alpha < 1 else 'OPAQUE'
    if night is not None:
        m['neuNight'] = night
    elif 'neuNight' in m.keys():
        del m['neuNight']
    return m


# ------------------------------------------------------------------ 2D plan helpers (game coords)
def dist(a, b):
    return math.hypot(b[0] - a[0], b[1] - a[1])


def lerp2(a, b, t):
    return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)


def unit(a, b):
    L = dist(a, b)
    return ((b[0] - a[0]) / L, (b[1] - a[1]) / L)


def shift(a, b, d):
    """shift line a->b by d along the outward normal n = (-t.z, t.x) (negative = inward)"""
    tx, tz = unit(a, b)
    return (a[0] - tz * d, a[1] + tx * d), (b[0] - tz * d, b[1] + tx * d)


def isect(p, p2, q, q2):
    d = (p2[0] - p[0], p2[1] - p[1]); e = (q2[0] - q[0], q2[1] - q[1])
    den = d[0] * e[1] - d[1] * e[0]
    t = ((q[0] - p[0]) * e[1] - (q[1] - p[1]) * e[0]) / den
    return (p[0] + d[0] * t, p[1] + d[1] * t)


def line_run(a, b, max_len):
    n = max(1, math.ceil(dist(a, b) / max_len - 1e-6))
    return [lerp2(a, b, i / n) for i in range(n + 1)]


def offset_poly(pts, d):
    """offset an open polyline by d along its outward normal (mitred joints)"""
    out = []
    for i, p in enumerate(pts):
        if i == 0:
            out.append(shift(pts[0], pts[1], d)[0]); continue
        if i == len(pts) - 1:
            out.append(shift(pts[-2], pts[-1], d)[1]); continue
        a0, a1 = shift(pts[i - 1], p, d); b0, b1 = shift(p, pts[i + 1], d)
        t1 = unit(pts[i - 1], p); t2 = unit(p, pts[i + 1])
        if abs(t1[0] * t2[1] - t1[1] * t2[0]) < 1e-4:
            out.append(a1)
        else:
            out.append(isect(a0, a1, b0, b1))
    return out


def B(p, y):
    """game (x, z) + height y -> Blender vector"""
    return Vector((p[0], -p[1], y))


# ------------------------------------------------------------------ mesh builder
class Kit:
    def __init__(self, prefix):
        self.prefix = prefix
        self.bms = {}
        self.rng = random.Random(prefix)

    def bm(self, m):
        if m.name not in self.bms:
            self.bms[m.name] = (m, bmesh.new())
        return self.bms[m.name][1]

    def face(self, m, vs):
        """vs = Blender Vectors, counter-clockwise seen from outside"""
        bm = self.bm(m)
        f = bm.faces.new([bm.verts.new(v) for v in vs])
        return f

    def quad(self, m, a, b, y0a, y0b, y1a, y1b, double=False):
        """vertical quad from plan a to b (facade order, outward = left normal), bottoms y0, tops y1"""
        vs = [B(a, y0a), B(b, y0b), B(b, y1b), B(a, y1a)]
        # facade order a->b with outward normal (-tz, tx) in game = right-hand seen from outside; game z is -Y so
        # the winding a,b,top-b,top-a faces outward in Blender
        self.face(m, vs)
        if double:
            self.face(m, vs[::-1])

    def strip(self, m, pts, y0, y1, off=0.0, double=False):
        P = offset_poly(pts, off) if off else pts
        for i in range(len(P) - 1):
            ya0 = y0(i) if callable(y0) else y0; yb0 = y0(i + 1) if callable(y0) else y0
            ya1 = y1(i) if callable(y1) else y1; yb1 = y1(i + 1) if callable(y1) else y1
            self.quad(m, P[i], P[i + 1], ya0, yb0, ya1, yb1, double)

    def flat(self, m, poly, y, down=False):
        """horizontal polygon (game coords); up-facing unless down"""
        vs = [B(p, y) for p in poly]
        # orientation: make it face +Z (or -Z)
        area = 0
        for i in range(len(vs)):
            a, b = vs[i], vs[(i + 1) % len(vs)]
            area += a.x * b.y - b.x * a.y
        if (area < 0) != down:
            vs = vs[::-1]
        bm = self.bm(m)
        f = bm.faces.new([bm.verts.new(v) for v in vs])
        return f

    def obox(self, m, c, w, d, y0, y1, t=(1.0, 0.0), skip=''):
        """oriented box: centre c (game x,z), width w along t (game unit vector), depth d along the normal,
        y0..y1. skip: letters of faces to omit: b(ottom) t(op) f(ront=+n) k(back) l(eft=-t) r(ight=+t)"""
        tx, tz = t
        nx, nz = -tz, tx
        hw, hd = w / 2, d / 2
        corners = [(c[0] + tx * su * hw + nx * sn * hd, c[1] + tz * su * hw + nz * sn * hd) for su, sn in
                   ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        # corners: 0 = left-back, 1 = right-back, 2 = right-front, 3 = left-front
        lb, rb, rf, lf = corners
        if 'f' not in skip: self.quad(m, lf, rf, y0, y0, y1, y1)
        if 'k' not in skip: self.quad(m, rb, lb, y0, y0, y1, y1)
        if 'l' not in skip: self.quad(m, lb, lf, y0, y0, y1, y1)
        if 'r' not in skip: self.quad(m, rf, rb, y0, y0, y1, y1)
        if 't' not in skip: self.flat(m, corners, y1)
        if 'b' not in skip: self.flat(m, corners, y0, down=True)

    def seg_box(self, m, a, b, n0, n1, y0, y1, skip=''):
        """box spanning plan segment a->b, between normal offsets n0 < n1 (outward +), y0..y1"""
        t = unit(a, b)
        c = lerp2(a, b, 0.5)
        nx, nz = -t[1], t[0]
        cm = (c[0] + nx * (n0 + n1) / 2, c[1] + nz * (n0 + n1) / 2)
        self.obox(m, cm, dist(a, b), n1 - n0, y0, y1, t, skip)

    def cyl(self, m, c, r, y0, y1, seg=16, top=True):
        bm = self.bm(m)
        lo = [bm.verts.new(B((c[0] + r * math.cos(2 * math.pi * k / seg), c[1] + r * math.sin(2 * math.pi * k / seg)), y0)) for k in range(seg)]
        hi = [bm.verts.new(B((c[0] + r * math.cos(2 * math.pi * k / seg), c[1] + r * math.sin(2 * math.pi * k / seg)), y1)) for k in range(seg)]
        for k in range(seg):
            k2 = (k + 1) % seg
            bm.faces.new([lo[k2], lo[k], hi[k], hi[k2]])
        if top:
            bm.faces.new(hi)

    def text(self, m, s, a, b, y, h, font=None, depth=0.03, off=0.0, align='CENTER', u=None):
        """extruded letters on the plane of facade a->b (outward normal), baseline y, cap height ~h,
        centred at facade distance u (default the middle)"""
        cu = bpy.data.curves.new('tmp_txt', 'FONT')
        cu.body = s
        if font: cu.font = font
        cu.size = h / 0.72
        cu.extrude = depth / 2
        cu.align_x = align
        cu.resolution_u = 3
        ob = bpy.data.objects.new('tmp_txt', cu)
        bpy.context.scene.collection.objects.link(ob)
        dg = bpy.context.evaluated_depsgraph_get()
        me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
        bpy.data.objects.remove(ob); bpy.data.curves.remove(cu)
        t = unit(a, b); n = (-t[1], t[0])
        uu = dist(a, b) / 2 if u is None else u
        org = (a[0] + t[0] * uu + n[0] * (off + depth / 2), a[1] + t[1] * uu + n[1] * (off + depth / 2))
        bm = self.bm(m)
        vmap = {}
        for v in me.vertices:
            gx = org[0] + t[0] * v.co.x + n[0] * v.co.z
            gz = org[1] + t[1] * v.co.x + n[1] * v.co.z
            vmap[v.index] = bm.verts.new(B((gx, gz), y + v.co.y))
        for p in me.polygons:
            try:
                bm.faces.new([vmap[i] for i in p.vertices])
            except ValueError:
                pass
        bpy.data.meshes.remove(me)

    def flush(self, collection=None):
        """one object per material, metric UVs, returns {name: tris}"""
        out = {}
        coll = collection or bpy.context.scene.collection
        for name, (m, bm) in self.bms.items():
            bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
            uvl = bm.loops.layers.uv.new('UVMap')
            bm.normal_update()
            for f in bm.faces:
                nz = abs(f.normal.z)
                if nz > 0.7:
                    for l in f.loops:
                        l[uvl].uv = (l.vert.co.x, l.vert.co.y)
                else:
                    h = Vector((f.normal.x, f.normal.y, 0)); h.normalize() if h.length > 1e-6 else None
                    tu = Vector((-h.y, h.x, 0))
                    for l in f.loops:
                        l[uvl].uv = (l.vert.co.dot(tu), 1 - l.vert.co.z)
            me = bpy.data.meshes.new(f'{self.prefix}:{name}')
            bm.to_mesh(me); bm.free()
            for p in me.polygons: p.use_smooth = False
            ob = bpy.data.objects.new(f'{self.prefix}:{name}', me)
            ob.data.materials.append(m)
            coll.objects.link(ob)
            out[name] = sum(len(p.vertices) - 2 for p in me.polygons)
        self.bms = {}
        return out


def smooth_object(ob):
    """smooth shading for round things (columns)"""
    for p in ob.data.polygons:
        if abs(p.normal.z) < 0.5: p.use_smooth = True


def brick_material(name, path, base=(162, 107, 76), mortar=(178, 162, 140), nb=4, nc=8, tile=(0.813, 0.541),
                   w=512, h=512, jp=5, seed=13, rough=0.88):
    """procedural running-bond brick (numpy, NOT a photo): tile = nb bricks x nc courses (modular brick
    0.203 x 0.0677 m course). Saved as JPEG next to the script and packed; sRGB; metric UVs scaled by a Mapping node."""
    import numpy as np, os
    rng = np.random.default_rng(seed)
    img = np.ones((h, w, 3)) * (np.array(mortar, float) / 255)
    bw, ch = w // nb, h // nc
    for r in range(nc):
        off = (bw // 2) * (r % 2)
        for c in range(nb + 1):
            x0 = c * bw + off
            tone = rng.uniform(0.86, 1.1); warm = rng.uniform(-0.03, 0.03)
            col = np.array(base, float) / 255 * tone * np.array([1 + warm, 1, 1 - warm])
            xs = np.arange(x0 + jp // 2, x0 + bw - (jp - jp // 2)) % w
            ys = np.arange(r * ch + jp // 2, (r + 1) * ch - (jp - jp // 2))
            blk = np.ones((len(ys), len(xs), 3)) * col
            blk *= (1 + 0.08 * (rng.random((len(ys), len(xs))) - 0.5))[..., None]
            blk[:1] *= 1.05; blk[-1:] *= 0.88
            img[np.ix_(ys, xs)] = blk
    img = np.clip(img, 0, 1)
    nm = os.path.basename(path)
    im = bpy.data.images.get(nm)
    if im: bpy.data.images.remove(im)
    im = bpy.data.images.new(nm, w, h)
    im.pixels.foreach_set(np.concatenate([img[::-1], np.ones((h, w, 1))], axis=2).astype(np.float32).ravel())
    im.filepath_raw = path; im.file_format = 'JPEG'; im.save(); im.pack()
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True; nt = m.node_tree
    for n in [n for n in nt.nodes if n.type not in ('BSDF_PRINCIPLED', 'OUTPUT_MATERIAL')]: nt.nodes.remove(n)
    b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = 0.0
    uvn = nt.nodes.new('ShaderNodeUVMap'); mp = nt.nodes.new('ShaderNodeMapping'); tx = nt.nodes.new('ShaderNodeTexImage')
    tx.image = im
    mp.inputs['Scale'].default_value = (1 / tile[0], 1 / tile[1], 1)
    nt.links.new(uvn.outputs['UV'], mp.inputs['Vector']); nt.links.new(mp.outputs['Vector'], tx.inputs['Vector'])
    nt.links.new(tx.outputs['Color'], b.inputs['Base Color'])
    for k in ('neuMapLinear',):
        if k in m.keys(): del m[k]
    m['neuMapSRGB'] = 1
    m.blend_method = 'OPAQUE'
    return m


# ------------------------------------------------------------------ coursed wall with openings
def wall(K, m, a, b, y0, y1, holes=(), course=0.6, joint=0.02, jdepth=0.015, off=0.0, first_joint=False):
    """Flat wall a->b (facade order), y0..y1, offset `off` along the outward normal, cut by rectangular holes
    (u0, u1, v0, v1) in facade metres. Every course line (y0 + k*course) gets a recessed horizontal joint
    (jdepth deep, joint high) with its lip, so the coursing is geometry, not a texture."""
    L = dist(a, b)
    t = unit(a, b); n = (-t[1], t[0])

    def P(u, o):
        return (a[0] + t[0] * u + n[0] * o, a[1] + t[1] * u + n[1] * o)
    lines = set()
    if course:
        k = 0 if first_joint else 1
        while y0 + k * course < y1 - 1e-6:
            lines.add(round(y0 + k * course, 4)); k += 1
    ys = {y0, y1} | lines
    for (u0, u1, v0, v1) in holes:
        if y0 < v0 < y1: ys.add(v0)
        if y0 < v1 < y1: ys.add(v1)
    ys = sorted(ys)
    for ya, yb in zip(ys[:-1], ys[1:]):
        if yb - ya < 1e-4: continue
        cuts = sorted((max(0, u0), min(L, u1)) for (u0, u1, v0, v1) in holes if v0 < yb - 1e-6 and v1 > ya + 1e-6)
        ivs, u = [], 0.0
        for (c0, c1) in cuts:
            if c0 > u + 1e-4: ivs.append((u, c0))
            u = max(u, c1)
        if u < L - 1e-4: ivs.append((u, L))
        j = round(ya, 4) in lines and (yb - ya) > 2 * joint
        for (ua, ub) in ivs:
            if j:
                K.quad(m, P(ua, off - jdepth), P(ub, off - jdepth), ya, ya, ya + joint, ya + joint)
                K.face(m, [B(P(ua, off - jdepth), ya + joint), B(P(ua, off), ya + joint),
                           B(P(ub, off), ya + joint), B(P(ub, off - jdepth), ya + joint)])
                K.quad(m, P(ua, off), P(ub, off), ya + joint, ya + joint, yb, yb)
            else:
                K.quad(m, P(ua, off), P(ub, off), ya, ya, yb, yb)


def opening(K, a, b, u0, u1, v0, v1, recess, wall_m, glass_m, frame_m, sill_m=None, mod=None, transoms=(),
            off=0.0, mull=0.05, mdepth=0.06, lit=None, sill_proj=0.05, frame_w=0.06):
    """reveals (jambs, head, sill) of a hole cut by wall(), glass at -recess, perimeter frame, mullions every
    ~mod m and transoms at absolute heights; optional projecting sill."""
    L = dist(a, b); t = unit(a, b); n = (-t[1], t[0])

    def P(u, o):
        return (a[0] + t[0] * u + n[0] * o, a[1] + t[1] * u + n[1] * o)
    r = off - recess
    K.quad(wall_m, P(u0, r), P(u0, off), v0, v0, v1, v1)            # left jamb (faces +t)
    K.quad(wall_m, P(u1, off), P(u1, r), v0, v0, v1, v1)            # right jamb
    K.face(wall_m, [B(P(u0, r), v1), B(P(u0, off), v1), B(P(u1, off), v1), B(P(u1, r), v1)][::-1])   # head (faces down)
    if v0 > 0.01:
        sm = sill_m or wall_m
        K.face(sm, [B(P(u0 - sill_proj * 0, r), v0), B(P(u0, off + sill_proj), v0), B(P(u1, off + sill_proj), v0), B(P(u1, r), v0)])
        if sill_proj > 0:
            K.quad(sm, P(u0 - 0.05, off + sill_proj), P(u1 + 0.05, off + sill_proj), v0 - 0.06, v0 - 0.06, v0, v0)
            K.face(sm, [B(P(u0 - 0.05, off), v0 - 0.06), B(P(u1 + 0.05, off), v0 - 0.06), B(P(u1 + 0.05, off + sill_proj), v0 - 0.06), B(P(u0 - 0.05, off + sill_proj), v0 - 0.06)])
    nm = max(1, round((u1 - u0) / mod)) if mod else 1
    rows = [v0] + [y for y in transoms if v0 < y < v1] + [v1]
    for k in range(nm):
        for q in range(len(rows) - 1):
            g = glass_m if lit is None or K.rng.random() > 0.3 else lit
            K.quad(g, P(u0 + (u1 - u0) * k / nm, r), P(u0 + (u1 - u0) * (k + 1) / nm, r), rows[q], rows[q], rows[q + 1], rows[q + 1])
    # frame (perimeter) + mullions + transoms, standing mdepth proud of the glass
    for k in range(nm + 1):
        u = u0 + (u1 - u0) * k / nm
        w = frame_w if k in (0, nm) else mull
        uc = min(max(u, u0 + w / 2), u1 - w / 2)
        K.seg_box(frame_m, P(uc - w / 2, 0), P(uc + w / 2, 0), r, r + mdepth, v0, v1, skip='kb')
    for i, y in enumerate(rows):
        h = frame_w if i in (0, len(rows) - 1) else mull
        yc = min(max(y, v0 + h / 2), v1 - h / 2)
        K.seg_box(frame_m, P(u0, 0), P(u1, 0), r, r + mdepth, yc - h / 2, yc + h / 2, skip='k')
