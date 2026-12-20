"""Ell Hall interior generator (owner: Ell Hall lead). Run:  python3 -I assets/blender/interiors/ell-hall.py [zone ...]
Builds every zone in assets/blender/interiors/ell-hall/zone_*.py (or only the named ones, for a specialist's quick
test -- the committed GLB must always be a full build), exports assets/blender/interiors/ell-hall.blend +
assets/glb/interiors/ell-hall.glb and regenerates src/world/interiors/_glb/ell-hall.glb.js.
"""
import importlib.util, pathlib, subprocess, sys

ROOT = pathlib.Path(__file__).resolve().parents[3]
HERE = ROOT / 'assets/blender/interiors/ell-hall'
sys.path[:0] = [str(ROOT / 'research/interiors/tools'), str(HERE)]
import bkit as bk       # noqa: E402
import georef as G      # noqa: E402
import materials        # noqa: E402

ZONES = ['lobby', 'foyer', 'corridors', 'fixtures']

def load(name):
    spec = importlib.util.spec_from_file_location(f'zone_{name}', HERE / f'zone_{name}.py')
    m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m); return m

def main(argv):
    zones = argv or ZONES
    bk.reset()
    G.bk = bk
    M = materials.palette(bk)
    for z in zones:
        n0 = len(__import__('bpy').data.objects)
        load(z).build(bk, G, M)
        print(f'[ell-hall] zone {z}: {len(__import__("bpy").data.objects) - n0} objects')
    import bpy
    tris = 0
    for o in bpy.data.objects:
        if o.type == 'MESH' and not o.name.startswith(('COL_', 'WALK_', 'STAIR_')):
            tris += sum(len(p.vertices) - 2 for p in o.data.polygons)
    used = {s.material.name for o in bpy.data.objects if o.type == 'MESH' for s in o.material_slots if s.material}
    print(f'[ell-hall] visible tris {tris}, materials used {len(used)}')
    bk.export('ell-hall', str(ROOT))
    subprocess.run([sys.executable, '-I', str(ROOT / 'research/interiors/tools/glb2js.py'), 'ell-hall'], check=True)
    print('[ell-hall] glb', (ROOT / 'assets/glb/interiors/ell-hall.glb').stat().st_size // 1024, 'KiB')

if __name__ == '__main__':
    main(sys.argv[1:])
