READY FOR REVIEW (Z2 circulation, prefix VC_; 2026-12-21)

# Z2 vertical circulation: notes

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
