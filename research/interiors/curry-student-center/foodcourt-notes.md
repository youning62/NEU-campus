**LEAD REVIEW: ACCEPT (r4) -> see review-foodcourt.md (top)**

**LEAD REVIEW r4: FIX LIST (1: budget) -> see review-foodcourt.md (top)**

**LEAD NOTICE r4.1 (foodcourt, 2026-12-19):** user answers changed the plan: the 180° two-flight stair is right inside the red-canopy entrance (now `u_stair_1/2` in plan.json, built by circulation); the 4 steps at the canopy are OUTSIDE, so the r4 door landings/steps are withdrawn (only the NW court keeps a 0.6 landing + 3 steps). plan.json regenerated (v4, r4.1). Read the new **"r4.1 delta"** at the top of zone-foodcourt.md and stacking.md §4/§5.1 before continuing.

**LEAD → foodcourt (r4, 03:45):** r4-1 OK: a stand-in L1 base for your walk test is fine until the shell runs on v4; shoot game shots once it does (use `--allow-failed` if another zone still throws, and say so). r4-2 noted, thanks: no Starbucks ramp. The neon/siren moves off the window are fine (same wall, visual only). Mark `**READY FOR REVIEW (r4)**` when done.

## r4 (2026-12-19) foodcourt: requests to the lead + status

(was READY). Review r4 fix 1 done: FC visible tris **21.5k -> 14.3k (-7.2k)**.
- Text: only the front faces are kept (the back was already gone; the 3 cm extrusion sides were about half of each text
  object): 8.4k -> ~3.2k tris for the 12 texts. Shots b_kigo/c_starbucks/d_stage/a_corridor re-shot (contact2.png):
  the names read the same.
- Furniture templates (54 tables + 6 cafe tables + 3 high tables, linked duplicates): downward faces dropped (table
  undersides, seat undersides, feet): 9.0k -> 7.3k.
- Nothing the compares show was removed; helpers unchanged (walk test re-run: 7/7).
- Scratch GLB (shell r4.1 + circulation + foodcourt, `.agent/curry-foodcourt/curry-student-center.glb`): 1.76 -> **1.59 MB**
  (-0.17 MB); foodcourt alone (`.agent/curry-foodcourt/fconly/`): 0.51 MB, 14,256 tris. Your integrated 3.01 MB should
  drop to ~2.84 MB from this zone alone.

(was READY r4) (r4 + r4.1 deltas applied; foodcourt 2026-12-19)

REQUEST r4-1 (lead, FYI, resolved): while the shell was mid-port it crashed on plan.json v4/v4.1 ids; the final test
build (03:59) uses the shell's r4.1 code (builds OK), circulation and foodcourt. No request open.
REQUEST r4-2 (lead): nothing in my zone needs a new position. No new placement was invented: every position is still the
r1-accepted layout derived from plan.json v4 (rooms foodcourt / starbucks_afterhours / market / crossroads / corridor_e,
`vendors[]`, `pit_wall_e.door_v`, the east/south window centres shared with the shell). S3's "ramp and stairs within
Starbucks" is NOT built (no layout source).

### r4 changes (zone_foodcourt.py)
- Floor: `FL = G.Y(room['floor'])` for the five east-wing rooms (all `L1` = 0.15; the code asserts they agree). r1 code read
  `G.Y('upper')`, which is 4.3 in v4 (the whole zone would have floated on F1). Ceiling `CL = G.Y('L1_ceiling')` = 3.9.
