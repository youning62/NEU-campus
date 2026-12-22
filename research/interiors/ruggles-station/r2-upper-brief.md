# Ruggles r2: upper level (C, "2楼") rework brief (lead, 2026-12-21)

All frames, levels, rules and ownership are as in `zone-common.md`. The model is still **pre-2025**.

## 0. Inputs
- **User statements (2026-12-21):**
  1. "第二层应该是没有玻璃的": the upper level has **no glass walls**.
  2. "有个 Dunkin' Donut": there is a Dunkin' Donuts.
  3. "2楼应该是没有和通道平行的楼梯的……orange 地铁站里面下去到地铁乘车点的楼梯是平行的，去到巴士车站以及另外的楼梯都是向两侧展开的": **no flight runs parallel to the passage** (the vault walkway). The one exception is the Orange Line flights inside the paid area. Bus stairs and the others leave **sideways, opening to both sides**.
- **Photos:** `research/raw/interiors/ruggles-station/user-2026-12-21/upper-01..05.webp`.
  - They come from Yelp, MapQuest, Foursquare, Huntington News and an unknown source. They are reference only: **never commit them or crops of them.**
  - Compare images that show them stay in `.agent/` or `research/raw/`. Only game-only shots may go in `research/`.
- **Lead prep, already done:**
  - Palette (`materials.py`, still 20 keys):
    - `vault_panel` is now #c2c2bd (light corrugated metal);
    - `steel_green` is now #55759b (blue steel trusses); the key name is kept;
    - new keys `dd_pink` #e0207c and `cs_green` #1f9a52;
    - retired keys alias to survivors: `shutter` → `fascia`, `shop_orange` → `mbta_orange`.
    - A scratch build of the current zones runs (18 materials used).
  - Request **#36** was appended for lane A's glass walls.

## 1. Camera poses (solve before modelling; confirm with a matched game shot)
- Notation: plan (U, V) and world (x, z); eye at C + 1.6.
- Yaw uses `tools/shot.mjs` degrees. Along the vault toward Columbus is 198.7; toward Forsyth is 18.7. Perpendicular to the vault is 288.7 (NE side) and 108.7 (SW side).
- "Est." means the lead's estimate. The specialist who owns the photo solves it properly: put the photo and the game shot side by side and iterate until the listed anchors line up within about 1 m. Record the final pose in your notes.

| photo | what / anchors | pose (U, V) → world (x, z), yaw, pitch | status |
|---|---|---|---|
| upper-01 | Looking SE down the vault (bridge, then SE extension) to the fan lunette. **Dunkin' kiosk on the RIGHT (SW side) with its front facing NE onto the walkway**, queue stanchions along that front. OL "RUGGLES" map totem in the left foreground (NE side). Freestanding dark display boards down the middle-left. Wooden bench on the left side. Hanging "COLUMBUS AVE. / BUSES" sign and yellow "BUSES / ROUTES" signs. | est. (41.5, 38.5) → (−0.21, 355.48), yaw 198.7, pitch 5, hfov ≈ 70 | Lead check: the game shot from this pose puts our Dunkin' box **in the middle of the walkway**. It must move to the vault's SW edge (see Z4). |
| upper-02 | SE extension under the **glazed** vault, looking SE at the fan lunette. A coloured relief or mural band spans the **open** end portal, with trees and the street visible below it. OL totem in the right foreground. Dark round columns on the left. | est. (Uc(92)+2.5, 92) = (14.4, 92) → (21.01, 411.59), yaw 198.7, pitch 20–25 | to solve (fitout-r2) |
| upper-03 | Looking SE along the vault from near the Forsyth end. **Hanging oars/paddles** (long shafts, flat blades; blue, teal, red, orange, white, black-and-white striped) at many angles. Rolled-down shop shutters under a low soffit on the LEFT (NE side). Dunkin' far right. Light blue-grey round columns. Sloped clerestory skylights with blue trusses on both sides. Twin-globe pendant lamps on the ridge. | est. (55.0, 16.5) → (−7.36, 330.67), yaw 198.7, pitch 15–20, wide lens (hfov ≈ 90) | to solve (shell-r2: vault, clerestory, columns; fitout-r2: art, shutters) |
| upper-04 | A row of **6 freestanding fare vending machines** ("Tickets", light strip on top, green screens). A **round white CUSTOMER SERVICE booth** with a green band, at the row's far (left) end. "ENTER" sign. Escalator behind a parapet with a mesh fence at the right edge, just past the nearest FVM. LOW flat ceiling of exposed steel trusses with yellowish fluorescent strips. | Unsolved. Constraint: the escalator is ESC137 (head at (24.8, 20.5)) or the Forsyth ESC138, and the FVMs are near OSM node (38.0, 19.4). Try both. | to solve (fitout-r2) |
| upper-05 | Large directional sign "← NORTHEASTERN UNIV / COMMUTER RAIL (purple) / ORANGE LINE (orange) / BUSWAY →" on a fascia beam over an arcade of **shuttered shops** (left). Brick pavers. Blue-grey columns. The flat truss ceiling (yellow fluorescent strips, right) meets the vault with the oars (top left). Dunkin' logo and a glazed booth in the right middle distance. | est. (50, 28) → (−2.24, 342.12), yaw 227.6; low confidence | to solve (fitout-r2, with shell-r2's ceiling junction) |

