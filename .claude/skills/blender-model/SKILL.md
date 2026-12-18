---
name: blender-model
description: Model or modify any NEU campus building (exterior or interior) in Blender and get it into the game. Use for every 3D modelling or geometry change in this repo instead of hand-writing coordinates in JS.
---

# Blender workflow (source of truth = .blend)

Files per building:

| What | Path | Committed |
|---|---|---|
| Blender source | `assets/blender/<region>/<slug>.blend` (interiors: `assets/blender/interiors/<slug>.blend`) | yes |
| Game geometry | `assets/glb/<region>/<slug>.glb` (made from the .blend; never edit by hand) | yes |
| Logic | `src/world/b/<region>/<slug>.js`: colliders, labels, POIs, doors, `replaces`, updaters | yes |
| Reference photos/plans | `research/raw/...` | no (git-ignored) |

When `assets/glb/<region>/<slug>.glb` exists, the game (src/main.js) runs the JS module for its
colliders/labels and then **swaps its meshes for the GLB**. `?noglb` in the URL shows the old JS meshes.

Axes in Blender: **X = east, Y = north, Z = up**, metres; origin 42.3398 N, 71.0892 W
(game: x = east, z = south = −Y). The glTF exporter converts. Never move a building's origin.

## Setup (once per machine)
```bash
bash tools/blender/setup.sh             # Blender 5.2.6, Xvfb, MCP server+add-on (telemetry off), extensions
tools/blender/start-blender-mcp.sh      # interactive Blender (GUI on Xvfb :99) with MCP socket on :9876
```

## Two ways to drive Blender
1. **Headless bpy scripts** (default for agents, parallel-safe): write a script, run
   `blender -b assets/blender/<region>/<slug>.blend --python my_edit.py` and save in the script
   (`bpy.ops.wm.save_mainfile()`). One process per building, so many agents can work at once.
2. **Blender MCP** (interactive, one session at a time): `.mcp.json` registers the `blender` MCP server
   (tools such as get_scene_info, execute_blender_code, get_viewport_screenshot). Without the MCP
   tools loaded, `python3 tools/blender/bmcp.py exec script.py` sends a script to the running Blender.
   Only one agent may use the live Blender at a time: claim it in STATUS.md.

## Loop for one building
1. Get the .blend: **every existing building already has one** (`assets/blender/<region>/<slug>.blend`,
   imported 2026-12-18; `assets/blender/campus.blend` links them all for context). Until a building's
   GLB exists, the game still shows its JS meshes; your first Blender export switches it over.
   For a new building, or to re-import after a JS change, create it from the current game:
   `node tools/build.mjs --out=.agent/export && node tools/export-glb.mjs --dir=.agent/export --out=.agent/glb --only=<slug>`
   then `blender -b --python tools/blender/glb2blend.py -- .agent/glb/b/<region>/<slug>.glb assets/blender/<region>/<slug>.blend`.
2. Model in Blender (bpy): real dimensions from plans and photos; use modifiers (Array for window bays,
   Bevel, Solidify), and keep object names meaningful (`facade_south`, `entrance_canopy`, …).
   Useful extensions are installed: **Archimesh** (rooms, doors, windows, stairs), **Perspective Match**
   (match a camera to a reference photo, then model against it).
3. Materials: Principled BSDF only (base colour, roughness, metallic, image textures).
   Night behaviour comes from material custom property `neuNight` (kept from export, don't delete),
   or from the material name prefix: `glassLit…` (warm glow at night), `glass…` (dims at night), `lamp…` (on at night).
4. Export: `blender -b assets/blender/<region>/<slug>.blend --python tools/blender/blend2glb.py -- assets/glb/<region>/<slug>.glb`
5. Build and compare: `node tools/build.mjs` (regenerates `src/world/b/_glb.js`), then shots with
   `node tools/shot.mjs` against the reference photos (day and night, 960×540). Same acceptance as before.
6. Keep collider changes in the JS module in step with the geometry (doors, notches).

## Rules
- No hand-written coordinate lists for geometry in JS anymore; JS only for logic and colliders.
- Keep each GLB small: reuse materials, instance repeated parts (linked duplicates), textures ≤ 2048 px.
- Telemetry and online asset add-ons (PolyHaven, Sketchfab, Hyper3D) stay **off**.
- Don't commit reference imagery; Google imagery is banned entirely.

## Known pitfalls (2026-12-18)
- A mesh whose materials have no image texture may be exported without TEXCOORD_0. three then fails to compile with `uv4294967295` if anything expects UVs. Keep a UV map on every mesh, or bake the colours into a colour attribute.
- `glass…`-named materials get their day tint from the plain base colour, not from vertex colours. Give them a real base colour.
- Kit maps are linear data. The loader restores this by stamp, by name or by `Material_<i>`. If you rename a material that uses a kit map, set the custom property `neuMapLinear = 1`. If you re-encode the map to sRGB in Blender, set `neuMapSRGB = 1` instead.
- Decals and signs with alpha get polygonOffset in the loader. Still keep them 2–5 cm off the wall.
