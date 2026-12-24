"""Tiny headless-bpy geometry batcher for the facade campaign (game coords in, Blender coords out).

Game: x east, y up, z south (metres).  Blender: X east, Y north (= -z), Z up.
Everything is accumulated per material and written as ONE mesh object per material (one draw call each).
Faces are wound from an explicit outward direction, so open pieces (glass, strips) face the right way.
"""
import math
import bpy

V = lambda x, y, z: (x, -z, y)          # game -> Blender


def _sub(a, b): return (a[0] - b[0], a[1] - b[1], a[2] - b[2])
def _cross(a, b): return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])
def _dot(a, b): return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]


class Edge:
    """A straight facade run from a=(x,z) to b=(x,z) with outward normal n=(nx,nz). P(t, o, y): t along, o out."""
    def __init__(self, a, b, n=None):
        self.a, self.b = a, b
        dx, dz = b[0] - a[0], b[1] - a[1]
        self.len = math.hypot(dx, dz)
        self.t = (dx / self.len, dz / self.len)
        self.n = n if n is not None else (-self.t[1], self.t[0])

    def P(self, t, o, y):
        return (self.a[0] + self.t[0] * t + self.n[0] * o, y, self.a[1] + self.t[1] * t + self.n[1] * o)

    def dirv(self, dt, do, dy):          # game direction vector
        return (self.t[0] * dt + self.n[0] * do, dy, self.t[1] * dt + self.n[1] * do)


class Batch:
    def __init__(self):
        self.mats = {}       # name -> dict(verts, faces)

    def _m(self, mat):
        return self.mats.setdefault(mat, {'v': [], 'f': []})

    def face(self, mat, pts, out):
        """pts: game coords (x,y,z), any count >= 3, planar; out: game direction the face must point to."""
        m = self._m(mat)
        P = [V(*p) for p in pts]
        o = V(*out)
        # polygon normal (Newell)
        nx = ny = nz = 0.0
        for i in range(len(P)):
            p, q = P[i], P[(i + 1) % len(P)]
            nx += (p[1] - q[1]) * (p[2] + q[2]); ny += (p[2] - q[2]) * (p[0] + q[0]); nz += (p[0] - q[0]) * (p[1] + q[1])
        if nx * o[0] + ny * o[1] + nz * o[2] < 0:
            P = P[::-1]
        i0 = len(m['v']); m['v'].extend(P); m['f'].append(tuple(range(i0, i0 + len(P))))

    def quad(self, mat, p0, p1, p2, p3, out):
        self.face(mat, [p0, p1, p2, p3], out)

    def box_pts(self, mat, c, faces='all'):
        """c: 8 game points: bottom ring 0-3, top ring 4-7 (same order). faces subset of 'b,t,0,1,2,3' (side i = ring edge i->i+1)."""
        cx = sum(p[0] for p in c) / 8; cy = sum(p[1] for p in c) / 8; cz = sum(p[2] for p in c) / 8
        ctr = (cx, cy, cz)
        sel = set('bt0123') if faces == 'all' else set(faces.replace(',', ''))
        def outd(idx):
            fx = sum(c[i][0] for i in idx) / len(idx); fy = sum(c[i][1] for i in idx) / len(idx); fz = sum(c[i][2] for i in idx) / len(idx)
            return (fx - cx, fy - cy, fz - cz)
        if 'b' in sel: self.face(mat, [c[0], c[1], c[2], c[3]], (0, -1, 0))
        if 't' in sel: self.face(mat, [c[4], c[5], c[6], c[7]], (0, 1, 0))
        for i in range(4):
            if str(i) in sel:
                j = (i + 1) % 4
                idx = [i, j, j + 4, i + 4]
                self.face(mat, [c[k] for k in idx], outd(idx))
        return ctr

    def ebox(self, mat, e, t0, t1, o0, o1, y0, y1, faces='all'):
        """Box aligned to edge e. Side names: 0 = inner (o0), 1 = end t1, 2 = outer (o1), 3 = end t0."""
        r = [(t0, o0), (t1, o0), (t1, o1), (t0, o1)]
        c = [e.P(t, o, y0) for t, o in r] + [e.P(t, o, y1) for t, o in r]
        self.box_pts(mat, c, faces)

    def prism(self, mat, ring, y0, y1, faces='all'):
        """Vertical prism over a 4-point ring [(x,z)...]."""
        c = [(p[0], y0, p[1]) for p in ring] + [(p[0], y1, p[1]) for p in ring]
        self.box_pts(mat, c, faces)

    def gbox(self, mat, x, z, w, d, y0, y1, rot=0.0):
        ca, sa = math.cos(rot), math.sin(rot)
        ring = [(x + ca * u - sa * v, z + sa * u + ca * v) for u, v in [(-w / 2, -d / 2), (w / 2, -d / 2), (w / 2, d / 2), (-w / 2, d / 2)]]
        self.prism(mat, ring, y0, y1)

    def seg(self, mat, p, q, w, h, faces='all'):
        """Square bar from game point p to q (any direction), cross-section w x h."""
        d = _sub(q, p); L = math.sqrt(_dot(d, d)) or 1e-6
        d = (d[0] / L, d[1] / L, d[2] / L)
        up = (0, 1, 0) if abs(d[1]) < 0.95 else (1, 0, 0)
        s = _cross(d, up); sl = math.sqrt(_dot(s, s)); s = (s[0] / sl, s[1] / sl, s[2] / sl)
        u = _cross(s, d)
        def off(base, a, b): return (base[0] + s[0] * a + u[0] * b, base[1] + s[1] * a + u[1] * b, base[2] + s[2] * a + u[2] * b)
        r = [(-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2)]
        c = [off(p, a, b) for a, b in r] + [off(q, a, b) for a, b in r]
        # treat p-ring as 'bottom' and q-ring as 'top'; outward directions computed from the centroid anyway
        m = self
        cx = [sum(k[i] for k in c) / 8 for i in range(3)]
        for i in range(4):
            j = (i + 1) % 4; idx = [i, j, j + 4, i + 4]
            fc = [sum(c[k][x] for k in idx) / 4 for x in range(3)]
            m.face(mat, [c[k] for k in idx], (fc[0] - cx[0], fc[1] - cx[1], fc[2] - cx[2]))
        if faces == 'all':
            m.face(mat, c[0:4], (-d[0], -d[1], -d[2])); m.face(mat, c[4:8], d)

    def sweep(self, mat, e, t0, t1, prof, caps=(True, True)):
        """Extrude a closed (o, y) profile polygon along edge e from t0 to t1."""
        # orientation of the profile: signed area in (o, y)
        A = sum(prof[i][0] * prof[(i + 1) % len(prof)][1] - prof[(i + 1) % len(prof)][0] * prof[i][1] for i in range(len(prof)))
        ccw = A > 0
        for i in range(len(prof)):
            (o0, y0), (o1, y1) = prof[i], prof[(i + 1) % len(prof)]
            if abs(o1 - o0) < 1e-9 and abs(y1 - y0) < 1e-9: continue
            do, dy = (y1 - y0, -(o1 - o0)) if ccw else (-(y1 - y0), o1 - o0)
            self.quad(mat, e.P(t0, o0, y0), e.P(t1, o0, y0), e.P(t1, o1, y1), e.P(t0, o1, y1), e.dirv(0, do, dy))
        if caps[0]: self.face(mat, [e.P(t0, o, y) for o, y in prof], e.dirv(-1, 0, 0))
        if caps[1]: self.face(mat, [e.P(t1, o, y) for o, y in prof], e.dirv(1, 0, 0))

    def cyl(self, mat, x, z, r, y0, y1, seg=12, caps=True):
        pts = [(x + r * math.cos(2 * math.pi * k / seg), z + r * math.sin(2 * math.pi * k / seg)) for k in range(seg)]
        for k in range(seg):
            a, b = pts[k], pts[(k + 1) % seg]
            mx, mz = (a[0] + b[0]) / 2 - x, (a[1] + b[1]) / 2 - z
            self.quad(mat, (a[0], y0, a[1]), (b[0], y0, b[1]), (b[0], y1, b[1]), (a[0], y1, a[1]), (mx, 0, mz))
        if caps:
            self.face(mat, [(p[0], y1, p[1]) for p in pts], (0, 1, 0))

    def tris(self):
        return sum(sum(len(f) - 2 for f in m['f']) for m in self.mats.values())

    def write(self, collection, materials, prefix):
        objs = []
        for name, m in self.mats.items():
            if not m['f']: continue
            me = bpy.data.meshes.new(f'{prefix}_{name}')
            me.from_pydata(m['v'], [], m['f'])
            me.validate(); me.update()
            # planar UVs in metres / 3 (a UV map on every mesh: three needs TEXCOORD_0)
            uv = me.uv_layers.new(name='UVMap')
            for poly in me.polygons:
                nrm = poly.normal
                ax = max(range(3), key=lambda k: abs(nrm[k]))
                for li in poly.loop_indices:
                    co = me.vertices[me.loops[li].vertex_index].co
                    a, b = ((co.x, co.y) if ax == 2 else (co.y, co.z) if ax == 0 else (co.x, co.z))
                    uv.data[li].uv = (a / 3.0, b / 3.0)
            me.materials.append(materials[name])
            ob = bpy.data.objects.new(f'{prefix}_{name}', me)
            ob['gen'] = 1
            collection.objects.link(ob)
            objs.append(ob)
        return objs


