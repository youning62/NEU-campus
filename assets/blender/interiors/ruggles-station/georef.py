"""Ruggles Station interior: georeference, levels, door anchors (OWNED BY THE RUGGLES LEAD; zones import it read-only).

Plan coordinates (U, V) are lane A's station frame (src/world/b/columbus/ruggles-station.js, copied in
research/interiors/ruggles-station/uv.py): U along the tracks toward the NE (U = 0 = SW roof edge), V across the tracks
toward the SE (V = 0 = NW facade line on the Forsyth St side). Metres, scale 1.
  World (game) coords: x east, z south, y up.  W(U, V) = O + U*TU + V*NV, with O = P(0, 0), TU = E1, NV = E2.
  The frame is right-handed in (x, z) like ISEC's: an object rotated by G.ROT has local +X = +U and local +Z = +V.
Georeference residuals (research/interiors/ruggles-station/plan.json 'georef'): lane-A footprint vs OSM 0.00 m (n=9);
OSM concourse walkway vs vault axis 1.55 m (n=5); OSM tracks vs U axis 0.37 m (n=13); MBTA GTFS vs OSM elevators 6.4 m
(n=5; GTFS taken as authoritative, +-3 m).

Zone scripts get this module as `G` in build(bk, G, M, K) and should only use:
  G.PLAN / G.GTFS              research/interiors/ruggles-station/plan.json / gtfs_nodes.json (generated; never edit by hand)
  G.Y(name)                    game y of a level (LEVELS below), e.g. G.Y('C') = 4.6
  G.node(id) -> (U, V)         GTFS node position, e.g. G.node('node-138-top')
  G.vert(id) / G.area(key)     plan.json 'vertical' record (S_FORSYTH, ESC138, E851 ...) / 'concourse' polygon in (U, V)
  G.Uc(V), G.VH                vault crest axis U at V, vault half width (lane A)
  G.W(U, V) -> (x, z);  G.UV(x, z) -> (U, V)
  G.ubox(name, mat, u0, u1, y0, y1, v0, v1)      box aligned with the frame (local +X = +U)
  G.ubox_dir(name, mat, u0, u1, y0, y1, v0, v1, rise)   local +X along rise in {(1,0),(-1,0),(0,1),(0,-1)} (STAIR_)
  G.useg(name, mat, a, b, t, y0, y1, side=1)      oriented wall box along a->b (any angle; valid for COL_)
  G.useg_dir(name, mat, a, b, w, y0, y1)          STAIR_ ramp rising from a to b, width w (any angle)
  G.uprism(name, mat, poly_uv, y0, y1)           vertical prism (VISIBLE ONLY: never for COL_/WALK_)
  G.utext(name, mat, text, u, v, y, facing, size, res=2)  low-res extruded text readable from plan direction `facing`
  G.pip(u, v, poly);  G.ROT;  G.yaw_of(du, dv)
"""
import json, math, pathlib

ROOT = pathlib.Path(__file__).resolve().parents[4]
RDIR = ROOT / 'research/interiors/ruggles-station'
PLAN = json.loads((RDIR / 'plan.json').read_text())
GTFS = json.loads((RDIR / 'gtfs_nodes.json').read_text())['nodes']

# lane A frame (copied verbatim from src/world/b/columbus/ruggles-station.js via uv.py; READ ONLY source of truth)
E1 = (0.6740604, -0.7386762); E2 = (0.7386762, 0.6740604); U0 = -304.2227; V0 = 200.9572
TU, NV = E1, E2
O = (E1[0] * U0 + E2[0] * V0, E1[1] * U0 + E2[1] * V0)
ROT = math.atan2(-TU[1], TU[0])          # game rotY whose local +x = TU; local +z = (sin ROT, cos ROT) = NV
VH = 7.35                                # vault half width (lane A)

def Uc(V):
    """vault crest axis (lane A)"""
    return 59.6 - 0.5533 * (V - 5.7)

# ------------------------------------------------------------------ levels (game y). structure.md section 1 (phase 2).
# Real NAVD88 - 3.0. Exceptions are marked: they follow EXISTING walkable game geometry so that stairs connect.
LEVELS = {
    'C': 4.6,          # upper level: concourse, busway landing, vault passage, SE extension (real 7.6 NAVD88)
    'deck': 0.8,       # C deck depth: soffit over the lower busway / OL hall = C - deck = 3.8
    'F': 0.0,          # Forsyth lobby (street)
    'B': 0.25,         # lower busway berths = lane A's bus platform tops (0.25); bus lanes at 0.0
    'grade': 0.0,      # lane A's flat ground (Forsyth St, Ruggles St, SE plaza: real +0 / +3.3 / +1.8, flat in the game)
    'P': -4.45,        # track platforms: FOLLOWS greenline's walkable platforms (real -1.4; request #34). Change only here.
    'P_real': -1.4,
    'T': -5.6,         # top of rail, greenline (real -2.5)
    'soffit_gl': -0.9, # greenline's covered-track soffit (in the way of the OL/CR wells; request #30)
    'roof_soffit': 7.8,    # lane A main-roof soffit now (real ~8.4, request #33)
    'vault_spring': 9.0,   # lane A now (real 11.05, request #33)
    'vault_crest': 15.6,   # lane A now (real 17.5)
}
RISER = 0.17       # real riser height (GTFS stair counts); C->P in the game is 9.05 m: Z2 decides run vs risers

