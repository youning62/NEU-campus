# Marino Center: shell zone notes (S_), r2

**READY FOR REVIEW (r2)**

## r2: fixes from review-shell r1
1. **Shop cap removed.** `S_c1_shopcap` and its shop polygon are gone. The F2/F3 holes, fascias, WALK_ rects, well
   ceiling and lights are rebuilt from the new plan.json void, whose -v edge is on `abp_wall`.
   - The shop wall (0.15..4.6, thickness on the shop side) now sits under the F2 slab edge, and the void fascia hangs
     3 cm in front of it (`s_shopwall.png`).
2. **`S_w_strip` removed**; gym owns the v 6.6..6.95 wall. `S_w_east` is kept.
3. **px2 compare redone** with camera `"-116.17,4.87,-46.69,206.5,0,90"`:
   `research/raw/interiors/marino-center/compare-shell-px2.png`.
   - Matches: the void with F1 carpet below, F2 + F3 balconies with white fascias and rails, dark soffits with
     downlights, round columns along the curtain wall, and the shop wall now under the slab edge.
   - Remaining difference (plan geometry, lead's call): at pano yaw ~20-60 (right half) the pano shows the F2 floor with
     cardio, columns and windows. In the game that direction is the sign-wall ashlar plus the banner, ~4.6 m away.
     The pano suggests the camera is further +u (or the void further -u) than plan.json.
- WALK_ strip ends are now shortened adaptively (0.05/0.15/0.3 m) instead of a fixed 0.3. Coverage gaps: F2 0.016 m²,
  F3 0.035 m² (largest piece 0.015 m²); under holes 0.0001 m² (rounding).
- Walk test (full .blend, all four routes below): all OK again. Topdowns `top.png` / `top2.png` / `top3.png`
  regenerated. 5,280 tris, 62 COL_, 238 WALK_.

## r1 questions (answered in review-shell r1: Q1 void clipped, Q2/Q3/Q4 confirmed, Q5 gym owns, Q6 leave open)
1. **Void over the corner shop.** The `atrium` void reaches v 7.51..~13.6, so it lies over part of the Au Bon Pain / Tatte
   shop (below `abp_wall`). As built, the shop wall stops at 4.6 (brief) and a soffit "roof" plate (`S_c1_shopcap`) caps
   the shop where the void is above it. From F2/F3 this shows up as a closed white box inside the atrium (see
   `s_px2.png`). Please choose one: (a) keep the shop wall + cap as built; (b) move the void's -v edge in plan.json to the
   `abp_wall` line; (c) open the shop to the atrium.
2. **West of the entrance bay.** The exterior puts the corner storefront glass 1.6 m behind the footprint, up to u 4.6,
   with an open arcade in front of it. So the brief's ashlar skin "on huntington_ui u 4.03..4.6" would sit outside in the
   arcade. As built, the atrium there stops at v 1.62 (just inside the exterior glass), with an ashlar skin at v 1.62..1.77
   from the `abp_wall` line to u 4.6. The steel west jamb runs v 1.45..1.77. The shop wall starts at the same v 1.62 point.
   Please confirm, or add a `storefront` line to plan.json.
3. **Nook east of the bay** (u 8.3..10.6, behind the stone pier). As built, the floor runs v 0.45..1.45, with an ashlar
   skin on `huntington_ui`, raised to v 0.35..0.50 so its face clears the pier back at 0.45. The colonnade wall
   u 10.6 starts at v 0.45 instead of 1.45 so that it closes the nook. Please confirm.
4. **Round columns.** The brief says f1..14.0. But plan.json says levels f2/f3, and the exterior already draws these 5
   columns 0..4.3 outside the recessed storefront, so a full-height column would z-fight with them. As built, the
   columns run 4.6..14.0 (from the F2 slab soffit). Please confirm.
5. **Huntington strip / gym wall.** Neither brief assigns the edge at v 6.6 between the F2/F3 Huntington strip and the
   gym. As built, I added `S_w_strip`: `wall_white`, 0.33 thick (v 6.6..6.93, clear of the gym wall at 6.95),
   5.0..13.4, with COL_. I also added `S_w_east`, a 0.12 m `wall_white` skin on the strip's east end (u 42.2,
   4.6..14.0). Neither has a door, because the plan has none. Please confirm, or tell me whether gym owns them.
6. **Gate line end.** The gate posts run u 5.1..17.4 (plan.json). Between 17.4 and the u 19.2 wall (behind the desk) the
   line stays open with no wall and no gate. Is that OK, or should a short wall/glass close it?
