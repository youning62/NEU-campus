"""Ruggles Station interior: shared geometry helpers (OWNED BY THE RUGGLES LEAD; zones import it read-only:  import kit as K).
Copied from the ISEC kit (same right-handed frame convention; see georef.py).

All inputs are plan (u, v) points (see georef.py) and world y. Every helper takes the object NAME first; follow the zone
prefix rules (zone-common.md). Helpers that create COL_/WALK_/STAIR_ objects only ever create oriented boxes (the runtime
reads each helper's oriented bbox), never prisms.

  K.resample(pts, step)                  -> polyline resampled every ~step m (keeps the ends)
  K.offset(pts, d, toward=None)          -> polyline offset by d; toward=(u,v) picks the side that gets closer to it
  K.oval(cu, cv, a, b, rot=0, n=24)      -> closed polygon (a, b = full axes in m, rot in rad in the plan)
  K.slab(name, mat, outer, holes, y0, y1)        visible slab: polygon with holes (triangulated), sides on every loop
  K.wall_along(name, mat, pts, t, y0, y1, inside=(u,v), col=True)
                                         wall boxes along a polyline, thickness t on the side of `inside`; col=True also
                                         makes COL_<name>_<i> boxes (the name must NOT already start with COL_)
  K.col_along(name, pts, y0, y1, t=0.2, inside=None)   COL_ boxes only (name WITHOUT the COL_ prefix)
  K.walk_fill(name, poly, y, holes=(), step=0.8, top_t=0.05)  WALK_ strips covering a polygon (u-strips, v-intervals)
  K.rail(name, pts, y, h=1.07, glass=None, top=None, post=None, post_step=1.5, col=True)
                                         glass balustrade + top rail (+ posts) along a polyline; COL_ boxes from y..y+h
  K.ribbon(name, mat, pts, y0, y1)       zero-thickness vertical ribbon (double-sided quads) along a polyline (glass)
  K.selftest()                           checks the frame orientation (run: python3 -I assets/blender/interiors/ruggles-station.py --selftest)
"""
import math

G = None
def bind(georef):
    global G
    G = georef

def _seglen(a, b):
    return math.hypot(b[0] - a[0], b[1] - a[1])

def resample(pts, step):
    out = [tuple(pts[0])]
    for a, b in zip(pts, pts[1:]):
        L = _seglen(a, b); n = max(1, int(math.ceil(L / step)))
        for k in range(1, n + 1):
            t = k / n; out.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))
    return out

def offset(pts, d, toward=None):
    def off(s):
        out = []; n = len(pts)
        for i in range(n):
            a = pts[max(0, i - 1)]; b = pts[min(n - 1, i + 1)]
            tu, tv = b[0] - a[0], b[1] - a[1]; L = math.hypot(tu, tv) or 1
            out.append((pts[i][0] - tv / L * d * s, pts[i][1] + tu / L * d * s))
        return out
    A, B = off(1), off(-1)
    if toward is None: return A
    da = min(math.hypot(p[0] - toward[0], p[1] - toward[1]) for p in A)
    db = min(math.hypot(p[0] - toward[0], p[1] - toward[1]) for p in B)
    return A if da <= db else B

def oval(cu, cv, a, b, rot=0.0, n=24):
    c, s = math.cos(rot), math.sin(rot); out = []
    for k in range(n):
        t = 2 * math.pi * k / n; x, y = a / 2 * math.cos(t), b / 2 * math.sin(t)
        out.append((cu + c * x - s * y, cv + s * x + c * y))
    return out

def _area(poly):
    return sum(poly[i][0] * poly[(i + 1) % len(poly)][1] - poly[(i + 1) % len(poly)][0] * poly[i][1] for i in range(len(poly))) / 2

def slab(name, mat, outer, holes, y0, y1):
    """Visible slab y0..y1 from plan polygon `outer` minus `holes` (lists of plan polygons)."""
    import bpy, bmesh
    from mathutils import geometry, Vector
    loops = [list(outer)] + [list(h) for h in holes]
    wl = [[G.W(u, v) for u, v in lp] for lp in loops]
    tris = geometry.tessellate_polygon([[Vector((x, -z, 0)) for x, z in lp] for lp in wl])
    flat = [p for lp in wl for p in lp]
    me = bpy.data.meshes.new(name); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    bm = bmesh.new()
    top = [bm.verts.new((x, -z, y1)) for x, z in flat]; bot = [bm.verts.new((x, -z, y0)) for x, z in flat]
    for t in tris:
        try: bm.faces.new([top[i] for i in t])
        except ValueError: pass
        try: bm.faces.new([bot[i] for i in t[::-1]])
        except ValueError: pass
    k = 0
    for lp in wl:
        n = len(lp)
        for i in range(n):
            j = (i + 1) % n
            try: bm.faces.new((bot[k + i], bot[k + j], top[k + j], top[k + i]))
            except ValueError: pass
        k += n
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    if mat is not None: me.materials.append(mat)
    return o

def _side(a, b, inside):
    if inside is None: return 1
    du, dv = b[0] - a[0], b[1] - a[1]
    nu, nv = -dv, du
    return 1 if (inside[0] - a[0]) * nu + (inside[1] - a[1]) * nv >= 0 else -1

def wall_along(name, mat, pts, t, y0, y1, inside=None, col=True):
    objs = []
    for i, (a, b) in enumerate(zip(pts, pts[1:])):
        if _seglen(a, b) < 1e-3: continue
        s = _side(a, b, inside)
        objs.append(G.useg(f'{name}_{i}', mat, a, b, t, y0, y1, side=s))
        if col: G.useg(f'COL_{name}_{i}', None, a, b, max(t, 0.15), y0, y1, side=s)
    return objs

