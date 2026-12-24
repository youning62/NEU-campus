"""rowkit: headless-bpy facade kit for the Huntington Ave row (303-337), facade campaign 2026-12.

Shared by research/buildings/{303-307,309-311,313-315,319,327,331,337}-huntington/facades.py (import it with
sys.path.insert(0, <this dir>)). Everything is real geometry: recessed openings with reveals, frames, sashes with
meeting rails, stone sills/lintels, rustication grooves, mitred string courses / cornices, brackets, iron railings.
No photo textures; brick gets a small procedural running-bond colour map (not a photo), everything else plain PBR
colours with honest material names for the phase-2 materials pass.

Coordinates: game (x east, z south) in plan; Blender X = x, Y = -z, Z = up. A Frame maps local (u along the wall
from end a, y up, w outward) to world. Outward normal n = (-tz, tx) (same as footprintEdges / fetch_mapillary)."""
import bpy, bmesh, math, os, random
import numpy as np
from mathutils import Vector

# ------------------------------------------------------------------------------------------------ detail by height
# research/FACADE_CLOUD_BRIEF.md "Detail by height": zone A grade..~8 m (+ anything walkable) full detail; zone B floor 3
# (~8-12 m) recessed opening + frame + main mullions; zone C floor 4+ (>~12 m) one inset panel per window, dark glass,
# simple frame, simple extrusions. Classified by the window sill / element base height y.
ZB, ZC = 7.6, 10.9


def zone(y):
    return 'A' if y < ZB else ('B' if y < ZC else 'C')


# ------------------------------------------------------------------------------------------------ frames
class Frame:
    def __init__(self, a, b):
        self.a = (float(a[0]), float(a[1])); self.b = (float(b[0]), float(b[1]))
        dx, dz = self.b[0] - self.a[0], self.b[1] - self.a[1]
        self.len = math.hypot(dx, dz)
        self.t = (dx / self.len, dz / self.len)
        self.n = (-self.t[1], self.t[0])

    def g(self, u, w=0.0):
        """local (u, w) -> game (x, z)"""
        return (self.a[0] + self.t[0] * u + self.n[0] * w, self.a[1] + self.t[1] * u + self.n[1] * w)

    def p(self, u, y, w):
        x, z = self.g(u, w)
        return (x, -z, y)

    def nrm(self, dn):
        """local direction (du, dy, dw) -> blender vector"""
        du, dy, dw = dn
        gx = self.t[0] * du + self.n[0] * dw; gz = self.t[1] * du + self.n[1] * dw
        return Vector((gx, -gz, dy))

    def uw(self, xz):
        """game (x,z) -> local (u, w)"""
        dx, dz = xz[0] - self.a[0], xz[1] - self.a[1]
        return dx * self.t[0] + dz * self.t[1], dx * self.n[0] + dz * self.n[1]


def blend_pt(x, z, y):
    return (x, -z, y)


# ------------------------------------------------------------------------------------------------ materials
def srgb2lin(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c)