7. **F3 weight-room opening** (v 34.1, u -8.9..-2.5) is open from 9.5 to the 13.4 ceiling. The same wall continues as a
   header 13.4..14.0 to close the weight room's vault end. Fitness: the opening's top is at 13.4.
8. **elev3**: the door leaf + frame sit on the corridor face of the u 0 wall (u 0.00..0.05). That wall belongs to
   fitness, so fitness should keep its wall thickness on the -u side (into the weight room) to keep the door visible.

## What was built (`assets/blender/interiors/marino-center/zone_shell.py`)
All positions come from plan.json through G (rooms, lines, voids, stairs, inner_doors, columns_round, doors). The polygon
work uses shapely.
- **F1 floor**: (atrium_f1 + nook + lounge + stair_foot + the small corner triangle u 3.4..5.1 v 29.5..30.7), top 0.15,
  0.25 thick. `carpet` for u < 4.6, `floor_grey` elsewhere. The atrium edge toward the shop follows the `abp_wall` line.
- **F1 walls** (`wall_white`, 0.15, 0.15..4.6, thickness away from the rooms, COL_):
  - `abp_wall`, with the `abp` door;
  - colonnade u 10.6, with `boloco`;
  - v 8.5;
  - u 19.2 v 8.5..46, with `restrooms`, `admin`, `equip`;
  - Wollaston's v 29.5, with `wollaston`, plus its slant to (5.1, 30.7);
  - lounge u 3.4, with `elev1` and an open gap v 31.6..33.5 (COL_ split there);
  - lounge v 46;
  - stair_foot sides at v 31.6 and 33.5.
- **Closed doors**: a recessed `wall_white` leaf, 2.34 high, with a `steel_dark` frame (2.4) that projects 1.5 cm beyond
  both wall faces, and the wall lintel above. COL_ continues across.
- **Check-in**:
  - 15 `steel_light` posts (0.15 x 0.4 x 1.0) on the gate line, every 0.879 m (0.73 clear), each with its own COL_, plus
    `glass` flaps (no COL_);
  - desk 3.0 x 0.8 x 1.05, `wall_white` body and `wood_light` top, COL_.
- **Main entrance**:
  - `K.glazing` on v 1.45, u 4.75..8.15: 4 leaves, transom at 3.0, glass to 4.3;
  - `wall_white` bulkhead 4.3..4.6;
  - `steel_dark` jambs with COL_;
  - **ashlar reveal return** u 8.15..8.3, v 0.45..1.45, 0..4.3, with COL_. Checked from outside (`s_ext_door2.png`):
    the gap is closed.
- **Forsyth**:
  - full-height glazing on `slot_glass` + `sign_glass`, 0.15..14.0, module 1.2, transoms at 4.6 / 9.1 / 9.42 / 13.4;
  - door group centred at u -12.1, 2.4 wide: 2 glass leaves in a `steel_dark` frame with push bars, 0.15..2.6;
  - COL_ on the glazing except the door opening below 2.6.
- **F2 / F3 slabs**:
  - `f2` minus (void + `f1f2` opening); `f3` minus (void ∪ `f2f3` opening), as one hole because they touch;
  - `soffit` body (level -0.4 .. -0.05) under a 5 cm top layer: `floor_grey` on the corridor (u -0.46/0 .. 5, v ≥ 6.6)
    and the landing (u ≤ corridor, v 28.5..33.6/34.1), `rubber_dark` elsewhere;
  - `wall_white` fascia 0.6 deep on every hole edge, 3 cm inside the hole, so it never overlaps the slab.
- **WALK_**: band decomposition, 35 rects on F1, 115 on F2, 112 on F3.
  - The bands are 0.5 m next to slanted void edges and 1.0 m next to slanted outer edges.
  - Hole extents are excluded in full, and rotated WALK_ strips run along the slanted void edges.
  - Rects overlap by 1 cm, except on sides that touch a hole.
  - Check: coverage gaps total 0.18 m² per floor, all thin slivers ≤ 0.08 m² at the void corners under the guards;
    area under holes is 0.
- **F2/F3 walls**:
  - F2 studio wall u -0.46 (`elev2`, `studio_a`, `studio_b`);
  - F2 landing wall v 33.6 (`ashlar`);
  - F2 corridor north end v 59;
  - F3 v 34.1 with the weight-room opening;
  - F3 corridor north end;
  - `elev3` leaf;
  - strip wall v 6.6 and the strip's east end (see Q5).
