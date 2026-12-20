"""Shared geometry helpers for all Snell zones (owned by the Snell lead; request changes through the lead).
All coordinates are WORLD game metres (x east, z south, y up). Every helper takes a name prefix: use your zone
prefix (F1_, F2_, VC_, FU_ ...). Colliders/walkables follow research/interiors/tools/bkit.py naming:
COL_<prefix>... (oriented box -> ctx.colliders.addBox), WALK_<prefix>... (top face -> walkable), STAIR_<prefix>... (ramp
rising along local +X).
"""
import math
import bkit as bk

_n = {}

def box(name, material, x0, x1, y0, y1, z0, z1, rot_y=0.0):
    """Same contract as bkit.box (world coords, rot_y about the box centre) but built with the data API: bpy.ops calls
    get slower with every object in the scene, this stays O(1). Use kit.box, not bk.box, for anything numerous."""
    import bpy
    cx, cy, cz = (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2
    hx, hy, hz = abs(x1 - x0) / 2, abs(z1 - z0) / 2, abs(y1 - y0) / 2     # blender x, y(=-z), z(=y) half sizes
    v = [(-hx, -hy, -hz), (hx, -hy, -hz), (hx, hy, -hz), (-hx, hy, -hz), (-hx, -hy, hz), (hx, -hy, hz), (hx, hy, hz), (-hx, hy, hz)]
    f = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    if name.startswith(('COL_', 'WALK_', 'STAIR_')):   # helpers share one unit cube (scale carries the size)
        me = bpy.data.meshes.get('_unit_helper')
        if me is None:
            me = bpy.data.meshes.new('_unit_helper')
            me.from_pydata([(x * 0.5, y * 0.5, z * 0.5) for x, y, z in [(-1, -1, -1), (1, -1, -1), (1, 1, -1), (-1, 1, -1), (-1, -1, 1), (1, -1, 1), (1, 1, 1), (-1, 1, 1)]], [], f); me.update()
        o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
        o.location = (cx, -cz, cy); o.rotation_euler = (0, 0, rot_y); o.scale = (2 * hx, 2 * hy, 2 * hz)
        return o
    me = bpy.data.meshes.new(name); me.from_pydata(v, [], f); me.update()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    o.location = (cx, -cz, cy); o.rotation_euler = (0, 0, rot_y)
    if material is not None: me.materials.append(material)
    return o

def uid(prefix):
    _n[prefix] = _n.get(prefix, 0) + 1
    return f'{prefix}{_n[prefix]:03d}'

def seg_box(name, mat, a, b, y0, y1, t, col=False, off=0.0):
    """Box along segment a->b (world xz), thickness t centred on the segment (shifted `off` along the left normal)."""
    dx, dz = b[0] - a[0], b[1] - a[1]
    L = math.hypot(dx, dz)
    if L < 0.02: return None
    ux, uz = dx / L, dz / L
    nx, nz = -uz, ux
    cx, cz = (a[0] + b[0]) / 2 + nx * off, (a[1] + b[1]) / 2 + nz * off
    r = math.atan2(-dz, dx)
    o = None
    if mat is not None:
        o = box(name, mat, cx - L / 2, cx + L / 2, y0, y1, cz - t / 2, cz + t / 2, rot_y=r)
    if col:
        box('COL_' + name, None, cx - L / 2, cx + L / 2, y0, y1, cz - max(t, 0.2) / 2, cz + max(t, 0.2) / 2, rot_y=r)
    return o

def wall(prefix, mat, pts, y0, y1, t=0.15, col=True, gaps=()):
    """Polyline wall. gaps: list of (seg_index, s0, s1) metre ranges along that segment left open (doors)."""
    for i in range(len(pts) - 1):
        a, b = pts[i], pts[i + 1]
        L = math.hypot(b[0] - a[0], b[1] - a[1])
        cuts = sorted([(s0, s1) for (k, s0, s1) in gaps if k == i])
        s = 0.0
        for (s0, s1) in cuts + [(L, L)]:
            if s0 - s > 0.02:
                pa = lerp(a, b, s / L); pb = lerp(a, b, s0 / L)
                seg_box(uid(prefix + 'wall_'), mat, pa, pb, y0, y1, t, col=col)
            s = max(s, s1)

def lerp(a, b, t):
    return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)

