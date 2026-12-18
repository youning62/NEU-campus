"""Curry Student Center interior generator (OWNED BY THE CURRY LEAD). Run:  python3 -I assets/blender/interiors/curry-student-center.py [zone ...]

Imports georef (plan -> world), materials (palette) and every zone module in ZONES, calls zone.build(bk, G, M),
then exports assets/blender/interiors/curry-student-center.blend + assets/glb/interiors/curry-student-center.glb and
embeds it with research/interiors/tools/glb2js.py.  Pass zone names to build only those (for quick tests):
  python3 -I assets/blender/interiors/curry-student-center.py shell foodcourt
Pass --out=<dir> to export the GLB/.blend into a scratch dir instead (zone specialists testing alone; no glb2js run).

Zone contract: assets/blender/interiors/curry-student-center/zone_<name>.py exposes build(bk, G, M); every object name
starts with the zone prefix (after COL_/WALK_/STAIR_ if it is a helper), e.g. 'FC_counter_3', 'COL_FC_counter_3'.
"""
import importlib, pathlib, subprocess, sys, time

ROOT = pathlib.Path(__file__).resolve().parents[3]
HERE = ROOT / 'assets/blender/interiors/curry-student-center'
sys.path[:0] = [str(HERE), str(ROOT / 'research/interiors/tools')]
SLUG = 'curry-student-center'
ZONES = ['shell', 'quad', 'atrium', 'foodcourt', 'addition', 'circulation']   # zone_<name>.py, built in this order

import bpy, bkit, georef as G, materials

def stats():
    tris = 0; names = set(); n = {'COL_': 0, 'WALK_': 0, 'STAIR_': 0, 'vis': 0}
    for o in bpy.data.objects:
        if o.type != 'MESH': continue
        k = next((p for p in ('COL_', 'WALK_', 'STAIR_') if o.name.startswith(p)), 'vis'); n[k] += 1
        if k == 'vis':
            tris += sum(len(p.vertices) - 2 for p in o.data.polygons)
            for m in o.data.materials:
                if m: names.add(m.name)
    return tris, sorted(names), n

def main(argv):
    out = next((a.split('=', 1)[1] for a in argv if a.startswith('--out=')), None)
    want = [a for a in argv if not a.startswith('--')] or ZONES
    bkit.reset(); G.bind(bkit)
    M = materials.build_materials(bkit)
    for z in want:
        if not (HERE / f'zone_{z}.py').exists():
            print(f'[skip] zone_{z}.py missing'); continue
        t = time.time()
        mod = importlib.import_module(f'zone_{z}')
        before = len(bpy.data.objects)
        mod.build(bkit, G, M)
        print(f'[zone {z}] {len(bpy.data.objects) - before} objects, {time.time() - t:.1f}s')
    # helpers must not carry materials into the GLB (they are removed at runtime anyway, keep them light)
    for o in bpy.data.objects:
        if o.type == 'MESH' and o.name.startswith(('COL_', 'WALK_', 'STAIR_')):
            o.data.materials.clear()
    tris, mats, n = stats()
    print(f'[stats] visible tris {tris}, materials {len(mats)}, helpers {n}')
    if out:
        p = pathlib.Path(out); p.mkdir(parents=True, exist_ok=True)
        bpy.ops.wm.save_as_mainfile(filepath=str(p / f'{SLUG}.blend'))
        bpy.ops.export_scene.gltf(filepath=str(p / f'{SLUG}.glb'), export_format='GLB', export_yup=True, export_apply=True, export_extras=False)
        print('[out]', p / f'{SLUG}.glb', f'{(p / f"{SLUG}.glb").stat().st_size / 1e6:.2f} MB')
        return
    bkit.export(SLUG, str(ROOT))
    glb = ROOT / f'assets/glb/interiors/{SLUG}.glb'
    print('[glb]', glb, f'{glb.stat().st_size / 1e6:.2f} MB')
    subprocess.run([sys.executable, '-I', str(ROOT / 'research/interiors/tools/glb2js.py'), SLUG], check=True)

if __name__ == '__main__':
    main(sys.argv[1:])
