# ISEC interior: common rules for every zone specialist (r1)

Lead and reviewer: **ISEC lead**. Read this file first, then your own `zone-<name>.md`, then `brief.md` §2-§6.
Your questions go at the **top** of `research/interiors/isec/<zone>-notes.md` (you own that file); the lead answers there.
Verdicts come in `review-<zone>.md` (lead-owned): **ACCEPT** or a numbered fix list. When you are done, write
**READY FOR REVIEW** at the top of your notes with: what you built, tri/object counts, shot list, compares, known gaps.

## Zones (one specialist each)
| zone | prefix | owns | brief |
|---|---|---|---|
| shell | `S_` | ground slab + WALK_, terrazzo bands, every ground-floor wall/glass/door/vestibule, frontage + 8 classroom doors, arcade soffit (4.6) + round IFACE columns, auditorium 102 (closed; ex "class box"), back-of-house corridor + W lobby, service + print room (BCDC), cafe enclosure (walls, storefront, its ceiling), board-formed curved wall, inferred west hall + aud 102 block, ground ceilings that are NOT under a balcony plate | zone-shell.md |
| atrium | `A_` | lab curtain wall on IFACE (4.6 -> 27.85), all upper plates L2..L6 (slab, fascia, soffit, glass rail; L2 WALK_ + COL_), balcony back walls/rooms, wood ceiling 27.85 with 3 oval skylight wells, lime accents, downlights in plate soffits | zone-atrium.md |
| circulation | `VC_` | white helix (all flights, visual) with STAIR_/WALK_ for flight 1 + its L2 landing, west straight stair (STAIR_, guards, closed underside), COL_ stop on the helix at L2 | zone-circulation.md |
| furniture | `F_` | all loose furniture and fittings on the ground floor (plan + photos), cafe counter/back bar/menu boards/sign, info desk, wayfinding signs, pendant/disc lights hanging in the ground floor | zone-furniture.md |

## Where things are
| What | Path | Owner |
|---|---|---|
| Traced plan + layout (levels, perimeter lines, rooms, doors, stairs, void, furniture anchors, fit) | `research/interiors/isec/plan.json` | lead, **generated** by `trace.py` (read only) |
| Trace / fit script | `research/interiors/isec/trace.py` | lead |
| Georeference + levels + box helpers (`G`) | `assets/blender/interiors/isec/georef.py` | lead (read only) |
| Geometry helpers (`K`: slab with holes, walls/colliders along polylines, WALK_ fill, rails, ovals) | `assets/blender/interiors/isec/kit.py` | lead (read only; ask for additions) |
| Palette (19 materials, 1 spare) | `assets/blender/interiors/isec/materials.py` | lead (read only) |
| Main generator / exporter | `assets/blender/interiors/isec.py` | lead (read only) |
| Your zone | `assets/blender/interiors/isec/zone_<name>.py` | **you, only this file** |
| Your notes | `research/interiors/isec/<zone>-notes.md` | you |
| Runtime module (doors, in-points) | `src/world/interiors/isec.js` | lead |
| Exterior (anchor, never edit) | `src/world/b/columbus/isec.js`, `research/buildings/isec/spec.md` | lane A |
| Review tool | `research/interiors/isec/topdown.py` | lead (you may run it) |

## Coordinates and levels
- **Plan (u, v)**: u along the lab-block/atrium interface (NW -> SE), v into the atrium (toward SW); metres. `G.W(u, v)` ->
  world (x, z); `G.UV(x, z)` back. The frame is right-handed in (x, z): `G.ubox` local +X = +u, +Z = +v.
  Camera yaw (deg, tools/shot.mjs) of plan directions: **+u 229.4, -u 49.4, +v 139.4, -v 319.4**.
- Landmarks (u, v): IFACE (lab face) v ≈ -2.4..-3.0 for u 13..44 (`G.EXT['iface_uv']`); classroom frontage v ≈ -4.7..-5.3
  (`G.L['perimeter']['frontage']`); drum glass (interior face) `G.L['perimeter']['drum_in0']` (S apex v ≈ 22.9 at u 28);
  E entry u ≈ 52; W entrance (-1.9, 16.3); helix centre (28.9, 12.86), r 2.71; west stair u 8.1..18.9, v 3.45..7.6.
