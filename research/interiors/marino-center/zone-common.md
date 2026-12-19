# Marino Center interior: common rules for every zone specialist (r2)

Lead and reviewer: **Marino lead**. Read this file first, then your own `zone-<name>.md`, then `brief.md` §1-4.
Your questions go at the **top** of `research/interiors/marino-center/<zone>-notes.md` (you own that file); the lead answers
there. Verdicts come in `review-<zone>.md` (lead-owned): **ACCEPT** or a numbered fix list.

**Important context:** `plan.json` comes from the **official EAP floor diagrams** (F1/F2/F3, brief.md S1). They are fitted
to the exterior footprint with a warp that is exact at the footprint corners and good to ±1-2 m inside, plus the
exterior module and 3 panoramas. Every record has `conf` (`official` / `exterior` / `pano` / `photo` / `inferred`) and
`src`.
- Model exactly what plan.json says.
- **Do not invent rooms, signage text, desks or stairs that are not in plan.json or your brief.** If a photo suggests
  something plan.json lacks or contradicts, write it in your notes and ask. The lead fixes plan.json; you never
  hard-code a different position.
- Inferred elements stay plain and minimal.

## Zones (one specialist each)
| zone | prefix | owns | brief |
|---|---|---|---|
| shell | `S_` | all floor slabs + WALK_ (atrium_f1, lounge, stair_foot, f2, f3) with holes (void `atrium`, stair openings), slab-edge fascias, all walls + closed doors (`inner_doors` with open=false), check-in gate line + desk, inner skins on every exterior wall, ceilings, skylight, 5 round columns, entrance door frames (main + Forsyth) and the main entrance reveal | zone-shell.md |
| stairs | `V_` | stairs `f1f2` and `f2f3` (STAIR_ + landings at their ends), every guard in the atrium (stair rails, void edges F2/F3, stair-opening edges) | zone-stairs.md |
| gym | `G_` | everything inside `lines.gym` above F2 (u >= 5.0): court floor + lines, track (WALK_ ring + guard), the gym west wall u 5.0..5.35 above f2 with court doors and the open `track_door`, vault ceiling, clerestory skins, divider curtains, baskets, lights | zone-gym.md |
| fitness | `F_` | weight room (F3 wing: floor, walls, ribbon-window inner skin, ceiling, WALK_, `weight_corr` opening), all equipment (F2 + F3 "weights & fitness" along the curve and the Huntington strip, P.T. area, weight room), F1 atrium + lounge furniture, red NEU banner | zone-fitness.md |
## Where things are
| What | Path | Owner |
|---|---|---|
| Plan (levels, lines, rooms, courts, voids, stairs, doors, inner_doors, columns_round, cameras, not_found) | `research/interiors/marino-center/plan.json` | lead, **generated** by `plan.py` (read only) |
| Plan figure | `.agent/marino-center-lead/plan.png` (regenerate: `python3 -I research/interiors/marino-center/plan.py`) | lead |
| Georeference + plan access + Blender helpers | `assets/blender/interiors/marino-center/georef.py` | lead (read only) |
| Shared modelling helpers (slab with holes, glazing, guard, cable_rail, stair_run, walk_rect, col_seg, floor_poly) | `assets/blender/interiors/marino-center/kit.py` | lead (read only) |
| Palette (20 materials = the full budget) | `assets/blender/interiors/marino-center/materials.py` | lead (read only) |
| Main generator / exporter | `assets/blender/interiors/marino-center.py` | lead (read only) |
| Your zone | `assets/blender/interiors/marino-center/zone_<name>.py` | **you, only this file** |
| Your notes / questions | `research/interiors/marino-center/<zone>-notes.md` | you |
| Runtime module (2 doors) | `src/world/interiors/marino-center.js` | lead |
| Exterior (anchor, never edit) | `src/world/b/westvillage/marino-center.js`, `research/buildings/marino-center/spec.md` | lane A |
| Bkit (naming conventions COL_/WALK_/STAIR_) | `research/interiors/tools/bkit.py` | coordinator |
| Review tool (section render + plan overlay) | `research/interiors/marino-center/topdown.py` | lead |
| EAP fit (official diagrams -> plan coords, `to_plan(floor, x, y)`) | `research/interiors/marino-center/fit_eap.py`; overlays `.agent/marino-center-lead/eap_f{1,2,3}.png` | lead |
| Panorama -> rectilinear view tool | `research/interiors/marino-center/tools/pano.py` (`view IN OUT yaw pitch hfov [W H]`, `sheet`, `grid`) | lead |

