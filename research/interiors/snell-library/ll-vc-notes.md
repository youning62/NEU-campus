> **LEAD NOTICE 2026-12-19 (F1-fix, USER feedback): the main stair is NOT an opaque stairwell.** Photos (NEU News 2022-09-14, raw
> `research/raw/interiors/snell-library/news/st_*.jpg`) show the renovated stair 1 behind full-height CLEAR GLASS (stainless posts, white frit band)
> with an orange far wall, white solid well guards with STAINLESS handrails (not wood), and vertical tube pendant lights hanging in the well.
> zone_vc.py now does this on F1–F4 (`_glass_run`, `VC_w_` far wall `fab_orange`, `VC_pt_` pendants, glass door leaf). **Do the same on your LL
> storey**: copy `_glass_run` from zone_vc.py, glass on the u0/u1/n1 sides, `fab_orange` on the n0 side, steel handrails, pendants in the well,
> COL_ unchanged. Details: `zone-f1-fix.md`.


> LL_VC reply to the notice: DONE (2026-12-19). The LL storey now has the glass enclosure (`_glass_run` copy, glass on u0/u1/n1, `fab_orange` n0 wall),
> stainless well-side handrails, 3 tube pendants in the well, glass door leaf. COL_ unchanged.

# **ACCEPTED (r1, review-ll-vc.md 2026-12-19)** — was READY FOR REVIEW (r1) — zone ll_vc (Snell Lower Level vertical circulation)