def along(a, b, s):
    L = math.hypot(b[0] - a[0], b[1] - a[1]); return lerp(a, b, s / L)

def slab(name, mat, poly, y0, y1):
    """Visible horizontal slab from a world polygon (no collider)."""
    pts = list(poly)
    if len(pts) > 2 and pts[0] == pts[-1]: pts = pts[:-1]
    return bk.prism(name, mat, pts, y0, y1)

def walk_tiles(prefix, shp, y, U, N, step=1.5, du=1.0):
    """Cover a shapely polygon (holes allowed, e.g. envelope - G.holes(f)) with WALK_ rectangles aligned to the building
    frame (U, N). Top face at y. Each strip (width `step` along N) is cut along U at every vertex of the shape and at least
    every `du` metres; each cell becomes its bounding rectangle, and neighbouring cells with the same N-extent are merged.
    So frame-aligned holes (stair shafts) are left exactly open, and slanted edges overshoot by at most ~du * slope."""
    from shapely.geometry import box as sbox
    from shapely import affinity
    import math as m
    ang = m.degrees(m.atan2(U[1], U[0]))
    loc = affinity.rotate(shp, -ang, origin=(0, 0))          # frame coords: x = u along U, y = n along N
    minx, miny, maxx, maxy = loc.bounds
    def verts(g):
        for gg in getattr(g, 'geoms', [g]):
            if gg.geom_type != 'Polygon': continue
            for ring in [gg.exterior, *gg.interiors]:
                for p in ring.coords: yield p[0]
    r = m.atan2(-U[1], U[0])
    k = 0
    yv = miny
    while yv < maxy - 1e-6:
        y2 = min(maxy, yv + step)
        strip = loc.intersection(sbox(minx - 1, yv, maxx + 1, y2))
        if strip.is_empty: yv = y2; continue
        sx0, _, sx1, _ = strip.bounds
        cuts = sorted(set([round(x, 4) for x in verts(strip)] + [sx0 + i * du for i in range(int((sx1 - sx0) / du) + 1)] + [sx1]))
        def emit(rr):
            nonlocal k
            u0, u1, n0, n1 = rr
            if (u1 - u0) * (n1 - n0) < 0.02: return
            cu, cn = (u0 + u1) / 2, (n0 + n1) / 2
            cx = U[0] * cu + N[0] * cn; cz = U[1] * cu + N[1] * cn
            box(f'WALK_{prefix}{k:03d}', None, cx - (u1 - u0) / 2, cx + (u1 - u0) / 2, y - 0.1, y, cz - (n1 - n0) / 2, cz + (n1 - n0) / 2, rot_y=r)
            k += 1
        runs = {}    # (n0, n1) rounded -> [u0, u1, n0, n1] still open
        for a, b in zip(cuts, cuts[1:]):
            if b - a < 1e-3: continue
            cell = strip.intersection(sbox(a, yv - 1, b, y2 + 1))
            nxt = {}
            for g in getattr(cell, 'geoms', [cell]):
                if g.is_empty or g.area < 0.005 or g.geom_type != 'Polygon': continue
                gx0, gy0, gx1, gy1 = g.bounds
                key = (round(gy0, 2), round(gy1, 2))
                if key in runs and abs(runs[key][1] - gx0) < 1e-3:
                    rr = runs.pop(key); rr[1] = gx1; nxt[key] = rr
                else:
                    nxt[key] = [gx0, gx1, gy0, gy1]
            for rr in runs.values(): emit(rr)
            runs = nxt
        for rr in runs.values(): emit(rr)
        yv = y2
    return k

def window_wall(prefix, wall_mat, win_mat, a, b, y0, y1, windows, t=0.2, off=0.0, col=True):
    """Wall a->b with rectangular window openings [(s0, s1, wy0, wy1), ...] (s = metres from a). Pane set mid-wall."""
    L = math.hypot(b[0] - a[0], b[1] - a[1])
    wins = sorted(windows)
    # solid pieces between windows (full height) and above/below each window
    s = 0.0
    for (s0, s1, wy0, wy1) in wins + [(L, L, y0, y0)]:
        s0, s1 = max(0, s0), min(L, s1)
        if s0 - s > 0.02:
            seg_box(uid(prefix + 'pw_'), wall_mat, along(a, b, s), along(a, b, s0), y0, y1, t, off=off)
        if s1 - s0 > 0.02:
            pa, pb = along(a, b, s0), along(a, b, s1)
            if wy0 - y0 > 0.02: seg_box(uid(prefix + 'pw_'), wall_mat, pa, pb, y0, wy0, t, off=off)
            if y1 - wy1 > 0.02: seg_box(uid(prefix + 'pw_'), wall_mat, pa, pb, wy1, y1, t, off=off)
            seg_box(uid(prefix + 'win_'), win_mat, pa, pb, wy0, wy1, 0.03, off=off)
        s = max(s, s1)
    if col:
        seg_box(uid(prefix + 'pcol_'), None, a, b, y0, y1, max(t, 0.2), col=True, off=off)

