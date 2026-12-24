# West Village facade geometry kit for headless Blender (shared by west-village-e and west-village-f facades.py).
# Real modelled geometry only: walls are built around openings, every opening has 4 reveal faces, a recessed
# glazing plane, an aluminium frame ring with mullions/transoms, opaque infill panels and a projecting sill.
# Curtain walls are glass planes behind protruding mullion/transom boxes. No photo textures (the wall materials may
# carry a small procedural joint map generated here with numpy).
#
# Coordinates: everything is written in GAME coords (x east, y up, z south, metres) and converted to Blender
# (X = x, Y = -z, Z = y) when the meshes are created. An Edge a->b has its outward normal n = (-tz, tx):
# seen from outside, a is the LEFT end. Local facade frame: u along the edge from a, y up, d outward (+ = out).
import bpy, bmesh, math, random
from mathutils import Vector, geometry


# ------------------------------------------------------------------ colours / materials
def srgb2lin(c):
    return ((c + 0.055) / 1.055) ** 2.4 if c > 0.04045 else c / 12.92


def hexlin(h):
    h = h.lstrip('#')
    return [srgb2lin(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4)]


def reset_scene(slug):
    for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
    for c in list(bpy.data.collections): bpy.data.collections.remove(c)
    for blk in (bpy.data.meshes, bpy.data.curves, bpy.data.materials, bpy.data.images, bpy.data.textures):
        for x in list(blk): blk.remove(x)
    sc = bpy.context.scene
    sc['neu_slug'] = slug
    sc['neu_axes'] = 'X=east Y=north Z=up, metres, origin 42.3398N 71.0892W'
    return sc


def make_image(name, arr):
    """arr: HxWx3 float numpy (top row first) -> packed Blender image"""
    import numpy as np
    H, W = arr.shape[:2]
    rgba = np.ones((H, W, 4), np.float32); rgba[:, :, :3] = np.clip(arr, 0, 1)
    im = bpy.data.images.new(name, W, H, alpha=False)
    im.pixels.foreach_set(rgba[::-1].ravel())
    im.pack()
    return im