## 2. Stair bearings vs the vault axis (data: `circulation-geometry.json`)
- The vault axis bearing in UV is 119.0° (direction (−0.553, 1)).
- "rel" is the angle between the flight and the axis: 0 = parallel, 90 = perpendicular.

| flight | top → foot (U, V) | rel | rule | verdict |
|---|---|---|---|---|
| S_OLN / ESC137 | (24.5, 22.6) → (41.0, 22.2) / (24.8, 20.5) → (42.07, 20.08) | 61 | OL, paid: exception | keep |
| S_OLS / ESC136 | (11.7, 21.0) → (−4.79, 21.61) / (11.8, 23.3) → (−5.46, 23.94) | 61 | OL, paid: exception | keep |
| S_CR | (12.7, 37.2) → (−3.77, 38.13) | 61 | "other": sideways | Keep for now. The CR island is only 7.6 m wide (V 33.9–41.5), so a flight turned 29° more would leave it. **Q-r2-B** to the user. |
| S_BUSA | (44.2, 51.3) → (52.17, 51.46) | 61 | bus: sideways, perpendicular | **change** |
| ESC135 | (24.5, 51.8) → (15.37, 52.06) | 61 | bus: sideways, perpendicular | **change** |
| S_BUSB | (30.1, 71.7) → (38.07, 71.45) | 61 | bus: sideways, perpendicular | **change** |
| S_FORSYTH / ESC138 | (60.05, 13.8) → (64.04, 6.58) / (54.16, 15.04) → (58.78, 6.66) | **0** | "other": parallel violates the rule | **Conflict.** The July 2021 Commons photo shows the escalator descending straight out the NW end, parallel to the vault. **Q-r2-A** to the user. Keep until answered. |
| S_COLUMBUS | (1.72, 110.3) → (1.72, 119.7) | **29** | "other": sideways | **change** |
| S_OLEXIT | grade → P, outside the upper level | n/a | | keep |
| elevators | | n/a | | keep |

## 3. Change lists

### Z2 circulation-r2 (prefix VC_; zone reopened; run first, because the shell reads its json)
1. **S_BUSA:** perpendicular to the vault, on the NE side.
   - Direction (+0.875, +0.484); yaw down-run 288.7.
   - Head on the NE edge of the busway landing or bridge at C. The foot lands on lane A's bus platform A (V 50.6–57.7, B = 0.25).
   - Lead sketch: head ≈ (Uc(49.5) + 7.35, 49.5) = (42.7, 49.5), foot ≈ (49.7, 53.4).
   - The head must sit on deck, not over the V 48 face. Choose the V so the whole run and a 1.5 m landing at the foot lie on platform A.
2. **ESC135:** perpendicular, on the SW side.
   - Direction (−0.875, −0.484).
   - The foot must land on platform A at V ≥ 51.3 (0.7 m margin), so the head sits at V ≈ 57: head ≈ (23.9, 57), foot ≈ (15.5, 52.4).
3. **S_BUSB:** perpendicular, on the NE side of the bridge.
   - Lead sketch: head ≈ (31.9, 69), foot ≈ (38.9, 72.9) on platform B (V 67.6–77).
   - Keep or move E728 so the head and E728 don't clash.
4. **S_COLUMBUS:** turn it sideways at the SE extension.
   - Its head sits on a side edge (U = Uc(V) ± 7.35, V ≈ 100–108). It runs perpendicular and descends to the grade plaza.
   - Use the OSM steps/footway ways at the SE end to pick the side. If OSM shows steps on both sides, build one flight to each side ("向两侧展开").
   - Keep 27 risers or fewer, as now.
