"""Cabot Center interior shared modelling helpers (OWNED BY THE CABOT LEAD; copied from the Marino kit; zones import it read-only:  import kit as K).
All functions take PLAN coordinates (u, v) (see georef.py) and world heights y. Call K.bind(bk, G) first (the main
script does it). Helper-object naming rules (bkit): COL_* obstacle (oriented bbox), WALK_* walkable slab top
(RECTANGLES ONLY, via walk_rect), STAIR_* ramp rising along local +X (via stair_run).
"""
import math

_bk = None
G = None


def bind(bk, georef):
    global _bk, G
    _bk, G = bk, georef


# ------------------------------------------------------------------ meshes from plan polygons
def _mesh(name, mat, verts, faces):
    import bpy
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces); me.update()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    if mat is not None: me.materials.append(mat)
    return o


def _bv(u, v, y):
    x, z = G.W(u, v)
    return (x, -z, y)        # Blender Z-up (bkit convention)


def slab(name, mat, outer_uv, holes_uv, y0, y1):
    """Horizontal slab between y0 and y1 from a plan polygon with optional holes (list of polygons). Visible only.
    Top/bottom faces are tessellated (mathutils), sides are walls along every loop."""
    from mathutils import Vector
    from mathutils.geometry import tessellate_polygon
    loops = [list(outer_uv)] + [list(h) for h in (holes_uv or [])]
    flat = [p for lp in loops for p in lp]
    tris = tessellate_polygon([[Vector((u, v, 0)) for u, v in lp] for lp in loops])
    n = len(flat)
    verts = [_bv(u, v, y0) for u, v in flat] + [_bv(u, v, y1) for u, v in flat]
    faces = []
    for a, b, c in tris:
        faces.append((a, c, b)); faces.append((a + n, b + n, c + n))
    k = 0
    for lp in loops:
        m = len(lp)
        for i in range(m):
            a, b = k + i, k + (i + 1) % m
            faces.append((a, b, b + n, a + n))
        k += m
    o = _mesh(name, mat, verts, faces)
    import bmesh
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free()
    return o


def ellipse(cu, cv, ru, rv, n=36, rot=0.0):
    """plan polygon of an ellipse (CCW), optional rotation (rad, in plan)"""
    c, s = math.cos(rot), math.sin(rot)
    return [(cu + ru * math.cos(2 * math.pi * k / n) * c - rv * math.sin(2 * math.pi * k / n) * s,
             cv + ru * math.cos(2 * math.pi * k / n) * s + rv * math.sin(2 * math.pi * k / n) * c) for k in range(n)]


def cyl(name, mat, cu, cv, r, y0, y1, seg=16):
    return G.uprism(name, mat, ellipse(cu, cv, r, r, seg), y0, y1)


def wall_loop(name, mat, pts_uv, y0, y1, t=0.12, closed=False, side=1):
    """chain of useg walls along a plan polyline (visible). side=1: thickness to the LEFT of the walking direction."""
    out = []
    m = len(pts_uv) if closed else len(pts_uv) - 1
    for i in range(m):
        a, b = pts_uv[i], pts_uv[(i + 1) % len(pts_uv)]
        if math.hypot(b[0] - a[0], b[1] - a[1]) < 0.02: continue
        out.append(G.useg(f'{name}_{i}', mat, a, b, t, y0, y1, side))
    return out


# ------------------------------------------------------------------ helpers (invisible)
def col_seg(name, a, b, y0, y1, t=0.2, side=1):
    """COL_ obstacle along a plan segment (name must start with COL_<PREFIX>_)."""
    assert name.startswith('COL_'), name
    return G.useg(name, None, a, b, t, y0, y1, side)


def col_poly(name, pts_uv, y0, y1, t=0.2, closed=True):
    """COL_ chain along a polyline/polygon (each segment its own oriented box)."""
    m = len(pts_uv) if closed else len(pts_uv) - 1
    return [col_seg(f'{name}_{i}', pts_uv[i], pts_uv[(i + 1) % len(pts_uv)], y0, y1, t)
            for i in range(m) if math.hypot(pts_uv[(i + 1) % len(pts_uv)][0] - pts_uv[i][0], pts_uv[(i + 1) % len(pts_uv)][1] - pts_uv[i][1]) > 0.02]


