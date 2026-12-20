# EXP interior: common rules for every zone specialist (r1)

Lead and reviewer: **EXP lead**. Read this file first, then your own `zone-<name>.md`, then `brief.md` §1-4.
Your questions go at the **top** of `research/interiors/exp/<zone>-notes.md` (you own that file); the lead answers there.
Verdicts come in `review-<zone>.md` (lead-owned): **ACCEPT** or a numbered fix list.

**Important context (r2, 2026-12-19):** `plan.json` r2 is fitted to the OFFICIAL design-stage plans (BPDA Project
Notification Form, May 2019, Appendix A Level 1 + Level 2: `research/raw/interiors/exp/bpda/img/p-005.jpg` (L1) and
`p-008.jpg` (L2), raw only, never commit). Fit: rotation 0, L1 RMS 0.53 m / L2 0.44 m (Columbus face + notch + E corner
within ~0.15 m). As-built changes known from photos are kept (spiral stair core, cafe). Look at those two images: they
are the best reference for walls, doors and furniture. Model exactly what plan.json says; if the plan image or a photo
contradicts it, write it in your notes instead of silently deviating. The lead regenerates plan.json.

## Zones (one specialist each)
| zone | prefix | owns | brief |
|---|---|---|---|
| shell | `S_` | ground public rooms (vest_main, lobby = stair hall, corr_main, elev_hall) + the 3 door groups: floors + WALK_, inner glazing on Gi, walls to the back-of-house (labs/makerspace/restrooms doors), ceilings at 4.6; the F2 slab; F2 public rooms (f2_walk_w, f2_corridor, ideation, spiral_lounge, east_lounge incl. cafe area) walls/glass/ceilings (gold slats), lobby_void side walls + skin + top, F2 guards on the lobby_void, columns, both elevator cores, makerspace + seminar glass fronts, signage | zone-shell.md |
| robotics | `R_` | everything inside `room('robotics')` (u 0.54..E corner, v Gi..12.6) at both levels: concrete floor, inner glazing incl. the bifold door, the north wall (v 12.6, labs side) with the F2 overlook glass above it, the glass wall to the stair hall (u 0.54, 0-9.1), ceiling 9.3 + ducts, the overhead gantry crane, robots/benches/safety lines | zone-robotics.md |
| stairs | `VC_` | `stair('front_stair')` (2 flights + landing, rails, STAIR_/WALK_) + the guards between the stair and `lobby_void`; the spiral stair (visual F2 -> F8, walkable F2 -> F3), the oval slab openings F3..F8 with their white bulkheads, the walkable F3 ring + its guard/walls, the skylight at roof_l | zone-stairs.md |
| commons | `C_` | furniture + fit-out: F2 cafe (east lounge), Ideation/lounge seating (ideation, spiral_lounge, east_lounge, f2_walk_w south end), globe pendants, wall TVs, terrazzo band inlays, stair-hall furniture (welcome desk, benches), makerspace furniture seen through the glass | zone-commons.md |

## Where things are
| What | Path | Owner |
|---|---|---|
| Plan (levels, rooms, voids, stairs, elevators, doors, columns, furniture anchors) | `research/interiors/exp/plan.json` | lead, **generated** by `research/interiors/exp/plan.py` (read only) |
| Plan figure | `.agent/exp-lead/plan.png` (regenerate: `python3 -I research/interiors/exp/plan.py`) | lead |
| Georeference + plan access + Blender helpers | `assets/blender/interiors/exp/georef.py` | lead (read only) |
| Shared modelling helpers (slab with holes, glazing, guards, stairs, walk/col helpers, ring_part, ellipse) | `assets/blender/interiors/exp/kit.py` | lead (read only) |
| Palette (20 materials = the full budget) | `assets/blender/interiors/exp/materials.py` | lead (read only) |
| Main generator / exporter | `assets/blender/interiors/exp.py` | lead (read only) |
| Your zone | `assets/blender/interiors/exp/zone_<name>.py` | **you, only this file** |
| Your notes / questions | `research/interiors/exp/<zone>-notes.md` | you |
| Runtime module (doors, in-points) | `src/world/interiors/exp.js` | lead |
| Exterior (anchor, never edit) | `src/world/b/columbus/exp.js`, `research/buildings/exp/spec.md` | lane A |
| Bkit (naming conventions COL_/WALK_/STAIR_) | `research/interiors/tools/bkit.py` | coordinator |
| Review tool (section render + plan overlay) | `research/interiors/exp/topdown.py` | lead |

## Coordinates and levels
- **Plan coords (u, v)**, metres, scale 1: origin = exterior corner NC (137.70, 331.40) on Columbus Ave; **+u along the
  Columbus Ave face toward the E corner (ENE)**, **+v into the building (NNW)**. `G.W(u, v)` -> world (x, z);
  `G.UV(x, z)` back. Rects are `[u0, u1, v0, v1]`. Plan figure: `.agent/exp-lead/plan.png` (u right, v up).
