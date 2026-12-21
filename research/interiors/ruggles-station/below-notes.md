READY FOR REVIEW (r2), Z3 below, 2026-12-21: the review-below.md round 1 fix list is applied

## Round 1 fixes
1. **Platform WALK_ at `G.Y('P')`** (tops exactly at −4.45), made with `K.walk_fill` from the plan.json platform polygons via `G.UV`. 313 strips in total.
   - `WALK_BD_olplat_*` covers the whole 'Ruggles - Orange Line' polygon, U −56.9..68.24.
   - `WALK_BD_crplat_*` covers 'Ruggles - Commuter Rail - Tracks 1 & 3', U −56.5..68.24. I merged the building_passage polygon with the open SW part along their shared edge (−0.2, 41.5)–(−0.32, 34.98). The SW part is included because Z2's S_CR foot moves to U ≈ −3.3 with the longer game run; the brief named only the building_passage polygon, so please confirm.
2. **`COL_BD_platedge_*`** (26 boxes), P − 1.0..P + 1.2, 0.15 thick, just outside every polygon edge: both long edges and all four end caps.
   - The thickness goes outward, chosen from the polygon's orientation.
   - There is one gap: the OL SW end cap at V 20.30..23.90, for S_OLEXIT (GTFS bottom V 22.1, plan width 3.0, +0.3 each side).
   - The OL and CR flights start inside the islands, so they need no gaps.
3. **Walk test:** `research/interiors/ruggles-station/below-routes.json`, run on `.agent/ruggles-below/ruggles-station.blend` (zone `below` only, no `--ignore` needed):
```
OL island SW end -> NE end (around the map frame) end ( 65.95, 21.00) y -4.45 want -4.45  max drop 0.00 air  0 t 28.4s  OK
OL island NE end -> SW end (back)            end (-49.95, 21.00) y -4.45 want -4.45  max drop 0.00 air  0 t 27.8s  OK
CR island under the deck (0,38.5) -> (60,38.5) end ( 59.95, 38.50) y -4.45 want -4.45  max drop 0.00 air  0 t 14.4s  OK
CR island: deck -> open SW part (S_CR foot) -> back end (  4.93, 38.50) y -4.45 want -4.45  max drop 0.00 air  0 t 27.6s  OK
guard: OL NW edge (NW track; OSM edge V 15.25 at U 20) end ( 20.06, 15.60) y -4.45  blocked OK
guard: OL SE edge (SE track)                 end ( 19.97, 25.49) y -4.45  blocked OK
guard: OL NE end cap                         end ( 67.88, 20.99) y -4.45  blocked OK
guard: OL SW edge beyond the deck (NW track) end (-29.75, 17.31) y -4.45  blocked OK
guard: OL SW end cap beside the exit gap     end (-56.39, 18.75) y -4.45  blocked OK
guard: CR NW edge (track 1)                  end ( 30.07, 34.87) y -4.45  blocked OK
guard: CR SE edge (track 3)                  end ( 29.94, 40.91) y -4.45  blocked OK
guard: CR NE end cap                         end ( 67.86, 37.96) y -4.45  blocked OK
guard: CR SW end cap                         end (-56.14, 38.44) y -4.45  blocked OK
SUMMARY 13 / 13 passed; []
```
   - With `--no-below` (bare engine) the result is 0 / 13, as expected: the platforms depend on the `belowGrade()` wrapper.
   - **Route detour:** the OL route detours to V 23 / V 18 around COL_BD_mapframe (V 20.65..20.95), which sits on the lead's straight V 21 line.
   - **NW guard threshold:** v_min is 15.2, not 15.6. At U 20 the OSM polygon's NW edge is at V 15.25, and the player stops at 15.60 = edge + 0.35 radius.
   - **No S_OLEXIT route:** "OL SW end out through the exit gap" needs Z2's stair (without it the player steps onto the engine's 0). Z2's route OL platform ↔ Ruggles St covers it.
- **Stats:** visible tris 2276 (unchanged), materials 4, helpers COL_ 33, WALK_ 313, STAIR_ 0.

---
(r1 status, superseded by r2 above) Z3 below, 2026-12-21; lead answers in review-below.md round 0 applied

Lead round 0, applied:
- (1) `CROSS_BEAM_STEP = 0`: no cross beams.
- (3) Frame objects renamed `BD_mapframe_*` / `COL_BD_mapframe`.
- (4) SE OL wall checked: its CR face is at SE track + 3.3 ≤ V 31.1, so S_CR (V ≥ 35.35), E849 and the CR island (V ≥ 35) are clear. Shot `.agent/ruggles-below/cr_ns.png` at "-8.18,-4.45,363.77,138,0" = (30, 38.2) on the CR island, looking SW: the wall stands beyond track 1, and the S_CR / E849 holes are open.

