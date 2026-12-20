**LEAD REVIEW r4: ACCEPT -> see review-addition.md (top)**

**LEAD NOTICE r4.1 (addition, 2026-12-19):** user answers changed the plan: the 180° two-flight stair is right inside the red-canopy entrance (now `u_stair_1/2` in plan.json, built by circulation); the 4 steps at the canopy are OUTSIDE, so the r4 door landings/steps are withdrawn (only the NW court keeps a 0.6 landing + 3 steps). plan.json regenerated (v4, r4.1). Read the new **"r4.1 delta"** at the top of zone-addition.md and stacking.md §4/§5.1 before continuing.

(was READY r4) (r4 + r4.1 applied, 2026-12-19)

## r4 (addition specialist): requests to the lead
REQUEST r4-1 (panorama vs pier/mezz geometry, NOT changed, needs your decision): in `Curry-West-Addition` I read the camera as
standing on L1 just east of the old west wall line (u ~1.3, between two red piers of the main block's west column line
`columns_sq` u 1.17-1.45, v 24.99 / 32.57), **yaw 0 = +u** (tiled aisle into the main block toward red food-counter
signage), **yaw 180 = -u** (into the WA: mezzanine edge with glass balustrade across the frame, red piers under it, two-storey
glass behind), yaw +-90 = the two near red piers (+-v; which sign is +v cannot be told from the image). Measured on
`pano_view.py --grid` crops: in the yaw-180 half there are red piers under the mezz edge at about +-17, +-45..48 and
+-61 deg, i.e. **about 6 piers on a straight line at an even pitch**; tan ratios 1 : 3 : 5 give pitch p and distance
D = 1.6 p (p 4.6 m -> D 7.5 m; p 7.5 m -> D 12.3 m). plan.json `wa_columns_mid` has **3** piers at 7.5 m pitch on u -3.0
(4.3 m from that camera -> they would sit at +-41 / +-69 deg). The pier tops also appear to stop at the mezz fascia band
(pitch ~12-13 deg) rather than run to the 7.0 ceiling. Neither the pier count/pitch nor the mezz-edge line can be fixed
from a 512 px panorama without one known distance, so I kept plan.json (3 piers on u -3.0, floor to 7.0). If WP/WM can be
re-read for more mid-house columns (e.g. 6 at ~4.6 m = the exterior granite pitch 4.64), regenerate `wa_columns_mid` and my
code follows (piers, balustrade splits and furniture all read it).
REQUEST r4-2 (FYI, food court position): the same panorama shows food counters with red signs straight down the yaw-0 aisle
at roughly 15-20 m from the old west wall; plan.json puts the stalls in the east wing. Only a note for the foodcourt / plan
owner; nothing of mine depends on it.
REQUEST r4-3 (lane A / other lanes, FYI): every shot logs page errors from other lanes' modules
(`[module campusNorth] TypeError: Cannot read properties of undefined (reading 'p')`, `[campusSouth] EXP TypeError ...`);
not Curry code.

### What changed in zone_addition.py (r4 / r4.1)
1. `G.Y('ceiling')` (now 3.9) was used once, for the bulkhead base: now `G.Y('L1_ceiling')` explicitly. Bulkhead
   u -0.3..0.3 from 3.9 to `wa_ceiling` 7.0, COL_ 3.9..7.0: this also **closes F1 on the old wall line** (mezzanine <-> Quad
   link NOT FOUND); the mezz north strip ends against it (walk test: stopped at u -0.65). All other WA heights already
   used `wa_low` / `wa_mid` / `floor1` / `wa_ceiling`. No removed stair ids were referenced (no crash on v4).
2. **`west_edge`** (new, mine since r4): 0.45 m step face (trim_white, faces +u, L1 0.15 -> wa_mid 0.6) along the whole
   edge, a dark nosing, and a frameless glass rail (12 mm glass, steel top rail at 0.6 + 1.07, posts at ~2.4 m) on the WA
   side (u 0.14..0.2), **open only at `gap_v` [38.6, 40.5]** (wa_quad_n); the old wa_quad_s gap is closed. COL_ u 0.1..0.3
   from y 0.0 to 1.77, so it also stops a player on the L1 side (the 0.45 face alone is a step-up). Read from
   `edge('west_edge')` (a/b, gap_v, h_from) only. NOTE for shell: `zone_shell.py` section 3 (r3 code, 18:48) still builds
   `G_west_step_*` / `G_west_rail_*` / `COL_G_west_rail_*` on u 0.3 from `upper` (now 4.3): with r4 that is a double rail
   and a glass panel at 4.3..5.37 in front of my bulkhead; shell should drop it (brief r4 gives the edge to addition).