- Exterior lines (exact port of exp.js, in plan coords `G.RING_UV[...]`): `F` fin line; `Fg` exterior ground glass
  (offset -1.8); **`Gi` = interior ground inner face (offset -1.95; put your inner glazing / walls ON or inside Gi)**;
  `Ui` = interior upper inner face (offset -0.70, for skins at 5..9.3). The Columbus face Gi is the straight line
  **v = 1.95** for u 2..35.9. Use `K.ring_part(G.RING_UV['Gi'], p0, p1)` to follow the curved corners.
- Doors (REAL positions from the PNF L1 plan; ids **main / east / west**): `door['glass']` = centre on the exterior
  glass line Fg, `door['door_line']` = 0.15 m inside it (= on Gi), `door['n']` inward unit normal, `door['t']` along the
  facade, `opening_w` the door-group width. main = in the blue-glass notch on Columbus Ave (-2.6, 3.3); east = ISEC
  plaza side, in the exterior EN notch (44.08, 21.28); west = busway side, W face (-24.02, 21.62). **The exterior has NO
  door frames at these places** (its DOORS are at other, guessed positions: lane-A request #15): the interior builds the
  whole door group (frames + glass leaves) on Gi itself.
- Levels (`G.Y(name)`): ground 0.0 · **ceil_g 4.6** (underside of the F2 slab) · **f2 5.0** · ceil_f2 9.1 · f3 9.5 · f4 14.0 ·
  f5 18.5 · f6 23.0 · f7 27.5 · f8 32.0 · roof_l 38.5 (exterior L roof + skylight dome) · robotics_ceiling 9.3 ·
  crane_rail 7.9 · slab 0.4 (slab thickness). Exterior: ground glazing 0..4.94, soffit at 4.94, curtain wall from 5.0.
- Camera yaw (degrees, `tools/shot.mjs`) of plan directions: **+u = 308.2, +v = 38.2, -u = 128.2, -v = 218.2**.
  Eye = floor + 1.7. Above y 3 m the camera switches to fly mode (use it for F2 shots: y = 6.7).
- Quick lookup: `python3 -I -c "import sys;sys.path.insert(0,'assets/blender/interiors/exp');import georef as G;print(G.W(20,10))"`

## Engine facts (important)
- **The exterior is single-sided:** from inside, its glass (ground 'expLobby' and the upper curtain wall) is INVISIBLE
  (back faces culled); only the aluminium fins, columns and door frames show. You see straight out to the street. So every
  room that touches the facade needs its own inner skin (glass + mullions) on Gi (0..4.94) and, in double-height
  spaces, a ledge Gi->Ui at 4.6..5.0 plus a skin on Ui from 5.0 up. The terrain under the footprint is grass: every
  visible floor must be covered by your slab.
- Exterior colliders: ground ring `offset(F, -1.6)` 0..5 m (outside Gi, fine) and the outer outline above 5 m. The door
  mechanic teleports the player across. Nothing of the exterior collides inside Gi.
- Player radius 0.35 m, auto step-up <= 0.55 m. Walkable height = highest WALK_/STAIR_ surface under the feet (never < 0).
  Helpers: `COL_<PREFIX>_...` (oriented bbox obstacle: use `K.col_seg` / `G.useg`, never prisms), `WALK_<PREFIX>_...`
  (rectangles only: `K.walk_rect`), `STAIR_<PREFIX>_...` (ramp rising along local +X: `K.stair_run` / `G.ubox_dir`).
  A WALK_ slab must never sit under a place the player should not stand (e.g. inside a void): split rects around voids.
- Floors above the ground only exist where you put WALK_: F2 commons (shell), stair landings + F3 ring (stairs).

## Zone contract
```python
# assets/blender/interiors/exp/zone_<name>.py
def build(bk, G, M, K):
    ...  # bk = bkit, G = georef, M = materials dict (M['terrazzo'], ...), K = kit
```
- Read every position/size from `G.PLAN` (`G.room`, `G.rpoly`, `G.void`, `G.stair`, `G.door`, `G.F`, `G.PLAN['columns_round']`,
  `G.PLAN['elevators']`). Small local constants (rail height 1.07, counter depth 0.75) are fine. If plan.json lacks
  something, ask in your notes; never hard-code long coordinate lists.
- Every object name starts with your prefix (`S_lobby_floor`, `COL_S_wall_3`). Materials: only `M[...]` (20 keys, see
  materials.py; ask before needing more). Prefer few big objects and linked duplicates for repeated furniture
  (`o2 = o.copy(); bpy.context.collection.objects.link(o2)` keeps the mesh shared).
- Export compaction (main script): visible single-user objects are joined into one mesh `EXP_visual`; linked duplicates
  stay instanced; helpers become unit cubes. Whole GLB budget: **<= 150k tris, < 3 MB, 20 materials**. Your share is in
  your brief.
- Ownership of shared edges: the zone that owns a room's floor owns its WALK_; stairs own their STAIR_ + landing WALK_ and
  the guards along the stair; shell cuts its F2 slab around `lobby_void` (incl. the stair), `robotics` (void), both
  elevator cores, and the spiral oval at the F2 CEILING only (the F2 floor under the spiral stays solid: stair base).

## Build and test (serialised: the shared GLB is written only by full runs)
```bash
cd /home/user/NEU-campus
# your zone alone, to scratch (never touches shared files):
python3 -I assets/blender/interiors/exp.py <zone> --out=.agent/exp-<zone>/glb
python3 -I research/interiors/exp/topdown.py .agent/exp-<zone>/top.png 3.0 --blend=.agent/exp-<zone>/glb/exp.blend
python3 -I research/interiors/exp/topdown.py .agent/exp-<zone>/top2.png 8.0 --floor=5 --blend=.agent/exp-<zone>/glb/exp.blend
# full export + game build (all zones; serialised with a lock):
flock /tmp/exp-export.lock sh -c 'python3 -I assets/blender/interiors/exp.py && \
  node tools/build.mjs --out=.agent/exp-<zone> --only=ground,buildings,exp,isec'
node tools/shot.mjs .agent/exp-<zone>/<name>.png "x,y,z,yawDeg,pitchDeg" 14 960 540 --dir=.agent/exp-<zone>
```
- Interior-only shots without the exterior: add `--q=noglb` (exterior exp.js is not a GLB, so it still draws; use the
  build without `exp` in --only for a pure interior view: `--only=ground,buildings`).
- Use ONLY tools/shot.mjs (global 4-browser semaphore), 960x540. Read your PNGs. No NEW page errors (known lane-A errors:
  "[campusSouth] ISEC/EXP ... reading 'p'", "[module campusNorth]"). Build must succeed.
- Door in-points for walk tests (world x, z; y 0): main (131.56, 327.97), east (156.30, 288.86), west (108.13, 327.52).

## Photos (REFERENCE ONLY, never commit, never embed): `research/raw/interiors/exp/`
| file | shows |
|---|---|
| `img/053123_AS_EXP_003.jpg`, `_004.jpg` | **robotics high bay** (2023, fit-out): yellow Konecranes 12-ton bridge crane + festoon cable, charcoal walls with openings at left, glass at upper left (F2 overlook), black exposed deck/ducts, curved full-height glazing with slim dark mullions + red-framed glass garage door at the right, protected floor |
| `img/neu_4f214x760-5b6999f2b20ac4dc.jpg` | **Ideation level (F2)**: white terrazzo with a grey curved band, gold linear slat ceiling, round concrete columns, white spiral stair rising at right, blue sofas + poufs + round tables, globe pendants, wall TV, elevator lobby behind, glass room with yellow accent at left |
| `img/082223_AS_EXP_Stock_1400.jpg`, `img/053123_AS_EXP_008.jpg`, `img/EXP_Tour-Feature.png`, `img/neu_4f20g169s.jpg` | **spiral stair from above**: stacked oval openings with thick white rounded bulkheads + a black reveal line, rounded-triangle switchback stair, white solid outer balustrade, stainless mesh inner guard, navy chairs + yellow tables on the landing floors |
| `img2/090623_MM_EXP_Class_009.jpg` | spiral stair landing with a curved navy booth and mesh guard |
| `img2/090623_MM_EXP_Class_016.jpg`, `_007.jpg` | globe pendants, terrazzo, navy booth with round table |
| `img2/090623_MM_EXP_Class_017.jpg` | makerspace (pale wood benches, blue chairs, tool wall) |
| `img/053123_AS_EXP_042.jpg` | F2 makerspace through a curved glass wall: polished concrete, black deck, gold slat ceiling edge |
| `img/053123_AS_EXP_005.jpg`, `_011.jpg`, `_009.jpg` | 8th-floor lobby: oval skylight wells in a black laser-cut ceiling (not in scope; context for the skylight) |
| `img/053123_AS_EXP_022.jpg`, `_034.jpg`, `_040.jpg` | upper corridors: black deck with curved white LED lines, white/black walls (style reference for ground corridors) |
| `img2/090623_MM_EXP_Class_003.jpg` | big dark-metal "EXP" letters (exterior plaza sign) |
All photos: (c) Northeastern University (Alyssa Stone / Matthew Modoono), not redistributable: compares go under
`research/raw/interiors/exp/compare-<zone>-<view>.png`, never in the repo.

## Rules
- Edit only your zone file and your notes file (plus your scratch `.agent/exp-<zone>/`). No git write commands.
- No Google imagery/APIs of any kind. Never touch the ISEC lead's files (`*isec*`).
- Report to the lead (in your notes + your final message): what you built, object/tri count, shot list, compares,
  walk-test results, known gaps, questions. Write **READY FOR REVIEW** at the top of your notes when done. Iterate until ACCEPT.
