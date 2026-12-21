"""Small headless-bpy geometry kit in GAME coordinates (x east, y up, z south; Blender = (x, -z, y)).
Triangle/quad soup per material key, flushed into one Blender object per key (1 draw call each)."""
import math

try:
    import bpy
except ImportError:  # plan-only use outside Blender
    bpy = None


def newell(pts):
    nx = ny = nz = 0.0
    for i in range(len(pts)):
        c, d = pts[i], pts[(i + 1) % len(pts)]
        nx += (c[1] - d[1]) * (c[2] + d[2]); ny += (c[2] - d[2]) * (c[0] + d[0]); nz += (c[0] - d[0]) * (c[1] + d[1])
    return nx, ny, nz


class Acc:
    def __init__(self):
        self.m = {}

    def g(self, key):
        if key not in self.m:
            self.m[key] = {'v': [], 'f': [], 'uv': [], 'col': []}
        return self.m[key]

    def poly(self, key, pts, uvs=None, col=(1, 1, 1, 1), hint=None, both=False):
        if len(pts) < 3:
            return
        if hint is not None:
            n = newell(pts)
            if n[0] * hint[0] + n[1] * hint[1] + n[2] * hint[2] < 0:
                pts = list(reversed(pts)); uvs = list(reversed(uvs)) if uvs else None
        G = self.g(key); base = len(G['v'])
        for i, p in enumerate(pts):
            G['v'].append(tuple(p)); G['uv'].append(tuple(uvs[i]) if uvs else (0.0, 0.0)); G['col'].append(col)
        G['f'].append(list(range(base, base + len(pts))))
        if both:
            self.poly(key, list(reversed(pts)), list(reversed(uvs)) if uvs else None, col)

    def quad(self, key, a, b, c, d, uv=None, col=(1, 1, 1, 1), hint=None, both=False):
        self.poly(key, [a, b, c, d], uv, col, hint, both)

    # ------------------------------------------------------------- solids
    def hexa(self, key, c, col=(1, 1, 1, 1), tile=None, skip=()):
        """8 corners: bottom 0-3, top 4-7 (same order)."""
        cen = [sum(p[k] for p in c) / 8.0 for k in range(3)]
        faces = {'bottom': [0, 3, 2, 1], 'top': [4, 5, 6, 7], 's0': [0, 1, 5, 4], 's1': [1, 2, 6, 5], 's2': [2, 3, 7, 6], 's3': [3, 0, 4, 7]}
        for name, idx in faces.items():
            if name in skip:
                continue
            pts = [c[i] for i in idx]
            fc = [sum(p[k] for p in pts) / 4.0 for k in range(3)]
            hint = (fc[0] - cen[0], fc[1] - cen[1], fc[2] - cen[2])
            uvs = None
            if tile:
                if name in ('top', 'bottom'):
                    uvs = [(p[0] / tile[0], p[2] / tile[1]) for p in pts]
                else:
                    p0, p1 = pts[0], pts[1]
                    L = math.hypot(p1[0] - p0[0], p1[2] - p0[2]) or 1.0
                    dx, dz = (p1[0] - p0[0]) / L, (p1[2] - p0[2]) / L
                    uvs = [(((p[0] - p0[0]) * dx + (p[2] - p0[2]) * dz) / tile[0], p[1] / tile[1]) for p in pts]
            self.poly(key, pts, uvs, col, hint)

    def obox(self, key, cx, cz, y0, y1, along, across, ang, col=(1, 1, 1, 1), tile=None, skip=()):
        """oriented box: centre (cx, cz), length `along` in direction ang (rad, atan2(dz, dx)), width `across`."""
        ux, uz = math.cos(ang), math.sin(ang); nx, nz = -uz, ux
        a2, w2 = along / 2, across / 2
        bot = [(cx - ux * a2 - nx * w2, cz - uz * a2 - nz * w2), (cx + ux * a2 - nx * w2, cz + uz * a2 - nz * w2),
               (cx + ux * a2 + nx * w2, cz + uz * a2 + nz * w2), (cx - ux * a2 + nx * w2, cz - uz * a2 + nz * w2)]
        c = [(x, y0, z) for x, z in bot] + [(x, y1, z) for x, z in bot]
        self.hexa(key, c, col, tile, skip)

    def bar(self, key, p, q, w, h=None, col=(1, 1, 1, 1)):
        """square/rect bar between 3D points p, q"""
        h = h or w
        dx, dy, dz = q[0] - p[0], q[1] - p[1], q[2] - p[2]
        L = math.sqrt(dx * dx + dy * dy + dz * dz)
        if L < 1e-6:
            return
        t = (dx / L, dy / L, dz / L)
        up = (0, 1, 0) if abs(t[1]) < 0.95 else (1, 0, 0)
        sx, sy, sz = t[1] * up[2] - t[2] * up[1], t[2] * up[0] - t[0] * up[2], t[0] * up[1] - t[1] * up[0]
        sl = math.sqrt(sx * sx + sy * sy + sz * sz); sx, sy, sz = sx / sl, sy / sl, sz / sl
        ux, uy, uz = sy * t[2] - sz * t[1], sz * t[0] - sx * t[2], sx * t[1] - sy * t[0]
        c = []
        for (P, s1, s2) in [(p, -1, -1), (q, -1, -1), (q, 1, -1), (p, 1, -1), (p, -1, 1), (q, -1, 1), (q, 1, 1), (p, 1, 1)]:
            c.append((P[0] + sx * s1 * w / 2 + ux * s2 * h / 2, P[1] + sy * s1 * w / 2 + uy * s2 * h / 2, P[2] + sz * s1 * w / 2 + uz * s2 * h / 2))
        # reorder to bottom(0-3)/top(4-7) convention is not needed for hints (centroid based)
        self.hexa(key, c, col)

    def cyl(self, key, cx, cz, y0, y1, r, seg=10, col=(1, 1, 1, 1), top=True, tile=None, r1=None, inner=False):
        r1 = r if r1 is None else r1
        ring0 = [(cx + r * math.cos(2 * math.pi * k / seg), cz + r * math.sin(2 * math.pi * k / seg)) for k in range(seg)]
        ring1 = [(cx + r1 * math.cos(2 * math.pi * k / seg), cz + r1 * math.sin(2 * math.pi * k / seg)) for k in range(seg)]
        circ = 2 * math.pi * r
        for k in range(seg):
            j = (k + 1) % seg
            a0, b0, a1, b1 = ring0[k], ring0[j], ring1[k], ring1[j]
            mx, mz = (a0[0] + b0[0]) / 2 - cx, (a0[1] + b0[1]) / 2 - cz
            hint = (-mx, 0, -mz) if inner else (mx, 0, mz)
            uv = None
            if tile:
                u0, u1 = k / seg * circ / tile[0], (k + 1) / seg * circ / tile[0]
                uv = [(u0, y0 / tile[1]), (u1, y0 / tile[1]), (u1, y1 / tile[1]), (u0, y1 / tile[1])]
            self.poly(key, [(a0[0], y0, a0[1]), (b0[0], y0, b0[1]), (b1[0], y1, b1[1]), (a1[0], y1, a1[1])], uv, col, hint)
        if top:
            self.poly(key, [(p[0], y1, p[1]) for p in ring1], [(p[0] / 3, p[1] / 3) for p in ring1], col, (0, 1, 0))

    def ring(self, key, cx, cz, y, r0, r1, seg=24, col=(1, 1, 1, 1), up=True, tile=(2, 2)):
        for k in range(seg):
            t0, t1 = 2 * math.pi * k / seg, 2 * math.pi * (k + 1) / seg
            pts = [(cx + r0 * math.cos(t0), y, cz + r0 * math.sin(t0)), (cx + r1 * math.cos(t0), y, cz + r1 * math.sin(t0)),
                   (cx + r1 * math.cos(t1), y, cz + r1 * math.sin(t1)), (cx + r0 * math.cos(t1), y, cz + r0 * math.sin(t1))]
            self.poly(key, pts, [(p[0] / tile[0], p[2] / tile[1]) for p in pts], col, (0, 1 if up else -1, 0))

    def flat(self, key, poly2, y, col=(1, 1, 1, 1), tile=(2, 2), up=True):
        pts = [(x, y, z) for x, z in poly2]
        self.poly(key, pts, [(x / tile[0], z / tile[1]) for x, z in poly2], col, (0, 1 if up else -1, 0))

    def flush(self, mats, prefix, smooth=()):
        objs = []
        for key, G in self.m.items():
            if not G['f']:
                continue
            me = bpy.data.meshes.new(f'{prefix}_{key}')
            me.from_pydata([(x, -z, y) for (x, y, z) in G['v']], [], G['f'])
            uvl = me.uv_layers.new(name='UVMap')
            ca = me.color_attributes.new(name='Col', type='FLOAT_COLOR', domain='CORNER')
            for poly in me.polygons:
                for loop in poly.loop_indices:
                    vi = me.loops[loop].vertex_index
                    uvl.data[loop].uv = G['uv'][vi]
                    ca.data[loop].color = G['col'][vi]
            me.validate(); me.update()
            if key in smooth:
                for p in me.polygons:
                    p.use_smooth = True
            ob = bpy.data.objects.new(f'{prefix}_{key}', me)
            bpy.context.scene.collection.objects.link(ob)
            ob.data.materials.append(mats[key])
            objs.append(ob)
        return objs


