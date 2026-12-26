"""Interior daylight GI lightmaps (research/MATERIALS_PHASE2.md, section for Lane B). Headless Cycles.

  blender -b <interior>.blend --python tools/blender/pbr/bake_gi.py -- --work DIR --uv-box u0,u1,v0,v1
          --georef Ox,Oz,TUx,TUz [--shell core/curry-student-center] [--hours 10,14,17] [--mode full|indirect|both]
          [--size 1024] [--samples 64] [--sky-ratio 0.35] [--skip REGEX]

What it does (the .blend is never saved):
  1. joins the interior objects whose centre lies in the plan box (u, v in the building's georef frame) into one
     object '__gi' (materials kept); --skip objects (furniture, signs: many tiny islands) stay separate and only
     occlude; everything else in the file stays too (it bounces and occludes);
  2. welds it, marks > 30 deg creases sharp, adds lightmap UVs 'lm' (smart project + pack);
  3. appends the exterior shell (--shell, assets/blender/<region>/<slug>.blend) and a ground plane with the shell's
     footprint cut out; all glass becomes transparent for the bake (light comes in through the windows);
  4. per hour key: the game's sun (src/core/engine.js time.set: same elevation / azimuth / colour, strength = game
     sun intensity 3.4) + a sky dome (zenith / horizon gradient, horizontal irradiance = sky-ratio x sun), bakes
     Cycles DIFFUSE light (direct + indirect, no albedo) at <size>, <samples> spp:
       full     : sun + sky, all bounces          -> the game must NOT light these surfaces with its sun / hemi / env
       indirect : sky (direct + bounces) + sun bounces only (no direct sun) -> the game's shadowed sun adds direct
  5. writes <work>/gi.raw.glb (the joined object, TEXCOORD_2 = lm... see inject_gi.mjs) and <work>/gi_<mode>_<h>.exr
     in three.js irradiance units (E = pi x Cycles light; a three DirectionalLight of intensity I gives E = I cos).
Then: python3 -I tools/blender/pbr/post_gi.py <work> ; node tools/blender/pbr/inject_gi.mjs <work> <out.glb>
"""
import bpy, bmesh, sys, os, json, math, re, time
import numpy as np
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
def opt(k, d=None):
    if f'--{k}' in argv:
        i = argv.index(f'--{k}')
        return argv[i + 1] if i + 1 < len(argv) and not argv[i + 1].startswith('--') else True
    return d
REPO = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
WORK = os.path.abspath(opt('work', os.path.join(REPO, '.agent', 'mat', 'gi')))
os.makedirs(WORK, exist_ok=True)
U0, U1, V0, V1 = map(float, opt('uv-box').split(','))
OX, OZ, TUX, TUZ = map(float, opt('georef', '0,0,1,0').split(','))
NVX, NVZ = TUZ, -TUX   # frame W(u, v) = O + u TU + v NV (Lane B georef.py convention: NV = (TUz, -TUx))
HOURS = [float(h) for h in str(opt('hours', '10,14,17')).split(',')]
MODE = opt('mode', 'both'); SIZE = int(opt('size', 1024)); SAMPLES = int(opt('samples', 64))
SKYR = float(opt('sky-ratio', 0.35))
LAMPS = dict((k, float(v)) for k, v in (kv.split('=') for kv in (opt('lamps') or '').split(',') if '=' in kv))  # mat=strength
SKIP = re.compile(opt('skip', r'^(F_|FC_|MK_|SH_|SB_letter|ATM|MAP|INFO|EN_csc|VS_)|sign|text|letter|slogan|menu|logo'), re.I)
# never rendered in the game (Lane B interiors/glb.js turns them into colliders / walk surfaces): out of the bake
HELPER = re.compile(opt('helpers', r'^(COL_|WALK_|STAIR_)'))
t0 = time.time()
def uv_of(x_bl, y_bl):                  # Blender X = game x, Blender Y = -game z
    dx, dz = x_bl - OX, -y_bl - OZ
    return dx * TUX + dz * TUZ, dx * NVX + dz * NVZ
def world_of(u, v):
    x = OX + u * TUX + v * NVX; z = OZ + u * TUZ + v * NVZ
    return x, -z