## Coordinates and levels
- **Plan coords (u, v)**, metres = the exterior's own facade frame: origin A0 = world (-95.0, -24.4) (Huntington Ave end of
  the glass curve); **+u along Huntington Ave (ENE)**, **+v into the building (NNW)**. `G.W(u, v)` -> world (x, z);
  `G.UV(x, z)` back. Rects are `[u0, u1, v0, v1]`. Plan figure: u right, v up.
- Lines (`G.L(name)`): `foot` footprint; `ui` inner face of the outer walls (inset 0.35: put inner skins ON ui);
  `corner_ui` (the curve, E8 -> A0); `huntington_ui` (A0 -> u 42.2); `slot_glass` (E6-E7 full-height glass, Forsyth door);
  `sign_glass` (first 2.6 m of the sign wall from E7, full-height glass); `sign_ui` (sign wall E7 -> E8); `wing_ui`,
  `wing_ribbon` (Forsyth wing face); `gym` (gym interior outline); `track_inner` (inner edge of the 3.2 m track);
  `abp_wall` (corner shop wall); `gate` (check-in gate line); `checkin_desk`; `void` (atrium void outline).
- Levels (`G.Y(name)`): **f1 0.15** · ceil_f1 4.6 · **f2 5.0** · ceil_f2 9.1 · **f3 9.5** · ceil_f3 13.4 · roof 14.0 · slab 0.4 ·
  gym_floor 5.0 · track 9.5 · spring 17.2 · crest 19.0 · skylight_lo 14.6 · skylight_hi 16.7.
- Camera yaw (degrees, `tools/shot.mjs`) of plan directions: **+u = 296.5, +v = 26.5, -u = 116.5, -v = 206.5**.
  **The shot y is the player's FEET** (eye = y + 1.68), and fly mode switches on above y 3. A standing view on F2 is y 5.0, and on F3 y 9.5.
- Quick lookup: `python3 -I -c "import sys;sys.path.insert(0,'assets/blender/interiors/marino-center');import georef as G;print(G.W(0,20))"`
- **Panorama px2 camera**: plan (-9.0, 29.4) = world (-116.17, -46.69) (on the f2f3 axis), pano eye f2 + 1.55 = 6.55, so shot y = 4.87 (feet); pano yaw 0 = plan -v
  (game yaw 206.5), pano yaw +90 = plan -u. Game shot for compares: `"-116.17,4.87,-46.69,206.5,0"` (add `,90` as the
  6th value for fov). The camera position is ±1.5 m (see brief.md §4 px2 open question).

## Engine facts (important)
- **The exterior is single-sided:** from inside, its glass and stone are INVISIBLE (back faces culled). Every room that
  touches an exterior wall needs its own inner skin on `ui` (stone/white wall, or glass + mullions where the exterior has
  glass: the corner curtain wall 4.6-14 and the Huntington face above 4.6 on F2/F3, the slot glass + sign glass full height, the wing
  ribbon windows). The terrain under the footprint is grass at y 0: every visible floor must be covered by a slab.
- Exterior colliders: footprint edges only. The door mechanic teleports the player across. Nothing collides inside `ui`.
- Player radius 0.35 m, auto step-up <= 0.55 m. Walkable height = highest WALK_/STAIR_ surface under the feet.
  Helpers: `COL_<PREFIX>_...` (oriented bbox: use `K.col_seg` / `G.useg`), `WALK_<PREFIX>_...` (rectangles only:
  `K.walk_rect`; never under a void), `STAIR_<PREFIX>_...` (ramp along local +X: `K.stair_run` / `G.ubox_dir`).

## Zone contract
```python
# assets/blender/interiors/marino-center/zone_<name>.py
def build(bk, G, M, K):
    ...  # bk = bkit, G = georef, M = materials dict (M['ashlar'], ...), K = kit
```
- Read positions/sizes from `G.PLAN` (`G.room`, `G.rpoly`, `G.void`, `G.stair`, `G.door`, `G.L`, `G.PLAN['inner_doors']`,
  `G.PLAN['columns_round']`, `G.PLAN['courts']`). Small local constants (rail 1.07, tread 0.28, machine sizes) are fine.
  Never hard-code long coordinate lists; ask the lead to add missing records to plan.json.
- Every object name starts with your prefix (`S_atrium_floor`, `COL_S_wall_3`). Materials: only `M[...]` (20 keys). Use
  linked duplicates for repeated furniture/machines (`o2 = o.copy(); bpy.context.collection.objects.link(o2)`).