def col_along(name, pts, y0, y1, t=0.2, inside=None):
    for i, (a, b) in enumerate(zip(pts, pts[1:])):
        if _seglen(a, b) < 1e-3: continue
        G.useg(f'COL_{name}_{i}', None, a, b, t, y0, y1, side=_side(a, b, inside))

def _intervals(poly, u):
    xs = []
    n = len(poly)
    for i in range(n):
        (a, b), (c, d) = poly[i], poly[(i + 1) % n]
        if (a <= u < c) or (c <= u < a):
            xs.append(b + (d - b) * (u - a) / (c - a))
    xs.sort()
    return list(zip(xs[0::2], xs[1::2]))

def walk_fill(name, poly, y, holes=(), step=0.8, top_t=0.05):
    """WALK_ strips (width `step` along u) covering poly minus holes; top at y. Returns the number of strips."""
    us = [p[0] for p in poly]; u0, u1 = min(us), max(us); k = 0
    nst = max(1, int(math.ceil((u1 - u0) / step)))
    for s in range(nst):
        a = u0 + s * (u1 - u0) / nst; b = u0 + (s + 1) * (u1 - u0) / nst; um = (a + b) / 2
        iv = _intervals(poly, um)
        for h in holes:
            hv = _intervals(h, um); new = []
            for (p0, p1) in iv:
                cur = [(p0, p1)]
                for (h0, h1) in hv:
                    nxt = []
                    for (q0, q1) in cur:
                        if h1 <= q0 or h0 >= q1: nxt.append((q0, q1))
                        else:
                            if h0 > q0: nxt.append((q0, h0))
                            if h1 < q1: nxt.append((h1, q1))
                    cur = nxt
                new += cur
            iv = new
        for (p0, p1) in iv:
            if p1 - p0 < 0.3: continue
            # 0.03 m overlap between neighbouring strips (not at the outer u-ends): no float crack at a shared edge (atrium r2)
            oa = 0.03 if s > 0 else 0.0; ob = 0.03 if s < nst - 1 else 0.0
            G.ubox(f'WALK_{name}_{k}', None, a - oa, b + ob, y - top_t, y, p0, p1); k += 1
    return k

def ribbon(name, mat, pts, y0, y1):
    import bpy, bmesh
    me = bpy.data.meshes.new(name); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    bm = bmesh.new()
    lo = [bm.verts.new((G.W(u, v)[0], -G.W(u, v)[1], y0)) for u, v in pts]
    hi = [bm.verts.new((G.W(u, v)[0], -G.W(u, v)[1], y1)) for u, v in pts]
    for i in range(len(pts) - 1):
        bm.faces.new((lo[i], lo[i + 1], hi[i + 1], hi[i]))
    bm.to_mesh(me); bm.free()
    if mat is not None: me.materials.append(mat)
    return o

def rail(name, pts, y, h=1.07, glass=None, top=None, post=None, post_step=1.5, col=True):
    if glass is not None: ribbon(f'{name}_glass', glass, pts, y + 0.05, y + h - 0.05)
    if top is not None:
        for i, (a, b) in enumerate(zip(pts, pts[1:])):
            if _seglen(a, b) < 1e-3: continue
            G.useg(f'{name}_top_{i}', top, a, b, 0.05, y + h - 0.05, y + h, side=1)
    if post is not None:
        for i, (u, v) in enumerate(resample(pts, post_step)):
            G.ubox(f'{name}_post_{i}', post, u - 0.025, u + 0.025, y, y + h, v - 0.025, v + 0.025)
    if col:
        for i, (a, b) in enumerate(zip(pts, pts[1:])):
            if _seglen(a, b) < 1e-3: continue
            G.useg(f'COL_{name}_{i}', None, a, b, 0.1, y, y + h, side=1)

def selftest():
    """Frame orientation checks (prints OK/FAIL)."""
    import bpy
    ok = True
    o = G.ubox_dir('T_rise_v', None, 10, 11, 0, 1, 20, 24, (0, 1))
    # local +X in world (Blender) -> game (x, z = -by)
    mx = o.matrix_world.to_3x3() @ __import__('mathutils').Vector((1, 0, 0))
    gx, gz = mx.x, -mx.y; L = math.hypot(gx, gz)
    want = G.NV
    ok &= abs(gx / L - want[0]) < 1e-3 and abs(gz / L - want[1]) < 1e-3
    print('[selftest] STAIR rise +v ->', (round(gx / L, 3), round(gz / L, 3)), 'want', tuple(round(q, 3) for q in want))
    o2 = G.ubox('T_box', None, 0, 2, 0, 1, 0, 1)
    vs = [o2.matrix_world @ v.co for v in o2.data.vertices]
    uvs = [G.UV(v.x, -v.y) for v in vs]
    us = [round(p[0], 3) for p in uvs]; vv = [round(p[1], 3) for p in uvs]
    ok &= min(us) > -1e-3 and max(us) < 2 + 1e-3 and min(vv) > -1e-3 and max(vv) < 1 + 1e-3
    print('[selftest] ubox u', (min(us), max(us)), 'v', (min(vv), max(vv)))
    for ob in (o, o2): bpy.data.objects.remove(ob, do_unlink=True)
    print('[selftest]', 'OK' if ok else 'FAIL')
    return ok