def cyl(name, material, x, z, r0, r1, y0, y1, seg=16):
    """Vertical (truncated) cone/cylinder: radius r0 at y0, r1 at y1."""
    import bpy, bmesh
    me = bpy.data.meshes.new(name); bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r0, radius2=r1, depth=y1 - y0)
    bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    o.location = (x, -z, (y0 + y1) / 2)
    if material is not None: me.materials.append(material)
    return o

def text(name, material, s, a, b, y, size, off=0.0, depth=0.02, res=2):
    """Flat text on the vertical plane of segment a->b (reads left->right from the side the left normal points to),
    baseline at height y, centred on the segment, shifted `off` along the left normal. res = curve resolution (default 2, low-poly)."""
    import bpy, math
    cu = bpy.data.curves.new(name, 'FONT'); cu.body = s; cu.size = size; cu.extrude = depth / 2; cu.align_x = 'CENTER'
    cu.resolution_u = res   # curve resolution: 2 keeps a glyph at ~30-60 tris (Blender default 12 = ~300 tris)
    o = bpy.data.objects.new(name, cu); bpy.context.collection.objects.link(o)
    dx, dz = b[0] - a[0], b[1] - a[1]; L = math.hypot(dx, dz); ux, uz = dx / L, dz / L; nx, nz = -uz, ux
    cx, cz = (a[0] + b[0]) / 2 + nx * off, (a[1] + b[1]) / 2 + nz * off
    o.location = (cx, -cz, y)
    # text local X -> segment direction, local Z(up of letters) -> world up; facing = left normal
    o.rotation_euler = (math.pi / 2, 0, math.atan2(-dz, dx))
    if material is not None: cu.materials.append(material)
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
    me = bpy.data.meshes.new_from_object(o)
    o2 = bpy.data.objects.new(name + '_m', me); bpy.context.collection.objects.link(o2)
    o2.location = o.location.copy(); o2.rotation_euler = o.rotation_euler.copy()
    bpy.data.objects.remove(o)
    o2.name = name
    return o2

def _no_holes(shp):
    """Split a shapely (Multi)Polygon into hole-free polygons (cut through every hole's centroid, alternating axes)."""
    from shapely.geometry import LineString, Polygon
    from shapely.ops import split
    out, todo = [], [(g, 0) for g in getattr(shp, 'geoms', [shp]) if g.geom_type == 'Polygon']
    while todo:
        g, depth = todo.pop()
        if g.is_empty or g.area < 0.01: continue
        if not g.interiors or depth > 12:
            out.append(g); continue
        c = Polygon(g.interiors[0]).centroid
        x0, z0, x1, z1 = g.bounds
        cut = LineString([(c.x, z0 - 1), (c.x, z1 + 1)]) if depth % 2 == 0 else LineString([(x0 - 1, c.y), (x1 + 1, c.y)])
        for p in split(g, cut).geoms:
            if p.geom_type == 'Polygon': todo.append((p, depth + 1))
    return out

def slab_shape(prefix, mat, shp, y0, y1, min_area=0.05):
    """Visible horizontal slab from ANY shapely geometry: Polygon/MultiPolygon, holes allowed (e.g. env - G.holes(f)).
    Use it for floors and ceilings that must leave the stair/void openings free. Returns the number of pieces."""
    from shapely.geometry.polygon import orient
    n = 0
    for g in _no_holes(shp.buffer(0)):
        if g.area < min_area: continue
        g = orient(g.simplify(0.01), 1)
        slab(uid(prefix), mat, list(g.exterior.coords), y0, y1); n += 1
    return n