## REQUESTS (to the Snell lead) — #1 and #2 DONE by the lead (ground clip merged, lane-A request #15; teleports added, radius 1.0). ll-vc-ground-clip.js kept as the record.
1. **BLOCKING visual, `src/world/interiors/snell-library.js` (lead file): the terrain shows inside the stair-1 shaft.** The ground layers (`ground-*`, y ≈ 0) cross
   the shaft between the LL (−3.0) and F1 (1.1). From the F1 landing, from the upper half of the LL→F1 flight B and from the LL mid landing (eye 0.73) the player
   sees a green grass floor at y 0 instead of the LL flights (scratch evidence: `.agent/snell-ll-vc/s/F1_down.png`, `LL_midland.png`, `LL_midA_down.png`).
   Now that the shaft is glass, it would also show from the F1 lobby. My zone cannot fix this (anything that hides the grass also hides the LL).
   **Fix (ready to paste): `research/interiors/snell-library/ll-vc-ground-clip.js`**: `clipGroundOverShaft(ctx, SHAFT1)` called at the end of `build()`; it
   chains an `onBeforeCompile` on every `ground-*` material (keeps ground.js' macroize patch, extends `customProgramCacheKey`) that discards ground fragments
   inside the shaft rectangle (`plan_vc.json` `slab_holes_world`, outer face of the shaft walls, so the cut edge is hidden by the walls). Tested in a scratch
   build (`.agent/snell-ll-vc/build.mjs --js=…` redirects snell-library.js; nothing shared touched): grass gone (`.agent/snell-ll-vc/g2.png`, `s4/F1_down.png`,
   `s4/LL_midA_down.png`), no page errors. Alternative: a lane-A request to cut the terrain under the Snell footprint.
2. **`[E]` teleports**: poses published in `plan_ll_vc.json` → `"teleports"` (main_F1, main_LL, kiosk_F1, kiosk_LL), each 1.0 m in front of the car doors, on WALK
   (runtime replica `heightAt` = 1.1 / −3.0), no collider push, reachable on foot (flood fill kiosk_F1 → F1 lobby, kiosk_LL → stair-1 lobby). Entries to add:
   ```js
   { label: 'Elevator: Lower Level (B)', zh: '电梯：地下层', radius: 1.0,
     out: { x: 83.92, y: T, z: 160.72, yaw: -1.051 }, in: { x: 83.92, y: -3.0, z: 160.72, yaw: -1.051 } },
   { label: 'Lower Level Classroom Entrance (elevator)', zh: '地下层教室入口（电梯）', radius: 1.0,
     out: { x: 66.24, y: T, z: 139.89, yaw: -1.444 }, in: { x: 69.45, y: -3.0, z: 140.75, yaw: -2.652 } },
   ```
   Yaws: main = along +U (the 1.4 m elevator lobby toward the F1 lobby / LL stacks; straight away from the cars would face the stair glass 0.4 m away);
   kiosk_F1 = toward the passage to the F1 lobby (straight away faces the stair-2 tower wall ~3 m away); kiosk_LL = along the corridor toward the library /
   Archives. Shots at the poses: `.agent/snell-ll-vc/s4/tp_main_F1.png`, `tp_main_LL.png`, `s6/kF1_277.png`, `s4/tp_kiosk_LL.png`.
   radius 1.0 because the main `out`/`in` points are 1.1 m from the stair-1 door centre (with the default 3.8 the elevator prompt would cover the stair door).
   `doors.js` checks |Δy| < 3, so the F1 and LL points (4.1 m apart) never trigger each other.
3. FYI to ll_shell (via the lead): seen through the stair glass from the LL mid landing (`.agent/snell-ll-vc/s7/mid_u0.png`), the upper part of the E corridor
   (x 505–528, between the corridor E wall top and the LL ceiling, above door 017) reads as a dark teal-grey band = the background colour (the same band
   appears when ll_shell is not built at all: `s7/p1_midA_down.png`). Some wall top / ceiling face beside the shaft seems missing or one-sided there.
4. FYI (no action): the full partial run now reports **21 materials** (`cafe_blue`, lead's F1-fix) and building ~158.4k visible tris, GLB 3.23 MB (LL budget 170k / 3.5 MB).

## What is built (`assets/blender/interiors/snell-library/zone_ll_vc.py`, data `plan_ll_vc.json`)
**Main Stairwell 1, storey LL (−3.0) → F1 (1.1)** in the accepted shaft rectangle (`plan_vc.json` `stair1_shaft_frame`, building frame u −9.0..−3.7, n 174.6..180.7),
helpers copied from zone_vc.py (not imported, VC untouched):
- U-stair as VC: flight A LL landing → mid landing (−0.95) toward −n, flight B mid → F1 landing toward +n; 12 risers × 0.171 m, 11 treads × 0.27 m,
  flights 2.05 m, well 0.8 m; solid stepped stone flights with sloped soffit and dark nosings; `STAIR_LLVC_` ramp per flight, `WALK_LLVC_` on the mid landing.
- Shaft bottom: stone floor + WALK over the whole shaft (WALK 0.1 m past the door into the LL lobby).
- Enclosure from −3.25 to 0.85 (VC's F1 enclosure starts at 0.85): glass on u0/u1/n1 (posts ≤ 1.5 m, sill rail, white frit band 0.95–1.10) up to the LL
  ceiling (0.35), an opaque white slab-edge band 0.35–0.85 (the plenum behind it holds the F1 slab underside and the terrain plane), orange `fab_orange`
  wall on n0. COL_ on all four sides, full height. Door 1.2 m in the n1 wall at VC's u (−8.5..−7.3), dark frame, glass leaf held open.
- Signs: outside teal plaque "STAIR 1" + "B" (the official map labels the LL "B"), inside "B" on the landing; light strips at the landing and the mid landing.
- Well: solid sloped guards + stainless handrails (F1-fix), steel wall-side handrails, guards across both well ends, `COL_LLVC_well_` over the whole storey
  (−3.2 .. 1.2; VC's F1 well collider starts at 0.9), 3 tube pendants hanging from the F1 slab.
- Under-stair closures: the space under flight B and the mid landing is < 2.2 m high (mid-landing soffit 1.8 m above the floor). Wall + COL_ across flight B
  where its soffit is 2.2 m above the LL floor (n = nM + 0.56), plus VC's closure across flight A + well at the mid-landing end.
- `plan_ll_vc.json` `"stair1_bottom": "LL"` → zone_vc builds a normal F1 landing (`VC_ld_` + WALK n 179.1–180.8) and zone_f1 opens the F1 slab over the shaft.
**Elevators** (visual, steel double doors 1.1 × 2.15 m, jambs, head, sill, call plate, `COL_` 0.1 m proud):
- main cars ×2 at the F1 world positions (`G.w('F1', (486,440))`, `(505,440)`) on the core S face (ll_shell keeps it on F1 `core_N`), "up" button only, teal "B" sign.
- service elevator: ll_shell's suggested face (central-block W face, LL px x 205, y 433–451, facing the 041–049 corridor); the map icon sits in the staff strip,
  which ll_shell builds as a closed solid (0.26 m away, same direction).
- "Lower Level Classroom Entrance" elevator: the LL map icon (LL px 524–541 × 610–626) lands exactly in the SW corner of the F1 kiosk solid (`plan.json` F1
  `solids.elev_LL`, F1 px 530–546 × 632–648), so one car serves both: LL door on its W face (F1 px x 530 = LL px x 525.5, facing the LL corridor, ll_shell's
  W-strip face matched), F1 door on the kiosk S face (F1 px y 650, toward the grey arcade, x 532–550) + teal "Lower Level / Classrooms" sign; teal "B" sign on the LL.
**Emergency stairs 2/3/4 (LL)**: closed slate doors + frame, panic bar, lit EXIT box, numbered teal plaque, `COL_`, on ll_shell's faces: stair 2 tower N face
(y 668, door x 515–528, plaque on the E side), stair 3 box S face (y 124.5, map gap x 510–520), stair 4: strip S face at the N end of the 041–049 corridor (y 431, x 181–193).

## Walkability (proof) — runtime replica `.agent/snell-ll-vc/walksim.py` + `walktest.py`
glb.js OBB parsing of COL_/WALK_/STAIR_, engine `heightAt` (best starts at 0) **+ the Snell `belowGrade()` rule**, `colliders.resolve` (r 0.35, h 1.8),
player.update (60 Hz, 4.2 m/s, gravity 14, step 0.55, snap 0.25). GLB: scratch partial run of ALL nine zones (`.agent/snell-ll-vc/pall/partial.glb`,
= the full building incl. the current ll_shell / ll_stacks), 2026-12-19 01:2x:
| walk | result | frames | max rise / drop per frame | airborne | colliders touched |
|---|---|---|---|---|---|
| F1 lobby → stair door → flight B down → mid → flight A down → LL door → LL lobby (`WALK_LL_`) | OK | 365 | 0 / 0.048 m | 0 | none |
| LL lobby → stair 1 → F1 → F1 lobby | OK | 364 | 0.048 / 0 m | 0 | none |
| F1 lobby → F2 → F3 → F4 floor (VC's accepted walk) | OK | 732 | 0.048 / 0 | 0 | none |
| F4 floor → F1 lobby | OK | 733 | 0 / 0.048 | 0 | none |
Negative tests (all blocked, no fall): LL flight A → across the well (stopped by `COL_LLVC_well_`), LL landing → under flight B (stopped by `COL_LLVC_us_`),
LL mid landing → into the well, F1 landing → into the well over the LL flight B (`COL_LLVC_well_` + `COL_VC_well_`).
Teleport poses on WALK, no collider push; flood fills kiosk_F1 → F1 lobby and kiosk_LL → LL stair-1 lobby reach their targets.

## Shots (scratch `.agent/snell-ll-vc/`, 960×540, eye level, no page errors)
- Committed sheets: `ll-vc-stair.png` (LL landing ×2, mid landing looking down flight A at the door and the "B" plaque, F1 landing looking down the new flight
  [with the ground clip], LL door from the lobby, the glass shaft from the LL lobby), `ll-vc-elevators.png` (LL elevator lobby at the teleport pose and from the
  stacks side, classroom elevator in the LL corridor, F1 kiosk door + sign, service elevator, stair 2/3/4 doors, F1 kiosk teleport view).
- Full game build (no `--only`, `.agent/snell-ll-vc/game7`): `s7/full_midA_down.png`, only the known lane-A errors (#12: campusSouth/campusNorth 'p').
- Full set: `s4/*.png` (game4 = full partial GLB + ground clip), `s6/` (stair-2 plaque fix, kiosk yaws).
- Regression (acceptance 4): same GLB inputs with `stair1_bottom` forced to F1 (`run_bottomF1.py` → `game5`) vs LL (`game4`), lead cams: `elev_stair` 0.09 % px
  changed, `shaft_in` 0.21 % (`cmp_reg_elev_stair.png`, `cmp_reg_shaft_in.png`): only inside the shaft (the down flight / landing edge). The lead's `pre_*.png`
  predate the F1-fix (glass stair, café), so they are not a valid baseline any more.

## Acceptance self-check
1. Walk F1 ↔ LL both ways and F1 ↔ F4: PASS (table above). 2. No F1 slab through a flight, no LL ceiling in the shaft: PASS (shots `F1_down`, `LL_landing`,
`LL_midA_down`; ll_shell clips at `.buffer(0.05)`); the terrain at y 0 is the open issue → request 1. 3. 4.1 m storey, 2 × 12 risers, handrails both sides,
COL_ on all walls and the well: PASS. 4. F1 views change only in the shaft: PASS (diff above). 5. **2,474 visible tris** (budget 7k), no new materials
(glass, steel→fab_grey, fab_orange, wall, floor_stone, frame, core, sign, desk_white, light), partial full-building export + game build clean, no page errors.

## Residuals / assumptions
- Stair geometry inside the shaft is VC's (no map/photo of the LL flight); the LL storey height (4.1 m) is the lead's derived value.
- Service elevator door 0.26 m off the map icon line, on the corridor face instead of inside the staff strip (ll_shell solid).
- The classroom elevator has two doors on adjacent faces (W on the LL, S on F1): the LL icon and the F1 kiosk opening only agree on that.
- I did NOT run the shared full export (a partial run of all nine zones gives the same GLB in scratch); the lead's full run picks up `zone_ll_vc.py` as is.
