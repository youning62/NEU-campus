**LEAD REVIEW r4: ACCEPT -> see review-atrium.md (top)**

(was READY r4) fix list 1-2 applied (shots + compares + sections, see "## r4" below).
Reply to LEAD NOTE (shell r4.1-6): my F1 fascias already stand 0.03 m inside the void (void-side face at offset -0.03), so
no coplanar face with shell's slab edge; I also dropped their bottom to 3.88 (was 3.90, coplanar with the slab underside).

**LEAD NOTE (from shell r4.1-6):** shell's F1 slab edge faces run exactly on the void lines u 11.64 / v 10.66 / v 38.98 (y 3.9-4.3). Put your white fascia on the void side (offset ≥ 0.01) or replace that face, so there is no z-fighting.

**LEAD → atrium (r4 answers, 04:00):**
- r4-1 **Accepted as provisional**: the low east part with a red-panel coffered ceiling at `F1_ceiling` 8.1 east of the
  middle `columns_sq` row (u ≈ 21.1), split by the deep beam. Both edges are plan items and your height check (6.7-8.9) brackets
  8.1. The camera-position conflict is real (QP bleachers u 12.5-16.3 vs your ~u 20-21); I log it in stacking.md as
  pano-derived, visual only. Keep `uc` a single constant. In the compare, show the beam at the zenith and the coffer field
  edge. If the yaw-0 view does not match after that, try u 11.2 and report which fits.
- r4-2 **The F1 west edge is the void rect line u 11.64.** Your glass balustrade stays on the slab edge. Quad moves its counter
  rail onto the slab behind your glass (told in quad-notes). Shell does not extend the slab.
- r4-3 Noted: no curved edge (not in plan.json).
- r4-4 Fixed: `topdown.py` now handles `rects` rooms; use the shared copy.

**LEAD NOTICE r4.1 (atrium, 2026-12-19):** user answers changed the plan: the 180° two-flight stair is right inside the red-canopy entrance (now `u_stair_1/2` in plan.json, built by circulation); the 4 steps at the canopy are OUTSIDE, so the r4 door landings/steps are withdrawn (only the NW court keeps a 0.6 landing + 3 steps). plan.json regenerated (v4, r4.1). Read the new **"r4.1 delta"** at the top of zone-atrium.md and stacking.md §4/§5.1 before continuing.

**LEAD REVIEW r4: FIX LIST (2) -> see review-atrium.md (r4 section)**

## r4 (2026-12-19) — requests to the lead first, then what changed

