"""Tiny geometry kit for headless facade scripts (east region: east-village, hastings-hall).
Works in GAME coordinates (x east, y up, z south, metres) and writes Blender meshes (X=x, Y=-z, Z=y).
Every face gets a metre-scale planar UV (pitfall: meshes without UVs break three's shader compile).
Faces are wound so their normal points along the requested outward direction (flat shading)."""
import bpy, math


def sub(a, b): return (a[0] - b[0], a[1] - b[1], a[2] - b[2])
def cross(a, b): return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])
def dot(a, b): return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]


class Frame:
    """Wall frame on footprint edge a->b (game x,z). u along the edge, y up, d along the outward normal."""
    def __init__(self, a, b, n=None):
        dx, dz = b[0] - a[0], b[1] - a[1]
        self.L = math.hypot(dx, dz) or 1e-9
        self.a = a; self.b = b
        self.tx, self.tz = dx / self.L, dz / self.L
        self.nx, self.nz = (-self.tz, self.tx) if n is None else n

    def P(self, u, y, d=0.0):
        return (self.a[0] + self.tx * u + self.nx * d, y, self.a[1] + self.tz * u + self.nz * d)

    def xz(self, u, d=0.0):
        p = self.P(u, 0, d); return (p[0], p[2])

    def T(self): return (self.tx, 0.0, self.tz)
    def N(self): return (self.nx, 0.0, self.nz)

    def shifted(self, d):
        f = Frame((self.a[0] + self.nx * d, self.a[1] + self.nz * d), (self.b[0] + self.nx * d, self.b[1] + self.nz * d), (self.nx, self.nz))
        return f

    def flipped(self):
        """same line, normal reversed, u still from a (used for the inside of light courts)."""
        return Frame(self.a, self.b, (-self.nx, -self.nz))


