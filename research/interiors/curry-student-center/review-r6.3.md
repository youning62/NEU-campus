# r6.3 small fixes (O-E1 part, O-C1) and r6.4 task list: lead review (2026-12-23)

**Verdict: ACCEPT what was done.** That is the removal of Ell's 2.30 throat header and its frame posts, the Curry
`VS_band`, and the `ell-hall.js` comment. The specialist was right to stop before moving `throat_E` and the leaves: my
O-E1 recipe in `review-r6.2.md` was wrong. A second view confirms the door line, so the throat is rebuilt in **r6.4**
(task list in §3).

## 1. Checks, rerun by the lead on the shared r6.3 exports

| check | result |
|---|---|
| Curry `walktest_r5.py` | **83 / 83** |
| Ell `walktest_r3_int.py` / `walktest_tg.py` | **55 / 55** / **24 / 24** |
| In-game `walk_game_r3_int.mjs` (specialist log `.agent/ell-r63/game.log`) | **14 / 17** |
| Budgets | Curry 50,553 tris / 21 materials; Ell 26,357 tris / 20 materials |

In-game details:
- both CROSS-SEAM routes pass;
- SEAM PROBE CLEAN;
- the 3 failures are the known lane A #44 set.

Rulings on what was done:
- **`throat_header` + `throat_frameW/E` removed: ACCEPT.** Photo 27 (U27) shows the strobe and the upper west wall directly behind the red frame. The only white band in the throat is the door head at the door line (§2). Photo 8 now matches at the top: the red soffit and the red LED line.
- **`VS_band` (+16 tris, `neu_red` 2.70–2.80, `wall_paint` 2.80–3.00, lobby side of the screen): ACCEPT.** The p4 compare closes O-C1.
- **`ell-hall.js` comment: ACCEPT.**
- I withdraw the `throat_E` / leaves part of O-E1 in `review-r6.2.md` ("proud part north of VP+1.0, leaves north of that"). The rebuild below replaces it.

## 2. Door line: ruling (I checked photos 27, 26 and 33 = photo 8 in `research/raw/interiors/ell-tunnel/user-2026-12-22/`)

**Photo 27, crop of the portal, my own check on the specialist's camera solve:**
- Camera at Curry (5.03, 61.33), eye 1.77, f 1267 px at 2000 × 1125, horizon at row ≈ 540 from the frame base.
- **The two grey leaves are held open toward Curry.**
  - The closers and the white head band are at the far end; the free edges with the push bars are near the camera.
  - The dark entrance mat runs from the frame to the door line. The patterned tunnel carpet starts there.
- My floor-ray depths:
  - the door line (mat/carpet edge, full-res row ≈ 758): Z 10.3, i.e. **v ≈ 71.6**;
  - the west leaf's free edge (row ≈ 790): **v ≈ 70.3**, so the leaf is ≈ 1.3–1.4 m long, half of a ≈ 2.8 m opening;
  - the door head: ≈ 2.18 m above the floor (**y ≈ 2.33**).
- The specialist's fit gives 71.9–72.8 and y 2.38. Both are within ±0.5 m.
- **Lead value: door frame v 71.55–71.70 (VP + 3.05 … + 3.20).**
- The window beside the radiator, just north of the leaf, is the steel-stair window (SV 71.8–72.9). It starts right at the door line, which agrees.

**Photo 26** (in the tunnel, looking north):
- The steel-stair window is at the camera's left edge, and the open store entrance (folded glass leaf) is at its right edge, roughly opposite.
- No doors are in view. So the camera stands north of the door line.
- The store entrance lies **north of** the door line, opposite the window. It is **not** at VP + 1.7 … 3.7, which would straddle the door line.

**Photo 8** (from the tunnel, looking south):
- The white wall at the far left meets the red jamb's inner face in the **same plane**.
- There is no surface standing out in front of the jamb, so there is no proud east wall south of the camera (v ≈ 70.7).

**Ruling: CONFIRMED.**
- One double door stands at **v ≈ 71.6** (VP + 3.1 ± 0.4), and its leaves are held open toward Curry.
- From the frame to the door line, the throat is a plain passage on a dark mat.
- The store opening is north of the door line.
- Ell's r3 reading of U27 ("leaves just inside the frame, east wall 0.4 proud") is superseded.

