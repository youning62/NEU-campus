# Snell Library interior: rules shared by every zone specialist

Lead and reviewer: the Snell lead. Building brief: `research/interiors/snell-library/brief.md`. **Lead decisions and answers to requests: `lead-notes.md` (check it whenever you start a run).**
Read first: `LANE_B_PROMPT.md` §4 and §6, `ARCHITECTURE.md` (coordinates, colliders/walkables), `research/interiors/tools/bkit.py`.

## Pipeline (one GLB for the whole building)
- `assets/blender/interiors/snell-library.py`: the lead's main script. It imports every `snell-library/zone_<z>.py`
  (`f1 f2 f3 f4 vc fu`), calls `build(bk, G, M)`, saves `.blend`, exports `assets/glb/interiors/snell-library.glb`,
  and regenerates `src/world/interiors/_glb/snell-library.glb.js`. Run it with **`python3 -I assets/blender/interiors/snell-library.py`**.
  Exports are serialised by a file lock, and a zone that throws is skipped (the traceback is printed). Always do a FULL run
  (no `SNELL_ZONES`) before you build the game, otherwise the GLB holds only your zone. `SNELL_ZONES=f2` is for quick local checks.
- `snell-library/georef.py` (lead, read-only for you):
  - `G.w(floor,(px,py))` / `G.poly(floor, pts)`: plan pixel → world (x,z).
  - `G.Y[floor]`: finished floor level (LL −3.0, F1 1.1, F2 5.2, F3 9.3, F4 13.4).
  - `G.CEIL[floor]`: ceiling underside. `G.SLAB` is 0.25.
  - `G.envelope(floor)`: shapely polygon of the usable floor area. It sits inside the exterior shell (inset 0.35 m) and excludes the recess voids.
  - `G.windows_for_edge(a,b,y0,y1)`: exterior window openings to reproduce on an interior perimeter wall.
  - `G.recess_glass_for_edge(a,b,floor)`: true where the wall is the back of an exterior entrance/arcade recess, so it must be glass.
  - `G.FOOT`: exterior footprints. `G.ANCH`: entrance anchors. `G.U`/`G.N`/`G.ROT`: building frame.
  - `G.holes(floor)`: slab openings published by the VC zone.
  - `G.trace(floor)`: the lead's traced plan data.
- `snell-library/kit.py` (lead): `wall()`, `seg_box()`, `window_wall()`, `slab()`, `walk_tiles()`, `uid()`. Use it; ask the lead for new helpers.
- `snell-library/materials.py`: `M.get('wall')` etc. Never create materials yourself. To add a colour, ask the lead
  (≤ ~20 materials for the whole building).

## Plans and georeference
- Official NEU floor maps: `https://library.northeastern.edu/ideas/snell-library-maps/`. The images are served from
  `https://librarydev.northeastern.edu/wp-content/uploads/2026/09/Snell-Library-{Lower-Level,1st-Floor,2nd-Floor,3rd-Floor,4th-Floor}.png`
  and stored locally, git-ignored, under `research/raw/interiors/snell-library/plan-*.png`. They are reference only: never commit or embed them.
- Plan orientation: image up = SSE (along the west facade), image right = WSW. Stair 2 is in the NW corner tower (bottom of
  every plan). Stair 3 is at the top of the image (SW wing / sawtooth corner). Stair 4 is the left (NE) core. Stair 1 is the main stairwell by the elevators.
- Per-floor affine fits come from 8 control points each (building corners), with an rms residual of about 0.6 m. The maps are
  schematic, so align the perimeter to the exterior footprint (`G.envelope`), not to the plan outline. Use the plan
  for partitions, rooms and cores.
- Trace your floor's partitions/rooms in **plan pixels** in your own `research/interiors/snell-library/plan_<z>.json`
  (same structure as `plan.json` → `floors.F1.trace`), and transform them in your zone with `G.poly`. Do not hand-write long world coordinate lists.

## Naming, budgets, physics
- Prefix every object with your zone: `F2_…`, `COL_F2_…`, `WALK_F2_…`, `STAIR_VC_…`. Use `kit.uid(prefix)` for unique names.
- A floor zone owns its floor slab (top at `G.Y[f]`), its `WALK_` tiles (`kit.walk_tiles(..., G.envelope(f) - G.holes(f))`),
  its ceiling (underside `G.CEIL[f]`), its perimeter walls with windows, its partitions, and `COL_` for every wall.
- Budget per zone: about 25k visible tris. Building total: ≤150k tris, GLB < 3 MB, ≤20 materials. Use flat colours only, no textures.
  The main script exports WITHOUT normals/UVs (the game computes flat normals), so ~150k tris ≈ 2.5 MB. Consequence: every surface is flat-shaded;
  round things (cylinders) show facets, so keep segment counts low (8–16). The main script prints per-zone visible tris: check yours.
- Interior faces must not z-fight the exterior shell. Stay ≥ 0.3 m inside the exterior wall planes (the envelope already does this).

## Checking your work
- Scratch: `.agent/snell-library-<z>/` (build out-dir and shots). Never use /tmp shared names.
- `node tools/build.mjs --out=.agent/snell-library-<z> --only=ground,buildings,snell-library`
- `node tools/shot.mjs .agent/snell-library-<z>/x.png "x,y,z,yawDeg,pitchDeg[,fov]" 14 960 540 --dir=.agent/snell-library-<z>`
  (yaw 0 = north, 90 = west, 180 = south, 270 = east. Use only shot.mjs: it holds the shared 4-browser semaphore.) Read your PNGs.
  A shot must print no page errors.
- Top-down check: render a plan-overlay image (your plan_<z>.json traced polygons through `G.poly` drawn over a top-down shot).
- Compares: `research/interiors/snell-library/compare-<z>-<room>.png` = photo | game at 960×540 each. Commit only compares whose
  photo has an open licence (Commons CC/PD). Compares made from NEU photos stay in `research/raw/interiors/snell-library/` and are
  only described in your report.

## Hard rules
- Edit ONLY your own files: `assets/blender/interiors/snell-library/zone_<z>.py`, `research/interiors/snell-library/plan_<z>.json`,
  your compares/notes `research/interiors/snell-library/<z>-*`, and your scratch dir. Never touch other zones, georef/kit/materials,
  `src/`, or the other buildings' files (Curry and Ell leads work in the same checkout).
- No git write commands (no add/commit/push/checkout/stash/reset). No Google imagery or APIs.
- Report back to the Snell lead: what you built, compares, what still doesn't match, and the tri count.