def walk_rect(name, u0, u1, v0, v1, y, t=0.1):
    """WALK_ slab whose TOP is at y (plan-aligned rectangle)."""
    assert name.startswith('WALK_'), name
    return G.ubox(name, None, u0, u1, y - t, y, v0, v1)


def stair_run(prefix, M, mat, u0, u1, v0, v1, y0, y1, rise, risers, nosing=None):
    """Straight flight inside the plan rect, rising along plan direction `rise` ((0,1),(0,-1),(1,0),(-1,0)) from y0 to y1.
    Builds `risers` visible solid steps named <prefix>_step_<i> (mat) and ONE helper STAIR_<prefix> ramp (bottom edge
    at the first riser, top edge at the last). prefix must look like 'VC_front_f1'. Returns the step objects."""
    du, dv = rise
    L = (u1 - u0) if du else (v1 - v0)
    tread = L / risers; h = (y1 - y0) / risers
    steps = []
    for i in range(risers):
        a, b = i * tread, (i + 1) * tread
        top = y0 + (i + 1) * h
        if du == 1:   r = (u0 + a, u0 + b if i < risers - 1 else u1, v0, v1)
        elif du == -1: r = (u1 - b, u1 - a, v0, v1)
        elif dv == 1: r = (u0, u1, v0 + a, v0 + b)
        else:         r = (u0, u1, v1 - b, v1 - a)
        steps.append(G.ubox(f'{prefix}_step_{i}', mat, r[0], r[1], max(y0, top - 2 * h), top, r[2], r[3]))
        if nosing is not None:      # thin contrasting nosing strip at the front edge of each tread
            f = 0.05
            nr = {(0, 1): (r[0], r[1], r[2], r[2] + f), (0, -1): (r[0], r[1], r[3] - f, r[3]),
                  (1, 0): (r[0], r[0] + f, r[2], r[3]), (-1, 0): (r[1] - f, r[1], r[2], r[3])}[tuple(rise)]
            G.ubox(f'{prefix}_nose_{i}', nosing, nr[0], nr[1], top, top + 0.005, nr[2], nr[3])
    G.ubox_dir(f'STAIR_{prefix}', None, u0, u1, y0, y1, v0, v1, rise)
    return steps


# ------------------------------------------------------------------ glazing + guards
def glazing(prefix, M, pts_uv, y0, y1, module=1.5, transoms=(), skip=(), mullion=0.07, depth=0.12, glass=True):
    """Curtain glazing along a plan polyline: glass panes (M['glass']) + dark mullions every `module` m along the run
    (+ at every vertex) + horizontal transoms at the given heights + sill/head rails. `skip` = list of (s0, s1)
    arc-length ranges (m from the first point) left open (door openings). Visible only (no COL_: add col_seg)."""
    out = []; s = 0.0
    for i in range(len(pts_uv) - 1):
        a, b = pts_uv[i], pts_uv[i + 1]; L = math.hypot(b[0] - a[0], b[1] - a[1])
        if L < 0.02: continue
        ex, ev = (b[0] - a[0]) / L, (b[1] - a[1]) / L
        P = lambda t: (a[0] + ex * t, a[1] + ev * t)
        cuts = [0.0, L] + [t for sk in skip for t in (sk[0] - s, sk[1] - s) if 0 < t < L]
        cuts = sorted(set(round(c, 4) for c in cuts))
        for j in range(len(cuts) - 1):
            t0, t1 = cuts[j], cuts[j + 1]; mid = s + (t0 + t1) / 2
            if any(sk[0] <= mid <= sk[1] for sk in skip): continue
            if glass: out.append(G.useg(f'{prefix}_g{i}_{j}', M['glass'], P(t0), P(t1), 0.02, y0, y1, 1))
            for yy in (y0, y1 - 0.08) + tuple(transoms):
                out.append(G.useg(f'{prefix}_r{i}_{j}_{yy:.2f}', M['steel_dark'], P(t0), P(t1), depth, yy, yy + 0.08, 1))
        k = math.ceil((s + 0.001) / module) * module
        while k <= s + L + 1e-6:
            t = k - s
            if not any(sk[0] - 0.01 <= k <= sk[1] + 0.01 for sk in skip):
                tc = min(max(t, mullion / 2), L - mullion / 2) if L > mullion else L / 2
                out.append(G.useg(f'{prefix}_m{i}_{k:.1f}', M['steel_dark'], P(tc - min(mullion, L) / 2), P(tc + min(mullion, L) / 2), depth, y0, y1, 1))
            k += module
        s += L
    return out