def material(name, color, rough=0.85, metal=0.0, alpha=1.0, emit=None, emit_strength=0.0, double=False, props=None):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    bsdf = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    h = color.lstrip('#')
    srgb = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    lin = [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in srgb]
    bsdf.inputs['Base Color'].default_value = (*lin, 1.0)
    bsdf.inputs['Roughness'].default_value = rough
    bsdf.inputs['Metallic'].default_value = metal
    bsdf.inputs['Alpha'].default_value = alpha
    if emit:
        e = emit.lstrip('#'); el = [int(e[i:i + 2], 16) / 255 for i in (0, 2, 4)]
        bsdf.inputs['Emission Color'].default_value = (*el, 1.0)
        bsdf.inputs['Emission Strength'].default_value = emit_strength
    if alpha < 1.0:
        try: m.surface_render_method = 'BLENDED'
        except Exception: pass
        try: m.blend_method = 'BLEND'
        except Exception: pass
    m.use_backface_culling = not double
    m.diffuse_color = (*lin, alpha)
    for k, v in (props or {}).items(): m[k] = v
    return m


def point_in_poly(x, z, poly):
    ins = False
    j = len(poly) - 1
    for i in range(len(poly)):
        xi, zi = poly[i]; xj, zj = poly[j]
        if (zi > z) != (zj > z) and x < (xj - xi) * (z - zi) / (zj - zi + 1e-12) + xi:
            ins = not ins
        j = i
    return ins
