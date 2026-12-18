"""Curry Student Center interior: georeference + plan access (OWNED BY THE CURRY LEAD; zones import it read-only).

Plan coordinates (u, v) are the exterior module's local frame (src/world/b/core/curry-student-center.js):
  u along the south facade from the SW corner (127.4, 113.5) toward ENE, v toward NNW, metres.
World (game) coords: x east, z south, y up.  W(u, v) = O + u*TU + v*NV  (rotation only, scale 1).

Zone scripts get this module as `G` in build(bk, G, M) and should only use:
  G.PLAN                       parsed research/interiors/curry-student-center/plan.json
  G.Y(name)                    level height (plan.json levels), e.g. G.Y('upper')
  G.W(u, v) -> (x, z)          plan -> world;  G.UV(x, z) -> (u, v)  world -> plan
  G.ubox(name, mat, u0, u1, y0, y1, v0, v1)      box aligned with the building grid
  G.uprism(name, mat, poly_uv, y0, y1)           vertical prism from a plan polygon (VISIBLE ONLY: never for COL_/WALK_, the runtime uses its world AABB)
  G.useg(name, mat, a, b, t, y0, y1, side=1)      oriented wall box along a plan segment (use this for COL_ walls)
  G.pip(u, v, poly)                              point in plan polygon
  G.utext(name, mat, text, u, v, y, facing, size, depth=0.02, align='CENTER')  extruded text, front faces `facing` (plan unit vector)
  G.room(id) / G.door(id) / G.stair(id)          plan.json records
  G.ROT                         rotation (rad, game convention) of the building grid
"""
import json, math, os, pathlib

ROOT = pathlib.Path(__file__).resolve().parents[4]
PLAN_PATH = ROOT / 'research/interiors/curry-student-center/plan.json'
PLAN = json.loads(PLAN_PATH.read_text())

# exterior module constants (copied verbatim, read-only source of truth)
O = (127.4, 113.5)
TU = (0.8813619, -0.47244174)
NV = (-0.47244174, -0.8813619)
ROT = math.atan2(-TU[1], TU[0])   # game rotY whose local +x = TU and local +z = -NV (south)

def W(u, v):
    return (O[0] + TU[0] * u + NV[0] * v, O[1] + TU[1] * u + NV[1] * v)

def UV(x, z):
    dx, dz = x - O[0], z - O[1]
    return (dx * TU[0] + dz * TU[1], dx * NV[0] + dz * NV[1])

def Y(name):
    return PLAN['levels'][name]['y']

def room(rid):
    return next(r for r in PLAN['rooms'] if r['id'] == rid)

def door(did):
    return next(d for d in PLAN['doors'] if d['id'] == did)

def stair(sid):
    return next(s for s in PLAN['stairs'] if s['id'] == sid)

def pip(u, v, poly):
    """point-in-polygon in plan coords"""
    inside = False; n = len(poly)
    for i in range(n):
        (a, b), (c, d) = poly[i], poly[(i + 1) % n]
        if (b > v) != (d > v) and u < a + (v - b) * (c - a) / (d - b): inside = not inside
    return inside

_bk = None
def bind(bk):
    global _bk
    _bk = bk

def ubox(name, mat, u0, u1, y0, y1, v0, v1):
    """Box spanning u0..u1, v0..v1 (plan), y0..y1 (world). Local +X of the object = +u (for STAIR_: rises toward +u)."""
    if u1 < u0: u0, u1 = u1, u0
    if v1 < v0: v0, v1 = v1, v0
    cx, cz = W((u0 + u1) / 2, (v0 + v1) / 2)
    w, d = u1 - u0, v1 - v0
    return _bk.box(name, mat, cx - w / 2, cx + w / 2, y0, y1, cz - d / 2, cz + d / 2, rot_y=ROT)

def ubox_dir(name, mat, u0, u1, y0, y1, v0, v1, rise):
    """Box whose local +X points along plan direction `rise` ((1,0),(-1,0),(0,1),(0,-1)); use for STAIR_ ramps."""
    if u1 < u0: u0, u1 = u1, u0
    if v1 < v0: v0, v1 = v1, v0
    cx, cz = W((u0 + u1) / 2, (v0 + v1) / 2)
    du, dv = u1 - u0, v1 - v0
    ang = {(1, 0): 0.0, (0, 1): math.pi / 2, (-1, 0): math.pi, (0, -1): -math.pi / 2}[tuple(rise)]
    # plan +v is world direction NV; rotating local +x from TU toward NV is +90 deg in game rotY convention
    w, d = (du, dv) if rise[1] == 0 else (dv, du)
    return _bk.box(name, mat, cx - w / 2, cx + w / 2, y0, y1, cz - d / 2, cz + d / 2, rot_y=ROT + ang)

