# Lane B progress

Coordinator: lane-B Claude Code session (branch `lane-b/interiors`).

| slug | lead | status | next step |
|---|---|---|---|
| snell-library | Snell lead | BASELINE (r0: legacy procedural ground floor restored, not 1:1) | Fetch official NEU library floor maps (library.northeastern.edu) → georeference to `src/world/b/core/snell-library.js` footprint/entrances → photo list → Blender model → compares |
| curry-student-center | Curry lead | BASELINE (r0, not 1:1) | Fetch Curry Student Center floor maps (northeastern.edu) → georeference → photos → Blender → compares |
| ell-hall | Ell lead | BASELINE (r0, not 1:1) | Fetch Ell Hall / Blackman Auditorium plans → georeference → photos → Blender → compares |

## Run log
- 2026-12-18 run 1: restored the lane-B mechanics on the branch (`src/ui/*`, `src/world/interiors/{registry,kit}.js`,
  hook in `src/main.js`) and kept only the three assigned interiors (ISEC/EXP/Ruggles/Cabot/Marino stay in history at
  56a6039 until the three are accepted). Build OK, no runtime errors. Blender available headless via `pip install bpy` (5.3).
  **Blocked:** this cloud session's network did not allow library.northeastern.edu, www.northeastern.edu,
  commons.wikimedia.org, upload.wikimedia.org, graph.mapillary.com, so no official plans or photos yet.
