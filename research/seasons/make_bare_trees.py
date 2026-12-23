# Headless: blender -b --python research/seasons/make_bare_trees.py -- [species ...]
# Winter (bare) models of the deciduous street-tree species (seasons agent, 2026-12-23), made with tools/blender/treekit.py:
#   assets/blender/props/tree-<sp>-bare.blend -> assets/glb/props/tree-<sp>-bare.glb
#   near 'tree-<sp>-bare'      : treekit bare_tree (bark tubes + alpha twig cards, 2 materials treekit_bark / treekit_twig)
#   LOD1 'LOD1-tree-<sp>-bare' : the same tree with lod=1 (2 branch levels, bigger twig cards)
# The .blend keeps treekit's real atlas (for Blender previews); the GLB is exported with an 8x8 white stand-in image
# (keeps the UVs, saves ~250 KB per species): the game paints the twig texture itself (bareTrees.js, procedural).
# Normalised like the leafy models (src/world/streetscape/greenery/treegeo.js ARCH): height exactly H0 m, crown width
# scaled toward W0 (clamped 0.8-1.35x so trunks don't get fat), trunk at the origin. The game instances them with the
# same per-tree scale (measured crown / height) as the leafy model and shows them in winter
# (src/world/lib/bareTrees.js merges bark + twig into one draw per LOD band). Spruce is evergreen: no bare model.
import bpy, sys, os
REPO = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.join(REPO, 'tools', 'blender')); import treekit

# species: (W0, H0) from ARCH, treekit form, dbh (m), crown base (m) or None, bark hex
SP = {
    'honeylocust': (11, 11, 'vase', 0.34, 2.4, '#5e5248'),
    'londonplane': (12, 14, 'oval', 0.50, 2.8, '#a29b8c'),     # pale mottled bark
    'pinoak':      (9, 14, 'oval', 0.40, 1.8, '#6b6259'),       # central leader, branches low
    'linden':      (8.5, 12, 'oval', 0.34, 2.2, '#6e6358'),
    'zelkova':     (11, 12.5, 'vase', 0.40, 2.2, '#7a7066'),
    'cherry':      (6.5, 6, 'vase', 0.20, 1.3, '#5a4642'),
    'oak':         (15, 12.5, 'vase', 0.55, 2.6, '#5f574e'),    # broad, spreading
    'willow':      (14, 13, 'vase', 0.55, 2.4, '#7a6a48'),      # no weeping form in treekit: broad vase, yellowish twigs read
}
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
ONLY = argv or list(SP)


def normalise(ob, W0, H0):
    me = ob.data; zs = [v.co.z for v in me.vertices]; s = H0 / max(zs)
    xs = [v.co.x for v in me.vertices]; ys = [v.co.y for v in me.vertices]
    w = max(max(xs) - min(xs), max(ys) - min(ys)) * s
    k = max(0.8, min(1.35, W0 / w))
    for v in me.vertices: v.co.x *= s * k; v.co.y *= s * k; v.co.z *= s
    return w * k


for sp in ONLY:
    W0, H0, form, dbh, cb, bark = SP[sp]
    bpy.ops.wm.read_factory_settings(use_empty=True)
    treekit._MATS.clear()
    seed = 7100 + sorted(SP).index(sp) * 13
    out = {}
    for lod, name in ((0, 'tree-%s-bare' % sp), (1, 'LOD1-tree-%s-bare' % sp)):
        kb = treekit.Batch(name)
        kb.bare_tree(seed, H0, dbh, form, loc=(0, 0, 0), bark=bark, crown_base=cb, lod=lod)
        ob = kb.build(name=name); w = normalise(ob, W0, H0)
        out[name] = (kb.tris, round(w, 1))
    blend = os.path.join(REPO, 'assets', 'blender', 'props', 'tree-%s-bare.blend' % sp)
    bpy.ops.wm.save_as_mainfile(filepath=blend)
    # GLB: same objects, twig atlas swapped for a tiny stand-in (not saved into the .blend)
    keep = bpy.data.images.new('treekit_uvkeep', 8, 8, alpha=True); keep.generated_color = (1, 1, 1, 1); keep.pack()
    for n in bpy.data.materials['treekit_twig'].node_tree.nodes:
        if n.type == 'TEX_IMAGE': n.image = keep
    glb = os.path.join(REPO, 'assets', 'glb', 'props', 'tree-%s-bare.glb' % sp); raw = glb[:-4] + '.raw.glb'
    bpy.ops.export_scene.gltf(filepath=raw, export_format='GLB', export_extras=True, export_yup=True, export_apply=True,
                              use_visible=True, export_cameras=False, export_lights=False, export_image_format='AUTO')
    import subprocess
    subprocess.run([os.path.join(REPO, 'node_modules', '.bin', 'gltfpack'), '-i', raw, '-o', glb, '-cc', '-kn', '-km', '-ke', '-kv'], check=True)
    os.remove(raw)
    print('BARE', sp, out, blend, glb, os.path.getsize(glb))