def material(name, hexcol, rough=0.85, metal=0.0, image=None, emit=None, uvscale=None):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree
    b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    lin = hexlin(hexcol)
    b.inputs['Base Color'].default_value = (*lin, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if image is not None:
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = image
        nt.links.new(t.outputs['Color'], b.inputs['Base Color'])   # the map carries the colour itself (sRGB)
        m['neuMapSRGB'] = 1
    if emit:
        b.inputs['Emission Color'].default_value = (*hexlin(emit), 1)
        b.inputs['Emission Strength'].default_value = 1.0
    m.diffuse_color = (*lin, 1)
    m.use_backface_culling = False
    m['uvscale'] = uvscale or 1.0
    return m


# ------------------------------------------------------------------ edges / polygons (game x,z)
class Edge:
    def __init__(s, a, b):
        s.a = (float(a[0]), float(a[1])); s.b = (float(b[0]), float(b[1]))
        dx, dz = s.b[0] - s.a[0], s.b[1] - s.a[1]
        s.len = math.hypot(dx, dz); s.tx, s.tz = dx / s.len, dz / s.len
        s.nx, s.nz = -s.tz, s.tx
        s.mid = ((s.a[0] + s.b[0]) / 2, (s.a[1] + s.b[1]) / 2)

    def at(s, u, d=0.0):
        return (s.a[0] + s.tx * u + s.nx * d, s.a[1] + s.tz * u + s.nz * d)

    def P(s, u, y, d=0.0):
        x, z = s.at(u, d); return (x, y, z)

    def sub(s, u0, u1, d=0.0):
        """sub-edge u0..u1 shifted d along n (same orientation)"""
        return Edge(s.at(u0, d), s.at(u1, d))

    def flipped(s):
        return Edge(s.b, s.a)


def point_in_poly(x, z, poly):
    ins = False; n = len(poly)
    for i in range(n):
        x1, z1 = poly[i]; x2, z2 = poly[(i + 1) % n]
        if (z1 > z) != (z2 > z) and x < (x2 - x1) * (z - z1) / (z2 - z1) + x1: ins = not ins
    return ins


def signed_area(p):
    return sum(p[i][0] * p[(i + 1) % len(p)][1] - p[(i + 1) % len(p)][0] * p[i][1] for i in range(len(p))) / 2


def area(p): return abs(signed_area(p))


def orient_cw(p):
    """same convention as the JS kit: edges of the returned ring have outward n = (-tz, tx)"""
    return list(reversed(p)) if signed_area(p) > 0 else list(p)


def edges(poly):
    p = orient_cw(poly)
    return [Edge(p[i], p[(i + 1) % len(p)]) for i in range(len(p)) if math.dist(p[i], p[(i + 1) % len(p)]) > 1e-3]


def E_out(a, b, poly):
    """edge a->b with its normal pointing out of poly (swaps a/b if needed)"""
    e = Edge(a, b)
    if point_in_poly(e.mid[0] + e.nx * 0.3, e.mid[1] + e.nz * 0.3, poly): e = Edge(b, a)
    return e


def E_toward(a, b, toward):
    e = Edge(a, b)
    if (toward[0] - e.mid[0]) * e.nx + (toward[1] - e.mid[1]) * e.nz < 0: e = Edge(b, a)
    return e


def offset_poly(poly, d):
    """miter offset of a simple polygon by d along the outward side (d < 0 = inset)"""
    p = orient_cw(poly); n = len(p); out = []
    E = [Edge(p[i], p[(i + 1) % n]) for i in range(n)]
    for i in range(n):
        e0, e1 = E[i - 1], E[i]
        # lines offset by d along normals, intersect
        a0 = (e0.a[0] + e0.nx * d, e0.a[1] + e0.nz * d); a1 = (e1.a[0] + e1.nx * d, e1.a[1] + e1.nz * d)
        den = e0.tx * e1.tz - e0.tz * e1.tx
        if abs(den) < 1e-6: out.append(a1); continue
        t = ((a1[0] - a0[0]) * e1.tz - (a1[1] - a0[1]) * e1.tx) / den
        out.append((a0[0] + e0.tx * t, a0[1] + e0.tz * t))
    return out


def inset(poly, d):
    r = offset_poly(poly, -d)
    if area(r) > area(poly): r = offset_poly(poly, d)
    return orient_cw(r)


# ------------------------------------------------------------------ detail by height (owner 2026-12-23, FACADE_CLOUD_BRIEF)
# zone A (opening bottom below ZB, ~floors 1-2 and anything walkable): full detail
# zone B (floor 3): reveal + frame ring + main (vertical) mullions, sill as a simple box, no transoms
# zone C (floor 4 up, opening bottom >= ZC): one inset panel (reveal + dark glass), no frame, no mullions, no sill box
ZB, ZC = 8.0, 11.2


def zone(y):
    return 'A' if y < ZB else ('B' if y < ZC else 'C')


# ------------------------------------------------------------------ geometry accumulator
class Geo:
    def __init__(s, slug, mats, seed=1):
        s.slug = slug; s.M = mats; s.acc = {}; s.rng = random.Random(seed)

    def _bucket(s, k):
        if k not in s.M: raise KeyError('material ' + k)
        return s.acc.setdefault(k, ([], []))

    def poly(s, k, pts, nrm=None):
        """planar polygon (game coords), flipped if needed so its normal matches nrm (game vector)"""
        if len(pts) < 3: return
        if nrm is not None:
            a, b, c = Vector(pts[0]), Vector(pts[1]), Vector(pts[2])
            cr = (b - a).cross(c - a)
            if cr.length < 1e-12 and len(pts) > 3: cr = (c - a).cross(Vector(pts[3]) - a)
            if cr.dot(Vector(nrm)) < 0: pts = list(reversed(pts))
        V, F = s._bucket(k); i0 = len(V)
        V.extend(pts); F.append(tuple(range(i0, i0 + len(pts))))

    # --- local-frame helpers
    def lquad(s, k, e, u0, u1, y0, y1, d=0.0):
        """facade-parallel rect facing n"""
        if u1 - u0 < 1e-3 or y1 - y0 < 1e-3: return
        s.poly(k, [e.P(u0, y0, d), e.P(u1, y0, d), e.P(u1, y1, d), e.P(u0, y1, d)], (e.nx, 0, e.nz))

    wall = lquad

    def lbox(s, k, e, u0, u1, y0, y1, d0, d1, skip=()):
        """box in the facade frame; skip: subset of 'back','front','top','bot','l','r'"""
        if u1 - u0 < 1e-4 or y1 - y0 < 1e-4 or d1 - d0 < 1e-4: return
        P = e.P; n = (e.nx, 0, e.nz); t = (e.tx, 0, e.tz)
        if 'front' not in skip: s.poly(k, [P(u0, y0, d1), P(u1, y0, d1), P(u1, y1, d1), P(u0, y1, d1)], n)
        if 'back' not in skip: s.poly(k, [P(u0, y0, d0), P(u1, y0, d0), P(u1, y1, d0), P(u0, y1, d0)], (-n[0], 0, -n[2]))
        if 'top' not in skip: s.poly(k, [P(u0, y1, d0), P(u1, y1, d0), P(u1, y1, d1), P(u0, y1, d1)], (0, 1, 0))
        if 'bot' not in skip: s.poly(k, [P(u0, y0, d0), P(u1, y0, d0), P(u1, y0, d1), P(u0, y0, d1)], (0, -1, 0))
        if 'l' not in skip: s.poly(k, [P(u0, y0, d0), P(u0, y0, d1), P(u0, y1, d1), P(u0, y1, d0)], (-t[0], 0, -t[2]))
        if 'r' not in skip: s.poly(k, [P(u1, y0, d0), P(u1, y0, d1), P(u1, y1, d1), P(u1, y1, d0)], t)

    def slab(s, k, e, u0, u1, y0, y1, out, ins=0.0, skip=('back',)):
        """projecting band/ledge/slab along e: d from -ins to +out"""
        s.lbox(k, e, u0, u1, y0, y1, -ins, out, skip=skip if ins <= 0 else ())

    def box(s, k, x, y0, z, w, h, dd, rot=0.0):
        """world box: centre-bottom (x, y0, z), w along (cos r, -sin r), dd along (sin r, cos r) (three rotY)"""
        c, sn = math.cos(rot), math.sin(rot)
        ax = (c, -sn); az = (sn, c)
        e = Edge((x - ax[0] * w / 2 + az[0] * dd / 2, z - ax[1] * w / 2 + az[1] * dd / 2),
                 (x + ax[0] * w / 2 + az[0] * dd / 2, z + ax[1] * w / 2 + az[1] * dd / 2))
        # e's normal is (-tz, tx) = (sn, c)... ensure it points along +az
        if e.nx * az[0] + e.nz * az[1] < 0: e = e.flipped()
        s.lbox(k, e, 0, w, y0, y0 + h, -dd, 0, skip=('bot',))

    def flat(s, k, poly, y, holes=(), down=False):
        loops = [[Vector((p[0], p[1], 0)) for p in poly]] + [[Vector((p[0], p[1], 0)) for p in h] for h in holes]
        allp = [p for L in loops for p in L]
        tris = geometry.tessellate_polygon(loops)
        n = (0, -1, 0) if down else (0, 1, 0)
        for t in tris:
            s.poly(k, [(allp[i].x, y, allp[i].y) for i in t], n)

    def prism_poly(s, k, poly, y0, y1, top=True, bot=False):
        for e in edges(poly): s.lquad(k, e, 0, e.len, y0, y1)
        if top: s.flat(k, poly, y1)
        if bot: s.flat(k, poly, y0, down=True)

    def cyl(s, k, x, y0, z, r, h, seg=10):
        pts = [(x + r * math.cos(2 * math.pi * i / seg), z + r * math.sin(2 * math.pi * i / seg)) for i in range(seg)]
        for i in range(seg):
            a, b = pts[i], pts[(i + 1) % seg]
            mx, mz = (a[0] + b[0]) / 2 - x, (a[1] + b[1]) / 2 - z
            s.poly(k, [(a[0], y0, a[1]), (b[0], y0, b[1]), (b[0], y0 + h, b[1]), (a[0], y0 + h, a[1])], (mx, 0, mz))
        s.poly(k, [(p[0], y0 + h, p[1]) for p in pts], (0, 1, 0))
        s.poly(k, [(p[0], y0, p[1]) for p in pts], (0, -1, 0))

    # --- openings
    def reveal(s, k, e, u0, u1, y0, y1, dep, sides='lrtb'):
        """4 inner faces of an opening u0..u1 x y0..y1, from the wall plane (d=0) back to d=-dep"""
        P = e.P
        if 'l' in sides: s.poly(k, [P(u0, y0, 0), P(u0, y0, -dep), P(u0, y1, -dep), P(u0, y1, 0)], (e.tx, 0, e.tz))
        if 'r' in sides: s.poly(k, [P(u1, y0, 0), P(u1, y0, -dep), P(u1, y1, -dep), P(u1, y1, 0)], (-e.tx, 0, -e.tz))
        if 'b' in sides: s.poly(k, [P(u0, y0, 0), P(u1, y0, 0), P(u1, y0, -dep), P(u0, y0, -dep)], (0, 1, 0))
        if 't' in sides: s.poly(k, [P(u0, y1, 0), P(u1, y1, 0), P(u1, y1, -dep), P(u0, y1, -dep)], (0, -1, 0))

    def glass_key(s, litP, base='glass'):
        return base + ('Lit' if s.rng.random() < litP else '')

    def window(s, e, u0, u1, y0, y1, w, litP=0.35):
        """window unit in opening u0..u1 x y0..y1. w (dict): rec (glass plane depth), frame (mat key), fw, fd,
        mv: list of u fractions (or int count) of vertical mullions, mh: list of y fractions of transoms, mw,
        panels: [(fu0, fv0, fu1, fv1, matkey)] opaque infill in the glass plane, glass: base glass key,
        ledge: {k, h, out, ext} projecting sill, head: {k, h, out, ext} lintel, reveal: mat key (or None)"""
        rec = w.get('rec', 0.15); fk = w.get('frame', 'frame'); fw = w.get('fw', 0.06); fd = w.get('fd', 0.07)
        z = w.get('zone') or zone(y0)
        if w.get('reveal', 'wall') is not None:
            s.reveal(w.get('reveal_k', w.get('wallk')), e, u0, u1, y0, y1, rec)
        d = -rec
        # glazing / panels in the glass plane (one glass key per window so lit windows read whole)
        gk = s.glass_key(litP, w.get('glass', 'glass'))
        if z == 'C':                                   # inset panel only
            pan = w.get('panels', [])
            if pan and w.get('c_panels', True):        # keep large opaque infill (it changes the read colour)
                for (a, b, c, dd, mk) in pan:
                    if (c - a) * (dd - b) > 0.12: s.lquad(mk, e, u0 + a * (u1 - u0), u0 + c * (u1 - u0), y0 + b * (y1 - y0), y0 + dd * (y1 - y0), d + 0.002)
            s.lquad(gk, e, u0, u1, y0, y1, d)
            if w.get('c_frame', True):                 # simple frame: front ring only (frame colour reads from the ground)
                df = d + fd
                s.lquad(fk, e, u0, u1, y0, y0 + fw, df); s.lquad(fk, e, u0, u1, y1 - fw, y1, df)
                s.lquad(fk, e, u0, u0 + fw, y0 + fw, y1 - fw, df); s.lquad(fk, e, u1 - fw, u1, y0 + fw, y1 - fw, df)
            return
        pan = w.get('panels', [])
        W_, H_ = u1 - u0, y1 - y0
        if not pan:
            s.lquad(gk, e, u0, u1, y0, y1, d)
        else:
            # split the opening into the panel rects and glass remainder rows (panels are full-width rows or columns)
            rects = [(u0 + a * W_, y0 + b * H_, u0 + c * W_, y0 + dd * H_, mk) for (a, b, c, dd, mk) in pan]
            for (pu0, pv0, pu1, pv1, mk) in rects: s.lquad(mk, e, pu0, pu1, pv0, pv1, d + 0.002)
            s.lquad(gk, e, u0, u1, y0, y1, d)   # glass behind (panels sit 2 mm in front)
        # frame ring (front + inner faces)
        P = e.P; df, db = d + fd, d - 0.01
        s.lquad(fk, e, u0, u1, y0, y0 + fw, df); s.lquad(fk, e, u0, u1, y1 - fw, y1, df)
        s.lquad(fk, e, u0, u0 + fw, y0 + fw, y1 - fw, df); s.lquad(fk, e, u1 - fw, u1, y0 + fw, y1 - fw, df)
        a0, a1, b0, b1 = u0 + fw, u1 - fw, y0 + fw, y1 - fw
        s.poly(fk, [P(a0, b0, df), P(a0, b0, db), P(a0, b1, db), P(a0, b1, df)], (e.tx, 0, e.tz))
        s.poly(fk, [P(a1, b0, df), P(a1, b0, db), P(a1, b1, db), P(a1, b1, df)], (-e.tx, 0, -e.tz))
        s.poly(fk, [P(a0, b0, df), P(a1, b0, df), P(a1, b0, db), P(a0, b0, db)], (0, 1, 0))
        s.poly(fk, [P(a0, b1, df), P(a1, b1, df), P(a1, b1, db), P(a0, b1, db)], (0, -1, 0))
        mw = w.get('mw', 0.05)
        mv = w.get('mv', [])
        if isinstance(mv, int): mv = [(i + 1) / (mv + 1) for i in range(mv)]
        for f in mv:
            u = u0 + f * W_
            s.lbox(fk, e, u - mw / 2, u + mw / 2, b0, b1, d, d + fd * 0.8, skip=('back', 'top', 'bot'))
        for f in (w.get('mh', []) if z == 'A' else []):
            y = y0 + f * H_
            s.lbox(fk, e, a0, a1, y - mw / 2, y + mw / 2, d, d + fd * 0.8, skip=('back', 'l', 'r'))
        sl = w.get('ledge')
        if sl:
            ext = sl.get('ext', 0.05)
            s.lbox(sl.get('k', 'trim'), e, u0 - ext, u1 + ext, y0 - sl.get('h', 0.06), y0, -rec, sl.get('out', 0.05), skip=('back',))
        hd = w.get('head')
        if hd:
            ext = hd.get('ext', 0.1)
            s.lbox(hd.get('k', 'trim'), e, u0 - ext, u1 + ext, y1, y1 + hd.get('h', 0.2), 0, hd.get('out', 0.03), skip=('back', 'bot'))

    def punched(s, e, u0, u1, y0, y1, cols, rows, win, wallk, litP=0.35, d=0.0):
        """wall u0..u1 x y0..y1 with cols x rows openings centred in their cells (the JS kit's B.punched).
        win: dict (w, h, sill, + window() keys) or callable (c, r) -> dict | None (None = solid cell)."""
        if u1 - u0 < 1e-3 or y1 - y0 < 1e-3: return
        bw, fh = (u1 - u0) / cols, (y1 - y0) / rows
        es = e if abs(d) < 1e-6 else e.sub(0, e.len, d)
        for r in range(rows):
            for c in range(cols):
                cu0, cu1, cy0, cy1 = u0 + c * bw, u0 + (c + 1) * bw, y0 + r * fh, y0 + (r + 1) * fh
                w = win(c, r) if callable(win) else win
                if not w: s.lquad(wallk, es, cu0, cu1, cy0, cy1); continue
                wu0 = cu0 + (bw - w['w']) / 2 + w.get('du', 0); wu1 = wu0 + w['w']
                wy0 = cy0 + w.get('sill', 0.8); wy1 = min(cy1, wy0 + w['h'])
                s.lquad(wallk, es, cu0, wu0, cy0, cy1); s.lquad(wallk, es, wu1, cu1, cy0, cy1)
                s.lquad(wallk, es, wu0, wu1, cy0, wy0); s.lquad(wallk, es, wu0, wu1, wy1, cy1)
                ww = {k: v for k, v in w.items() if k not in ('w', 'h', 'sill', 'du')}; ww.setdefault('wallk', wallk)
                s.window(es, wu0, wu1, wy0, wy1, ww, litP)

    def opening(s, e, u0, u1, y0, y1, w, wallk, litP=0.35):
        """single window in an existing wall region (caller builds the wall around it)"""
        ww = dict(w); ww.setdefault('wallk', wallk)
        s.window(e, u0, u1, y0, y1, ww, litP)

    def curtain(s, e, u0, u1, y0, y1, mod=1.5, rows=1, trans=(), litP=0.45, glass='glass', frame='frame',
                mw=0.07, md=0.14, rec=0.06, cols=None, spandrel=None):
        """curtain wall: glass cells (rec behind the face) + protruding mullion/transom boxes.
        rows: number of storey rows (transom at each row line); trans: extra transom fractions inside each row.
        spandrel: (fv0, fv1, matkey) opaque band inside each row."""
        if u1 - u0 < 0.05 or y1 - y0 < 0.05: return
        cols = cols or max(1, round((u1 - u0) / mod))
        bw, fh = (u1 - u0) / cols, (y1 - y0) / rows
        for r in range(rows):
            ry0 = y0 + r * fh
            for c in range(cols):
                cu0 = u0 + c * bw
                s.lquad(s.glass_key(litP, glass), e, cu0, cu0 + bw, ry0, ry0 + fh, -rec)
                if spandrel:
                    for sp in (spandrel if isinstance(spandrel, list) else [spandrel]):
                        s.lquad(sp[2], e, cu0, cu0 + bw, ry0 + sp[0] * fh, ry0 + sp[1] * fh, -rec + 0.003)
        # mullions (full height), transoms between. Detail by height: boxes below ZC, flat front strips above
        # (same width/colour read from the ground), in-row transoms only below ZC.
        ys_split = [y for y in (y0, min(max(ZC, y0), y1), y1)]
        for c in range(cols + 1):
            u = u0 + c * bw; ua, ub = max(u0, u - mw / 2), min(u1, u + mw / 2)
            if ys_split[1] > y0: s.lbox(frame, e, ua, ub, y0, ys_split[1], -rec, md - rec, skip=('back',))
            if y1 > ys_split[1]: s.lquad(frame, e, ua, ub, ys_split[1], y1, md * 0.5 - rec)
        ys = []
        for r in range(rows + 1):
            ys.append(y0 + r * fh)
            if r < rows:
                for f in trans:
                    yy = y0 + (r + f) * fh
                    if yy < ZC: ys.append(yy)
        for y in ys:
            yb, yt = max(y0, y - mw / 2), min(y1, y + mw / 2)
            if yb >= ZC:
                s.lquad(frame, e, u0, u1, yb, yt, md * 0.5 - rec + 0.002); continue
            for c in range(cols):
                s.lbox(frame, e, u0 + c * bw + mw / 2, u0 + (c + 1) * bw - mw / 2, yb, yt, -rec, md * 0.85 - rec,
                       skip=('back', 'l', 'r'))

    def text(s, k, e, body, u, y, size, d=0.02, align='CENTER', extrude=0.01, font=None):
        cu = bpy.data.curves.new('txt', 'FONT'); cu.body = body; cu.size = size
        cu.align_x = align; cu.align_y = 'BOTTOM'; cu.extrude = extrude
        if font: cu.font = font
        o = bpy.data.objects.new('txt', cu); bpy.context.scene.collection.objects.link(o)
        dg = bpy.context.evaluated_depsgraph_get()
        me = bpy.data.meshes.new_from_object(o.evaluated_get(dg))
        # local text: X right, Y up, Z toward viewer -> game: X -> t, Y -> up, Z -> n
        org = e.P(u, y, d + extrude)
        V, F = s._bucket(k); i0 = len(V)
        for v in me.vertices:
            x, yy, z = v.co
            V.append((org[0] + e.tx * x + e.nx * z, org[1] + yy, org[2] + e.tz * x + e.nz * z))
        # mapping (X,Y,Z) -> (t, up, n) is a proper rotation iff t x up = n... t x up = (tz*?)
        tv, up, nv = Vector((e.tx, 0, e.tz)), Vector((0, 1, 0)), Vector((e.nx, 0, e.nz))
        flip = tv.cross(up).dot(nv) < 0
        for p in me.polygons:
            idx = [i0 + i for i in p.vertices]
            F.append(tuple(reversed(idx)) if flip else tuple(idx))
        bpy.data.objects.remove(o); bpy.data.curves.remove(cu); bpy.data.meshes.remove(me)

    # --- output
    def build(s, coll_name=None):
        """one mesh object per material in collection <slug>_export, box-projected metre UVs. Returns (meshes, tris)."""
        sc = bpy.context.scene
        coll = bpy.data.collections.new(coll_name or (s.slug + '_export')); sc.collection.children.link(coll)
        tris = 0; n = 0
        for k, (V, F) in s.acc.items():
            if not F: continue
            m = s.M[k]
            sc_uv = m.get('uvscale', 1.0)
            me = bpy.data.meshes.new(f'{s.slug}:{m.name}')
            me.from_pydata([(x, -z, y) for (x, y, z) in V], [], F)
            me.validate(clean_customdata=False)
            bm = bmesh.new(); bm.from_mesh(me)
            bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0004)
            bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=1e-5)
            uv = bm.loops.layers.uv.new('UVMap')
            for f in bm.faces:
                nn = f.normal; ax = max(range(3), key=lambda q: abs(nn[q]))
                for l in f.loops:
                    p = l.vert.co
                    if ax == 2: l[uv].uv = (p.x / sc_uv, p.y / sc_uv)
                    elif ax == 0: l[uv].uv = (p.y / sc_uv * (1 if nn.x > 0 else -1), p.z / sc_uv)
                    else: l[uv].uv = (p.x / sc_uv * (-1 if nn.y > 0 else 1), p.z / sc_uv)
            tris += sum(len(f.verts) - 2 for f in bm.faces)
            bm.to_mesh(me); bm.free()
            me.materials.append(m)
            o = bpy.data.objects.new(f'{s.slug}:{m.name}', me); coll.objects.link(o)
            n += 1
        return n, tris


def brick_map(name, hexcol, mortar='#bdb3a8', T=2.4, N=512, seed=3, var=0.045):
    """running-bond modular brick (203 x 67 mm courses incl. 10 mm joints), T x T m tile, per-brick tone variation"""
    import numpy as np
    rng = np.random.default_rng(seed); px = N / T
    base = np.array(hexlin(hexcol)) ** (1 / 2.2); mo = np.array(hexlin(mortar)) ** (1 / 2.2)
    rows = int(round(T / 0.0667)); cols = int(round(T / 0.2033))
    rh, cw = N / rows, N / cols
    yy, xx = np.mgrid[0:N, 0:N]
    r = (yy / rh).astype(int)
    off = np.where(r % 2 == 1, cw / 2, 0)
    c = ((xx + off) / cw).astype(int) % cols
    tone = rng.normal(1.0, var, (rows + 1, cols + 1))
    f = tone[r, c] * rng.normal(1.0, 0.015, (N, N))
    joint = ((yy % rh) < max(1.0, 0.010 * px)) | (((xx + off) % cw) < max(1.0, 0.010 * px))
    img = np.zeros((N, N, 3))
    for k in range(3): img[:, :, k] = np.where(joint, mo[k], base[k] * f)
    return make_image(name, img)