class Geo:
    def __init__(self):
        self.acc = {}

    def _a(self, mat):
        return self.acc.setdefault(mat, {'v': [], 'f': [], 'uv': []})

    def poly(self, mat, pts, want=None):
        """planar polygon (game coords). want = outward normal (game); flips the winding to match."""
        if len(pts) < 3: return
        n = (0.0, 0.0, 0.0)
        for i in range(len(pts)):  # Newell normal
            p, q = pts[i], pts[(i + 1) % len(pts)]
            n = (n[0] + (p[1] - q[1]) * (p[2] + q[2]), n[1] + (p[2] - q[2]) * (p[0] + q[0]), n[2] + (p[0] - q[0]) * (p[1] + q[1]))
        ln = math.sqrt(dot(n, n))
        if ln < 1e-9: return
        n = (n[0] / ln, n[1] / ln, n[2] / ln)
        if want is not None and dot(n, want) < 0:
            pts = pts[::-1]; n = (-n[0], -n[1], -n[2])
        A = self._a(mat)
        i0 = len(A['v'])
        if abs(n[1]) > 0.7:
            uvs = [(p[0], -p[2]) for p in pts]
        else:
            h = math.hypot(n[0], n[2]) or 1.0
            tx, tz = -n[2] / h, n[0] / h
            uvs = [(p[0] * tx + p[2] * tz, p[1]) for p in pts]
        for p, uv in zip(pts, uvs):
            A['v'].append((p[0], -p[2], p[1])); A['uv'].append(uv)
        A['f'].append(tuple(range(i0, i0 + len(pts))))

    def quad(self, mat, p0, p1, p2, p3, want=None):
        self.poly(mat, [p0, p1, p2, p3], want)

    def box(self, mat, E, u0, u1, y0, y1, d0, d1, faces=None):
        """box in frame E. faces: subset of {'front','back','left','right','top','bottom'} (default all)."""
        F = faces or ('front', 'back', 'left', 'right', 'top', 'bottom')
        P = E.P; T = E.T(); N = E.N()
        if 'front' in F: self.quad(mat, P(u0, y0, d1), P(u1, y0, d1), P(u1, y1, d1), P(u0, y1, d1), N)
        if 'back' in F: self.quad(mat, P(u0, y0, d0), P(u1, y0, d0), P(u1, y1, d0), P(u0, y1, d0), (-N[0], 0, -N[2]))
        if 'left' in F: self.quad(mat, P(u0, y0, d0), P(u0, y0, d1), P(u0, y1, d1), P(u0, y1, d0), (-T[0], 0, -T[2]))
        if 'right' in F: self.quad(mat, P(u1, y0, d0), P(u1, y0, d1), P(u1, y1, d1), P(u1, y1, d0), T)
        if 'top' in F: self.quad(mat, P(u0, y1, d0), P(u1, y1, d0), P(u1, y1, d1), P(u0, y1, d1), (0, 1, 0))
        if 'bottom' in F: self.quad(mat, P(u0, y0, d0), P(u1, y0, d0), P(u1, y0, d1), P(u0, y0, d1), (0, -1, 0))

    def wall(self, mat, E, u0, u1, y0, y1, holes=(), d=0.0):
        """flat wall face [u0,u1]x[y0,y1] at depth d with rectangular holes [(a,b,c,e)] (u0,u1,y0,y1)."""
        H = [(max(a, u0), min(b, u1), max(c, y0), min(e, y1)) for a, b, c, e in holes if b > u0 and a < u1 and e > y0 and c < y1]
        ys = sorted(set([y0, y1] + [h[2] for h in H] + [h[3] for h in H]))
        N = E.N()
        for ya, yb in zip(ys, ys[1:]):
            if yb - ya < 1e-4: continue
            cut = sorted((h[0], h[1]) for h in H if h[2] < yb - 1e-6 and h[3] > ya + 1e-6)
            u = u0
            for a, b in cut + [(u1, u1)]:
                if a > u + 1e-4:
                    self.quad(mat, E.P(u, ya, d), E.P(a, ya, d), E.P(a, yb, d), E.P(u, yb, d), N)
                u = max(u, b)

    def reveal(self, mat, E, a, b, c, e, d0, d1=0.0, sides=('l', 'r', 't', 'b')):
        """inner faces of an opening (u a..b, y c..e) from depth d0 (back) to d1 (wall face)."""
        P = E.P; T = E.T()
        if 'l' in sides: self.quad(mat, P(a, c, d0), P(a, c, d1), P(a, e, d1), P(a, e, d0), T)
        if 'r' in sides: self.quad(mat, P(b, c, d0), P(b, c, d1), P(b, e, d1), P(b, e, d0), (-T[0], 0, -T[2]))
        if 't' in sides: self.quad(mat, P(a, e, d0), P(b, e, d0), P(b, e, d1), P(a, e, d1), (0, -1, 0))
        if 'b' in sides: self.quad(mat, P(a, c, d0), P(b, c, d0), P(b, c, d1), P(a, c, d1), (0, 1, 0))

    def ring(self, mat, E, a, b, c, e, w, d_front, d_back):
        """picture frame: outer a..b x c..e, bar width w, front face at d_front, inner return to d_back."""
        P = E.P; N = E.N(); T = E.T()
        ai, bi, ci, ei = a + w, b - w, c + w, e - w
        df = d_front
        self.quad(mat, P(a, c, df), P(b, c, df), P(b, ci, df), P(a, ci, df), N)
        self.quad(mat, P(a, ei, df), P(b, ei, df), P(b, e, df), P(a, e, df), N)
        self.quad(mat, P(a, ci, df), P(ai, ci, df), P(ai, ei, df), P(a, ei, df), N)
        self.quad(mat, P(bi, ci, df), P(b, ci, df), P(b, ei, df), P(bi, ei, df), N)
        self.reveal(mat, E, ai, bi, ci, ei, d_back, df)

    def bar(self, mat, E, u0, u1, y0, y1, d0, d1):
        """muntin/mullion: front + the four sides that can be seen (no back)."""
        self.box(mat, E, u0, u1, y0, y1, d0, d1, ('front', 'left', 'right', 'top', 'bottom'))

    def prism(self, mat, pts, y0, y1, top=True, bottom=False, top_mat=None):
        """vertical prism over polygon pts (game x,z), outward sides."""
        cx = sum(p[0] for p in pts) / len(pts); cz = sum(p[1] for p in pts) / len(pts)
        for i in range(len(pts)):
            p, q = pts[i], pts[(i + 1) % len(pts)]
            mx, mz = (p[0] + q[0]) / 2, (p[1] + q[1]) / 2
            dx, dz = q[0] - p[0], q[1] - p[1]
            n = (-dz, 0, dx)
            if n[0] * (mx - cx) + n[2] * (mz - cz) < 0: n = (dz, 0, -dx)
            self.quad(mat, (p[0], y0, p[1]), (q[0], y0, q[1]), (q[0], y1, q[1]), (p[0], y1, p[1]), n)
        if top: self.poly(top_mat or mat, [(p[0], y1, p[1]) for p in pts], (0, 1, 0))
        if bottom: self.poly(mat, [(p[0], y0, p[1]) for p in pts], (0, -1, 0))

    def flat(self, mat, pts, y, up=True):
        self.poly(mat, [(p[0], y, p[1]) for p in pts], (0, 1 if up else -1, 0))

    def cyl(self, mat, x, z, y0, y1, r, n=12, top=True, top_mat=None):
        pts = [(x + r * math.cos(2 * math.pi * i / n), z + r * math.sin(2 * math.pi * i / n)) for i in range(n)]
        self.prism(mat, pts, y0, y1, top=top, top_mat=top_mat)

    def tris(self):
        return sum(len(f) - 2 for A in self.acc.values() for f in A['f'])

    def build(self, collection, mats, names):
        """one object per material (= one draw call each). names: material -> object name."""
        out = []
        for mat, A in self.acc.items():
            if not A['f']: continue
            me = bpy.data.meshes.new(names.get(mat, mat))
            me.from_pydata(A['v'], [], A['f'])
            uvl = me.uv_layers.new(name='UVMap')
            k = 0
            for poly in me.polygons:
                for li in poly.loop_indices:
                    uvl.data[li].uv = A['uv'][me.loops[li].vertex_index]
                    k += 1
                poly.use_smooth = False
            me.materials.append(mats[mat])
            me.validate(); me.update()
            ob = bpy.data.objects.new(names.get(mat, mat), me)
            collection.objects.link(ob)
            out.append(ob)
        return out