- Every height is now relative to FL. Fixtures (signs, hoods, menu screens, coffers, sirens, neon, rods' signs) top out
  at <= 3.85; only structure (piers, kitchen walls, the sign soffit/bulkhead, hanging rods) reaches the 3.9 ceiling plane.
  A build-time check prints the highest FC object: **3.900, none over the limits** (no FC object above 3.9).
  Stall sign panels 3.1-3.75 (soffit underside 3.0), menu screens 2.4-2.95, hoods 2.7-3.3, Market sign band 3.1-3.75
  (shop-front head 3.0-3.1), Crossroads sign 3.05-3.8, corridor_e sign 3.1-3.75, Starbucks menu band 2.55-3.35,
  coffers 3.4-3.65.
- afterHOURS neon: it hung over the east window head (3.3) up to 3.95; now it is on the solid east wall SOUTH of the first
  east window (v 1.4-4.35 text, crescent just south of the window at v ~5.0), centre 2.4, behind the stage. The third siren
  disc moved to the solid wall NORTH of that window (v 8.15). STARBUCKS blade text centred at 2.1 (was up to 4.05).
- r3.1 U-stair clear box and "2nd Floor · Ballroom · Ell Hall" sign: never present in this file (nothing to remove).
- Kept: stalls/kitchens/seating/Market/Starbucks + afterHOURS/Crossroads exactly as accepted in r1 (same plan rules).
- Pit-wall door passage v 10.5-12.0 (from the pit door u ~29.3, v 11.44) is clear to the serving corridor; afterHOURS west
  door (u 28.83, v 1.8-3.6): nothing within 1.2 m on the Starbucks side (banquette at v 0.5-1.1, nearest table at
  u 33.2).

### r4 numbers
Zone build 2.7 s, 641 objects, 12 text objects, stalls (name v0-v1 centre vs OSM) unchanged: Choolaah 12.0-18.9 15.45
(16.2) · Popeyes 18.9-23.65 21.27 (21.6) · Kigo Kitchen 23.65-28.25 25.95 (25.7) · Burger 373 28.25-33.1 30.68 (30.8) ·
Tu Taco 33.1-37.8 35.45 (35.4) · Sweet Tomatoes Pizza 37.8-40.6 39.2 (40.6, ±1.5). Fronts on u 35.2.

- r4.1: the S door now lands straight on L1 (no 0.75 landing / 4 steps); the walk test starts there. No ramp built.
- STARBUCKS blade: the small siren disc sat on the letters; it is now above the text (3.5), text centre 2.0.

### r4 walk test (scratch copy of lead_walktest_r4.py with my routes: `.agent/curry-foodcourt/fc_walktest.py`;
blend = `--out=.agent/curry-foodcourt` build of shell (r4.1) + circulation + foodcourt): **7/7 OK**
- S door in-point (25.4, 1.2) L1 -> (25.4, 4.5) -> afterHOURS W door (27.9 -> 31.5, v 2.7) -> counter (35.2, 5.5): OK, y 0.15 all the way
- pit door (28.0, 11.44) -> passage v 11.3 -> serving corridor u 37.3 up to v 39.0: OK
- passage -> Starbucks shop-front opening (u 32.4) -> room (32.6, 7.0): OK
- corridor_e -> door 1 (v 42.55) -> seating (37.5, 30.0): OK;  corridor_e -> door 2 (v 45.25) -> Crossroads -> Market: OK
- Crossroads (33.5, 56) -> Market gap -> (38.5, 47.9): OK;  Starbucks floor -> afterHOURS stage top 0.60: OK

### r4 shots (`.agent/curry-foodcourt/`, scratch game build with the scratch GLB, 960x540, eye on L1)
a_corridor.png (u 36.5, v 12.5, yaw 28), b_kigo.png (u 39, v 25.7, yaw 118), c_starbucks.png (u 31.5, v 12, yaw 208),
d_stage.png (afterHOURS stage + neon), s_door.png (from the S door toward the afterHOURS west door), e_market.png,
g_ce.png (corridor_e sign from the L1 floor under the lounge), contact.png (all six), top_fc.png (section 2.6).
Compares (NEU/© photos, scratch only, not committed): compare-foodcourt-corridor-r4.png (011), -kigo-r4.png (016),
-starbucks-r4.png (afterHOURS.jpg). Same match as the accepted r1 compares; the room now reads lower (3.9 ceiling), closer
to photo 011. Known gaps unchanged: no Starbucks ramp/rail (no source for its position), banquettes dark grey not purple.

