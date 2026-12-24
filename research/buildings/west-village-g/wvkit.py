"""wvkit: tiny headless-bpy facade kit shared by the West Village G / H / garage facade scripts (facades.py).

Everything is real geometry: walls are cut around every opening, openings are recessed with reveals, and the windows
get frames, mullions, transoms, sills and glass as separate faces. No photo textures. Faces are collected per material
and emitted as ONE object per material, so draw calls = number of materials.

Coordinates: game metres (x east, z south, y up). Blender: X = x, Y = -z, Z = y (the glTF exporter converts back).
A facade frame F(a, b, out) runs from footprint point a to b (a = left end seen from outside); local (u, y, v):
u along a->b, y up, v outward (v < 0 = into the building)."""
import bpy, math, random


ZONE_B_Y = 8.0      # detail by height: window sills below 8 m = zone A (full detail)
ZONE_C_Y = 11.5     # floor 3 (8-11.5 m) = zone B; above = zone C (inset panels)


def srgb2lin(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


def material(name, hexcol, rough=0.8, metal=0.0, emit=None, emit_strength=0.0):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    bsdf.inputs['Base Color'].default_value = (*srgb2lin(hexcol), 1)
    bsdf.inputs['Roughness'].default_value = rough
    bsdf.inputs['Metallic'].default_value = metal
    if emit:
        bsdf.inputs['Emission Color'].default_value = (*srgb2lin(emit), 1)
        bsdf.inputs['Emission Strength'].default_value = emit_strength
    m.diffuse_color = (*srgb2lin(hexcol), 1)
    return m


def course_texture(mat, base_hex, tile=2.4, course=0.6, joint=1.5, px=256, joint_dark=0.8, half_dark=0.94, seed=3):
    """small tiling PROCEDURAL map (not a photo): ashlar courses `course` m high with vertical joints every `joint` m
    (half-bond), fine dark joints and a faint two-tone half course. Tile = `tile` m square; UVs are divided by `tile`."""
    import numpy as np
    rng = np.random.default_rng(seed)
    base = np.array([int(base_hex[i:i + 2], 16) for i in (1, 3, 5)], float) / 255
    img = np.ones((px, px, 3)) * base
    ppm = px / tile
    rows = int(round(tile / course))
    for r in range(rows):
        y0, y1 = int(r * course * ppm), int((r + 1) * course * ppm)
        off = (r % 2) * joint / 2
        k = 0
        x = -off
        while x < tile:
            a, b = int(max(0, x) * ppm), int(min(tile, x + joint) * ppm)
            img[y0:y1, a:b] *= 0.985 + rng.random() * 0.03
            if x >= 0:
                img[y0:y1, a:a + 2] *= joint_dark
            x += joint; k += 1
        img[y0 + (y1 - y0) // 2:y1] *= half_dark
        img[y0:y0 + 2] *= joint_dark
    img = np.clip(img, 0, 1)
    name = f'tex_{mat.name}'
    im = bpy.data.images.get(name) or bpy.data.images.new(name, px, px, alpha=False)
    rgba = np.concatenate([img[::-1], np.ones((px, px, 1))], axis=2)   # blender images are bottom-up
    im.pixels.foreach_set(rgba.astype(np.float32).ravel())
    im.pack()
    nt = mat.node_tree
    tn = nt.nodes.new('ShaderNodeTexImage'); tn.image = im
    bsdf = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    nt.links.new(tn.outputs['Color'], bsdf.inputs['Base Color'])
    mat['neuMapSRGB'] = 1
    mat['uvScale'] = tile
    return im


def B(x, z, y):
    """game (x, z, y) -> blender tuple"""
    return (x, -z, y)


class Frame:
    def __init__(self, a, b, out=None):
        self.a, self.b = a, b
        dx, dz = b[0] - a[0], b[1] - a[1]
        self.L = math.hypot(dx, dz)
        self.t = (dx / self.L, dz / self.L)
        n = (-self.t[1], self.t[0])
        if out is not None and n[0] * out[0] + n[1] * out[1] < 0:
            n = (-n[0], -n[1])
        self.n = n

    def p(self, u, y, v=0.0):
        x = self.a[0] + self.t[0] * u + self.n[0] * v
        z = self.a[1] + self.t[1] * u + self.n[1] * v
        return B(x, z, y)

    def xz(self, u, v=0.0):
        return (self.a[0] + self.t[0] * u + self.n[0] * v, self.a[1] + self.t[1] * u + self.n[1] * v)

    def shifted(self, dv):
        f = Frame(self.xz(0, dv), self.xz(self.L, dv))
        f.n = self.n
        return f

    def sub(self, u0, u1):
        f = Frame(self.xz(u0), self.xz(u1))
        f.n = self.n
        return f


def _sub3(a, b):
    return (a[0] - b[0], a[1] - b[1], a[2] - b[2])


def _cross(a, b):
    return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])


