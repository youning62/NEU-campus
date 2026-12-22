# Curry Student Center — r6: L1 changes from the user's photos of 2026-12-22

**READY FOR REVIEW** (specialist, 2026-12-22)

This round works from the lead's change list `review-r6-photos.md`. It covers only the items that do not wait on a user answer. Everything else in L1 is the same as r5.3 (`r5-l1-notes.md`).

Changed files:

- `assets/blender/interiors/curry-student-center/zone_l1.py`
- `src/world/interiors/curry-student-center.js` (door data)
- `research/interiors/curry-student-center/tools/walktest_r5.py` (r6 routes)
- the export: `assets/blender/interiors/curry-student-center.blend`, `assets/glb/interiors/curry-student-center.glb`, `src/world/interiors/_glb/curry-student-center.glb.js`

`materials.py` is unchanged.

## 问题 (questions for the lead / the user)

1. **WA north end is double height (photo 5).**
   - Photo 5 shows the two-storey north glass and the mezzanine balustrade at u 0 above the red high tables. So the wood ceiling cannot run over the whole WA L.
   - I put the wood ceiling only south of **v 35.36**, which is the plan's pit line (`WA_DH_V`), with a white fascia on its edge. North of that line, the 7.0 ceiling and the u = 0 balustrade stay.
   - The boundary is an assumption (±1 m). Please confirm.
   - Above the wood ceiling (v < 35.36) the u = 0 mezzanine edge is closed by a plain wall from 4.3 to 7.0 (`MZ_wa_upper`).
2. **Starbucks layout without widening.**
   - Starbucks is now 7.07 m deep (v 3.35–10.42), and the ring + ramp from the plan (Ø 7.25 m) do not fit.
   - I changed them as follows:
     - ring/parapet radius 2.265 → **2.0**;
     - ring centre v 6.47 → **6.95**;
     - curved ramp 0.95 m clear (r 2.15–3.10), outer wall face at r 3.30, so it stays **0.3 m off the liner**;
     - the stair north of the ring is 1.37 m wide.
   - The platform, back bar, service counter and menu boards are the plan geometry moved **+3.2 in v**.
   - Lounge items are remapped linearly from the plan's v [0.35, 10.42] to [3.35, 10.42]:
     - furniture and pendants;
     - the tan TV column: (24.15, 4.9) → (24.15, 6.54), so it no longer stands in front of the S door.
   - The navy STARBUCKS pillar keeps its place relative to the ring: (31.85, 5.55), inside the disc.
   - If the user picks widening option A or B (Q1), these numbers go back toward the plan's.
3. **Food-court grille, north end.**
   - The grille runs on the row_e line from the column at v 40.98 on to the `hall_w` corner (**v 43.43**). This closes the strip in front of the counters at v 41–43.3.
   - Photo 1 starts at the Sal's bay, so this short piece is not in a photo.
4. **JUICYGREENS / d'angelo halves.** Both share the bay at v 28.97–34.95.
   - Seen from the aisle, "right" is −v, so D'Angelo is in the south half (centre v 30.5) and Juicy Greens in the north half (v 33.3).
   - The bays v 10.9–29.0 have plain dark sign bands with no names.
5. **Market: `counter_l` dropped.**
   - In r5.2 the plan's small counter `counter_l` was copied inside the market. On the plan it belongs to the "M" station strip (§3.5, Q3).
   - With the plan's checkout line (§3.2), it closed the market's west aisle, so I removed it. The M station is still not built.
6. **No bin at the row_m column at v 34.97.** The green stair's foot (v 34.7–36.2) starts right there. The other five row_m columns have bins.
7. **Behind lane A's arcade glazing at u 0.3–15.7.**
   - This is the unmodelled restroom / SW block. A plain liner (`WL_arc_w`, v 3.27) now closes it, so lane A's lit storefront no longer shows a void.
   - What is really behind that glass is unknown.
