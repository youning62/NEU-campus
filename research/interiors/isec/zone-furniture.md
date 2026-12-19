# Zone brief: furniture, cafe fit-out, signage, lights (`zone_furniture.py`, prefix `F_`)

Read `zone-common.md` first. Owned file: `assets/blender/interiors/isec/zone_furniture.py` (create it). Notes/questions:
`furniture-notes.md`. Scratch: `.agent/isec-furniture/`.

## Geometry source
- Plan furniture (`G.PU['furniture']`, traced from the official layout; "Existing" = permanent):
  `lounge_red_top` (two runs along the frontage, ends listed: red armchairs alternating with purple round side tables),
  `lounge_dark` (two bboxes "Existing Colored Furniture": 8 dark + 2 blue lounge chairs each, around 2 small tables),
  `tables_8ft` (4 rectangles: in the photos these are **tall wood study tables with stools**, ISEC_Atrium right),
  `sofa_groups` (2 bboxes: 2 green sofas back to back + 2 angled sofas + 3 oval salmon tables with chairs: in the photos a
  **lime/yellow sofa** group), `G.PU['cafe_seating']` (rotated rect with 12 small round cafe tables, 2 chairs each),
  `G.PU['info_desk']` (grey desk near the concrete wall).
- Photos: `img/ISEC_Atrium.jpg` (white round cafe tables 0.75 m with black/white shell chairs; red Bloom chairs; lime sofa;
  tall wood tables + stools; info/AV desk), `news/neu_m041w475j.jpg` + `111225_AS_campus_feature_003.jpg` (red Bloom lounge
  chairs with white round poufs/side tables, top-down: ~12 chairs scattered at the helix foot), `img/neu_ms35vb733…`,
  `img/neu_4f18…` (event setup: ignore the event furniture), `news/121520_MM_ISEC_building_001.jpg` (pendant discs),
  `img/ISEC_Classroom.jpg` (big round pendant discs, 1.2 m, under wood ceilings).

## Scope
1. **Plan furniture** at the traced positions (simple low-poly, linked duplicates): armchairs (`red_chair`) + side tables
   (`magenta`); dark lounge chairs (`chair_dark` for all 10 of each cluster, low back; the plan's 2 blue
   ones have no photo evidence); 4 tall study tables (`wood_door` top 0.9 × 2.4 m, h 1.05, steel
   legs) with 6 stools each (`dark_metal`); 2 lime sofa groups (`accent_lime`, sofas 0.85 × 2.0 m, oval tables `white`).
2. **Red Bloom chairs** (photo-based, not in the plan): 10-14 egg-shaped `red_chair` lounge chairs (≈ 0.9 × 0.9 × 1.1 m,
   rounded: 8-12-sided lathe) with 6-8 white round poufs/side tables (`white`, r 0.3), scattered around the helix foot
   between the helix and the cafe seating (u 29..37, v 5..12), keeping a 1.5 m clear path to the helix's first tread.
3. **Cafe seating** in `cafe_seating`: 12 round `white` tables (r 0.38, pedestal `dark_metal`) with 2 shell chairs each
   (`chair_dark` shell + `white` seat), as linked duplicates.
4. **Caffè Strega fit-out** (inside `rooms.cafe`, inferred): serving counter (`wood_door` front, `white` top, 1.05 h,
   ~7 m long) parallel to the storefront 1.5 m behind it, back bar along the drum glass side (low `wall_dark` cabinets
   + 2 `sign_bg` menu boards with `sign_text` lines), espresso machine block (`steel`), a pastry case (`glass` box);
   sign "Caffè Strega" (`G.utext`, `sign_text` on a `sign_bg` band) above the storefront opening facing the atrium.
   Keep the walkable path from the storefront opening (u 37.5..40.5) to the cafe door (doors.cafe) >= 1.2 m wide.
5. **Info desk** at `info_desk` (`white` top, `wall_dark` body, 1.05 h) + a `sign_bg` screen.
6. **Wayfinding**: a hanging "ISEC" / room-number sign over each classroom door group (small `sign_bg` plates with
   `sign_text` numbers 102..1xx: invent nothing else; plain plates are fine), an "Auditorium 102" sign at the west
   hall door, exit signs (`sign_bg` + `sign_text` "EXIT") over the 3 exterior doors.
7. **Lights hanging in the ground floor**: round `light` downlight discs in the arcade soffit (every 2.5 m, 2 rows) and
   in the cafe ceiling; 6-8 big pendant discs (r 0.6, `white` rim + `light` underside) over the cafe seating.
8. Every piece of furniture the player can bump into gets a COL_ box (low furniture: COL_ 0..0.8; tables 0..1.0).
   Do not block doors, the helix foot, the stair foot, the cafe opening or the vestibules (keep 1.5 m clear).

## Budget
<= 25k tris; linked duplicates for every repeated item (chairs, tables, poufs, lights). Materials only from `M`.

## Acceptance
- Section `topdown.py <png> 1.2 --helpers --plan`: every plan item on its traced spot (±0.3 m), nothing blocks the paths
  listed in 8.
- Compare with `img/ISEC_Atrium.jpg` from the shell's viewpoint (u 40, v 13, eye 1.7, yaw ≈ 40, pitch 8) ->
  `research/raw/interiors/isec/compare-furniture-atrium.png` (cafe tables, red chairs, lime sofa, tall tables in the
  right places); top-down compare with `news/neu_m041w475j.jpg` (Bloom chairs) -> `compare-furniture-bloom.png`.
- Walk test: door in-points -> cafe opening -> cafe door; main -> helix tip; main -> NW vestibule: no snags.
