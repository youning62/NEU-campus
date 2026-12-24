"""ISEC / EXP landscape generator, step 2 (headless Blender):
blender -b --python research/buildings/isec-exp-landscape/make_blend.py -- <workdir>
Reads <workdir>/mesh.json + <workdir>/tex/*.png written by make_site.py and saves
assets/blender/columbus/site-isec-exp.blend (source of truth; textures packed). Export with tools/blender/blend2glb.py."""
import bpy, json, os, sys
REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
WORK = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else os.path.join(REPO, '.agent/isec-exp/gen')
BLEND = os.path.join(REPO, 'assets/blender/columbus/site-isec-exp.blend')
D = json.load(open(os.path.join(WORK, 'mesh.json')))
bpy.ops.wm.read_factory_settings(use_empty=True)

def mat(name, rough=0.9, metal=0.0, vcol=True, img=None, clip=False, double=False, emit=None, props=None):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; bs = nt.nodes['Principled BSDF']
    bs.inputs['Roughness'].default_value = rough; bs.inputs['Metallic'].default_value = metal
    if vcol:
        ca = nt.nodes.new('ShaderNodeVertexColor'); ca.layer_name = 'Col'; nt.links.new(ca.outputs['Color'], bs.inputs['Base Color'])
    if img:
        im = bpy.data.images.load(img); im.pack()
        tx = nt.nodes.new('ShaderNodeTexImage'); tx.image = im
        nt.links.new(tx.outputs['Color'], bs.inputs['Base Color'])
        if clip:
            rd = nt.nodes.new('ShaderNodeMath'); rd.operation = 'ROUND'
            nt.links.new(tx.outputs['Alpha'], rd.inputs[0]); nt.links.new(rd.outputs[0], bs.inputs['Alpha'])
    if emit:
        bs.inputs['Emission Color'].default_value = emit; bs.inputs['Emission Strength'].default_value = 1.0
    m.use_backface_culling = not double
    for k, v in (props or {}).items(): m[k] = v
    return m
T = os.path.join(WORK, 'tex')
MATS = {
    'iex_ground': mat('iex_ground', 0.9),
    'iex_paint': mat('iex_paint', 0.55, 0.1),
    'iex_steel': mat('iex_steel', 0.3, 0.85),
    'iex_mesh': mat('iex_mesh', 0.4, 0.8, vcol=False, img=os.path.join(T, 'iex-mesh.png'), clip=True, double=True),
    'iex_sign': mat('iex_sign', 0.5, 0.2, vcol=False, img=os.path.join(T, 'iex-signs.png'), clip=True),
    'lampIex': mat('lampIex', 0.4, emit=(1.0, 0.88, 0.66, 1.0)),
    'iex_terr': mat('iex_terr', 0.85, 0.0, vcol=False, img=os.path.join(T, 'iex-terrace.png')),
}
OBJN = {'iex_ground': 'site_paving_walls_stair_beds_planting', 'iex_paint': 'furniture_benches_canopy_hare_signs', 'iex_steel': 'stainless_rails_poles',
        'iex_mesh': 'rail_mesh_infill', 'iex_sign': 'sign_faces', 'lampIex': 'lamp_heads',
        'iex_terr': 'terrace_stone_planks'}
coll = bpy.context.scene.collection
for a in D['acc']:
    name = a['name']
    me = bpy.data.meshes.new(OBJN[name])
    me.from_pydata([tuple(v) for v in a['v']], [], [tuple(f) for f in a['f']])
    assert len(me.polygons) == len(a['f']), (name, len(me.polygons), len(a['f']))
    attr = me.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER')
    uvl = me.uv_layers.new(name='UVMap')
    for poly, sm in zip(me.polygons, a['smooth']): poly.use_smooth = sm
    col, uv = a['col'], a['uv']
    for poly in me.polygons:
        for li in poly.loop_indices:
            vi = me.loops[li].vertex_index
            c = col[vi]; attr.data[li].color = (c[0], c[1], c[2], 1.0); uvl.data[li].uv = uv[vi]
    me.materials.append(MATS[name])
    ob = bpy.data.objects.new(OBJN[name], me); coll.objects.link(ob)
    print(f'{OBJN[name]}: {len(me.polygons)} polys')
# trees / conifers / shrubs from the shared kit (two materials for all planting); game (x, y, z) -> Blender (x, -z, y)
sys.path.insert(0, os.path.join(REPO, 'tools', 'blender')); import treekit
kb = treekit.Batch('planting_trees_shrubs', leaves=True)   # seasons: leaf layer (leaf_treekit)
for p in D.get('plants', []):
    t, x, y, z, seed = p[:5]; loc = (x, -z, y)
    if t == 'tree': kb.bare_tree(seed, p[5], p[6], p[7], loc=loc, bark=p[8])
    elif t == 'conifer': kb.conifer(seed, p[5], p[6], loc=loc)
    else: kb.shrub(seed, p[5], p[6], loc=loc)
kb.build(coll); print(f'planting: {len(D.get("plants", []))} plants, {kb.tris} tris')
os.makedirs(os.path.dirname(BLEND), exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=BLEND, compress=True)
print('SAVED', BLEND)
