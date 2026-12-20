# Snell Library Lower Level (LL): building brief for the LL round (lead: Snell lead, lane B)

Status 2026-12-19: **LL r1 set up** (georeference, envelope, shared scripts, runtime support for below-grade floors, zone briefs).
Zones `ll_shell`, `ll_stacks`, `ll_vc` are open for specialists. F1–F4 (zones F1, F2, F3, F4, VC, FU) are ACCEPTED and must not regress.
Rules shared by every zone: `zone-common.md` (all of it applies to the LL zones too). Lead answers: `lead-notes.md`. Verdicts: `review-ll-<zone>.md`.

## 1. Sources
| what | URL | licence / use |
|---|---|---|
| Official Lower Level map ("B / Snell Library Lower Level", 896×746 px) | https://librarydev.northeastern.edu/wp-content/uploads/2026/09/Snell-Library-Lower-Level.png (linked from https://library.northeastern.edu/ideas/snell-library-maps/) | NEU, reference only; git-ignored copy `research/raw/interiors/snell-library/plan-Lower-Level.png` |
| Per-floor services text (LL: Archives & Special Collections; Boston Books, Favat Children's & YA, Stacks, Oversize, Reference Stacks, Periodical Stacks; group study rooms; self-checkout) | https://library.northeastern.edu/ideas/snell-library-maps/ (`maps.html` in raw) | room/furniture list |
| Accessibility page ("four-story building with a basement … three elevators … two near the main stairwell, service elevator near stairwell 4 … on the basement … restrooms near the main stairs / elevator") | https://library.northeastern.edu/accessibility/ (WP API copy `research/raw/interiors/snell-library/ll/acc.json`) | elevator count/positions, restrooms |
| LL stacks photo | https://library.northeastern.edu/wp-content/uploads/2022/06/snell-zoom.jpg (raw `neu/2022_06_snell-zoom.jpg`) | reference only |
| Archives & Special Collections photo (through the glass front) | https://library.northeastern.edu/wp-content/uploads/2024/02/neu_4f233p611-highres.jpg (raw `neu/2024_02_neu_4f233p611-highres.jpg`) | reference only |
| Exterior anchor | `src/world/b/core/snell-library.js` (lane A, read only) | footprints; NO lower-level areaway, light well or LL door in the exterior (masses start at y 0, plinth 0..T) |
| Wikimedia Commons | re-checked in r3 (brief.md §7.5): no interior photo of Snell exists | no committable compares |

Library website searches (WP API `pages?search=reading room|archives|lower level`, `posts?search=…`, 2026-12-19) give no room number or plan for
the Archives reading room. `recordingstudios.library.northeastern.edu` is blocked by the proxy (not needed).

## 2. Georeference (LL)
- Implementation unchanged: `georef.py` per-floor least-squares affine from `plan.json` → `floors.LL.control_points`.
- **LL r1: 11 control points** (was 8). Pixels re-picked on the OUTER face of the map's wall line (edge scan + 6× zooms, scratch
  `.agent/snell-library-lead/ll/{edges,zoom,fit}.py`); 3 new W-facade points: `SW_N_inner` (628.5,230.5)↔(80.3,190.8),
  `W_jog_out` (628.5,296.5)↔(76.9,183.8), `W_jog_in` (597.5,296.5)↔(80.1,182.1).
- Result: `x = −0.11491·px −0.06030·py +166.224`, `z = +0.06283·px −0.11306·py +178.089` (0.131/0.128 m/px, image +x → 151.3°).
  **rms 0.67 m, max 0.97 m** (was 0.65 / 1.14), leave-one-out rms 0.89 m.
- Tried and rejected: thin-plate-spline residual correction (exact at the control points, but leave-one-out rms 0.99 m), homography
  (rms 0.59, LOO 1.20 m), similarity (rms 0.81). **Coordinator 2026-12-19: rms 0.67 m ACCEPTED as the limit of the schematic map.** The distortion of this schematic map is local (the sawtooth is drawn as 4 steps instead of 16,
  the SW wing is ~1 m off on every floor), so **±0.3 m is not reachable from the LL map**; a CAD/fire plan would be needed and is not public.
- Mitigation (same as F1–F4): the perimeter follows the exterior footprint, not the map, and **vertical elements follow the accepted upper floors**:
  - Main Stairwell 1 = the VC shaft rect (`G.holes('F1')`). In LL px it lands at x 468–509, y 431–479, inside the map's stair box
    (x 462–502, y 412–480; ≤ 0.9 m off). The map's box is 2.4 m longer toward the elevators: that strip is lobby.
  - Main elevators: same world position as F1 (core `plan.json` F1 `solids.core_N` via `G.poly('F1', …)`, cars `plan_vc.json` `elevators_main.F1`).
    In LL px the F1 core is x 447–517, y 349–419, the car face y ≈ 419 (map icons at y 375 are 5.9 m away: icons, not doors).
  - Stairs 2/3/4 boxes: LL vs F1 map positions differ by 0.7 / 1.4 / 0.5 m (world); LL doors follow the LL map, enclosures stay inside the LL envelope.
