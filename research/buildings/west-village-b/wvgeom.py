"""West Village B / C facade geometry kit for headless Blender (bpy). Real modelled facades: recessed openings with
reveals, precast surrounds, sash frames, mullions/transoms, projecting sills, curtain walls with mullion grids,
parapets, coping, eaves, mansards, canopies. No photo textures (the only image is a procedural course-banding map).

All coordinates are GAME coordinates: x east, z south, y up (metres). Converted to Blender (X=x, Y=-z, Z=y) on output.
An Edge is a straight wall run a->b with outward normal n; u runs along a->b (a = left end seen from outside),
v is along n (+ = out of the wall), y is up.

Geometry is accumulated per material and emitted as ONE mesh object per material (draw calls = number of materials).
Used by research/buildings/west-village-b/facades.py and research/buildings/west-village-c/facades.py."""
import bpy, bmesh, math, json, random
import numpy as np
from mathutils import Vector


# ------------------------------------------------------------------ 2D helpers
def pip(x, z, poly):
    c = False
    n = len(poly)
    for i in range(n):
        x1, z1 = poly[i]; x2, z2 = poly[(i + 1) % n]
        if (z1 > z) != (z2 > z) and x < (x2 - x1) * (z - z1) / ((z2 - z1) or 1e-12) + x1:
            c = not c
    return c


def area2(poly):
    return sum(poly[i][0] * poly[(i + 1) % len(poly)][1] - poly[(i + 1) % len(poly)][0] * poly[i][1] for i in range(len(poly))) / 2


class Edge:
    def __init__(self, a, b, n=None):
        self.a = (float(a[0]), float(a[1])); self.b = (float(b[0]), float(b[1]))
        dx, dz = self.b[0] - self.a[0], self.b[1] - self.a[1]
        self.len = math.hypot(dx, dz) or 1e-9
        self.t = (dx / self.len, dz / self.len)
        self.n = n if n else (-self.t[1], self.t[0])

    def p(self, u, v=0.0, y=0.0):
        return (self.a[0] + self.t[0] * u + self.n[0] * v, y, self.a[1] + self.t[1] * u + self.n[1] * v)

    def xz(self, u, v=0.0):
        q = self.p(u, v); return (q[0], q[2])

    def sub(self, u0, u1, dv=0.0):
        return Edge(self.xz(u0, dv), self.xz(u1, dv), self.n)

    def mid(self):
        return self.xz(self.len / 2)


def edge_out(a, b, poly):
    """edge a->b with its normal pointing out of poly; swapped (b->a) if needed so that a is the left end from outside"""
    e = Edge(a, b)
    m = e.xz(e.len / 2, 0.3)
    if pip(m[0], m[1], poly):
        e = Edge(b, a)
    return e


def edge_away(a, b, inside):
    """edge a->b (orientation kept) with the normal pointing away from point `inside`"""
    e = Edge(a, b)
    m = e.mid()
    if (inside[0] - m[0]) * e.n[0] + (inside[1] - m[1]) * e.n[1] > 0:
        e.n = (-e.n[0], -e.n[1])
    return e


class Run:
    """polyline with arc-length parametrisation"""
    def __init__(self, pts):
        self.pts = [tuple(p) for p in pts]
        self.L = [0.0]
        for i in range(1, len(pts)):
            self.L.append(self.L[-1] + math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
        self.len = self.L[-1]

    def at(self, s):
        s = max(0.0, min(self.len, s))
        i = 1
        while i < len(self.L) - 1 and self.L[i] < s:
            i += 1
        t = (s - self.L[i - 1]) / ((self.L[i] - self.L[i - 1]) or 1)
        a, b = self.pts[i - 1], self.pts[i]
        return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)

    def s_of(self, q):
        best, bd = 0.0, 1e9
        s = 0.0
        while s <= self.len:
            p = self.at(s); d = math.hypot(p[0] - q[0], p[1] - q[1])
            if d < bd: bd, best = d, s
            s += 0.05
        return best


def chords(run, s0, s1, bw, poly):
    n = max(1, round((s1 - s0) / bw))
    return [edge_out(run.at(s0 + (s1 - s0) * k / n), run.at(s0 + (s1 - s0) * (k + 1) / n), poly) for k in range(n)]


def nearest_idx(P, q):
    return min(range(len(P)), key=lambda i: math.hypot(P[i][0] - q[0], P[i][1] - q[1]))


