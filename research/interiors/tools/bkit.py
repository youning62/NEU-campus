"""Tiny Blender (bpy) helper for lane-B interiors. Run with plain `python3 -I <script>.py` (bpy is pip-installed).

Coordinates: pass WORLD game coordinates (metres): x = east, z = south, y = up (same as the game).
bkit converts to Blender Z-up (bx = x, by = -z, bz = y); the glTF exporter converts back, so the GLB
lands in world coordinates with no extra transform in three.js.

Object-name conventions read by src/world/interiors/glb.js:
  COL_*    invisible wall/obstacle; its oriented bbox becomes ctx.colliders.addBox
  WALK_*   invisible walkable slab; top face -> ctx.walkable.addFlat at its top y
  STAIR_*  invisible ramp for stairs; rises along the object's local +X (Blender) from bbox min y to max y
  anything else is visible geometry, merged per material at runtime.
"""
import math, bpy

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)

_mats = {}
def mat(name, hex_color, rough=0.7, metal=0.0, emissive=None, alpha=1.0):
    if name in _mats: return _mats[name]
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    h = hex_color.lstrip('#'); rgb = [int(h[i:i+2], 16) / 255 for i in (0, 2, 4)]
    lin = [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in rgb]
    b.inputs['Base Color'].default_value = (*lin, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if emissive:
        e = emissive.lstrip('#'); er = [int(e[i:i+2], 16) / 255 for i in (0, 2, 4)]
        b.inputs['Emission Color'].default_value = (*er, 1); b.inputs['Emission Strength'].default_value = 1.0
    if alpha < 1:
        b.inputs['Alpha'].default_value = alpha
        try: m.surface_render_method = 'BLENDED'
        except Exception: m.blend_method = 'BLEND'
    _mats[name] = m
    return m

def box(name, material, x0, x1, y0, y1, z0, z1, rot_y=0.0, pivot=None):
    """Axis-aligned world box [x0,x1]×[y0,y1]×[z0,z1]; optional rotation rot_y (rad, game convention) about pivot (x,z)."""
    cx, cy, cz = (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2
    bpy.ops.mesh.primitive_cube_add(size=1, location=(cx, -cz, cy))
    o = bpy.context.active_object; o.name = name
    o.scale = (abs(x1 - x0), abs(z1 - z0), abs(y1 - y0))
    if rot_y:
        px, pz = pivot if pivot else (cx, cz)
        dx, dz = cx - px, cz - pz
        c, s = math.cos(rot_y), math.sin(rot_y)
        nx, nz = px + dx * c + dz * s, pz - dx * s + dz * c   # same as the game's addBox rotation
        o.location = (nx, -nz, cy); o.rotation_euler = (0, 0, rot_y)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if material is not None: o.data.materials.append(material)
    return o

def prism(name, material, poly_xz, y0, y1):
    """Vertical prism from a world polygon [(x,z),...] (no long hand lists: derive polys from the traced plan)."""
    import bmesh
    me = bpy.data.meshes.new(name); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    bm = bmesh.new()
    bot = [bm.verts.new((x, -z, y0)) for x, z in poly_xz]; top = [bm.verts.new((x, -z, y1)) for x, z in poly_xz]
    bm.faces.new(bot[::-1]); bm.faces.new(top)
    n = len(poly_xz)
    for i in range(n):
        j = (i + 1) % n; bm.faces.new((bot[i], bot[j], top[j], top[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    if material is not None: me.materials.append(material)
    return o

def export(slug, root):
    bpy.ops.wm.save_as_mainfile(filepath=f'{root}/assets/blender/interiors/{slug}.blend')
    bpy.ops.export_scene.gltf(filepath=f'{root}/assets/glb/interiors/{slug}.glb', export_format='GLB',
                              export_yup=True, export_apply=True, export_extras=False)
