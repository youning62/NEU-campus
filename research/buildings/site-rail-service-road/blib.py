"""Tiny headless-bpy geometry kit shared by build_service_road.py and build_footbridge.py.
Geometry is authored in a LOCAL corridor frame (a, y, n): a = along the rail corridor (grows NE), n = across it (grows SE),
y = up, metres. Game coords: x = (n + a)/sqrt2, z = (n - a)/sqrt2 (x east, z south). Blender: X = x, Y = -z, Z = y.
The (a, n) -> (x, z) map is a pure rotation, so winding / outward normals are preserved."""
import bpy, math, os

S2 = math.sqrt(2.0)


def to_local(x, z):
    return ((x - z) / S2, (x + z) / S2)


def to_game(a, n):
    return ((n + a) / S2, (n - a) / S2)


def srgb2lin(c):
    c = c / 255.0
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def hexcol(h, a=1.0):
    h = h.lstrip('#')
    return (srgb2lin(int(h[0:2], 16)), srgb2lin(int(h[2:4], 16)), srgb2lin(int(h[4:6], 16)), a)


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


class Acc:
    """Per-material triangle soup accumulator (local frame), flushed into one Blender object per material."""

    def __init__(self):
        self.m = {}

    def _get(self, key):
        if key not in self.m:
            self.m[key] = {'v': [], 'f': [], 'uv': [], 'col': []}
        return self.m[key]

    def poly(self, key, pts, uvs=None, col=(1, 1, 1, 1), hint=None):
        """pts: list of (a, y, n). hint: desired normal (a, y, n); the face is flipped if it points away."""
        if hint is not None and len(pts) >= 3:
            p0, p1, p2 = pts[0], pts[1], pts[2]
            # Newell normal (robust for quads)
            nx = ny = nz = 0.0
            for i in range(len(pts)):
                c, d = pts[i], pts[(i + 1) % len(pts)]
                nx += (c[1] - d[1]) * (c[2] + d[2]); ny += (c[2] - d[2]) * (c[0] + d[0]); nz += (c[0] - d[0]) * (c[1] + d[1])
            if nx * hint[0] + ny * hint[1] + nz * hint[2] < 0:
                pts = list(reversed(pts)); uvs = list(reversed(uvs)) if uvs else None
        g = self._get(key)
        base = len(g['v'])
        for i, p in enumerate(pts):
            g['v'].append(p)
            g['uv'].append(uvs[i] if uvs else (0.0, 0.0))
            g['col'].append(col)
        g['f'].append(list(range(base, base + len(pts))))

    # axis-aligned box in the local frame
    def box(self, key, a0, a1, y0, y1, n0, n1, col=(1, 1, 1, 1), tile=None, skip=()):
        A = (min(a0, a1), max(a0, a1)); N = (min(n0, n1), max(n0, n1)); Y = (min(y0, y1), max(y0, y1))
        self.hexa(key, [(A[0], Y[0], N[0]), (A[1], Y[0], N[0]), (A[1], Y[0], N[1]), (A[0], Y[0], N[1]),
                        (A[0], Y[1], N[0]), (A[1], Y[1], N[0]), (A[1], Y[1], N[1]), (A[0], Y[1], N[1])], col, tile, skip)

    def hexa(self, key, c, col=(1, 1, 1, 1), tile=None, skip=()):
        """c: 8 corners, bottom 0-3 then top 4-7 (same order). Faces get metric UVs / tile (tw, th) if tile."""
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
                uvs = self._metric_uv(pts, tile, vertical=name not in ('top', 'bottom'))
            self.poly(key, pts, uvs, col, hint)

    @staticmethod
    def _metric_uv(pts, tile, vertical=True):
        tw, th = tile
        if vertical:
            p0 = pts[0]; p1 = pts[1]
            L = math.hypot(p1[0] - p0[0], p1[2] - p0[2]) or 1.0
            dx, dz = (p1[0] - p0[0]) / L, (p1[2] - p0[2]) / L
            return [(((p[0] - p0[0]) * dx + (p[2] - p0[2]) * dz) / tw, p[1] / th) for p in pts]
        return [(p[0] / tw, p[2] / th) for p in pts]

    def wall_strip(self, key, pl, y0f, y1f, out_sign, col=(1, 1, 1, 1), tile=None, u0=0.0):
        """Vertical surface along polyline pl [(a,n)...]; y0f/y1f: numbers or f(a,n,s) of along-distance s.
        out_sign: +1 -> outward is the right-hand side walking along pl (seen from above, right of (da,dn) is (-dn,da)).
        Returns the along length."""
        f0 = y0f if callable(y0f) else (lambda a, n, s: y0f)
        f1 = y1f if callable(y1f) else (lambda a, n, s: y1f)
        s = u0
        for i in range(len(pl) - 1):
            (a0, n0), (a1, n1) = pl[i], pl[i + 1]
            L = math.hypot(a1 - a0, n1 - n0)
            if L < 1e-6:
                continue
            da, dn = (a1 - a0) / L, (n1 - n0) / L
            hint = (-dn * out_sign, 0, da * out_sign)
            yb0, yt0, yb1, yt1 = f0(a0, n0, s), f1(a0, n0, s), f0(a1, n1, s + L), f1(a1, n1, s + L)
            pts = [(a0, yb0, n0), (a1, yb1, n1), (a1, yt1, n1), (a0, yt0, n0)]
            uvs = [(s / tile[0], yb0 / tile[1]), ((s + L) / tile[0], yb1 / tile[1]), ((s + L) / tile[0], yt1 / tile[1]), (s / tile[0], yt0 / tile[1])] if tile else None
            self.poly(key, pts, uvs, col, hint)
            s += L
        return s

    def flat(self, key, poly2, y, col=(1, 1, 1, 1), tile=None, up=True):
        pts = [(a, y, n) for a, n in poly2]
        uvs = [(a / tile[0], n / tile[1]) for a, n in poly2] if tile else None
        self.poly(key, pts, uvs, col, (0, 1 if up else -1, 0))

    def prism(self, key, poly2, y0, y1, col=(1, 1, 1, 1), tile=None, top=True, bottom=False):
        # orientation-independent: compute centroid hint per side
        ca = sum(p[0] for p in poly2) / len(poly2); cn = sum(p[1] for p in poly2) / len(poly2)
        s = 0.0
        for i in range(len(poly2)):
            (a0, n0), (a1, n1) = poly2[i], poly2[(i + 1) % len(poly2)]
            L = math.hypot(a1 - a0, n1 - n0)
            if L < 1e-6:
                continue
            ma, mn = (a0 + a1) / 2 - ca, (n0 + n1) / 2 - cn
            da, dn = (a1 - a0) / L, (n1 - n0) / L
            nr = (dn, -da)  # right normal
            if nr[0] * ma + nr[1] * mn < 0:
                nr = (-nr[0], -nr[1])
            pts = [(a0, y0, n0), (a1, y0, n1), (a1, y1, n1), (a0, y1, n0)]
            uvs = [(s / tile[0], y0 / tile[1]), ((s + L) / tile[0], y0 / tile[1]), ((s + L) / tile[0], y1 / tile[1]), (s / tile[0], y1 / tile[1])] if tile else None
            self.poly(key, pts, uvs, col, (nr[0], 0, nr[1]))
            s += L
        if top:
            self.flat(key, poly2, y1, col, tile, True)
        if bottom:
            self.flat(key, poly2, y0, col, tile, False)

    def cyl(self, key, a, n, y0, y1, r, col=(1, 1, 1, 1), seg=6, cap=True):
        ring = [(a + r * math.cos(2 * math.pi * k / seg), n + r * math.sin(2 * math.pi * k / seg)) for k in range(seg)]
        self.prism(key, ring, y0, y1, col, None, top=cap)

    def beam(self, key, p, q, w, h, col=(1, 1, 1, 1)):
        """Rectangular bar between local points p, q (a, y, n); w horizontal width, h vertical depth."""
        da, dy, dn = q[0] - p[0], q[1] - p[1], q[2] - p[2]
        L = math.sqrt(da * da + dy * dy + dn * dn)
        if L < 1e-6:
            return
        t = (da / L, dy / L, dn / L)
        up = (0, 1, 0) if abs(t[1]) < 0.95 else (1, 0, 0)
        # side = t x up, up2 = side x t
        sx = t[1] * up[2] - t[2] * up[1]; sy = t[2] * up[0] - t[0] * up[2]; sz = t[0] * up[1] - t[1] * up[0]
        sl = math.sqrt(sx * sx + sy * sy + sz * sz); sx, sy, sz = sx / sl, sy / sl, sz / sl
        ux = sy * t[2] - sz * t[1]; uy = sz * t[0] - sx * t[2]; uz = sx * t[1] - sy * t[0]
        c = []
        for (P, s1, s2) in [(p, -1, -1), (q, -1, -1), (q, 1, -1), (p, 1, -1), (p, -1, 1), (q, -1, 1), (q, 1, 1), (p, 1, 1)]:
            c.append((P[0] + sx * s1 * w / 2 + ux * s2 * h / 2, P[1] + sy * s1 * w / 2 + uy * s2 * h / 2, P[2] + sz * s1 * w / 2 + uz * s2 * h / 2))
        self.hexa(key, c, col)

    def flush(self, mats, prefix):
        objs = []
        for key, g in self.m.items():
            if not g['f']:
                continue
            me = bpy.data.meshes.new(f'{prefix}_{key}')
            verts = [(a_n_y[0], a_n_y[1], a_n_y[2]) for a_n_y in g['v']]
            gv = []
            for (a, y, n) in verts:
                x, z = to_game(a, n)
                gv.append((x, -z, y))
            me.from_pydata(gv, [], g['f'])
            uvl = me.uv_layers.new(name='UVMap')
            ca = me.color_attributes.new(name='Col', type='FLOAT_COLOR', domain='CORNER')
            li = 0
            for poly in me.polygons:
                for k, loop in enumerate(poly.loop_indices):
                    vi = me.loops[loop].vertex_index
                    uvl.data[loop].uv = g['uv'][vi]
                    ca.data[loop].color = g['col'][vi]
            me.validate(); me.update()
            ob = bpy.data.objects.new(f'{prefix}_{key}', me)
            bpy.context.scene.collection.objects.link(ob)
            ob.data.materials.append(mats[key])
            objs.append(ob)
        return objs