- **Build:** `python3 -I assets/blender/interiors/ruggles-station.py below --out=.agent/ruggles-below --strict`.
- **[stats]:** visible tris **2276** (budget 30k), materials **4**: concrete, grille, light, stainless. Helpers: COL_ 7 (OL walls, map frame), WALK_ 0, STAIR_ 0. GLB 0.10 MB.
- **Ceiling holes** (printed by the build; Z2 liners go on these), as (U0, U1, V0, V1):

| hole | U0 | U1 | V0 | V1 |
|---|---|---|---|---|
| OLN | 24.2 | 37.44 | 19.3 | 24.2 |
| OLS | 0.5 | 12.1 | 19.4 | 24.5 |
| E850 | 18.0 | 20.6 | 16.8 | 19.4 |
| CR | 0.5 | 13.0 | 35.35 | 39.85 |
| E849 | 18.2 | 20.8 | 36.4 | 39.0 |

### Shots and compares
Scratch PNGs are in `.agent/ruggles-below/`. Compares are in `research/raw/interiors/ruggles-station/compare/below-*.png`; all their references are openly licensed.

| compare | reference | game shot |
|---|---|---|
| `below-ol1-2018.png` | OL platform (1) Aug 2018, CC BY-SA 3.0, Pi.1415926535 | refined pose **"-5.62,-4.29,331.59,146,0,58.7"** = (55.5, 18.4) facing SW, vfov 58.7; greenline soffit hidden. Well W1 and the map frame land within ~2 % of the frame width of the photo; coves, edge strips and mesh-lined walls read the same. |
| `below-ol1-2018-asis.png` | same | as is: greenline's −0.9 soffit hides the ceiling and wells (#30). |
| `below-ol-ne-2025.png` | OL platform July 2025, CC BY 4.0, 4300streetcar | pose "-0.5,-4.45,333.69,318,6,53" = (57.4, 23.6) facing NE: W2 at the NE edge, coves ending in arches at the deck end, SE mesh wall. |
| `below-busway-2025.png` | MBTA lower busway Mar 2025, CC BY 4.0, 4300streetcar | brief pose "2.66,0,387.2,318,8": bridge edge girders and landing girders. The reference actually looks SE at platform B and shows lane A's roof (see sources). |
| `below-under-se-2025.png` | View under concourse Sep 2025, CC BY-SA 4.0, Pi.1415926535 | "6.94,0,434.43,318,8" = (−12, 97) facing NE: lane A's glazed SE box (solid from y 0, #31a) hides the rounded SW girder. |

Underground shots need a scratch-only build, `.agent/ruggles-below/build.mjs`. Nothing in src is changed. Its flags:
- `--underground`: camera y < 0 → fly without the y ≥ 0 clamp;
- `--nosoffit`: drops greenline's −0.9 soffit, only to look at Z3;
- `--nolaneA`: stubs `b/columbus/ruggles-station.js`;
- it swaps the runtime stub for the scratch GLB.

### Acceptance self-assessment
1. **Photo compares.** Done (above).
   - OL hall: grille ceiling, two light wells, fluorescent edge strips, coves, mesh-lined board-formed walls and the map frame match photo (1) / July 2025 in position and proportion.
   - The busway / SE extension compares can't be judged until Z1's slab exists and lane A opens the SE box.
2. **Walk test: NOT POSSIBLE in the game today.** `walkable.heightAt()` (src/core/engine.js) starts at `best = 0`, so a surface below 0 is never returned. Teleporting to y −4.3 on the OL island puts the player back on y 0; even fly mode clamps to it. greenline's platforms at −4.45 are therefore not walkable at all (same as Snell's request #14, which Snell works around with `belowGrade()` in its runtime module). This blocks Z2's C↔P walk tests too.
   - Static check instead:
     - my only platform obstacle is COL_BD_frame, U 45.85..48.85 × V 20.65..20.95. It leaves ≥ 4.7 m clear on each side and is 5 m beyond the OLN / ESC137 foot (U ≈ 40.5).
     - the wall COL_ are over the trackbed, ≥ 3.5 m outside both platform edges.
     - I add no new piers on the busway; girders and beams are ≥ 3.2 m up, so the lanes stay walkable around lane A's columns. A walk-mode shot at the busway (y 0) works.
   - Also: the common rules' walk build `--only=ground,greenline,ruggles-station` still loads **lane A's** `b/columbus/ruggles-station.js`, which has the same module name. Stubbing it needs `--nolaneA` (my scratch script).