### REQUESTS / questions (r4)
REQUEST r4-1 (**main one, please confirm**): **where the red-panel coffered ceiling sits.** Reading of the Curry-Atrium
panorama (strip view yaw -180..180, pitch -15..45, `research/raw/.../yv360/views/atr_strip.png`): over about 110 deg of the
view (pano yaw -15..+90) the space is only ONE storey above the F1 gallery: L1 seating, the F1 gallery with glass rail and a
back wall with dark windows, then directly a white coffered ceiling with red panels framed by red lines. Over the other
~250 deg (yaw 100..180..-40) the void rises past 2 balcony rings to the white skylit coffer grid. A deep beam crosses the
zenith between the two parts, carried by the big white columns next to the camera. I put that division on the **middle
row of `columns_sq` (u = mean 21.1)**: WEST of it the high part (rings + skylight); EAST of it (u 21.6 .. 29.38) the low
part, ceiling at **`F1_ceiling` 8.1** (plan level, i.e. the underside of NEU Floor 2). No position is invented: both
edges are plan items (column row, void east edge + the brief's 0.3 ledge) and the height is a plan level.
Height check (method, error): in the strip, F1 slab underside (3.9) at pitch ~+1 deg and gallery rail top (4.3 + 1.1)
at ~+10.7 deg on the far gallery give a horizontal distance d ~ 8.7 m and camera height ~3.75 m; the far edge of the
coffer field at ~+18.6 deg then sits at 6.7 (if above the rail line) .. 7.7 m (above a wall ~3 m behind it). Pixel error at
512 px (0.7 deg/px) gives +-1.2 m -> 6.7-8.9 m: consistent with 8.1, so I used the plan level. d ~ 8.7 m to the east edge
(u 29.08) also puts the camera near u ~20-21, i.e. right under the middle column row, which is why the beam is overhead.
**Conflict to check:** the panorama is said to be taken on the bleacher island (QP bleachers u 12.5-16.3); my distance
reading puts the camera ~5 m further east, and the glass stair's foot/top yaws (-105 / -135) only fit loosely either way.
If you place the camera differently, the division line may move to the west column row (u 11.2) instead; it is one
constant (`uc`) in the zone file. Without the lead's confirmation the low ceiling is the least-sourced item of the zone.
REQUEST r4-2: `edge('pit_rail')` (quad's F1 west counter rail) runs at u 12.04-12.30, i.e. 0.4-0.66 m INSIDE the void
rect, while the brief and `f1_plate` end the F1 slab at u 11.64. My glass balustrade stands on the slab edge (u 11.54);
quad's counter rail would float over the void unless shell extends the slab to pit_rail. Which line is the west edge?
REQUEST r4-3: the panorama shows a CURVED glass gallery edge near the top of the glass stair (pano yaw -180..-120); plan.json
has only straight void edges, so it is not built. FYI.
REQUEST r4-4 (tooling): `topdown.py` crashes on plan.json v4 (`f1_plate` / `ground_under_f1` have `rects`, no `rect`/`poly`,
KeyError line 61). I used a patched copy in my scratch (`.agent/curry-atrium/topdown_patched.py`, skips such rooms).

### What changed (r4), zone_atrium.py rewritten
- **F1 gallery at 4.3** (user 2nd floor, walkable): white fascia 3.9-4.31 on W/S/N, frameless glass balustrade 1.1 m + stainless
  top rail 0.1 m back from the edge, steel posts ~2.4 m, **COL_ on every rail span** (`COL_A_g1_rail_*`). Gaps: west at the
  elevator bridge `elev_bridge_f1` v 13.6-15.6 (circulation), west where the west-row white columns stand in the rail line,
  north at the curved-stair arrival u 18.35-21.52 (circulation closes its sides).
- **East face (u 29.08)**: fascia 3.9-4.31, 0.3 ledge (slab + carpet) at 4.3, glass rail + COL_, closed wall at u 29.38 from 4.3
  to 8.4 with dark-glazed openings (panorama: dark windows behind the east gallery). No walkable.
- **Low east part**: white coffered ceiling (plate 8.1-8.4, ribs 0.32 deep on a ~1.5 m grid), red panels in every coffer
  except the outer ring, red frame line round the field; deep white beam (7.2-8.45) on the middle column row with a red
  reveal; the high part's east face (white wall) above the beam up to the skylight.
- **Rings at NEU Floor 2 (8.5) and Floor 3 (12.5)**, visual only, around the high part only (W full, S/N from u0 to the
  column row): slab (f2 slab starts 8.18, above the shell's 8.1 ceiling), carpet, white fascia, glass rail + posts, back walls
  with glazed rooms/doors, rear rooms, downlights, red soffit band under the top ring. **f4 ring deleted. Ballroom wall
  deleted** (positions NOT FOUND). No elevator bridges above F1 (stops NOT FOUND).
- **Skylight** over the high part: the panorama shows a fine WHITE coffer grid, not dark mullions: white ribs 0.45 deep on
  a 1.2 m grid, glass, the daylight panel (r1 OK) above, white edge beams; trusses removed (not in the panorama).
- **White columns**: the 8 `columns_sq` points in the void (+1 m) from L1 0.15 up to the skylight ribs, red rings under the
  F1/f2/f3 fascias, COL_ at L1 (3 m) and an extra COL_ at F1 (4.3-7.3) where the column stands in the F1 plate (west row,
  N column). Ring columns (11.31, 40.06) white from f2 up; the 4 columns east of the row (u 22.6-28) are dropped (they are
  under the low ceiling: shell piers).
- Elevator tower glazing from f2 8.5 (top of circulation's shaft, `G.Y('f2')`) to 15.5. Sculpture kept, in the high part.
- Budget: atrium alone **7.4k tris** (was 8.9k), 9 materials, 21 COL_, 0 WALK_/STAIR_. Atrium-only build 13 s.

### Shots / compares (r4)
**r4 fix list (review-atrium.md r4, 2 items): DONE.** Full shared export to MY scratch (all 7 zones built, none failed:
85.7k tris, 20 materials, GLB 3.01 MB), game bundle built from it with a scratch esbuild that swaps in the scratch GLB
(`.agent/curry-atrium/build_scratch.mjs`, shared GLB/glb.js untouched). Shots 960x540 under `.agent/curry-atrium/`, no
page errors (only the known lane-A sign-atlas warnings).
- Bleacher top (u 14.4, v 30.0, feet 1.75), fov 100, plan yaw 0 / -110 / 180 / +90 (game 298.2 / 48.2 / 118.2 / 208.2),
  pitch 10 and 35: `r4_<yaw>_<pitch>.png`. Compares (game top, panorama bottom, same yaw/pitch/fov):
  `research/raw/interiors/curry-student-center/compare-atrium-r4-{0,-110,180,90}-{10,35}.png`.
  * yaw 0: game shows the low red-panel coffered field beyond the beam + column row, F1 gallery + dark-glazed east wall
    under it; the panorama shows the same elements but much closer (the field fills the view, beam at the zenith).
    From the bleacher top the field is ~7 m away, so it reads smaller. Extra compare from u 20.3, v 30, y 3.6 (my estimate
    of the pano camera): `compare-atrium-r4-0-camU20.png`: beam + column on the left running away, coffer field with red
    squares + red frame, glazed gallery below: **matches**. **u 11.2 does not fit**: it would put the low ceiling WEST of
    the bleachers (pano yaw 180), where the panorama shows the 3-level high part with rings. So `uc` stays on the middle row.
  * yaw 180 / +90 / -110: F1 gallery + 2 rings with glass rails, white columns with red rings, red band at the top ring,
    white skylight grid at pitch 35: match in kind. Differences: the panorama's curved gallery edge near the stair (r4-3,
    not in plan.json); the glass stair in the pano is much closer (camera position conflict); panorama ring soffits are
    brighter (engine light).
- F1 gallery shot (u 9.5, v 25, y 4.3 looking +u): `r4_gallery.png`: quad's counter stools, my glass rail + top rail on the
  slab edge, west-row column standing in the rail line (rail gap round it), rings above, sculpture.
- Pit up-shot (u 19, v 22, L1, pitch 60): `r4_up.png`: white coffer skylight over the high part, red-panel coffer field
  east of the beam, rings closing at the corners, elevator tower.
- Sections with the shared (fixed) topdown.py on the full scratch .blend: `.agent/curry-atrium/full_sec6.png`,
  `full_sec10.png` (pair: `full_sec_pair.png`). y 6: F1 plate round the void only, void open; y 10: rings only round the
  high part (W full, S/N up to the column row), low ceiling (light) east of `uc`, nothing of mine at F1 over the
  curved-stair arrival or the elevator bridge (the f2 ring slab 8.18-8.5 is above them, like over all of F1).
- r1.1 tweak: low coffer grid 1.5 -> 1.2 m with a 0.6 m red square centred in each (panorama). Atrium now **7.4k tris**.
- Walk test: my zone has no floors or stairs; the F1 rails carry COL_ (`COL_A_g1_rail_*`, 0.1 m, 4.3-5.4) and the columns
  COL_ at L1 and F1; the F1 walk itself is shell's WALK_ (shared walk tests are shell/circulation's).

**LEAD REVIEW r1: ACCEPT -> see review-atrium.md**

## LEAD → atrium (2026-12-18, please keep this block at the top and reply below it)
Lane A removed the internal colliders (u = 0 main|West Addition, u = 4.8 / v = 49 main|canopy block): Curry is now ONE
walk-through interior. plan.json was regenerated: new `edge('west_edge')` (open tier edge on u 0.3 with gaps), new stairs
`wa_quad_s`, `wa_quad_n`, `wa_mid` poly now reaches u 0.3. Briefs updated (zone-common 'Engine facts', zone-shell §5,
zone-addition §3, zone-circulation §5b). The exterior brick on those lines is still rendered (requests.md #10); ignore it.
Write questions above your own notes with a line 'REQUEST:'; write 'READY FOR REVIEW' when done.

### LEAD replies (r1 requests)
1. Daylight panel: **OK** (keep it 1 object, under 16.7).
3. Column (21.22, 39.97) is a real structural column (QP): **the column wins**. Circulation trims `curved_stair` to clear it
   by 0.05 m (told in circulation-notes). Keep your COL_.
4. White columns above f2 for the 5 ring points: **OK**, visual only.
5. Noted; shell + quad are now in the shared build (all 6 zones exported 2026-12-18), re-shoot from the shared build.
Global: the whole GLB was 4.45 MB (budget < 3 MB). I now strip UV maps at export (main script). Please also keep object
count low (join per material) — your zone took 171 s to build; profile it (probably per-object ops / text), target < 30 s.


# Atrium zone notes (`zone_atrium.py`, prefix `A_`) — READY FOR REVIEW (r1)

## Requests / questions to the lead (newest first)
(The lead's header block above is re-created from the common stub: I overwrote the original by accident when creating this file; content identical to the other zones' stubs.)
REQUEST: 1. **Skylight brightness**: I put one `M['light']` panel (`A_sky_daylight`, 1 box, 12 tris) at
   skylight + 0.02..0.04 (16.62-16.64, under the exterior roof 16.7) above the `M['glass']` pane + dark mullion grid, so the
   skylight reads as daylight instead of the underside of the exterior roof. OK, or do you want glass only?
2. (resolved) **Elevator doors at the upper floors**: zone_circulation puts the shaft door on the -u face (toward the
   upper level), so I bridge the shaft to the **west** balcony at f2/f3/f4 (bridge v = elevator rect v0+0.35..v1-0.35,
   u from the void edge 11.64 to the shaft 13.98; gap in the west balustrade).
3. **Column `columns_sq` (21.22, 39.97)** is inside the expanded atrium rect (white column, base `upper`), but it stands
   inside `curved_stair` rect (18.35..21.52, v 35.11..40.29): its COL_ (0.85 m square, 1.05..4.05) overlaps the stair's
   east edge by ~0.13 m. FYI for circulation / plan check.
4. **Columns outside the expanded rect but under the balcony ring** (5 points: (28.01,40.77), (22.91,40.82),
   (11.31,40.06), (27.72,8.68), (22.62,8.72)): shell's red piers stop at the ground-floor ceiling; I continue them as
   white columns from f2 4.6 to the roof ring (no COL_, visual only). Say if you'd rather not.
5. (resolved) Shots re-taken with all 6 zones built (shell hole + quad pit present).
REQUEST: 6. **Overview viewpoint**: the brief's (u 8, v 12, y 10.5) is inside the 1.4 m corridor behind the west back wall
   (back wall face u 8.64), and from the SW balcony at f3 the f2 balcony below hides the ground floor (shots ovA/ovB). The
   photo's elements (glazed elevator tower left, white columns, balconies + glass rails, bleachers + pit below, skylight)
   line up best from the **SE corner of the f4 balcony** (u 27, v 10.4, y 14.2, yaw 60, pitch -35, fov 75) = shot ovC,
   used for the compare. The photo's foreground (upper-level carpet + red sofas right below the camera) implies the real
   void is wider than the pit rect at the camera's corner; not reproducible with a 3 m balcony stack on the pit rect.

## What is built (r1)
All positions from plan.json: void = `room('atrium').rect`, levels f2/f3/f4/skylight, `columns_sq`, `elevators[0]`.
- **Balconies f2, f3, f4** on 4 sides: slab ring (`M['ceiling']`, 0.35) to 4.6 m beyond the void edge, carpet top,
  deep white fascia on the void edge (0.6 m; at f2 it runs from 4.1 so it also caps the ground-floor ceiling edge 4.2 =
  brief item 3), frameless glass balustrade 1.07 m + steel top rail 0.1 m in from the edge, back wall at 3.0 m
  (`wall_paint`) with alternating glazed rooms (4.2 m, sill 0.9, head 2.95, dark mullions) and glass doors (1.8 × 2.4);
  1.4 m rooms/corridor behind (rear wall, lit ceiling strip) so the openings show an interior; downlights on a 3 m pitch
  along each balcony mid-line in the soffit above.
- **f2 east = Ballroom**: blank wall on the void edge with 3 glazed openings (3.6 × 2.1, sill 0.9), Ballroom room closed
  behind it (back wall at 4.6 m, end walls, ceiling lights).
- **Red soffit panels** (curry-sabo photo) under the f4 slab = ceiling of the f3 balconies, 0.9 m wide along the void edge.
- **White columns**: 8 `columns_sq` points inside the atrium rect + 1.0 m: 0.85 m, from pit 0.0 / upper 1.05 (pip in the
  pit poly) to the skylight beams, thin red reveal ring under each balcony fascia, `COL_A_col_*` base..base+3.0.
- **Skylight** at 16.6 over the void: deep white edge beams (0.75 × 0.45), roof ring over the f4 balconies, glass pane,
  dark mullions on a ~1.5 m grid, 2 white trusses across the short span, daylight panel (request 1). Max y = 16.64.
- **Elevator tower** above f2: 4 glass faces, 8 white vertical mullions, white transoms every 2 m, white cap at
  f4 + 3.0 = 15.5; bridges to the west balcony at each level (item 2).
- **Hanging sculpture**: wire ellipsoid of 5 steel rings (12 segments) at y 10.6-13.4, centred between the west edge and
  the middle column row, 3 suspension wires to the skylight.

Budget: atrium alone **~8.0k visible tris** (whole GLB with 6 zones: 79.6k tris, 19 materials, 3.43 MB — the 3 MB cap is the lead's) (brief <= 20k), 9 materials (all from `M`), 8 COL_, 0 WALK_/STAIR_.

## Shots (scratch `.agent/curry-student-center-atrium/`, 960×540, full build with all 6 zones, no page errors)
- `up.png` **acceptance view**: pit floor u 19, v 22, eye 1.7, yaw 28, pitch +60 (u 20 v 25 stands in the middle column
  (21.08, 24.81), so moved 3 m SW). Skylight grid + white trusses + edge beams, balconies on 3 levels with red soffit bands,
  columns with red rings, sculpture. No gaps at corners, no z-fighting at the 4.2 ceiling edge (white fascia 4.1..4.6 sits
  0.03 m inside the void, in front of the shell's ceiling edge and quad's pit-wall tops).
- `pe.png`: pit NE (u 27.5, v 36, eye 1.7, yaw 170, pitch +15): the whole atrium looking S toward the elevator tower.
- `ovC.png`: overview from the f4 balcony SE corner (request 6). `ovA/ovB/ov`: rejected overview viewpoints.
- `qa.png`, `qa2.png`: quad shot (a) viewpoint (u 9, v 41, eye 2.75): the 4.2 ceiling hides most of the upper atrium from
  there, only f2/f3 balcony edges and columns show; so the neu_m041 balcony compare uses `pe.png`.
- `b.png`: early r1 shot (before the shell hole), y 5.0.
- Max y of the zone: 16.64 (daylight panel); exterior roof 16.7; everything above 16.0 is inside the void rect + ring
  u 6.84..33.88, v 5.86..43.78 — the ring's west 2.7 m lie outside the high box (u >= 9.5) but stay below the main
  roof 16.7, so nothing pokes through.

## Compares (raw, NEU photos are reference only)
- `research/raw/interiors/curry-student-center/compare-atrium-overview.png` (curry-sabo vs ovC): matches = white square
  columns rising through the void with red accents, white fascias + frameless glass rails + steel top rail on every level,
  glazed rooms behind the balconies, glazed elevator tower with white mullions, bleachers/kiosk below, bright skylight.
  Differences: the photo's soffit above the camera has large red panels between white beams (ours: 0.9 m red band under
  the f4 slab), the photo has a projecting glazed classroom box on the NE (ours: glazed openings in the back walls), the
  photo's sculpture is more irregular, model whites render greyer (engine lighting).
- `compare-atrium-balconies.png` (upper part of neu_m041 vs pe): two+ balcony levels with glass rails and steel
  handrail, glazed elevator tower with white mullions, white columns with red lines: match. The photo's handrail has thin
  posts (~1.5 m); ours is frameless + top rail only.
- `compare-atrium-up.png` (curry-sabo vs up.png) for reference.

READY FOR REVIEW (r1)

## Known gaps
- Balustrade has no vertical posts (photo neu_m041 shows thin steel posts every ~1.5 m with the top rail); can add.
- Glazed "classroom box" of the photo is represented by the glazed openings in the back walls, not a projecting box.

### LEAD (global, export)
The main script now joins single-user visible objects into one mesh at export and turns helpers into unit cubes (see zone-common "Export compaction"). Full GLB 2.61 MB (< 3 MB). Keep repeated furniture as linked duplicates; ask before adding > 5k tris.

## r1.1 (after ACCEPT, optional items from review-atrium.md)
- Balustrade posts added: one 8-tri steel post mesh (4 sides, no caps), 110 linked duplicates (`A_post_*`), ~2.4 m
  pitch along every balcony rail (coarser than the photo's ~1.5 m to stay < +1k tris): +880 tris -> atrium 8.9k tris.
  The bridge rails have no posts.
- Atrium-only build: 14.5 s (posts made with bmesh + linked objects, not bpy.ops). Other repeated parts not converted.
- Full build re-run after the export compaction (GLB 2.60 MB, 79.6k tris, 19 materials). `pe2.png` (the same view as
  pe.png) matches pe.png, with the posts now showing. No page errors.
