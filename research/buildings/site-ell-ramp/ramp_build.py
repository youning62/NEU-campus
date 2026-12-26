"""Ell ramp: concrete walk from the Ell / Dodge / Mugar plaza east along the plaza edge (R1), a landing, then SSE along
Mugar's west face (R2) to the lane behind Curry. Headless:
    blender -b --python research/buildings/site-ell-ramp/ramp_build.py
writes assets/blender/core/site-ell-ramp.blend and src/world/b/core/_site-ell-ramp/plan.json (walkables / colliders).
Then: blender -b assets/blender/core/site-ell-ramp.blend --python tools/blender/blend2glb.py -- assets/glb/core/site-ell-ramp.glb

Layout: Lane_A's site-curry-east ramp (plan.py R1 / LAND / R2_WALK, build_blend.py section 3), from owner 360 photos
cur1 / cur2 and the OSM footway. That ramp fell 1.3 m into the curry-east sunken lane (Y 0 -> -0.2 -> -1.3). The sunken lane
is gone: the plaza at its top and the lane asphalt at its foot (142.4,17.9) both probe at y 0 in the current build, so the
ramp is re-graded to the real ground: a 2.5 m concrete walk 0.06 m proud of the paving (flush ends), same plan, same
black 5-pipe rails, sett strip outside the R2 west rail. No geometry of the sculpture court (z > 85) is touched.
"""
import bpy, bmesh, json, math, os
REPO = os.environ.get('NEU_REPO') or os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../..'))
OUT = REPO + '/assets/blender/core/site-ell-ramp.blend'
PJ = REPO + '/src/world/b/core/_site-ell-ramp/plan.json'

# ------------------------------------------------------------------ plan (Lane_A plan.py, unchanged in x/z)
def add(a, b, s=1.0): return (a[0] + b[0] * s, a[1] + b[1] * s)
def unit(a, b):
    dx, dz = b[0] - a[0], b[1] - a[1]; l = math.hypot(dx, dz); return (dx / l, dz / l)
def lerp(a, b, t): return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)
R = lambda p: [round(p[0], 3), round(p[1], 3)]
RW = 1.25
A, B, C2 = (117.4, -5.3), (131.8, -1.7), (142.4, 17.9)
U1 = unit(A, B); N1 = (U1[1], -U1[0]); U2 = unit(B, C2); W2 = (-U2[1], U2[0])
R1 = [add(A, N1, RW), add(B, N1, RW), add(B, N1, -RW), add(A, N1, -RW)]
LAND = [add(add(B, U1, s), N1, t) for (s, t) in ((-RW, RW), (RW, RW), (RW, -RW), (-RW, -RW))]
R2W = [add(B, W2, RW), add(B, W2, -RW), add(C2, W2, -RW), add(C2, W2, RW)]
Y = 0.06                     # walk top: ground / paving are at y 0-0.06 at both ends (probed), so the walk is level
SETT = [R2W[0], add(B, W2, RW - 0.6), add(C2, W2, RW - 0.6), R2W[3]]

# ------------------------------------------------------------------ mesh helpers (Blender z up: game (x, y, z) -> (x, -z, y))
bpy.ops.wm.read_factory_settings(use_empty=True)
def mat(name, rgb, rough=0.85, metal=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*rgb, 1); b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal; return m
def srgb(h): return tuple(((int(h[i:i + 2], 16) / 255) / 12.92 if int(h[i:i + 2], 16) / 255 <= 0.04045 else ((int(h[i:i + 2], 16) / 255 + 0.055) / 1.055) ** 2.4) for i in (1, 3, 5))
M = {'conc': mat('concrete_walk', srgb('#c9c5bc')), 'sett': mat('granite_sett', srgb('#8d8a84'), 0.9), 'steel': mat('steel_black', srgb('#1b1c1d'), 0.45, 0.6)}
BM = {k: bmesh.new() for k in M}
def V(bm, x, y, z): return bm.verts.new((x, -z, y))
def quad(bm, pts):
    vs = [V(bm, *p) for p in pts]
    try: bm.faces.new(vs)
    except ValueError: pass