- Floor levels: **LL floor −3.0** (`G.Y['LL']`), ceiling underside **0.35** (`G.CEIL['LL']`, 3.35 m clear like F1), slab 0.25.
  Verification: no source gives the LL height. −3.0 is the only value that keeps stair 1 continuous: 4.1 m floor-to-floor = 2 × 12 risers of
  0.171 m, exactly the accepted VC flights; the exterior plinth is 0..1.1 (terrace T). Kept as "derived, not measured".
- Envelope: `G.envelope('LL')` = footprint union (no entrance-recess voids: those are F1 features) inset 0.35, cut by
  `plan.json` `floors.LL.trace.envelope_cut` (4538 m²). The cut follows the map where the LL is set back from the facade:
  the W arcade strip (LL px x 569, y 470–661, ~3.9 m inside the W1 arcade facade), the CORNER block right of the stair-2 tower, and the
  ENT recess left of the tower. Overlay: `.agent/snell-library-lead/ll/env1s.png` (raw map, not committable).

## 3. Rooms (from the map) and access
Map colours: white = public library floor; light blue = classrooms/rooms; dark grey = staff/service (closed); magenta = shelving.
| room (map label) | what | modelled by |
|---|---|---|
| Library Stacks (17 ranges), Reference + Periodicals (2 × ~6–9 ranges), Favat / Oversize wall shelving, Boston Books wall | open stacks, double-faced ranges | ll_stacks |
| 012 (light blue, beside Boston Books) | room, door to the corridor (gap at py 284–296) | shell + stacks (furniture) |
| Staff Area 070, staff strip left of 072 | closed staff room (door, no interior) | shell |
| 072, 091, 092 Group Study | glass-front study rooms with table | shell (walls/doors) + stacks (tables) |
| 077, 079 Library Instruction Room | rooms with door, tables in rows, screen | shell + stacks |
| Self Check-out, Water Fountain, Restrooms (by the elevators) | fixtures, restroom doors | stacks (fixtures), shell (restroom walls) |
| Main Stairwell 1, 2 main elevators | shaft continues from F1 | ll_vc |
| **002 + 001/003/005/007/009/011: Archives & Special Collections (INFERRED)** | 002 has NO wall line on the corridor side (x ≈ 527, py 150–230) = glass front; offices around it | shell (glass front with "archives & special collections" lettering, offices closed), stacks (reading-room tables, monitors, archive boxes, mustard accent wall) |
| Classrooms 011–017, 031–039, 041–049 | closed classrooms on the corridor ring, door gaps as drawn | shell + stacks (desks) |
| Classroom corridor ring: x 505–528 (stair 3 → stair 2), y 555–572 (031–039), x 175–200 (041–049) | stone/vinyl corridor | shell |
| Stair 2 (NW tower) + "Lower Level Classroom Entrance" elevator (LL px ~530, 615) | exit stair (closed door) + elevator from the F1 kiosk (`plan.json` F1 `solids.elev_LL`) | ll_vc |
| Stair 3 (top, by 001), stair 4 + service elevator (staff strip, NE) | emergency stairs: closed doors; service elevator: steel door | ll_vc |
| Large dark blocks (NE wing Staff Area, central block, W strip) | closed solids (walls + lid at the ceiling) | shell |

Archives location: the legend lists an "Archives Reading Room" icon that is not placed on the map, and no website gives the room. 002 is the only large room
in a suite of small rooms, opens to the corridor without a wall line (glass) and sits next to the stacks; the NEU photo shows exactly such a glass front with the
gold "archives & special collections" lettering and an open room behind (tables, monitors, Iron Mountain boxes, mustard accent wall, acoustic ceiling,
linear LED lights). **Inferred, flagged as an assumption.**

Assumptions accepted in the ll_shell review: a 2.0 m doorway `vest_corr` from the stair-3 vestibule into the E corridor (the map draws a wall line across it; without
it the corridor ring would not be public), and the N perimeter follows the footprint, so the stacks area is 2.5–3 m larger than the map there.

Access (game): the player comes down Main Stairwell 1 (walkable LL ↔ F1, zone ll_vc) into the public stacks area by the elevators. The stacks area opens to
the corridor ring at the top of the map (gap in the corridor wall at LL px x 502, y 130–139, by stair 3), so the corridor, the Archives glass front and the
classrooms are reachable on foot. The "Lower Level Classroom Entrance" is a separate elevator from the F1 grey arcade kiosk (inside the shell in the game)
to the LL corridor by stair 2. **There is no exterior LL entrance**: the exterior has no areaway or LL door, and the map shows none.
**Coordinator 2026-12-19: APPROVED** (built by the lead in `snell-library.js` as extra door entries, poses from ll_vc): `[E]` elevator teleports (a) main elevators F1 ↔ LL and (b) the classroom-entrance kiosk F1 ↔ LL corridor, using
the existing door mechanism if the coordinator agrees (they would be "doors" with `out` on F1 and `in` on the LL; doors.js/registry.js are not edited).