def path_between(ring, i, j, avoid):
    n = len(ring); fwd = []; bwd = []
    k = i
    while True:
        fwd.append(k)
        if k == j: break
        k = (k + 1) % n
    k = i
    while True:
        bwd.append(k)
        if k == j: break
        k = (k - 1) % n
    return [ring[k] for k in (bwd if avoid in fwd else fwd)]


def offset_poly(poly, d):
    """miter offset of a simple polygon by d metres (d > 0 = outward), any orientation"""
    n = len(poly)
    sgn = 1.0 if area2(poly) > 0 else -1.0       # area2 > 0: CCW in (x, z) -> outward normal of edge = (dz, -dx)
    out = []
    for i in range(n):
        p0, p1, p2 = poly[i - 1], poly[i], poly[(i + 1) % n]
        def nrm(a, b):
            dx, dz = b[0] - a[0], b[1] - a[1]; L = math.hypot(dx, dz) or 1
            return (sgn * dz / L, -sgn * dx / L)
        n1, n2 = nrm(p0, p1), nrm(p1, p2)
        bx, bz = n1[0] + n2[0], n1[1] + n2[1]; bl = math.hypot(bx, bz)
        if bl < 1e-6:
            out.append((p1[0] + n1[0] * d, p1[1] + n1[1] * d)); continue
        bx, bz = bx / bl, bz / bl
        cosh = max(0.3, bx * n1[0] + bz * n1[1])
        out.append((p1[0] + bx * d / cosh, p1[1] + bz * d / cosh))
    return out