def guard(prefix, M, pts_uv, y, h=1.07, kind='glass', col=True):
    """Guard/balustrade along a plan polyline at floor height y: 'glass' (glass panel + steel top rail),
    'solid' (stair_white solid parapet 0.12 thick, rounded look by the caller's polyline density), 'mesh' (steel posts +
    a thin steel 'mesh' panel). Adds COL_<prefix> segments 0..1.5 m above y when col=True."""
    out = []
    for i in range(len(pts_uv) - 1):
        a, b = pts_uv[i], pts_uv[i + 1]
        if math.hypot(b[0] - a[0], b[1] - a[1]) < 0.02: continue
        if kind == 'glass':
            out.append(G.useg(f'{prefix}_gl{i}', M['glass'], a, b, 0.02, y, y + h - 0.05))
            out.append(G.useg(f'{prefix}_tr{i}', M['steel_dark'], a, b, 0.06, y + h - 0.05, y + h))
        elif kind == 'solid':
            out.append(G.useg(f'{prefix}_so{i}', M['wall_white'], a, b, 0.12, y, y + h))
        else:
            out.append(G.useg(f'{prefix}_me{i}', M['steel_dark'], a, b, 0.015, y + 0.05, y + h - 0.06))
            out.append(G.useg(f'{prefix}_tr{i}', M['steel_dark'], a, b, 0.05, y + h - 0.06, y + h))
        if col:
            col_seg(f'COL_{prefix}_{i}', a, b, y, y + 1.5, 0.15)
    return out


def cable_rail(prefix, M, pts_uv, y, h=1.07, post=1.5, cables=5, col=True):
    """Cable guard (Marino style): dark steel posts every `post` m, `cables` thin horizontal steel
    bars, and a round-ish wood handrail (0.07 m) on top. COL_<prefix> segments 0..1.5 m above y when col=True."""
    out = []
    for i in range(len(pts_uv) - 1):
        a, b = pts_uv[i], pts_uv[i + 1]; L = math.hypot(b[0] - a[0], b[1] - a[1])
        if L < 0.02: continue
        ex, ev = (b[0] - a[0]) / L, (b[1] - a[1]) / L
        n = max(1, round(L / post))
        for k in range(n + 1):
            t = min(max(L * k / n, 0.03), L - 0.03)
            p = (a[0] + ex * t, a[1] + ev * t)
            out.append(G.useg(f'{prefix}_p{i}_{k}', M['steel_dark'], (p[0] - ex * 0.025, p[1] - ev * 0.025), (p[0] + ex * 0.025, p[1] + ev * 0.025), 0.05, y, y + h - 0.05))
        for c in range(cables):
            yy = y + 0.12 + c * (h - 0.3) / max(1, cables - 1) * 0.9
            out.append(G.useg(f'{prefix}_c{i}_{c}', M['steel_dark'], a, b, 0.012, yy, yy + 0.012))
        out.append(G.useg(f'{prefix}_h{i}', M['wood_light'], a, b, 0.07, y + h - 0.07, y + h))
        if col:
            col_seg(f'COL_{prefix}_{i}', a, b, y, y + 1.5, 0.15)
    return out