def Y(name):
    return LEVELS[name]

def W(u, v):
    return (O[0] + TU[0] * u + NV[0] * v, O[1] + TU[1] * u + NV[1] * v)

def UV(x, z):
    dx, dz = x - O[0], z - O[1]
    return (dx * TU[0] + dz * TU[1], dx * NV[0] + dz * NV[1])

def node(nid):
    return tuple(GTFS[nid]['uv'])

def vert(vid):
    return next(v for v in PLAN['vertical'] if v['id'] == vid)

def area(key):
    """concourse/lobby polygon (U, V) from plan.json"""
    return [UV(x, z) for x, z in PLAN['concourse'][key]['poly']]

def pip(u, v, poly):
    inside = False; n = len(poly)
    for i in range(n):
        (a, b), (c, d) = poly[i], poly[(i + 1) % n]
        if (b > v) != (d > v) and u < a + (v - b) * (c - a) / (d - b): inside = not inside
    return inside

def bind(bk):
    global _bk
    _bk = bk

def ubox(name, mat, u0, u1, y0, y1, v0, v1):
    if u1 < u0: u0, u1 = u1, u0
    if v1 < v0: v0, v1 = v1, v0
    cx, cz = W((u0 + u1) / 2, (v0 + v1) / 2)
    w, d = u1 - u0, v1 - v0
    return _bk.box(name, mat, cx - w / 2, cx + w / 2, y0, y1, cz - d / 2, cz + d / 2, rot_y=ROT)

def ubox_dir(name, mat, u0, u1, y0, y1, v0, v1, rise):
    """Box whose local +X points along plan direction `rise`; STAIR_ ramps rise along local +X."""
    if u1 < u0: u0, u1 = u1, u0
    if v1 < v0: v0, v1 = v1, v0
    cx, cz = W((u0 + u1) / 2, (v0 + v1) / 2)
    du, dv = u1 - u0, v1 - v0
    # right-handed frame: +v is ROT - 90 deg (see module doc); checked numerically in kit.selftest()
    ang = {(1, 0): 0.0, (0, 1): -math.pi / 2, (-1, 0): math.pi, (0, -1): math.pi / 2}[tuple(rise)]
    w, d = (du, dv) if rise[1] == 0 else (dv, du)
    return _bk.box(name, mat, cx - w / 2, cx + w / 2, y0, y1, cz - d / 2, cz + d / 2, rot_y=ROT + ang)

def useg(name, mat, a, b, t, y0, y1, side=1):
    """Oriented box along plan segment a->b; thickness t toward plan normal (-dv, du)*side. Valid for COL_."""
    (u0, v0), (u1, v1) = a, b
    du, dv = u1 - u0, v1 - v0; Ln = math.hypot(du, dv)
    ex, ev = du / Ln, dv / Ln; nu, nv = -ev * side, ex * side
    cu, cv = (u0 + u1) / 2 + nu * t / 2, (v0 + v1) / 2 + nv * t / 2
    cx, cz = W(cu, cv)
    dx = ex * TU[0] + ev * NV[0]; dz = ex * TU[1] + ev * NV[1]
    r = math.atan2(-dz, dx)
    return _bk.box(name, mat, cx - Ln / 2, cx + Ln / 2, y0, y1, cz - t / 2, cz + t / 2, rot_y=r)

def useg_dir(name, mat, a, b, w, y0, y1):
    """STAIR_ helper along a->b (any plan angle): ramp rising from a to b, width w centred on the segment."""
    (u0, v0), (u1, v1) = a, b
    du, dv = u1 - u0, v1 - v0; Ln = math.hypot(du, dv)
    cx, cz = W((u0 + u1) / 2, (v0 + v1) / 2)
    dx = (du * TU[0] + dv * NV[0]) / Ln; dz = (du * TU[1] + dv * NV[1]) / Ln
    r = math.atan2(-dz, dx)
    return _bk.box(name, mat, cx - Ln / 2, cx + Ln / 2, y0, y1, cz - w / 2, cz + w / 2, rot_y=r)

def uprism(name, mat, poly_uv, y0, y1):
    return _bk.prism(name, mat, [W(u, v) for u, v in poly_uv], y0, y1)

