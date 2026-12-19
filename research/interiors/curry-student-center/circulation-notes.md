**LEAD NOTICE r4.1 (circulation, 2026-12-19):** user answers changed the plan: the 180° two-flight stair is right inside the red-canopy entrance (now `u_stair_1/2` in plan.json, built by circulation); the 4 steps at the canopy are OUTSIDE, so the r4 door landings/steps are withdrawn (only the NW court keeps a 0.6 landing + 3 steps). plan.json regenerated (v4, r4.1). Read the new **"r4.1 delta"** at the top of zone-circulation.md and stacking.md §4/§5.1 before continuing.

**LEAD REVIEW r1: ACCEPT -> see review-circulation.md**

## LEAD → circulation (2026-12-18, please keep this block at the top and reply below it)
Lane A removed the internal colliders (u = 0 main|West Addition, u = 4.8 / v = 49 main|canopy block): Curry is now ONE
walk-through interior. plan.json was regenerated: new `edge('west_edge')` (open tier edge on u 0.3 with gaps), new stairs
`wa_quad_s`, `wa_quad_n`, `wa_mid` poly now reaches u 0.3. Briefs updated (zone-common 'Engine facts', zone-shell §5,
zone-addition §3, zone-circulation §5b). The exterior brick on those lines is still rendered (requests.md #10); ignore it.
Write questions above your own notes with a line 'REQUEST:'; write 'READY FOR REVIEW' when done.

### LEAD note
- `curved_stair` must clear the white column at plan (21.22, 39.97) (0.85 m square, atrium zone) by >= 0.05 m: trim the
  stair's east edge / last treads around it. The column is real (QP).


### LEAD replies (r1 requests)
1. Relayed to quad (rule: furniture >= 1.2 m clear of the foot and head of every `stairs[]` rect).
2. Relayed to addition: gaps in `COL_WA_oldwall` / `COL_WA_glass_*` at `edge('west_edge').gap_v`; `WALK_WA_mezz_strip`
   must end at u -0.3 (mezz poly).
3. Relayed to shell: `WALK_G_*` at 0.15 for the entry hall and the SW / S landings.
4. Column: OK, no trim needed (0.14 m clearance accepted).

# Circulation zone notes (`zone_circulation.py`, prefix `VC_`)

Status: **READY FOR REVIEW** (r1, integrated shared build 2026-12-18 18:58)

## Requests / questions to the lead (newest first)
REQUEST: 1. **Quad: sofa at the top of `sw_steps`.** `COL_Q_sofa_95` (1.05..1.85) sits at u ~4.5-5.2, v ~6 = right at the
   top edge of `sw_steps` (u 4.4): walking up from the SW door the player is stopped on the top tread, walking down from
   the lobby is blocked. Please keep all furniture >= 1.2 m clear of the foot and head of every `stairs[]` rect.
REQUEST: 2. **Addition: old-wall colliders across the new walk-throughs.** `COL_WA_oldwall` and `COL_WA_glass_1_0`
   (0..7.0) still run the full length of u -0.3..0.3, so `wa_quad_s` (v 11.2..13.2) and `wa_quad_n` (v 38.2..40.5) are
   blocked at u ~-0.3. They need gaps at `edge('west_edge').gap_v`. (With both ignored, my flights pass the walk test.)
   Also FYI `WALK_WA_mezz_strip` (4.3) now reaches u 0.3 (mezz poly ends at u -0.3) - harmless for walking, but a
   teleport/heightAt without maxY over `wa_quad_n` returns 4.3.
REQUEST: 3. **Shell: sill-level floors have no WALK_** (entry hall, SW / S landings at 0.15 have none, per the shell brief),
   so at the foot of `entry_stair`, `sw_steps`, `s_steps` the engine floor drops 0.15 -> 0.0 (auto step-down, not a fall,
   but feet sink 0.15 into the visible floor). Addition already uses `WALK_WA_low` at 0.15; suggest the shell does the same
   for the hall + landings. No change needed on my side either way.
4. FYI **column (21.22, 39.97)**: no trim needed. My curved stair's inner (east) edge is the inner arc (u 20.49 at v 40.29,
   20.66 at v 39.55); the column's west face is u 20.795, so the clearance is >= 0.14 m. The column stands on my upper-level
   fill east of the arc (slab 0.95..1.05 + `WALK_VC_curved_stair_in`).