def _dot(a, b):
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]


class Mesh:
    """faces per material -> one object per material"""

    def __init__(self, seed=1):
        self.buf = {}
        self.zones = {}
        self.rng = random.Random(seed)

    def face(self, mat, pts, nrm=None):
        """pts: blender coords polygon; nrm: intended outward normal (winding is fixed to match)"""
        if nrm is not None:
            c = _cross(_sub3(pts[1], pts[0]), _sub3(pts[2], pts[0]))
            if abs(c[0]) + abs(c[1]) + abs(c[2]) < 1e-12 and len(pts) > 3:
                c = _cross(_sub3(pts[2], pts[0]), _sub3(pts[3], pts[0]))
            if _dot(c, nrm) < 0:
                pts = pts[::-1]
        v, f = self.buf.setdefault(mat, ([], []))
        i0 = len(v)
        v.extend(pts)
        f.append(tuple(range(i0, i0 + len(pts))))

    # ---- frame-local primitives
    def rect(self, mat, F, u0, u1, y0, y1, v=0.0, facing=1):
        """vertical rectangle in the facade plane at depth v, facing +n (facing=1) or -n"""
        if u1 - u0 < 1e-4 or y1 - y0 < 1e-4:
            return
        nb = (F.n[0] * facing, -F.n[1] * facing, 0)
        self.face(mat, [F.p(u0, y0, v), F.p(u1, y0, v), F.p(u1, y1, v), F.p(u0, y1, v)], nb)

    def side(self, mat, F, u, y0, y1, v0, v1, facing):
        """plane at constant u spanning y0..y1, v0..v1, facing +t (facing=1) or -t"""
        if y1 - y0 < 1e-4 or abs(v1 - v0) < 1e-4:
            return
        nb = (F.t[0] * facing, -F.t[1] * facing, 0)
        self.face(mat, [F.p(u, y0, v0), F.p(u, y0, v1), F.p(u, y1, v1), F.p(u, y1, v0)], nb)

    def flat(self, mat, F, u0, u1, y, v0, v1, up=1):
        """horizontal plane at height y, facing up (up=1) or down"""
        if u1 - u0 < 1e-4 or abs(v1 - v0) < 1e-4:
            return
        self.face(mat, [F.p(u0, y, v0), F.p(u1, y, v0), F.p(u1, y, v1), F.p(u0, y, v1)], (0, 0, up))

    def box(self, mat, F, u0, u1, y0, y1, v0, v1, skip=''):
        """axis box in frame F. skip letters: f(ront +v) k(back -v) l(eft -u) r(ight +u) t(op) b(ottom)"""
        if 'f' not in skip: self.rect(mat, F, u0, u1, y0, y1, v1, 1)
        if 'k' not in skip: self.rect(mat, F, u0, u1, y0, y1, v0, -1)
        if 'l' not in skip: self.side(mat, F, u0, y0, y1, v0, v1, -1)
        if 'r' not in skip: self.side(mat, F, u1, y0, y1, v0, v1, 1)
        if 't' not in skip: self.flat(mat, F, u0, u1, y1, v0, v1, 1)
        if 'b' not in skip: self.flat(mat, F, u0, u1, y0, v0, v1, -1)

    def obox(self, mat, cx, cz, w, d, y0, y1, ang=0.0, skip='b'):
        """free box centred (cx, cz) game, w along angle ang (radians from +x toward +z), d across"""
        ca, sa = math.cos(ang), math.sin(ang)
        a = (cx - ca * w / 2, cz - sa * w / 2)
        b = (cx + ca * w / 2, cz + sa * w / 2)
        F = Frame(a, b)
        self.box(mat, F, 0, w, y0, y1, -d / 2, d / 2, skip)

    def poly_flat(self, mat, pts_xz, y, up=1):
        pts = [B(x, z, y) for x, z in pts_xz]
        self.face(mat, pts, (0, 0, up))

    # ---- walls with openings
    def wall(self, mat, F, u0, u1, y0, y1, holes=(), v=0.0):
        """wall rectangle at depth v minus rectangular holes [(u0,u1,y0,y1), ...] (holes must lie inside)"""
        us = sorted({u0, u1, *[h[0] for h in holes], *[h[1] for h in holes]})
        us = [u for u in us if u0 - 1e-6 <= u <= u1 + 1e-6]
        for i in range(len(us) - 1):
            a, b = us[i], us[i + 1]
            if b - a < 1e-4:
                continue
            m = (a + b) / 2
            cut = sorted((h[2], h[3]) for h in holes if h[0] < m < h[1])
            y = y0
            for c0, c1 in cut:
                if c0 > y: self.rect(mat, F, a, b, y, c0, v)
                y = max(y, c1)
            if y < y1: self.rect(mat, F, a, b, y, y1, v)

    def reveal(self, mat, F, u0, u1, y0, y1, d, v=0.0, sides='lrtb'):
        """the 4 reveal faces of an opening cut d metres deep from depth v"""
        if 'l' in sides: self.side(mat, F, u0, y0, y1, v - d, v, 1)
        if 'r' in sides: self.side(mat, F, u1, y0, y1, v - d, v, -1)
        if 't' in sides: self.flat(mat, F, u0, u1, y1, v - d, v, -1)
        if 'b' in sides: self.flat(mat, F, u0, u1, y0, v - d, v, 1)

    def window(self, F, u0, u1, y0, y1, d, mats, fw=0.06, fd=0.06, mv=(), mh=(), mw=0.05, v=0.0, sill=None,
               lit=None, head=None, zone=None):
        """punched window in hole (u0..u1, y0..y1) recessed d: reveals (wall mat), glass at v-d, frame ring fw wide
        fd deep standing proud of the glass, mullions at u fractions mv, transoms at heights mh (from y0).
        mats: dict wall, frame, glass, glassLit, sill. sill = (h, out, ext). head = (h, out, ext) lintel.
        Detail by height (FACADE_CLOUD_BRIEF): zone 'A' (sill below ZONE_B_Y, walkable level) full detail;
        'B' (floor 3, below ZONE_C_Y) frame + main mullions, no transoms; 'C' (floor 4 up) inset panel: reveals,
        glass and a flat frame ring only (no mullions / transoms, no frame returns)."""
        if zone is None:
            zone = 'A' if y0 < ZONE_B_Y else ('B' if y0 < ZONE_C_Y else 'C')
        if zone != 'A':
            mh = ()
        if zone == 'C':
            mv = ()
        self.zones[zone] = self.zones.get(zone, 0) + 1
        self.reveal(mats['wall'], F, u0, u1, y0, y1, d, v)
        gv = v - d
        g = mats['glassLit'] if (lit if lit is not None else self.rng.random() < 0.38) else mats['glass']
        self.rect(g, F, u0 + fw, u1 - fw, y0 + fw, y1 - fw, gv)
        fr = mats['frame']
        fv = gv + fd
        # frame ring (front faces + inner edges)
        if zone == 'C':           # flat frame ring in front of the glass
            fv = gv + 0.02
            self.rect(fr, F, u0, u0 + fw, y0, y1, fv); self.rect(fr, F, u1 - fw, u1, y0, y1, fv)
            self.rect(fr, F, u0 + fw, u1 - fw, y1 - fw, y1, fv); self.rect(fr, F, u0 + fw, u1 - fw, y0, y0 + fw, fv)
        else:
            self.box(fr, F, u0, u0 + fw, y0, y1, gv, fv, 'klbt')
            self.box(fr, F, u1 - fw, u1, y0, y1, gv, fv, 'krbt')
            self.box(fr, F, u0 + fw, u1 - fw, y1 - fw, y1, gv, fv, 'kltr')
            self.box(fr, F, u0 + fw, u1 - fw, y0, y0 + fw, gv, fv, 'klbr')
        for fu in mv:
            u = u0 + (u1 - u0) * fu
            self.box(fr, F, u - mw / 2, u + mw / 2, y0 + fw, y1 - fw, gv, fv - 0.01, 'ktb')
        for hy in mh:
            y = y0 + hy
            self.box(fr, F, u0 + fw, u1 - fw, y - mw / 2, y + mw / 2, gv, fv - 0.01, 'klr')
        if sill:
            h, out, ext = sill
            self.box(mats['sill'], F, u0 - ext, u1 + ext, y0 - h, y0, v - d * 0.5, v + out, 'kb' if zone == 'C' else 'k')
        if head:
            h, out, ext = head
            self.box(mats['sill'], F, u0 - ext, u1 + ext, y1, y1 + h, v, v + out, 'k')

    def curtain(self, F, u0, u1, y0, y1, mats, module=1.5, mw=0.075, md=0.12, transoms=(), v=0.0, spandrel=None,
                lit_p=0.4, caps=True, floor_bands=None):
        """curtain wall: glass plane at v, vertical mullions every `module` (md deep, proud of the glass), horizontal
        transoms at absolute heights `transoms`, optional spandrel bands [(ya, yb)] as opaque panels just in front."""
        n = max(1, round((u1 - u0) / module))
        du = (u1 - u0) / n
        fr = mats['frame']
        # glass per module column (lit varies by column & band so night shows a room pattern)
        ys = sorted({y0, y1, *[t for t in transoms if y0 < t < y1]})
        for i in range(n):
            a, b = u0 + i * du, u0 + (i + 1) * du
            for j in range(len(ys) - 1):
                g = mats['glassLit'] if self.rng.random() < lit_p else mats['glass']
                self.rect(g, F, a, b, ys[j], ys[j + 1], v)
        for i in range(n + 1):
            if not caps and i in (0, n):
                continue
            u = u0 + i * du
            self.box(fr, F, max(u0, u - mw / 2), min(u1, u + mw / 2), y0, y1, v, v + md, 'kbt')
        for t in transoms:
            if y0 < t < y1:
                self.box(fr, F, u0, u1, t - mw / 2, t + mw / 2, v, v + md * 0.6, 'klr')
        if spandrel:
            for ya, yb in spandrel:
                self.box(mats['spandrel'], F, u0, u1, max(y0, ya), min(y1, yb), v, v + 0.03, 'klr')
        if floor_bands:
            mat, out, h, ylist = floor_bands
            for y in ylist:
                self.box(mat, F, u0, u1, y - h / 2, y + h / 2, v, v + out, 'k')

    # ---- emit
    def build(self, name, collection):
        objs = []
        for mat, (verts, faces) in self.buf.items():
            me = bpy.data.meshes.new(f'{name}:{mat.name}')
            me.from_pydata(verts, [], faces)
            me.materials.append(mat)
            # metre UVs: planar projection per face (wall faces: along-face horizontal & z; flats: x, y)
            uvl = me.uv_layers.new(name='UVMap')
            sc = 1.0 / float(mat.get('uvScale', 1.0))
            for poly in me.polygons:
                nx, ny, nz = poly.normal
                for li in poly.loop_indices:
                    co = verts[me.loops[li].vertex_index]
                    if abs(nz) > 0.7:
                        uvl.data[li].uv = (co[0] * sc, co[1] * sc)
                    else:
                        h = math.hypot(nx, ny) or 1
                        uvl.data[li].uv = ((co[0] * (-ny / h) + co[1] * (nx / h)) * sc, co[2] * sc)
            me.validate(clean_customdata=False)
            me.update()
            ob = bpy.data.objects.new(f'{name}:{mat.name}', me)
            collection.objects.link(ob)
            objs.append(ob)
        return objs