def utext(name, mat, text, u, v, y, facing, size, depth=0.02, align='CENTER', res=2):
    """Low-res extruded text: curve resolution `res` (Blender default 12 cost ~18k tris for Z4's signs; 2 gives ~5k)."""
    import bpy
    bpy.ops.object.text_add(location=(0, 0, 0))
    o = bpy.context.active_object
    o.data.body = text; o.data.size = size; o.data.extrude = depth / 2
    o.data.resolution_u = res; o.data.bevel_depth = 0.0
    o.data.align_x = align; o.data.align_y = 'BOTTOM'
    if mat is not None: o.data.materials.append(mat)
    bpy.ops.object.convert(target='MESH')
    o = bpy.context.active_object; o.name = name
    fx = facing[0] * TU[0] + facing[1] * NV[0]
    fz = facing[0] * TU[1] + facing[1] * NV[1]
    r = math.atan2(fx, fz)
    x, z = W(u, v)
    o.rotation_euler = (math.pi / 2, 0, r)
    o.location = (x, -z, y)
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    return o

def yaw_of(du, dv):
    """screenshot/door yaw (rad, 0 = north, pi/2 = west) of a plan direction"""
    dx = du * TU[0] + dv * NV[0]; dz = du * TU[1] + dv * NV[1]
    return math.atan2(-dx, -dz)

def yaw_of(du, dv):
    """screenshot/door yaw (rad, 0 = north, pi/2 = west) of a plan direction"""
    dx = du * TU[0] + dv * NV[0]; dz = du * TU[1] + dv * NV[1]
    return math.atan2(-dx, -dz)

# ------------------------------------------------------------------ door anchors (LEAD ONLY; copied into src/world/interiors/ruggles-station.js)
# (U, V, y) of the out / in points and the facing direction (plan vector) of each. Sources in research/interiors/ruggles-station/zone-common.md.
_ax = (0.5533, -1.0)   # vault axis direction toward the NW (Forsyth end)
DOORS = {
    'forsyth':   {'out': (68.3, 2.6, 0.0), 'in': (68.3, 8.0, 0.0), 'face_out': (0, 1), 'face_in': (-1, 0),  # in: open lobby NE of the flights (lead, export)
                  'src': 'lane A glazed bay U 68.3 (facade V 4.45); GTFS door-rugg-forsyth; stair foot (57.3, 5.0)'},
    'upper_busway': {'out': (42.6, 10.5, 4.6), 'in': (42.6, 15.5, 4.6), 'face_out': (0, 1), 'face_in': (0, 1),
                  'src': 'GTFS door-rugg-upper (42.6, 4.3) projected onto the main-deck NW face V 13 (lane A); Q4 open'},
    'bus_a':     {'out': (51.54, 54.99, 0.25), 'in': (40.84, 49.07, 4.6), 'face_out': (-0.8751, -0.4839), 'face_in': (-0.5533, 1),  # in faces down the vault (SE, bridge): NW is lane A's V 48 glass, SW a board
                  'src': 'r2: S_BUSA perpendicular to the vault (circulation-r2 notes, request 5); out 2.75 m past the foot on platform A'},
    'bus_b':     {'out': (41.41, 73.29, 0.25), 'in': (30.72, 67.37, 4.6), 'face_out': (-0.8748, -0.4845), 'face_in': (0.5533, -1),  # in faces up the vault (NW)
                  'src': 'r2: S_BUSB perpendicular to the vault (circulation-r2 notes, request 5); out 2.75 m past the foot on platform B'},
    'columbus':  {'out': (1.72, 121.5, 0.0), 'in': (1.72, 108.5, 4.6), 'face_out': (0, -1), 'face_in': (0, -1),
                  'src': 'built S_COLUMBUS (Z2) top (1.72, 110.3) / foot (1.72, 119.7); 4.0 m off GTFS (review-circulation r1); SE extension end V 110.7'},
    'ol_exit':   {'out': (-82.5, 22.0, 0.0), 'in': (-54.5, 22.1, -4.45), 'face_out': (1, 0), 'face_in': (1, 0),
                  'src': 'GTFS door-rugg-ruggles (-81.4, 22.0), S_OLEXIT bottom (-56.6, 22.1); platform = greenline P'},
}

def door_world(key):
    d = DOORS[key]; r = {}
    for k in ('out', 'in'):
        u, v, y = d[k]; x, z = W(u, v); f = d['face_' + k]
        r[k] = {'x': round(x, 2), 'y': y, 'z': round(z, 2), 'yaw': round(yaw_of(*f), 3)}
    return r

if __name__ == '__main__':
    print('O', O, 'TU', TU, 'NV', NV, 'ROT', ROT)
    print('W(30,8)', W(30, 8), 'UV(W(30,8))', UV(*W(30, 8)))
    print('yaw +U %.1f, -U %.1f, +V %.1f, -V %.1f deg' % tuple(math.degrees(yaw_of(*d)) % 360 for d in [(1, 0), (-1, 0), (0, 1), (0, -1)]))
    import sys; sys.path.insert(0, str(RDIR)); from uv import P
    print('check vs uv.P: max err %.2e m' % max(math.hypot(W(u, v)[0] - P(u, v)[0], W(u, v)[1] - P(u, v)[1]) for u, v in [(0, 0), (68.1, 48), (-80, 110)]))
    for k in DOORS:
        print(k, door_world(k))