- Levels `G.Y(name)`: grade 0.0 · **floor 0.05** · sill 0.15 · soffit_lab 4.6 · **L2 5.85** · L3 10.45 · L4 14.85 · L5 19.25 ·
  L6 23.65 · slab 0.6 (a plate spans level-0.6 .. level) · ceiling 27.85 · roof 28.3.
- Eye height = floor + 1.7. Quick lookup:
  `python3 -I -c "import sys;sys.path.insert(0,'assets/blender/interiors/isec');import georef as G;print(G.W(30,8))"`

## Official plan and photos (REFERENCE ONLY, never commit, never embed)
All under `research/raw/interiors/isec/` (git-ignored):
| file | shows |
|---|---|
| `plans/img-000.jpg` (Lecture), `img-001` (Cocktail), `img-002` (Rounds) | **the official ground-floor atrium plan** (north/lab side at the TOP, west at the LEFT) |
| `overlay/overlay-plan.png` | the plan warped into (u, v) at 10 px/m, origin (-15, -8), with exterior lines (black FULL, blue GL0 glass, magenta IFACE, orange skylights, red exterior doors) |
| `img/ISEC_Atrium.jpg` | **from the cafe seating (≈ u 40, v 13) looking W (-u)**: helix (left), board-formed curved wall + wide straight stair (centre), lab curtain wall over the wood arcade soffit with round columns, wood classroom doors (right), red Bloom chairs, white cafe tables, lime sofa, tall wood tables, terrazzo with grey curved bands |
| `img/neu_4f18wb24c-50891ff869aeaea9.jpg` | **from L2 at the W end looking E (+u)**: lab curtain wall (left) with white spandrel band + round nozzles above the arcade, balconies (right) with white curving fascias + glass rails, round downlights in wood soffits, helix, board-formed concrete cylinder (right edge), far E glass to Columbus Ave |
| `news/neu_m0413673f.jpg` | fisheye from an upper floor: **oval skylights in the wood ceiling**, lab glass wall, helix, balconies, red chairs below |
| `news/neu_m041r602r.jpg` | from high up looking down the void: ground floor, helix (right), balcony edges, lab wall reflection (left) |
| `news/080924_AS_campus_feature001.jpg` | helix + balconies + wood slat ceiling with an oval skylight; balcony rooms (glass fronts, elevator doors, kitchenettes) |
| `news/052821_RW_-campus_feature_05-scaled.jpg` | helix flights + lab glass |
| `news/062525_MM_Campus_Feature_004.jpg`, `120224_AS_campus_feature_008/009.jpg`, `120225_MM_Campus_Feature_006.jpg`, `neu_m0411833j.jpg`, `isec_reflections_004-1.jpg` | **helix from above/below**: white stringers, glass balustrade + steel handrail, eye with red chairs at the bottom |
| `news/neu_m041w475j.jpg`, `news/111225_AS_campus_feature_003.jpg` | red Bloom chairs + white round poufs on the terrazzo (top-down) |
| `img/ISEC_Classroom.jpg` | ground-floor classroom: wood slat ceiling, big round pendants, wood sliding door |
| `img/neu_m044d019c.jpg` | board-formed concrete wall (event stage in front of it) |
| `img/DSC_3701.jpg`, `img/ISEC_102-For-Circle.png` | auditorium 102 inside (out of scope: closed block) |
Compares: all references are NEU copyright -> save `compare-<zone>-<view>.png` under `research/raw/interiors/isec/` and
describe them in your notes. Nothing reference-derived goes into the repo.

## Zone contract
```python
# assets/blender/interiors/isec/zone_<name>.py
def build(bk, G, M, K):
    ...  # bk = bkit, G = georef (bound), M = materials dict (M['white'], ...), K = kit (bound to G)
```
- Read positions from `G.L` (plan.json layout), `G.PU` (raw traced plan features), `G.EXT` (exterior lines). Do not
  hard-code long coordinate lists; small local constants (rail 1.07 m, tread 0.30 m) are fine. If something is missing,
  ask in your notes: the lead edits trace.py and regenerates plan.json, and your zone must follow automatically.