### LEAD (global, export)
The main script now joins single-user visible objects into one mesh at export and turns helpers into unit cubes (see zone-common "Export compaction"). Full GLB 2.61 MB (< 3 MB). Keep repeated furniture as linked duplicates; ask before adding > 5k tris.
5. FYI **entry_stair camera (c)**: the brief's viewpoint (u 8.4, v 52) is on the LOUNGE side of quad's curved balustrade
   (the curve runs at u ~7.3-7.4 around v 52), so the balustrade fills the frame. I also shot from the hall at (u 6.6,
   v 54.0, eye 1.85, yaw 224 toward the stair).
6. Palette: the photo's lit treads are a pale mint glow; `accent_green` (#8dc63f) reads as grass green. If a key ever frees
   up, a mint emissive (#9fe3c0, emissive #5fbf95) would match better. Not blocking.

## What is built (`assets/blender/interiors/curry-student-center/zone_circulation.py`)
All positions from plan.json (`stairs[]`, `elevators[0]`, `room('pit')`, `room('atrium')`, `F('wa_columns_mid')`); per stair
the geometry is merged per material into one object `VC_<id>_<material>`.
Risers: N = plan `treads` or round(rise / 0.16); going = rect length / N; tread k top = y0 + (k+1)·h (top tread flush with
the upper floor). Helpers per flight: `STAIR_VC_<id>` (ubox_dir over the rect, y0 → y1), `WALK_VC_<id>_top` (0.05 into the
flight, 0.3 beyond it at y1; pit stair: to the atrium edge u 11.64), `WALK_VC_<id>_bot` where y0 >= 0.3, side `COL_VC_<id>_L/_R`
inside the rect (y0 → y1 + 1.1).
| stair | N × h, going | build |
|---|---|---|
| `pit_stair` (-u) | 7 × 0.150, 0.52 | solid dark treads `floor_dark`, steel nosings, dark side stringers + frameless glass balustrades both sides (1.0 above the nosing line), round steel handrails on stand-offs, handrail returns + posts at the foot; COL both sides |
| `curved_stair` (+v) | 7 × 0.150, 0.57 (outer) / 0.47 (inner) | fan of 7 annular treads on an arc fitted to QP (centre rect.u0 + 11.68, rect.v1 + 1.32; R 9.6..11.6): outer glass balustrade + handrail, inner solid cheek (`wall_paint`, white cap) + wall rail; one short STAIR_ ramp per tread along the arc tangent; COL per segment; closing wall from the inner arc to the end of `pit_wall_n` (v 39.09); upper-level carpet fills + WALK_ for the parts of the rect north of the pit edge that the arc does not cover |
| `entry_stair` (-v) | 6 × 0.150, 0.383 | `floor_tile` steps + steel nosings; west (hall) side open: white side cheek + glass balustrade; east (lounge) side: stairwell wall to 1.05 + glass guard + wall rail; 1 intermediate handrail on the axis (QP: 3 lanes / 2 rails on 6.2 m; here 2.3 m), with a thin COL |
| `sw_steps` (+u), `s_steps` (+v) | 6 × 0.150, 0.47 / 0.50 | sunk into the upper floor: `floor_tile` steps, stairwell walls both sides to 1.05, glass guards + top rails above the floor, wall rails along the flight |
| `court_steps` (+u) | 3 × 0.150, 0.35 | as above (court 0.6 → 1.05) |
| `wa_quad_s`, `wa_quad_n` (+u) | 3 × 0.150, 0.40 | `carpet` steps + steel nosings, round handrails on 2-3 posts both sides (open sides over the 0.6 tier), thin COL |
| `wa_tier_steps` (+u) | 3 × 0.150, 0.20 | 3 carpeted risers over the full edge; a short sloped handrail with 2 posts midway between the mid-house columns (3 sections), thin COL each |
| `wa_stair` (+v) | 23 × 0.161, 0.409 | single flight (photo): 45 mm glass treads with a lit `accent_green` front edge + under-glow bar, deep steel stringers both sides, frameless glass balustrades with round steel rails on stand-offs, rail returns + posts at the foot, steel support post + cross beam under the middle; COL both sides 0.6 → 5.4; WALK_ top strip onto the mezzanine |
| elevator `elev_atrium` | — | glazed shaft 0 → f2 4.6 over the rect (glass + white corner/intermediate mullions ≤ 1.6 m, transoms at 0, 1.05, 3.4, 4.6), shaft door on the -u face at the upper level (steel frame, 2 closed leaves, sill), call panel with 2 lit buttons, cab parked at 1.05 (steel floor/roof/posts, glass sides, steel front, handrails, machinery box), 2 guide rails, pit plate; `COL_VC_elev` 0 → 4.6 |

Counts (integrated build 2026-12-18): **5.8k visible tris** (budget 12k), 45 visible objects, 68 helpers (16 STAIR_, 11 WALK_,
41 COL_), materials used: floor_dark, floor_tile, carpet, steel, dark_metal, glass, wall_paint, trim_white, accent_green, light.

## Walk test (engine replica)
`.agent/curry-student-center-circulation/vc_walktest.py <blend> <repo>` replays `walkable.heightAt` + `colliders.resolve` +
the player update (4.2 and 9 m/s, dt 1/60) over every helper of the exported .blend: up and down every flight from 1 m before
the foot to 0.8 m past the head, plus a 2 s sideways push from mid-flight toward each side.

**Result on the integrated shared build (all 6 zones, 18:58), with no colliders ignored: 58 / 58 pass.** Every flight
(pit_stair, curved_stair, entry_stair, sw_steps, s_steps, court_steps, wa_quad_s, wa_quad_n, wa_tier_steps, wa_stair)
goes up and down at 4.2 and 9 m/s, with 0 airborne frames and a largest per-frame drop of <= 0.2 m (normal step-down).
The end heights equal the neighbouring floor walkables (0.0 pit / 0.15 sill / 0.6 court + WA mid / 1.05 upper /
4.3 mezzanine) exactly. That includes the entrance steps up to 1.05 and the pit stair + curved stair down into the pit.
Sideways pushes from mid-flight stay on the flight at every guarded side (pit, entry, sw, s, court, wa_quad,
wa_stair, curved out/in). The quad sofa and addition old-wall blockers from requests 1-2 are fixed in this build.

## Shots (960x540, `.agent/curry-student-center-circulation/`, build `.../build`)
- `a_wa_stair.png`: brief view (a), WA glass stair from the middle tier (u -1.8, v 26, eye 2.3, yaw 28).
- `a2_wa_stair_side.png`: photo-matching side view from the Quad edge (u 1.6, v 25.5, eye 2.65, looking -u/+v).
  Compare: `research/raw/interiors/curry-student-center/compare-circulation-wa-stair.png` (photo | side | head-on). Matches:
  single straight flight to the mezzanine, frameless glass both sides, round rails on stand-offs, deep steel stringers,
  red pier beside it, green-lit treads. Differs: the green is more saturated than the photo's mint glow (palette, item 6).
- `b_pit_stair.png`: view (b) from the pit: dark treads, steel nosings, glass balustrades, rail returns at the foot.
- `c_entry_stair.png`: view (c) as briefed (blocked by the curved balustrade, item 5). `c2_entry_stair.png` is from the hall.
- `d_curved_stair.png` (pit, looking +v), `e_elevator.png` (glazed shaft, door + call panel, cab), `f_sw_steps.png`,
  `h_court_steps.png`, `i_wa_quad_s.png`.

READY FOR REVIEW