def reset_collection(name):
    """delete every object in the scene and (re)create collection `name` (the .blend holds only this building)"""
    for ob in list(bpy.data.objects):
        bpy.data.objects.remove(ob, do_unlink=True)
    for c in list(bpy.data.collections):
        bpy.data.collections.remove(c)
    for me in list(bpy.data.meshes):
        if me.users == 0:
            bpy.data.meshes.remove(me)
    for m in list(bpy.data.materials):
        if m.users == 0:
            bpy.data.materials.remove(m)
    for im in list(bpy.data.images):
        if im.users == 0:
            bpy.data.images.remove(im)
    col = bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(col)
    return col


def tri_count(objs):
    return sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in objs)


# ---- 2D helpers (game xz)
def signed_area(P):
    return sum(P[i][0] * P[(i + 1) % len(P)][1] - P[(i + 1) % len(P)][0] * P[i][1] for i in range(len(P))) / 2


def pip(x, z, P):
    c = False
    j = len(P) - 1
    for i in range(len(P)):
        a, b = P[i], P[j]
        if (a[1] > z) != (b[1] > z) and x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]:
            c = not c
        j = i
    return c


def merge_collinear(P, tol_deg=4.0, min_len=0.0):
    """drop vertices where the outline turns by less than tol_deg"""
    Q = list(P)
    changed = True
    while changed and len(Q) > 3:
        changed = False
        for i in range(len(Q)):
            a, b, c = Q[i - 1], Q[i], Q[(i + 1) % len(Q)]
            a1 = math.atan2(b[1] - a[1], b[0] - a[0]); a2 = math.atan2(c[1] - b[1], c[0] - b[0])
            d = abs((a2 - a1 + math.pi) % (2 * math.pi) - math.pi)
            if math.degrees(d) < tol_deg:
                Q.pop(i); changed = True; break
    return Q


