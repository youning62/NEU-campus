# Switch to Blender (2026-12-18): applies to every lane-A agent

From now on **all geometry is modelled in Blender**. Do not add or change hand-written coordinates
for geometry in JS any more. Read `.claude/skills/blender-model/SKILL.md` first.

## Your building
- Its Blender source already exists: `assets/blender/<region>/<slug>.blend`. It was exported from the
  game on 2026-12-18 15:20Z, so it contains your latest JS work.
  - If you changed your JS module after that time, re-import it first:
    1. `node tools/build.mjs --out=.agent/<slug> --only=<slug>`
    2. `node tools/export-glb.mjs --dir=.agent/<slug> --out=.agent/<slug>-glb --only=<slug>`
    3. `blender -b --python tools/blender/glb2blend.py -- .agent/<slug>-glb/b/<region>/<slug>.glb assets/blender/<region>/<slug>.blend`
       (move the old .blend aside first)
- New buildings without a .blend: build what you have, then import it the same way, or model from
  scratch in Blender at real-world coordinates (X = east, Y = north = −game z, Z = up, metres).

## Rules
- Edit **headless only**: write a bpy script and run
  `blender -b assets/blender/<region>/<slug>.blend --python <script>.py`, with
  `bpy.ops.wm.save_mainfile()` at the end. Keep your scripts in `.agent/<slug>/`, not in the repo.
  **Never** use the live Blender on port 9876 (that one is main's).
- Export: `blender -b assets/blender/<region>/<slug>.blend --python tools/blender/blend2glb.py -- assets/glb/<region>/<slug>.glb`.
  Then `node tools/build.mjs …` picks it up automatically and the GLB replaces your JS meshes in game
  (`?noglb` in the shot URL shows the old JS meshes, via `--q=noglb=1` in shot.mjs).
- The JS module still owns colliders, labels, POIs, `replaces`, `hidesRoads` and doors. If you move a wall or
  entrance in Blender, update the collider in JS to match. Leave the old JS geometry code in place
  (it becomes the `?noglb` fallback), but stop editing it.
- Materials: Principled BSDF. Keep the `neuNight` custom property on existing materials. New
  glass is named `glass…` (dims at night) or `glassLit…` (warm glow at night); night-only lights are named `lamp…`.
- Do real modelling: Array modifiers for window bays, Bevel, Solidify, booleans for openings, real profiles
  for cornices and mullions; Archimesh is installed for doors, windows and stairs. Apply modifiers on
  export (blend2glb does this).
- Size: keep each GLB ≲ 3 MB (it is meshopt-compressed); reuse materials; no textures over 2048 px.
- Screenshots and compares work as before (`tools/shot.mjs`, the shot semaphore). The acceptance
  standard is unchanged.
- Commit only your own `.blend`, `.glb` and JS files. Main pushes.

## Streetscape props (lamps, signals, benches, bus shelters, fences, GL catenary, …)
- Model each prop type once in Blender: `assets/blender/props/<name>.blend` →
  `assets/glb/props/<name>.glb`.
- Placement stays data-driven in JS (positions from datasets/OSM). Load the GLB with
  `addGLB(ctx, bytes, { parent: group })` from `src/world/lib/glb.js` and instance or clone it per
  position (`InstancedMesh` for counts above ~50).

## Colour space (2026-12-18, glb.js restore())
glTF can't mark a base-colour map as linear, and it can't carry a kit's shader patch. So the loader restores
both from the module's JS materials, matching by stamp, by name, or by Blender's `Material_<i>` index.
- **Keep material names** as they come in from the import.
- **Never brighten or darken colours in Blender** to make up for GLB darkening: that is fixed now.
- If you deliberately re-encode a kit map to sRGB in Blender, add the custom property `neuMapSRGB = 1` to that material.

## Shopfronts hook (2026-12-19)
`ctx.shopfronts` is an array. Shop blocks should push one entry per storefront during `build()`:
`{ edge: [[x0,z0],[x1,z1]], awningDepth: 1.2, name: 'Tatte' }`, where `edge` is the facade line in game coordinates.
Streetscape modules run later and read it, so trees, lamps and racks keep clear of the real awning depth.