# ------------------------------------------------------------------ colours / materials
def srgb2lin(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


class Geo:
    """per-material geometry accumulator"""
    def __init__(self, prefix):
        self.prefix = prefix
        self.mats = {}      # name -> dict(color, rough, metal, tile, emission, night, image)
        self.data = {}      # name -> (verts list, faces list, uvs list)
        self.rng = random.Random(prefix)

    def mat(self, name, color, rough=0.8, metal=0.0, tile=1.0, emission=None, night=None, image=None, alpha=None):
        self.mats[name] = dict(color=color, rough=rough, metal=metal, tile=tile, emission=emission, night=night,
                               image=image, alpha=alpha)
        self.data.setdefault(name, ([], [], []))

    # ---- raw face
    def face(self, m, pts, nrm=None):
        """pts: list of game-coord (x,y,z). nrm: desired outward normal (game coords); winding is fixed to match it."""
        V, F, UV = self.data[m]
        P = [np.array(p, float) for p in pts]
        if len(P) < 3: return
        # Newell normal
        nn = np.zeros(3)
        for i in range(len(P)):
            a, b = P[i], P[(i + 1) % len(P)]
            nn += np.array([(a[1] - b[1]) * (a[2] + b[2]), (a[2] - b[2]) * (a[0] + b[0]), (a[0] - b[0]) * (a[1] + b[1])])
        if np.linalg.norm(nn) < 1e-9: return
        if nrm is not None and np.dot(nn, nrm) < 0:
            P = P[::-1]; nn = -nn
        nn = nn / np.linalg.norm(nn)
        T = self.mats[m]['tile']
        if abs(nn[1]) > 0.7:
            uv = [(p[0] / T, -p[2] / T) for p in P]
        else:
            h = np.array([-nn[2], 0.0, nn[0]]); h /= (np.linalg.norm(h) or 1)
            uv = [(np.dot(p, h) / T, p[1] / T) for p in P]
        base = len(V)
        for p in P:
            V.append((p[0], -p[2], p[1]))     # game -> Blender
        F.append(tuple(range(base, base + len(P))))
        UV.append(uv)

    # ---- local-frame quads / boxes on an edge
    def quad(self, m, e, u0, u1, y0, y1, v=0.0, facing=1):
        """vertical rectangle in the wall plane at offset v, facing +n (facing=1) or -n"""
        n = np.array([e.n[0], 0, e.n[1]]) * facing
        self.face(m, [e.p(u0, v, y0), e.p(u1, v, y0), e.p(u1, v, y1), e.p(u0, v, y1)], n)

    def box(self, m, e, u0, u1, y0, y1, v0, v1, faces='fblrtd'):
        """box in the edge frame; faces: f(+v) b(-v) l(-u) r(+u) t(+y) d(-y)"""
        if u1 - u0 < 1e-4 or y1 - y0 < 1e-4 or v1 - v0 < 1e-4: return
        N = np.array([e.n[0], 0, e.n[1]]); Tt = np.array([e.t[0], 0, e.t[1]]); U = np.array([0, 1.0, 0])
        P = lambda u, v, y: e.p(u, v, y)
        if 'f' in faces: self.face(m, [P(u0, v1, y0), P(u1, v1, y0), P(u1, v1, y1), P(u0, v1, y1)], N)
        if 'b' in faces: self.face(m, [P(u0, v0, y0), P(u1, v0, y0), P(u1, v0, y1), P(u0, v0, y1)], -N)
        if 'l' in faces: self.face(m, [P(u0, v0, y0), P(u0, v1, y0), P(u0, v1, y1), P(u0, v0, y1)], -Tt)
        if 'r' in faces: self.face(m, [P(u1, v0, y0), P(u1, v1, y0), P(u1, v1, y1), P(u1, v0, y1)], Tt)
        if 't' in faces: self.face(m, [P(u0, v0, y1), P(u1, v0, y1), P(u1, v1, y1), P(u0, v1, y1)], U)
        if 'd' in faces: self.face(m, [P(u0, v0, y0), P(u1, v0, y0), P(u1, v1, y0), P(u0, v1, y0)], -U)

    def gbox(self, m, cx, cz, w, d, y0, y1, ang=0.0, faces='fblrt'):
        """box centred at (cx, cz) (game), w along direction ang (rad, from +x toward +z), d across"""
        t = (math.cos(ang), math.sin(ang)); n = (-t[1], t[0])
        a = (cx - t[0] * w / 2 - n[0] * d / 2, cz - t[1] * w / 2 - n[1] * d / 2)
        e = Edge(a, (a[0] + t[0] * w, a[1] + t[1] * w))
        self.box(m, e, 0, w, y0, y1, 0, d, faces)

    def ring_frame(self, m, e, u0, u1, y0, y1, w, v0, v1, outer=True, inner=False, bottom=True):
        """rectangular frame of width w around the opening u0..u1 x y0..y1 (frame lies OUTSIDE the opening if w>0
        is given as outward ring; here the ring occupies [u0-w,u1+w]x[y0-w,y1+w] minus the opening)"""
        U0, U1, Y0, Y1 = u0 - w, u1 + w, y0 - w, y1 + w
        f = 'f' + ('t' if outer else '')
        # front faces (4 quads, mitred as rectangles)
        self.quad(m, e, U0, u0, Y0, Y1, v1)
        self.quad(m, e, u1, U1, Y0, Y1, v1)
        self.quad(m, e, u0, u1, y1, Y1, v1)
        if bottom: self.quad(m, e, u0, u1, Y0, y0, v1)
        if outer:
            N = np.array([e.n[0], 0, e.n[1]]); T = np.array([e.t[0], 0, e.t[1]]); Up = np.array([0, 1.0, 0])
            P = e.p
            self.face(m, [P(U0, v0, Y0), P(U0, v1, Y0), P(U0, v1, Y1), P(U0, v0, Y1)], -T)
            self.face(m, [P(U1, v0, Y0), P(U1, v1, Y0), P(U1, v1, Y1), P(U1, v0, Y1)], T)
            self.face(m, [P(U0, v0, Y1), P(U1, v0, Y1), P(U1, v1, Y1), P(U0, v1, Y1)], Up)
            if bottom: self.face(m, [P(U0, v0, Y0), P(U1, v0, Y0), P(U1, v1, Y0), P(U0, v1, Y0)], -Up)
        if inner:
            self.reveal(m, e, u0, u1, y0, y1, v0, v1, bottom=bottom)

    def reveal(self, m, e, u0, u1, y0, y1, vback, vfront, bottom=True, top=True):
        """the 4 inner faces of a rectangular hole between vback and vfront, facing into the opening"""
        T = np.array([e.t[0], 0, e.t[1]]); Up = np.array([0, 1.0, 0]); P = e.p
        self.face(m, [P(u0, vback, y0), P(u0, vfront, y0), P(u0, vfront, y1), P(u0, vback, y1)], T)
        self.face(m, [P(u1, vback, y0), P(u1, vfront, y0), P(u1, vfront, y1), P(u1, vback, y1)], -T)
        if top: self.face(m, [P(u0, vback, y1), P(u1, vback, y1), P(u1, vfront, y1), P(u0, vfront, y1)], -Up)
        if bottom: self.face(m, [P(u0, vback, y0), P(u1, vback, y0), P(u1, vfront, y0), P(u0, vfront, y0)], Up)

    def wall(self, m, e, u0, u1, y0, y1, holes=(), v=0.0):
        """wall plane u0..u1 x y0..y1 with rectangular holes [(hu0,hu1,hy0,hy1)], merged into row strips"""
        if u1 - u0 < 1e-4 or y1 - y0 < 1e-4: return
        hs = [(max(u0, a), min(u1, b), max(y0, c), min(y1, d)) for (a, b, c, d) in holes if b > u0 and a < u1 and d > y0 and c < y1]
        if not hs:
            self.quad(m, e, u0, u1, y0, y1, v); return
        ys = sorted({y0, y1, *[h[2] for h in hs], *[h[3] for h in hs]})
        us = sorted({u0, u1, *[h[0] for h in hs], *[h[1] for h in hs]})
        for j in range(len(ys) - 1):
            ya, yb = ys[j], ys[j + 1]; ym = (ya + yb) / 2
            run0 = None
            for i in range(len(us) - 1):
                ua, ub = us[i], us[i + 1]; um = (ua + ub) / 2
                inside = any(h[0] <= um <= h[1] and h[2] <= ym <= h[3] for h in hs)
                if not inside:
                    if run0 is None: run0 = ua
                    end = ub
                else:
                    if run0 is not None: self.quad(m, e, run0, end, ya, yb, v); run0 = None
            if run0 is not None: self.quad(m, e, run0, end, ya, yb, v)

    def flat(self, m, poly, y, up=True):
        pts = [(p[0], y, p[1]) for p in poly]
        self.face(m, pts, np.array([0, 1.0 if up else -1.0, 0]))

    def prism(self, m, poly, y0, y1, top=True, bottom=False, sides=True):
        """vertical extrusion of a polygon (outward side faces)"""
        if sides:
            for i in range(len(poly)):
                a, b = poly[i], poly[(i + 1) % len(poly)]
                e = Edge(a, b); mm = e.xz(e.len / 2, 0.01)
                if pip(mm[0], mm[1], poly): e.n = (-e.n[0], -e.n[1])
                self.quad(m, e, 0, e.len, y0, y1, 0.0)
        if top: self.flat(m, poly, y1, True)
        if bottom: self.flat(m, poly, y0, False)

    def slope_ring(self, m, base, top, y0, y1):
        """sloped band between two rings with the same vertex count (mansard), facing up/out"""
        n = len(base)
        cx = sum(p[0] for p in top) / n; cz = sum(p[1] for p in top) / n
        for i in range(n):
            j = (i + 1) % n
            pts = [(base[i][0], y0, base[i][1]), (base[j][0], y0, base[j][1]), (top[j][0], y1, top[j][1]), (top[i][0], y1, top[i][1])]
            mx = (base[i][0] + base[j][0]) / 2 - cx; mz = (base[i][1] + base[j][1]) / 2 - cz
            self.face(m, pts, np.array([mx, 0.6, mz]))

    # ---- emit
    def build(self, collection_name):
        col = bpy.data.collections.get(collection_name) or bpy.data.collections.new(collection_name)
        if col.name not in bpy.context.scene.collection.children:
            bpy.context.scene.collection.children.link(col)
        stats = {}
        for name, (V, F, UV) in self.data.items():
            if not F: continue
            md = self.mats[name]
            mat = make_material(name, md)
            me = bpy.data.meshes.new(f'{self.prefix}:{name}')
            me.from_pydata(V, [], F)
            uvl = me.uv_layers.new(name='UVMap')
            k = 0
            for poly, uvs in zip(me.polygons, UV):
                for li, uv in zip(poly.loop_indices, uvs):
                    uvl.data[li].uv = uv
            me.validate(); me.update()
            bm = bmesh.new(); bm.from_mesh(me)
            bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0005)
            bm.to_mesh(me); bm.free()
            for p in me.polygons: p.use_smooth = False
            me.materials.append(mat)
            ob = bpy.data.objects.new(f'{self.prefix}:{name}', me)
            col.objects.link(ob)
            stats[name] = sum(len(p.vertices) - 2 for p in me.polygons)
        return stats