def hexrgb(h):
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c] + [1.0]


def material(name, hex_, rough=0.8, metal=0.0, props=None):
    """(re)define a plain Principled material with an honest name; custom props (e.g. neuNight) as given."""
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    for n in list(nt.nodes): nt.nodes.remove(n)
    bs = nt.nodes.new('ShaderNodeBsdfPrincipled'); out = nt.nodes.new('ShaderNodeOutputMaterial')
    nt.links.new(bs.outputs[0], out.inputs[0])
    bs.inputs['Base Color'].default_value = hexrgb(hex_)
    bs.inputs['Roughness'].default_value = rough
    bs.inputs['Metallic'].default_value = metal
    m.diffuse_color = hexrgb(hex_)
    for k in list(m.keys()): del m[k]
    for k, v in (props or {}).items(): m[k] = v
    return m


def fresh_collections(src_names=None, out='facades'):
    """first run: move every existing object into a hidden 'src' collection (kept, not exported);
    every run: empty and rebuild the visible output collection."""
    sc = bpy.context.scene
    src = bpy.data.collections.get('src')
    if src is None:
        src = bpy.data.collections.new('src'); sc.collection.children.link(src)
        for ob in list(bpy.data.objects):
            for c in list(ob.users_collection): c.objects.unlink(ob)
            src.objects.link(ob)
    src.hide_render = True; src.hide_viewport = True
    for ob in src.objects: ob.hide_set(True); ob.hide_render = True
    for c in list(sc.collection.children):
        if c is not src and c.name != out:
            # old building collection (now empty after the move): drop it
            if not c.objects: bpy.data.collections.remove(c)
    oc = bpy.data.collections.get(out)
    if oc is None:
        oc = bpy.data.collections.new(out); sc.collection.children.link(oc)
    for ob in list(oc.objects): bpy.data.objects.remove(ob, do_unlink=True)
    for me in list(bpy.data.meshes):
        if me.users == 0: bpy.data.meshes.remove(me)
    return src, oc


def copy_src(src, name, oc, new_name=None, mat=None):
    """duplicate a kept source object into the output collection (optionally re-materialed)."""
    s = src.objects.get(name)
    if s is None: return None
    ob = s.copy(); ob.data = s.data.copy(); ob.name = new_name or name
    ob.hide_render = False
    oc.objects.link(ob); ob.hide_set(False)
    if mat is not None:
        ob.data.materials.clear(); ob.data.materials.append(mat)
    return ob


def count_tris(objs):
    return sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in objs)