# ---------------------------------------------------------------- 1. pick + join the region
sc = bpy.context.scene
inside, skipped = [], []
for o in list(bpy.data.objects):
    if o.type == 'MESH' and HELPER.search(o.name): o.hide_render = True; o.hide_set(True); continue
    if o.type != 'MESH' or not o.visible_get(): continue
    c = o.matrix_world @ (sum((Vector(b) for b in o.bound_box), Vector()) / 8)
    u, v = uv_of(c.x, c.y)
    if U0 <= u <= U1 and V0 <= v <= V1:
        (skipped if SKIP.search(o.name) else inside).append(o)
print(f'[gi] region: {len(inside)} objects joined, {len(skipped)} occluder-only (skip)')
for o in inside:
    if o.data.users > 1: o.data = o.data.copy()
bpy.ops.object.select_all(action='DESELECT')
for o in inside: o.select_set(True)
bpy.context.view_layer.objects.active = inside[0]
bpy.ops.object.join()
gi = bpy.context.active_object; gi.name = '__gi'
me = gi.data
while len(me.uv_layers) < 1: me.uv_layers.new(name='UVMap')
for nm in ('pbr', 'lm'):
    if me.uv_layers.get(nm): me.uv_layers.remove(me.uv_layers[nm])
me.uv_layers.new(name='pbr'); lm = me.uv_layers.new(name='lm')
bm = bmesh.new(); bm.from_mesh(me)
for e in bm.edges:
    if len(e.link_faces) == 2 and e.calc_face_angle(0) > math.radians(30): e.smooth = False
bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
# Interior models are drawn double-sided in the game, so their winding is often arbitrary (floors facing down, walls
# facing into the slab). Cycles bakes the hemisphere on the normal side, so a reversed face bakes black. Orient every
# face toward the side from which more "air" points (1.2 m above horizontal faces) are visible, then drop the
# duplicate faces the weld leaves where two coincident planes were (they shadow each other in the bake).
from mathutils.bvhtree import BVHTree
import random
MW = gi.matrix_world.copy(); bm.transform(MW)
bm.faces.ensure_lookup_table(); bvh = BVHTree.FromBMesh(bm)
rnd = random.Random(1); air = []
for f in bm.faces:
    if abs(f.normal.z) > 0.9 and f.calc_area() > 0.3:
        for _ in range(max(1, min(12, int(f.calc_area() / 4)))):
            a, b = sorted((rnd.random(), rnd.random())); vs = [v.co for v in f.verts[:3]]
            p = vs[0] * a + vs[1] * (b - a) + vs[2] * (1 - b) + Vector((0, 0, 1.2))
            if bvh.find_nearest(p, 0.25)[0] is None: air.append(p)
air = rnd.sample(air, min(400, len(air)))
def seen(o, n):
    k = 0
    for p in air:
        d = p - o
        if d.dot(n) <= 0: continue
        L = d.length; hit = bvh.ray_cast(o, d / L, L - 0.02)
        if hit[0] is None: k += 1
    return k
flip = []
for f in bm.faces:
    c, n = f.calc_center_median(), f.normal
    if n.length < 0.5: continue
    if seen(c - n * 0.01, -n) > seen(c + n * 0.01, n): flip.append(f)
bmesh.ops.reverse_faces(bm, faces=flip)
dup, keys = [], set()
for f in bm.faces:
    k = frozenset(v.index for v in f.verts)
    if k in keys: dup.append(f)
    else: keys.add(k)
bmesh.ops.delete(bm, geom=dup, context='FACES_ONLY')
bm.transform(MW.inverted())
print(f'[gi] orient: {len(air)} air points, {len(flip)} faces flipped, {len(dup)} duplicate faces removed')
bm.to_mesh(me); bm.free()
me.calc_loop_triangles(); TRIS = len(me.loop_triangles)
me.uv_layers.active = me.uv_layers['lm']
bpy.ops.object.select_all(action='DESELECT'); gi.select_set(True); bpy.context.view_layer.objects.active = gi
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0.0, area_weight=0.0, scale_to_bounds=False)
bpy.ops.uv.pack_islands(udim_source='CLOSEST_UDIM', rotate=True, margin_method='FRACTION', margin=3.0 / SIZE)
bpy.ops.object.mode_set(mode='OBJECT')
print(f'[gi] joined {TRIS} tris, lightmap uvs done {time.time() - t0:.0f}s')

