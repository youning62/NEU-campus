"""Snell Library interior generator (owned by the Snell lead). Run:  python3 -I assets/blender/interiors/snell-library.py
Builds every zone in assets/blender/interiors/snell-library/zone_<name>.py (each exposes build(bk, G, M)),
then saves assets/blender/interiors/snell-library.blend, exports assets/glb/interiors/snell-library.glb and
regenerates src/world/interiors/_glb/snell-library.glb.js.
Env: SNELL_ZONES=f1,vc  -> build only those zones (quick local test). A PARTIAL run (SNELL_ZONES set, or any zone failed) never
touches the shared outputs: it writes partial.{blend,glb,glb.js} to $SNELL_OUT (default .agent/snell-library-<zones>/).
Only a FULL run (every zone file built OK) writes the .blend, the GLB and src/world/interiors/_glb/snell-library.glb.js.
A zone that throws is skipped with a traceback, so the others still build (but that run is then partial).
Exports are serialised with a lock file so two specialists never write the GLB at the same time.
"""
import os, sys, time, importlib, subprocess, fcntl

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
sys.path[:0] = [os.path.join(HERE, 'snell-library'), os.path.join(ROOT, 'research/interiors/tools')]

import bkit as bk
import georef as G
import materials as M

ZONES = ['f1', 'f2', 'f3', 'f4', 'vc', 'fu',   # F1..F4 floors, vertical circulation, furniture/stacks upper floors
         'll_shell', 'll_stacks', 'll_vc']   # Lower Level round: shell/rooms, stacks/archives/furniture, stair 1 LL->F1 + LL elevators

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
        import bpy
        def vis_tris():
            return sum(len(p.vertices) - 2 for o in bpy.data.objects if o.type == 'MESH' and not o.name.startswith(('COL_', 'WALK_', 'STAIR_')) for p in o.data.polygons)
        per = {}
        for z in sel:
            path = os.path.join(HERE, 'snell-library', f'zone_{z}.py')
            if not os.path.exists(path): continue
            t0 = time.time(); tr0 = vis_tris()
            try:
                mod = importlib.import_module(f'zone_{z}')
                mod.build(bk, G, M)
                built.append(z); per[z] = vis_tris() - tr0
                print(f'[snell] zone {z} built in {time.time() - t0:.1f}s, visible tris {per[z]}')
            except Exception:
                import traceback; traceback.print_exc(); print(f'[snell] ZONE {z} FAILED - skipped')
        import bpy
        tris = sum(len(p.vertices) - 2 for o in bpy.data.objects if o.type == 'MESH' and not o.name.startswith(('COL_', 'WALK_', 'STAIR_')) for p in o.data.polygons)
        nmat = len([m for m in bpy.data.materials if m.users])
        ncol = len([o for o in bpy.data.objects if o.name.startswith('COL_')])
        nwalk = len([o for o in bpy.data.objects if o.name.startswith(('WALK_', 'STAIR_'))])
        print(f'[snell] zones {built}: visible tris ~{tris}, materials {nmat}, colliders {ncol}, walkables {nwalk}')
        print('[snell] materials:', sorted(m.name for m in bpy.data.materials if m.users))
        rogue = [m.name for m in bpy.data.materials if m.users and not m.name.startswith('snell_')]
        if rogue: print('[snell] WARNING materials not from materials.py:', rogue)
        join_per_material()
        # Size budget (GLB <= ~3 MB): everything here is flat-shaded boxes/prisms, so export WITHOUT normals and UVs.
        # glTF clients must then compute flat normals (three's GLTFLoader sets material.flatShading), and Blender can share
        # the 8 corner vertices of a box instead of 24 split ones: about 4x smaller than the default export.
        # Only a FULL run (all zones, no SNELL_ZONES) writes the shared outputs. A partial run writes to a scratch dir
        # (SNELL_OUT, default .agent/snell-library-<zones>/) so other agents never shoot an incomplete building.
        full = 'SNELL_ZONES' not in os.environ and set(built) == {z for z in ZONES if os.path.exists(os.path.join(HERE, 'snell-library', f'zone_{z}.py'))}
        if full:
            blend = f'{ROOT}/assets/blender/interiors/snell-library.blend'
            glb = f'{ROOT}/assets/glb/interiors/snell-library.glb'
            js = f'{ROOT}/src/world/interiors/_glb/snell-library.glb.js'
        else:
            out = os.environ.get('SNELL_OUT') or os.path.join(ROOT, '.agent', 'snell-library-' + '-'.join(sel))
            os.makedirs(out, exist_ok=True)
            blend, glb, js = f'{out}/partial.blend', f'{out}/partial.glb', f'{out}/partial.glb.js'
            print(f'[snell] PARTIAL run (zones {built}): outputs go to {out}/ only; the shared GLB is untouched.'
                  + ('' if 'SNELL_ZONES' in os.environ else ' (a zone FAILED: fix it, then re-run)'))
        bpy.ops.wm.save_as_mainfile(filepath=blend)
        bpy.ops.export_scene.gltf(filepath=glb, export_format='GLB', export_yup=True, export_apply=True, export_extras=False,
                                  export_normals=False, export_texcoords=False)
        import base64
        b64 = base64.b64encode(open(glb, 'rb').read()).decode()
        open(js, 'w').write('// GENERATED by assets/blender/interiors/snell-library.py from ' + os.path.relpath(glb, ROOT) +
                            '. Do not edit.\nexport default "' + b64 + '";\n')
        print(f'[snell] {"FULL" if full else "partial"} glb {os.path.getsize(glb) // 1024} KiB -> {os.path.relpath(glb, ROOT)}, {os.path.relpath(js, ROOT)}')
    finally:
        fcntl.flock(lock, fcntl.LOCK_UN)

main()