8. **Untracked files from another agent.** `l2_quad.py` and `l2_shell.py` appeared in `assets/blender/interiors/curry-student-center/`. I did not touch them. They are not in this export (`ZONES = ['l1']`, and they are not `zone_*` files).

## What changed (by change-list section)

### §1 `_join` bug: all furniture fixed

- `_join()` now runs `transform_apply(location, rotation, scale)` on the joined object before keeping its mesh.
- GLB check: the accessor y-min of every `F_` proto is **0.000**. This covers round4, long6, high3, sbhigh2, sblow2, armchair, shelf, wlong, wsq4, wround_red and dl.
- `flush` and `cyl_dl` hang down from the ceiling by design (−0.15 / −0.20).

### §6.1 / §6.2: Starbucks follows lane A's south arcade

- **Arcade boundary.** Nothing of the interior lies south of **v 3.2** for u 0–47.4. This includes the floor, the 2nd-floor slab, `CE_sb` and the walls.
  - The check script found 0 objects in that range.
  - Before r6, the slab at 3.9 hung under lane A's arcade soffit (4.0).
- **South liner** `WL_sb_south`: centre v **3.27** (t 0.15, inner face 3.35), u 15.7–38.9.
  - Glass openings run between lane A's piers at u 16.92 / 22.44 / 27.96 / 33.48, kept 0.6 m clear of each pier (± 0.35 + 0.25 reveal), from 0.15 to 3.5.
  - The door bay is split around the **S door gap u 24.3–26.5**, which has a glass infill with a collider, a dark frame and a push bar.
  - The old punched windows and the plan's glazed entrance are gone.
  - A siren decal sits on the door bay's glass at 3.0.
- **Clipped walls.** `sb_s` (restroom block) and `sb_top` stop at v 3.27. The SW stair room starts at v 5.65, so nothing changed there.
- **Doors** (`curry-student-center.js`):
  - South `out` = **(149.08, 0.15, 100.18)** = W(25.4, 1.5);
  - South `in` = **(147.61, 0.15, 97.45)** = W(25.4, 4.6);
  - yaw 0.492, unchanged.
- **Starbucks re-layout** inside the existing north wall: see 问题 2.
  - Booths run along the liner at v 3.40–4.00, at u 19.4–23.6 and 27.2–29.4, split at the door.
  - Three high tables stand at v 4.95. The east one is at u 27.7, clear of the ramp wall.
  - Wood floor at v 3.35–6.43, carpet north of that.
  - Widening options A/B are **not** built (Q1).

### §5 West Addition

- **§5.1 Two risers.**
  - `WA_RIM = 0.45` (`WA_N = 2`) for the bump, rim_l, rim_r, the ramp top, the guards and the rim floor boxes.
  - The ramp now rises 0.30 over the same run.
  - The WA door `in` y = **0.45** (`WA_RIM` in the JS).
  - The Starbucks platform keeps RIM 0.75.
- **§5.4 Step band.** Light stone treads (`floor_tile`), and on every riser, including the top edge, a stainless nosing plus a `light` strip (`steps(..., lit=True)`).
- **§5.2 Ceiling.**
  - Wood-slat ceiling (`wood`) at **4.2** over the WA L south of v 35.36, with dark panel joints running along v.
  - 17 flush round lights Ø 1.2 (white rim, lit face) on a 3.5 × 4 m grid, and 23 small white cylinder downlights between them.
  - A grey soffit band (`floor_tile`, 0.45 deep) along the glass edges.
  - The disc pendants are removed. The void over the band (u 0–7) stays at 7.0.
- **§5.3 Furniture.**
  - Pit: 8 rows of long white tables (2 × 1.6 × 0.8 joined) across the pit, with black chairs. A clear cross aisle runs at the WA door (v 26.6–28.6).
  - Bump:
    - white square 4-tops with black chairs near the glass (u −10.0);
    - white round tables with red chairs in the middle (u −6.9);
    - the door lane at v 26.4–28.8 stays clear.
  - rim_r (south wing): 2 white round tables with red chairs.
  - North end (rim_l): 4 red round high tables with black stools (`high3`).