def floor_poly(prefix, M, mat, poly_uv, y, holes=(), t=0.4, walk=True, walk_step=None):
    """Visible floor slab (top at y, thickness t) from a plan polygon with holes + WALK_ rectangles covering it.
    WALK_ helpers must be rectangles: pass walk_step=[(u0,u1,v0,v1), ...] explicitly for non-rectangular floors
    (never let a WALK_ rect cover a void)."""
    o = slab(f'{prefix}_floor', mat, poly_uv, holes, y - t, y)
    if walk and walk_step:
        for k, (u0, u1, v0, v1) in enumerate(walk_step):
            walk_rect(f'WALK_{prefix}_{k}', u0, u1, v0, v1, y)
    return o


# ------------------------------------------------------------------ self test (run: python3 -I assets/blender/interiors/cabot-center.py --selftest)
def selftest():
    """Frame checks in Blender: W/UV round trip, ubox extents in plan, ubox_dir local +X = the rise direction, useg side.
    Prints OK/FAIL lines; returns True when everything passes. Creates and deletes temporary objects only."""
    import bpy
    from mathutils import Vector
    ok = True
    err = G.residuals()
    ok &= err < 1e-6
    print('[selftest] control-point round trip max', round(err, 9), 'm')

    def game_dir(o):
        mx = o.matrix_world.to_3x3() @ Vector((1, 0, 0)); gx, gz = mx.x, -mx.y; L = math.hypot(gx, gz)
        return gx / L, gz / L

    def plan_bbox(o):
        uv = [G.UV(v.co.x, -v.co.y) for v in [type('V', (), {'co': o.matrix_world @ p.co}) for p in o.data.vertices]]
        return (min(p[0] for p in uv), max(p[0] for p in uv), min(p[1] for p in uv), max(p[1] for p in uv))

    tmp = []
    o = G.ubox('T_box', None, 10, 12, 0, 1, 20, 21); tmp.append(o)
    bb = plan_bbox(o)
    good = abs(bb[0] - 10) < 0.05 and abs(bb[1] - 12) < 0.05 and abs(bb[2] - 20) < 0.05 and abs(bb[3] - 21) < 0.05
    ok &= good; print('[selftest] ubox plan bbox', tuple(round(c, 3) for c in bb), 'want (10,12,20,21)', 'OK' if good else 'FAIL')
    for rise in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        r = G.ubox_dir('T_rise', None, 10, 12, 0, 1, 20, 24, rise); tmp.append(r)
        gx, gz = game_dir(r)
        want = (rise[0] * G.TU[0] + rise[1] * G.NV[0], rise[0] * G.TU[1] + rise[1] * G.NV[1])
        good = abs(gx - want[0]) < 2e-3 and abs(gz - want[1]) < 2e-3
        bb = plan_bbox(r)
        good &= abs(bb[0] - 10) < 0.1 and abs(bb[1] - 12) < 0.1 and abs(bb[2] - 20) < 0.1 and abs(bb[3] - 24) < 0.1
        ok &= good; print('[selftest] ubox_dir rise', rise, 'local +X ->', (round(gx, 3), round(gz, 3)), 'bbox', tuple(round(c, 2) for c in bb), 'OK' if good else 'FAIL')
    s = G.useg('T_seg', None, (0, 0), (4, 0), 0.5, 0, 1, 1); tmp.append(s)
    bb = plan_bbox(s)
    good = bb[2] > -0.05 and abs(bb[3] - 0.5) < 0.05     # side=1 of (0,0)->(4,0) = +v
    ok &= good; print('[selftest] useg side=1 of +u segment -> v', (round(bb[2], 3), round(bb[3], 3)), 'want (0, 0.5)', 'OK' if good else 'FAIL')
    for t in tmp: bpy.data.objects.remove(t, do_unlink=True)
    d = G.door_world(G.door('quad_main'))
    print('[selftest] quad_main door', d)
    print('[selftest]', 'OK' if ok else 'FAIL')
    return ok