# ---------------------------------------------------------------- 2. shell + ground
shell = []
for rel in [x for x in (opt('shell') or '').split(',') if x]:
    with bpy.data.libraries.load(os.path.join(REPO, 'assets', 'blender', rel + '.blend'), link=False) as (src, dst):
        dst.objects = list(src.objects)
    for ob in dst.objects:
        if ob and ob.type == 'MESH': sc.collection.objects.link(ob); shell.append(ob)
# ground with the shell footprint (bbox in u, v of the shell + interior) cut out
pts = [o.matrix_world @ Vector(b) for o in shell + [gi] for b in o.bound_box]
uvs = [uv_of(p.x, p.y) for p in pts]
fu0, fu1 = min(u for u, v in uvs) - 0.3, max(u for u, v in uvs) + 0.3
fv0, fv1 = min(v for u, v in uvs) - 0.3, max(v for u, v in uvs) + 0.3
gm = bpy.data.meshes.new('__gi_ground'); bmg = bmesh.new()
cx, cy = world_of((fu0 + fu1) / 2, (fv0 + fv1) / 2)
bmesh.ops.create_grid(bmg, x_segments=200, y_segments=200, size=200)
for v in bmg.verts: v.co.x += cx; v.co.y += cy
bmesh.ops.delete(bmg, geom=[f for f in bmg.faces if (lambda c: fu0 <= c[0] <= fu1 and fv0 <= c[1] <= fv1)(uv_of(*f.calc_center_median().xy))], context='FACES')
bmg.to_mesh(gm); bmg.free()
ground = bpy.data.objects.new('__gi_ground', gm); sc.collection.objects.link(ground)
# close the footprint from below (no sky light entering under the lowest slab)
zlo = min(p.z for p in pts) - 0.3; bmb = bmesh.new()
bmesh.ops.create_grid(bmb, x_segments=1, y_segments=1, size=1)
for v in bmb.verts:
    x, y = world_of(fu0 if v.co.x < 0 else fu1, fv0 if v.co.y < 0 else fv1); v.co = Vector((x, y, zlo))
gmb = bpy.data.meshes.new('__gi_floor'); bmb.to_mesh(gmb); bmb.free()
sc.collection.objects.link(bpy.data.objects.new('__gi_floor', gmb))
gmat = bpy.data.materials.new('__gi_ground'); gmat.use_nodes = True
gmat.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.2, 0.19, 0.17, 1)
gm.materials.append(gmat); gmb.materials.append(gmat)
# glass -> transparent (bake only)
tr = bpy.data.materials.new('__gi_glass'); tr.use_nodes = True
nt = tr.node_tree; nt.nodes.clear()
tn = nt.nodes.new('ShaderNodeBsdfTransparent'); tn.inputs[0].default_value = (0.85, 0.9, 0.9, 1)
out = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(tn.outputs[0], out.inputs[0])
glass_slots = []
for ob in [o for o in sc.objects if o.type == 'MESH']:
    for i, s in enumerate(ob.material_slots):
        if s.material and re.search(r'glass|window|curtain', s.material.name, re.I):
            glass_slots.append((ob, i, s.material, s.link))
            if ob == gi: continue   # the baked object's own glass keeps its material for export, made transparent below
            s.link = 'OBJECT'; s.material = tr
# shell faces lying on an interior face (the interior model has its own walls / slabs there) shadow it completely
# in the bake: delete them (bake-only copy of the shell)
gbm = bmesh.new(); gbm.from_mesh(gi.data); gbm.transform(gi.matrix_world); gbvh = BVHTree.FromBMesh(gbm)
ncoin = 0
for ob in shell:
    if ob.data.users > 1: ob.data = ob.data.copy()
    sb = bmesh.new(); sb.from_mesh(ob.data); mw = ob.matrix_world; nw = mw.to_3x3().inverted().transposed()
    dead = []
    for f in sb.faces:
        c = mw @ f.calc_center_median(); n = (nw @ f.normal).normalized()
        loc, gn, idx, d = gbvh.find_nearest(c, 0.03)
        if loc is not None and abs(gn.dot(n)) > 0.95: dead.append(f)
    if dead:
        bmesh.ops.delete(sb, geom=dead, context='FACES'); sb.to_mesh(ob.data); ncoin += len(dead)
    sb.free()
gbm.free()
print(f'[gi] shell {len(shell)} objects, glass slots {len(glass_slots)}, {ncoin} shell faces coincident with the interior removed')

