# Levine Hall (106-122 St. Stephen St) - facade campaign pass (2026-12-23). Re-runnable headless bpy script:
#   blender -b assets/blender/north/levine-hall.blend --python research/buildings/levine-hall/facades.py
#
# The exterior was already rebuilt as modelled geometry on 2026-12-18 (r1, see spec.md): every facade - St Stephen
# frontage (canted bays, 4 arched limestone entries with stoops, modillion cornice, shaped bay parapets, corner tower
# with urns), Opera Place, the NE end wall, the rear wings and their three light courts - has recessed openings with
# frames, meeting rails, stone sills / keystone lintels, belt course, water table, cornice, parapets and the four roof
# bulkheads. The 2026-12-23 review against the Mapillary references (1161343329732517, 1765509124536320,
# 1607216994046625, 1802323771020199, 1420733454928728) found no missing or miscounted element, so this pass does not
# change geometry. It:
#   1. gives the materials honest names for the phase-2 materials pass (custom props such as neuMapSRGB are kept);
#   2. checks that every mesh has a UV map (the exporter drops TEXCOORD_0 otherwise);
#   3. prints the triangle / material budget, saves, and exports assets/glb/north/levine-hall.glb.
import bpy, os, sys

REPO = os.path.abspath(os.path.join(os.path.dirname(bpy.data.filepath), '..', '..', '..'))
RENAME = {   # old -> honest name (glass / lamp prefixes drive the night behaviour and stay)
    'lvBrick': 'brick_buff', 'lvStone': 'limestone', 'lvFrameDark': 'frame_bronze_dark',
    'lvInterior': 'interior_dark', 'lvRoof': 'roof_membrane_white',
    'glassLitLevine': 'glassLitLevine', 'lampLevine': 'lampLevine',
}

def main():
    for old, new in RENAME.items():
        m = bpy.data.materials.get(old)
        if m and old != new: m.name = new
    tris = 0
    for o in bpy.data.objects:
        if o.type != 'MESH': continue
        if not o.data.uv_layers: o.data.uv_layers.new(name='UVMap')
        tris += sum(len(p.vertices) - 2 for p in o.data.polygons)
        mats = [m.name for m in o.data.materials if m]
        assert all(m in RENAME.values() for m in mats), (o.name, mats)
    print('LEVINE', len([o for o in bpy.data.objects if o.type == 'MESH']), 'objects', tris, 'tris')
    bpy.ops.wm.save_mainfile()
    sys.argv = [sys.argv[0], '--', os.path.join(REPO, 'assets/glb/north/levine-hall.glb')]
    bp = os.path.join(REPO, 'tools/blender/blend2glb.py')
    exec(compile(open(bp).read(), bp, 'exec'), {'__name__': '__main__', '__file__': bp})

main()