3. **Tris:** 2276 / 30k.

### Known clashes (not mine; for the lead)
- **#30:** greenline's flat soffit (−0.9) hides the OL / CR ceilings at −0.45, both wells and the top of the coves. Only the lower coves, walls and frame show today.
- **greenline's covered section** runs U −30.6..76.3, wider than the deck (1.5..68.1). Its soffit and its headwall at U ≈ 76 show beyond my NE ceiling edge. Its OL platform stops at U 68.2, but the real platform and the glazed shelter continue NE into the open cut.
- **greenline's single open cut has no wall between the OL and CR tracks.** My SE OL wall (COL_ −6..3.8) now separates them under the deck.
- **#31a:** lane A's SE extension is a glazed box with a collider from y 0, which hides the SE-extension girders.
- **Terrain at y 0** passes through the plenum (−0.45..3.8). I kept the well drums below 0 (depth 0.4 instead of the photo's ~0.7) so the lit discs show from below.
- **Bridge girders:** they float under lane A's open busway roof until Z1's C slab (3.8..4.6) exists.

---
# Z3 below the deck (BD_): notes

## Questions / requests to the lead (answered in review-below.md round 0)
1. **Bridge cross beams.** The brief asks for downstand beams "every ~7.4 m" under the bridge. No cited photo shows the bridge soffit between the edge girders (photo 6 shows only the SW edge girder of the SE extension, underside in shadow). I built them at the brief's 7.4 m (`CROSS_BEAM_STEP`, set it to 0 to drop them). Please confirm or give a source.
2. **Bridge piers.** No cited photo shows a pier under the bridge or the SE extension. Photo 6 shows the SE extension's SW girder spanning over the parked cars with no pier in view. The round concrete columns in the lower-busway photo (March 2025) are the busway-roof columns, and lane A already builds them (`cols`, V 54 / 72.4 / 89.1, Ø 0.84, colliders). So I built **no new piers**. Confirm.
3. **Shelter.** Photo (1) shows the black frame with the orange "RUGGLES" panel. It is a map/sign frame about 2.7 m long, not a glazed waiting shelter. I measured it at U 46.0–48.7, V 20.8, under light well W1 (see below), and built the frame only. The real glazed shelter (black grid, photos (3) and July 2025) stands **beyond the NE deck edge**, at about U 75–80. greenline's OL platform polygon ends at U 68.2, so it cannot stand there; it is outside Z3 (lane A / greenline).
4. **OL hall walls: brief V ≈ 14.8 vs. reality.** 14.8 is the NW track centre. greenline's (covered) cut wall is at V 11.1–11.4, i.e. track − 3.0. Photo (1) shows the mesh-lined walls about one track-clearance outside the rails. I put the NW lining face at track − 2.9 (V ≈ 11.2–11.6). The SE OL wall (between the OL and CR tracks) does not exist in greenline at all, which has one open cut. I built it at SE track + 2.9 (V ≈ 29.6–30.7), 0.4 thick, from the cut floor −6.0 to the deck soffit 3.8. The CR track 1 centre stays ≥ 2.0 m from its CR face.
5. **Ceiling/well split with Z2:** my ceilings (−0.45) have rectangular holes for the C→P flights (footprints below, computed from the GTFS top nodes and Z2's brief: game run ≈ 16 m, hole ends where the flight is 2.1 m under the ceiling). **Z2's well liners should run from the deck soffit 3.8 down to −0.45 on these rectangles.** I add no plenum liners. I close the plenum only at the two deck ends (U 1.5, 68.1), except over the holes. If Z2's flights end up with different widths or runs, change `HOLES` in zone_below.py (one place), or tell me.

## Sources and measurements (photos in research/raw/interiors/ruggles-station/commons/img, reference only)
- **(1)** Orange Line platform at Ruggles station (1), August 2018.jpg: CC BY-SA 3.0, Pi.1415926535.
  - The platform edges vanish at image (655, 414), so pitch is 0.
  - Yellow-edge widths give an eye height of 1.86 m (platform 10.4 m between the edge strips minus 0.6 m each).
  - f ≈ 733 px (1100 px wide, 4:3 compact at 24 mm-eq).
  - The ESC137 foot (GTFS 34.6, 20.3) is 20.7 m ahead, so the camera is at **(55.5, 18.4) looking SW** (brief pose (48.0, 21.0); refined pose below).
  - **Light well W1** centre at 7.05 m ahead and 1.6 m left: **(48.2, 20.0)**. Disc ≈ 2.8 m, stainless collar ≈ 4.0 m, drum depth ≈ 0.7 m.
  - **Map frame**: 6.8–9.5 m ahead, 2.4 m left: U 46.0–48.7, V 20.8, top ≈ 2.9 m.
  - **Section**: a flat black grille over the island between the two track centrelines, with fluorescent strips at its two edges. Concrete coves curve down from the strips to the walls, meeting them at P + 2.3. Below that is board-formed concrete, and black perforated panels from the trackbed up to P + 1.8.
  - No white wall tubes under the deck. Those are in photo (2), which looks SW under lane A's OL canopy, outside Z3.
- **July 2025**: Orange Line platform at Ruggles station July 2025.jpg, CC BY 4.0, 4300streetcar. Looking NE to the open NE end.
  - **Light well W2** 8.6 m ahead, 2.6 m left of a camera about 2.15 m from the SE edge: **(66.0, 21.0)**, its collar right at the ceiling's NE edge.
  - The SE OL wall carries the same black mesh lining up to the deck edge.
- **(3)** Orange Line platform at Ruggles station (3), August 2018.JPG (CC BY-SA 3.0): the same NE end. No third well between W1 and the deck edge.
- **Lower busway**: MBTA Ruggles station lower busway March 2025.jpg, CC BY 4.0, 4300streetcar.
  - The view looks **SE** across platform B toward the Renaissance garage (OSM w301680529, V 90..127), not NE as the brief pose says.
  - The steel-truss roof and round columns are lane A's busway roof. The bridge is outside the frame.
- **View under concourse**: View under concourse at Ruggles station, September 2025.jpg, CC BY-SA 4.0, Pi.1415926535.
  - It shows the SE extension's **SW edge girder**: a concrete fascia with a large rounded (quarter-round) bottom, spanning over the parked cars.
  - The camera is SW of the extension, ≈ (−12, 97), looking NE.
  - Z3 builds that girder profile (rounded bottom at 3.2 = soffit 3.8 − 0.6) along both bridge edges and the SE extension edges, plus the busway-landing edges.

## Built (zone_below.py)
- **OL ceiling:** a grille slab at P + 4.0 (−0.45..−0.35) between the two OL track centrelines, U 1.5..68.1. It is made of cells around the flight and elevator holes, with round holes for W1 / W2.
- **Light strips:** `M['light']`, 0.22 wide, along both ceiling edges.
- **Coves:** concrete quarter ellipses from each ceiling edge (track centre) to the wall face (track ∓ 2.9) at P + 2.3. They are two-sided ribbons.
- **NW lining:** concrete −6.0..P + 2.35, with black perforated panels (`grille`) from T − 0.2 to P + 1.8, and COL_ from −6 to P + 4.
- **SE OL wall:** 0.4 thick, −6.0..3.8 (it closes the plenum between the halls), with the same panels on its OL face. COL_ over the full height.
- **Light wells W1 (48.2, 20.0) and W2 (66.0, 21.0):** stainless collar r 1.4–2.0 just under the ceiling, stainless drum r 1.4, 0.4 deep, lit disc at the top, one tube across.
- **Map frame (photo (1)):** two black posts and a top rail with chamfered corners, U 46.0–48.7, V 20.8, 2.6 m high, plus COL_. The orange panel is Z4's.
- **CR ceiling:** grille at P + 4.0 from the SE OL wall's CR face to track 3 + 2.9, with strips over tracks 1 and 3 and holes for S_CR and E849. **There is no photo of it**; I followed the brief's "same ceiling style".
- **Plenum closers:** at U 1.5 and U 68.1, −0.45..3.8, open over the OLS / CR holes that run out of the deck. There is also a dark edge beam under the NE ceiling edge (July 2025).
- **Girders:** along the bridge edges (plan.json `bridge_over_busway`) and the SE extension edges (`se_extension`, to V 110.3), and along the busway-landing SE / SW / NE edges. Profile: outer face at the deck edge, quarter-round outer bottom r 0.6, bottom at 3.2, 0.8 wide (View under concourse Sep 2025).
- **Cross beams:** none (lead #1).
- **Bridge lights:** two strip lights along the vault axis ± 3.5 under the soffit (brief).
