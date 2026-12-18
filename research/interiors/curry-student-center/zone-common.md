# Curry Student Center interior: common rules for every zone specialist (r2)

Lead and reviewer: **Curry lead**. Read this file first, then your own `zone-<name>.md`, then `brief.md` sections 2-4.
Your requests/questions go at the **top** of `research/interiors/curry-student-center/<zone>-notes.md` (you own that file);
the lead answers there. Verdicts come in `review-<zone>.md` (lead-owned): **ACCEPT** or a numbered fix list.

## Zones (one specialist each)
| zone | prefix | owns | brief |
|---|---|---|---|
| shell | `G_` | floors/walkables of every main-block room, perimeter walls + windows, old west wall (main side), ceilings, partitions, entrance vestibules + entry hall, red piers outside the atrium | zone-shell.md |
| quad | `Q_` | pit floor + pit walls (TVs), bleachers, TV kiosk, pit rail counter, all Quad/lounge/south-strip furniture, curved balustrade, carpet stripes | zone-quad.md |
| atrium | `A_` | the void above the pit: balconies on floors 2-4, glass balustrades, white columns above the ground floor, skylight, hanging lights | zone-atrium.md |
| foodcourt | `FC_` | east wing: 6 vendor stalls + kitchens, seating, the Market, Starbucks + afterHOURS room, Crossroads corridor signs | zone-foodcourt.md |
| addition | `WA_` | West Addition: tiers, mezzanine slab + balustrade, interior mullions, old wall (addition side), WA furniture + screen | zone-addition.md |
| circulation | `VC_` | every stair in `plan.json stairs[]` (geometry, STAIR_/WALK_ helpers, handrails), the glass elevator | zone-circulation.md |

## Where things are
| What | Path | Owner |
|---|---|---|
| Traced plan (levels, rooms, edges, stairs, doors, furniture anchors, fit) | `research/interiors/curry-student-center/plan.json` | lead, **generated** by `trace.py` (read only) |
| Trace script (pixel traces of the official plans + transforms) | `research/interiors/curry-student-center/trace.py` | lead |
| Georeference + helpers | `assets/blender/interiors/curry-student-center/georef.py` | lead (read only) |
| Palette (20 materials, full budget) | `assets/blender/interiors/curry-student-center/materials.py` | lead (read only) |
| Main generator / exporter | `assets/blender/interiors/curry-student-center.py` | lead (read only) |
| Your zone | `assets/blender/interiors/curry-student-center/zone_<name>.py` | **you, only this file** |
| Your notes / questions | `research/interiors/curry-student-center/<zone>-notes.md` | you |
| Runtime module (doors, in-points) | `src/world/interiors/curry-student-center.js` | lead |
| Exterior (anchor, never edit) | `src/world/b/core/curry-student-center.js`, `research/buildings/curry-student-center/spec.md` | lane A |
| Helper kit | `research/interiors/tools/bkit.py` (read its docstring) | coordinator |
| Review tools | `research/interiors/curry-student-center/topdown.py` (section render), `overlay.py` (plan overlay, output only under research/raw) | lead |

## Coordinates and levels
- **Plan coordinates (u, v)** = the exterior module's local frame: u runs along the south facade from the SW corner (ENE),
  v runs NNW. Metres, scale 1. `G.W(u, v)` gives world `(x, z)`; `G.UV(x, z)` goes back. Rects are `[u0, u1, v0, v1]`.
- Outline: main block u 0..50.4, v 0..57.4-58.1 (north party wall, slightly skewed: v = 57.4 + (u-2.3)*0.015). West Addition
  u -11.5..0 (v 16.6..41) + u -4.4..0 (v 10.6..16.6). **Open NW court u 0..7, v 41..46 is outside.** Canopy block u 2.3..4.8, v 49..57.4.
  Interior wall faces sit **0.3 m inside** the exterior outline (`shell.inset`).
