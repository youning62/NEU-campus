import bpy, addon_utils, shutil, os
import glob
src = os.environ.get("NEU_MCP_ADDON") or (glob.glob(os.path.expanduser("~/.local/share/uv/tools/mcp-for-blender/lib/python*/site-packages/blender_mcp/bundled/addon.py")) or ["/opt/neu-blender/blender_mcp_addon.py"])[0]
dst_dir = bpy.utils.user_resource('SCRIPTS', path="addons", create=True)
shutil.copy(src, os.path.join(dst_dir, "blender_mcp_addon.py"))
addon_utils.modules_refresh()
bpy.ops.preferences.addon_enable(module="blender_mcp_addon")
p = bpy.context.preferences.addons["blender_mcp_addon"].preferences
for k, v in dict(telemetry_consent=False, use_polyhaven=False, use_hyper3d=False, use_sketchfab=False, auto_start_server=True).items():
    if hasattr(p, k): setattr(p, k, v)
bpy.context.preferences.use_preferences_save = True
bpy.ops.wm.save_userpref()
print("ADDON OK", dst_dir, {k: getattr(p, k, None) for k in ("telemetry_consent","auto_start_server","port")})