def edges_out(P):
    """facade frames for a closed footprint, outward normals"""
    out = []
    for i in range(len(P)):
        a, b = P[i], P[(i + 1) % len(P)]
        F = Frame(a, b)
        mx, mz = F.xz(F.L / 2, 0.05)
        if pip(mx, mz, P):
            F.n = (-F.n[0], -F.n[1])
        out.append(F)
    return out


def offset_poly(P, d):
    """offset a simple polygon outward by d (miter); negative d = inward"""
    n = len(P)
    ccw = signed_area(P) > 0
    res = []
    for i in range(n):
        a, b, c = P[i - 1], P[i], P[(i + 1) % n]
        def nrm(p, q):
            dx, dz = q[0] - p[0], q[1] - p[1]; L = math.hypot(dx, dz)
            # outward normal for this orientation
            return (dz / L, -dx / L) if ccw else (-dz / L, dx / L)
        n1, n2 = nrm(a, b), nrm(b, c)
        mx, mz = n1[0] + n2[0], n1[1] + n2[1]
        ml = math.hypot(mx, mz) or 1
        mx, mz = mx / ml, mz / ml
        cosh = mx * n1[0] + mz * n1[1]
        k = d / max(cosh, 0.25)
        res.append((b[0] + mx * k, b[1] + mz * k))
    return res
