# Curry Student Center interior: common rules for every zone specialist (r4)

> **r4.1 (2026-12-19), user answers:** the two-flight 180° stair is right inside the red-canopy entrance (`u_stair_1` + landing
> 2.225 + `u_stair_2` in `u_stair_well`, circulation); the canopy's sunken steps are OUTSIDE, so the 0.75 door landings are
> withdrawn (doors land on L1; NW court keeps a 0.6 landing + 3 steps); `entry_void` is replaced by the F1 arrival gallery
> `f1_arrival` over the entry hall. Each zone brief has a "r4.1 delta" above its r4 delta.
>
> **r4 (2026-12-19), overrides the r3.1 and r3 blocks below and everything else where they disagree. Read `stacking.md` (r4) first.**
> User facts (authoritative): street door → **4 steps down** → **user 1st floor** (food, afterHOURS, dining) → **one full
> storey** up → **user 2nd floor** (tables/chairs, indoor route to Ell). **Rule: no guessed positions.** Build only what
> `plan.json` v4 places (every record has `src`/`conf`); `plan.json not_found` lists what is deliberately NOT built (the
> 180° stair, the QP wide entry stair, CIE/LGBTQA, game room, Ballroom/228 positions…). Need something not in plan.json? Ask at
> the top of your notes; do not invent a spot. Visual-only heights (ceilings, balcony fascias) may be estimated from the
> panoramas if you state the method in your notes.
>
> Walkable levels: **door landings `landing` 0.75** (one inside each street door) · **L1 0.15** (= NEU Ground: atrium floor/pit,
> floor under the F1 strips, food court, afterHOURS, Crossroads, entry hall, WA bottom tier; WA middle tier 0.6) ·
> **bleacher top 1.75** (seat tiers only) · **F1 4.3** (= NEU First: west strip, south strip, north lounge, gallery edge, WA
> mezzanine, elevator bridge, Gallery 360 corridor) · **link foot 2.575** (Ell end only). Visible only: NEU Floor 2 at 8.5,
> Floor 3 at 12.5 (atrium balconies). Ceilings: `L1_ceiling` 3.9 (= F1 slab underside), `F1_ceiling` 8.1, `wa_ceiling` 7.0,
> `link_ceiling` 7.0. Deprecated aliases still resolve so old code runs: `upper`/`L2`/`floor1` = 4.3, `ceiling` = 3.9, `f4` = `f3`
> (build no F4 balcony). The r3 deck at 1.75, the f2 = 5.2 plate, Ballroom/228 walls, U-stair and link_steps are WITHDRAWN.
>
> Owners (r4): L1 floor + L1 ceiling + F1 slab/WALK_ + F1 perimeter walls/windows + entry-hall double height = **shell**;
> pit floor, pit east wall (TVs), bleacher island, kiosk, ALL furniture on L1 and F1, curved balustrade, F1 west counter rail
> = **quad**; void faces, F1 gallery glass balustrade, F2/F3 balcony rings, columns, skylight = **atrium**; east wing at L1
> = **foodcourt**; WA = **addition**; door landings + 4 steps, every stair, elevator + F1 bridge, link_drop = **circulation**;
> Gallery 360 corridor + display + link foot = **elllink**.
> References: the 4 YouVisit panoramas `research/raw/interiors/curry-student-center/yv360/*.jpg` (© YouVisit/NEU, never
> commit); rectilinear views: `python3 -I research/interiors/curry-student-center/tools/pano_view.py <pano> <out.png> yaw pitch fov [W H] [--grid]`
> (output only under research/raw or .agent). Curry-Atrium: camera on the bleacher island; yaw 0 ≈ +u (east), yaw −90 ≈ +v
> (north, the curved stair at yaw ≈ −110), yaw +90 ≈ −v (south). Compares against panorama views stay under research/raw.
> Status line at the top of your notes when done: `**READY FOR REVIEW (r4)**`. The main script now continues past a zone
> that throws (and refuses glb2js unless `--allow-failed`): if you need a full build while another zone is mid-rework, run
> `python3 -I assets/blender/interiors/curry-student-center.py --allow-failed` inside the flock and say so in your notes.

> **r3.1 (2026-12-19), overrides the r3 block below.** The user says 1st → 2nd floor is **one full storey, two flights,
> 180° turn**. Walkable floors are now: **user 1st floor = L1 0.15** (street, pit, food court, afterHOURS, Crossroads)
> **+ L2 1.75** (Indoor Quad upper deck, a split level of the 1st floor), and **user 2nd floor = f2 5.2** (gallery round
> the atrium, seating, closed Ballroom + 228A/B, start of the Ell link). Main stair L1 → f2: `u_stair_a/b` (2 × 15
> risers, landing 2.675). The Ell link drops from f2 to 2.575 by `link_steps` inside Curry and runs at 2.575 to Ell.
> f3/f4 stay visible only. Each zone brief has a **"r3.1 delta"** above its r3 delta. New levels: `u_land` 2.675,
> `f2_ceiling` 8.6, `link_ceiling` 5.4. Owners: f2 slab/walls/closed rooms = shell; f2 furniture = quad; f2 void rail =
> atrium; U-stair, link_steps, elevator f2 stop + bridge = circulation; link corridor = elllink.

> **r3 (2026-12-18): Curry is reopened on user feedback. Read `stacking.md` first.** There are now two walkable floors.
> - **L1 = 0.15** is the street level: every door, the Indoor Quad pit, the food court, Starbucks + afterHOURS,
>   corridor_e, Crossroads, the Market, the canopy hall, the S vestibule and the WA bottom tier.
> - **L2 = 1.75** is the Indoor Quad upper floor ("2nd floor"): the west, south and north strips, the kiosk top and the
>   **Ell Hall link**.
>
> Upper floors are visible only: f2 5.2, f3 9.0, f4 12.8. Ceilings are at 4.8. All stairs now have 10 risers of 0.16.
>
> The r2 ACCEPTs are withdrawn. Each zone brief has a **"r3 delta"** section at the top that lists what is KEPT and what
> is REBUILT. The geometry in plan.json is unchanged unless the delta says otherwise.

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
| circulation | `VC_` | every stair in `plan.json stairs[]` (geometry, STAIR_/WALK_ helpers, handrails), the glass elevator (all 5 stops) | zone-circulation.md |
| elllink | `EL_` | r4: Gallery 360, the Curry F1 → Ell Hall corridor through Blackman's west wing (`room('ell_link')`, `gallery_display`, `link_foot`), walls, display glass, lighting, WALK_/COL_; `link_drop` belongs to circulation | zone-elllink.md |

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
- Levels (`G.Y(name)`, r3): grade 0.0 · **L1 0.15** (= sill = pit = wa_low) · court 0.6 · wa_mid 0.6 · **L2 1.75**
  (= upper) · ell_foyer 2.575 · floor1 4.3 (WA mezzanine) · ceiling 4.8 · wa_ceiling 7.0 · f2 5.2 · f3 9.0 · f4 12.8 ·
  skylight 16.6. Every room has `floor=<level key>`. `G.riser(sid)` gives (risers, rise, going) for each stair.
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