- Whole GLB budget: **<= 150k tris, < 3 MB, 20 materials**. Your share is in your brief.
- Shared edges: shell owns every floor slab + WALK_ except stair runs + their landings (stairs), the track ring and the
  court floor (gym), and the weight room floor (fitness). Stairs owns all guards in the atrium and at the stair openings;
  shell owns the slab-edge fascias. Gym owns the gym west wall u 5.0..5.35 above f2 (incl. court doors and the track
  door); shell owns everything u < 5.0 and the F1 level under the gym.

## Build and test (serialised: the shared GLB is written only by full runs)
```bash
cd /home/user/NEU-campus
# your zone alone, to scratch (never touches shared files):
python3 -I assets/blender/interiors/marino-center.py <zone> --out=.agent/marino-<zone>/glb
python3 -I research/interiors/marino-center/topdown.py .agent/marino-<zone>/top.png 3.0 --blend=.agent/marino-<zone>/glb/marino-center.blend
python3 -I research/interiors/marino-center/topdown.py .agent/marino-<zone>/top2.png 8.0 --floor=5 --blend=.agent/marino-<zone>/glb/marino-center.blend
# full export + game build (all zones; serialised with a lock):
flock /tmp/marino-export.lock sh -c 'python3 -I assets/blender/interiors/marino-center.py && \
  node tools/build.mjs --out=.agent/marino-<zone> --only=ground,buildings,marino-center'
node tools/shot.mjs .agent/marino-<zone>/<name>.png "x,y,z,yawDeg,pitchDeg" 14 960 540 --dir=.agent/marino-<zone>
```
- The machine has little RAM: **at most two screenshots at a time** (run them one after another). Use ONLY
  tools/shot.mjs, 960x540. Read your PNGs. No NEW page errors (known lane-A errors: "[campusSouth] ISEC/EXP ... reading 'p'",
  "[module campusNorth]"). Build must succeed.
- Door in-points for walk tests: main (-90.66, 0.15, -30.14) yaw 26.5° (into the atrium); Forsyth (-117.79, 0.15, -42.98)
  yaw 206.5°.
- Partial runs see only your zone (other zones' floors missing): judge geometry with topdown + your own shots.

## Photos (REFERENCE ONLY, never commit, never embed)
| file | shows |
|---|---|
| `research/raw/interiors/marino-center/yv360/Marino-360-512px2.jpg` (px2) | **atrium** from the F2 bridge: open steel stair to F3 (yaw -90), buff ashlar walls, red NEU banner on a pier by the full-height slot glass (yaw 90-110), F2 cardio + F3 balconies across the void with round white columns and windows with trees (yaw 0-80), F1 below (dark carpet with round gold motifs, lounge, red machines), sloped skylight overhead, dark taupe soffits with downlights, flight down to F1 behind (yaw 180) |
| `.../yv360/Marino-360-512px1.jpg` (px1) | **track**: red 3-lane track with white lines, wood handrail on dark posts with cables, maple courts below with translucent divider curtains, red key, white CMU walls with glazed openings, clerestory band, light steel curved trusses + deck, high-bay lights |
| `.../yv360/Marino-360-512px4.jpg` (px4) | **weight room**: squat racks with wood platforms, red + grey + dark rubber floor bands with a white curved line, shallow white vault bays with linear lights, window band with trees on one long side, wood-clad column |
| `research/raw/interiors/marino-center/news/marino_1400.jpg` | atrium balconies: F2 treadmills along windows, F3 machines + red rack, round white columns, white fascias, wood rail + cables |
| `.../news/092024_AS_Kristen-Puntier_001.jpg` | fitness floor: dark rubber with red accents, dense round downlights |
Pano views: `python3 -I research/interiors/marino-center/tools/pano.py view <pano> <out.png> <yaw> <pitch> <hfov> 960 540`.
**Not Marino (never use): `Marino-360-512px.jpg`, `Marino-360-512px3.jpg`, `Marino-360-512px5.jpg`.**
All images (c) YouVisit / Northeastern University: compares go under `research/raw/interiors/marino-center/compare-<zone>-<view>.png`, never in the repo.

## Rules
- Edit only your zone file and your notes file (plus your scratch `.agent/marino-<zone>/`). No git write commands.
- No Google imagery/APIs of any kind. Never touch other buildings' files (Curry, Snell, Ell, ISEC, EXP leads work in the same checkout).
- Report to the lead (in your notes): what you built, object/tri count, shot list, compares, walk-test results, known
  gaps, questions. Write **READY FOR REVIEW** at the top of your notes when done. Iterate until ACCEPT.
