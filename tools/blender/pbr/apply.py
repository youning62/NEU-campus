"""Phase-2 materials, Blender side (headless). One call per building, run AFTER the facade work is final:

  blender -b assets/blender/<region>/<slug>.blend --python tools/blender/pbr/apply.py -- --slug <slug> [options]
  (or simply: bash tools/blender/pbr/apply.sh <region> <slug>  which also runs the encode/inject step)

Non-destructive: the .blend is NOT saved (unless --save); the building agent's file stays as it is.
It does, in memory:
  1. assigns every material a PBR set from assets/pbr/library.json by name (RULES below, --map name=set overrides)
     -> custom prop neuPbr (glTF extras); materials that already have their own colour map instead get a normal /
     ORM DERIVED from that map (aligned with its joints) -> custom prop neuPbrOwn, PNGs for inject.mjs;
  2. adds UV map 'pbr' (TEXCOORD_1): per-face box projection in units of the material's library tile;
  3. adds UV map 'lm'  (TEXCOORD_2): one shared lightmap atlas for all objects (smart project + pack);
  4. bakes ambient occlusion with Cycles into the atlas, with a temporary ground plane at grade so the plinth gets
     its ground-contact occlusion (AO only: the game's sun / time of day stay dynamic);
  5. exports <work>/<slug>.raw.glb (same exporter settings as tools/blender/blend2glb.py) + <work>/pbr.json.
Then tools/blender/pbr/inject.mjs denoises/encodes the AO + derived maps to KTX2, runs gltfpack (float UVs) and
embeds them as occlusionTexture (texCoord 2) / normalTexture / metallicRoughnessTexture.

Options: --work DIR (default .agent/mat/<slug>)  --ao 1024|2048  --samples 12  --ao-dist 3.0
         --map "matname=set,..."  --save (keep UVs in the .blend)  --nobake (UVs + export only)
         --occluders core/snell-library,core/curry-student-center   neighbour .blends that cast AO (not exported)
         --bake-skip REGEX   objects left out of the AO atlas (default: trees, leaves, lamps, ground cover, banners);
                             they still occlude. Materials used by them get no AO (they have no lightmap UVs).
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
SLUG = opt('slug') or os.path.splitext(os.path.basename(bpy.data.filepath))[0]
WORK = os.path.abspath(opt('work', os.path.join(REPO, '.agent', 'mat', SLUG)))
AO = int(opt('ao', 1024)); SAMPLES = int(opt('samples', 12)); AODIST = float(opt('ao-dist', 3.0))
os.makedirs(WORK, exist_ok=True)
LIB = json.load(open(os.path.join(REPO, 'assets', 'pbr', 'library.json')))
OVR = dict(kv.split('=') for kv in (opt('map') or '').split(',') if '=' in kv)
t0 = time.time()

# ---------------------------------------------------------------- 1. material -> set
SKIP = re.compile(r'lamp|light|glow|neon|sign|text|label|decal|flag|mural|seal|atlas|leaf|tree|hedge|grass|water|roof_membrane|membrane', re.I)
def bsdf(m):
    if not m or not m.use_nodes: return None
    return next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
def own_image(m):
    b = bsdf(m)
    if not b or not b.inputs['Base Color'].links: return None
    n = b.inputs['Base Color'].links[0].from_node
    return n.image if n.type == 'TEX_IMAGE' and n.image and n.image.size[0] > 0 else None
def rule(m):
    n = m.name.lower()
    if m.name in OVR: return OVR[m.name]
    if SKIP.search(n): return None
    b = bsdf(m)
    if b and (b.inputs['Alpha'].default_value < 0.99 and 'glass' not in n): return None
    if 'glass' in n: return 'glass'
    c = b.inputs['Base Color'].default_value if b else (0.5, 0.5, 0.5, 1)
    if 'brick' in n or 'flemish' in n: return 'brick_red' if c[0] > 1.6 * c[2] and c[0] > 1.3 * c[1] else 'brick_buff'
    if 'granite' in n: return 'granite'
    if re.search(r'concrete|aggregate', n): return 'concrete_agg'
    if re.search(r'limestone|precast|cast|stone|block|pilot|sill|lintel|plinth|stucco|terra', n): return 'precast'
    if re.search(r'sash|mullion|alu|frame|steel|curtain|storefront', n): return 'alu_mullion'
    if re.search(r'metal|coping|panel|door|bronze|rail|louver|louvre|fin', n): return 'metal_paint'
    return None

allm = [o for o in bpy.data.objects if o.type == 'MESH' and o.visible_get()]
BSKIP = re.compile(opt('bake-skip', r'tree|leaf|twig|bark|lamp|glow|banner|liriope|groundcover|foliage|shrub|hedge|string_light'), re.I)
meshes = [o for o in allm if not BSKIP.search(o.name)]
skipped = [o for o in allm if BSKIP.search(o.name)]
for o in meshes:                                  # unique lightmap UVs need single-user meshes
    if o.data.users > 1: o.data = o.data.copy()
mats = {m for o in meshes for m in o.data.materials if m}
REPORT = {'slug': SLUG, 'materials': {}, 'own': {}, 'skipped': [o.name for o in skipped]}
skipmats = {m.name for o in skipped for m in o.data.materials if m}
REPORT['aoMaterials'] = sorted(m.name for m in mats if m.name not in skipmats)
SETOF = {}
for m in sorted(mats, key=lambda x: x.name):
    for k in ('neuPbr', 'neuPbrOwn'):
        if k in m: del m[k]
    img = own_image(m)
    s = rule(m)
    b = bsdf(m)
    if img is not None and s not in (None, 'glass') and m.name not in OVR:
        m['neuPbrOwn'] = 1; SETOF[m.name] = None
        REPORT['own'][m.name] = {'image': img.name, 'size': list(img.size), 'class': s, 'rough': b.inputs['Roughness'].default_value if b else 0.8}
    elif s:
        m['neuPbr'] = s; SETOF[m.name] = s
    REPORT['materials'][m.name] = s if img is None or m.name in OVR else ('own:' + str(s))
print('[pbr] sets:', json.dumps(REPORT['materials'], indent=0))

# ---------------------------------------------------------------- 2. UV 'pbr' (box projection in tiles)
def ensure_uv(me, name, idx):
    while len(me.uv_layers) < idx: me.uv_layers.new(name=f'UV{len(me.uv_layers)}')
    l = me.uv_layers.get(name) or me.uv_layers.new(name=name)
    return l
for o in allm:
    if o in skipped:
        me = o.data
        if len(me.uv_layers) == 0: me.uv_layers.new(name='UVMap')
        continue
    me = o.data
    if len(me.uv_layers) == 0: me.uv_layers.new(name='UVMap')
    for nm in ('pbr', 'lm'):
        if me.uv_layers.get(nm): me.uv_layers.remove(me.uv_layers[nm])
    me.uv_layers.new(name='pbr'); me.uv_layers.new(name='lm')
    me.uv_layers.active_index = 0
    for i, l in enumerate(me.uv_layers): l.active_render = (i == 0)
    bm = bmesh.new(); bm.from_mesh(me)
    # weld coincident vertices so lightmap islands follow surfaces, not single triangles (no AO seams along every
    # triangle edge); creases > 30 deg are marked sharp first so shading stays as it was
    for e in bm.edges:
        if len(e.link_faces) == 2 and e.calc_face_angle(0) > math.radians(30): e.smooth = False
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
    uvl = bm.loops.layers.uv['pbr']
    M = o.matrix_world; R = M.to_3x3()
    for f in bm.faces:
        m = me.materials[f.material_index] if f.material_index < len(me.materials) else None
        s = SETOF.get(m.name) if m else None
        tile = LIB[s]['tile'] if s else 1.0
        n = (R @ f.normal); a = (abs(n.x), abs(n.y), abs(n.z))
        for l in f.loops:
            p = M @ l.vert.co
            if a[2] >= max(a[0], a[1]): u, v = p.x * (1 if n.z >= 0 else -1), p.y
            elif a[1] >= a[0]: u, v = p.x * (-1 if n.y > 0 else 1), p.z
            else: u, v = p.y * (1 if n.x > 0 else -1), p.z
            l[uvl].uv = (u / tile, v / tile)
    bm.to_mesh(me); bm.free()

# ---------------------------------------------------------------- 3. UV 'lm' (one atlas for the building)
bpy.ops.object.select_all(action='DESELECT')
for o in meshes: o.select_set(True)
bpy.context.view_layer.objects.active = meshes[0]
for o in meshes: o.data.uv_layers.active = o.data.uv_layers['lm']
bpy.ops.object.mode_set(mode='EDIT')
bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0.0, area_weight=0.0, scale_to_bounds=False)
bpy.ops.uv.pack_islands(udim_source='CLOSEST_UDIM', rotate=True, margin_method='FRACTION', margin=4.0 / AO)
bpy.ops.object.mode_set(mode='OBJECT')
for o in meshes: o.data.uv_layers.active_index = 0
print(f'[pbr] uvs done {time.time() - t0:.0f}s')

# ---------------------------------------------------------------- 4. AO bake (Cycles, ground plane at grade)
zmin = min((o.matrix_world @ Vector(c)).z for o in meshes for c in o.bound_box)
if not opt('nobake'):
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = SAMPLES
    sc.render.threads_mode = 'FIXED'; sc.render.threads = 2       # shared 4-CPU machine
    if sc.world is None: sc.world = bpy.data.worlds.new('w')
    sc.world.light_settings.distance = AODIST
    bpy.ops.mesh.primitive_plane_add(size=400, location=(sum((o.matrix_world @ Vector(c)).x for o in meshes for c in o.bound_box) / (8 * len(meshes)),
                                                         sum((o.matrix_world @ Vector(c)).y for o in meshes for c in o.bound_box) / (8 * len(meshes)), zmin - 0.02))
    ground = bpy.context.active_object; ground.name = '__pbr_ground'
    occl = []
    for rel in [x for x in (opt('occluders') or '').split(',') if x]:
        with bpy.data.libraries.load(os.path.join(REPO, 'assets', 'blender', rel + '.blend'), link=True) as (src, dst):
            dst.objects = list(src.objects)
        for ob in dst.objects:
            if ob and ob.type == 'MESH': bpy.context.scene.collection.objects.link(ob); occl.append(ob)
    print(f'[pbr] occluders: {len(occl)} objects')
    # leaves / twig cards would print dark blobs under every crown (and trees are bare in winter): bake with
    # copies of the skipped objects that keep only their non-leaf faces (trunks, branches still occlude)
    LEAF = re.compile(opt('leaf-mats', r'leaf|twig|foliage|liriope|groundcover'), re.I)
    tmp = []
    for o in skipped:
        if not any(m and LEAF.search(m.name) for m in o.data.materials): continue
        c = o.copy(); c.data = o.data.copy(); bpy.context.scene.collection.objects.link(c)
        bm = bmesh.new(); bm.from_mesh(c.data)
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.material_index < len(c.data.materials) and c.data.materials[f.material_index]
                                   and LEAF.search(c.data.materials[f.material_index].name)], context='FACES')
        bm.to_mesh(c.data); bm.free()
        o.hide_render = True; tmp.append((o, c))
    print(f'[pbr] leaf-free occluder copies: {len(tmp)}')
    img = bpy.data.images.new(f'{SLUG}_ao', AO, AO, alpha=False, float_buffer=False)
    img.colorspace_settings.name = 'Non-Color'
    added = []
    for m in mats:
        if not m.use_nodes: m.use_nodes = True
        nt = m.node_tree
        tn = nt.nodes.new('ShaderNodeTexImage'); tn.image = img; tn.name = '__pbr_bake'
        un = nt.nodes.new('ShaderNodeUVMap'); un.uv_map = 'lm'; un.name = '__pbr_uv'
        nt.links.new(un.outputs[0], tn.inputs[0])
        for n in nt.nodes: n.select = False
        tn.select = True; nt.nodes.active = tn
        added.append((nt, tn, un))
    bpy.ops.object.select_all(action='DESELECT')
    for o in meshes:
        o.select_set(True)
        # Cycles writes bake pixels at the ACTIVE / active-render UV map, not at the node's UV input
        lm = o.data.uv_layers['lm']; o.data.uv_layers.active = lm; lm.active_render = True
    bpy.context.view_layer.objects.active = meshes[0]
    sc.render.bake.margin = 6; sc.render.bake.margin_type = 'EXTEND'
    bpy.ops.object.bake(type='AO', use_clear=True, margin=6)
    img.filepath_raw = os.path.join(WORK, 'ao.png'); img.file_format = 'PNG'; img.save()
    for nt, tn, un in added: nt.nodes.remove(tn); nt.nodes.remove(un)
    for o in meshes: o.data.uv_layers.active_index = 0; o.data.uv_layers[0].active_render = True
    bpy.data.objects.remove(ground, do_unlink=True)
    for ob in occl: bpy.context.scene.collection.objects.unlink(ob)
    for o, c in tmp: o.hide_render = False; me = c.data; bpy.data.objects.remove(c, do_unlink=True); bpy.data.meshes.remove(me)
    bpy.data.images.remove(img)
    print(f'[pbr] AO baked {AO}px {SAMPLES} spp in {time.time() - t0:.0f}s')

# ---------------------------------------------------------------- 4b. own maps: export the colour map + UV density
for mn, info in REPORT['own'].items():
    m = bpy.data.materials[mn]; im = own_image(m)
    w, h = im.size
    px = np.array(im.pixels[:], dtype=np.float32).reshape(h, w, im.channels)[::-1, :, :3]   # top row first
    info['file'] = f'own_{re.sub(r"[^A-Za-z0-9]+", "_", mn)}.npy'
    np.save(os.path.join(WORK, info['file']), px)
    a3 = auv = 0.0                                 # metres per UV unit from faces using this material
    for o in meshes:
        me = o.data; uv = me.uv_layers[0].data; Mw = o.matrix_world
        for p in me.polygons:
            if p.material_index >= len(me.materials) or me.materials[p.material_index] != m: continue
            vs = [Mw @ me.vertices[i].co for i in p.vertices]; us = [uv[li].uv for li in p.loop_indices]
            for k in range(1, len(vs) - 1):
                a3 += ((vs[k] - vs[0]).cross(vs[k + 1] - vs[0])).length / 2
                auv += abs((us[k] - us[0]).cross(us[k + 1] - us[0])) / 2
    # a Mapping node in front of the image (exported as KHR_texture_transform) scales the texture: 1 / scale UV per tile
    msc = 1.0
    tn = next((n for n in m.node_tree.nodes if n.type == 'TEX_IMAGE' and n.image == im), None)
    if tn and tn.inputs['Vector'].links and tn.inputs['Vector'].links[0].from_node.type == 'MAPPING':
        sv = tn.inputs['Vector'].links[0].from_node.inputs['Scale'].default_value; msc = math.sqrt(abs(sv[0] * sv[1])) or 1.0
    info['map_scale'] = msc
    info['m_per_uv'] = (math.sqrt(a3 / auv) if auv > 1e-9 else 1.0) / msc

# ---------------------------------------------------------------- 5. export
raw = os.path.join(WORK, f'{SLUG}.raw.glb')
bpy.ops.object.select_all(action='DESELECT')
bpy.ops.export_scene.gltf(filepath=raw, export_format='GLB', export_extras=True, export_yup=True, export_apply=True,
                          use_visible=True, export_cameras=False, export_lights=False, export_image_format='AUTO')
REPORT['zmin'] = zmin; REPORT['ao'] = AO; REPORT['samples'] = SAMPLES; REPORT['aoDist'] = AODIST
REPORT['tris'] = sum(len(o.data.loop_triangles) for o in meshes if (o.data.calc_loop_triangles() or True))
json.dump(REPORT, open(os.path.join(WORK, 'pbr.json'), 'w'), indent=1)
if opt('save'): bpy.ops.wm.save_mainfile()
print(f'[pbr] exported {raw} ({time.time() - t0:.0f}s)')