- **Not done:** §5.5 red carpet patches (optional) and §5.6 the microwave counter (Q5).

### §2 Food court

- **§2.1 Storefront.** A straight storefront on the row_e line, **u 16.40**:
  - steel roll-down grilles between the columns: bars at 0.15 m pitch, 3 rails, a dark roller box at 3.0–3.1, and a collider;
  - each row_e column wrapped in a black drape 1.1 × 1.1, floor to 3.1, with 3 folds;
  - a lit sign band 3.1–3.5 per bay;
  - a lower acoustic ceiling at 3.5 over u 13.5–16.4 with a stepped edge and a cove light (§2.5, partly). The row_m soffit slot is not built.
  - The plan's counters, menu boards and kitchens stay behind the grille.
- **§2.2 Names.** Sal's PIZZA (white panel, red text, bay v 34.95–40.98), JUICYGREENS (teal) and d'angelo (green). The old 5 names are deleted, and the other bays are plain.
- **§2.3 Aisle.**
  - The high tables and the two round4 rows are removed.
  - Queue stanchions stand 2.1 m in front of the grille: 5 posts and a black belt per bay, in 4 bays. The bay with the elevator has none.
  - An A-frame sign stands at the Sal's drape.
- **§2.4 Bins.** White bin cabinets with a black slot and a red N logo stand on the +u side of the row_m columns. They are removed from row_e and kept on row_H.
- **§2.6 Glass elevator** (the plan kiosk):
  - glass to the ceiling;
  - aluminium mullions, 2 bays per face;
  - rails at L1, at 2.6 and at the top;
  - dark cab with a lit ceiling;
  - the collider is unchanged.
- **§2.8 Floor.** Dark charcoal tiles 1.2 × 0.3 in a running bond along the aisle.
- **Not done:** §2.7 Coca-Cola ad panels (optional).

### §3 Market ("便利店", convenience store)

- **§3.1 Columns.** The market columns at u > 12 are black, with white text and white rules:
  - IT'S GOOD / TO SEE / YOU at (13.67, 49.68), −v face;
  - GOOD FOOD, / GOOD VIBES at (17.06, 49.67), −v face;
  - NOURISH / TO / FLOURISH at (16.47, 46.95), +v face;
  - (20.23, 49.66) is plain.
- **§3.2 Checkout** on the plan line (12.07, 45.06) → (16.38, 47.63), stopping 0.3 m short of its end:
  - a 0.7 m body on the market side with a dark plank face and joints;
  - a light stone top;
  - 3 POS terminals and 4 candy racks;
  - black slatwall with shelves behind it on the south wall.
- **§3.3 Cooler wall** on the east wall's inner face (u 24.66):
  - 4 cooler doors (lit backs, black frames, goods). The wall column at v 47.0 stands in front, so the doors are at v 45.5–46.2 and 47.45–49.7.
  - A MARKET header, white subway tile up to 3.0, and a collider.
  - The two r5 shelves on that wall are removed.
- **§3.4 Shelves.** Dark gondolas: black back panel, uprights and base, wood shelves, a strip of goods per shelf.
- **display_c2** moved to u 17.2–18.6, because it overlapped the NOURISH column.
- **§3.5 M station is not built (Q3).** The corridor width is unchanged.

### §4 Canopy vestibule (positions unchanged; the portal and the Bookstore are not touched)

- **IF-1.** The screen is built by `build_vestibule(inner_line=((4.81, 51.95), (4.81, 57.255)), door_span=(53.0, 55.4))`. Everything follows `inner_line` / `door_span`, so the tunnel researcher only has to change those two values.
  - 2 fixed glass leaves with frames and colliders.
  - 2 sliding leaves drawn **open**, parked 0.1 m in front of the fixed ones. There is no collider in the 2.4 m doorway.
  - Operator head at 2.3–2.5, glass transom, red exit sign.
  - A blue **ELEVATORS** sign (navy panel, white text and icon) on the right (south) fixed leaf.