5. **Do not touch:** the OL flights, S_CR (Q-r2-B), Forsyth (Q-r2-A), the elevators, S_OLEXIT.
6. **Holes and headroom.**
   - The bus and Columbus flights descend outside the deck band, under lane A's main roof (soffit 7.8 → headroom is fine) or in the open. Z3 is not involved.
   - Cut deck holes only where a head eats the deck edge. Publish them as `well_*` rect_uv for shell-r2, as before.
   - Check that every flight clears lane A's bus-platform kerb and shelters (the plan.json platform polys). The OL/CR wells are unchanged.
7. **Lane A colliders.** Every new flight crosses a lane-A outline: bridge or SE-extension sides, 0..9, collider segments.
   - Same limit as #30/#31/#33. State in your notes which flights are blocked in game until lane A opens them.
   - walktest.py does not model lane A; it remains the acceptance test.
8. **Door anchors (lead applies them; put the new values in your notes):** `bus_a`, `bus_b` and `columbus` out/in follow the new feet and heads, with the out point 2.5–3 m past the foot on the platform or plaza, facing up the run.
9. **Routes.**
   - Rewrite the bus and Columbus routes in `circulation-routes.json`, both directions, with guards off each flight mid-run.
   - Re-run all four route files. Today the total is 94/94.

### Z1 shell-r2 (prefix SH_)
1. **Remove ALL glass at C.** That means:
   - `SH_edge_sw/ne` glazing on the U faces of the main deck;
   - `SH_head_sw/ne` at the Forsyth head sides;
   - `SH_nw_*` and `SH_nw_door_transom` on the NW face toward the upper busway;
   - the transparent `glass` infill of the bridge "mesh" rails.

   Replace each with **open bays**: blue steel posts and head beams (`steel_green`, now blue), plus a 1.07 m guard wherever there is a drop. The guard is a vertical-bar balustrade (`grille` bars at about 0.3 m with a stainless top rail; no `glass`).

   Keep an open door bay at the `upper_busway` anchor. Leave the colliders as they are now, or as guards where a drop exists. Photo 01 shows tall grid-framed open bays on the sides: use a light grid of blue or dark bars, not panes.
2. **Vault skin.** Light corrugated metal (`vault_panel`, now light grey) between white ribs.
   - Add the light diagonal truss bracing between the ribs (photos 01/03, thin `steel_white` tubes).
   - Add twin-globe pendant lamps on the ridge about every 9 m (`light` globes plus a `stainless` stem).
   - Corrugation may be a texture-free trick (fine longitudinal lines), but only within the budget.
3. **Clerestory.** On both sides between the vault springing and the flat roof: sloped skylight bands with blue steel trusses (photos 01/03). The skylight surface uses `light` or `sign_white` (emissive sky look), NOT `glass`.
4. **SE extension** (V > 89.8):
   - Drop the dark vault panels there so lane A's glazed vault reads (photo 02).
   - At the SE end, add the coloured relief or mural band over an **open** portal under the fan lunette (lunette stays lane A's).
   - Lane A's SE-end glazing is request #36. Lane B must not cover it with a fake wall.
5. **Columns.** Light blue-grey round columns (`stainless` is acceptable).
6. **Flat truss ceiling zones** (main deck, photos 04/05): keep the low truss ceiling. Add yellowish fluorescent strip lights (`light`) along the trusses, and make the junction where the flat ceiling meets the vault read as in photo 05.
7. **Rebuild after circulation-r2** publishes its json (new well rects or head cut-outs on the bridge and SE extension edges).
8. **Routes.** `shell-routes.json` must still pass in full.

### Z4 fitout-r2 (prefix FX_)
1. **Dunkin' Donuts** (photo 01): rebuild as a kiosk on the **SW edge of the vault walkway**, near OSM (32.7, 44.5) but clear of the walkway (the lead's game shot shows the current box blocking it). Features:
   - **front facing NE** onto the walk;
   - white or cream walls;
   - big lit sign on white: orange "DUNKIN'" plus pink "DONUTS" (`dd_pink`), orange rim, cup logo;
   - shop window band (small `glass` shopfront panes are fine; these are not walls);
   - queue stanchions with belts along the front;
   - "WELCOME TO THE BAKERY" A-frame sign.