- Levels (`G.Y(name)`): grade 0.0 · sill 0.15 (entry hall, vestibule landings, WA bottom tier `wa_low`) · court 0.6 ·
  **upper 1.05** (Quad upper level = entrance level of the whole main block) · **pit 0.0** · wa_mid 0.6 · ceiling 4.2 ·
  floor1 4.3 (WA mezzanine) · wa_ceiling 7.0 · atrium balconies f2 4.6, f3 8.6, f4 12.5 · skylight 16.6.
  The engine walkable never goes below 0, so the pit is 1.05 deep (7 risers of 0.15). The real pit is ~1.3-1.4 m (8-tread stair).
- Camera yaw (degrees, for `tools/shot.mjs`) of plan directions: +u = 298.2, -u = 118.2, +v = 28.2, -v = 208.2.
- Eye height = floor + 1.7 m. Quick lookup:
  `python3 -I -c "import sys;sys.path.insert(0,'assets/blender/interiors/curry-student-center');import georef as G;print(G.W(10,20))"`

## Official plans and photos (REFERENCE ONLY, never commit, never embed)
All under `research/raw/interiors/curry-student-center/` (git-ignored):
| file | shows |
|---|---|
| `plans/img/Indoor_Quad_Packet-000.png` (QP, p8 existing set-up), `-001` (pit lecture), `-002` (expo) | **first floor**: Quad upper level, pit, bleachers, stairs, lounge, entries |
| `plans/img/West_Addition_Packet-000..002.png` (WP), `-003` (mezzanine) | West Addition tiers, end doors; its area east of the old wall is an OLD layout, ignore it |
| `overlay/overlay-r2-*.png` | the plans warped into plan coordinates over the current model (lead's check; ask for a fresh one) |
| `img/neu_m041v018x.jpg` | **pit from the upper level**: pale-wood bleachers (5-6 tiers), 2-screen wood TV kiosk at their foot, glass stair with glass balustrade (left), white square columns, glass elevator, balconies on 2 upper floors, grey carpet with red/dark stripes |
| `img/curry-sabo-1024x683-1-e1711591088715.jpg` | **atrium from a balcony**: skylight, white columns, balconies with glass rails, bleachers + stair, red sofas, carpet stripes, hanging sculpture |
| `img/West_Addition_Curry-e1734502159188.png` | **West Addition**: red-clad square piers with white reveal lines, mezzanine with frameless glass balustrade, glass stair (green-lit glass treads, steel stringers), grey carpet, round red/white tables, downlights, linear diffusers |
| `img/afterHOURS.jpg` | Starbucks/afterHOURS: curved wood-panelled counter, coffered wood ceiling, dark room, purple seating, ramp, "STARBUCKS" vertical sign |
| `img/neu_87221-highres-e1736869501333.jpg` | afterHOURS neon sign (moon + stars, "afterHOURS") |
| `img/CSC_Entrance_1-e1734501966849.jpg` | canopy entrance from outside (sliding glass doors, what is right behind them) |
| `news/012226_AS_reusable_containers_002/005/011/014/015/016/017.jpg` | food court: Choolaah counter, stone counter top, corridor with red piers + white strips, bins, seating with big windows, Kigo Kitchen line |
| `news/080524_AS_campus_feature_002.jpg` | view out through Curry glass (pendant disc lights) |
Compares: if the reference is NEU copyright (all of the above), save `compare-<zone>-<view>.png` under
`research/raw/interiors/curry-student-center/` and describe it in your notes. Only CC/PD references may be compared in the repo.

## Zone contract
```python
# assets/blender/interiors/curry-student-center/zone_<name>.py
def build(bk, G, M):
    ...  # bk = bkit, G = georef (bound to bk), M = materials dict (M['carpet'], ...)
```
- Read every position/size from `G.PLAN` (`G.room`, `G.rpoly`, `G.edge`, `G.stair`, `G.door`, `G.F(...)`). Don't hard-code
  long coordinate lists. Small local constants (counter depth 0.9 m, rail height 1.07 m) are fine. If plan.json lacks
  something, ask in your notes; the lead edits trace.py and regenerates plan.json, and your zone must follow automatically.
- Helpers: `G.ubox`, `G.ubox_dir` (STAIR_ ramps: local +X = rise direction), `G.useg` (walls along any plan segment,
  correct for COL_), `G.uprism` (visible polygons only), `G.utext` (signage).
- Every object name starts with your prefix, e.g. `FC_counter_3`. Helpers: `COL_<PREFIX>_...` (invisible obstacle, oriented
  bbox), `WALK_<PREFIX>_...` (invisible walkable slab, **rectangles only**), `STAIR_<PREFIX>_...` (invisible ramp rising along
  its local +X). Never use `uprism` for helpers.
- Materials: only `M[...]` (all 20 keys are in materials.py). Budget for the whole GLB: <= 20 materials, <= 150k tris,
  < 3 MB. Your share is in your brief. Merge-friendly: few big objects; linked duplicates for repeated furniture.
- Export compaction (lead, main script): after all zones build, visible single-user objects are baked and JOINED into
  one mesh `CSC_visual`; linked duplicates (`bk` instances / shared mesh data) stay separate, so prefer linked duplicates
  for repeated furniture. Helper names are kept (each helper becomes a scaled unit cube of its bbox). Object names of
  visible parts therefore do not survive in the GLB/.blend: inspect your zone with `--out` + your own scratch if needed.
  Full export is now ~2.6 MB of the 3 MB budget: do not add more than ~5k tris per zone without asking.
- Engine facts: the player has a 0.35 m radius, steps up <= 0.55 m automatically. Walkable height = the highest WALK/STAIR
  surface under the feet, never below y = 0. The exterior collides on its OUTER edges only: **lane A removed the internal
  colliders** u = 0 (main | West Addition) and u = 4.8 / v = 49 (main | canopy block) on 2026-12-18. So the building is
  **one walk-through interior**: canopy entry hall → Quad; Quad strip → WA middle tier (`edge('west_edge')`, stairs
  `wa_quad_s`/`wa_quad_n`). The exterior still RENDERS its brick on those two lines (requests.md #10 asks lane A to hide it
  below the WA deck 7.4 / E1 roof 10.0); until then you may see that brick from inside: don't model around it, report it.
- Ownership of shared boundaries: the zone that owns the *floor* of a room owns its WALK_ helpers; the zone that owns a
  stair owns its STAIR_ and landing WALK_; shell cuts its floor/walkables around `pit`, `atrium`, `entry_hall` and every
  `stairs[]` rect (circulation fills them).

## Build and test (serialised: other specialists share the same output files)
```bash
cd /home/user/NEU-campus
flock /tmp/csc-export.lock sh -c 'python3 -I assets/blender/interiors/curry-student-center.py && \
  node tools/build.mjs --out=.agent/curry-student-center-<zone> --only=ground,buildings,curry-student-center'
node tools/shot.mjs <your-scratch>/<name>.png "x,y,z,yawDeg,pitchDeg,fov" 14 960 540 --dir=.agent/curry-student-center-<zone>
```
- Quick Blender-only check without touching shared files: `python3 -I assets/blender/interiors/curry-student-center.py <zone> --out=<your-scratch>/glb`
  and the section render `python3 -I research/interiors/curry-student-center/topdown.py <png> <cut_y> --blend=<your-scratch>/glb/curry-student-center.blend`.
- Use ONLY tools/shot.mjs for screenshots (global browser semaphore), 960×540. Read your PNGs. No page errors. Build must succeed.

## Rules
- Edit only your zone file and your notes file (plus your scratch dirs). No git write commands.
- No Google imagery/APIs of any kind.
- Report to the lead (in your notes + your final message): what you built, object/tri count, shot list (paths), compares,
  known gaps, questions. Iterate until ACCEPT.