def stripe_image(name, base_hex, dark_hex, course, tile, px=512, joint_hex=None, vjoint=None, seed=3):
    """procedural cast-stone course banding (NOT a photo): alternating light/dark courses `course` m high, fine
    joint lines, faint staggered vertical joints every `vjoint` m, slight per-block tone noise. Covers tile x tile m."""
    rng = np.random.default_rng(seed)
    img = np.zeros((px, px, 3))
    b = np.array([int(base_hex[i:i + 2], 16) for i in (1, 3, 5)], float) / 255
    d = np.array([int(dark_hex[i:i + 2], 16) for i in (1, 3, 5)], float) / 255
    j = np.array([int((joint_hex or '#6a4a3e')[i:i + 2], 16) for i in (1, 3, 5)], float) / 255
    ppm = px / tile
    nrows = int(round(tile / course))
    for r in range(nrows):
        y0 = int(round(r * course * ppm)); y1 = int(round((r + 1) * course * ppm))
        c = d if r % 2 else b
        img[y0:y1] = c
        if vjoint:
            nb = int(round(tile / vjoint)); off = 0.5 * (r % 2)
            for k in range(nb + 1):
                x0 = int(round(((k + off) * vjoint) * ppm)) % px
                xs = slice(x0, min(px, x0 + int(round(vjoint * ppm))))
                img[y0:y1, xs] *= 1 + rng.uniform(-0.02, 0.02)
                img[y0:y1, x0:x0 + 1] = img[y0:y1, x0:x0 + 1] * 0.75 + j * 0.25
        img[y0:y0 + 2] = img[y0:y0 + 2] * 0.55 + j * 0.45
    img *= (1 + 0.03 * (rng.random((px, px)) - 0.5))[..., None]
    img = np.clip(img, 0, 1)
    lin = img                      # byte image in sRGB colour space: pixels are stored as sRGB values
    im = bpy.data.images.get(name)
    if im: bpy.data.images.remove(im)
    im = bpy.data.images.new(name, px, px)
    rgba = np.concatenate([lin[::-1], np.ones((px, px, 1))], axis=2).astype(np.float32)
    im.pixels.foreach_set(rgba.ravel())
    im.file_format = 'PNG'
    im.pack()
    return im


