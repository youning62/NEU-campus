# Lane B progress

Coordinator: lane-B Claude Code session (branch `lane-b/interiors`).

| slug | lead | status | next step |
|---|---|---|---|
| snell-library | Snell lead | RESTART (old r0 deleted per user: positions wrong) | Fetch official NEU library floor maps (library.northeastern.edu) → georeference to `src/world/b/core/snell-library.js` footprint/entrances → photo list → Blender model → compares |
| curry-student-center | Curry lead | RESTART (old r0 deleted per user: positions wrong) | Fetch Curry Student Center floor maps (northeastern.edu) → georeference → photos → Blender → compares |
| ell-hall | Ell lead | RESTART (old r0 deleted per user: positions wrong) | Fetch Ell Hall / Blackman Auditorium plans → georeference → photos → Blender → compares |

## Run log
- 2026-12-18 run 1: restored the lane-B mechanics on the branch (`src/ui/*`, `src/world/interiors/{registry,kit}.js`,
  hook in `src/main.js`) and kept only the three assigned interiors (ISEC/EXP/Ruggles/Cabot/Marino stay in history at
  56a6039 until the three are accepted). Build OK, no runtime errors. Blender available headless via `pip install bpy` (5.3).
  **Blocked:** this cloud session's network did not allow library.northeastern.edu, www.northeastern.edu,
  commons.wikimedia.org, upload.wikimedia.org, graph.mapillary.com, so no official plans or photos yet.
- 2026-12-18 run 1 (cont.): per the user, the old procedural interiors (snell-library, curry-student-center, ell-hall, kit.js)
  were deleted — their placement was wrong. Kept: door mechanic (`src/ui/doors.js`), registry, UI. New pipeline:
  Blender via `research/interiors/tools/bkit.py` (world coords) → `assets/glb/interiors/<slug>.glb` →
  `research/interiors/tools/glb2js.py` → `src/world/interiors/_glb/<slug>.glb.js` → `src/world/interiors/glb.js`
  (`loadInteriorGLB`, merges per material, COL_/WALK_/STAIR_ helpers). Verified with a test cube at a known world position.
  Network: personal environment "NEU-campus" now allows NEU, Wikimedia, Mapillary hosts.
- 2026-12-18 run 1 (cont.): team restructured per the user. Each building lead = research (plans, photos, georef,
  brief) + review; specialist modelling sub-agents per floor/zone (shell per floor, vertical circulation, furniture/
  food court, materials/lighting/signage). Layout: `assets/blender/interiors/<slug>/{georef,materials,zone_*}.py`,
  composed by `assets/blender/interiors/<slug>.py`. Snell scope widened to all public floors.