- **§4.1** Beige brick face on the south wall: `wood_light` with mortar lines. No new material, so the count stays at 21. A bronze-framed plaque 0.9 × 1.2 at 1.3–2.5, with no readable text.
- **§4.2** Dark brown ribbed entrance mat over the whole vestibule.
- **§4.4** u 17.5–20.4 behind the info desk is now a **purple "Campus Crossroads" wall**. The teal map wall continues east of the red column (u 21.0–23.2).
- **Not touched:** `TUN` / the portal block (IF-2), `STORE` / the Bookstore front (IF-3), and the canopy door height (Q6, lane A).

## Budget (final export)

| item | r5.3 | r6 | limit |
|---|---|---|---|
| visible triangles | 58,760 | **52,519** | ≤ 150k |
| materials | 21 | **21** | ≤ 21 |
| GLB | 1.85 MB | **1.63 MB** (glb.js 2118 KiB) | < 3 MB, target ≤ 2.2 |
| helpers | — | COL 239, WALK 25, STAIR 22 | — |

Text is now flat (no extrusion) at curve resolution 3. This is the local `text()` in `zone_l1.py`. Extruded 12-step glyphs had pushed a first r6 export to 88k triangles / 3.66 MB.

## Walk test: 54 / 54 passed

`python3 -I research/interiors/curry-student-center/tools/walktest_r5.py assets/blender/interiors/curry-student-center.blend <repo>`. The log is in `.agent/curry-r6/walktest.txt`.

The walk test reaches every door:

- canopy;
- NW court;
- SW;
- the south door: `in` → lounge, and `in` → ramp → platform and back;
- WA door → bump → 2 steps → pit, plus back up;
- east exit.

New r6 checks:

- the 2-riser WA steps, both ways, and the south-rim steps to 0.45;
- the Starbucks ramp from the new door point, up and down;
- the platform stair;
- the queue lane in front of the grille;
- the hall aisle between the bins and the elevator;
- market: past the new checkout to the coolers.

The guards confirm that these block:

- the grille and its north end;
- the elevator glass;
- the cooler wall;
- the liner glass and the S door glass;
- the liner side of the ramp top;
- the ramp outer wall from the lounge;
- the WA rim guards at 0.45.

## Builds and shots

- **lane-b:** `node tools/build.mjs` succeeds. A lane-b-only shot prints only the known "[module campusNorth]" error (request #12).
- **TEST** (lane A shell):
  - `git archive origin/test/merge-a-b` was unpacked into `/tmp/claude-0/s/203145362774/scratchpad/test`, with the new `curry-student-center.glb.js` and `curry-student-center.js` copied over it.
  - Built with `node tools/build.mjs --out=…/scratchpad/dist_r6t`.
  - All shots there printed no page errors.
- **Raw shots:** `/tmp/claude-0/s/203145362774/scratchpad/r6shots/t_*.png`.
- **Compare images** (git-ignored, photo | game), in `research/raw/interiors/curry-student-center/user-2026-12-22/`:
  - `r6cmp_p1_foodcourt`, `r6cmp_p2_market`, `r6cmp_p3_mstation`, `r6cmp_p4_canopy`;
  - `r6cmp_p5_wa_stair` (lead pose), `r6cmp_p5b_wa_north` (the same spot looking at the north end);
  - `r6cmp_p6_wa_door`, `r6cmp_p7_wa_long`, `r6cmp_p8_portal`;
  - `r6cmp_sb_ramp`, `r6cmp_sb_lounge`, `r6cmp_elev_vest` (game only).
- **Pose changes.**
  - p7 is shot from (−5.2, 16.9) on the bump: the lead's (−6, 12.5) is outside the WA L.
  - p3 is shot from inside the market at (12.2, 49.1): the lead's (13, 50.5) is 0.2 m from the corridor wall.
