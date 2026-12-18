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