3. Door (r4.1): the WA door lands directly on the bottom tier at 0.15. Interior door frame + push bars unchanged (bars at
   1.1). **1.5 m clear** inside the door (u -11.2..-9.7, v 26.4..28.8) for all furniture incl. chairs, plus a straight
   aisle on the door axis to the tier steps: white round `rt_b2` (u -7.35, v 27.2) dropped; nothing else moved. (An r4
   interim version keyed to `step_west_addition` was removed with the r4.1 plan.)
4. Middle-tier short tables: tops `M['accent_green']` (panorama: lime-green rectangular tables in the WA dining). Positions
   unchanged.
5. Unchanged (KEPT): tiers, mezzanine at 4.3 + balustrade, mullions, red piers, screen + podium (v 32.4), ceiling 7.0,
   end-face door pairs, other furniture.

### Numbers
Zone: 61 visible objects, ~12.7k tris (budget 18k), 55 COL_, 8 WALK_, 0 STAIR_. Full scratch build (all 7 zones):
85.7k tris, 20 materials, GLB 3.01 MB (other zones are mid-rework; my zone is smaller than in r3).
Zone build time 138 s on the shared, loaded machine (47 s in r2 when idle).

### Walk test (copy of the lead r4 test with WA routes, `.agent/curry-addition/walktest_r4.py` -> `walktest_r4.txt`,
full scratch .blend of 04:4x with every zone) - **18/18**
```
wa door -> bottom tier                 end ( -6.07, 27.60) y  0.15 OK
wa door -> bottom tier -> south lane   end ( -6.20, 18.05) y  0.15 OK
wa bottom -> tier steps -> mid         end ( -2.91, 23.00) y  0.60 OK
wa door -> bottom -> tier steps -> mid end ( -2.95, 30.51) y  0.60 OK
wa mid -> wa_quad_n -> L1              end (  2.94, 39.50) y  0.15 OK
L1 -> wa_quad_n -> wa mid              end ( -1.44, 39.50) y  0.60 OK
wa mid -> wa_stair -> mezz F1          end ( -1.80, 38.94) y  4.30 OK
mezz F1 -> wa_stair -> mid             end ( -1.80, 24.07) y  0.60 OK
full chain door -> mezz                end ( -6.00, 25.04) y  4.30 OK   (door, bottom tier, tier steps, aisle, wa_stair, mezz)
full chain door -> L1 via wa_quad_n    end (  2.93, 39.60) y  0.15 OK
mid tier east lane -> wa_quad_n        end (  2.93, 39.51) y  0.15 OK
mezz balustrade: end (-3.47,24.73) y 4.30 blocked OK
mezz south edge: end (-4.51,17.25) y 4.30 blocked OK
mezz strip -> old wall F1 closed: end (-0.65,39.50) y 4.30 blocked OK
west_edge rail WA->L1 v22: end (-0.25,22.00) y 0.60 blocked OK
west_edge rail WA->L1 v13 (old wa_quad_s): end (-0.25,12.20) y 0.60 blocked OK
west_edge rail L1->WA v30: end ( 0.65,30.00) y 0.15 blocked OK
west_edge rail L1->WA v36: end ( 0.65,36.00) y 0.15 blocked OK
```
The wa_stair foot (u -2.6..-1.0, v 28.8..29.0) is unobstructed (tables end at v 27.76, pier at v 25.5 / 33 on u -3.0).
The lead's `lead_walktest_r4.py` WA routes still start the door at the withdrawn 0.75 landing; with in_y 0.15 they match mine.

