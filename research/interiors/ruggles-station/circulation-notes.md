READY FOR REVIEW (r2) (Z2 circulation-r2, prefix VC_; 2026-12-21)

# Z2 vertical circulation: notes

## r2 requests / questions for the lead (top)
1. **`circulation-geometry.json` is PUBLISHED (final for r2, 18:25)** for shell-r2. New keys: `well_BUSA`, `well_ESC135`,
   `well_BUSB` (`rect_uv` = [head -n, foot -n, foot +n, head +n]; Z1 cuts the deck where the rect overlaps it and guards
   p0-p1-p2-p3 where deck exists; the head edge p3-p0 stays open), plus `_frame` (vault axis, NE perpendicular, deck edge
   offset 6.955). The flight records keep `top_uv` / `foot_uv` / `width`, so Z1's current `orect(fl(...))` still cuts
   matching holes; shell-r2 may switch to the `well_*` rects. Env-variant builds (`VC_FORSYTH`, `VC_COLUMBUS`) now write
   `circulation-geometry-variant.json` instead, so a scratch compare can never overwrite what Z1 reads.
2. **Q-r2-C (S_COLUMBUS): NOT turned. Conflict with the brief, needs the user / lead.** The brief says "use the OSM
   steps at the SE end to pick the side". There are none: OSM (`research/raw/.../osm/map.osm`) has no steps at the SE end
   at all (the pre-2025 stair was demolished Feb 2026); the only way there is construction footway w830564412, which
   runs **straight out along the vault axis** to Columbus Ave (-11.0, 133.8). The Commons photo "South entrance to
   Ruggles station, July 2021.jpg" (CC BY-SA 4.0) shows the pre-2025 stair descending **straight out of the SE portal**
   (upper flight, plaza landing, wide lower flight), and "Ruggles south entrance ... 2023-06-26" shows the open portal
   with no side stair. A sideways Columbus stair would have NO source for its side, V or foot (hard rule: no guessing),
   and the NE side is only ~8 m from the Renaissance garage (OSM w301680529), too close for a 9.7 m run. So the default
   stays the r1 flight (photo). Same situation as Q-r2-A (Forsyth). The sideways option is built and ready behind
   `VC_COLUMBUS=side` (SW side, 3.0 m wide, 27 risers [13, 14], head on the SE extension's SW deck edge at the
   **unsourced placeholder** V 104 = `COLUMBUS_SIDE_V`, perpendicular, `well_COLUMBUS` published in the variant json).
   If the user confirms a side, the lead flips `COLUMBUS` to `'side'`, sets the V, and Z1 closes the SE end + opens the
   SW side; the `columbus` door anchor then moves (I can supply it).
3. **Shell routes stale (shell-routes.json, not mine):** three Z1 routes still walk the r1 bus lines and now FAIL:
   "C bridge -> S_BUSB", "C landing -> S_BUSA", "C landing -> ESC135". Verified replacements (3/3 OK on my 4-zone build),
   file `.agent/ruggles-circ-r2/shell-routes-r2-proposal.json`:
   - S_BUSB: `[[30.72, 67.37], [32.03, 68.1], [40.56, 72.82]]`, y0 4.6, want 0.25
   - S_BUSA: `[[40.84, 49.07], [42.15, 49.8], [50.69, 54.52]]`, y0 4.6, want 0.25
   - ESC135: `[[23.91, 60.73], [22.6, 60.0], [12.77, 54.56]]`, y0 4.6, want 0.25
