"""Snell-Curry court: geometry step 2 (headless Blender).
usage: blender -b --python research/buildings/snell-curry-court/gen_blend.py
Reads .agent/scc/geom.json (written by gen_geom.py) + tex/*.png and (re)creates
assets/blender/core/site-snell-curry-court.blend: one object per material (draw-call budget), textures packed.
Then: blender -b assets/blender/core/site-snell-curry-court.blend --python tools/blender/blend2glb.py -- assets/glb/core/site-snell-curry-court.glb
"""
import bpy, json, os

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
G = json.load(open(os.path.join(REPO, '.agent/scc/geom.json')))
OUTB = os.environ.get('SCC_OUT') or os.path.join(REPO, 'assets/blender/core/site-snell-curry-court.blend')   # terrain r3: SCC_OUT / SCC_NO_PLANTS for the rebuild (site-terrain/court_r3_build.sh)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

# material name -> (object name, texture, base colour, roughness, metallic, use vertex colour, double sided, emission)
SPEC = {
    'pave':      ('court_paving_brick', 'pave.jpg', None, 0.92, 0.0, False, False, None),
    'rose':      ('court_compass_rose_pavers', 'rose.jpg', None, 0.9, 0.0, False, False, None),
    'granite':   ('court_granite_steps_curbs_caps_boulders', 'granite.jpg', None, 0.75, 0.0, True, False, None),   # texture x vertex colour (grey boulders)
    'brickwall': ('court_planter_brick_walls', 'brickwall.jpg', None, 0.9, 0.0, False, False, None),
    'mulch':     ('court_bed_mulch', 'mulch.jpg', None, 0.97, 0.0, False, False, None),
    'boulder':   ('court_glacial_boulders', 'boulder.jpg', None, 0.8, 0.0, True, False, None),     # smooth shaded, texture x vertex colour
    'foliage':   ('court_liriope_groundcover', 'foliage.jpg', None, 0.9, 0.0, False, True, None),
    'metal':     ('court_rails_lamps_bollards_bins', None, (1, 1, 1, 1), 0.38, 0.55, True, True, None),
    'banner':    ('court_banners', None, (1, 1, 1, 1), 0.8, 0.0, True, True, None),
    'lampGlow':  ('court_lamp_globes_bollard_heads_string_lights', None, (0.95, 0.93, 0.86, 1), 0.35, 0.0, False, True, (1.0, 0.82, 0.55)),
}
MATNAME = {'pave': 'scc-brick-pave', 'rose': 'scc-rose-pavers', 'granite': 'scc-granite', 'brickwall': 'scc-brick-wall', 'mulch': 'scc-mulch', 'boulder': 'scc-boulder',
           'foliage': 'scc-foliage', 'metal': 'scc-metal', 'banner': 'scc-banner', 'lampGlow': 'lampGlow-scc'}


def make_mat(key):
    obj, tex, base, rough, metal, vcol, dbl, emis = SPEC[key]
    m = bpy.data.materials.new(MATNAME[key]); m.use_nodes = True
    nt = m.node_tree; bsdf = nt.nodes['Principled BSDF']
    bsdf.inputs['Roughness'].default_value = rough
    bsdf.inputs['Metallic'].default_value = metal
    if tex:
        img = bpy.data.images.load(os.path.join(HERE, 'tex', tex)); img.pack()
        tn = nt.nodes.new('ShaderNodeTexImage'); tn.image = img
        if vcol:
            cn = nt.nodes.new('ShaderNodeVertexColor'); cn.layer_name = 'Col'
            mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs['Factor'].default_value = 1.0
            nt.links.new(tn.outputs['Color'], mx.inputs['A']); nt.links.new(cn.outputs['Color'], mx.inputs['B'])
            nt.links.new(mx.outputs['Result'], bsdf.inputs['Base Color'])
        else:
            nt.links.new(tn.outputs['Color'], bsdf.inputs['Base Color'])
    elif vcol:
        cn = nt.nodes.new('ShaderNodeVertexColor'); cn.layer_name = 'Col'
        nt.links.new(cn.outputs['Color'], bsdf.inputs['Base Color'])
    else:
        bsdf.inputs['Base Color'].default_value = base
    if emis:
        bsdf.inputs['Emission Color'].default_value = (*emis, 1)
        bsdf.inputs['Emission Strength'].default_value = 1.0
    m.use_backface_culling = not dbl
    return m


for key, data in G.items():
    if key not in SPEC: raise SystemExit('unknown material ' + key)
    me = bpy.data.meshes.new(SPEC[key][0])
    me.from_pydata([tuple(v) for v in data['v']], [], [tuple(f) for f in data['f']])
    me.update()
    uv = me.uv_layers.new(name='UVMap')
    for poly in me.polygons:
        for li in poly.loop_indices:
            vi = me.loops[li].vertex_index
            uv.data[li].uv = data['uv'][vi]
    if SPEC[key][5]:
        ca = me.color_attributes.new(name='Col', type='FLOAT_COLOR', domain='POINT')
        for i, c in enumerate(data['col']): ca.data[i].color = (c[0], c[1], c[2], 1.0)
    for p in me.polygons: p.use_smooth = key in ('foliage', 'lampGlow', 'boulder')
    me.materials.append(make_mat(key))
    ob = bpy.data.objects.new(SPEC[key][0], me)
    scene.collection.objects.link(ob)
    print('object', ob.name, len(me.vertices), 'verts', len(me.polygons), 'faces')

# planting: treekit (tools/blender/treekit.py) - one object, two materials (treekit_bark, treekit_twig)
import sys
sys.path.insert(0, os.path.join(REPO, 'tools', 'blender'))
import treekit
kb = treekit.Batch('court_trees_shrubs_treekit', leaves=True)   # seasons: leaf layer (leaf_treekit)
for q in ([] if os.environ.get('SCC_NO_PLANTS') else json.load(open(os.path.join(REPO, '.agent/scc/plants.json')))):
    loc = (q['x'], -q['z'], q['y'])                    # game -> blender
    tint = q.get('tint')                       # sRGB leaf tint (or list of tints), treekit leaf_tint
    if q['t'] == 'shrub': kb.shrub(q['seed'], q['kind'], q['size'], loc, leaf_tint=tint)
    elif q['t'] == 'conifer': kb.conifer(q['seed'], q['h'], q['kind'], loc, leaf_tint=tint)
    else: kb.bare_tree(q['seed'], q['h'], q['dbh'], q['form'], loc, q.get('bark'), crown_base=q.get('crown_base'))
if not os.environ.get('SCC_NO_PLANTS'):
    ob = kb.build(name='court_trees_shrubs_treekit')
    print('treekit tris', kb.tris)

os.makedirs(os.path.dirname(OUTB), exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=OUTB, compress=True)
print('SAVED', OUTB)