- Every object name starts with your prefix (`S_`, `A_`, `VC_`, `F_`). Helpers: `COL_<PREFIX>_...` (invisible obstacle,
  oriented bbox), `WALK_<PREFIX>_...` (invisible walkable slab, **boxes only**: use `K.walk_fill`), `STAIR_<PREFIX>_...`
  (invisible ramp rising along its local +X: `G.ubox_dir` / `G.useg_dir`). Never use `uprism`/`K.slab` for helpers.
- Materials: only `M[...]` (19 keys in materials.py). Whole-GLB budget: **<= 20 materials, <= 110k tris, < 3 MB**. Your share
  is in your brief. Repeated furniture/treads/posts: linked duplicates (shared mesh data) - the exporter keeps them
  instanced and joins everything else into one mesh `ISEC_visual` (zone-common of Curry explains the compaction).
- Engine facts: player radius 0.35 m, auto step-up <= 0.55 m; walkable height = the highest WALK/STAIR surface below
  feet + 0.55, never below 0 (stacked floors work: L2 plates above the ground are fine). Colliders have a y-range
  (a COL_ from 5.85 to 6.95 does not block the ground floor). The exterior collides ONLY on its OSM outline FULL (y 0..40),
  which is 1.2 m (upper floors) to 3.2 m (ground) outside the glass: **every glass line the player can reach needs your COL_**.
- Exterior faces are single-sided and face outward: from inside you see through the exterior glass, its roof and its
  "interior backdrop" quads. Do not rely on any exterior surface being visible from inside. Exterior surfaces INSIDE the
  building that are visible from inside and that you must hide: the wood soffit planes at each band level - 0.45 (between
  GL-0.3 and GL-4.0 from the OSM line: they sit inside the drum plates) and the ground-floor mullion boxes at GL0+0.06
  (just outside drum_in0: fine). Keep every interior face >= 0.05 m from any exterior face (no z-fighting).
- Ownership of shared boundaries: the zone that owns a floor owns its WALK_; stairs own their STAIR_ and their landings;
  shell's slab runs under the stairs (circulation's helpers are higher and win); atrium cuts the L2 plate around the helix
  and the west stair well (circulation tells atrium the exact landing rects in its notes).

## Build and test (serialised: other specialists share the same output files)
```bash
cd /home/user/NEU-campus
# quick, private (your zone alone, nothing shared is touched):
python3 -I assets/blender/interiors/isec.py <zone> --out=.agent/isec-<zone>/glb
python3 -I research/interiors/isec/topdown.py .agent/isec-<zone>/td.png 3.0 --blend=.agent/isec-<zone>/glb/isec.blend --helpers --plan
# full export + game build (locks the shared GLB):
flock /tmp/isec-export.lock sh -c 'python3 -I assets/blender/interiors/isec.py && \
  node tools/build.mjs --out=.agent/isec-<zone> --only=ground,buildings,isec'
node tools/shot.mjs .agent/isec-<zone>/<name>.png "x,y,z,yawDeg,pitchDeg" 14 960 540 --dir=.agent/isec-<zone>
```
- Partial runs without `--out` are refused by the generator (never overwrite the shared GLB with a partial build).
- shot.mjs: camera y is FEET height (eye = +1.7); above 3 m it switches to fly mode. Use ONLY tools/shot.mjs (shared
  4-browser semaphore), 960×540. Read your PNGs. No new page errors (known: "[campusSouth] ISEC/EXP ... reading 'p'",
  "[module campusNorth]" = request #12). Build must succeed.

## Rules
- Edit only your zone file and your notes file (plus your scratch dirs `.agent/isec-<zone>/`). No git write commands.
- No Google imagery/APIs of any kind. No textures (flat colours only).
- Report to the lead (notes + final message): what you built, object/tri count, shot list (paths), compares, known gaps,
  questions. Iterate until ACCEPT.