**Opening width.**
- Photo 27 shows a white strip of the portal wall between the CSC wall corner and the frame's west jamb. In the crop, the base of the jamb's inner face runs straight on into the throat's west wall, at the fire strobe.
- The U27 fit puts the west jamb face at **u 3.16**, giving an opening of **2.84 m**. This agrees with report §8 ("≈ 2.6–2.8") and with the leaf length.
- **Ruling: west jamb / throat west face at u 3.16 (M) from PORTAL_V0 to the door line.** North of the door line the tunnel west wall stays at U_W 2.70 (U22 solve, SV openings), unless the r6.4 check below shows otherwise.

**Red ceiling.**
- In photo 27 the lobby ceiling next to the portal wall is **red**, flat, with downlights, and **higher** than the frame. The white portal wall rises above the header to it.
- Same camera: the header underside is at y 2.60 (consistent with ours), and the ceiling line on the portal wall plane (row ≈ 225) is at **y ≈ 3.45**.
- Photo 8 puts its south end at the LED bulkhead end, V + 8.4. That is also where the red/white change on the west wall is.
- **Ruling (M):** over the lobby from v V + 8.4 to V_P, across its full width (u 2.7 to the purple wall), the ceiling is red at **y 3.45**. A red bulkhead face drops from 3.45 to 2.7 at v V + 8.4. Optional in r6.4 (budget allowing; ≈ 50 tris).

**Side note, not in r6.4:** photo 27 shows the BOOKSTORE Curry entrance **open**: glazed sliding doors, store interior, a lit sign on a white fascia. It stays closed in the game, because the store interior is not modelled. Noted for later.

## 3. r6.4 task list (2 specialists, can run in parallel; Blender `flock …`, shots `SHOT_SLOTS=1`, no git)

### Task E4: Ell throat rebuild (`zone_tunnel.py`; walk tests; `plan.json` `tunnel_r3` notes only)
1. **Remove** `throat_E` and `COL_TUN_throat_E` (u 5.6–6.1). **Remove** `throat_leaf*` and `throat_vision*` at VP + 0.36.
2. New constants, each with `# src:`:
   - `DOOR_V = (VP + 3.05, VP + 3.20)`: photo 27 floor-ray v 71.6, U27 fit 71.9–72.8, steel-stair window 71.8; M.
   - `THROAT_W = 3.16`: U27 fit, photo-27 white strip; M.
   - Door head underside **y 2.33** (photo 27 / U27 2.23 m above the floor).
3. **Throat VP … DOOR_V[0].**
   - West face u `THROAT_W`: a plaster nib u 2.45–3.16, with a collider. The fire strobe is optional.
   - East face u **6.0**: plaster, flush with Curry's jamb, with a collider.
   - Floor: the **dark entrance mat** (an existing dark key, e.g. `dark_marble` or the r3 mat key) from VP + 0.01 to DOOR_V[0], replacing the tunnel carpet there.
   - Ceiling at CT, with no header.
4. **Door frame at DOOR_V.**
   - Grey frame posts at u 3.16 and 6.0.
   - Head: a white plaster band from y 2.33 to CT across u 3.16–6.0.
   - Two closer blocks (grey, optional).
   - No collider in u 3.2–5.95.
5. **Leaves**, 1.40 m each, `grey`, with vision lites, held open toward Curry.
   - **West leaf:** hinged at (3.16, DOOR_V[0]), lying flat on the west face, free edge at about DOOR_V[0] − 1.40.
   - **East leaf:** hinged at (6.0, DOOR_V[0]), lying flat on the east face (u 5.95–6.0).
     - The specialist's U27 fit has it angled ~17° into a space east of u 6.0. That needs a recess east of the jamb, which no second view shows. Build it **flat (L)**.
     - If photo 8 shows its free edge, re-solve it there instead.
   - A thin collider on each leaf. The clear lane must stay **≥ 2.6 m**.
6. **STORE_OPEN moves north of the door line:** `(DOOR_V[1] + 0.2, DOOR_V[1] + 2.2)`. That is ≈ 71.9–73.9, opposite the steel-stair window (photo 26), L-M.
   - Re-check the nook colliders, `nook_pierS` (it now runs from DOOR_V[1]), the glass start `g0`, and the bulkheads.
   - Soffit 0 (VP + THROAT_V = 70.1) has no source in the new reading. Move it onto the door head (DOOR_V), or drop it, and say which in the notes.