def useg(name, mat, a, b, t, y0, y1, side=1):
    """Oriented box (wall) along plan segment a->b, thickness t to the LEFT of a->b (side=1; CCW outline = inside) or right (side=-1).
    Correct for COL_ helpers on any angle (the runtime reads the object's oriented bbox)."""
    (u0, v0), (u1, v1) = a, b
    du, dv = u1 - u0, v1 - v0; L = math.hypot(du, dv)
    ex, ev = du / L, dv / L; nu, nv = -ev * side, ex * side
    cu, cv = (u0 + u1) / 2 + nu * t / 2, (v0 + v1) / 2 + nv * t / 2
    cx, cz = W(cu, cv)
    dx = ex * TU[0] + ev * NV[0]; dz = ex * TU[1] + ev * NV[1]
    r = math.atan2(-dz, dx)
    return _bk.box(name, mat, cx - L / 2, cx + L / 2, y0, y1, cz - t / 2, cz + t / 2, rot_y=r)

def uprism(name, mat, poly_uv, y0, y1):
    return _bk.prism(name, mat, [W(u, v) for u, v in poly_uv], y0, y1)

def utext(name, mat, text, u, v, y, facing, size, depth=0.02, align='CENTER'):
    """Extruded text (converted to mesh). Baseline centre at plan (u,v), height y (bottom of glyphs), readable from `facing`."""
    import bpy
    bpy.ops.object.text_add(location=(0, 0, 0))
    o = bpy.context.active_object
    o.data.body = text
    o.data.size = size
    o.data.extrude = depth / 2
    o.data.align_x = align
    o.data.align_y = 'BOTTOM'
    if mat is not None: o.data.materials.append(mat)
    o.rotation_euler = (math.pi / 2, 0, 0)   # stand up: text faces Blender -Y (= game +z) by default
    bpy.ops.object.convert(target='MESH')
    o = bpy.context.active_object
    o.name = name
    # orientation: text normal currently = game +z (south). Want normal = world direction of plan vector `facing`.
    fx = facing[0] * TU[0] + facing[1] * NV[0]
    fz = facing[0] * TU[1] + facing[1] * NV[1]
    # rotate about vertical so that (0, +1) in game xz goes to (fx, fz): game rotY r maps local +z to (sin r, cos r)
    r = math.atan2(fx, fz)
    x, z = W(u, v)
    o.rotation_euler = (math.pi / 2, 0, r)
    o.location = (x, -z, y)
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    return o

def door_world(d):
    """(out, in) dicts for registerInterior: out = 1.3 m outside the door, in = 1.2 m inside the inner face."""
    nu, nv = d['n']
    ou, ov = d['u'] + nu * 1.3, d['v'] + nv * 1.3
    iu0 = d.get('inner_u', d['u'])
    iu, iv = (iu0 - nu * 1.2, d['v'] - nv * 1.2) if nu else (d['u'], d['v'] - nv * 1.2)
    ox, oz = W(ou, ov); ix, iz = W(iu, iv)
    # yaw (rad): 0 = north (-z), pi/2 = west (-x). facing direction (dx,dz) -> yaw = atan2(-dx, -dz)
    def yaw(du, dv):
        dx = du * TU[0] + dv * NV[0]; dz = du * TU[1] + dv * NV[1]
        return math.atan2(-dx, -dz)
    return ({'x': round(ox, 2), 'z': round(oz, 2), 'yaw': round(yaw(-nu, -nv), 3)},
            {'x': round(ix, 2), 'z': round(iz, 2), 'yaw': round(yaw(-nu, -nv), 3)})

if __name__ == '__main__':
    # control points: exterior footprint corners (plan) -> world, compared with OSM/exterior world coords
    ctrl = [((0, 0), (127.4, 113.5)), ((50.4, 0), None), ((48.9, 58.1), (143.1, 39.2)), ((2.3, 58.7 - 1.3), (102.3, 61.8))]
    for (u, v), ref in ctrl:
        x, z = W(u, v)
        print(f'({u},{v}) -> ({x:.2f},{z:.2f})', '' if ref is None else f'ref {ref} err {math.hypot(x - ref[0], z - ref[1]):.2f} m')
    for d in PLAN['doors']:
        o, i = door_world(d); print(d['id'], 'out', o, 'in', i)