### Shots (`.agent/curry-addition/`, 960x540, scratch game built from my scratch full GLB with `build_scratch.mjs`; the
shared GLB was not touched)
- `r4_pano_compare.png`: u 1.3, v 28.8, L1, yaw -u, pitch 10, fov 100 = my reading of the panorama camera. Compare (raw,
  ref only): `research/raw/interiors/curry-student-center/compare-addition-pano.png` (pano yaw 180 above, model below).
  Matches: the mezz edge with glass balustrade across the frame, red piers under it, two-storey glass with plaza beyond,
  dining on the bottom tier, the near rail of west_edge. Differs: pier count/pitch and pier tops (REQUEST r4-1); in the
  model the F1 west-strip soffit (3.9, shell) covers the top of the frame, while the panorama sees the mezz rail and the WA
  ceiling up to ~35 deg: a camera under a 3.9 soffit 1 m east of u 0.3 could not see that, which is another hint that
  either the camera stands further west (in the WA double-height zone) or the pier line is further west than u -3.0.
- `r4_a2_photo.png` + compare (raw) `compare-addition-stair-r4.png` (P3 photo | model, the r3-accepted viewpoint, now from
  L1 0.15): piers with reveals, mezz rail across, glass stair rising right, west_edge rail + step face in the foreground.
- `r4_edge.png`: from L1 (u 3, v 31) toward the north end: step face, glass rail, the open `wa_quad_n` gap with its
  handrails at v 38.6-40.5.
- `r4_door_aisle.png`: from the bottom tier (u -5.5, v 27.6) toward the WA door: clear aisle, door frame + bars, 2-tops kept
  off the 1.5 m zone, podium/screen north of the door.
- `r4_mezz_west.png`: mezzanine (feet 4.3) looking -u: tables, mullions on the module, exterior columns, no z-fighting.

---
**LEAD REVIEW r3: ACCEPT -> see review-addition.md (r3 section)**

**LEAD REVIEW r2: FIX LIST -> see review-addition.md**