4. **GTFS distances > 3 m (please rule):** ESC135 head 8.91 m, S_BUSB head 4.08 m from their GTFS top nodes. Not
   guessed: each head is the V nearest the GTFS node's V on the deck edge that satisfies hard constraints (details in r2
   §Placement). ESC135: platform A needs V >= 56.95 by itself (a 9.1 m perpendicular escalator cannot start near
   (24.5, 51.3) and land on platform A), lane A's column (17, 54) pushes it to 59.0, Z3's landing-SE-edge girder
   headroom to 60.0. S_BUSB: lane A's column (36, 72.4) blocks heads V 68.2..71.3, and platform B's SE edge blocks heads
   past 70.55. **Lane A's bus-level columns have no stated source** (round numbers in `src/world/b/columbus/
   ruggles-station.js` `cols`). If lane A moves (17, 54) / (36, 72.4), or the lead accepts the girder being cut at the
   ESC135 well (it should stop at the well edge anyway, like the deck slab), the heads move to ESC135 V 56.95 (5.65 m)
   and S_BUSB V 70.55 (1.28 m) automatically (constraints in `place()`); a request to lane A could be appended.
5. **Door anchors (lead applies in georef.py)** for the new flights (out 2.75 m past the foot on the platform facing up
   the run; in 1.5 m behind the head on the deck facing away from the flight, i.e. into the walkway):
   - `bus_a`: out (51.54, 54.99, 0.25), in (40.84, 49.07, 4.6), face_out = face_in = (-0.8751, -0.4839) (yaw 108.7 deg);
     world out (18.74, 0.25, 359.17), in (7.15, 4.6, 363.09), yaw 1.897 rad.
   - `bus_b`: out (41.41, 73.29, 0.25), in (30.72, 67.37, 4.6), face_out = face_in = (-0.8748, -0.4845) (yaw 108.6 deg);
     world out (25.43, 0.25, 378.99), in (13.85, 4.6, 382.9), yaw 1.896 rad.
   - `columbus`: unchanged (S_COLUMBUS unchanged, request 2).
6. **Fit-out must keep clear of the heads (fitout-r2):** in my first r2 build the r1 benches `FX_bench_0_0` and
   `FX_bench_1_1` stood on the ESC135 / S_BUSB heads and blocked both routes. The fit-out on disk at 18:25 no longer
   does (46/46), but please keep benches, bins, boards and stanchions >= 1.0 m from every `well_*` rect's head edge.


# r1 notes (accepted round 1; kept for reference)


## Requests and blockers for the lead (top)
1. **Z3's OLN hole is 0.76 m short.** S_OLN and ESC137 are 2.1 m under the hall ceiling (−0.45) only at U 38.2 / 38.0. Z3's hole ends at U 37.44, so it needs **U1 ≥ 38.2** (`circulation-geometry.json` → `well_OLN.headroom_end_u`). The OLS and CR holes are fine: they open past the SW end of the hall ceiling. Z3 is frozen, so the lead decides. My liners follow Z3's hole as it is.
2. **S_FORSYTH head is 7.75 m from its GTFS node** because of the photo order (lead update 3). Sources:
   - ESC138 and E851 stay on their GTFS nodes.
   - The stair is parallel to them on the NE side of E851, with lateral spacing = shaft half 1.0 + 0.35 wall + half stair. This follows the OSM ways 677137795 (escalator, W) / 301735117 (steps, E) and the July 2021 photo.
   - Along the run, the stair head sits at the V of the GTFS stair head (13.8). That way the flight passes Z1's lobby SE wall (V 13, top 3.6) in its first treads, and its foot lands at V 6.58, beside ESC138's foot (V 6.66).
   - Z1 cuts one well rect around both flights from the higher head. I added a C landing (`VC_forsyth_landing_*`, paver_warm, plus WALK_) in that rect, from the escalator head to the stair head and up to the E851 C door. In the photo, the deck runs past the elevator door to the stair head.
3. **S_COLUMBUS** (unchanged, still open): its top is at the SE extension's max V 110.3, 4.01 m from its GTFS node. A street door at about (1.7, 121.5) would match the foot at (1.72, 119.7).
4. **S_BUSA** is built straight with 13/13 risers, not as a dog-leg, from the Dec 2019 photo. Unchanged.
5. **The OL hall ceiling renders black** in my scratch shot (`circulation-compare-ol.png`). It is Z3 or lighting, not Z2. FYI only.

No blockers.

## Changes in this round (lead updates 2026-12-21)
- **Forsyth order** (update 3): the default variant is now `'photo'`, giving ESC138 on the SW, E851 in the middle and S_FORSYTH on the NE. The GTFS stair line is kept only as the legacy env switch `VC_FORSYTH=gtfs` (rejected). The OSM-variant compare was removed.
- **Well liners** (update 1): `M['concrete']`, 0.2 m thick, from −0.45 (P + 4.0) to the deck soffit 3.8, on **Z3's HOLES rectangles**:
  - OLN (24.2–37.44, 19.3–24.2): 4 walls;
  - OLS (0.5–12.1, 19.4–24.5) and CR (0.5–13.0, 35.35–39.85): walls clipped at the deck SW edge U 1.5, with no wall at that end because it is open to lane A's canopy.
  - The same rects are published as `well_*.rect_uv` in `circulation-geometry.json`, so Z1's deck holes match the liners. Z1 reads the json and needs a second build after the json changes.
- **Flight feet at P** (update 2): every C→P ramp and the S_OLEXIT ramp/walkway end at exactly −4.45, the same as Z3's `WALK_BD_olplat_*` / `WALK_BD_crplat_*` tops (0.00 m step). The walk test passes from each foot onto Z3's platform floors (no stand-in floor).

## Stats
| build | visible tris | materials | COL_ / WALK_ / STAIR_ | GLB |
|---|---|---|---|---|
| circulation only (`.agent/ruggles-circulation/z`) | 11,592 | 9 | 200 / 32 / 23 | 0.66 MB |
| shell + circulation + below + fitout (`.agent/ruggles-circulation/all`) | 48,250 | 20 | 382 / 576 / 23 | — |

## Built (top → foot, plan U, V; from `circulation-geometry.json`)
| id | levels | top | foot | top vs GTFS node | notes |
|---|---|---|---|---|---|
| ESC138 | C → F | (54.16, 15.04) | (58.78, 6.66) | 0.5 | bottom comb on node-138-bottom |
| E851 | F ↔ C | c (58.99, 10.35) | | 0.1 | doors F (+d), C (−d) onto the new landing |
| S_FORSYTH | C → F | (60.05, 13.8) | (64.04, 6.58) | 7.75 | 27 risers [14, 13]; photo order (request 2) |
| S_OLN / ESC137 | C → P | (24.5, 22.6) / (24.8, 20.5) | (41.0, 22.2) / (42.07, 20.08) | 0.0 | 53 risers [18, 18, 17] |
| S_OLS / ESC136 | C → P | (11.7, 21.0) / (11.8, 23.3) | (−4.79, 21.61) / (−5.46, 23.94) | 0.0 | |
| S_CR | C → P | (12.7, 37.2) | (−3.77, 38.13) | 0.0 | |
| S_BUSA | C → B | (44.2, 51.3) | (52.17, 51.46) | 0.5 | straight 13/13 |
| ESC135 | C → B | (24.5, 51.8) | (15.37, 52.06) | 0.5 | |
| S_BUSB | C → B | (30.1, 71.7) | (38.07, 71.45) | 0.0 | |
| E850 / E849 / E848 / E728 | | GTFS nodes | | ≤ 0.1 | E728 tiled |
| S_COLUMBUS | C → grade | (1.72, 110.3) | (1.72, 119.7) | 4.01 | request 3 |
| S_OLEXIT | grade → P | (−77.7, 21.71) | (−69.48, 21.86) | 0.5 | P walkway to the OL island |

## Shots and compares
These are in `research/interiors/ruggles-station/` and are also copied to `research/raw/.../compare/`. Scratch shots are in `.agent/ruggles-circulation/`.
- `circulation-compare-forsyth.png`: the July 2021 photo next to the game at (−6.56, 4.60, 332.67, yaw 24). It shows the escalator on the left, E851 ahead and the stair on the right beyond the landing, matching the photo.
- `circulation-compare-ol.png`: the OL platform, Aug 2018 (reshot).
- `circulation-compare-cr.png`: looking down S_CR (reshot).

## Walk test (lead's walktest.py, scratch 4-zone .blend, no ignores)
Command: `python3 -I research/interiors/ruggles-station/walktest.py .agent/ruggles-circulation/all/ruggles-station.blend research/interiors/ruggles-station/circulation-routes.json`

**SUMMARY 36 / 36 passed.** The full log is in `.agent/ruggles-circulation/walktest-lead.txt`.

Routes:
- both directions for S_OLN, ESC137, S_OLS, ESC136 (C ↔ OL island) and S_CR (C ↔ CR island);
- S_BUSA, ESC135, S_BUSB (C ↔ B);
- S_FORSYTH and ESC138 (C ↔ lobby, and C ↔ street door (68.3, 2.6));
- C deck → Forsyth landing → E851 C door;
- S_COLUMBUS (C ↔ grade);
- S_OLEXIT through cage gaps A and B (street ↔ OL island).

Guards (all blocked): sideways off S_OLN, S_CR, S_FORSYTH and S_COLUMBUS mid-flight, and the landing B edge into E851.

Results:
- Air frames: 0 on every route.
- Largest per-frame drop: 0.06 m. This is the descent rate while walking down a ramp, not a snag. There is no step > 0.05 at any flight end.
- The earlier blockers (`COL_SH_col_71_nb`, `COL_SH_bridge_ne_3_0` on S_BUSB, `COL_FX_olx_div` on the OL exit) no longer block in this build.

## Acceptance self-assessment
1. Positions: all tops are within 0.5 m of GTFS except S_FORSYTH (7.75 m, photo order by lead ruling, request 2) and S_COLUMBUS (4.01 m, request 3).
2. Photo compares: Forsyth (order now matches), OL and CR done.
3. Walk test: 36/36 passed, both directions, with guards.
4. Tris: 11.6k, under the 40k budget.

## Clashes (unchanged)
- #30 greenline soffit −0.9 cuts every C→P flight.
- #34 deep cut: the C→P flights are about 50% longer than in reality (53 risers).
- Lane A's OL canopy columns at (−4 / −64 / −76, 21.4) stand in the S_OLS / S_OLEXIT lines.
- The greenline portal lintel and lane A glazing are in the game build only; walktest.py does not see them.

# r2: sideways bus flights (2026-12-21, brief `r2-upper-brief.md` §2-§3 Z2)

## What changed (only `zone_circulation.py` + `circulation-*`)
- **S_BUSA, ESC135, S_BUSB re-oriented perpendicular to the vault axis** (direction (±0.875, ±0.484), 90.0° to the
  axis, from `G.Uc`): S_BUSA and S_BUSB leave the NE side, ESC135 the SW side ("向两侧展开"). Heads sit on the vault
  band's deck edge, U = Uc(V) ± 6.955 (the plan.json `bridge_over_busway` vertices; lane A's glass line ±7.35 is
  outside it). Feet land on lane A's bus platforms (plan.json `platforms`, the walk test's ENV floors).
- Both bus stairs are now straight 2 × 13 risers (r 0.167, going 0.28, 1.25 m landing; run 7.97 m), stainless post-and-rail
  sides both sides ('rail'); r1's S_BUSA concrete cheek wall and the concrete foot pad are gone (the foot is on the
  platform now). ESC135 unchanged in build (30°, 0.8 m flats, 9.13 m).
- **Head wings** (`head_wings`): at the ESC135 and S_BUSB heads, which cut the bridge's side edge, a 0.6 m stainless rail
  stub + `COL_VC_<id>_wing_*` on each side along the edge closes the gap between the flight's side guard and Z1's edge
  guard (Z1 clips its edge rail 0.3 m past the hole). S_BUSA's head is inside the landing, so Z1's well guards close it.
- **`well_BUSA / well_ESC135 / well_BUSB`** published in the json (request 1).
- **Placement solver** `place()` (re-usable for any sideways flight): head on a deck edge at the V nearest the GTFS top
  node's V such that (a) the foot rectangle (stair: 1.5 m landing, full width; escalator: comb + 0.6 m, 1.6 m) is
  ≥ 0.35 m inside the platform polygon, (b) the whole run + foot clears lane A's bus-level columns (collider r 0.45,
  read at build time from `src/world/b/columbus/ruggles-station.js` `cols`) by ≥ 0.1 m, (c) the run has 2.1 m headroom
  under Z3's downstand girders on the landing's free edges (`zone_below.GIRDER_D/W`, read-only import).
- **S_COLUMBUS unchanged** (request 2); `VC_COLUMBUS=side` option added. **OL flights, S_CR, S_FORSYTH/ESC138,
  elevators, S_OLEXIT untouched** (identical json records).

## Placement and checks (from `circulation-geometry.json`)
| flight | head (U, V) | foot (U, V) | rel. to axis | head vs GTFS | foot inside platform | lane A column clear | headroom under Z3 girder |
|---|---|---|---|---|---|---|---|
| S_BUSA | (42.15, 49.8) | (49.13, 53.66) | 90.0° | 2.28 m | 1.38 m (A) | 0.11 m (46, 54) | 2.44 m (U 50 edge) |
| ESC135 | (22.6, 60.0) | (14.61, 55.58) | 90.0° | 8.91 m | 1.23 m (A) | 1.29 m | 2.12 m (V 56 edge) |
| S_BUSB | (32.03, 68.1) | (39.0, 71.96) | 90.0° | 4.08 m | 2.83 m (B) | 0.14 m (36, 72.4) | none crossed |

Why these V (the nearest to GTFS that pass): S_BUSA, GTFS V 50.8 → 49.8 (column (46, 54) in the run for V 50.1–53; foot
landing off platform A past V ~51.2); the head is 0.7 m from the lead sketch (42.7, 49.5). ESC135, GTFS V 51.3 → 60.0
(platform needs ≥ 56.95; column (17, 54) to 59.0; girder headroom to 60.0). S_BUSB, GTFS V 71.7 → 68.1 (platform B needs
≤ 70.55; column (36, 72.4) blocks 68.2–71.3). E728 is on the SW side, no clash with S_BUSB (brief §3.3). The S_BUSA run
stays inside the busway landing (U ≤ 50), so it is a well in the landing; ESC135 crosses the landing's SE edge low enough.

Bearings of every flight now (rel = angle to the vault axis): ESC138 / S_FORSYTH 0.3 (Q-r2-A, kept); S_OLN/ESC137 59.7,
S_OLS/ESC136 58.9 (OL exception); S_CR 57.8 (Q-r2-B, kept); **S_BUSA / ESC135 / S_BUSB 90.0**; S_COLUMBUS 29.0 (Q-r2-C,
kept); S_OLEXIT 62.1 (outside the upper level).

## Sideways options for the pending flights (Q-r2-A / B / C)
- `place(sid, v0, off, d, run, foot_len, hw, plat, pitch)` takes any deck edge offset `off`, direction (`ne`/`sw` from
  `vault_frame`), run, foot rectangle and target floor polygons. **Forsyth** (Q-r2-A): the vault head band V 5.7–13 is
  only 7.3 m long along the axis and the lobby (F, V −5..13) lies below; a sideways S_FORSYTH/ESC138 would leave the
  head's side edges (U = Uc ± 6.955) toward the lobby polygon (`G.area('forsyth_lobby')` as the foot target instead
  of a platform). The 4.6 m rise needs ~9.1 m (escalator) / ~8.3 m (stair) of run; which side fits (lobby walls,
  E851, Forsyth St doors) is not checked yet and needs the user's answer first. **CR** (Q-r2-B): cannot turn: the
  island is 6.5–7.6 m wide (V 35–41.5), a sideways 53-riser run is 16.8 m.
  **Columbus** (Q-r2-C): built behind `VC_COLUMBUS=side` (request 2).

## Stats
| build | visible tris | materials | COL_ / WALK_ / STAIR_ | GLB |
|---|---|---|---|---|
| circulation only (`.agent/ruggles-circ-r2/z`) | **11,820** (r1 11,592: +228) | 9 | 204 / 31 / 23 | 0.67 MB |
| 4 zones, files on disk 18:25 (`.agent/ruggles-circ-r2/all`; shell-r2 / fitout-r2 in progress) | 47,019 | 20 | 398 / 578 / 23 | 2.74 MB |

## Walk test (lead's walktest.py, 4-zone scratch `.agent/ruggles-circ-r2/all/ruggles-station.blend`, no ignores)
Logs: `.agent/ruggles-circ-r2/wt-{circulation,shell,below,fitout}.txt`.

| routes | passed | notes |
|---|---|---|
| circulation | **46 / 46** | 30 kept r1 routes + 16 new r2: S_BUSA / ESC135 / S_BUSB down + up from the vault axis over the head to 1.5 m past the foot; guards mid-run sideways both ways (6); deck-edge guards beside the ESC135 and S_BUSB heads, pushed outward (4). Air frames 0; largest per-frame drop 0.05 on the bus routes (0.06 on the OL routes, descent rate as r1); no step > 0.05 at any flight end. |
| shell | 17 / 22 | 3 = Z1's stale r1 bus routes (request 3; the replacements pass 3/3). 2 = "head -> ... -> SE end" and "main deck tour" stopped at (37.9, 42.3) by `COL_FX_belt_0/1/3` (fitout-r2's in-progress Dunkin' queue belts), not Z2. |
| below | 13 / 13 | |
| fitout | 23 / 23 | |

Total 99 / 104 strict; 102 / 104 with Z1's three bus routes re-pathed; the 2 left are fitout-r2's belts.

## Shots (scratch game build `.agent/ruggles-circ-r2/dist` = `build-vc.mjs`, the runtime module pointed at the scratch GLB; `--only=ground,greenline,ruggles-station`)
In `.agent/ruggles-circ-r2/` (poses in `poses.txt`):
- `s_busa_head.png` (2.82, 4.6, 364.56, 288.7, −22): from the walkway, S_BUSA dropping NE into its landing well.
- `s_busa_from_platform.png` (19.84, 0.25, 358.80, 108.7, 14): from platform A up S_BUSA through the landing well.
- `s_esc135_head.png` (8.70, 4.6, 381.98, 108.7, −22): ESC135 leaving the SW side of the bridge.
- `s_esc135_from_platform.png` (−10.10, 0.25, 388.33, 288.7, 14): ESC135 rising NE from platform A to the bridge edge.
- `s_busb_head.png` (9.51, 4.6, 384.36, 288.7, −22) and `s_busb_from_platform.png` (26.53, 0.25, 378.62, 108.7, 14):
  S_BUSB perpendicular off the NE side of the bridge, lane A column (36, 72.4) clear on its left.
- `plan_r2.png`: plan overlay (decks, bus platforms, lane A columns, GTFS nodes, flights, wells).

## Clashes / known limits (r2)
- **Lane A colliders (#30/#31):** S_BUSA's head is inside the busway landing and its run crosses no lane A outline
  (in the game it is reached only once lane A opens the concourse SE face V 48, as in r1); ESC135 and S_BUSB
  heads cross the bridge's side outline (lane A's vault band glazing/collider 0..9 at Uc ± 7.35). They are blocked in
  the game until lane A opens those sides, same as #30/#31/#33. walktest.py (no lane A) is the acceptance test.
- Lane A glazing on the bridge sides (#36 and the r2 shell "no glass" rule) is drawn across the ESC135 / S_BUSB heads in
  the game until lane A changes it.
- The S_BUSA head is 1.2 m from lane A's concourse SE face (V 48) and its -n well side 0.58 m from it: fine for walking.