def slab(bm, poly, y0, y1):
    top = [(p[0], y1, p[1]) for p in poly]
    # CCW from above in game coords (x, z south) -> make normals face up
    area = sum(poly[i][0] * poly[(i + 1) % len(poly)][1] - poly[(i + 1) % len(poly)][0] * poly[i][1] for i in range(len(poly)))
    if area > 0: top = top[::-1]; poly = poly[::-1]
    quad(bm, top)
    for i in range(len(poly)):
        a, b = poly[i], poly[(i + 1) % len(poly)]
        quad(bm, [(a[0], y0, a[1]), (b[0], y0, b[1]), (b[0], y1, b[1]), (a[0], y1, a[1])][::-1])
def beam(bm, p, q, r, n=6):
    import mathutils
    a, b = mathutils.Vector((p[0], -p[2], p[1])), mathutils.Vector((q[0], -q[2], q[1]))
    d = (b - a); L = d.length
    if L < 1e-4: return
    d.normalize(); up = mathutils.Vector((0, 0, 1)) if abs(d.z) < 0.95 else mathutils.Vector((1, 0, 0))
    u = d.cross(up).normalized(); v = d.cross(u).normalized()
    ra = [bm.verts.new(a + (u * math.cos(2 * math.pi * k / n) + v * math.sin(2 * math.pi * k / n)) * r) for k in range(n)]
    rb = [bm.verts.new(b + (u * math.cos(2 * math.pi * k / n) + v * math.sin(2 * math.pi * k / n)) * r) for k in range(n)]
    for k in range(n): bm.faces.new([ra[k], ra[(k + 1) % n], rb[(k + 1) % n], rb[k]])
def rail5(a, b, y, h=1.07, n=5, posts=1.8):
    for k in range(n):
        yy = 0.18 + (h - 0.18) * k / (n - 1)
        beam(BM['steel'], (a[0], y + yy, a[1]), (b[0], y + yy, b[1]), 0.045 if k == n - 1 else 0.035)
    m = max(1, int(round(math.dist(a, b) / posts)))
    for i in range(m + 1):
        x, z = lerp(a, b, i / m); beam(BM['steel'], (x, y - 0.05, z), (x, y + h + 0.02, z), 0.05)
RAILS = []
def rails_on(a, b, inset_n, inset):
    a2, b2 = add(a, inset_n, inset), add(b, inset_n, inset)
    RAILS.append([R(a2), R(b2)]); rail5(a2, b2, Y)

# ------------------------------------------------------------------ geometry
for poly in (R1, LAND, R2W): slab(BM['conc'], poly, -0.05, Y)
slab(BM['sett'], SETT, -0.05, Y + 0.005)
rails_on(R1[0], R1[1], (-N1[0], -N1[1]), 0.1)          # R1 north
rails_on(R1[3], R1[2], N1, 0.1)                        # R1 south
rails_on(LAND[0], LAND[1], (-N1[0], -N1[1]), 0.1)      # landing north
rails_on(R2W[1], R2W[2], W2, 0.1)                      # R2 east (Mugar side)
rails_on(SETT[1], SETT[2], (0, 0), 0.0)                # R2 west, inside the setts
tris = 0
for k, bm in BM.items():
    me = bpy.data.meshes.new('site-ell-ramp:' + k); bm.to_mesh(me); bm.free()
    me.materials.append(M[k]); tris += sum(len(p.vertices) - 2 for p in me.polygons)
    ob = bpy.data.objects.new('site-ell-ramp:' + k, me); bpy.context.scene.collection.objects.link(ob)
print('TOTAL tris', tris)
os.makedirs(os.path.dirname(PJ), exist_ok=True)
json.dump({'y': Y, 'walk': [[R(p) for p in poly] for poly in (R1, LAND, R2W, SETT)], 'rails': RAILS, 'railH': 1.1,
           'a': R(A), 'b': R(B), 'c': R(C2)}, open(PJ, 'w'), separators=(',', ':'))
bpy.ops.wm.save_as_mainfile(filepath=OUT, compress=True)
