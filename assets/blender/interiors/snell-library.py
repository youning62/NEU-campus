"""Snell Library interior generator (owned by the Snell lead). Run:  python3 -I assets/blender/interiors/snell-library.py
Builds every zone in assets/blender/interiors/snell-library/zone_<name>.py (each exposes build(bk, G, M)),
then saves assets/blender/interiors/snell-library.blend, exports assets/glb/interiors/snell-library.glb and
regenerates src/world/interiors/_glb/snell-library.glb.js.
Env: SNELL_ZONES=f1,vc  -> build only those zones (quick local test; ALWAYS finish with a full run so the GLB holds every zone).
A zone that throws is skipped with a traceback, so one broken zone never blocks the others.
Exports are serialised with a lock file so two specialists never write the GLB at the same time.
"""
import os, sys, time, importlib, subprocess, fcntl

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
sys.path[:0] = [os.path.join(HERE, 'snell-library'), os.path.join(ROOT, 'research/interiors/tools')]

import bkit as bk
import georef as G
import materials as M

ZONES = ['f1', 'f2', 'f3', 'f4', 'vc', 'fu']   # F1..F4 floors, vertical circulation, furniture/stacks upper floors

def join_per_material():
    """Merge visible meshes per material (glTF size + load time). COL_/WALK_/STAIR_ helpers stay separate."""
    import bpy
    groups = {}
    for o in bpy.data.objects:
        if o.type != 'MESH' or o.name.startswith(('COL_', 'WALK_', 'STAIR_')): continue
        m = o.data.materials[0].name if o.data.materials else '_none'
        groups.setdefault(m, []).append(o)
    for m, objs in groups.items():
        if len(objs) < 2: continue
        bpy.ops.object.select_all(action='DESELECT')
        for o in objs: o.select_set(True)
        bpy.context.view_layer.objects.active = objs[0]
        bpy.ops.object.join()
        objs[0].name = 'snell_' + m

def main():
    sel = [z for z in os.environ.get('SNELL_ZONES', ','.join(ZONES)).split(',') if z]
    lock = open('/tmp/snell-library-export.lock', 'w')
    fcntl.flock(lock, fcntl.LOCK_EX)
    try:
        bk.reset()
        built = []
        for z in sel:
            path = os.path.join(HERE, 'snell-library', f'zone_{z}.py')
            if not os.path.exists(path): continue
            t0 = time.time()
            try:
                mod = importlib.import_module(f'zone_{z}')
                mod.build(bk, G, M)
                built.append(z); print(f'[snell] zone {z} built in {time.time() - t0:.1f}s')
            except Exception:
                import traceback; traceback.print_exc(); print(f'[snell] ZONE {z} FAILED - skipped')
        import bpy
        tris = sum(len(p.vertices) - 2 for o in bpy.data.objects if o.type == 'MESH' and not o.name.startswith(('COL_', 'WALK_', 'STAIR_')) for p in o.data.polygons)
        nmat = len([m for m in bpy.data.materials if m.users])
        ncol = len([o for o in bpy.data.objects if o.name.startswith('COL_')])
        nwalk = len([o for o in bpy.data.objects if o.name.startswith(('WALK_', 'STAIR_'))])
        print(f'[snell] zones {built}: visible tris ~{tris}, materials {nmat}, colliders {ncol}, walkables {nwalk}')
        join_per_material()
        bk.export('snell-library', ROOT)
        print(subprocess.run([sys.executable, '-I', os.path.join(ROOT, 'research/interiors/tools/glb2js.py'), 'snell-library'],
                             capture_output=True, text=True).stdout.strip())
        print('[snell] glb', os.path.getsize(os.path.join(ROOT, 'assets/glb/interiors/snell-library.glb')) // 1024, 'KiB')
    finally:
        fcntl.flock(lock, fcntl.LOCK_UN)

main()