def make_material(name, md):
    mat = bpy.data.materials.get(name)
    if mat: bpy.data.materials.remove(mat)
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    bsdf.inputs['Base Color'].default_value = (*srgb2lin(md['color']), 1)
    bsdf.inputs['Roughness'].default_value = md['rough']
    bsdf.inputs['Metallic'].default_value = md['metal']
    if md.get('emission'):
        bsdf.inputs['Emission Color'].default_value = (*srgb2lin(md['emission']), 1)
        bsdf.inputs['Emission Strength'].default_value = 1.0
    if md.get('image') is not None:
        tex = nt.nodes.new('ShaderNodeTexImage'); tex.image = md['image']
        nt.links.new(tex.outputs['Color'], bsdf.inputs['Base Color'])
    if md.get('alpha') is not None:
        bsdf.inputs['Alpha'].default_value = md['alpha']
        try: mat.surface_render_method = 'BLENDED'
        except Exception: pass
    if md.get('night'):
        mat['neuNight'] = json.dumps(md['night'])
    mat.use_backface_culling = True
    return mat


def clear_scene():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
    for c in list(bpy.data.collections): bpy.data.collections.remove(c)
    for blk in (bpy.data.meshes, bpy.data.materials, bpy.data.images, bpy.data.curves):
        for x in list(blk):
            if x.users == 0: blk.remove(x)


def text_mesh(geo, m, text, e, u, y, h, v=0.03, align='CENTER', extrude=0.01, font_bold=True):
    """real 3D lettering (text -> mesh), placed on edge e at u (anchor by align), baseline y, cap height ~h"""
    cu = bpy.data.curves.new('tmp_txt', 'FONT')
    cu.body = text; cu.size = h * 1.38; cu.extrude = extrude; cu.align_x = align
    cu.resolution_u = 2
    ob = bpy.data.objects.new('tmp_txt', cu); bpy.context.scene.collection.objects.link(ob)
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.triangulate(bm, faces=bm.faces)
    for f in bm.faces:
        pts = []
        for vv in f.verts:
            lx, ly, lz = vv.co           # text local: x right, y up, z out
            pts.append(e.p(u + lx, v + extrude + lz, y + ly))
        nl = f.normal
        nrm = np.array([e.t[0] * nl.x + e.n[0] * nl.z, nl.y, e.t[1] * nl.x + e.n[1] * nl.z])
        geo.face(m, pts, nrm)
    bm.free(); bpy.data.objects.remove(ob); bpy.data.curves.remove(cu); bpy.data.meshes.remove(me)


