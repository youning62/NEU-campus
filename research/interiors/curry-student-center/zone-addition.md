# Zone brief: West Addition tiers + mezzanine (`zone_addition.py`, prefix `WA_`)

Read `zone-common.md` first. Owned file: `assets/blender/interiors/curry-student-center/zone_addition.py` (create it).
Notes/questions: `addition-notes.md`. Scratch: `.agent/curry-student-center-addition/`.

## r4.1 delta (2026-12-19, user answers; overrides the r4 delta where they differ)
1. The WA door lands directly on the bottom tier at L1 0.15 (no landing/steps): your item 1 (tables clear of u −8.48) becomes:
   keep 1.5 m clear inside the door (u −11.2 to −9.7, v 26.4-28.8).

## r4 delta (2026-12-19, read FIRST; overrides r3.1, r3 and everything below where they disagree)
Read `zone-common.md` (r4 block) and `stacking.md` r4. User 1st floor = **L1 0.15** (NEU Ground), user 2nd floor = **F1 4.3** (NEU First); door landings 0.75 + 4 steps down; the 1.75 deck, f2 5.2 plate, U-stair and link_steps are withdrawn. All positions from plan.json v4; nothing from `plan.json not_found`.
KEPT: tiers (bottom 0.15, middle 0.6), the mezzanine at 4.3 (= F1, NEU First), mullions, red piers, screen, three mid-house
columns, WA furniture, WA ceiling 7.0.
CHANGED:
1. The WA street door now opens on circulation's landing [−11.2, −9.6, 26.2, 29.0] at 0.75 with 4 steps down to the bottom
   tier at u −8.48: keep tables ≥ 1.2 m east of u −8.48 for v 25.6-29.6.
