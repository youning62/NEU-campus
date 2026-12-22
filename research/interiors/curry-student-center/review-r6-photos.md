# Curry L1 — review r6 against the user's photos of 2026-12-22 (lead, change list for r6)

Inputs:

- User photos `research/raw/interiors/curry-student-center/user-2026-12-22/photo1..7.jpg` and `photo8-tunnel-portal.jpg`. They are git-ignored, used as reference only, and must never be committed or embedded.
- The current build: r5.3, `zone_l1.py`, GLB 1.85 MB, 58.8k visible tris, 21 materials.
- Two game builds:
  - **lane-b only**: `lane-b/interiors`, built with `node tools/build.mjs`.
  - **TEST**: `origin/test/merge-a-b`, which is what the user played. It contains lane A's rebuilt Blender exterior, commit `b78737a`.

Compare images are git-ignored and stored in the raw folder as `research/raw/interiors/curry-student-center/user-2026-12-22/cmp_*.jpg`; each shows the photo on the left and the game on the right:

- `cmp_p1_foodcourt`, `cmp_p1_test`
- `cmp_p2_market`, `cmp_p3_mstation`
- `cmp_p4_canopy` (TEST), `cmp_p4_canopy_laneb`
- `cmp_p5_wa_stair(_test)`, `cmp_p6_wa_door(_test)`, `cmp_p7_wa_long`, `cmp_p8_portal`
- `cmp_sb_lounge_test_vs_laneb`, `cmp_sb_ramp_test_vs_laneb`

Raw shots are in `/tmp/claude-0/s/203145362774/scratchpad/` (`g_*` = lane-b, `t_*` = TEST).

Frames: plan (u, v) as in `georef.py`. W(u,v) = (127.4,113.5) + u·(0.8814,−0.4724) + v·(−0.4724,−0.8814).

Camera poses are estimated from the photos and given as plan u, v, then look direction:

| photo | pose (plan) | look |
|---|---|---|
| p1 | (11.3, 42.2), L1 | −v |
| p2 | (10.8, 48.3) | +u |
| p3 | ≈ (13, 50.5) | ≈ −v, approximate |
| p4 | outer canopy doorway, ≈ (2.9, 54.2) | +u |
| p5 | (−7, 33), WA rim | +u |
| p6 | (−8, 18), WA bump | NNW |
| p7 | (−6, 12.5), WA bump | +v |

Photo-1 pose derivation:

- The photo is ultra-wide; the fit gives f ≈ 711 px at 2000 px width, i.e. HFOV ≈ 109°.
- The vanishing point is ≈ (1553, 552). The camera height is assumed to be 1.5 m.
- The storefront line, the right-hand column line and the six equally spaced bay curtains were measured in the image (section 2 below).

## 0. What the user meant by "a wall is blocking" and "Starbucks is too narrow" (found)

The user played the **TEST merge package**. In it, lane A's new exterior has a **3.0 m deep arcade along the whole south face**:

- `src/world/b/core/curry-student-center.js`: `ARC_D = 3.0`, collider `W(0, ARC_D) → W(47.4, ARC_D)`.
- `research/buildings/curry-student-center/build_blend.py`: the visible **arcade back wall at v = 3.0**, with brick piers on the column lines u = 0.35 + k·5.522 (… 16.92, 22.44, 27.96, 33.48, 39.0 …) and storefront glazing 0.15–3.5 m between them.

The interior is still drawn to the old facade line:

- the Starbucks south liner is at v ≈ 0.4;
- the booths, the high tables, the south half of the curved ramp and the platform strip v 0.1–4.6 all lie between v 0.1 and 4.6.

As a result:

1. **The blocking wall** is lane A's arcade back wall, a collider plus brick and glass, running straight through Starbucks at v 3.0 from u 0 to 47.4.
   - The ramp's top (φ 270°, v ≈ 3.4–4.2) and the platform's south strip end against it, so the **accessible ramp leads into a wall**.
   - The booths and windows are cut off behind it. See `cmp_sb_lounge_test_vs_laneb` and `cmp_sb_ramp_test_vs_laneb`.
   - Its source is lane A's owner photo `curryrear1` (the arcade is real), so **lane B must follow it**. This is not a lane A error.
2. **Narrow.** The usable room shrank from 10.5 m (v 0.1–10.6) to **7.3 m** (v 3.3–10.6).
3. **South door teleport lands outside.** `in` = (149.03, 100.09) = uv (25.4, 1.6), which is in the arcade in front of the glass. Shot `t_south_in`: the player faces lane A's storefront.
4. Also seen in the merged build:
   - **Canopy door height.** Lane A moved the canopy door group down into a sunken forecourt: `PIT = 2.29`, door threshold y = 0.15 − 2.29 = **−2.14**. Our door `out` is still at y 0.15, and the interior vestibule is at L1 0.15 (the user said there are no steps inside). This 2.29 m difference is **lane A's / the user's to resolve**; see Q6.
   - **Requests 22 and 27 are fixed by lane A's rebuild.** In TEST the West Addition (WA) is open to the hall, and from the canopy vestibule you see the corridor (`cmp_p4_canopy`). In the lane-b-only build both brick walls are still there.

Other "blocking" candidates checked on the lane-b colliders (flood fill at a 0.1 m grid with a 0.3 m player radius over the COL_/WALK_/STAIR_ nodes of the GLB):

- Every zone is reachable from the hall: corridor, market, WA bump and pit, Starbucks lounge, platform and booths.
- No interior wall blocks a route. The purple wall `WL_sbw` (v 10.6) closes Starbucks from the food-court corner, but that is the plan's purple wall. Photo 1 also shows a closed wall with a Starbucks siren at the aisle's end, with the opening to Starbucks to the right of the glass box (= the diagonal doorway `WL_sbdiag`). So it **stays**.

## 1. P1 BUG: all furniture is sunk into the floor (high confidence, easy, do first)

`_join()` (zone_l1.py l.160) joins the parts into the first part's object, then deletes that object and keeps only its mesh. The first part is the tabletop at local height 0.72–1.05, and its object location is lost. The GLB proves it:

| proto | part | local y range |
|---|---|---|
| `F_round4` | tabletop | −0.01..0.01 |
| `F_round4` | leg | −0.74..0 |
| `F_round4` | chairs | −0.31..0.14 |
| `F_shelf` | shelf | −0.8..0.8 |
| `F_armchair` | base | −0.22.. |

In every shot the tables show as red or white discs on the floor, chairs as black slabs, and shelves as half-height white boxes.

- **Fix:** in `_join`, after `bpy.ops.object.join()`, run `bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)` on the joined object before taking `o.data`. Alternatively, build every part relative to an object at the origin.
- **Check:** the GLB accessor y-min of each F_ proto should be ≈ 0 (legs on the floor).
- The pendant `disc` and `dl` already hang correctly. Re-check them after the fix (their first part is at y 0..0.08).

## 2. Food court: storefront line, shop names, aisle (photo 1, `cmp_p1_*`)