## 4. Photos and finishes (reference only, NEU)
| photo | room | what it gives |
|---|---|---|
| `2022_06_snell-zoom.jpg` | LL stacks aisle | cream steel ranges ~2.2 m (7 shelves incl. base), bound periodicals (red, blue, green, yellow, black), grey carpet (sample #9b9783 ≈ `floor_carpet` #8a857b), acoustic tile ceiling with continuous troffer rows ALONG the aisles, wood study carrel + wood slat chair at the aisle end, white wall beyond |
| `2024_02_neu_4f233p611-highres.jpg` | Archives & Special Collections | glass front with gold lowercase "archives & special collections" + grey ring pattern frit, white walls, mustard accent wall (`fab_yellow`), dark tables (`frame`), PC monitors, archive boxes (white `desk_white` / grey `fab_grey`), linear LED strips crossing at angles, acoustic ceiling |
Materials: NO new keys (the building is at 20). Use `floor_carpet`, `floor_stone` (corridors), `wall`, `ceiling_lt` (acoustic), `light`, `glass`, `frame`,
`fab_yellow`, `desk_white`, `fab_grey`, `wood`, `core`, `sign`, and the existing colour keys for book blocks.

## 5. Runtime support (lead, done)
- `src/world/interiors/snell-library.js` `belowGrade()`: the engine ignores walkable surfaces below y = 0 (`heightAt` starts at 0). The module records the Snell
  surfaces that reach below 0 while its GLB loads and answers for them only where the engine finds nothing above 0. Approved by the coordinator 2026-12-19 (contained to Snell's own surfaces). Verified with a scratch LL test box
  (`.agent/snell-library-lead/lltest/b.png`: player stands on −3.0, ceiling lights at 0.35 visible, no terrain inside). Lane A request #14 asks for the engine fix.
- Exterior colliders start at y 0, so they never block the LL (feet −3.0, head −1.2).
- Terrain does not occlude the LL from inside (the ground is single-sided and above the LL ceiling plane's back side). No lane-A request needed for terrain.

## 6. Shared-script changes for the LL (lead)
- `georef.py`: `envelope('LL')` (§2), `stair1_bottom()` (reads `plan_ll_vc.json` `"stair1_bottom"`; default `'F1'`).
- `zone_vc.py` (accepted, 3-line change): the bottom-of-shaft branch (whole-shaft stone floor + WALK, under-stair closure) uses `BOTTOM = G.stair1_bottom()`
  instead of the literal `'F1'`. While `stair1_bottom` is `'F1'`, the geometry is identical to the accepted one.
- `zone_f1.py` (lead): when `stair1_bottom() == 'LL'`, the F1 floor slab is cut by the shaft rect (`K.slab_shape`), and VC's normal landing takes over.
- Main generator: `ZONES += ['ll_shell', 'll_stacks', 'll_vc']` (missing files are skipped).
- `plan.json`: LL control points (11), `floors.LL.trace.envelope_cut`.

## 7. Zones
| zone | brief | owner | budget (visible tris) |
|---|---|---|---|
| ll_shell | `zone-ll-shell.md` | LL shell specialist | ≤ 14k |
| ll_stacks | `zone-ll-stacks.md` | LL stacks/furniture specialist | ≤ 26k |
| ll_vc | `zone-ll-vc.md` | LL VC specialist | ≤ 7k |
Building after the LL: ≤ 170k visible tris (121k now), GLB ≤ 3.5 MB (2.23 MB now), 20 materials. If it does not fit: split the LL into a second GLB
(`snell-library-ll`) loaded only near/below grade, proposed to the coordinator before anyone builds it.

## 8. Regression (F1 accepted views)
Before-shots with the accepted GLB: `.agent/snell-library-lead/ll/pre_{hub,lobby_gates,doors_in,elev_stair,shaft_in,lobby2}.png` (cams in `ll/regcams.txt`).
After the final full export the same cams are re-shot and pixel-diffed. Expected change: only `shaft_in`/`elev_stair` (the F1 landing now has the down flight).

## 9. Open issues
1. Archives location inferred (§3). 2. Georef residual 0.67 m rms (§2). 3. LL floor −3.0 derived, not measured. 4. No openly licensed LL photo: compares stay in raw.
5. Elevators: `[E]` teleports approved by the coordinator (§3); the lead adds them once ll_vc's door faces exist.

## 10. Next step
Specialists build `ll_shell`, `ll_stacks`, `ll_vc`; the lead reviews (`review-ll-<zone>.md`), runs the full export, the regression diff (§8) and the walk test.
