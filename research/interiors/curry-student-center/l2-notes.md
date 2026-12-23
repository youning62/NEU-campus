# Curry L2 (2nd floor, Indoor Quad level): parts A (l2_shell) + B (l2_quad)

> **PAUSED (2026-12-23):** Curry L2 is on hold per user. Unreviewed WIP, not wired into ZONES or the game build.

**READY FOR REVIEW** (specialist, 2026-12-22). Files: `assets/blender/interiors/curry-student-center/l2_shell.py`, `l2_quad.py`, this note. Nothing else edited (zone_l1.py, zone_l2.py, curry-student-center.py ZONES, georef/materials, src/**, shared GLB untouched; no git writes).

## Questions / findings for the lead (问题)

- **N-2 (important, Q1 extension): the 24 "upper" four-tops (QP y 177–331, u 24.8–30.2) stand IN the Pit, not on L2.** QP draws thick walls round them on three sides (x 413 = v 34.16, y 178 = u 30.42, x 990 = v 11.63) and their only open side is the pit edge u 24.5. The packet text agrees: "Pit ~40'×78'" = u 17.07–30.0 × v 10.9–34.2 (12.9 × 23.4 m = 42' × 77'; the pit alone, u 17.07–24.5, would be only 24' wide) and "Pit existing seating: 90 people" ≈ 24 four-tops. So I fenced the whole pit + tables zone (u 17.07–30.42 × v 10.87–34.28) and did **not** build those tables (pit level unknown). ROOMS' `quad_e` is built only north of the x 413 line (pods + recess). Please confirm with Q1.
- **N-1: QP south strip not in ROOMS.** QP draws a walkable strip x 990–1110 (u 17.07–29.96 × v 6.95–10.87/11.63) between the pit/TV wall and the south glazing, with the SE red sofa pod (1025, 200/303) that zone-l2.md part B asks for. Built as `quad_s` (floor + WALK). If the lead disagrees, delete its floor call and close it at u 17.07.
- **N-3: bridges vs QP gallery line.** QP's solid line y 757 (u 7.82) runs the whole gallery including v 39–41.6 and the notch at v 11.05–13.39; read literally, the bridges would not open into the Quad. I followed ROOMS (bridge_n / bridge_s open at u 7.0) and put the gallery counter rail only along the void (v 12.4–39.0). The QP notch (x 945–1005 × y 715–757 → u 7.88–9.46 × v 11.05–13.39) is **not built** (purpose unknown; left as open floor).
- **N-4: NW lobby differs from the ROOMS rect.** QP: the double door is in a wall at y 729 (u 8.91, not 8.71), and opens (swing toward −u) into a vestibule u 7.82–8.91 × v 41.54–47.36 that is closed toward the court stair (u 7.82) and toward the north (x 75, v 47.36). The NW stair door (u 7.3, v 48.4–49.75) lands in a corner u 7.3–11.8 × v 47.36–50.0 that QP shows open to the Quad (venue dotted line x 25). Built that way: stair door → corner → quad_nw directly; the vestibule (the L2 end of the closed court switchback) is reached through the open double door.
- **N-5: north lounge outline.** ROOMS quad_n runs to u 30.0; QP closes the lounge at u 28.59 (y 225, with glazing x 190–230) and a diagonal NE wall (QP (70,260)→(137,232)). Built per QP. North side: wall v 48.53 (QP x 45 = the lead's v 48.35–48.5) and glazing v 47.36 (QP dash-dot x 75) with the window strip behind it (walkable, open at u 16.5).
- Q1 (pit level), Q2 (WA mezz), Q3 (wide stair, its footprint is flat L2 floor), Q4 (SW stair: door built closed), Q5 (elevator door: none), Q6 (closed rooms) unchanged.

## Openings left for L1 (F1–F6; L1-owned, nothing changed in zone_l1)

| L1 item | L2 side as built |
|---|---|
| F1 green stair top (3.95, 39.0) | void collider gap u 3.25–4.65 at v 39.0 (Z.GREEN_GAP); bridge_n floor + WALK from v 39.0. zone_l1 still has GS_gate / MZ_glass across it |
| F2 NW 180° stair door u 7.3, v 48.4–49.75 | no L2 wall there; lobby floor/WALK from u 7.4; header wall_paint u 7.2–7.4, y 6.6–7.0 over zone_l1's NS_front (top 6.6). zone_l1 NS_door still closed |
| F3 SW stair (Q4) | door u 7.76, v 7.92–8.94 (QP x 1085–1059) built as a separate closed wood leaf `L2_SHELL_sw_door` + `COL_L2_sw_door` in a gap of the wall: delete those two to open it |
| F5 WA mezzanine (Q2) | `COL_L2_wa_edge` at u 0.15 (v 10.6–40.85) closes strip_w toward the WA; delete it when part C lands |
| F6 glass elevator | L2 shaft u 11.50–14.32, v 12.35–15.27 (QP 897–972 × 590–662), SLAB → 7.0, glass + steel mullions/rails + cap, `COL_L2_elev`, no door (Q5) |
| court switchback (requests #24) | vestibule west wall u 7.82 closed |

## Levels, frames
Floor finish SLAB 4.30 → L2 4.31 (carpet) on zone_l1's slab, WALK top 4.31; walls / columns SLAB → L2_CEIL 7.0 (provisional); ceiling 7.0–7.1 for u ≥ 7.0 (zone_l1's CE_high covers u < 7.0, no overlap). No geometry below 4.30 → no z-fighting with zone_l1's slab, MZ fascia / glass / rail (L2 adds colliders only on the void).

## What was built
**Part A (l2_shell):** floors + WALK (quad_w, quad_sw, quad_c, quad_e north, quad_nw, quad_n, nw_vest, nw_lobby, recess, quad_s, bridge_n, bridge_s, strip_w); plain non-walkable finish on the pit zone; closing walls 0.2 m wall_paint with colliders (court v 40.85, vestibule, lobby v 50.0, north v 48.7/48.53, lounge NE/E with glazing, recess with closed double doors u 35.62, east u 30.42/30.03 with closed door v 11.83–12.8, south strip end, south glazing v 6.95 on a closed back wall, SW wall + closed door, bridge_s/strip_w south v 10.6); open glass double door (leaves swung into the vestibule, steel frames); 18 white 0.85 m columns (row_m, row_e, u 24.2 row) + 8 white 0.7 m columns (pod pairs, SW pods) at the QP squares; glass elevator shaft; ceiling + 67 downlight discs; colliders on the void (with the green-stair gap), the WA edge and the pit/tables perimeter.
**Part B (l2_quad):** 21 four-tops (quad_w) + 9 gallery two-tops (linked duplicates); gallery counter rail (glass, steel posts, wood_light ledge) at u 7.82 along the void with one collider u 7.0–7.92; 59 sofa modules (red / dark, back on the side away from the low tables) + 16 tan low tables, colliders per sofa cluster; curved bench (trim_white body, wood_light top); glass + steel pit rail on all pit-zone edges (no bleachers, stairs, pit floor or pit tables); carpet bars (25 red, 17 dark, fixed seed, ~10 % of the carpet, flat quads at L2 + 0.003/0.004); coffered ceiling over quad_e/pit tables (96 red 0.6 m squares on a 1.2 m grid + discs).
Materials: 12 existing keys used, 0 new.

## Budget (scratch build `.agent/curry-l2/`, l1 + l2)

| item | A | B | total | limit |
|---|---|---|---|---|
| visible tris | 2,298 | 7,680 | **9,978** | A 8k / B 14k / all 28k |
| COL | 67 | 49 | 116 | A 70 / B 60 |
| WALK | 15 | 0 | 15 | A 15 / B 10 |
| STAIR | 0 | 0 | 0 | |
| GLB | | | 1.95 MB vs 1.63 MB l1-only = **+0.32 MB** | 0.95 MB |

## Walk test (`.agent/curry-l2/walktest_l2.py`, copy of walktest_r5 + L2 routes, guards and a 0.1 m flood fill; log `.agent/curry-l2/walktest.txt`)
**51/51 passed.** Start points: green-stair top (3.95, 39.3) and NW stair door (7.6, 49.07), both at 4.31 (the L1 sides are still gated, F1/F2).
    ROUTE green top -> bridge_n -> quad_w (gallery)            end ( 11.98, 36.05) y 4.31 ymin 4.31 miss  0.05  OK
    ROUTE green top -> strip_w -> bridge_s -> quad_w           end ( 12.03, 20.00) y 4.31 ymin 4.31 miss  0.03  OK
    ROUTE quad_w -> quad_sw (SW pods aisle)                    end ( 15.43,  9.60) y 4.31 ymin 4.31 miss  0.07  OK
    ROUTE quad_sw -> quad_s strip -> east end                  end ( 28.97,  8.50) y 4.31 ymin 4.31 miss  0.03  OK
    ROUTE quad_w -> quad_c -> quad_e pods -> recess doors      end ( 34.93, 38.00) y 4.31 ymin 4.31 miss  0.07  OK
    ROUTE quad_c -> north lounge (gap between the red blocks)  end ( 20.22, 44.96) y 4.31 ymin 4.31 miss  0.05  OK
    ROUTE north lounge -> quad_nw -> NW lobby                  end (  8.07, 48.98) y 4.31 ymin 4.31 miss  0.08  OK
    ROUTE NW lobby -> window strip behind the lounge glass     end ( 25.15, 47.95) y 4.31 ymin 4.31 miss  0.05  OK
    ROUTE quad_w -> wide-stair footprint -> QP double door -> vestibule end (  8.40, 46.76) y 4.31 ymin 4.31 miss  0.04  OK
    ROUTE NW stair door -> lobby -> quad_nw -> quad_w          end ( 11.99, 36.08) y 4.31 ymin 4.31 miss  0.08  OK
    ROUTE NW stair door -> lobby -> vestibule (via quad_nw)    end (  8.39, 42.25) y 4.31 ymin 4.31 miss  0.05  OK
    ROUTE quad_w -> green-stair top (back)                     end (  3.98, 39.33) y 4.31 ymin 4.31 miss  0.04  OK
    GUARD gallery rail (quad_w -> void)                        end (  8.27, 25.70) y 4.31 ymin 4.31 miss  5.27  OK
    GUARD pit fence u 17.07 (quad_w -> pit)                    end ( 16.66, 25.70) y 4.31 ymin 4.31 miss  4.34  OK
    GUARD pit fence v 34.28 (quad_c -> pit)                    end ( 20.50, 34.69) y 4.31 ymin 4.31 miss  4.69  OK
    GUARD pit fence QP x 413 (quad_e -> pit tables)            end ( 27.60, 35.86) y 4.31 ymin 4.31 miss  5.86  OK
    GUARD pit fence TV line (quad_s -> pit)                    end ( 21.00, 10.44) y 4.31 ymin 4.31 miss  3.56  OK
    GUARD strip wall QP x 990 (quad_s -> pit tables)           end ( 27.00,  9.90) y 4.31 ymin 4.31 miss  4.10  OK
    GUARD void guard strip_w (u 2.6)                           end (  2.19, 25.00) y 4.31 ymin 4.31 miss  2.31  OK
    GUARD void guard bridge_s (v 12.4)                         end (  4.50, 11.99) y 4.31 ymin 4.31 miss  3.01  OK
    GUARD void guard bridge_n (v 39.0, off the stair gap)      end (  6.00, 39.41) y 4.31 ymin 4.31 miss  3.41  OK
    GUARD WA edge u 0 (Q2)                                     end (  0.60, 25.00) y 4.31 ymin 4.31 miss  3.60  OK
    GUARD court wall v 40.85 (bridge_n -> court)               end (  4.00, 40.40) y 4.31 ymin 4.31 miss  2.60  OK
    GUARD vestibule west wall (court stair, closed)            end (  8.27, 44.50) y 4.31 ymin 4.31 miss  3.27  OK
    GUARD lobby north v 50.0                                   end (  9.50, 49.55) y 4.31 ymin 4.31 miss  2.45  OK
    GUARD north wall v 48.7 (quad_nw)                          end ( 14.00, 48.28) y 4.31 ymin 4.31 miss  2.72  OK
    GUARD lounge glass v 47.36                                 end ( 25.04, 46.91) y 4.31 ymin 4.31 miss  1.09  OK
    GUARD lounge east wall u 28.6                              end ( 28.14, 43.50) y 4.31 ymin 4.31 miss  2.86  OK
    GUARD recess double doors u 35.6                           end ( 35.17, 38.00) y 4.31 ymin 4.31 miss  2.83  OK
    GUARD east wall u 30.4 (quad_e)                            end ( 28.33, 34.90) y 4.31 ymin 4.31 miss  3.67  OK
    GUARD east wall strip end u 29.96                          end ( 29.51,  8.50) y 4.31 ymin 4.31 miss  2.49  OK
    GUARD south glass v 6.95                                   end ( 20.00,  7.28) y 4.31 ymin 4.31 miss  3.28  OK
    GUARD SW door (closed, Q4)                                 end (  8.21,  8.40) y 4.31 ymin 4.31 miss  3.21  OK
    GUARD bridge_s south wall v 10.6                           end (  4.50, 10.95) y 4.31 ymin 4.31 miss  2.95  OK
    GUARD glass elevator shaft                                 end ( 11.16, 13.80) y 4.31 ymin 4.31 miss  4.84  OK
    GUARD curved bench                                         end ( 12.80, 44.54) y 4.31 ymin 4.31 miss  2.74  OK
      unreachable pocket 1: 55 cells (0.55 m2) around uv (6.58, 49.02)
      unreachable pocket 2: 16 cells (0.16 m2) around uv (17.45, 46.70)
      unreachable pocket 4: 24 cells (0.24 m2) around uv (25.41, 34.74)
      unreachable pocket 5: 29 cells (0.29 m2) around uv (29.48, 34.72)
      unreachable pocket 8: 23 cells (0.23 m2) around uv (25.29, 11.08)
      unreachable pocket 9: 15 cells (0.15 m2) around uv (29.24, 11.08)
      room quad_w         component 0 REACHABLE
      room quad_sw        component 0 REACHABLE
      room quad_c         component 0 REACHABLE
      room quad_e(north)  component 0 REACHABLE
      room quad_n         component 0 REACHABLE
      room quad_nw        component 0 REACHABLE
      room nw_lobby       component 0 REACHABLE
      room nw_vest        component 0 REACHABLE
      room recess         component 0 REACHABLE
      room quad_s         component 0 REACHABLE
      room bridge_n       component 0 REACHABLE
      room bridge_s       component 0 REACHABLE
      room strip_w        component 0 REACHABLE
      room window strip   component 0 REACHABLE
      room stair footprint component 0 REACHABLE
Flood fill: every built room is in the arrivals' component. Remaining unreachable cells are not enterable slivers (< 0.3 m², closed by colliders): zone_l1's NS top landing behind its closed door (6.58, 49.02; F2), between the row_e column and the lounge sofas (17.45, 46.70), between the pod columns/sofas and the pit rail (25.4 / 29.5, 34.7) and (25.3 / 29.2, 11.1).

## Overlay and shots (raw / scratch, not committed)
- Plan overlay (L2 objects y 4.2–7.2 + COL/WALK drawn in QP px over IQ-000): `research/raw/interiors/curry-student-center/l2/l2_build_overlay.png` (script `.agent/curry-l2/overlay_l2.py`). Walls, columns, furniture sit on the QP lines/symbols (columns: pixel-detected squares; the fit's RMS 0.05 m).
- Game shots (scratch build with the scratch GLB): `/tmp/claude-0/s/203145362774/scratchpad/shots/`

| shot | pose "x,feet y,z,yaw,pitch" | plan |
|---|---|---|
| l2_gallery (Quad from the gallery edge; cf. N1) | 128.57,4.31,98.12,8.9,-5 | (8.3, 13.0) looking +v |
| l2_greentop (north bridge from the green-stair top) | 112.31,4.31,77.00,301.1,-3 | (3.95, 39.3) looking +u |
| l2_nwlobby (NW lobby from the stair door) | 111.00,4.31,66.61,276.4,-3 | (7.7, 49.07) looking +u |
| l2_lounge | 128.14,4.31,70.44,39.5,-3 | (21.0, 37.6) looking +v |
| l2_pit_coffer (pit rail + coffers) | 126.87,4.31,68.06,216.7,8 | (21.0, 40.3) looking −v |

## Trace (QP p8 px → uv via Z.QP)
QPu(y)/QPv(x) evaluate a horizontal/vertical QP line at mid-image (fit rotation 0.09°: < 0.03 m over the Quad).

| feature | QP px | uv (m) |
|---|---|---|
| rec_end (u) | y 45 | u 35.62 |
| rec_mid (u) | y 130 | u 32.30 |
| east (u) | y 178 | u 30.42 |
| east_s (u) | y 188 | u 30.03 |
| strip_top (u) | y 190 | u 29.96 |
| lounge_e (u) | y 225 | u 28.59 |
| strip_n (u) | y 300 | u 25.66 |
| pit_n (u) | y 330 | u 24.49 |
| pit_w (u) | y 520 | u 17.07 |
| nw_step (u) | y 655 | u 11.80 |
| vest_door (u) | y 729 | u 8.91 |
| gallery (u) | y 757 | u 7.82 |
| sw (u) | y 760 | u 7.70 |
| lobby_dot (v) | x 25 | v 49.31 |
| north_a (v) | x 40 | v 48.73 |
| north_b (v) | x 45 | v 48.53 |
| lounge_ne (v) | x 70 | v 47.56 |
| lounge_glass (v) | x 75 | v 47.36 |
| vest_n (v) | x 75 | v 47.36 |
| door_n (v) | x 135 | v 45.02 |
| ne_diag (v) | x 137 | v 44.94 |
| lounge_e_s (v) | x 140 | v 44.82 |
| lg_glass0 (v) | x 190 | v 42.87 |
| lg_glass1 (v) | x 230 | v 41.31 |
| door_s (v) | x 178 | v 43.34 |
| vest_s (v) | x 224 | v 41.54 |
| rec_w (v) | x 247 | v 40.64 |
| rec_w2 (v) | x 255 | v 40.33 |
| d1a (v) | x 268 | v 39.82 |
| d1b (v) | x 310 | v 38.18 |
| d2a (v) | x 323 | v 37.68 |
| d2b (v) | x 367 | v 35.96 |
| rec_e (v) | x 378 | v 35.53 |
| rec_e2 (v) | x 398 | v 34.75 |
| pit_x413 (v) | x 413 | v 34.16 |
| east_step (v) | x 870 | v 16.32 |
| se_door0 (v) | x 960 | v 12.80 |
| se_door1 (v) | x 985 | v 11.83 |
| strip_wall (v) | x 990 | v 11.63 |
| tv (v) | x 1010 | v 10.85 |
| notch (v) | x 1005 | v 11.05 |
| swd0 (v) | x 1059 | v 8.94 |
| swd1 (v) | x 1085 | v 7.92 |
| south (v) | x 1110 | v 6.95 |
| glass elevator box | 897-972 x 590-662 | u 14.31-11.51, v 15.27-12.34 |
| column | (238.5, 736.5) | (8.64, 40.99) |
| column | (394.0, 737.0) | (8.61, 34.92) |
| column | (547.0, 737.0) | (8.60, 28.95) |
| column | (700.0, 737.0) | (8.59, 22.97) |
| column | (854.0, 737.0) | (8.58, 16.96) |
| column | (86.5, 535.5) | (16.50, 46.91) |
| column | (238.5, 535.5) | (16.49, 40.98) |
| column | (394.0, 536.0) | (16.46, 34.91) |
| column | (547.0, 536.0) | (16.45, 28.93) |
| column | (700.0, 536.0) | (16.44, 22.96) |
| column | (854.0, 536.0) | (16.43, 16.95) |
| column | (1007.5, 535.5) | (16.44, 10.95) |
| column | (86.5, 336.5) | (24.27, 46.90) |
| column | (238.5, 336.5) | (24.26, 40.97) |
| column | (393.5, 336.5) | (24.25, 34.91) |
| column | (546.5, 336.5) | (24.24, 28.94) |
| column | (699.5, 336.5) | (24.23, 22.97) |
| column | (853.5, 336.5) | (24.22, 16.95) |
| column | (376.5, 199.5) | (29.60, 35.57) |
| column | (376.5, 302.5) | (25.58, 35.58) |
| column | (1025.0, 200.0) | (29.54, 10.25) |
| column | (1025.0, 303.0) | (25.52, 10.25) |
| column | (984.5, 589.5) | (14.33, 11.85) |
| column | (1097.5, 589.5) | (14.32, 7.44) |
| column | (985.0, 674.0) | (11.03, 11.84) |
| column | (1098.0, 674.0) | (11.02, 7.43) |

Furniture symbols (pixel-detected by colour: table #eaedef, red #d71400, dark #3d3d3d, tan #eec591; components ≥ 40 px):

| symbol | QP px | uv (m) |
|---|---|---|
| four-top | (462.5, 577.5) | (14.83, 32.23) |
| four-top | (533.5, 577.5) | (14.83, 29.46) |
| four-top | (601.5, 577.5) | (14.82, 26.81) |
| four-top | (667.0, 577.0) | (14.84, 24.25) |
| four-top | (727.0, 578.0) | (14.80, 21.91) |
| four-top | (787.0, 578.0) | (14.79, 19.56) |
| four-top | (846.0, 578.0) | (14.79, 17.26) |
| four-top | (462.5, 623.5) | (13.04, 32.24) |
| four-top | (533.5, 623.4) | (13.04, 29.47) |
| four-top | (601.5, 623.5) | (13.03, 26.81) |
| four-top | (668.5, 623.5) | (13.02, 24.19) |
| four-top | (728.0, 622.5) | (13.06, 21.87) |
| four-top | (788.0, 622.5) | (13.06, 19.53) |
| four-top | (847.0, 622.5) | (13.05, 17.22) |
| four-top | (462.5, 673.0) | (11.10, 32.24) |
| four-top | (533.5, 673.0) | (11.10, 29.47) |
| four-top | (601.5, 673.0) | (11.10, 26.81) |
| four-top | (668.5, 668.0) | (11.29, 24.20) |
| four-top | (729.0, 667.5) | (11.30, 21.83) |
| four-top | (789.0, 667.5) | (11.30, 19.49) |
| four-top | (848.0, 667.5) | (11.29, 17.19) |
| two-top | (286.5, 747.0) | (8.23, 39.12) |
| two-top | (346.5, 746.5) | (8.24, 36.78) |
| two-top | (437.0, 747.0) | (8.22, 33.24) |
| two-top | (500.0, 746.0) | (8.25, 30.78) |
| two-top | (593.5, 747.0) | (8.21, 27.13) |
| two-top | (657.0, 747.5) | (8.18, 24.65) |
| two-top | (755.5, 747.0) | (8.20, 20.80) |
| two-top | (809.0, 746.5) | (8.21, 18.72) |
| two-top | (889.0, 745.0) | (8.27, 15.59) |
| low table (tan) | (375.0, 245.0) | (27.82, 35.63) |
| low table (tan) | (1018.0, 246.0) | (27.74, 10.52) |
| low table (tan) | (375.0, 264.0) | (27.08, 35.63) |
| low table (tan) | (1028.0, 265.0) | (27.00, 10.13) |
| low table (tan) | (205.0, 332.0) | (24.44, 42.27) |
| low table (tan) | (139.0, 359.0) | (23.39, 44.85) |
| low table (tan) | (157.0, 359.0) | (23.38, 44.15) |
| low table (tan) | (149.5, 432.0) | (20.53, 44.45) |
| low table (tan) | (126.0, 446.5) | (19.97, 45.37) |
| low table (tan) | (143.0, 455.5) | (19.62, 44.70) |
| low table (tan) | (115.0, 556.5) | (15.68, 45.80) |
| low table (tan) | (139.0, 568.0) | (15.23, 44.87) |
| low table (tan) | (1003.0, 622.0) | (13.06, 11.13) |
| low table (tan) | (1069.0, 622.0) | (13.06, 8.56) |
| low table (tan) | (1013.0, 641.0) | (12.32, 10.74) |
| low table (tan) | (1069.0, 641.0) | (12.32, 8.56) |
| sofa red | (384.0, 228.5) bbox 378-390 x 223-234 | (28.47, 35.28) |
| sofa red | (400.5, 232.0) bbox 393-408 x 223-241 | (28.33, 34.63) |
| sofa red | (400.5, 254.5) bbox 393-408 x 245-264 | (27.45, 34.63) |
| sofa red | (400.5, 276.0) bbox 393-408 x 267-285 | (26.61, 34.64) |
| sofa red | (384.0, 281.0) bbox 378-390 x 275-287 | (26.42, 35.28) |
| sofa red | (1018.5, 229.5) bbox 1013-1024 x 224-235 | (28.39, 10.50) |
| sofa red | (1001.5, 234.5) bbox 994-1009 x 225-244 | (28.19, 11.17) |
| sofa red | (1001.5, 256.5) bbox 994-1009 x 247-266 | (27.33, 11.17) |
| sofa red | (1001.5, 278.5) bbox 994-1009 x 269-288 | (26.47, 11.17) |
| sofa red | (1018.5, 282.5) bbox 1013-1024 x 277-288 | (26.32, 10.51) |
| sofa red | (1003.0, 605.5) bbox 997-1009 x 600-611 | (13.71, 11.13) |
| sofa red | (986.5, 610.5) bbox 979-994 x 601-620 | (13.51, 11.78) |
| sofa red | (986.5, 632.5) bbox 979-994 x 623-642 | (12.65, 11.78) |
| sofa red | (986.5, 655.0) bbox 979-994 x 646-664 | (11.77, 11.78) |
| sofa red | (1003.0, 658.5) bbox 997-1009 x 653-664 | (11.64, 11.14) |
| sofa red | (1078.5, 605.5) bbox 1073-1084 x 600-611 | (13.70, 8.18) |
| sofa red | (1095.5, 609.0) bbox 1088-1103 x 600-618 | (13.56, 7.52) |
| sofa red | (1095.5, 631.0) bbox 1088-1103 x 622-640 | (12.70, 7.52) |
| sofa red | (1095.5, 653.0) bbox 1088-1103 x 644-662 | (11.84, 7.52) |
| sofa red | (1078.5, 657.5) bbox 1073-1084 x 652-663 | (11.67, 8.19) |
| sofa dark | (115.0, 332.5) bbox 106-124 x 325-340 | (24.42, 45.79) |
| sofa dark | (139.5, 332.5) bbox 130-149 x 325-340 | (24.42, 44.83) |
| sofa dark | (163.5, 332.5) bbox 154-173 x 325-340 | (24.42, 43.89) |
| sofa dark | (88.5, 359.0) bbox 81-96 x 350-368 | (23.39, 46.82) |
| sofa dark | (88.5, 385.0) bbox 81-96 x 376-394 | (22.37, 46.83) |
| sofa dark | (88.5, 411.5) bbox 81-96 x 402-421 | (21.34, 46.83) |
| sofa dark | (88.5, 436.5) bbox 81-96 x 427-446 | (20.36, 46.83) |
| sofa dark | (88.5, 461.0) bbox 81-96 x 452-470 | (19.41, 46.83) |
| sofa dark | (89.5, 487.0) bbox 82-97 x 478-496 | (18.39, 46.79) |
| sofa red | (115.0, 380.5) bbox 106-124 x 373-388 | (22.55, 45.79) |
| sofa red | (139.0, 380.5) bbox 130-148 x 373-388 | (22.55, 44.85) |
| sofa red | (163.5, 380.5) bbox 154-173 x 373-388 | (22.54, 43.90) |
| sofa red | (115.0, 401.5) bbox 106-124 x 394-409 | (21.73, 45.79) |
| sofa red | (139.0, 401.5) bbox 130-148 x 394-409 | (21.73, 44.86) |
| sofa red | (163.5, 401.5) bbox 154-173 x 394-409 | (21.72, 43.90) |
| sofa red | (115.0, 482.5) bbox 106-124 x 475-490 | (18.57, 45.80) |
| sofa red | (139.0, 482.5) bbox 130-148 x 475-490 | (18.56, 44.86) |
| sofa red | (163.5, 482.5) bbox 154-173 x 475-490 | (18.56, 43.90) |
| sofa dark | (115.0, 503.5) bbox 106-124 x 496-511 | (17.75, 45.80) |
| sofa dark | (139.5, 503.5) bbox 130-149 x 496-511 | (17.74, 44.84) |
| sofa dark | (163.5, 503.5) bbox 154-173 x 496-511 | (17.74, 43.91) |
| sofa red | (205.5, 355.5) bbox 198-213 x 346-365 | (23.52, 42.26) |
| sofa red | (224.5, 355.5) bbox 217-232 x 346-365 | (23.52, 41.51) |
| sofa red | (205.5, 380.0) bbox 198-213 x 371-389 | (22.56, 42.26) |
| sofa red | (224.5, 380.0) bbox 217-232 x 371-389 | (22.56, 41.52) |
| sofa red | (205.5, 401.5) bbox 198-213 x 392-411 | (21.72, 42.26) |
| sofa red | (224.5, 401.5) bbox 217-232 x 392-411 | (21.72, 41.52) |
| sofa red | (205.5, 455.5) bbox 198-213 x 446-465 | (19.61, 42.26) |
| sofa red | (224.5, 455.5) bbox 217-232 x 446-465 | (19.61, 41.52) |
| sofa red | (205.5, 479.0) bbox 198-213 x 470-488 | (18.70, 42.26) |
| sofa red | (224.5, 479.0) bbox 217-232 x 470-488 | (18.69, 41.52) |
| sofa red | (205.5, 504.0) bbox 198-213 x 495-513 | (17.72, 42.27) |
| sofa red | (224.5, 504.0) bbox 217-232 x 495-513 | (17.72, 41.52) |
| sofa red | (89.5, 557.5) bbox 82-97 x 548-567 | (15.64, 46.80) |
| sofa red | (89.5, 585.0) bbox 82-97 x 576-594 | (14.56, 46.80) |
| sofa dark | (115.0, 592.5) bbox 106-124 x 585-600 | (14.27, 45.80) |
| sofa dark | (142.5, 592.5) bbox 133-152 x 585-600 | (14.27, 44.73) |
| sofa dark | (170.7, 583.5) bbox 160-182 x 574-593 | (14.62, 43.63) |
| sofa dark | (196.7, 573.8) bbox 185-208 x 563-585 | (14.99, 42.61) |
| bench centreline | (80, 620) | (13.20, 47.17) |
| bench centreline | (115, 617) | (13.31, 45.81) |
| bench centreline | (150, 611) | (13.55, 44.44) |
| bench centreline | (185, 600) | (13.97, 43.07) |
| bench centreline | (227, 586) | (14.52, 41.43) |