# ---------------------------------------------------------------- 3. light rig per hour (engine.js time.set)
def sun_for(h):
    f = (h - 6) / 14.5
    elev = math.sin(math.pi * f) * 68 - 6; azim = 90 + 180 * f
    day = min(max((elev + 4) / 14, 0), 1); warm = min(max(1 - (elev - 2) / 25, 0), 1)
    col = (1, 0.95 - 0.35 * warm, 0.87 - 0.55 * warm)
    el, az = math.radians(elev), math.radians(azim)
    d = Vector((math.sin(az) * math.cos(el), math.cos(az) * math.cos(el), math.sin(el)))  # Blender: Y north
    return d, 3.4 * day, col, elev
sunob = bpy.data.objects.new('__gi_sun', bpy.data.lights.new('__gi_sun', 'SUN')); sc.collection.objects.link(sunob)
sunob.data.angle = math.radians(0.6)
world = bpy.data.worlds.new('__gi_world'); sc.world = world; world.use_nodes = True
wn = world.node_tree.nodes; wl = world.node_tree.links
bg = wn['Background']; tc = wn.new('ShaderNodeTexCoord'); sep = wn.new('ShaderNodeSeparateXYZ'); mix = wn.new('ShaderNodeMix')
mix.data_type = 'RGBA'; wl.new(tc.outputs['Generated'], sep.inputs[0])
mr = wn.new('ShaderNodeMapRange'); mr.inputs[1].default_value = 0.0; mr.inputs[2].default_value = 0.6
wl.new(sep.outputs[2], mr.inputs[0]); wl.new(mr.outputs[0], mix.inputs['Factor'])
wl.new(mix.outputs['Result'], bg.inputs['Color'])
def set_rig(h, sun_on, sky_on):
    d, S, col, elev = sun_for(h)
    sunob.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
    sunob.data.color = col; sunob.data.energy = S if sun_on else 0.0
    # sky horizontal irradiance E_sky = SKYR * S * max(sin el, 0.25); uniform-ish dome: E = pi * L
    Lsky = SKYR * 3.4 * max(math.sin(math.radians(max(elev, 0))), 0.25) / math.pi if sky_on else 0.0
    mix.inputs['A'].default_value = (Lsky * 1.05, Lsky * 1.0, Lsky * 0.92, 1)   # horizon: whiter
    mix.inputs['B'].default_value = (Lsky * 0.80, Lsky * 0.92, Lsky * 1.15, 1)  # zenith: bluer
    bg.inputs['Strength'].default_value = 1.0
    return elev

# fixtures: emission during the bake (strength in W/m2-ish radiance units; e.g. csc_light=12)
for mname, st in LAMPS.items():
    m = bpy.data.materials.get(mname)
    if not m: continue
    b = next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
    if not b: continue
    b.inputs['Emission Color'].default_value = (1, 0.95, 0.88, 1); b.inputs['Emission Strength'].default_value = st
    if not opt('lamp-omni'):
        # downlights: only downward-facing fixture faces emit (strength x max(0, -n.z)); the top / rim faces of a disc
        # fixture a few cm under the ceiling otherwise paint a bright halo on it
        nt = m.node_tree; geo = nt.nodes.new('ShaderNodeNewGeometry'); sep = nt.nodes.new('ShaderNodeSeparateXYZ')
        neg = nt.nodes.new('ShaderNodeMath'); neg.operation = 'MULTIPLY'; neg.inputs[1].default_value = -1.0; neg.use_clamp = True
        mul = nt.nodes.new('ShaderNodeMath'); mul.operation = 'MULTIPLY'; mul.inputs[1].default_value = st
        nt.links.new(geo.outputs['Normal'], sep.inputs[0]); nt.links.new(sep.outputs['Z'], neg.inputs[0])
        nt.links.new(neg.outputs[0], mul.inputs[0]); nt.links.new(mul.outputs[0], b.inputs['Emission Strength'])
print(f'[gi] lamps: {LAMPS} ({"omni" if opt("lamp-omni") else "downward only"})')