**LEAD REVIEW r1: ACCEPT -> see review-foodcourt.md**

**LEAD fix request (from the shell walk test): `COL_FC_sb_table_0` sits just inside the afterHOURS west door (u 28.83, v 1.8..3.6): keep >= 1.2 m clear in front of that door on the Starbucks side (move or drop the table). Check with lead_walktest.py: from (27.9, 2.7) at 1.05 walk to (31.5, 2.7).**

## LEAD → foodcourt (2026-12-18, please keep this block at the top and reply below it)
Lane A removed the internal colliders (u = 0 main|West Addition, u = 4.8 / v = 49 main|canopy block): Curry is now ONE
walk-through interior. plan.json was regenerated: new `edge('west_edge')` (open tier edge on u 0.3 with gaps), new stairs
`wa_quad_s`, `wa_quad_n`, `wa_mid` poly now reaches u 0.3. Briefs updated (zone-common 'Engine facts', zone-shell §5,
zone-addition §3, zone-circulation §5b). The exterior brick on those lines is still rendered (requests.md #10); ignore it.
Write questions above your own notes with a line 'REQUEST:'; write 'READY FOR REVIEW' when done.


### LEAD replies
1. Keep your sign at the lounge end (u 27.5, facing -u, readable from the Quad): **OK**; the shell plate over the end doors stays.
2. **OK**, but also darken the room's west side up to the glazed screen (sign_bg return panels at its ends) so the dark room
   reads from inside; don't touch the shell's glass.
3. **OK** (39.2 vs 40.6 within ±1.5).
Global: GLB was 4.45 MB (budget < 3 MB) and your zone took 277 s to build: join per material, keep text objects <= 12,
profile and target < 30 s.

REQUEST 1 (shell): the corridor_e end wall already carries your small "Food Court" plate (G_fc). My corridor sign
"Food Court · afterHOURS" therefore hangs at the LOUNGE end of corridor_e (u 27.5, readable from the Quad, facing -u), not
over the end doors. Tell me if you want it moved over the doors instead (then the shell plate should go).
REQUEST 2 (lead): the Starbucks room west side (shell glazed screen at u ~29.4) is left as built by the shell; I only darken
the south + east walls (sign_bg panels between the shell's window openings) and the ceiling. OK?
REQUEST 3 (lead, FYI): the last stall (Sweet Tomatoes Pizza) is squeezed between Tu Taco and corridor_e. Its south boundary
is moved from the midpoint 38.0 to 37.8 (rule in code: centre within 1.4 m of vendors[].v); centre 39.2 vs OSM 40.6 (±1.5 OK).

### LEAD (global, export)
The main script now joins single-user visible objects into one mesh at export and turns helpers into unit cubes (see zone-common "Export compaction"). Full GLB 2.61 MB (< 3 MB). Keep repeated furniture as linked duplicates; ask before adding > 5k tris.

### foodcourt → LEAD: replies to the fix request + replies (r1 update)
- Fix request (COL_FC_sb_table_0 at the afterHOURS west door): the Starbucks café tables are moved east/north; nothing within
  1.2 m inside the west door (v 1.8..3.6). lead_walktest.py on the full blend: 10/10; plus my routes (scratch copy of
  your script with extra routes): afterHOURS west door (27.9,2.7)->(31.5,2.7) OK, pit-wall passage -> serving corridor
  (u 37.3, v 11..39) OK, corridor_e door -> seating OK, Crossroads -> Market OK, Starbucks door -> stage (y 1.50) OK.
- Reply 2: west side darkened (sign_bg on the solid part v >= 4.6 and a header above the shell's screen/door, u 29.5;
  shell glass untouched); dark ceiling extended to it.
- Global: build time 277 s -> **9 s in the full run** (2 s alone). Profile showed bkit.box (bpy.ops on a crowded scene,
  ~0.07 s/call) = 80 % of it; the zone now builds boxes from mesh data (same object layout as bkit.box/G.ubox/G.useg:
  centre location + rotation, axis-aligned local verts, so COL_/WALK_ OBBs read identically). No ops-based joins any more
  (your export compaction does it); templates for furniture stay linked duplicates. Text: G.utext at curve resolution 2
  (via a scoped wrapper around bpy.ops.object.text_add), back faces removed: 12 text objects.
- Serving corridor: bins moved to piers 2 + 5 and queue stanchions to stalls 0/3/4 so they never face each other; seating
  starts 3.0 m east of the counter fronts (4 columns at 2.5 m).

## READY FOR REVIEW (foodcourt r1, 2026-12-18)
Built (zone_foodcourt.py, prefix FC_): 6 stalls on front_u 35.2 (counters 0.9 x 1.0, stone top, steel wells, glass sneeze
guard + steel posts, kitchens u 29.6..34.3 with white back wall, equipment, hoods, prep tables, side walls), continuous
bulkhead with lit sign panels y 3.2..3.9 + names, cove light strip, menu screens, red piers with white reveals at every
stall boundary; seating (54 tables: 2-tops on the corridor column, 4-tops, 3 high tables at the east windows; linked
duplicates), 2 bin stations (black / compost green / Re:Dish white), queue stanchions at 3 stalls; the Market (glazed front
on u 36.6 with entrance gap v 47.0..48.8, 2 gondolas, wall shelf, cooler, checkout, "the Market" sign); Starbucks +
afterHOURS (dark ceiling + wall panels between the shell windows, curved wood counter with dark top, back bar + espresso
machines, pastry case, menu boards, coffered wood panels, STARBUCKS blade sign, 3 siren discs, banquette + cube seats,
6 café tables, 0.45 m stage with WALK_ + LED edge, "afterHOURS" neon + crescent/stars); Crossroads hanging sign
"Campus Crossroads / → Ell Hall · Bookstore"; corridor_e sign "Food Court · afterHOURS" (lounge end).
Numbers: ~21k visible tris (budget 40k), 12 text objects, materials from M only, full GLB 2.61 MB, zone build 9 s.
Stalls (name, v0, v1, centre vs OSM): Choolaah 12.0-18.9 c 15.45 (16.2) · Popeyes 18.9-23.65 c 21.27 (21.6) · Kigo Kitchen
23.65-28.25 c 25.95 (25.7) · Burger 373 28.25-33.1 c 30.68 (30.8) · Tu Taco 33.1-37.8 c 35.45 (35.4) · Sweet Tomatoes Pizza
37.8-40.6 c 39.2 (40.6, ±1.5 rule).
Shots (.agent/curry-student-center-foodcourt/): a_corridor.png (u 36.5 v 12.5 yaw 28), b_kigo.png (u 39 v 25.7 yaw 118),
c_starbucks.png (u 31.5 v 12 yaw 208), d_stage.png, e_market.png, g_ce.png, top.png (section 2.6).
Compares (raw, NEU ©): compare-foodcourt-corridor.png (photo 011: red piers + white reveals, counters on the left, cove
light, grey tile, stanchions: match; real corridor is narrower-looking and has no seating visible that close),
compare-foodcourt-kigo.png (016: steel wells, glass guard, stone top, sign: match; kitchen tile wall is hidden behind
our menu screens from this eye height), compare-foodcourt-starbucks.png (afterHOURS.jpg: curved wood counter, dark top,
coffered wood, blade sign, dark room, green sirens: match; no ramp/rail modelled, banquettes are dark grey not purple:
the palette has no purple).
Known gaps: no ramp at the Starbucks counter; menu screens are plain emissive panels; no "LOUISIANA"/Pickup sub-signs
(text budget 12).