7. Tests to update:
   - `walktest_r3_int.py` / `walktest_tg.py`: the nook route and guard follow the new `STORE_OPEN`.
   - New guards:
     - the west nib blocks: C(3.6, VP + 1.0) → C(2.0, VP + 1.0), end u > 3.16;
     - the east wall blocks: C(5.0, VP + 1.5) → C(7.5, VP + 1.5), end u < 6.0;
     - each leaf blocks a sideways push from the lane.
   - Route through the door line at u 3.6 / 4.35 / 5.6.
   - `routes_r3_int.py --probe`: probe u values **{3.4, 4.35, 5.6}**, since u 2.9 is now inside the nib. Pass rule as in r6.2.
8. **Acceptance:**
   - `walktest_r3_int` and `walktest_tg` all pass.
   - In-game 14 / 17 (only the #44 set), both CROSS-SEAM routes OK, SEAM PROBE CLEAN.
   - 20 materials; tris within ±150 of 26,357.
   - Compares at the U27 pose (`r64cmp_u27_portal`) and the photo-8 pose (`r64cmp_p8_tunnel`): mat, door line, leaves, red jambs on both sides.
   - Notes: `research/interiors/ell-hall/r6.4-throat-notes.md`.

### Task C4: Curry portal width + red ceiling (`zone_l1.py`, `walktest_r5.py`)
1. **West jamb (M):**
   - red `EN_portal_jambW` u 2.7–3.16, v PORTAL_V0 … V_P, y L1 … LOBBY_CEIL, with `COL_EN_portal_jambW`;
   - the portal header spans u 2.7–6.25 as now;
   - the white strip of portal wall between the CSC wall corner and the jamb's south face is the jamb's −v face (`wall_paint`, at v PORTAL_V0, u 2.7–3.16).
   - The **tunnels key + fire pull** move onto the jamb's inner face, u 3.16, facing +u (photo 27: the key on the left jamb's inner face).
2. **No collider in u 3.16–6.0** across the frame. `walktest_r5` "portal passes" at u **3.4** / 4.3 / 5.6; the u 3.0 run is removed. New guard: the west jamb blocks from u 3.6 toward −u.
3. **Optional (M, about 50 tris), the red ceiling:**
   - `EN_lobby_ceil` over v V + 8.4 … V_P, u 2.7 … `XR_U`, at **y 3.45** in `neu_red`, with 2–3 `dl` downlights;
   - a `neu_red` bulkhead face from 2.7 to 3.45 at v V + 8.4;
   - raise the red west wall, the north wall, the purple wall's north end and the portal wall above the header (`wall_paint`) to 3.45 in that band.
   - Nothing at v > V_P.
4. **Acceptance:**
   - `walktest_r5` all pass; tris ≤ 51,000; 21 materials; max v ≤ 68.5.
   - Compares `r64cmp_u27_portal` (Curry side) and `r64cmp_p8_portal`.
   - Notes: `research/interiors/curry-student-center/r6.4-notes.md`.

**Shared (whoever finishes second):** the in-game run with both r6.4 GLBs: CROSS-SEAM, SEAM PROBE CLEAN at u {3.4, 4.35, 5.6}, and both compares at the U27 and photo-8 poses.

## 4. Files to commit for r6.3 (coordinator)
- `assets/blender/interiors/ell-hall/zone_tunnel.py`, `assets/blender/interiors/ell-hall.blend`,
  `assets/glb/interiors/ell-hall.glb`, `src/world/interiors/_glb/ell-hall.glb.js`, `src/world/interiors/ell-hall.js`
- `assets/blender/interiors/curry-student-center/zone_l1.py`, `assets/blender/interiors/curry-student-center.blend`,
  `assets/glb/interiors/curry-student-center.glb`, `src/world/interiors/_glb/curry-student-center.glb.js`
- `research/interiors/curry-student-center/r6.3-notes.md`, `research/interiors/curry-student-center/review-r6.3.md`

Do not commit:
- `l2_quad.py`, `l2_shell.py`, `l2-notes.md` (Curry L2 is paused);
- `*.blend1`;
- `research/raw/**`;
- `.agent/**`.