## LEAD → addition (2026-12-18, please keep this block at the top and reply below it)
Lane A removed the internal colliders (u = 0 main|West Addition, u = 4.8 / v = 49 main|canopy block): Curry is now ONE
walk-through interior. plan.json was regenerated: new `edge('west_edge')` (open tier edge on u 0.3 with gaps), new stairs
`wa_quad_s`, `wa_quad_n`, `wa_mid` poly now reaches u 0.3. Briefs updated (zone-common 'Engine facts', zone-shell §5,
zone-addition §3, zone-circulation §5b). The exterior brick on those lines is still rendered (requests.md #10); ignore it.
Write questions above your own notes with a line 'REQUEST:'; write 'READY FOR REVIEW' when done.

### LEAD → addition (from circulation)
1. **Fix:** `COL_WA_oldwall` and `COL_WA_glass_*` run the full u -0.3..0.3 line and block `wa_quad_s` (v 11.2..13.2) and
   `wa_quad_n` (v 38.2..40.5). Cut gaps at `edge('west_edge').gap_v` (full height 0..4.2 at least).
2. `WALK_WA_mezz_strip` (4.3) reaches u 0.3; end it at the mezz poly edge (u -0.3) so heightAt over `wa_quad_n` is not 4.3.
Global: GLB was 4.45 MB (budget < 3 MB) and your zone took 269 s to build: join per material; target < 30 s.


REQUEST 1 (screen position): the brief puts the big screen at u ~-10.4, centred v 28.8, bottom 1.4, but the gameplay door is
at v 27.6 (leaf v 26.4..28.8) and its in-point is 1.2 m inside (u -10.3): the screen would hang right over the in-point.
I moved the screen 1.6 m north of the door leaf: centred v 32.4 (v 30.4..34.4), u -10.7, bottom 1.4 / top 3.7, with the
3-riser podium in front of it. If you prefer the brief's position, say so (one constant, `sc_v`).
REQUEST 2 (compare viewpoint): reading the photo, the camera looks roughly -u (WNW), not +v: the mezz edge (u -3.0) runs
across the frame, the glass stair rises to the RIGHT (+v), the big near-left red pier is the Quad-strip pier at u 1.24,
v 24.99 with its top at the main ceiling + slot diffuser, and the window wall with trees under the stair is the west glass.
I render both the brief's viewpoint and my estimate (u ~1.5, v ~27, feet 1.05, yaw ~100); please confirm which to keep.
REQUEST 3 (lane A, FYI): the exterior main-block brick on u = 0 is still rendered (requests.md #10), visible from the
middle tier below the bulkhead.

# West Addition (zone `addition`, prefix WA_) - specialist notes

Status: **READY FOR REVIEW (r3)**. Fix list r2 applied:
1. Middle tier: 3 short tables (1.2 x 0.76, chairs on the v sides only) at u -1.4..-0.2, v 20.35 / 23.65 / 26.95.
   Aisle collider-to-collider from pier (u -2.58) to table (u -1.40) = 1.18 m, v 17..29; last chairs end at v 27.76,
   so 1.24 m is clear in front of the stair foot (v 29.0). Zone 12.9k tris.
2. Lead walk test (copy with the straight route added: `.agent/curry-student-center-addition/walktest_r3.py`,
   output `walktest_r3.txt`) on the full r3 .blend:
   - `wa mid -> wa_stair (straight aisle)  (-2.9,23.3)->(-1.8,23.3)->(-1.8,28.6)->(-1.8,39.0)`: end (-1.80, 38.94) y 4.30 OK
   - wa in -> mid tier OK; wa_quad_s / wa_quad_n OK; mezz balustrade blocked at u -3.47 OK.
   - The old detour `wa mid -> wa_stair -> mezz` (lane at u -0.2) now FAILS by design: the tables close that lane.
     Also `west_edge rail (no gap)` now stops at u -1.75 on a table before it reaches the rail, so it still passes but no
     longer tests the rail; please move that probe to a v between tables (e.g. 22.0 or 25.3).
   - Re-shot `a2_photo.png` (the compare view).

Status: **READY FOR REVIEW** (r2: old brick wall replaced by the bulkhead; LEAD fixes 1 + 2 done: no COL on the u = 0
line below 4.2 any more, so wa_quad_s / wa_quad_n are open; `WALK_WA_mezz_strip` ends at u -0.3).
REQUEST 4 (lane A, FYI): from outside (shot c) the exterior curtain glass is opaque, so the interior doesn't read through it
and the mullion alignment can't be seen from outside. The positions use the exterior module's arithmetic.

File: `assets/blender/interiors/curry-student-center/zone_addition.py`. Everything read from plan.json (rooms wa_low,
wa_mid, wa_mezz, shell.addition_outline, edge west_edge, stairs wa_tier_steps / wa_stair, door west_addition,
furniture wa_columns_mid). Level heights via G.Y.

## Built
1. **Floors**: bottom tier carpet slab 0..0.15 (wa_low rect up to the tier steps), middle tier carpet 0..0.6 (wa_mid poly,
   cut at the top of the tier steps u -3.3, reaches u 0.3 = west_edge). WALK_: `WA_low` (u -11.2..-3.9, 0.15),
   `WA_mid_n` (u -3.3..0.3, v 16.9..40.7, 0.6), `WA_mid_s` (u -4.1..0.3, v 10.9..16.9, 0.6). Tier-step rect left free.
2. **Glass walls (inside)**: dark_metal mullions 0.05 x 0.12 at 0.25..0.37 m inside the outline, positions computed with
   the exterior's glassWall() arithmetic per edge (s0 0.1, n = round((s1-s0)/1.2); iPs2 ends 0.4 short) so they sit
   on the exterior module lines, both storeys (floor..3.6 and 4.3..6.8). Sill trims (split at the tier change on the
   north face), white head bulkhead 6.8..7.0, slab band: under the mezzanine a dropped soffit 3.6..4.0 (0.25..0.6 inside),
   on the double-height south return a 3.6..4.3 spandrel with a sill. No second glass plane. COL_ 0.1..0.3 inside the
   outline on every glass edge, with the door gap (v 26.3..28.9) + a head COL above 2.85.
   Doors: interior frame (dark_metal jambs/head/centre stile) + steel push bars at the gameplay door (west face v 27.6);
   closed glass door pairs (frame + glass leaves + bars) on the two END faces at u -8.4 (v 41 and v 16.6) as WP shows.
3. **Open east side** (brief r2-changed): bulkhead u -0.3..0.3 from the main ceiling 4.2 to 7.0 (wall_paint, ceiling
   soffit, white edge), COL_ only from 4.2 up (mezz level). No brick wall.
4. **Mezzanine**: slab 4.0..4.28 (ceiling) + carpet 4.28..4.3 on the wa_mezz poly; WALK_ main (u -11.2..-3.0) + north
   strip (u -3.0..-0.3, v 38.4..40.7). Edge fascia (trim_white, 3.8..4.34) and frameless glass balustrade (glass 12 mm +
   steel top rail at 1.07 m + steel posts at ~2.4 m) with COL_ on: u -3.0 (v 16.9..38.4, split at the 3 piers),
   v 38.4 (u -3.0..-2.6 and -1.0..-0.3, open where the stair lands), and the short open south edge v 16.9 u -4.2..-3.0
   (not in the brief: the mezz poly's south edge east of the glass re-entrant corner looks down on the middle tier's
   south return, so it needs a rail too).
   Furniture: 8 long tables (2.4 x 0.76, wood, along u as in WM, 8 chairs each) + 4 high round tables with 3 stools along
   the balustrade = 12 tables. Projection screen on the south end (u -9..-6, 5.1..6.8) + ceiling projector.
5. **Ceiling** 7.0 over the whole addition (inset outline prism), round downlights (2.4 m grid over the mezz, 2 rows over
   the double-height strip), linear slot diffusers (2 along the double-height strip, 1 on each level parallel to the
   edge); soffit 4.0 under the mezz with its own downlight grid + slot.
6. **Piers**: the 3 `wa_columns_mid` as 0.85 m red piers floor (0.15) to 7.0 with white horizontal reveals (2.0, 3.4, 5.7)
   and white corner reveals, COL_ full height.
7. **Front**: screen (M screen, 4.0 x 2.3, bottom 1.4) with a frame + 2 hanger rods, COL_ (see REQUEST 1); 3-riser podium
   (wood, platform 0.45 above the bottom tier, 2 treads, all WALK_) + lectern (COL_).
   Bottom tier: 7 red-top rounds by the tier edge, 6 white-top rounds in the middle row (WP existing set-up rows),
   3 white 2-tops along the west glass (the rest of WP's window row is taken by the door zone / podium / lounges),
   2 lounge clusters (4 armchairs with red backs + low table) near the ends. Middle tier: 2 red rounds on the south
   return + 5 long tables (1.5 x 0.76, white, along u, 4 chairs). Linked duplicates for every repeated set; COL_ per table.

## Numbers
- Zone alone: ~13.3k visible tris (budget 18k), 12 materials used (all from M), ~60 visible objects (joined per material
  per section + linked duplicate sets), 57 COL_, 8 WALK_, 0 STAIR_.

### LEAD (global, export)
The main script now joins single-user visible objects into one mesh at export and turns helpers into unit cubes (see zone-common "Export compaction"). Full GLB 2.61 MB (< 3 MB). Keep repeated furniture as linked duplicates; ask before adding > 5k tris.
- Full main-script run (r2): addition 126 objects, 47 s (all zones: 79.6k tris, 19 materials, GLB 2.60 MB). Build OK,
  no page errors. Most of the 47 s is bpy.ops primitive_cube_add in a full scene; the joins only deselect what's selected now.

## Shots (`.agent/curry-student-center-addition/`, 960x540)
- `a_stair.png`: brief viewpoint (u -1.5, v 18, eye 2.3, yaw 25): mezz edge with glass rail, 3 red piers, glass stair at
  the far end, tables, screen + podium on the left. Exterior brick on u = 0 fills the right side (REQUEST 3).
- `a2_photo.png`: my estimate of the photo viewpoint (u 1.5, v 27, eye 2.75, yaw 100, pitch 10): red piers, mezz
  balustrade across the frame, stair rising to the right, west glass + plaza beyond, red/white round tables. Matches the
  photo's layout; differences: real piers look wider (~1.1 m vs 0.85), the photo's fascia is grey steel, carpet darker.
- `b_mezz_west.png`: mezzanine looking -u: long tables, mullions on the 1.2 m module, exterior granite columns outside,
  no z-fighting.
- `c_ext_door.png`: exterior at the door; glass opaque (REQUEST 4).
- Compare (NEU photo, raw only): `research/raw/interiors/curry-student-center/compare-addition-stair.png`
  (photo | a2_photo | a_stair).

## Walk test (by construction + helper check)
In-point (u -10.3, v 27.6) is on `WALK_WA_low` 0.15, clear of furniture and the screen; bottom tier -> tier steps
(circulation, 0.15 -> 0.6) -> `WALK_WA_mid_*` 0.6 -> `wa_stair` (v 29 -> 38.4) -> `WALK_WA_mezz_strip`/main 4.3. The
balustrade COL (4.3..5.47) runs along every open mezz edge; piers COL full height. Middle tier -> Quad strip via
wa_quad_s / wa_quad_n (no COL on that line below 4.2).
