# Curry L1 r6.1 change list (lead, 2026-12-22)

This list is for the next L1 specialist. It is based on r6, which was accepted (`review-r6.md`).

The user now says: "其他的你不要问我，你自己去找设计图，或者说俯瞰图" (don't ask me anything else; find the design drawings or aerial views yourself), and "所有权限都开给你" (all permissions are open to you). So the lead decides the open questions Q1–Q6 of `review-r6-photos.md` §9 from the sources below. Anything with no source is marked **NOT FOUND** and is not built.

**Files you own:**
- `assets/blender/interiors/curry-student-center/zone_l1.py` (and `materials.py` only if unavoidable);
- `research/interiors/curry-student-center/tools/walktest_r5.py`;
- `src/world/interiors/curry-student-center.js`;
- the blend, GLB and glb.js.

Do not touch `l2_*.py` or `zone_l2.py`, which belong to another agent.

**Tool rules:**
- Wrap Blender in `flock /tmp/neu-blender.lock`.
- Run screenshots with `SHOT_SLOTS=1`.
- Mark the notes `r6.1-l1-notes.md` with READY FOR REVIEW when done.

The frame is the plan frame (u, v) of `georef.py`: W(u,v) = (127.4, 113.5) + u·(0.8814, −0.4724) + v·(−0.4724, −0.8814).

---

## 1. Seam with Ell + red-canopy entrance (P1, biggest item)

### 1.0 Decision: v_P = 66.0 (± 1.5) confirmed

The seam is the north face of the CSC portal frame. Ell's `WALK_TUN_` starts at 65.95.

Evidence, checked by the lead:
- **Outer doors at v 57.9–61.0 on the west face u 2.3.** Source: request #42 / Ell `r3-brief.md` §3.1. Two Street View trekker headings plus the OSM entrance vertex (2.3, 58.7) on Blackman w88153153 agree.
- **Photo 8** (user 2026-12-22) is taken inside the portal, looking south (−v).
  - The right wall of the frame is the west wall (u ≈ 2.2–2.7).
  - The inner sliding doors are 5–7 m straight ahead.
  - The bronze plaque on the beige brick is seen through them.
  - So the doors' centre is v ≈ 59.5, giving portal v ≈ 64.5–66.5.
- **The PCA plan is silent north of v ≈ 56.95.** The image is cut at px x = 0.
  - Its "diamond" (v 52.4–57.0) touches that cut edge, so it is no evidence against a vestibule at v 57.9–61.
  - The georef error at the image edge is ≈ 1–2 m.
  - The residual conflict (plan diamond vs Street View/OSM, ≈ 5 m) is noted here. Make the whole entry group **parametric on one constant `V_ENT = 57.9`** (the vestibule's south wall) so it can be shifted later in one edit.

### 1.1 Remove or replace (r5.1/r6 pieces)

- **Old portal.** Remove `TUN_*` and `COL_tun_door` at u 6.6–10.0, v 57.33. Close that stretch of the north liner as plain `wall_paint`.
- **Old BOOKSTORE front.** Remove `BK_*` (glass, door, sign) at u 11.0–16.2. Plain liner, with the red band continued. The info/map walls stay where they are.
- **Old canopy vestibule in the plan diamond** (u 2.45–4.81, v 51.95–57.255):
  - remove `WL_e1`'s door gap (the lane A canopy door moves north, #42(a));
  - remove the `VS_*` screen;
  - remove the brick and plaque at v 52.0;
  - remove `FL_vest*`.
  - The area becomes the corridor's west end: dark corridor floor, ceiling, and a red band along the E1 liner u 2.45.
- **Keep the enclosed NS stair** (u 2.35–7.3, v 48.1–51.9). It is a plan item.

### 1.2 New Curry pieces north of the party liner

The party liner is at VF 57.255. Walls are 0.2 thick, floor L1 0.15, ceiling 2.7 (Ell's tunnel ceiling, `r3-brief` §3.1).

| piece | position (u, v) | look / source |
|---|---|---|
| Party-liner opening (lobby ↔ corridor) | u **6.0–9.5** on v 57.255, full height to 2.7 | #42(b) asks lane A to open u 2.3–9.5. Photo 4: the corridor is seen behind the screen's right fixed leaf. Photo 8 left: the open space east of the vestibule. |
| Vestibule floor | triangle (2.45, V_ENT) – (5.8, V_ENT) – (2.45, 61.0), extended to the outer-door jambs | brown ribbed mat (reuse the r6 `FL_vest` code), photo 4 |
| Vestibule south wall | v = V_ENT, u 2.45–5.8, h 3.3 | beige brick (`wood_light` + joints) + bronze plaque at u ≈ 4.6 facing +v (photo 4 right wall, photo 8 through the doors) |
| West wall with outer doors | u 2.45, v V_ENT–61.0 | glazed outer doors with a STANLEY caution decal. Visual only: the teleport is the door, so no collider gap is needed. Photo 4. |
| **Inner screen, diagonal** | from SE (5.8, V_ENT) to NW (2.7, 61.0); faces NE (lobby side) and SW (vestibule side) | IF-1: `build_vestibule(inner_line=((5.8, V_ENT), (2.7, 61.0)), door_span=...)` with the 2.4 m sliding opening centred on the line (along-line 0.95–3.35 of 4.35 m), leaves drawn open. ELEVATORS sign on the SE fixed leaf, a stone pier where it meets the brick. Photo 4 shows the screen ahead and oblique when entering eastward. Photo 8 shows the sliding doors ahead with the plaque behind and the fixed leaf to their right receding west. Only a diagonal line fits both (the plan's "diamond" shape). |
| Lobby floor | u 2.7–9.5, v 57.3–66.0, outside the vestibule triangle | dark-grey plank carpet with dark and red strips (photo 8) |
| Lobby west wall (CSC wall) | u 2.45–2.7, v 61.0–66.0 | red, white CSC roundel "You are in Curry Student Center", "TU Northeastern Tunnels Key" list (11 rows of short white bars, not text), fire pull. Faces +u. Photo 8. |
| Painting | west wall, between the CSC panel and the vestibule (v ≈ 61.3–62.8) | white field, a tall framed canvas. Abstract only, no copy of the art. Photo 8. |
| Bins + water station | bins at (5.95, 61.2) by the stone pier; blue bottle filler on a wall stub at u 6.0–6.6, v V_ENT, facing +v | photo 8 |
| **Portal frame** | u 2.7–6.0, v 64.8–66.0, opening 2.6 m high | red jambs + header, red LED strip on the header's underside. **Open: no COL across it, no door leaves** (Ell owns the held-open grey leaves north of it). Photo 8. |
| Lobby north wall | v 66.0 (south face 65.8), u 6.0–9.5 | white, with the **BOOKSTORE Curry door** u **6.3–9.0**: closed glass double door + BOOKSTORE sign facing −v (photo 27 / bookstore-research §4). Exact width NOT measured, so keep this value. |
| Lobby east wall | u 9.5, v 57.255–66.0 | white wall, plain |
| Ceiling | lobby 2.7 (2×4 tile + linear LEDs), vestibule 3.3 with recessed downlights | photos 4, 8 |

### 1.3 Walking and teleports

- **Walkable:**
  - `WALK_` lobby u 2.7–9.5, v 57.255–**66.0**, overlapping Ell's tunnel walk (Ell starts at 65.95);
  - the vestibule triangle;
  - the opening to the corridor.
  - Colliders on the walls only. No COL across the portal or the opening; the sliding opening stays clear.
- **Canopy door** in `curry-student-center.js`:
  - `in` = W(3.4, 59.0) at L1, yaw facing +u then the screen. Use yaw = `-1.079` (+u) as the other doors do.
  - `out` stays at lane A's current door (v 52) until #42(a)/#43 are done; add a comment saying so.
  - Recompute both with the pose helper and check that `in` is inside the triangle.
- **Walk test (`walktest_r5.py`):**
  - replace "tunnel door blocks" with **"portal passes"** (a ray/capsule from (4.3, 63) to (4.3, 66.0) is free);
  - add "lobby ↔ corridor" (from (7.7, 60) to (7.7, 55));
  - add "vestibule → lobby through the sliding opening";
  - keep the rest. Target: all pass.
- **Note for the game build:** in-game, lane A's colliders still fill this area (Blackman base, the Curry north wall) until #37/#38/#42 are done. TEST shots will show walls there. That is expected; it is not a Curry bug.

### 1.4 Info desk (Campus Crossroads)

Photo 4 shows it ahead through the sliding doors. It is not moved: there is no metric source. Keep r6 §4.4, the purple Crossroads wall at u 17.5–20.4.

---

## 2. Starbucks wider (user: "把星巴克做宽一点", make Starbucks wider): Option A

**Decision: Option A.** Option B is NOT FOUND, so it is not built.

Sources:
- The PCA plan's Starbucks is 10.45 m deep (purple wall `sb_w` v 10.53, plan south line v 0.1).
- Lane A's storefront back wall is at v 3.0 (TEST b78737a, `ARC_D = 3.0`).
- Keeping the plan's interior depth behind the storefront moves the north wall by +2.9.
- The OSM Starbucks POI (38.1, 7.1) lies in the bar area either way.
- Area 1 north of it (plan, closed, not modelled) has no photo or content to lose.

Changes:
- **North wall** (`WL_sbw` / `sb_w`) to **v 13.5** for **u 24.6–38.9**, plus a new return wall at **u 24.6**, v 10.53–13.5. The western part u 15.8–24.6 stays at v 10.53, next to `shops_back_b` 23.98–24.55. The room becomes an L. The ceiling `CE_sb` follows.
- **Undo the r6 compression.** Instead of `SQ()` squeezing the fit-out into v 3.35–10.42, **translate** the plan fit-out by **SB_DV = +2.9**:
  - ring centre (31.58, 6.47 + 2.9 = **9.37**);
  - restore the r5.3 radii from `plan.json sb_ring`: R = `r_counter_px`/SCALE ≈ 2.265; ramp r_in = R + 0.15, r_out = `r_ramp_out_px`/SCALE − 0.1;
  - the platform polygon, the stair north of the ring, the back bar + service counter, menus, letters, coffers and pendants all move +2.9.
  - The navy pillar and the TV column also move +2.9, to v ≈ 7.8. Check that the TV column does not land on a booth.
- **Clearances.** The ramp's outer wall must be ≥ 0.3 m from the liner v 3.35. With +2.9 its south extreme is ≈ 9.37 − 3.2 ≈ 6.2, so this holds. The stair north of the ring must end ≥ 1.0 m before the new north wall (13.5).
- **Lounge.** Booths stay along the liner v 3.4–4.0, split at the S door u 24.3–26.5. Spread the lounge tables over v 4.5–9.0 west of the ring and in the western leg (u 15.8–24.6). Keep a 1.5 m clear path from the S door `in` (147.61, 0.15, 97.45) to the ramp foot and to the corridor/food-court exit.
- **Walk test.** Add "S door → bar platform via ramp" and "S door → food court".
- **Option B** (afterHOURS / Starbucks east to u 47): the plan east of u 38.9 is NOT FOUND (under the PCA logo) and there is no interior photo. Not built. Recorded for later (r4 packet room `starbucks_afterhours` + OSM).

---

## 3. "M" station (photos 2, 3)

**Decision: build it** at **u 10.7–14.1, v 50.2–53.6**.

Sources:
- The plan's `market_w` line at v 53.6 and the dropped `counter_l` footprint.
- Photos 2/3: between the market's black slogan columns and the corridor, at the market's west end.

Changes:
- The corridor narrows back to the plan line v 53.6 **only** for u 10.7–14.1. Everywhere else the r5.2 widened corridor stays.
- Look:
  - a black faceted/geometric counter front;
  - a stainless sneeze guard;
  - a back wall in pink/red with a large white "M";
  - a "Pickup" shelf at the corridor end;
  - a roll-down grille housing facing west.
- Colliders on the counter only. The corridor keeps ≥ 2.5 m clear at the narrow point (v 53.6 → 57.255 = 3.65 m).

## 4. Food-court bay names (photo 1 + OSM + NEU News 2026-01-30)

Keep the two photo-1 bays:
- Sal's PIZZA: v 34.95–40.98;
- JUICYGREENS / d'angelo: v 28.97–34.95.

Fill the next three bays south (between the row_e columns), in the same sign style (dark band + white letters, 0.5 m caps):

| bay (v) | name | source |
|---|---|---|
| ≈ 23–28.97 | **KIGO KITCHEN** | OSM POI (21.1, 25.7); NEU News 2026-01-30 "Kigo Kitchen next to Popeyes" |
| ≈ 17–23 | **POPEYES** | OSM POI (22.0, 21.6) |
| ≈ 11–17 | **CHOOLAAH** | OSM "Chaat House" (22.7, 16.2); NEU News 2026-01-30: Choolaah Indian BBQ replaced it |

Use the exact column v values from `row_e`. Use the existing materials and no logos.

## 5. Specialist's other questions and minor items

- Elevator (Q4): keep it as built (r4 QP `elev_atrium` + photo 1).
- Microwave counter (Q5): **NOT FOUND**. Only photo 5 shows it, and the position is not resolvable. Not built.
- ATM: OSM puts the Bank of America ATMs at u 35.5–36, v 56–58 (the exit vestibule's north side). r5.2 has it at u 28.6–30. **Optional, low priority:** move the niche to the exit vestibule's north wall (`exit_vest_n`), away from its door gaps. Skip it if it costs more than ~200 tris.
- Optional, only if the budget allows: §2.7 Coke ads and §5.5 carpet patches.

## 6. Canopy door height → lane A request #43

The interior is flat at L1 0.15 (user: no steps inside; photo 4 shows a level mat). Lane A's door group is sunk to y −2.14. This is requested from lane A as **#43** in `requests.md`. Nothing to do in Curry except the `out` comment in §1.3.

## 7. Budget and acceptance

- **Budget:**
  - ≤ 55k tris (r6: 52.5k), so compensate. Removing the old portal, store front and vestibule frees ~1.5k. Keep the painting and roundel as low-poly cards.
  - ≤ 22 materials. Reuse; add one only for the M-station pink if `neu_red` won't do.
  - GLB < 3 MB.
- **Acceptance:**
  1. Walk test all pass, including "portal passes", "lobby ↔ corridor", "S door → ramp → platform", and the M-station clearance.
  2. `node tools/build.mjs` OK, with only the known errors.
  3. Lane-b shots:
     - photo 8 pose: from (4.3, 66.5) yaw toward −v. Ell's part may be missing.
     - photo 4 pose: from (2.6, 59.4) toward +u.
     - Starbucks lounge and ramp.
     - M station.
     - Food-court row.
  4. Compare images go to `research/raw/interiors/curry-student-center/user-2026-12-22/r61cmp_*` only (never commit).
  5. Notes `r6.1-l1-notes.md` READY FOR REVIEW, listing every position with its source.