| # | photo | game now | change to | objects / function | position source | conf. |
|---|---|---|---|---|---|---|
| 2.1 | p1 | Red counters on the plan's jagged front line, with red columns of row_e (u 16.4) standing in the aisle 0.5–5 m in front of them | **One straight storefront line on the row_e column line**:<br>- roll-down steel grilles (vertical bars, 0.1 m pitch, `steel`), L1–3.1 m, between the row_e columns;<br>- each row_e column wrapped in a black drape (`sign_bg` box 1.1 × 1.1, a few vertical folds), floor to 3.1;<br>- above 3.1, a lit sign band per bay.<br>The plan's counters stay *behind* the grille as the shops' counters. | `build_shops`, `J['columns']['row_e']` | Plan row_e px x 725 = u 16.37–16.45, v 10.9–41.0 (6 m grid).<br>Photo 1: the storefront bottom line is straight (lateral 4.8 h), the right-hand red columns are at 1.67 h, and the black drapes are spaced exactly 1:1:1:1:1 in depth (the 6 m grid). The first drape is at the same depth as the first right-hand column, so the drapes sit on the row_e column positions and the right-hand columns are row_m. | med-high |
| 2.2 | p1 | Names TACO BELL, UBURGER, boost, KITCHEN, POPEYES (from the r5 photos 05/06, older) | Current tenants (2026):<br>- bay v 35.0–41.0: **Sal's PIZZA** (white sign with red script, blue-lit menu boards);<br>- bay v 29.0–35.0: **JUICYGREENS** (teal sign) + **d'angelo** (green panel, right half of the same bay);<br>- bays v 11–29: plain dark sign bands (names not readable).<br>Delete the old five names. | `build_shops` names list | Photo 1 (signs readable); bays = row_e 6 m grid as in 2.1 | high (names), med (bay assignment) |
| 2.3 | p1 | High tables `high3` in front of the counters; round4 tables in two rows at plan px y 800/870 (u ≈ 13.1 and 9.9) | **Remove both** (they would sit behind the grille or in the aisle, which is empty in photo 1). Add queue stanchions: steel posts 1.0 m with black belts, 4–6 per bay in a line 1.5–3 m in front of the grille. Also an A-frame sign at Sal's. | `build_furniture` (first two loops + round4 loop y 800/870) | Photo 1 | high |
| 2.4 | p1 | Bins (`BIN`) on the −u side of the row_e and row_H columns | Bins on the **+u (aisle) side of the row_m columns** (u 8.66 + 0.43 .. + 0.98), white cabinet with an N logo. Remove them from row_e (wrapped) and keep them on row_H. | column loop in `build` | Photo 1 (bins in front of the right-hand column row, toward the shops) | med-high |
| 2.5 | p1 | One flat CEIL 3.9 slab over the hall | Two ceiling zones:<br>- white acoustic-tile ceiling over the shop-front strip u ≈ 13.5–16.4 at ≈ 3.5;<br>- a **higher white smooth band** u ≈ 9.5–13.5 at 3.9, with cove light strips along both edges;<br>- a white soffit with a slot over the row_m line.<br>The heights are estimates, so keep the 3.9 slab as the band. | ceiling section in `build` | Photo 1 (shape); the u edges are read off the photo, ±1 m | med-low |
| 2.6 | p1 | Kiosk = closed white box (u 11.6–14.35, v 12.1–15.5) | **Glazed box**: glass panels (`glass`) with aluminium mullions (`steel`, 2 bays per face plus a transom at 2.6), full height to the ceiling, dark cab inside. It is the glass elevator. Keep its collider. | kiosk lines in `build` | Plan kiosk (r5) ≈ r4 `elev_atrium` QP box u 13.98–17.0, v 12.17–16.95 (official venue plan + photo P2 "glass elevator"); photo 1 shows a glass box at the aisle's end, left of the vanishing point | med |
| 2.7 | p1 | Red columns plain | Row_m column panels: red, silver joints (as now); one white "Coca-Cola / I'm now a 100% recycled bottle" ad panel on the aisle face of 2–3 columns (`trim_white` text on `neu_red` is fine). Optional. | column loop | Photo 1 | high (looks) |
| 2.8 | p1 | Floor `floor_tile` plain | Add the dark charcoal stripe tiles (`floor_dark`, 1.2 × 0.3 m, scattered along the aisle in a running-bond pattern, ~1 per 4 m²). | new loop | Photo 1, photo 2 | high (looks) |

## 3. Market and "M" station (photos 2, 3; `cmp_p2_market`, `cmp_p3_mstation`)