2. `edge('west_edge')` (u 0.3): the WA middle tier 0.6 is now the **upper** side and the L1 floor under the F1 west strip
   (0.15) the lower side. Build the 0.45 step face facing +u and the 1.07 glass rail on the WA side, open only at
   `gap_v` [38.6, 40.5] (circulation's `wa_quad_n`). `wa_quad_s` is removed: close that gap.
3. At F1 the old west wall between the mezzanine and the Quad is **closed** (the link is NOT FOUND); keep your mezzanine
   rail/wall on that side.
4. `G.Y('ceiling')` is now 3.9 (L1 ceiling alias): check every use in zone_addition.py; WA heights use `wa_ceiling` /
   `floor1`.
Acceptance: WA door → landing → 4 steps → bottom tier → tier steps → middle tier → wa_quad_n → L1 (lead walk test); WA glass
stair to the mezzanine (circulation) unobstructed; compare WA panorama (Curry-West-Addition) views if they show your area
(state which way you think it faces; it shows a tiled aisle between red columns with dining and a mezzanine on both sides).

## r3.1 delta (2026-12-19, read FIRST; overrides r3 and everything below where they disagree)
User answer: 1st → 2nd floor is **one full storey, two flights, 180° turn**. So the user's 2nd floor is **f2 = 5.2 (walkable)**; L2 1.75 is the Quad upper deck, a split level of the user's 1st floor. See stacking.md (r3.1) and plan.json v3.1.
KEEP: the entire r3 delta. No change: the WA has no f2 floor (its mezzanine stays at 4.3 and is not
connected to f2). Do not open the WA/main wall at f2 height.

## r3 delta (2026-12-18, read first; overrides the sections below where they disagree)
Context: stacking.md. WA bottom tier = **L1 0.15**, middle tier 0.6 (unchanged), the Quad strip is now **L2 1.75** (was
1.05), and the mezzanine stays at 4.3.

**KEEP**
- All r3-accepted geometry: glass walls, mullions, piers, mezzanine, balustrade, furniture, the screen at v 32.4, the 3
  short tables and the 1.18 m aisle.

**REBUILD**
- Bulkhead on u ±0.3 now runs from the main ceiling **4.8** to 7.0. COL_ from 4.8 up.
- `wa_quad_s` / `wa_quad_n` (circulation) are now 2.0 m long (u -1.7..0.3, 7 risers) and `wa_quad_n` is v 38.6-40.5.
  Keep u -2.0..0.3 at those v free of furniture (run-out 1.2 m on the WA side: u -2.9..-1.7). Move the window 2-top or
  long table if needed.
- Nothing else changes; re-run the walk test after circulation r3.

## Geometry source
- Official WP plan (`plans/img/West_Addition_Packet-000..002.png`, fit RMS 0.26 m on the 4 bump corners) + packet text:
  ground floor in **three tiers** (bottom 25'x80' = the glass bump, middle 17'x95', top 23'x65' = the Quad's west strip,
  which is zone shell/quad's); mezzanine "loft-style" 65'x40', lecture 120, sound bleed between levels; **one large screen
  at the front of the room, away from the food court** (= the west end); "three columns mid-house" (wall plates/mics on
  them); a "3 risers & podium" stage at the front in the lecture set-up; 70 tables in the existing set-up.
- `room('wa_low')` (u -11.2..-3.6, v 16.9..40.7, floor `wa_low` 0.15), `room('wa_mid')` (poly, floor `wa_mid` 0.6),
  `room('wa_mezz')` (L-shaped poly, floor `floor1` 4.3), `stair('wa_tier_steps')`, `F('wa_columns_mid')`.
- Exterior (PAVP in the exterior module): dark curtain glass 0.15-3.6 and 4.3-6.8, **slab band 3.6-4.3 on every face**
  (= the mezzanine slab), fascia 6.8-8.4, deck 7.4, round granite columns outside the glass (u ≈ -11.15, 4.64 m pitch).
  Door pair in the west face at v 27.6 (`door('west_addition')`). **WP shows the real doors on the two END faces** (u ≈ -8.4,
  at v 41 and v 16.6), not in the west face: model the exterior's door (gameplay) and put a closed glass door pair at each
  end face too (visual), note in your notes. Request to lane A logged by the lead.
- Photo `img/West_Addition_Curry-e1734502159188.png`: red-clad square piers with white reveal lines, mezzanine with
  frameless glass balustrade + steel handrail and a grey soffit band, glass stair (zone circulation), grey/green-grey carpet,
  round red-top and white-top tables with grey shell chairs, round downlights + linear slot diffusers, white ceiling.

## Scope
1. **Floors**: bottom tier at 0.15 (`M['carpet']`), middle tier at 0.6 (WALK_ rects: split the poly into 2 rects).
   The tier edge (u -3.9..-3.3) is the full-length `wa_tier_steps` flight (zone circulation): leave that rect free.
2. **Glass walls, inside**: interior mullions only (`M['dark_metal']`, 0.05 × 0.12 m, ~1.2 m pitch matching the exterior
   modules), sill/head trims, the slab-band soffit + edge at 3.6-4.3 along the glass. **No second glass plane.** Keep
   everything >= 0.25 m inside the outline. COL_ along the glass lines (0.3 inside) with a gap at the door.
3. **Open east side (changed 2026-12-18)**: lane A removed the u = 0 collider, so the middle tier now runs to u 0.3
   (`room('wa_mid').poly`) and opens onto the Quad strip over `edge('west_edge')` (shell builds the step face + glass rail,
   circulation the steps `wa_quad_s`/`wa_quad_n`). You build only the **bulkhead** on u ≈ 0 from the main ceiling 4.2 up to
   the WA ceiling 7.0 (`M['wall_paint']`, soffit `M['ceiling']`), with the 3 red piers' tops meeting it. No brick wall.
4. **Mezzanine** `room('wa_mezz')`: slab 4.0..4.3 (soffit `M['ceiling']`, edge fascia `M['trim_white']`), floor
   `M['carpet']`, WALK_ rects at 4.3; frameless glass balustrade (`M['glass']` + `M['steel']` top rail 1.07 m) along the
   open edge (u -3.0 from v 16.9 to 38.4, and v 38.4 from u -3.0 to -0.3 except where the stair lands); COL_ on it; ~12
   tables + chairs (packet: mezz tabling 12 tables), 1 projector screen on the north or south end wall.
5. **Ceiling** at `wa_ceiling` 7.0 over the whole addition (double height over the middle tier and the edge zone), round
   downlights + linear diffusers; ground-floor ceiling under the mezzanine = its soffit 4.0.
6. **Piers / columns**: `F('wa_columns_mid')` (3 mid-house columns) as red-clad square piers 0.85 m (`M['neu_red']` +
   `M['trim_white']` reveal lines, photo), floor to 7.0; COL_.
7. **Furniture**: bottom tier lounge clusters + round tables (red tops `M['neu_red']`, white tops `M['trim_white']`,
   `M['chair']` shells), middle tier long tables. The "front" is the west glass: large screen (`M['screen']`, ~4 × 2.3 m)
   hung under the mezzanine soffit at u ~-10.4, centred v 28.8, facing +u, bottom at 1.4; a 3-riser podium (0.45 m, WALK_)
   in front of it.

## Budget
<= 18k tris.

## Acceptance
- Walk test: from the WA in-point you walk the bottom tier, up the tier steps to the middle tier, up the stair
  (circulation) to the mezzanine; nothing falls through; the balustrade stops you at the edge.
- Shots: (a) the photo's viewpoint: from the middle tier near the south end looking north-east along the mezzanine edge
  and the stair (approx u -1.5, v 18, eye 2.3, yaw ~ 10-40; match it) → raw `compare-addition-stair.png`;
  (b) from the mezzanine looking -u (yaw 118) out through the west glass toward the plaza (exterior columns visible, no
  z-fighting); (c) the exterior at the door from outside (u -15, v 27.6, yaw 298): the interior reads through the glass and
  lines up with the mullions.
