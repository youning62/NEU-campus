# READY FOR REVIEW — zone `cage` (C_), round 1

Shots (game, scratch build, camera placed directly):
- `research/interiors/cabot-center/cage-t26view.png` — track26 viewpoint (feet 0.15 → eye 1.83 m; the photo's eye is 1.15 m)
- `research/interiors/cabot-center/cage-n08view.png` — ngn08 viewpoint (structure)
- `research/interiors/cabot-center/cage-plan.png` — top-down overlay (everything inside hall_foot)
- compares with © photos (NOT for commit), `research/raw/interiors/cabot-center/`: `cmp_t26.jpg` (photo | game),
  `cmp_t26_wire.jpg` (model edges projected with the solved camera onto the photo), `cmp_n08.jpg`, `cmp_n08_wire.jpg`

Budget: cage 8,796 visible tris (cap 70k); materials: steel_white, pad_red, deck, light, steel_dark, turf, track_line,
net, black, wall_dark. **materials.py change:** `net` alpha 0.45 → 0.2 (in game the nets read as dark sheets; the photo
nets are mostly see-through). 33 objects before compact; no linked duplicates (see shell-notes construction note).

## Solved cameras (plan u, v; height = eye above the 0.15 floor)
| photo | camera | method / residual |
|---|---|---|
| track26 | u 46.23, v 50.20, eye 1.0, looking −u turned 23.95° toward −v (game yaw 323.7°), pitch 0, f 1700 px (hfov 60.9°, 2001 px) | least squares on: N corner (x 270), 4 NE-gable columns (380/600/865/1185), far-wall floor (y 695) and brick top 3.3 (y 600), 3 points of the SE wall base. Residual ≤ 16 px (≈0.4 m at the far wall); the lane lines then back-project onto constant v within ±0.03 m over 8 m of depth |
| ngn08 | u 7.5, v 34, eye 1.5, looking +u turned 14° toward +v (yaw 133.7°), pitch 2, hfov 65 | grid fit on the 3 SE-wall lattice columns (x 238/448/595 → 244/454/574) + SE/Forsyth corner; ±25 px |
| Street View X1Jb / TEbbDY / NJYEkn | Static API crops, fov 80 → f 381 px | same jamb seen in two headings (see shell-notes) |

## Element → source
| element | value | source / method |
|---|---|---|
| Truss / column bays along u | 6 × 9.63 m (= 5 glazing modules), trusses at u 9.63k (k 1–5) | NE-gable rhythm solved in track26 (9.65 m) and the 6 equal bays it gives over 57.8 m; ngn08 SE columns fit the same rhythm |
| NE gable lattice columns | v 6.25 / 15.9 / 25.55 / 35.2 / 44.85 at u 0.75, red pads to 2.0 | anchored on the brick pier between the 2 NE door groups (Street View v 15.0–16.85); track26 solve matches all 4 visible columns within 0.4 m |
| Forsyth gable columns | same v (4) at u 57.0 | **no photo** — mirror of NE (ASK; ngn08 far wall unclear) |
| Huntington columns | u 9.63k, centred v 1.5, symmetric taper 0.6 → 2.2 m | ngn09 (lattice in the truss plane, tapered) |
| SE columns | u 9.63k, against the wall (outer chord at v_se−0.3), taper 0.5 → 1.8 inward | ngn07 (white column in front of the wall), ngn08 (lattice on the cream wall), track26 (nothing on the lanes) |
| Column height / truss bottom chord | 8.4 | track26 solved camera: far-column tops at y 445 px |
| Trusses | Pratt, panel ≈2.5 m, top chord under the deck, bottom chord 8.4 | ngn08/track26 top (truss pattern), exterior eave/ridge |
| Deck underside | 10.8 at the long faces → 12.3 at v 26.3 | exterior eave 11.4 / ridge 12.9 − 0.6 (plan.json `cage_eave_in`) |
| Purlins | along u at the truss panel points | ngn08 |
| High-bay lights | 6 bays × 4 rows (v 6.5/19.5/33/45.5), 0.9 below the deck | track26/ngn08 show square fixtures between the trusses; exact rows/count **ASK** (low confidence) |
| Turf | u 0.8–40.0, v 0.8–42.5 | track26: reaches the NE wall and the N corner; green/red edge back-projected v 41.9/42.3/43.8, corner u ≈40.3 (near the horizon: ±1.5 m) |
| Lane lines | 4 lines at 0.88 / 1.74 / 2.63 / 3.51 m from the SE skin; lines 1–2 over u 1–56.5, 3–4 over u 38–56.5 | back-projected v 50.03 / 49.17 / 48.28 / 47.40 (constant over 8 m); further lanes, curves/oval ends and start marks not visible → **ASK (Q3)** |
| L-screen (7 ft) | u 41.3, v 48.4–50.16, legs toward +u | wheel/base points back-projected |
| Batting tunnel | full-height net sides v 45.0 / 48.7, u 17–38 | sides seen end-on behind the L-screen (back-projected v 45.7 / 48.7, ≈3.8 m wide); far end not visible: 21 m (70 ft) length assumed → **ASK** |
| End net | full height, floor edge (38.96, 46.97)–(41.97, 44.23) | the net across the lower left of track26, observed span only |
| SE wall pads | 1.2 m pads, 0.05 gaps, 0.2–2.2 m, u 1–56.5 | track26 right side (dark pads all along the wall to the vanishing point) |
| Not modelled | rolled ceiling curtains/baffles, ceiling nets over the turf, window nets, pitching machines, mats/stacked gear | visible in track26 but positions not solvable (ceiling area is a tangle of nets) → ASK |

## Helpers
COL_C_col_0..23 (0.5 × 0.9 around each column foot, 0.15–2.65), COL_C_tunnel_a/b, COL_C_net_end, COL_C_lscreen.
Walk test (shared with shell, 21/21): inside the tunnel, round the L-screen along the lanes, turf diagonal, all OK;
the Huntington column blocks (no walking through columns).

## ASK
1. Track: oval or straights only, lane count (≥4 lines visible on the SE straight)? (brief Q3)
2. Batting tunnels: how many, length? Ceiling nets / rolled curtains (left half of track26)?
3. Forsyth gable column positions; light rows.