# ------------------------------------------------------------------ facade elements
# Detail by height (lead brief 2026-12-23): zone A (< 8 m) full detail; zone B (8-12 m) frame + main mullions only;
# zone C (>= 12 m) one inset dark-glass panel per window (reveal + surround for relief/colour), simple sill box.
ZONE_B, ZONE_C = 8.0, 12.0


def window(g, e, uc, y0, w, h, st):
    """one punched window centred at u=uc, clear opening w x h from sill height y0 (absolute).
    st: dict(surr=mat|None, sw=0.13, sproj=0.05, depth=0.12, rev=mat, frame=mat, fw=0.06, fd=0.07,
             glass=mat, glassLit=mat, litp=0.35, mv=[fractions], mh=[fractions], mw=0.05,
             sill=dict(m, h, proj, ext) | None, head=dict(m, h, proj, ext) | None)
    Returns the wall hole (u0, u1, y0, y1) to cut from the wall plane."""
    u0, u1, y1 = uc - w / 2, uc + w / 2, y0 + h
    if st.get('keep_grid'):
        pass                         # a single landmark glazing grid (e.g. WV C tall bay) keeps its pattern
    elif y0 >= ZONE_C and not st.get('keep_mullions'):
        st = dict(st, zoneC=True)
    elif y0 >= ZONE_B:
        st = dict(st, mh=[])
    d = st.get('depth', 0.12); sw = st.get('sw', 0.0) if st.get('surr') else 0.0; sp = st.get('sproj', 0.05)
    if st.get('surr'):
        g.ring_frame(st['surr'], e, u0, u1, y0, y1, sw, 0.0, sp, outer=True, bottom=not st.get('sill'))
        g.reveal(st['surr'], e, u0, u1, y0, y1, -d, sp)
    else:
        g.reveal(st['rev'], e, u0, u1, y0, y1, -d, 0.0)
    _glazing(g, e, u0, u1, y0, y1, -d, st)
    hole = (u0 - sw, u1 + sw, y0 - sw, y1 + sw)
    s = st.get('sill')
    if s:
        g.box(s['m'], e, u0 - sw - s.get('ext', 0.05), u1 + sw + s.get('ext', 0.05), y0 - sw - s['h'], y0 - sw,
              -0.0, s['proj'], 'ft' if st.get('zoneC') else 'fltrd')
        hole = (hole[0], hole[1], y0 - sw - s['h'] if sw else hole[2], hole[3])
        if sw:   # sill replaces the bottom surround: fill the strip between the sill top and the opening
            g.box(st['surr'], e, u0, u1, y0 - sw, y0, 0.0, sp, 'f')
    hd = st.get('head')
    if hd:
        g.box(hd['m'], e, u0 - sw - hd.get('ext', 0.05), u1 + sw + hd.get('ext', 0.05), y1 + sw, y1 + sw + hd['h'], 0.0, hd['proj'], 'fltrd')
        hole = (hole[0], hole[1], hole[2], y1 + sw + hd['h'])
    return hole


def _glazing(g, e, u0, u1, y0, y1, v, st):
    """glass at plane v inside u0..u1 x y0..y1 with a sash frame ring and mullions / transoms"""
    fw, fd = st.get('fw', 0.06), st.get('fd', 0.07)
    lit = g.rng.random() < st.get('litp', 0.3) and st.get('glassLit')
    g.quad(st['glassLit'] if lit else st['glass'], e, u0, u1, y0, y1, v)
    if st.get('zoneC') or (y0 >= ZONE_C and not st.get('keep_mullions') and not st.get('keep_grid')):
        fm = st['frame']             # zone C: one inset dark panel + a flat frame ring (colour read), no mullions
        g.quad(fm, e, u0, u0 + fw, y0, y1, v + 0.01); g.quad(fm, e, u1 - fw, u1, y0, y1, v + 0.01)
        g.quad(fm, e, u0 + fw, u1 - fw, y0, y0 + fw, v + 0.01); g.quad(fm, e, u0 + fw, u1 - fw, y1 - fw, y1, v + 0.01)
        return
    if y0 >= ZONE_B and not st.get('keep_grid'):
        st = dict(st, mh=[])         # zone B (and ribbon bands in C): frame + main mullions only
    fm = st['frame']
    # frame ring inside the opening (front faces + inner edges)
    g.quad(fm, e, u0, u0 + fw, y0, y1, v + fd); g.quad(fm, e, u1 - fw, u1, y0, y1, v + fd)
    g.quad(fm, e, u0 + fw, u1 - fw, y0, y0 + fw, v + fd); g.quad(fm, e, u0 + fw, u1 - fw, y1 - fw, y1, v + fd)
    g.reveal(fm, e, u0 + fw, u1 - fw, y0 + fw, y1 - fw, v, v + fd)
    mw = st.get('mw', 0.05)
    for f in st.get('mv', []):
        u = u0 + (u1 - u0) * f
        g.box(fm, e, u - mw / 2, u + mw / 2, y0 + fw, y1 - fw, v, v + fd, 'flr')
    for f in st.get('mh', []):
        y = y0 + (y1 - y0) * f
        g.box(fm, e, u0 + fw, u1 - fw, y - mw / 2, y + mw / 2, v, v + fd, 'ftd')