- **Skins**:
  - F2+F3 glazing on `corner_ui` + `huntington_ui` (to 42.2), 5.0..14.0, module 1.5, transoms at 9.1 / 9.42, with a
    `wall_white` spandrel 9.1..9.5 set 3 cm inside the glass;
  - sign wall ashlar 0.15..14.0;
  - wing face ashlar: F1 v 28.77..29.5; F2 v 28.77..33.6; F3 v 28.77..34.1 (to 14.0);
  - F1 skins at the bay (Q2, Q3);
  - COL_ on all skins (outer curtain from 4.6 to 14.0).
- **Ceilings**:
  - F1 is the F2 slab's `soffit` body, plus 4 cm plates where no F2 slab is above (under the gym, lounge);
  - F2 is the F3 slab body, plus a plate under the weight room (u -0.46..0);
  - F3 `soffit` plate at 13.4 except the well (void ∪ skylight);
  - well ceiling at 14.0 (void minus skylight) with a `soffit` drop band 13.4..14.05;
  - downlights as flat 0.3 m `light` squares on a 3 m grid (4 m in the well), one mesh per level.
- **Skylight**:
  - `wall_white` upstands from 14.0: south to 14.6, north to 16.7, trapezoid sides;
  - sloped `glass` 14.6 → 16.7 rising +v;
  - `steel_dark` sloped mullions every 1.8 m (10 bays), plus a mid rail.
- **Columns**: 5 × `wall_white` r 0.26, 16 segments, 4.6..14.0, with box COL_ (Q4).
- **Budget**: 5,286 visible tris (of 35k), 11 materials (all from M), 63 COL_, 262 WALK_.

## Checks
- Topdowns: `.agent/marino-shell/top.png` (cut 3, F1), `top2.png` (cut 8, F2), `top3.png` (cut 12, F3). The outlines
  sit on the plan.json lines. Differences are only where noted in Q2/Q3, plus the abp edge, which follows the
  `abp_wall` line.
- **Walk test** (crude simulator over the exported full .blend: WALK_/STAIR_ heights, r 0.35, step ≤ 0.55, all COL_ except
  fitness furniture; script kept in my scratchpad). All routes OK:
  - main in (6.45, 3.2) → atrium → between gate posts 5/6 → lounge → stair_foot → `f1f2` up to F2 → landing (around the
    v 31.4 stair wall) → `f2f3` up → F3 corridor (2.5, 50): OK.
  - Forsyth in (-12.1, 26.8) → atrium → (12, 20): OK.
  - F2 loop: landing → bridge between the void and the slot (~1.9 m) → curve → Huntington strip to u 40 → corridor
    (u 3.8 beside the f1f2 opening) → v 55: OK, no falls.
  - F3 loop: corridor → curve → bridge → landing → weight-room opening: OK.
  - The F2 corridor beside the `f1f2` opening is only u 2.6..5.0 (2.4 m minus the guard). This follows plan.json.
  - Seen in other zones (FYI, not shell): the `f2f3` STAIR_ ramp is v 28.5..30.3 with `COL_V_f2f3_wall` from v 30.3,
    so the usable stair is ~1.8 m.
- **Shots** (`.agent/marino-shell/`):
  - `s_main_in.png`: main in-point. Atrium, gates, desk, lounge beyond.
  - `s_forsyth.png`: Forsyth in-point. Atrium, shop wall, balconies.
  - `s_lounge.png`: lounge looking back to the gates.
  - `s_f3corr.png`: F3 corridor and skylight well.
  - `s_ext_door2.png`: exterior. The reveal gap is closed.
  - `s_px2.png`: px2 camera.
  - No new page errors.
- **Compare px2**: `research/raw/interiors/marino-center/compare-shell-px2.png` (raw only).
  - Matches: balconies with white fascias, dark soffits with downlights, round white columns along the curtain wall, F3
    rail above, dark carpet below.
  - Differences: the shop box under the void (Q1). The px2 camera falls inside the `f2f3` stair rect (stairs geometry
    fills the right half). The pano shows a wider F2 floor between the void and the windows than plan.json.
- No grass is visible inside in the shots. Coplanar faces are avoided: fascias, spandrels, columns and the exterior
  storefront are all offset.

## Known gaps
- No fascia on the F1 ceiling plate edges under the gym (they meet walls).
- Corner shop: no interior or floor (closed, capped).