| # | photo | game now | change to | objects | position source | conf. |
|---|---|---|---|---|---|---|
| 3.1 | p2, p3 | Market columns white (`wall_paint`) | **Black square columns** (`sign_bg`, 0.75 m) with white lettering on the aisle faces (u is the column's plan position):<br>- (13.67, 49.68), −v face: "IT'S GOOD / TO SEE / YOU";<br>- (17.06, 49.67): "GOOD FOOD, / GOOD VIBES";<br>- (20.23, 49.66): plain;<br>- (16.47, 46.95), +v face: "NOURISH / TO / FLOURISH".<br>White rule lines above and below the text. | column loop: `key == 'market'` | Plan market columns; photos 2/3 (the 3 left + 1 right match exactly, camera looking +u) | high |
| 3.2 | p2 | Checkout = brown box | Long checkout counter: face in **dark grey wood-look plank tile** (≈ #4a4038; reuse `floor_dark`), light stone top (`wall_paint`), 3 POS terminals, candy racks. Keep the plan line (12.07, 45.06)→(16.38, 47.63); it ends just before the NOURISH column, as in photo 2. | `build_market` MK_checkout | Plan + photo 2 | high |
| 3.3 | p2 | East end: wall-paint wall, white shelves | **Cooler bank** on the east wall (inner face of `market_n`, u ≈ 24.5, v 45.6–50.0): 5–6 glass doors 0.75 × 2.0 (lit `light` backs, `dark_metal` frames), MARKET header, **white subway tile** (`trim_white`) above to 3.0. Behind the checkout (south side): black slatwall shelving. | `build_market` | Photo 2 (end wall faces the camera looking +u) | high (look), med (exact v range) |
| 3.4 | p2, p3 | Shelf protos (half-sunk, see §1); display islands brown | After the §1 fix: shelves dark (`dark_metal` uprights, `wood` shelves), display carts small. | `PROTO['shelf']` | Photos 2/3 | med |
| 3.5 | p2, p3 | Strip between the market column row (v 49.67) and the corridor: since r5.2 it is part of the **widened corridor** (wall at v 50.2) | Photos 2/3 show the **"M" food station** there:<br>- black counter faced with thin white geometric lines;<br>- glass sneeze guard;<br>- red/pink back wall with a big white **M** and a "Dining Resources" QR panel;<br>- a *Pickup* counter;<br>- on its west side a **roll-down grille** facing the hall/band (red columns seen through it in photo 3).<br>Plan footprint: r5.1 market west wall v 53.6 + `counter_l` (11.72–13.77, 50.82–53.30) → **u ≈ 10.7–14.1, v 50.2–53.6**. This contradicts the user-requested r5.2 widening for u 11.3–14.1. | `build_market`, `WL_corr_s`, `FL_corr`, `CE_corr` | Plan (market_w, counter_l) + photos 2/3 | med; **needs the user (Q3)** |

## 4. Canopy entrance (photo 4, photo 8; `cmp_p4_canopy`, `cmp_p8_portal`)

**Which entrance.** Photo 4 / photo 8's vestibule is the **red-canopy main entrance**: the plan's "diamond", px (0–100, 983–1087), uv u 0.09–4.8, v 52.4–57.0. It is lane A's canopy door: E1 face u 2.3, `DOORS.canopy` (2.3, 52.0). Evidence: the "John A. and Marcia E. Curry Student Center" dedication plaque, and the user: "这个还是 Student Center 的那个门" (this is still that Student Center door).

**What the game has inside now:**

- A flat vestibule u 2.5–4.8 × v 52.0–57.255.
- On its north side, lane B's party liner (solid wall).
- At u 4.8, a glass screen with a 2.4 m opening (v 53.0–55.4) facing **east** into the corridor.
- The NU tunnel portal at u 6.6–10.0 on the north wall, facing −v (south), 2–5 m east of the screen.
- BOOKSTORE at u 11.0–16.2.

Nothing blocks walking (TEST and lane-b). The lane-b-only build shows lane A's old brick face at u 4.8 (request 27). TEST no longer has it.

**Mismatch with photos 4 and 8:**

- Photo 4: entering, the brick wall with the plaque is on the RIGHT (south). The **automatic sliding inner doors (2 sliding + 2 fixed leaves)** are on an angled screen to the LEFT-front. Straight ahead is fixed glass with a blue "ELEVATORS" sign.
- Photo 8: from inside the tunnel portal ("CSC — You are in Curry Student Center", a Northeastern Tunnels key, a large painting on the white side wall, red LED strip on the head) you look **face-on through those inner doors at the plaque wall**, about **10–11 m** away.
  - The estimate is from the door leaf height, ≈ 290 px for ≈ 2.2 m, with f ≈ 1430 px for a 1× lens.
  - So the inner doors face the portal, i.e. roughly north / north-east. In the game the opening faces east and the portal sits beside it.

The position and orientation of the portal and of the Bookstore belong to the **other researcher (tunnel / Bookstore)**. Do not move the portal or build the tunnel in r6. This interface is reserved for that work:

- **IF-1 (vestibule inner screen).** r6 keeps the inner screen as a separate function `build_vestibule(inner_line=((4.8, 51.95), (4.8, 57.255)), door_span=(53.0, 55.4))`. The tunnel researcher's result only changes `inner_line` and `door_span`; the screen can then be angled to face the portal. In r6, replace the open gap with **2 sliding glass leaves drawn open** (`glass` + `steel` frames, no collider in the doorway) and 2 fixed leaves.
- **IF-2 (portal).** Keep `TUN = (6.6, 10.0)` and `build_nw`'s portal block as is, behind a flag `TUNNEL_PORTAL = {'centre_uv': (8.3, VLIN), 'facing': (0, -1), 'width': 3.4}`. The tunnel researcher replaces this dict. Portal look from photo 8, applied in r6 only to the existing portal:
  - red jambs and head (`neu_red`, already there);
  - a **light strip on the head's underside** (`light`);
  - on the jamb faces, the white "CSC" disc with "You are in Curry Student Center" (`trim_white` disc + `neu_red` text) and a "Northeastern Tunnels" key panel.
- **IF-3 (Bookstore).** `STORE = (11.0, 16.2)` stays, so the tunnel researcher can move it. In r6 do not change the store front.
- **IF-4 (between them).** The floor between the vestibule and the portal is **grey carpet with red / dark grey stripes**; the game already has this (`FL_corr` + `FL_stripe`). Photo 8 also shows recycle / trash bins (white and black with an N logo) and a blue water / charging station on the wall beside the vestibule.

**r6 changes in the vestibule** (positions are the current ones; only looks change):

| # | change | objects | source | conf. |
|---|---|---|---|---|
| 4.1 | South wall face (v 51.95–52.0, u 2.45–4.8): **beige brick** (new material `brick_beige` ≈ #b9a27f, or `wood_light`). Bronze-framed dedication **plaque** 0.9 × 1.2 at 1.3–2.5 m on it (`wood` frame + `wall_paint` panel). Not text-readable; no logo copy. | `build_nw` vestibule part | Photo 4 | high |
| 4.2 | Floor: dark brown **ribbed entrance mat** over the whole vestibule (`floor_dark`, or `wood` thin strips) | `FL_vest` | Photo 4 | high |
| 4.3 | Inner screen: 2 sliding + 2 fixed glass leaves in aluminium frames; transom with a red exit sign; blue "ELEVATORS" accessibility sign (`navy` panel, white text) on the right fixed leaf. Keep the 2.4 m walkable opening. | `VS_glass`, `VS_head` (see IF-1) | Photo 4 | high (look); orientation see IF-1 |
| 4.4 | Info desk area seen through the doors: a **purple "Campus Crossroads" wall** with white lettering behind the white desk (the existing teal map wall stays; swap the `MAP_wall` u 17.5–20.4 part to `purple` with the text). | `build_nw` (3)/(4) | Photo 4 (purple wall + "...mpus Crossroads" behind the desk) | med (which panel) |

## 5. West Addition dining (photos 5, 6, 7; `cmp_p5_*`, `cmp_p6_*`, `cmp_p7_wa_long`)

The layout (raised bump on the glass side, lower pit along the red row_H columns, step line along v) **matches**. Wrong:

| # | photo | game now | change to | objects | source | conf. |
|---|---|---|---|---|---|---|
| 5.1 | p6, p7 | Bump / rims at RIM 0.75 = **4 risers** | **2 risers.** New `WA_RIM = L1 + 2 × 0.15 = 0.45` for the WA bump, rim_l, rim_r and the ramp top. `steps(..., top=WA_RIM, n=2)`. WA door `in` y = 0.45. The ramp rises 0.30 over the same run. The Starbucks platform keeps RIM 0.75. | `build_dining` (RIMS, `steps`, guards, ramp, `walk('ramp_end')`), `src/world/interiors/curry-student-center.js` WA door `in.y` | Photo 7: the continuous step band along the whole WA shows exactly 2 nosings (lit stainless). Photo 6: same. | high |
| 5.2 | p5–7 | WA ceiling grey at 7.0, hanging disc pendants on 2.5 m stems | **Wood-slat ceiling** (`wood`, or a new `wood_ceiling` ≈ #a5743f) at **≈ 4.2** over the WA (u −11.4..0, the L).<br>- **Flush round lights** Ø 1.2, 0.15 thick (`light` face + `trim_white` rim), on a ≈ 3.5 × 4 m grid.<br>- Small white cylinder downlights in between.<br>- A grey soffit / fascia band where the ceiling meets the glass (above the door head, photo 6).<br>The void over the dining band (u 0–7) stays double height with the mezzanine (photo 5). | `CE_high` (WA part), the `inst('disc', ...)` loop | Photos 5–7 (material and lights).<br>Height: photo 6 door scale (door 2.13 m = 295 px; the wood ceiling edge at the glass is ≈ 3.3 m above the door sill) → ≈ 3.8–4.2 above L1. Estimate, ±0.4. | high (look), med (height) |
| 5.3 | p6, p7 | Red round 4-tops everywhere (and sunk, §1) | Pit (lower, along the columns): **long white tables** (2–3 joined, 1.6 × 0.8 each, `trim_white`), rows across the pit, black shell chairs. Bump (raised, glass side): **white square 2/4-tops** with black chairs near the glass, **white round tables** with **red** chairs (`neu_red`) in the middle. North raised end (rim_l, by the ramp): **red round high tables** + black high stools (`high3` proto). | `build_furniture` (pit, rims + bump loops), protos (new `wlong`, `wround_red`) | Photos 5/6/7 | high |
| 5.4 | p7 | Step band plain carpet | Step treads in light stone (`floor_tile`) with a stainless nosing + `light` strip on each riser (photo 7 shows lit nosings). | `steps()` | Photo 7 | high |
| 5.5 | p5–7 | Carpet uniform grey | Grey carpet with **red patches**: sparse flat `neu_red` tiles 0.6 × 0.6 / 1.2 × 0.6 at y + 0.007, ~10 % of the area. Optional. | `build_dining` carpet | Photos 6/7 | high (look) |
| 5.6 | p5 | — | **Microwave counter**: grey tile wall with a warm cove light, counter with 5–6 microwaves and a water / hydration station, under the mezzanine. **Position unknown**: in photo 5 it is between two double-height red columns, left of the green stair's flight 2, with Sal's visible under the stair. It could be the north end of the band near v 37–41, but this is not pinned down. **Not in r6; Q5.** | — | Photo 5 | low |

## 6. Starbucks widening (user: "做宽一点", make it wider) and the arcade fix

The fit to lane A's arcade is **required** in any case:

- **6.1 South liner** to v **3.27** (t 0.15, inner face 3.35), u 15.7–38.9.
  - Glass bays as lane A's arcade back wall: glass between the brick piers at u 16.92, 22.44, 27.96, 33.48 (± 0.35 + 0.25 reveal), from 0.15 to 3.5.
  - Door gap u 24.3–26.5 (lane A S door u 25.4, double door 2.2 m).
  - Delete the old punched windows (u 20.0 / 30.4 / 35.6) and the plan glazed entrance gap.
  - Siren decal on the door-bay glass.
  - Clip `WL_sb_s` (restroom block) and `SW_*` to v ≥ 3.35. Check them first: the SW stair room starts at v 5.65, so it is probably OK.
- **6.2 South door teleport** (`src/world/interiors/curry-student-center.js`):
  - `out` = W(25.4, 1.5) = **(149.08, 0.15, 100.18)** (arcade floor; lane A rail gap at the stoop);
  - `in` = W(25.4, 4.6) = **(147.61, 0.15, 97.45)**;
  - yaw unchanged (0.492).

**Widening.** The user did not photograph Starbucks. The plan's purple wall (v 10.6) and the plan's south line (v 0.1) are 10.45 m apart. With lane A's storefront at v 3.0, two sourced ways to make it wider exist:

- **Option A (recommended): keep the plan's Starbucks depth, measured from the storefront.**
  - North wall `WL_sbw` moves by Δv = +2.9 (lane A storefront 3.0 − plan facade 0.1) to **v 13.5** for **u 24.6–38.9**.
  - A new return wall at u 24.6 (v 10.6 → 13.5), just east of `shops_back_b`'s south end (23.98–24.55).
  - For u 13.9–24.6 (the food-court corner, row_e column at v 10.86, `shops_end`) the wall stays at v 10.6. So the room is an L.
  - The Starbucks fit-out group is translated by **+2.9 in v**: ring centre (31.58, 6.47) → (31.58, 9.37); the curved ramp; the platform polygon; the stair left of the ring (v 8.8 → 11.7 .. the new wall); the back bar and service counter (v 0.25–5.46 → 3.15–8.36); the two Starbucks columns (31.89 / 24.15, 4.9 → 7.8); the STARBUCKS letters; the coffers and pendants; the menu boards.
  - The booths run along the new liner at v 3.4–4.0, split at the door u 24.3–26.5.
  - The lounge furniture is spread over v 4.5–13.0.
  - Result: depth **10.2 m** for u 24.6–38.9, and 7.25 m in the western corner (u 15.7–24.6).
  - The area north of v 10.6 for u 24.6–38.9 is the plan's "area 1" (closed, not modelled at the user's earlier request), so it **needs the user's OK** (Q1).
- **Option B: extend east.** `sb_top` (u 38.9) moves to **u 47.0**, inside lane A's arcade wrap back wall at u 47.4 (v 3.0–5.6) and its east face. Depth stays v 3.35–10.6 (7.25 m); length +8.1 m.
  - Source: lane A glazes the storefront bays continuously to u 47.4.
  - The plan's region east of u 38.9 is under the PCA logo (NOT FOUND), so the back bar moves to the new east wall.
  - **Needs the user** (Q1).
- Both A and B can be done together. In all variants the ring/ramp must stay ≥ 0.3 m from the liner; with option A the ramp's outer wall is at v ≈ 5.6.

## 7. Budget

Now: 58.8k tris, 21 materials, 1.85 MB. The limits are ≤ 22 materials (r5 notes) or ≤ ~20 (LEAD_GUIDE), < 3 MB and ≤ 150k tris.

- New materials: at most 1, `brick_beige`. Wood slat, black and pink reuse `wood`, `sign_bg` and `neu_red`. 21 → 22, at the r5 limit. If the coordinator holds to 20, use `wood_light` for the brick and drop `accent_green` (lime tables are gone under 5.3) → 21.
- Tris:
  - removed: the hall round4 rows (10 × ~1k), high3 rows, WA pendants;
  - added: grilles (one mesh with array-like thin boxes: keep ≤ 40 bars per bay, or a single textured-look panel of 8 boxes), stanchions, coolers, wood ceiling panels (a few boxes), long tables.
  - Expected ≈ 65–75k.
- GLB ≈ 2.0–2.2 MB.

## 8. Priority / rounds

**Round r6 (one specialist, `zone_l1.py` + the door file; all of this is one round):**

1. §1 the `_join` fix (all furniture).
2. §6.1 + §6.2 the arcade liner + the south door (blocks the user now).
3. §6 widening, once the user picks A / B (if no answer before the round starts: do 6.1/6.2 only and keep the room at v 3.35–10.6).
4. §5.1 2 risers, §5.2 wood ceiling + flush lights, §5.3 WA furniture, §5.4.
5. §2.1–2.4 storefront, names, aisle, bins; §2.6 glass elevator.
6. §3.1–3.4 market looks.
7. §4.1–4.4 vestibule looks with the IF-1/IF-2 hooks.
8. Optional: §2.5, §2.7, §2.8, §5.5.

**Blocked on answers:** §3.5 (M station vs corridor width), §5.6 (microwave counter), the tunnel / Bookstore placement (other researcher), the canopy door height (Q6).

**Acceptance:**

- Each `cmp_*` pose is re-shot in the TEST-style build, i.e. lane-b plus lane A's exterior; the coordinator decides how. Use `node tools/build.mjs` on a merged tree in scratch.
- The furniture stands on the floor.
- In TEST, the south door lands inside Starbucks and the ramp reaches the platform.
- Walk test: walktest_r5 plus the new liner and the 2-riser WA steps.
- No new page errors.

**Tooling note:** **bpy is not installed** on this machine (`python3 -I -c "import bpy"` fails). A `bpy-5.3.1-cp313` wheel was downloaded to `/tmp/claude-0/s/203145362774/scratchpad/wheels/`; it was not installed. The specialist needs `pip install bpy` (or that wheel) before running `curry-student-center.py`.

## 9. Questions for the user

- **Q1 (Starbucks).** Which way should Starbucks get wider?
  - Option A (recommended): push the back (north) wall 2.9 m north for the east part, behind the food-court shops, so the room is ~10 m deep again after lane A's 3 m arcade along the windows.
  - Option B: extend it 8 m east toward the building's east end.
  - Or both.
  - Is the real Starbucks open on the south arcade (lane A's photo `curryrear1`)?
- **Q2 (food court).** Are the shop fronts in one straight line with the roll-down grilles, flush with the column row (photo 1)? This is how it will be built. Which bays are Sal's / Juicy Greens / D'Angelo? The current reading, from the north end of the row going south: Sal's first, then Juicy Greens and D'Angelo sharing the second bay. What are the other bays called?
- **Q3 (market / M station).** Photos 2/3 show an "M" food station between the market's black columns and the corridor (west end, ≈ 3.4 × 3.4 m). That is the strip that was given to the corridor when you asked for it to be twice as wide. Should the corridor narrow back there (u 10.7–14.1) to fit the M station, or does the M station sit elsewhere?
- **Q4 (glass box).** Is the glass box at the south end of the food-court aisle (photo 1, in front of the Starbucks logo wall) the elevator?
- **Q5 (microwaves).** Where exactly is the microwave counter of photo 5: under the mezzanine at the north end of the dining area, next to the glass stair?
- **Q6 (canopy door, integration).** Lane A's new exterior puts the red-canopy doors 2.29 m lower, in a sunken forecourt (y −2.14). Inside, the vestibule is flat at the hall level (0.15), and you said there are no steps inside. Should lane A raise its door group, or should the steps be outside? This needs a lane A request.