def _brick_image(name, hexcol, mortar, w=256, h=256, nb=4, nc=16, seed=1, var=0.05):
    """procedural running-bond brick colour tile (NOT a photo): nb bricks x nc courses per tile."""
    rng = np.random.default_rng(seed)
    base = np.array([int(hexcol[i:i + 2], 16) for i in (1, 3, 5)], float) / 255
    mor = np.array([int(mortar[i:i + 2], 16) for i in (1, 3, 5)], float) / 255
    img = np.ones((h, w, 3)) * mor
    bw, ch = w // nb, h // nc
    jp = max(2, ch // 6)
    for r in range(nc):
        off = (bw // 2) * (r % 2)
        for c in range(nb + 1):
            x0 = c * bw + off
            tone = 1 + rng.uniform(-var, var); warm = rng.uniform(-0.03, 0.03)
            col = base * tone * np.array([1 + warm, 1, 1 - warm])
            xs = np.arange(x0 + jp // 2, x0 + bw - (jp - jp // 2)) % w
            ys = np.arange(r * ch + jp // 2, (r + 1) * ch - (jp - jp // 2))
            blk = np.ones((len(ys), len(xs), 3)) * col
            blk *= (1 + 0.03 * (rng.random((len(ys), len(xs))) - 0.5))[..., None]
            img[np.ix_(ys, xs)] = blk
    img = np.clip(img, 0, 1)
    import tempfile
    for nm in (name, name + '.jpg'):
        im = bpy.data.images.get(nm)
        if im: bpy.data.images.remove(im)
    im = bpy.data.images.new(name, w, h)
    rgba = np.concatenate([img[::-1], np.ones((h, w, 1))], axis=2).astype(np.float32)
    im.pixels.foreach_set(rgba.ravel())
    fp = os.path.join(tempfile.gettempdir(), name + '.jpg')
    im.filepath_raw = fp; im.file_format = 'JPEG'
    bpy.context.scene.render.image_settings.quality = 85
    im.save()
    bpy.data.images.remove(im)
    im = bpy.data.images.load(fp); im.name = name
    im.colorspace_settings.name = 'sRGB'
    im.pack()
    return im


class Mat:
    """material spec: hex colour, roughness, metallic; brick=True -> procedural brick map (tile metres in tile)."""
    def __init__(self, name, hexcol, rough=0.8, metal=0.0, brick=None, double=False, emit=None):
        self.name, self.hex, self.rough, self.metal, self.brick, self.double, self.emit = name, hexcol, rough, metal, brick, double, emit
        self.tile = (0.86, 1.07) if brick else (1.0, 1.0)   # 4 modular bricks x 16 courses

    def get(self):
        m = bpy.data.materials.get(self.name)
        if m is None:
            m = bpy.data.materials.new(self.name)
        m.use_nodes = True
        nt = m.node_tree
        for n in list(nt.nodes):
            nt.nodes.remove(n)
        out = nt.nodes.new('ShaderNodeOutputMaterial')
        bs = nt.nodes.new('ShaderNodeBsdfPrincipled')
        nt.links.new(bs.outputs[0], out.inputs[0])
        bs.inputs['Roughness'].default_value = self.rough
        bs.inputs['Metallic'].default_value = self.metal
        col = srgb2lin(self.hex)
        if self.brick:
            im = _brick_image('tex_' + self.name, self.hex, self.brick, seed=abs(hash(self.name)) % 1000)
            tx = nt.nodes.new('ShaderNodeTexImage'); tx.image = im
            nt.links.new(tx.outputs[0], bs.inputs['Base Color'])
        else:
            bs.inputs['Base Color'].default_value = (*col, 1)
        if self.emit:
            bs.inputs['Emission Color'].default_value = (*srgb2lin(self.emit), 1)
            bs.inputs['Emission Strength'].default_value = 1.0
        m.diffuse_color = (*col, 1)
        m.use_backface_culling = not self.double
        m['honest'] = 1
        return m


# ------------------------------------------------------------------------------------------------ mesh builder
class Builder:
    """accumulates faces per material; flush() makes one object per material (one draw call each)."""
    def __init__(self, slug, prefix='facade'):
        self.slug, self.prefix = slug, prefix
        self.data = {}       # mat name -> (Mat, verts list, faces list)

    def _acc(self, mat):
        if mat.name not in self.data:
            self.data[mat.name] = (mat, [], [])
        return self.data[mat.name]

    def face(self, mat, pts, normal=None):
        """pts: blender coords; normal: blender Vector of the desired outward side (winding fixed to match)."""
        if len(pts) < 3: return
        pts = [Vector(p) for p in pts]
        if normal is not None:
            nn = Vector((0, 0, 0))
            for i in range(len(pts)):
                a, b = pts[i], pts[(i + 1) % len(pts)]
                nn += Vector(((a.y - b.y) * (a.z + b.z), (a.z - b.z) * (a.x + b.x), (a.x - b.x) * (a.y + b.y)))
            if nn.length < 1e-9: return
            if nn.dot(normal) < 0: pts.reverse()
        _, V, Fc = self._acc(mat)
        i0 = len(V); V.extend(pts); Fc.append(list(range(i0, i0 + len(pts))))

    # ---- local-frame helpers
    def quad(self, mat, F, pts, dn=(0, 0, 1)):
        """pts: list of local (u, y, w); dn: local outward direction"""
        self.face(mat, [F.p(*q) for q in pts], F.nrm(dn))

    def rect(self, mat, F, u0, u1, y0, y1, w, dn=(0, 0, 1)):
        if u1 - u0 < 1e-4 or y1 - y0 < 1e-4: return
        self.quad(mat, F, [(u0, y0, w), (u1, y0, w), (u1, y1, w), (u0, y1, w)], dn)

    def box(self, mat, F, u0, u1, y0, y1, w0, w1, faces='ftdlr'):
        """axis box in the frame. faces: f front(+w) b back t top d down l (u0 side) r (u1 side)"""
        if u1 < u0: u0, u1 = u1, u0
        if y1 < y0: y0, y1 = y1, y0
        if w1 < w0: w0, w1 = w1, w0
        P = F.p
        if 'f' in faces: self.face(mat, [P(u0, y0, w1), P(u1, y0, w1), P(u1, y1, w1), P(u0, y1, w1)], F.nrm((0, 0, 1)))
        if 'b' in faces: self.face(mat, [P(u0, y0, w0), P(u1, y0, w0), P(u1, y1, w0), P(u0, y1, w0)], F.nrm((0, 0, -1)))
        if 't' in faces: self.face(mat, [P(u0, y1, w0), P(u1, y1, w0), P(u1, y1, w1), P(u0, y1, w1)], F.nrm((0, 1, 0)))
        if 'd' in faces: self.face(mat, [P(u0, y0, w0), P(u1, y0, w0), P(u1, y0, w1), P(u0, y0, w1)], F.nrm((0, -1, 0)))
        if 'l' in faces: self.face(mat, [P(u0, y0, w0), P(u0, y1, w0), P(u0, y1, w1), P(u0, y0, w1)], F.nrm((-1, 0, 0)))
        if 'r' in faces: self.face(mat, [P(u1, y0, w0), P(u1, y1, w0), P(u1, y1, w1), P(u1, y0, w1)], F.nrm((1, 0, 0)))

    def world_box(self, mat, cx, cz, y0, w, d, h, rot=0.0, faces='ftlrbd'):
        """box centred at game (cx, cz), size w (along rot dir) x d, from y0 to y0+h; rot radians (game x->z)"""
        t = (math.cos(rot), math.sin(rot))
        F = Frame((cx - t[0] * w / 2 + t[1] * d / 2 * 0, cz - t[1] * w / 2), (cx + t[0] * w / 2, cz + t[1] * w / 2))
        self.box(mat, F, 0, w, y0, y0 + h, -d / 2, d / 2, faces.replace('b', 'b'))

    def prism(self, mat, poly_xz, y0, y1, top=True, bottom=False, sides=True):
        """vertical prism over a game-plan polygon"""
        n = len(poly_xz)
        area = sum(poly_xz[i][0] * poly_xz[(i + 1) % n][1] - poly_xz[(i + 1) % n][0] * poly_xz[i][1] for i in range(n))
        cen = (sum(p[0] for p in poly_xz) / n, sum(p[1] for p in poly_xz) / n)
        if top: self.face(mat, [blend_pt(x, z, y1) for x, z in poly_xz], Vector((0, 0, 1)))
        if bottom: self.face(mat, [blend_pt(x, z, y0) for x, z in poly_xz], Vector((0, 0, -1)))
        if sides:
            for i in range(n):
                a, b = poly_xz[i], poly_xz[(i + 1) % n]
                mx, mz = (a[0] + b[0]) / 2 - cen[0], (a[1] + b[1]) / 2 - cen[1]
                ex, ez = b[0] - a[0], b[1] - a[1]
                nx, nz = -ez, ex
                if nx * mx + nz * mz < 0: nx, nz = -nx, -nz
                self.face(mat, [blend_pt(a[0], a[1], y0), blend_pt(b[0], b[1], y0), blend_pt(b[0], b[1], y1), blend_pt(a[0], a[1], y1)],
                          Vector((nx, -nz, 0)))

    # ---- flush
    def flush(self, collection=None):
        objs = []
        for name, (mat, V, Fc) in self.data.items():
            if not Fc: continue
            oname = f'{self.slug}:{self.prefix}_{name}'
            old = bpy.data.objects.get(oname)
            if old: bpy.data.objects.remove(old, do_unlink=True)
            me = bpy.data.meshes.new(oname)
            me.from_pydata([tuple(v) for v in V], [], Fc)
            me.validate(clean_customdata=False)
            ob = bpy.data.objects.new(oname, me)
            (collection or bpy.context.scene.collection).objects.link(ob)
            ob['rowkit'] = 1
            m = mat.get()
            me.materials.append(m)
            # metric / tile UVs
            bm = bmesh.new(); bm.from_mesh(me)
            bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0005)
            uv = bm.loops.layers.uv.new('UVMap')
            su, sv = mat.tile
            for f in bm.faces:
                nrm = f.normal
                if abs(nrm.z) > 0.7:
                    for l in f.loops: l[uv].uv = (l.vert.co.x / su, l.vert.co.y / sv)
                else:
                    hx, hy = -nrm.y, nrm.x
                    L = math.hypot(hx, hy) or 1
                    for l in f.loops: l[uv].uv = ((l.vert.co.x * hx + l.vert.co.y * hy) / L / su, l.vert.co.z / sv)
            bm.to_mesh(me); bm.free()
            for p in me.polygons: p.use_smooth = False
            objs.append(ob)
        self.data = {}
        return objs


# ------------------------------------------------------------------------------------------------ walls / openings
def _holes(u0, u1, y0, y1, ops):
    hs = []
    for o in ops:
        a, b = max(u0, o['u0']), min(u1, o['u1'])
        c, d = max(y0, o['y0']), min(y1, o['y1'])
        if b - a > 1e-3 and d - c > 1e-3: hs.append((a, b, c, d, o))
    return hs


def wall(B, mat, F, u0, u1, y0, y1, ops=(), w=0.0, reveal=None, dn=(0, 0, 1)):
    """wall face with rectangular holes (ops: dicts u0,u1,y0,y1[,depth][,arch=(uc, ys, r, rise)]) clipped to the
    rect; reveals in `reveal` material (False = none). Arched ops: the hole is the bounding rect up to ys+rise and
    the spandrels between the arc and the rect top are filled with the wall material."""
    hs = _holes(u0, u1, y0, y1, ops)
    xs = sorted(set([u0, u1] + [h[0] for h in hs] + [h[1] for h in hs]))
    ys = sorted(set([y0, y1] + [h[2] for h in hs] + [h[3] for h in hs]))
    for j in range(len(ys) - 1):
        ya, yb = ys[j], ys[j + 1]
        if yb - ya < 1e-4: continue
        ym = (ya + yb) / 2
        run = None
        for i in range(len(xs) - 1):
            xa, xb = xs[i], xs[i + 1]
            xm = (xa + xb) / 2
            hole = any(h[0] <= xm <= h[1] and h[2] <= ym <= h[3] for h in hs)
            if not hole:
                run = (run[0], xb) if run else (xa, xb)
            else:
                if run: B.rect(mat, F, run[0], run[1], ya, yb, w, dn)
                run = None
        if run: B.rect(mat, F, run[0], run[1], ya, yb, w, dn)
    for (a, b, c, d, o) in hs:
        if 'arch' in o:
            uc, ysp, r, rise = o['arch']
            if d > ysp + 1e-3: spandrels(B, mat, F, uc, ysp, r, w, o['y1'], rise=rise, ymin=c, ymax=d)
    if reveal is not False:
        reveals(B, reveal or mat, F, ops, u0, u1, y0, y1, w)


def reveal_box(B, mat, F, a, b, c, d, w0, w1, jambs=True, sill=True, head=True):
    """inward-facing faces of a rectangular hole through a wall slab between w0 (back) and w1 (front)"""
    P = F.p
    if jambs:
        B.face(mat, [P(a, c, w0), P(a, c, w1), P(a, d, w1), P(a, d, w0)], F.nrm((1, 0, 0)))
        B.face(mat, [P(b, c, w0), P(b, c, w1), P(b, d, w1), P(b, d, w0)], F.nrm((-1, 0, 0)))
    if sill: B.face(mat, [P(a, c, w0), P(b, c, w0), P(b, c, w1), P(a, c, w1)], F.nrm((0, 1, 0)))
    if head: B.face(mat, [P(a, d, w0), P(b, d, w0), P(b, d, w1), P(a, d, w1)], F.nrm((0, -1, 0)))


def reveals(B, mat, F, ops, u0, u1, y0, y1, w=0.0):
    for (a, b, c, d, o) in _holes(u0, u1, y0, y1, ops):
        dep = o.get('depth', 0.2)
        if dep <= 0: continue
        sill = c > o['y0'] - 1e-3 and not o.get('noSill')
        if 'arch' in o:
            uc, ysp, r, rise = o['arch']
            top = min(d, ysp)
            if top > c: reveal_box(B, mat, F, a, b, c, top, w - dep, w, sill=sill, head=False)
            if d > ysp + 1e-3: arch_soffit(B, mat, F, uc, ysp, r, w, w - dep, rise=rise)
            continue
        reveal_box(B, mat, F, a, b, c, d, w - dep, w, sill=sill, head=d >= o['y1'] - 1e-3)


def arc_pts(uc, ys, r, seg=12, rise=None):
    rise = r if rise is None else rise
    return [(uc - math.cos(math.pi * k / seg) * r, ys + math.sin(math.pi * k / seg) * rise) for k in range(seg + 1)]


def _clip_y(poly, y0, y1):
    def clip(pts, keep, yv):
        out = []
        for i in range(len(pts)):
            a, b = pts[i], pts[(i + 1) % len(pts)]
            ia, ib = keep(a), keep(b)
            if ia: out.append(a)
            if ia != ib:
                t = (yv - a[1]) / (b[1] - a[1]); out.append((a[0] + (b[0] - a[0]) * t, yv))
        return out
    pts = clip(poly, lambda p: p[1] >= y0 - 1e-9, y0)
    if len(pts) < 3: return []
    pts = clip(pts, lambda p: p[1] <= y1 + 1e-9, y1)
    return pts if len(pts) >= 3 else []


def spandrels(B, mat, F, uc, ys, r, w, ytop, seg=12, rise=None, ymax=None, ymin=None):
    """fill between an arch (centre uc, spring ys, half-span r, rise) and the bounding rect top ytop, clipped to the
    wall band [ymin, ymax] (so banded / rusticated walls each fill their own slice)."""
    rise = r if rise is None else rise
    lo = ys if ymin is None else max(ys, ymin)
    hi = ytop if ymax is None else min(ytop, ymax)
    if hi <= lo + 1e-4: return
    P = arc_pts(uc, ys, r, seg, rise)
    half = seg // 2
    top = ys + rise
    polys = []
    for side in (0, 1):
        pts = P[:half + 1] if side == 0 else P[half:]
        c = (uc - r, top) if side == 0 else (uc + r, top)
        for i in range(len(pts) - 1):
            polys.append([c, pts[i], pts[i + 1]])
    if ytop > top + 1e-3:
        polys.append([(uc - r, top), (uc + r, top), (uc + r, ytop), (uc - r, ytop)])
    for pg in polys:
        q = _clip_y(pg, lo, hi)
        if q: B.quad(mat, F, [(x, y, w) for x, y in q], (0, 0, 1))


def arch_soffit(B, mat, F, uc, ys, r, w0, w1, seg=12, rise=None):
    P = arc_pts(uc, ys, r, seg, rise)
    for i in range(seg):
        (a, b), (c, d) = P[i], P[i + 1]
        mx, my = (a + c) / 2 - uc, (b + d) / 2 - ys
        B.quad(mat, F, [(a, b, w0), (c, d, w0), (c, d, w1), (a, b, w1)], (-mx, -my, 0))


def fan(B, mat, F, uc, ys, r, w, seg=12, rise=None):
    P = arc_pts(uc, ys, r, seg, rise)
    for i in range(seg):
        B.quad(mat, F, [(uc, ys, w), (P[i][0], P[i][1], w), (P[i + 1][0], P[i + 1][1], w)], (0, 0, 1))


def arch_ring(B, mat, F, uc, ys, r, t=0.25, w0=0.0, w1=0.06, key=True, seg=12, rise=None):
    """moulded stone arch ring (voussoir band) proud of the wall, optional keystone"""
    rise = r if rise is None else rise
    Pi, Po = arc_pts(uc, ys, r, seg, rise), arc_pts(uc, ys, r + t, seg, rise + t)
    for i in range(seg):
        B.quad(mat, F, [(Pi[i][0], Pi[i][1], w1), (Po[i][0], Po[i][1], w1), (Po[i + 1][0], Po[i + 1][1], w1), (Pi[i + 1][0], Pi[i + 1][1], w1)])
        a, b = Po[i], Po[i + 1]
        B.quad(mat, F, [(a[0], a[1], w0), (b[0], b[1], w0), (b[0], b[1], w1), (a[0], a[1], w1)], (a[0] + b[0] - 2 * uc, a[1] + b[1] - 2 * ys, 0))
    for sd in (0, seg):
        B.box(mat, F, Pi[sd][0] - (t if sd == 0 else 0), Pi[sd][0] + (0 if sd == 0 else t), ys - 0.02, ys, w0, w1, 'f')
    if key:
        B.box(mat, F, uc - 0.16, uc + 0.16, ys + rise - 0.08, ys + rise + t + 0.1, w0, w1 + 0.05, 'ftlr')


# ------------------------------------------------------------------------------------------------ windows
class Win:
    """material bundle for window units"""
    def __init__(self, frame, glass, glass_lit, sill, lintel=None, ac=None, lit_frac=0.4, seed=1, blind=None, blind_frac=0.45, stiles=True, sill_faces='ftdlr'):
        self.frame, self.glass, self.glass_lit, self.sill, self.lintel, self.ac = frame, glass, glass_lit, sill, lintel or sill, ac
        self.lit_frac, self.blind, self.blind_frac = lit_frac, blind, blind_frac
        self.stiles, self.sill_faces = stiles, sill_faces
        self.rng = random.Random(seed)

    def g(self):
        return self.glass_lit if self.rng.random() < self.lit_frac else self.glass


def dh_window(B, K, F, u, y, w, h, depth=0.2, lights=1, ac=False, sill=True, lintel='flat', lintel_h=0.25,
              sill_ext=0.08, sill_proj=0.07, sill_h=0.1, lintel_ext=0.1, lintel_proj=0.04, frame_w=0.07, wall_w=0.0):
    """1/1 double-hung window(s) in a recessed opening (lights = number of side-by-side sash units separated by a
    mullion). Returns the opening dict for wall(). Geometry: glass panes at the back of the reveal, outer frame
    ring, lower sash (stiles + bottom rail) 3 cm proud of the upper sash, meeting rail; stone sill + lintel."""
    u0, u1, y1 = u - w / 2, u + w / 2, y + h
    gw = wall_w - depth + 0.02            # glass plane
    fw = gw + 0.06                        # frame face
    sw = gw + 0.035                       # lower sash face
    t = frame_w
    # outer frame (visible faces only)
    zc = zone(y) == 'C'
    B.box(K.frame, F, u0, u1, y1 - t, y1, gw, fw, 'f' if zc else 'fd')
    B.box(K.frame, F, u0, u1, y, y + t, gw, fw, 'f' if zc else 'ft')
    B.box(K.frame, F, u0, u0 + t, y + t, y1 - t, gw, fw, 'f' if zc else 'fr')
    B.box(K.frame, F, u1 - t, u1, y + t, y1 - t, gw, fw, 'f' if zc else 'fl')
    mull = 0.09
    z = zone(y)
    cells = []
    for i in range(lights):
        a = u0 + t + (w - 2 * t) * i / lights + (mull / 2 if i else 0)
        b = u0 + t + (w - 2 * t) * (i + 1) / lights - (mull / 2 if i < lights - 1 else 0)
        cells.append((a, b))
        if i: B.box(K.frame, F, a - mull, a, y, y1, gw, fw, 'f' if z == 'C' else 'flr')
    ym = y + t + (h - 2 * t) * 0.5
    for a, b in cells:
        if z == 'C':                                                            # zone C: inset panel, dark glass
            B.rect(K.glass, F, a, b, y + t, y1 - t, gw)
            continue
        g = K.g()
        B.rect(g, F, a, b, y + t, y1 - t, gw)
        if K.blind and K.rng.random() < K.blind_frac:                          # roller blind / shade drawn down
            yb = y1 - t - (h - 2 * t) * K.rng.choice((0.15, 0.3, 0.45, 0.5, 0.7))
            B.rect(K.blind, F, a, b, yb, y1 - t, gw + 0.006)
        st = 0.045
        B.box(K.frame, F, a, b, ym - 0.025, ym + 0.035, gw, sw, 'ft')           # meeting rail
        if K.stiles and z == 'A':
            B.box(K.frame, F, a, a + st, y + t, ym, gw, sw, 'fr')               # lower sash stiles (zone A only)
            B.box(K.frame, F, b - st, b, y + t, ym, gw, sw, 'fl')
    if ac and K.ac:
        aw = min(0.66, w - 0.2)
        B.box(K.ac, F, u - aw / 2, u + aw / 2, y + t, y + t + 0.4, gw - 0.25, gw + 0.22, 'ftlr')
    if sill:
        B.box(K.sill, F, u0 - sill_ext, u1 + sill_ext, y - sill_h, y, wall_w - 0.02, wall_w + sill_proj, K.sill_faces if zone(y) == 'A' else 'ft')
    if lintel == 'flat':
        B.box(K.lintel, F, u0 - lintel_ext, u1 + lintel_ext, y1, y1 + lintel_h, wall_w - 0.02, wall_w + lintel_proj, 'ft')
    elif lintel == 'key':
        B.box(K.lintel, F, u0 - lintel_ext, u1 + lintel_ext, y1, y1 + lintel_h, wall_w - 0.02, wall_w + lintel_proj, 'ftdlr')
        B.box(K.lintel, F, u - 0.12, u + 0.12, y1 - 0.03, y1 + lintel_h + 0.06, wall_w + lintel_proj, wall_w + lintel_proj + 0.04, 'ftdlr')
    return {'u0': u0, 'u1': u1, 'y0': y, 'y1': y1, 'depth': depth}


def basement_window(B, K, F, u, y, w, h, grille=None, depth=0.25, wall_w=0.0):
    u0, u1 = u - w / 2, u + w / 2
    gw = wall_w - depth + 0.02
    B.rect(K.glass, F, u0, u1, y, y + h, gw)
    B.box(K.frame, F, u0, u1, y + h - 0.05, y + h, gw, gw + 0.05, 'fd')
    B.box(K.frame, F, u0, u1, y, y + 0.05, gw, gw + 0.05, 'ft')
    if grille:
        n = max(2, int(w / 0.12))
        for i in range(1, n):
            uu = u0 + w * i / n
            B.quad(grille, F, [(uu - 0.012, y, wall_w - 0.05), (uu + 0.012, y, wall_w - 0.05), (uu + 0.012, y + h, wall_w - 0.05), (uu - 0.012, y + h, wall_w - 0.05)])
        B.box(grille, F, u0, u1, y + h * 0.5 - 0.015, y + h * 0.5 + 0.015, wall_w - 0.06, wall_w - 0.04, 'f')
    return {'u0': u0, 'u1': u1, 'y0': y, 'y1': y + h, 'depth': depth}


def door(B, F, u, y, w, h, leaf, frame, glass, depth=0.4, leaves=2, lite=True, wall_w=0.0, transom=0.0):
    """panelled (wood) door leaves at the back of a recess, with glazed upper lites; optional transom."""
    u0, u1 = u - w / 2, u + w / 2
    dw = wall_w - depth
    hd = h - transom
    B.box(frame, F, u0, u1, y + hd - 0.08, y + hd, dw, dw + 0.07, 'fd')
    B.box(frame, F, u0, u0 + 0.08, y, y + hd, dw, dw + 0.07, 'fr')
    B.box(frame, F, u1 - 0.08, u1, y, y + hd, dw, dw + 0.07, 'fl')
    if transom > 0:
        B.rect(glass, F, u0, u1, y + hd, y + h, dw)
        B.box(frame, F, u0, u1, y + h - 0.06, y + h, dw, dw + 0.05, 'fd')
    a0, a1 = u0 + 0.08, u1 - 0.08
    for i in range(leaves):
        a = a0 + (a1 - a0) * i / leaves; b = a0 + (a1 - a0) * (i + 1) / leaves
        B.rect(leaf, F, a, b, y, y + hd - 0.08, dw + 0.01)
        if lite:
            m = 0.12
            B.box(leaf, F, a + m, b - m, y + hd * 0.42, y + hd - 0.2, dw + 0.01, dw + 0.035, 'tdlr')
            B.rect(glass, F, a + m, b - m, y + hd * 0.42, y + hd - 0.2, dw + 0.012)
            B.box(leaf, F, a + m, b - m, y + 0.2, y + hd * 0.36, dw + 0.01, dw + 0.04, 'ftdlr')    # raised panel
        if leaves > 1 and i: B.box(frame, F, a - 0.02, a + 0.02, y, y + hd - 0.08, dw, dw + 0.05, 'flr')
    return {'u0': u0, 'u1': u1, 'y0': y, 'y1': y + h, 'depth': depth}


def storefront(B, F, u0, u1, y0, y1, glass, frame, riser_mat, depth=0.3, n=None, door_at=None, door_w=1.0,
               transom_y=None, riser=0.45, wall_w=0.0):
    """shop opening shell: recessed glazing with mullions, transom bar, stall riser, optional glazed door."""
    d = wall_w - depth
    n = n or max(1, round((u1 - u0) / 1.4))
    ty = transom_y if transom_y is not None else y1 - 0.7
    B.box(frame, F, u0, u1, y0, y0 + riser, d, d + 0.05, 'ft')
    B.rect(riser_mat, F, u0, u1, y0, y0 + riser, d + 0.051)
    B.rect(glass, F, u0, u1, y0 + riser, y1, d)
    B.box(frame, F, u0, u1, ty - 0.04, ty + 0.04, d, d + 0.07, 'ftd')
    B.box(frame, F, u0, u1, y1 - 0.06, y1, d, d + 0.07, 'fd')
    for i in range(n + 1):
        m = u0 + (u1 - u0) * i / n
        B.box(frame, F, max(u0, m - 0.04), min(u1, m + 0.04), y0, y1, d, d + 0.07, 'flr')
    if door_at is not None:
        a, b = door_at - door_w / 2, door_at + door_w / 2
        B.rect(frame, F, a, b, y0, y0 + riser, d + 0.052)   # door bottom rail covers riser
        B.box(frame, F, a, b, y0, ty, d + 0.01, d + 0.09, 'lr')
        B.box(frame, F, a - 0.05, a + 0.05, y0, ty, d, d + 0.09, 'f')
        B.box(frame, F, b - 0.05, b + 0.05, y0, ty, d, d + 0.09, 'f')
    return {'u0': u0, 'u1': u1, 'y0': y0, 'y1': y1, 'depth': depth}


# ------------------------------------------------------------------------------------------------ polylines (mitred strips)
def offset_poly(pts, d):
    """offset an open game-plan polyline by d along the left-hand outward normal n=(-tz,tx) with mitres."""
    out = []
    n = len(pts)
    def nr(a, b):
        dx, dz = b[0] - a[0], b[1] - a[1]; L = math.hypot(dx, dz); return (-dz / L, dx / L)
    for i in range(n):
        n1 = nr(pts[i - 1], pts[i]) if i > 0 else None
        n2 = nr(pts[i], pts[i + 1]) if i < n - 1 else None
        if n1 and n2:
            m = (n1[0] + n2[0], n1[1] + n2[1]); L = math.hypot(*m); m = (m[0] / L, m[1] / L)
            k = d / max(0.3, m[0] * n1[0] + m[1] * n1[1])
        else:
            m = n1 or n2; k = d
        out.append((pts[i][0] + m[0] * k, pts[i][1] + m[1] * k))
    return out


def strip(B, mat, pts, y0, y1, d_out, d_in=-0.3, caps=True, top=True, bottom=True):
    """horizontal profile band along a game-plan polyline: front face offset d_out, top/bottom back to d_in."""
    O, I = offset_poly(pts, d_out), offset_poly(pts, d_in)
    up, dn = Vector((0, 0, 1)), Vector((0, 0, -1))
    for i in range(len(pts) - 1):
        a, b = O[i], O[i + 1]
        nx, nz = -(b[1] - a[1]), b[0] - a[0]
        B.face(mat, [blend_pt(a[0], a[1], y0), blend_pt(b[0], b[1], y0), blend_pt(b[0], b[1], y1), blend_pt(a[0], a[1], y1)], Vector((nx, -nz, 0)))
        if top: B.face(mat, [blend_pt(*O[i], y1), blend_pt(*O[i + 1], y1), blend_pt(*I[i + 1], y1), blend_pt(*I[i], y1)], up)
        if bottom: B.face(mat, [blend_pt(*O[i], y0), blend_pt(*O[i + 1], y0), blend_pt(*I[i + 1], y0), blend_pt(*I[i], y0)], dn)
    if caps:
        for k, sgn in ((0, -1), (len(pts) - 1, 1)):
            j = 1 if k == 0 else k - 1
            tx, tz = pts[k][0] - pts[j][0], pts[k][1] - pts[j][1]
            if k == 0: tx, tz = -tx, -tz
            B.face(mat, [blend_pt(*I[k], y0), blend_pt(*O[k], y0), blend_pt(*O[k], y1), blend_pt(*I[k], y1)], Vector((tx, -tz, 0)))


def profile(B, mat, pts, layers, d_in=-0.3, caps=True):
    """stack of strips: layers = [(y0, y1, d_out), ...] bottom to top"""
    for (y0, y1, d) in layers:
        strip(B, mat, pts, y0, y1, d, d_in, caps)


def brackets_along(B, mat, F, u0, u1, y0, y1, proj, pitch=1.05, pair=0.22, w=0.11, start=None):
    """paired scroll brackets (console = tapered stack of 3 boxes) under a cornice lip, along a frame run."""
    L = u1 - u0
    n = max(1, int(round(L / pitch)))
    h = y1 - y0
    for k in range(n):
        uc = u0 + L * (k + 0.5) / n
        for s in ((-pair / 2, pair / 2) if pair else (0,)):
            u = uc + s
            if y0 >= ZC:                                                       # zone C: one simple extruded block
                B.box(mat, F, u - w / 2, u + w / 2, y0 + h * 0.3, y1, 0, proj * 0.8, 'fdlr')
                continue
            B.box(mat, F, u - w / 2, u + w / 2, y0 + h * 0.45, y1, 0, proj, 'fdlr')        # scroll head under the lip
            B.box(mat, F, u - w / 2 * 0.9, u + w / 2 * 0.9, y0, y0 + h * 0.45, 0, proj * 0.4, 'flr')    # tapering tail


def modillions_along(B, mat, F, u0, u1, y0, y1, proj, pitch=0.55, w=0.14):
    L = u1 - u0
    n = max(1, int(round(L / pitch)))
    for k in range(n):
        uc = u0 + L * (k + 0.5) / n
        B.box(mat, F, uc - w / 2, uc + w / 2, y0, y1, 0, proj, 'fdlr')


def dentils_along(B, mat, F, u0, u1, y0, y1, proj, pitch=0.2, w=0.1):
    L = u1 - u0
    n = max(1, int(round(L / pitch)))
    for k in range(n):
        uc = u0 + L * (k + 0.5) / n
        B.box(mat, F, uc - w / 2, uc + w / 2, y0, y1, 0, proj, 'fdlr')


# ------------------------------------------------------------------------------------------------ iron / balconies / stoops
def railing(B, mat, F, u0, u1, y, h=0.95, w=0.0, step=0.15, rail=0.05, returns=None):
    """iron railing: top + bottom rails, single-quad pickets (double-sided material). returns = depth back to the wall.
    Zone C (y >= ZC): pickets at >= 0.25 m (reads the same from the street)."""
    if y >= ZC: step = max(step, 0.25)
    def run(G, a, b, ww):
        B.box(mat, G, a, b, y + h - rail, y + h, ww - 0.025, ww + 0.025, 'ftdb')
        B.box(mat, G, a, b, y + 0.08, y + 0.11, ww - 0.015, ww + 0.015, 'fb')
        n = max(1, int((b - a) / step))
        for i in range(n + 1):
            uu = a + (b - a) * i / n
            B.quad(mat, G, [(uu - 0.011, y, ww), (uu + 0.011, y, ww), (uu + 0.011, y + h - rail, ww), (uu - 0.011, y + h - rail, ww)])
    run(F, u0, u1, w)
    if returns:
        for uu, sgn in ((u0, -1), (u1, 1)):
            # side railing from the wall (w - returns) to w, perpendicular
            ga, gb = F.g(uu, w - returns), F.g(uu, w)
            G = Frame(ga, gb) if sgn > 0 else Frame(gb, ga)
            run(G, 0, returns, 0)


def iron_balcony(B, mat, F, u0, u1, y, d=0.85, h=0.95, slab_mat=None, w=0.0):
    """iron balcony: thin steel platform + railing on 3 sides"""
    B.box(slab_mat or mat, F, u0, u1, y - 0.08, y, w, w + d, 'ftdlr')
    railing(B, mat, F, u0, u1, y, h, w + d - 0.03, returns=d - 0.03)


def stone_balcony(B, mat, F, u0, u1, y, d=0.75, h=0.95, w=0.0, balusters=True, consoles=None):
    B.box(mat, F, u0, u1, y - 0.18, y, w, w + d, 'ftdlr')
    B.box(mat, F, u0, u1, y + h - 0.12, y + h, w + d - 0.25, w + d - 0.02, 'ftdlr')
    G1 = Frame(F.g(u0, w), F.g(u0, w + d - 0.02))
    if balusters:
        n = int((u1 - u0 - 0.3) / 0.22)
        for i in range(n + 1):
            uu = u0 + 0.15 + (u1 - u0 - 0.3) * i / max(1, n)
            B.box(mat, F, uu - 0.05, uu + 0.05, y, y + h - 0.12, w + d - 0.2, w + d - 0.07, 'flr')
        for uu in (u0, u1):
            B.box(mat, F, uu - (0 if uu == u0 else 0.22), uu + (0.22 if uu == u0 else 0), y, y + h, w, w + d - 0.02, 'flr')
    else:
        B.box(mat, F, u0, u1, y, y + h - 0.12, w + d - 0.22, w + d - 0.05, 'flr')
    for (a, b) in consoles or []:
        B.box(mat, F, a, b, y - 0.65, y - 0.18, w, w + d * 0.8, 'fdlr')


def stoop(B, mat, F, u, y_top, wb, d, n, w=0.0, cheek=None, rail=None):
    """straight stoop: n steps rising to y_top, running outward from the wall (landing depth d at the top)"""
    rise = y_top / n
    tread = 0.3
    for i in range(n):
        y1 = y_top - rise * i
        w1 = w + d + tread * i
        B.box(mat, F, u - wb / 2, u + wb / 2, 0, y1, w, w1, 'ftlr')
    total = d + tread * (n - 1)
    if cheek:
        for s in (-1, 1):
            uu = u + s * (wb / 2 + 0.12)
            B.box(cheek, F, uu - 0.12, uu + 0.12, 0, y_top + 0.15, w, w + total + 0.3, 'ftlr')
    if rail:
        for s in (-1, 1):
            uu = u + s * (wb / 2 - 0.05)
            G = Frame(F.g(uu, w + total + 0.3), F.g(uu, w))
            # sloped handrail approximated by 3 stepped segments + posts
            for k in range(n):
                a = total + 0.3 - tread * (k + 1) - d * (k == n - 1)
                b = total + 0.3 - tread * k
                yy = rise * (k + 1)
                B.box(rail, Frame(G.a, G.b), max(0, b - tread - 0.02) if k < n - 1 else 0.0, b, yy + 0.88, yy + 0.92, -0.02, 0.02, 'ftdlr')
            for k in range(0, n + 1, 2):
                b = min(total + 0.3, total + 0.3 - tread * k + 0.01)
                B.box(rail, Frame(G.a, G.b), b - 0.03, b, rise * k, rise * k + 0.92, -0.015, 0.015, 'flr')
    return total


def fire_escape(B, mat, F, u0, u1, ys, d=1.2, stairs=None):
    """black iron fire escape: grating platforms (slab + rail) per level y in ys, optional stair flights
    stairs = [(u_start, u_end, level_index)] diagonal flight from level i down to i-1."""
    for y in ys:
        iron_balcony(B, mat, F, u0, u1, y, d=d, h=0.95)
    for (a, b, i) in stairs or []:
        if i <= 0: continue
        y1, y0 = ys[i], ys[i - 1]
        n = 10
        for k in range(n):
            ua = a + (b - a) * k / n; ub = a + (b - a) * (k + 1) / n
            yy = y1 - (y1 - y0) * (k + 1) / n
            B.box(mat, F, ua, ub, yy - 0.03, yy, d - 0.75, d - 0.1, 'ftd')
        L = math.hypot(b - a, y1 - y0)
        # stringers as thin sloped quads (outer)
        B.quad(mat, F, [(a, y1, d - 0.08), (b, y0, d - 0.08), (b, y0 + 0.9, d - 0.08), (a, y1 + 0.9, d - 0.08)])
        B.quad(mat, F, [(a, y1 - 0.15, d - 0.08), (b, y0 - 0.15, d - 0.08), (b, y0, d - 0.08), (a, y1, d - 0.08)])


def lamp(B, metal, glow, F, u, y, w=0.0, s=1.0):
    B.box(metal, F, u - 0.03 * s, u + 0.03 * s, y + 0.2 * s, y + 0.25 * s, w, w + 0.25 * s, 'ftdlr')
    B.box(glow, F, u - 0.1 * s, u + 0.1 * s, y - 0.12 * s, y + 0.2 * s, w + 0.15 * s, w + 0.35 * s, 'ftdlr')
    B.box(metal, F, u - 0.13 * s, u + 0.13 * s, y + 0.2 * s, y + 0.27 * s, w + 0.12 * s, w + 0.38 * s, 'ftdlr')


# ------------------------------------------------------------------------------------------------ plan clipping / cut of the old geometry
def clip_half(poly, F, wcut, keep_front=True):
    """clip a game-plan polygon by the line w = wcut of frame F; keep the side w >= wcut (front) or w <= wcut."""
    out = []
    s = lambda p: (F.uw(p)[1] - wcut) * (1 if keep_front else -1)
    for i in range(len(poly)):
        a, b = poly[i], poly[(i + 1) % len(poly)]
        sa, sb = s(a), s(b)
        if sa >= 0: out.append(a)
        if (sa >= 0) != (sb >= 0):
            t = sa / (sa - sb)
            out.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))
    return out


def cut_old(slug, planes, keep_names=None, lateral=None):
    """bisect every mesh of the JS import (objects named '<slug>:<kit material>') with the planes and delete the part in
    front of each plane. planes: list of (Frame, wcut) -> deletes w > wcut. lateral: optional (Frame, u0, u1) limits to
    0 deletion outside u in [u0,u1] (not used by bisect; geometry outside is assumed not to exist)."""
    removed = 0
    for ob in list(bpy.data.objects):
        if ob.type != 'MESH' or ob.get('rowkit') or not ob.name.startswith(slug + ':'):
            continue
        if keep_names and any(ob.name.endswith(':' + k) for k in keep_names):
            continue
        me = ob.data
        bm = bmesh.new(); bm.from_mesh(me)
        n0 = len(bm.faces)
        for F, wc in planes:
            co = Vector(F.p(0, 0, wc)); no = F.nrm((0, 0, 1)).normalized()
            geom = list(bm.verts) + list(bm.edges) + list(bm.faces)
            bmesh.ops.bisect_plane(bm, geom=geom, dist=0.0005, plane_co=co, plane_no=no, clear_outer=True, clear_inner=False)
        removed += n0 - len(bm.faces)
        bm.to_mesh(me); bm.free()
        if len(me.polygons) == 0:
            bpy.data.objects.remove(ob, do_unlink=True)
    return removed


def remove_rowkit(slug):
    for ob in list(bpy.data.objects):
        if ob.get('rowkit') and ob.name.startswith(slug + ':'):
            me = ob.data
            bpy.data.objects.remove(ob, do_unlink=True)
            if me.users == 0: bpy.data.meshes.remove(me)


def tri_count():
    n = 0
    for ob in bpy.data.objects:
        if ob.type == 'MESH' and ob.visible_get():
            n += sum(len(p.vertices) - 2 for p in ob.data.polygons)
    return n


def report(slug):
    mats = set(); tot = 0; objs = 0
    for ob in bpy.data.objects:
        if ob.type != 'MESH': continue
        t = sum(len(p.vertices) - 2 for p in ob.data.polygons)
        tot += t; objs += 1
        for m in ob.data.materials: mats.add(m.name)
        print(f'  {ob.name:48s} {t:6d}')
    print(f'ROWKIT {slug}: {objs} mesh objects, {len(mats)} materials, {tot} tris')
    return tot


# ------------------------------------------------------------------------------------------------ more helpers
def rusticated(B, mat, groove_mat, F, u0, u1, y0, y1, ops=(), course=0.5, groove=0.05, proj=0.035, _split=True):
    """channel-jointed (rusticated) stone: course faces proud by `proj`, horizontal grooves at w=0, step faces.
    Openings cut through; reveals are NOT made here (call reveals() for the whole height)."""
    if _split and y1 > 12.0 and y0 < 12.0:
        ysplit = y0 + math.ceil((12.0 - y0) / course - 1e-9) * course
        rusticated(B, mat, groove_mat, F, u0, u1, y0, min(ysplit, y1), ops, course, groove, proj, _split=False)
        if ysplit < y1 - 1e-3: rusticated(B, mat, groove_mat, F, u0, u1, ysplit, y1, ops, course, groove, proj, _split=False)
        return
    if y0 >= 12.0 - 1e-3:                                                     # zone C: flat face + painted joints
        wall(B, mat, F, u0, u1, y0, y1, ops, w=0.0, reveal=False)
        y = y0
        while y < y1 - 1e-3:
            wall(B, groove_mat, F, u0, u1, y, min(y1, y + groove), ops, w=0.004, reveal=False)
            y += course
        return
    y = y0
    while y < y1 - 1e-3:
        yg = min(y1, y + groove); yc = min(y1, y + course)
        wall(B, groove_mat, F, u0, u1, y, yg, ops, w=0.0, reveal=False)
        wall(B, mat, F, u0, u1, yg, yc, ops, w=proj, reveal=False)
        # step faces (bottom + top of the proud course), split around openings
        for yy, dn in ((yg, (0, -1, 0)),):          # only the soffit steps (seen from the street); tops face the sky
            segs = [(u0, u1)]
            for o in ops:
                if o['y0'] - 1e-3 <= yy <= o['y1'] + 1e-3:
                    nsegs = []
                    for a, b in segs:
                        if o['u1'] <= a or o['u0'] >= b: nsegs.append((a, b)); continue
                        if o['u0'] > a: nsegs.append((a, o['u0']))
                        if o['u1'] < b: nsegs.append((o['u1'], b))
                    segs = nsegs
            for a, b in segs:
                if b - a > 1e-3:
                    B.quad(mat, F, [(a, yy, 0), (b, yy, 0), (b, yy, proj), (a, yy, proj)], dn)
        y = yc


def side_stubs(B, mat, poly, F, wcut, height, y0=0.0, inset=0.0, skip=lambda a, b: False):
    """rebuild the bits of footprint walls (party / side walls) that lie between the cut line w=wcut and the front."""
    n = len(poly)
    area = sum(poly[i][0] * poly[(i + 1) % n][1] - poly[(i + 1) % n][0] * poly[i][1] for i in range(n))
    sgn = 1 if area > 0 else -1
    for i in range(n):
        a, b = poly[i], poly[(i + 1) % n]
        wa, wb = F.uw(a)[1], F.uw(b)[1]
        if max(wa, wb) <= wcut + 1e-3: continue
        if skip(a, b): continue
        # clip to w >= wcut
        if wa < wcut:
            t = (wcut - wa) / (wb - wa); a = (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)
        if wb < wcut:
            t = (wcut - wb) / (wa - wb); b = (b[0] + (a[0] - b[0]) * t, b[1] + (a[1] - b[1]) * t)
        ex, ez = b[0] - a[0], b[1] - a[1]
        L = math.hypot(ex, ez)
        if L < 0.05: continue
        # outward normal of the polygon edge (game x,z); with area>0 in (x,z) the ring is CCW in x-right z-down
        nx, nz = (ez / L, -ex / L) if sgn > 0 else (-ez / L, ex / L)
        a2 = (a[0] - nx * inset, a[1] - nz * inset); b2 = (b[0] - nx * inset, b[1] - nz * inset)
        B.face(mat, [blend_pt(*a2, y0), blend_pt(*b2, y0), blend_pt(*b2, height), blend_pt(*a2, height)], Vector((nx, -nz, 0)))


def open_pristine(slug, region='north', base='709e72f'):
    """open the JS-imported .blend as of the campaign base commit (so this script is re-runnable from scratch)"""
    import subprocess, tempfile
    repo = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
    rel = f'assets/blender/{region}/{slug}.blend'
    tmp = os.path.join(tempfile.gettempdir(), f'pristine-{slug}.blend')
    with open(tmp, 'wb') as fh:
        fh.write(subprocess.run(['git', '-C', repo, 'show', f'{base}:{rel}'], check=True, capture_output=True).stdout)
    bpy.ops.wm.open_mainfile(filepath=tmp)
    return os.path.join(repo, rel)


def save(path):
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.file.pack_all()
    bpy.ops.wm.save_as_mainfile(filepath=path, compress=True)
    print('SAVED', path)


def old_extent(slug, kit='roof'):
    ob = bpy.data.objects.get(f'{slug}:{kit}')
    if not ob: return None
    zs = [v.co.z for v in ob.data.vertices]
    return min(zs), max(zs)


def strip_hidden_old(slug, kits=('smooth', 'stone', 'metal')):
    """drop small downward-facing faces (undersides of sills / lintels / bands) of the imported rear geometry: they are
    seen from almost nowhere at the rear and cost ~1k tris per building. Brick reveal heads are kept (holes)."""
    n = 0
    for k in kits:
        ob = bpy.data.objects.get(f'{slug}:{k}')
        if not ob: continue
        bm = bmesh.new(); bm.from_mesh(ob.data)
        dl = [f for f in bm.faces if f.normal.z < -0.5 and f.calc_area() < 0.6]
        n += sum(len(f.verts) - 2 for f in dl)
        bmesh.ops.delete(bm, geom=dl, context='FACES')
        bm.to_mesh(ob.data); bm.free()
    return n


def column(B, mat, F, u, w, y0, y1, r=0.2, seg=10, cap=True, base=True):
    """round column (shaft = seg-sided prism, no top/bottom) with square base + capital blocks"""
    for i in range(seg):
        a0, a1 = 2 * math.pi * i / seg, 2 * math.pi * (i + 1) / seg
        p = [(u + math.cos(a0) * r, w + math.sin(a0) * r), (u + math.cos(a1) * r, w + math.sin(a1) * r)]
        am = (a0 + a1) / 2
        B.quad(mat, F, [(p[0][0], y0, p[0][1]), (p[1][0], y0, p[1][1]), (p[1][0], y1, p[1][1]), (p[0][0], y1, p[0][1])],
               (math.cos(am), 0, math.sin(am)))
    if base: B.box(mat, F, u - r - 0.06, u + r + 0.06, y0, y0 + 0.2, w - r - 0.06, w + r + 0.06, 'ftlr')
    if cap:
        B.box(mat, F, u - r - 0.03, u + r + 0.03, y1 - 0.25, y1 - 0.12, w - r - 0.03, w + r + 0.03, 'ftdlr')
        B.box(mat, F, u - r - 0.1, u + r + 0.1, y1 - 0.12, y1, w - r - 0.1, w + r + 0.1, 'ftdlr')


def bow_pts(F, u0, u1, w, p, nf=5):
    """game points of a segmental (swell) bow on frame F from u0 to u1 at plane w, projecting p, nf facets"""
    c = (u1 - u0) / 2; R = (c * c + p * p) / (2 * p); half = math.asin(c / R); um = (u0 + u1) / 2; wc = w + p - R
    return [F.g(um + R * math.sin(-half + 2 * half * i / nf), wc + R * math.cos(-half + 2 * half * i / nf)) for i in range(nf + 1)]


def corbel_crown(B, pts, cor, top, corbel, stone, wall_mat, deck, panel=None):
    """corbelled brick frieze (three stepped courses) + stone cap, brick parapet to `top` with a stone coping,
    optional recessed brick panels in the parapet face, parapet back face down to the deck."""
    strip(B, corbel, pts, cor, cor + 0.18, 0.06)
    strip(B, corbel, pts, cor + 0.18, cor + 0.36, 0.12)
    strip(B, corbel, pts, cor + 0.36, cor + 0.54, 0.18)
    strip(B, stone, pts, cor + 0.54, cor + 0.7, 0.24)
    strip(B, stone, pts, top, top + 0.2, 0.08, d_in=-0.32)
    for i in range(len(pts) - 1):
        G = Frame(pts[i], pts[i + 1])
        B.box(wall_mat, G, 0, G.len, deck, top, -0.3, 0.0, 'b')
        if panel and G.len > 0.9:
            u = 0.2
            while u < G.len - 0.55:
                B.rect(panel, G, u, u + 0.55, cor + 0.85, top - 0.15, 0.012)
                u += 0.95
