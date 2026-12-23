"""fkit: tiny geometry kit for headless-Blender facade scripts (International Village, Davenport A/B).

Everything is authored in GAME coordinates (metres, x east, y up, z south) and converted to Blender (X east, Y north,
Z up) only when the mesh objects are written: (x, y, z)_game -> (x, -z, y)_blender (a proper rotation, so face
winding is kept). Faces are oriented automatically: every quad/polygon is given the normal it must face and is
flipped if its winding disagrees.

Geometry is collected per material and written as ONE object per material (one draw call each in three.js).

Facade frame: Frame(a, b) for a wall run from a to b (seen from outside, a is the left end). u = metres along the
wall from a, y = height, w = metres outward (negative = into the wall).
"""
import math
import bpy

V3 = tuple


def _sub(a, b): return (a[0] - b[0], a[1] - b[1], a[2] - b[2])
def _dot(a, b): return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]


def _newell(pts):
    nx = ny = nz = 0.0
    n = len(pts)
    for i in range(n):
        a, b = pts[i], pts[(i + 1) % n]
        nx += (a[1] - b[1]) * (a[2] + b[2]); ny += (a[2] - b[2]) * (a[0] + b[0]); nz += (a[0] - b[0]) * (a[1] + b[1])
    return (nx, ny, nz)


def ring_area(p):
    return sum(p[i][0] * p[(i + 1) % len(p)][1] - p[(i + 1) % len(p)][0] * p[i][1] for i in range(len(p))) / 2


def ring_out(p):
    """ring oriented so that the outward normal of edge a->b is (-tz, tx) (x east, z south)."""
    return p[::-1] if ring_area(p) > 0 else list(p)


def pip(x, z, p):
    c = False
    for i in range(len(p)):
        a, b = p[i], p[i - 1]
        if (a[1] > z) != (b[1] > z) and x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]:
            c = not c
    return c


class Frame:
    def __init__(self, a, b):
        self.a, self.b = a, b
        dx, dz = b[0] - a[0], b[1] - a[1]
        self.L = math.hypot(dx, dz)
        self.tx, self.tz = dx / self.L, dz / self.L
        self.nx, self.nz = -self.tz, self.tx
        self.N = (self.nx, 0.0, self.nz)
        self.T = (self.tx, 0.0, self.tz)
        self.az = (math.degrees(math.atan2(self.nx, -self.nz)) + 360) % 360

    def P(self, u, y, w=0.0):
        return (self.a[0] + self.tx * u + self.nx * w, y, self.a[1] + self.tz * u + self.nz * w)

    def sub(self, u0, u1):
        return Frame((self.a[0] + self.tx * u0, self.a[1] + self.tz * u0), (self.a[0] + self.tx * u1, self.a[1] + self.tz * u1))


def edges(poly, min_len=0.3):
    P = ring_out(poly)
    out = []
    for i in range(len(P)):
        a, b = P[i], P[(i + 1) % len(P)]
        if math.hypot(b[0] - a[0], b[1] - a[1]) >= min_len:
            out.append(Frame(tuple(a), tuple(b)))
    return out