def mat_vcol(name, rough=0.8, metal=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; b = nt.nodes['Principled BSDF']
    vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Col'
    nt.links.new(vc.outputs['Color'], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    m.use_backface_culling = True
    return m


def mat_tex(name, path, rough=0.85, metal=0.0, alpha_mask=False, base=None, emissive=None):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; b = nt.nodes['Principled BSDF']
    img = bpy.data.images.load(os.path.abspath(path)); img.pack()
    tx = nt.nodes.new('ShaderNodeTexImage'); tx.image = img
    nt.links.new(tx.outputs['Color'], b.inputs['Base Color'])
    if alpha_mask:
        rnd = nt.nodes.new('ShaderNodeMath'); rnd.operation = 'ROUND'
        nt.links.new(tx.outputs['Alpha'], rnd.inputs[0]); nt.links.new(rnd.outputs[0], b.inputs['Alpha'])
        try:
            m.surface_render_method = 'DITHERED'
        except Exception:
            pass
        m.use_backface_culling = False
    else:
        m.use_backface_culling = True
    b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    return m


def mat_plain(name, col, rough=0.5, metal=0.0, emit=None, emit_strength=1.0, alpha=None):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = col
    b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if emit is not None:
        b.inputs['Emission Color'].default_value = emit; b.inputs['Emission Strength'].default_value = emit_strength
    m.use_backface_culling = alpha is None
    if alpha is not None:
        b.inputs['Alpha'].default_value = alpha
        try:
            m.surface_render_method = 'BLENDED'
        except Exception:
            pass
    return m


def save(path):
    os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(path), compress=True)


# ---------------------------------------------------------------- polyline helpers (local frame, 2D)
def interp_n(pl, a):
    """n at along-coordinate a on a polyline (sorted by a) [(a, n)]."""
    if a <= pl[0][0]:
        return pl[0][1]
    for i in range(len(pl) - 1):
        if pl[i][0] <= a <= pl[i + 1][0]:
            t = (a - pl[i][0]) / ((pl[i + 1][0] - pl[i][0]) or 1)
            return pl[i][1] + (pl[i + 1][1] - pl[i][1]) * t
    return pl[-1][1]


def frange(a0, a1, step):
    n = max(1, int(math.ceil((a1 - a0) / step)))
    return [a0 + (a1 - a0) * k / n for k in range(n + 1)]


def G(p):
    """local (a, n) -> game [x, z] rounded"""
    x, z = to_game(p[0], p[1])
    return [round(x, 3), round(z, 3)]