def storefront(g, e, u0, u1, y0, y1, st, mod=1.25, mh=(), doors=()):
    """recessed glazed run: reveal, glass, frame, mullions every ~mod m, transoms at absolute heights mh,
    door panels: doors = [(uc, w, h)] -> dark door leaves + door frame. Returns the hole."""
    d = st.get('depth', 0.15)
    g.reveal(st['rev'], e, u0, u1, y0, y1, -d, 0.0)
    n = max(1, round((u1 - u0) / mod))
    s2 = dict(st); s2['mv'] = [k / n for k in range(1, n)]; s2['mh'] = [(y - y0) / (y1 - y0) for y in mh]
    _glazing(g, e, u0, u1, y0, y1, -d, s2)
    for (uc, w, h) in doors:
        fm = st['frame']
        g.box(fm, e, uc - w / 2 - 0.06, uc - w / 2, y0, y0 + h, -d, -d + 0.1, 'flr')
        g.box(fm, e, uc + w / 2, uc + w / 2 + 0.06, y0, y0 + h, -d, -d + 0.1, 'flr')
        g.box(fm, e, uc - w / 2, uc + w / 2, y0 + h - 0.08, y0 + h, -d, -d + 0.1, 'ftd')
        g.box(fm, e, uc - 0.03, uc + 0.03, y0, y0 + h, -d, -d + 0.1, 'flr')
        for s in (-1, 1):   # push bars
            g.box(fm, e, uc + s * w / 4 - w / 6, uc + s * w / 4 + w / 6, y0 + 1.0, y0 + 1.06, -d + 0.1, -d + 0.16, 'ftdlr')
    return (u0, u1, y0, y1)


def curtain(g, e, u0, u1, y0, y1, st, mod=1.5, rows=(), mw=0.08, mproj=0.12, v=0.0, spandrels=(), floors=None):
    """flush curtain wall: glass at v, mullion grid boxes projecting mproj: verticals every ~mod, horizontals at
    absolute heights `rows` (+ y0, y1). spandrels = [(ya, yb)] opaque bands in st['spandrel']."""
    n = max(1, round((u1 - u0) / mod))
    if floors is not None:           # zone C: transoms dropped, only the floor lines stay
        rows = [y for y in rows if y < ZONE_C or any(abs(y - f) < 0.02 for f in floors)]
    ys = sorted({y0, y1, *[y for y in rows if y0 < y < y1]})
    us = [u0 + (u1 - u0) * k / n for k in range(n + 1)]
    for j in range(len(ys) - 1):
        ya, yb = ys[j], ys[j + 1]
        if any(sa <= (ya + yb) / 2 <= sb for sa, sb in spandrels):
            g.quad(st['spandrel'], e, u0, u1, ya, yb, v); continue
        for i in range(n):
            lit = st.get('glassLit') and g.rng.random() < st.get('litp', 0.3)
            g.quad(st['glassLit'] if lit else st['glass'], e, us[i], us[i + 1], ya, yb, v)
    fm = st['mull']
    for u in us:
        g.box(fm, e, max(u0 - 0.001, u - mw / 2), min(u1 + 0.001, u + mw / 2) if u < u1 else u + mw / 2, y0, y1, v, v + mproj, 'flr')
    for y in ys:
        g.box(fm, e, u0, u1, y - mw / 2, y + mw / 2, v, v + mproj * 0.85, 'ftd')