# ---------------------------------------------------------------- 4. bake
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = SAMPLES
sc.render.threads_mode = 'FIXED'; sc.render.threads = 2
sc.cycles.sample_clamp_indirect = 2.0; sc.cycles.sample_clamp_direct = 0  # fireflies (Cycles units: E/pi)
sc.cycles.max_bounces = 6; sc.cycles.diffuse_bounces = 4; sc.cycles.glossy_bounces = 1; sc.cycles.transparent_max_bounces = 8
sc.render.bake.use_pass_color = False
sc.render.bake.margin = 4
img = bpy.data.images.new('__gi', SIZE, SIZE, alpha=False, float_buffer=True); img.colorspace_settings.name = 'Non-Color'
added = []
for s in gi.material_slots:
    m = s.material
    if not m: continue
    if not m.use_nodes: m.use_nodes = True
    n = m.node_tree.nodes.new('ShaderNodeTexImage'); n.image = img
    for x in m.node_tree.nodes: x.select = False
    n.select = True; m.node_tree.nodes.active = n; added.append((m, n))
# the baked object's glass: transparent for the bake by a temporary override of its slots
for ob, i, mat, link in glass_slots:
    if ob == gi: gi.material_slots[i].link = 'OBJECT'; gi.material_slots[i].material = tr
for i, s in enumerate(gi.material_slots):
    if s.material == tr:
        nn = tr.node_tree.nodes.get('__gi_img') or tr.node_tree.nodes.new('ShaderNodeTexImage'); nn.name = '__gi_img'; nn.image = img
        tr.node_tree.nodes.active = nn
bpy.ops.object.select_all(action='DESELECT'); gi.select_set(True); bpy.context.view_layer.objects.active = gi
me = gi.data; lm = me.uv_layers['lm']; me.uv_layers.active = lm; lm.active_render = True
def bake(direct, indirect):
    sc.render.bake.use_pass_direct = direct; sc.render.bake.use_pass_indirect = indirect
    bpy.ops.object.bake(type='DIFFUSE', margin=4, use_clear=True)
    return np.array(img.pixels[:], dtype=np.float32).reshape(SIZE, SIZE, 4)[::-1, :, :3] * math.pi   # top row first
def save(a, name):
    np.save(os.path.join(WORK, name + '.npy'), a.astype(np.float16))
keys = []
for h in HOURS:
    if MODE in ('full', 'both'):
        set_rig(h, True, True); a = bake(True, True); save(a, f'gi_full_{h:g}')
        print(f'[gi] full {h:g}h  mean {a.mean():.3f}  p99 {np.percentile(a, 99):.2f}  ({time.time() - t0:.0f}s)')
    if MODE in ('indirect', 'both'):
        set_rig(h, False, True); a = bake(True, True)          # sky: direct + bounces
        set_rig(h, True, False); b = bake(False, True)         # sun: bounces only
        save(a + b, f'gi_indirect_{h:g}')
        print(f'[gi] indirect {h:g}h  mean {(a + b).mean():.3f}  ({time.time() - t0:.0f}s)')
    keys.append(h)

# ---------------------------------------------------------------- 5. clean up + export the joined object
for m, n in added: m.node_tree.nodes.remove(n)
for ob, i, mat, link in glass_slots:
    ob.material_slots[i].material = mat; ob.material_slots[i].link = link
for o in shell + [ground, sunob]: bpy.data.objects.remove(o, do_unlink=True)
me.uv_layers.active_index = 0; me.uv_layers[0].active_render = True
for mname in LAMPS:                       # emission was for the bake only
    m = bpy.data.materials.get(mname); b = m and next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
    if b:
        for l in list(b.inputs['Emission Strength'].links): m.node_tree.links.remove(l)
        b.inputs['Emission Strength'].default_value = 0.0
bpy.ops.object.select_all(action='DESELECT'); gi.select_set(True)
for o in skipped: o.select_set(True)       # test GLB: the region's furniture too (game-lit, no lightmap)
raw = os.path.join(WORK, 'gi.raw.glb')
bpy.ops.export_scene.gltf(filepath=raw, export_format='GLB', export_extras=True, export_yup=True, export_apply=True,
                          use_selection=True, export_cameras=False, export_lights=False, export_image_format='AUTO')
json.dump({'hours': keys, 'mode': MODE, 'lamps': LAMPS, 'size': SIZE, 'samples': SAMPLES, 'skyRatio': SKYR, 'tris': TRIS,
           'uvBox': [U0, U1, V0, V1], 'skipped': [o.name for o in skipped][:50], 'seconds': round(time.time() - t0)},
          open(os.path.join(WORK, 'gi.json'), 'w'), indent=1)
print(f'[gi] exported {raw} ({time.time() - t0:.0f}s)')