class Kit:
    def __init__(self):
        self.buf = {}      # mat name -> [verts, faces]
        self.mats = {}
        self.tris = 0

    # ------------------------------------------------------------------ materials
    def mat(self, name, hexcol, rough=0.8, metal=0.0, props=None, alpha=1.0):
        m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
        m.use_nodes = True
        nt = m.node_tree
        b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
        c = [int(hexcol[i:i + 2], 16) / 255 for i in (1, 3, 5)]
        lin = [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c]
        b.inputs['Base Color'].default_value = (*lin, 1.0)
        b.inputs['Roughness'].default_value = rough
        b.inputs['Metallic'].default_value = metal
        b.inputs['Alpha'].default_value = alpha
        m.diffuse_color = (*lin, 1.0)
        for k in list(m.keys()):
            del m[k]
        for k, v in (props or {}).items():
            m[k] = v
        self.mats[name] = m
        return name

    # ------------------------------------------------------------------ primitives
    def poly(self, mat, pts, n=None):
        if n is not None:
            nn = _newell(pts)
            if _dot(nn, n) < 0:
                pts = pts[::-1]
        B = self.buf.setdefault(mat, [[], []])
        i0 = len(B[0])
        B[0].extend(pts)
        B[1].append(tuple(range(i0, i0 + len(pts))))
        self.tris += len(pts) - 2

    def quad(self, mat, F, u0, u1, y0, y1, w=0.0, n=None):
        """facade-plane rectangle facing F.N (or n)."""
        self.poly(mat, [F.P(u0, y0, w), F.P(u1, y0, w), F.P(u1, y1, w), F.P(u0, y1, w)], n or F.N)

    def box(self, mat, F, u0, u1, y0, y1, w0, w1, faces='nlrudb'):
        """box in frame F: u0..u1 along, y0..y1 up, w0..w1 outward. faces: n front, b back, l/r ends, u top, d bottom."""
        P = F.P
        T, N = F.T, F.N
        if 'n' in faces: self.poly(mat, [P(u0, y0, w1), P(u1, y0, w1), P(u1, y1, w1), P(u0, y1, w1)], N)
        if 'b' in faces: self.poly(mat, [P(u0, y0, w0), P(u1, y0, w0), P(u1, y1, w0), P(u0, y1, w0)], (-N[0], 0, -N[2]))
        if 'l' in faces: self.poly(mat, [P(u0, y0, w0), P(u0, y0, w1), P(u0, y1, w1), P(u0, y1, w0)], (-T[0], 0, -T[2]))
        if 'r' in faces: self.poly(mat, [P(u1, y0, w0), P(u1, y0, w1), P(u1, y1, w1), P(u1, y1, w0)], T)
        if 'u' in faces: self.poly(mat, [P(u0, y1, w0), P(u1, y1, w0), P(u1, y1, w1), P(u0, y1, w1)], (0, 1, 0))
        if 'd' in faces: self.poly(mat, [P(u0, y0, w0), P(u1, y0, w0), P(u1, y0, w1), P(u0, y0, w1)], (0, -1, 0))

    def flat(self, mat, ring, y, up=True):
        pts = [(p[0], y, p[1]) for p in ring]
        self.poly(mat, pts, (0, 1 if up else -1, 0))

    def prism(self, mat, ring, y0, y1, top=True, sides=True):
        if top: self.flat(mat, ring, y1)
        if sides:
            for F in edges(ring, 0.01):
                self.quad(mat, F, 0, F.L, y0, y1)

    def cyl(self, mat, x, z, r, y0, y1, seg=10, top=False):
        pts = [(x + r * math.cos(2 * math.pi * k / seg), z + r * math.sin(2 * math.pi * k / seg)) for k in range(seg)]
        for k in range(seg):
            a, b = pts[k], pts[(k + 1) % seg]
            mx, mz = (a[0] + b[0]) / 2 - x, (a[1] + b[1]) / 2 - z
            self.poly(mat, [(a[0], y0, a[1]), (b[0], y0, b[1]), (b[0], y1, b[1]), (a[0], y1, a[1])], (mx, 0, mz))
        if top: self.flat(mat, pts, y1)

    # ------------------------------------------------------------------ walls with openings
    def wall(self, mat, F, u0, u1, y0, y1, holes=(), w=0.0):
        """wall plane u0..u1 x y0..y1 at offset w with rectangular holes [(hu0, hu1, hy0, hy1), ...] (clipped).
        Emitted as horizontal strips; inside a strip the solid gaps between holes become one quad each."""
        if u1 - u0 < 1e-3 or y1 - y0 < 1e-3:
            return
        hs = []
        for (a, b, c, d) in holes:
            a, b, c, d = max(a, u0), min(b, u1), max(c, y0), min(d, y1)
            if b - a > 1e-3 and d - c > 1e-3:
                hs.append((a, b, c, d))
        ys = sorted(set([y0, y1] + [h[2] for h in hs] + [h[3] for h in hs]))
        prev = None
        strips = []
        for ya, yb in zip(ys, ys[1:]):
            if yb - ya < 1e-4:
                continue
            act = sorted((h[0], h[1]) for h in hs if h[2] <= ya + 1e-6 and h[3] >= yb - 1e-6)
            gaps, cur = [], u0
            for a, b in act:
                if a > cur + 1e-4: gaps.append((cur, a))
                cur = max(cur, b)
            if u1 > cur + 1e-4: gaps.append((cur, u1))
            key = tuple(gaps)
            if prev is not None and prev[0] == key:      # merge identical consecutive strips
                prev[2] = yb
            else:
                prev = [key, ya, yb]
                strips.append(prev)
        for gaps, ya, yb in strips:
            for a, b in gaps:
                self.quad(mat, F, a, b, ya, yb, w)

    def opening(self, F, u0, u1, y0, y1, depth, reveal, glass, frame=None, fw=0.05, mull_u=(), mull_y=(), mw=0.05,
                sill=None, sill_d=0.06, head=None, w=0.0, glass_w=None):
        """recessed opening: 4 reveal faces (material `reveal`), glass at -depth, a flat frame ring + mullions just in
        front of the glass, optional projecting sill (material `sill`) and head band."""
        P = F.P
        wb = w - depth
        T, N = F.T, F.N
        # jambs / head / sill reveal
        self.poly(reveal, [P(u0, y0, w), P(u0, y0, wb), P(u0, y1, wb), P(u0, y1, w)], T)
        self.poly(reveal, [P(u1, y0, w), P(u1, y0, wb), P(u1, y1, wb), P(u1, y1, w)], (-T[0], 0, -T[2]))
        self.poly(reveal, [P(u0, y1, w), P(u1, y1, w), P(u1, y1, wb), P(u0, y1, wb)], (0, -1, 0))
        self.poly(reveal, [P(u0, y0, w), P(u1, y0, w), P(u1, y0, wb), P(u0, y0, wb)], (0, 1, 0))
        self.quad(glass, F, u0, u1, y0, y1, wb if glass_w is None else glass_w)
        if frame:
            wf = wb + 0.03
            self.wall(frame, F, u0, u1, y0, y1, [(u0 + fw, u1 - fw, y0 + fw, y1 - fw)], wf)
            for mu in mull_u:
                self.quad(frame, F, mu - mw / 2, mu + mw / 2, y0 + fw, y1 - fw, wf)
            for my in mull_y:
                for a, b in _split(u0 + fw, u1 - fw, [(mu - mw / 2, mu + mw / 2) for mu in mull_u]):
                    self.quad(frame, F, a, b, my - mw / 2, my + mw / 2, wf)
        if sill:
            self.box(sill, F, u0 - 0.04, u1 + 0.04, y0 - 0.05, y0, w - 0.02, w + sill_d, 'nlru')
        if head:
            self.box(head, F, u0 - 0.04, u1 + 0.04, y1, y1 + 0.12, w - 0.02, w + 0.03, 'nd')

    # ------------------------------------------------------------------ output
    def write(self, collection, prefix, smooth=False):
        objs = []
        for mat, (V, Fc) in self.buf.items():
            if not Fc:
                continue
            me = bpy.data.meshes.new(prefix + mat)
            me.from_pydata([(x, -z, y) for (x, y, z) in V], [], Fc)
            me.validate(clean_customdata=False)
            me.materials.append(self.mats.get(mat) or bpy.data.materials[mat])
            uv = me.uv_layers.new(name='UVMap')
            # box-projected metre UVs (keeps TEXCOORD_0 on every mesh; tiling maps can be added in phase 2)
            for poly in me.polygons:
                nrm = poly.normal
                for li in poly.loop_indices:
                    co = me.vertices[me.loops[li].vertex_index].co
                    if abs(nrm.z) > 0.7: uv.data[li].uv = (co.x, co.y)
                    elif abs(nrm.x) > abs(nrm.y): uv.data[li].uv = (co.y, co.z)
                    else: uv.data[li].uv = (co.x, co.z)
            ob = bpy.data.objects.new(prefix + mat, me)
            collection.objects.link(ob)
            objs.append(ob)
        return objs


def _split(a, b, cuts):
    out, cur = [], a
    for c0, c1 in sorted(cuts):
        if c0 > cur: out.append((cur, c0))
        cur = max(cur, c1)
    if b > cur: out.append((cur, b))
    return out


class RNG:
    def __init__(self, seed): self.s = seed % 2147483647 or 1
    def __call__(self):
        self.s = (self.s * 16807) % 2147483647
        return self.s / 2147483647
