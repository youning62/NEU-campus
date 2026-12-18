# Curry Student Center interior: common rules for every zone specialist

Lead and reviewer: **Curry lead**. Read this file first, then your own `zone-<name>.md`.

## Where things are
| What | Path | Owner |
|---|---|---|
| Traced plan (plan coordinates, levels, doors, rooms, vendors, stairs) | `research/interiors/curry-student-center/plan.json` | lead (read only for you) |
| Georeference + helpers | `assets/blender/interiors/curry-student-center/georef.py` | lead (read only) |
| Palette | `assets/blender/interiors/curry-student-center/materials.py` | lead (read only; ask for a new key) |
| Main generator / exporter | `assets/blender/interiors/curry-student-center.py` | lead (read only) |
| Your zone | `assets/blender/interiors/curry-student-center/zone_<name>.py` | **you, only this file** |
| Runtime module | `src/world/interiors/curry-student-center.js` | lead |
| Exterior (anchor, never edit) | `src/world/b/core/curry-student-center.js`, `research/buildings/curry-student-center/spec.md` | lane A |
| Helper kit | `research/interiors/tools/bkit.py` (read its docstring) | coordinator |

## Coordinates
- **Plan coordinates (u, v)** = the exterior module's local frame: u runs along the south facade from the SW corner,
  ENE; v runs NNW. Metres, scale 1. `G.W(u, v)` gives world `(x, z)` (x east, z south). `G.UV(x, z)` goes back.
- Building outline in plan: main block u 0..50.4, v 0..~57.4-58.1 (north party wall with Blackman, slightly skewed);
  West Addition u -11.5..0, v 16.6..41 (+ u -4.4..0, v 10.6..16.6); open NW court u 0..7, v 41..46 (outside!);
  canopy entrance block u 2.3..4.8, v 49..57.4.
- Interior wall faces sit **0.3 m inside** the exterior outline (plan.json `shell.inset`).
- Camera yaw (degrees, for `tools/shot.mjs`) of plan directions: +u = 298.2, -u = 118.2, +v = 28.2, -v = 208.2.
- Eye height = floor + 1.7 m. Upper level floor y = 0.6 (provisional), sill 0.15, ceiling 4.0, floor 1 / mezzanine 4.3.
- Quick lookup: `python3 -I -c "import sys;sys.path.insert(0,'assets/blender/interiors/curry-student-center');import georef as G;print(G.W(10,20))"`

## Zone contract
```python
# assets/blender/interiors/curry-student-center/zone_<name>.py
def build(bk, G, M):
    ...  # bk = bkit, G = georef (bound to bk), M = materials dict (M['floor_tile'], ...)
```
- Read every position/size you can from `G.PLAN` (plan.json); **don't hard-code long coordinate lists**. Small
  local constants (counter depth 0.9 m, rail height 1.05 m) are fine. If the plan lacks something you need, ask the lead.
  The lead will update plan.json when the official plans arrive, and your zone must follow that change automatically.
- Use `G.ubox(...)` (grid-aligned box), `G.useg(...)` (oriented wall along a plan segment), `G.uprism(...)` (visible
  polygons only), `G.utext(...)` (signage text), `G.ubox_dir(...)` (STAIR_ ramps: local +X = rise direction).
- Every object name starts with your prefix, e.g. `FC_counter_3`. Helpers: `COL_<PREFIX>_...` (invisible wall/obstacle,
  oriented bbox), `WALK_<PREFIX>_...` (invisible walkable slab, **rectangles only**), `STAIR_<PREFIX>_...` (invisible
  ramp rising along its local +X from bbox min y to max y). Never use `uprism` for helpers: the runtime takes the object's
  world AABB, so a rotated prism becomes a huge wrong box.
- Materials: only `M[...]`. Don't create materials. Budget for the whole GLB: <= 20 materials, <= 150k tris,
  < 3 MB. Your share is in your brief. Prefer few, larger objects (the exporter writes one node per object).
- Engine facts: colliders are wall segments (the player has a 0.35 m radius and steps up <= 0.55 m automatically). The
  walkable height is the highest WALK/STAIR surface under the feet, and **never below y = 0**. The exterior adds its own
  colliders along every exterior outline edge, **including the internal edges** u = 0 (main | West Addition) and
  u = 4.8 (main | canopy block). See the lead's request in research/interiors/requests.md. Until lane A changes that,
  the player can't walk between those parts, so each part has its own door.

## Build and test (serialised: other specialists share the same output files)
```bash
cd /home/user/NEU-campus
flock /tmp/csc-export.lock sh -c 'python3 -I assets/blender/interiors/curry-student-center.py && \
  node tools/build.mjs --out=.agent/curry-student-center-<zone> --only=ground,buildings,curry-student-center'
node tools/shot.mjs <your-scratch>/<name>.png "x,y,z,yawDeg,pitchDeg,fov" 14 960 540 --dir=.agent/curry-student-center-<zone>
```
- The main script builds all zones that exist, so you'll see the others' current work too. Quick Blender-only check
  without touching shared files: `python3 -I assets/blender/interiors/curry-student-center.py <zone> --out=<your-scratch>/glb`.
- Use ONLY tools/shot.mjs for screenshots (global 4-browser semaphore). 960×540. Read your PNGs.
- Shot output must contain no page errors. The build must succeed.

## Sources and licensing
- Official plans: Curry event-venue packets (Indoor_Quad_Packet.pdf, West_Addition_Packet.pdf, Afterhours_Packet.pdf)
  listed on eventvenues.sites.northeastern.edu. **Currently blocked** (served from bpb-us-e1.wpmucdn.com). The lead traces
  them into plan.json as soon as they arrive. Entries marked `"conf": "provisional"` in plan.json are placeholders.
- Interior photos available now (REFERENCE ONLY, © Northeastern University, never commit, never embed). They're under
  `research/raw/interiors/curry-student-center/news/`:
  | file | shows |
  |---|---|
  | 012226_AS_reusable_containers_002.jpg | Choolaah counter: stainless sneeze-guard, kitchen behind, "REAL PEOPLE. REAL GOOD." wall graphic, pickup screen |
  | 012226_AS_reusable_containers_005.jpg | light grey stone counter top, dark base |
  | 012226_AS_reusable_containers_011.jpg | **food court corridor**: red column cladding with white reveal strips, grey rectangular floor tiles, warm cove-lit ceiling with recessed downlights, queue stanchions, counters in the distance |
  | 012226_AS_reusable_containers_014/015.jpg | bins in front of a red pier; seating area with large windows beyond (015) |
  | 012226_AS_reusable_containers_016/017.jpg | Kigo Kitchen serving line: steel wells, white tile back wall, "LOUISIANA" sign of the neighbouring stall |
  | 080524_AS_campus_feature_002.jpg | view out through Curry dining-hall glass (dark interior frame, pendant disc lights) |
- Wikimedia Commons has no Curry interior photos found so far (API rate-limited, retrying). If you find any openly
  licensed one, tell the lead (URL + licence).
- Compares: `research/interiors/curry-student-center/compare-<zone>-<view>.png` only if the reference photo is CC/PD.
  With NEU-copyright references, save compares to `research/raw/interiors/curry-student-center/compare-<zone>-<view>.png`
  (git-ignored) and describe them in your report.

## Rules
- Edit only your zone file (and your scratch dirs). No git write commands (no add/commit/push/checkout/stash/reset).
- No Google imagery/APIs of any kind.
- Report to the lead: what you built, object/tri count, the shot list (paths), compares, known gaps, and questions.
  The lead replies ACCEPT or a numbered fix list. Iterate until ACCEPT.