2. **Customer service and FVMs** (photo 04): replace `FX_fvm_wall` / `FX_cs_*` with:
   - **6 freestanding FVMs**: about 0.9 × 0.7 × 1.95 m, grey or stainless body, light strip on top, "Tickets", green screen;
   - a **round CUSTOMER SERVICE booth**: r ≈ 1.2 m, H ≈ 2.6, white, `cs_green` band at the base, sign band, one window, at the row's far end;
   - an "ENTER" sign at the gate line.

   Solve photo 04's pose first, then place them. Keep the FVMs on the unpaid side.
3. **Hanging art** (photos 03/05): replace the thin tubes with **oars/paddles**:
   - shaft 3–4 m, blade about 0.8 × 0.15 m;
   - colours blue / teal / red / orange / white / black-white stripes, using the palette (map teal and blue to `steel_green`, now blue);
   - many angles, hung from the vault from the Forsyth end to past Dunkin';
   - lowest point at C + 4.0 or above.
4. **Shutters:** NE shop row and the photo 05 arcade shopfronts become rolled-down shutters (`fascia`) under a low soffit or fascia beam.
5. **Totems:** OL map totems (rounded black frame, orange "ORANGE LINE" top band, "RUGGLES" bottom band, map panel) in photo 01 (NE side near Dunkin') and photo 02 (SE extension, SW side).
6. **Display boards:** 3–4 freestanding dark-framed boards, about 3 × 2.5 m, down the middle-left of the bridge walk (photo 01).
7. **Benches:** wooden benches along the bridge sides (photo 01).
8. **Hanging signs:**
   - "COLUMBUS AVE. / BUSES" (white, arrows);
   - yellow "BUSES / ROUTES" (`tactile`);
   - photo 05's long fascia sign: "← NORTHEASTERN UNIV / COMMUTER RAIL (`cr_purple`) / ORANGE LINE (`mbta_orange`) / BUSWAY →".
9. **Bins:** keep the round stainless bins.
10. **Routes.** `fitout-routes.json` must still pass in full. Gate routes are unchanged unless the fare line moves.

## 4. Budgets and acceptance
- **Budgets:**
  - Total ≤ 150k tris (today 48.3k). Suggested r2 adds: shell +25k, fit-out +20k, circulation +5k.
  - ≤ 20 materials (20 keys exist).
  - GLB < 3 MB (today 2.77 MB). If it goes over, decimate the vault truss bracing first and keep all text at low resolution (`G.utext(res=2)`).
- **Each specialist delivers:**
  - the photo-matched game shot(s) for its photos, with poses in the notes;
  - walktest on a 4-zone scratch build (all four route files, 0 failures);
  - `READY FOR REVIEW` at the top of `<zone>-notes.md`, with an "r2" section.
- **Order:**
  1. circulation-r2 first (it publishes the json);
  2. shell-r2 and fitout-r2 can start in parallel at once; shell-r2 does its final build after circulation-r2's json lands;
  3. the lead reviews, then re-exports with the two-pass build.

## 5. Open questions for the user
- **Q-r2-A (Forsyth):** The July 2021 photo shows the Forsyth escalator and stair descending straight out the NW end of the vault, parallel to it. Keep them, or turn them sideways?
- **Q-r2-B (Commuter Rail stair):** S_CR runs along the CR platform, like the OL stairs. It can't turn sideways without leaving the 7.6 m island. Is it treated like the OL stairs (kept)?
- **Q-r2-C (Columbus Ave end):** one sideways stair or one on each side? (Default: follow OSM.)
- **Q1 (carried over):** fare-gate orientation and paid-area extent.

## User decisions (2026-12-21, relayed by the coordinator)
- **Keep all stairs as the photos show them.**
  - Q-r2-A: Forsyth S_FORSYTH and ESC138 stay straight out of the NW end.
  - Q-r2-B: S_CR keeps its current bearing.
  - Q-r2-C: S_COLUMBUS stays straight out of the SE end (`VC_COLUMBUS=side` stays off).
- The SE-extension totem must not block the walkway; it now stands against the SW rail, turned 90°.
- The walkway width on either side of the photo-01 display boards must be equal; the boards are now on the vault axis.
- Every item gets a "does it make sense" check: no blocking, signs readable from where people come, no blank faces.
- r2.1 exported 2026-12-21: 50,369 tris, 20 materials, GLB 2.94 MB, walk test 114/114.
