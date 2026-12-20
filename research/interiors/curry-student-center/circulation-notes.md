**LEAD REVIEW r4.1: ACCEPT -> see review-circulation.md (top)**

**LEAD NOTICE r4.1 (circulation, 2026-12-19):** user answers changed the plan: the 180° two-flight stair is right inside the red-canopy entrance (now `u_stair_1/2` in plan.json, built by circulation); the 4 steps at the canopy are OUTSIDE, so the r4 door landings/steps are withdrawn (only the NW court keeps a 0.6 landing + 3 steps). plan.json regenerated (v4, r4.1). Read the new **"r4.1 delta"** at the top of zone-circulation.md and stacking.md §4/§5.1 before continuing.

## r4 / r4.1 (circulation, 2026-12-19): requests to the lead first

(was READY r4) (r4.1 plan: U-stair + NW court landing; integrated scratch build 2026-12-19 ~05:10, walk test 68/68)

### Requests / questions (r4.1)
REQUEST 1 (**curved_stair vs column**): the plan rect [18.35, 21.52, 33.85, 40.29] overlaps the 0.85 m white column
`columns_sq` (21.22, 39.97) (u 20.795-21.645, v 39.545-40.395) at its top 0.75 m. Following your r1 ruling ("the column
wins, the stair clears it by 0.05 m") the code trims the flight's east edge to **u 20.745 over its whole length** (clear
width 2.395 m, straight flight; computed from plan.json, `column_trim()`). The hole strip that the trim leaves east of
the flight, between the void edge v 38.98 and the column (u 20.745-21.52, v 38.98-39.545), is filled at F1 (slab + carpet,
WALK_, glass guard + COL on v 38.98). If you prefer the full 3.17 m width with a notch round the column, say so.
REQUEST 2 (**elevator teleports, runtime module**): the shaft has doors at L1 (+u face) and F1 (-u face), but the game
needs a teleport pair to ride it (like Snell's elevator entries). Stand points from plan.json (0.9 m outside each door, on
the shaft axis v 14.56): **L1** plan (17.90, 14.56) = world (136.30, 92.21), y 0.15, yaw facing the door 2.063;
**F1** plan (13.08, 14.56) = world (132.05, 94.49), y 4.3 (on the bridge), yaw facing the door -1.079. |dy| = 4.15, so
they never cross-trigger.
REQUEST 3 (**quad: keep the L1 elevator door clear**): the L1 door is on the shaft's +u face (u 17.0, v 14.0-15.1) inside the
kiosk block [13.82, 18.36, 10.64, 19.41]: keep u 17.0-18.4 x v 13.4-15.7 free of console/furniture COL_.
REQUEST 4 (**lead walk test, pit_stair route**): the bleacher aisle has a centre pair of handrails (brief r4 #3) with a
0.5 m COL on the axis v 28.685, so the lead route at v 28.7 is blocked by design; walk a lane: **v 28.0 or v 29.4**.
REQUEST 5 (**shell / atrium, 0.3 m WALK_ rule at my guards**): the shell's F1 WALK_ stops 0.3 short of every void, but a
player pressed against a 0.06 guard COL stands 0.35-0.41 from the edge: the 0.3 strip would be stepped off (my walk test
fell through at the curved-stair hole before I added strips). At the voids I guard I now add WALK_ strips 0.35 wide at
F1 (curved-stair hole W/E sides, U-stair well E and N edges, elevator bridge root). The atrium's own rails need the same
(or the shell's WALK_ to stop only 0.05 short); please relay.
FYI 6: the atrium r1 column COL (`COL_A_col_*`) spans base..base+3.0 only, so at F1 (4.3) the columns standing on the F1
edge (e.g. (21.22, 39.97) beside the curved-stair top) have no collider; relay to atrium if r4 keeps that.
REQUEST 8 (**shell: wall in the U-stair well**): `G_wall_paint` / the shell's wall along the canopy-block line runs at
**u 2.58-2.80** for v 46.3-50.1, i.e. its face is 0.2 m INSIDE the well (`u_stair_well` u0 = 2.6 = the inset wall face).
It swallows the west 0.2 m of `u_stair_2` (2.25 m wide) and my wall-mounted handrail (u 2.67) on that side, which is
invisible in the shots. Please ask the shell to put the wall body outside the face (u ~2.4-2.6) along the well.
FYI 9: lane A #10 brick is visible inside the well: the exterior's u 4.8 / v 49 canopy-block brick renders between the two
flights (shots `u1_hall`, `u3_landing`) and at the Ell end of Gallery 360 (Ell south face, `l1_link_drop`; lane A #20).
FYI 7: **closed undersides** get an invisible COL where the soffit drops to ~1.95 m (curved stair: across the flight at
a ≈ 3.2 m from the foot, v 37.0; U flight 2 at its foot; U landing on its open east end): there is no sourced enclosure, so the
low part is blocked without inventing walls. Say if you prefer visible closing panels.

### What is built (r4.1, `zone_circulation.py`)
All positions from plan.json v4 (r4.1); counts / rise / going from `G.riser()`; one STAIR_ per flight over its rect
(`G.ubox_dir`, y0 -> y1); `WALK_VC_<id>_top` covers the top tread (flush with the upper floor) and 0.3-0.45 beyond;
`_bot` strips where the lower level is not L1; COL_ on every open side (inside the rect).
| id | N x rise, going | build |
|---|---|---|
| `u_stair_1` (-v) | 12 x 0.173, 0.28 | L1 -> u_land 2.225; solid steps, dark carpet (`floor_dark`) + steel nosings, white side fascia, frameless glass + stainless rail on stand-offs on both sides (outer u 7.3, well u 5.05), centre handrail on 3 posts (QP lanes) + thin COL |
| mid landing | 2.225 | `u_stair_landing` [2.6, 7.3, 46.3, 47.55]: slab 0.3 (white soffit, dark carpet top), WALK_, glass guard + rails on the open east end (u 7.3), walls (shell) on S/W |
| `u_stair_2` (+v) | 12 x 0.173, 0.28 | 2.225 -> F1 along the canopy-block wall: dark carpet + nosings, closed white soffit 0.42 under the nosing line, glass on the well side (u 4.85), wall-mounted rail on the wall side (u 2.6), centre handrail; 0.2 m well between the flights |
| F1 well guards | — | glass 1.07 + rail + white slab-edge fascia + COL on u 7.3 (v 46.3-50.91) and on v 50.91 (u 4.85-7.3, over flight 1's foot); flight 2 arrives open at u 2.6-4.85 |
| `curved_stair` (+v) | 23 x 0.180, 0.28 | ONE straight flight (STAIR_ straight; no visual curve), trimmed east to u 20.745 (request 1): dark carpet treads, closed white soffit, white side fascias, frameless glass both sides with top rail + stand-off handrail, 0.3 m rail returns + posts at the foot; glass of the flight closes both sides of `curved_stair_top` up to F1 + 1.07 |
| `pit_stair` (-u) | 10 x 0.16, 0.364 | bleacher aisle: `wood_light` steps, a centre pair of rails (t +-0.2) on 3 posts each, small lit strips in every second riser (P1), axis COL 0.5 |
| `step_nw_court` (-u) | 3 x 0.15, 0.28 | landing 0.6 [7.0, 8.8, 41.8, 44.0] (tile podium + WALK_ incl. the top tread), tile steps + steel nosings, glass guards + round rails 1.07 on both landing sides and both flight sides |
| `wa_quad_n` (-u) | 3 x 0.15, 0.28 | carpet steps + nosings, rails on posts both sides (WA 0.6 -> L1) |
| `wa_tier_steps`, `wa_stair` | kept (r2) | unchanged geometry; wa_stair glow now `accent_mint` (lead's optional item) |
| `link_drop` (-v) | 11 x 0.157, 0.28 | tile steps + nosings, wall-mounted rails both sides with 0.3 m level runs, side COL (elllink builds the walls) |
| `elev_atrium` | — | glazed shaft L1 0.15 -> NEU Floor 2 8.5 (atrium continues above), white mullions, doors L1 (+u) and F1 (-u) with steel frames, leaves, sills and call panels; cab parked at L1; F1 bridge [11.64, 13.98, 13.6, 15.6]: slab, glass rails + handrails both sides, COL, WALK_ |
Not built: anything in `not_found` (r4.1 withdrew the 0.75 landings at the canopy, S, SW and WA doors).
Budget: **6.8k visible tris** (zone-only export; brief 12k), 10 materials, helpers 32 COL_ / 19 WALK_ / 9 STAIR_.

### Walk test (r4.1)
Tool: `.agent/curry-circulation/vc_walktest_r4.py <blend> <repo>` (the lead's r4 engine replica: walkable.heightAt with the
+0.55 step-up, colliders.resolve r 0.35, player update at 1/60 s; 4.2 and 9 m/s; every route walked BOTH ways; guards =
3 s pushes toward each open side). `STANDIN=1` adds stand-in floors for a zone-only build.
**Integrated scratch build (all 7 zones, `--out=.agent/curry-circulation/full`, no colliders ignored, no stand-ins):
68 / 68 pass** (`.agent/curry-circulation/walk_full.txt`). Zone-only + stand-ins: 50 / 50 before the last fixes.
- NW court in-point (landing 0.6) -> 3 steps -> L1 (11.0, 42.9), and back.
- Canopy hall L1 (6.75, 52.5) -> U flight 1 -> landing 2.225 -> flight 2 -> F1 (3.15, 51.7), both lane pairs (the centre
  rails split each flight), and back; F1 arrival -> Gallery 360 opening (8.6, 56.6) at 4.3.
- L1 (19.6, 31.0) -> curved_stair -> F1 (19.6, 41.0), and back.
- L1 -> pit_stair -> bleacher top 1.75 in both aisle lanes (v 28.0 / 29.4), and back.
- WA bottom -> tier steps -> mid 0.6; WA mid -> wa_stair -> mezzanine F1; WA mid -> wa_quad_n -> L1; all back.
- F1 (8.6, 100.5) -> link_drop -> (8.6, 105.0) at 2.575, and back.
- Elevator: L1 pit -> the L1 door (17.6, 14.56) at 0.15; F1 west strip -> bridge -> the F1 door (13.6, 14.6) at 4.3. Riding
  it needs the runtime teleport pair (request 2).
- Ends within 0.02 m of the floor, 0 airborne frames, largest per-frame drop 0.27 (stair descent at 9 m/s).
- Guards held: curved stair both sides mid-flight, curved hole W edge from F1, the column pocket (no fall), under the curved
  stair from the N at L1; U flight 1 outer side + well, flight 2 well + wall, landing open end, F1 well guards E (lounge)
  and N (arrival), under flight 2 from the hall, under the landing from the E; NW court landing both sides; wa_quad_n side;
  link_drop wall line; elevator bridge both rails.
- Fix found by the test: at 9 m/s the old 'ramp over the whole rect + flat top-tread WALK_' made a 0.26 m step at the head
  (> the 0.25 snap): the STAIR_ ramp now ends at the top tread's front edge (ya -> yb), the top tread is WALK_.

### Shots (960x540, scratch build of the full scratch GLB: `.agent/curry-circulation/build`, GLB redirected in a mirror
`.agent/curry-circulation/mirror`, shared GLB/glb.js untouched)
- `c1_curved_pano.png` (bleacher top u 14.4 v 30, pano yaw -110 = game yaw 48.2), `c2_curved_side.png` (pit floor u 25.5 v 33),
  `c3_curved_top_F1.png` (head from F1). Compare: `research/raw/interiors/curry-student-center/compare-circulation-r4-curved.png`
  (panorama yaw -110 pitch 5 fov 80 | c1; P1 crop | c2). Matches: one straight open flight beside the bleachers rising to
  the gallery, white closed body/side fascias, frameless glass both sides with stainless rails, dark treads, white column
  at its head. Differences: the panorama camera is not solved (quad/atrium notes), so the framing differs; P1 shows a
  slight flare at the foot (not modelled, visual-only curve allowed but not needed); my flight is 2.4 m (column trim).
- `u1_hall.png` (canopy hall looking -v: flight 1 with centre rail), `u2_F1_arrival.png`, `u3_landing.png` (landing looking up
  flight 2; the shell wall hides the wall rail, request 8), `u4_lounge.png` (F1 well guard on u 7.3 over flight 1).
- `e1_bridge.png` (F1 bridge to the -u door), `e2_elev_L1.png` (shaft from the pit, +u door, cab at L1, call panel).
- `p1_pit_stair.png` (aisle, centre rail pair, step lights), `n1_court.png` (NW court landing + 3 steps + guards),
  `l1_link_drop.png` (Ell end of Gallery 360), `w1_wa_quad_n.png` (wa_quad_n + the mint-lit WA glass stair).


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