# ------------------------------------------------------------- 2D helpers
def pip(x, z, poly):
    c = False; n = len(poly); j = n - 1
    for i in range(n):
        xi, zi = poly[i]; xj, zj = poly[j]
        if (zi > z) != (zj > z) and x < (xj - xi) * (z - zi) / ((zj - zi) or 1e-12) + xi:
            c = not c
        j = i
    return c


def seg_dist(x, z, a, b):
    ex, ez = b[0] - a[0], b[1] - a[1]
    L2 = ex * ex + ez * ez or 1e-12
    t = max(0.0, min(1.0, ((x - a[0]) * ex + (z - a[1]) * ez) / L2))
    px, pz = a[0] + ex * t, a[1] + ez * t
    return math.hypot(x - px, z - pz), t


def poly_dist(x, z, poly, closed=True):
    best = 1e9
    n = len(poly)
    for i in range(n if closed else n - 1):
        d, _ = seg_dist(x, z, poly[i], poly[(i + 1) % n])
        best = min(best, d)
    return best


def srgb2lin(c):
    c = c / 255.0
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def hexcol(h, a=1.0):
    h = h.lstrip('#')
    return (srgb2lin(int(h[0:2], 16)), srgb2lin(int(h[2:4], 16)), srgb2lin(int(h[4:6], 16)), a)
