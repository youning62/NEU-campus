# Zone `cage` (prefix `C_`) — the Cage (Solomon Indoor Track): fit-out and structure

Read `zone-common.md` first. Owned files: `assets/blender/interiors/cabot-center/zone_cage.py`,
`research/interiors/cabot-center/cage-notes.md`, `research/interiors/cabot-center/cage-*.png`.
Budget: **≤ 70k visible tris** (trusses and nets are the heavy part: use linked duplicates, thin boxes, no cylinders
with > 8 sides). Materials: palette only (`track`, `track_line`, `turf`, `steel_white`, `deck`, `net`, `pad_red`,
`wall_dark`, `black`, `light`).

## Reference photos (brief §1.2) — current state = track26 (2026-01)
track26 (main), ngn08 + ngn09 (structure with the floor empty, 2022), kim22 (lattice columns seen through the NE glazing
from outside), ngn07 (SE wall). Event photos (ngn_feat12/13, ngn_exp033) show temporary décor: do NOT model the décor,
but they are good views of the columns/trusses.

## Step 1 — solve the photo cameras (required before modelling)
Solve track26, ngn08 and ngn09 cameras in plan coords: use the glazing module (1.93 m, exterior), the eave (11.4) and
the column rhythm as known lengths; write camera (u, v, height, yaw, hfov) per photo in your notes with the residual of
the reprojected column lines. Every count/length below comes from these solved views.

## Elements and sources
| element | rule | evidence |
|---|---|---|
| Diamond-lattice steel columns (white) along the glazed faces | count, spacing, width/depth and the lattice pattern **measured** from track26/ngn08/kim22; they stand just inside the shell skins (shell skins are at `hall_ui`, columns inboard by their depth) | photos |
| Roof trusses + purlins + deck underside | trusses span between the Huntington columns and the SE side (ridge parallel to u at v ≈ 26.3, eave 11.4, ridge 12.9 — exterior); truss depth, panel pattern and spacing **measured** (track26 top, ngn08). Deck = `deck`, sloped planes following the gable minus a small offset so it hides the exterior roof underside | exterior roof + photos |
| Floor finish | shell's slab is red rubber everywhere (2010 renovation text). You add: **turf infield** rectangle and **lane lines** exactly as far as the solved photos show them; beyond the photo coverage leave plain rubber and list it as ASK (brief §7 Q3: oval or straights, lane count) | track26, brief §1.3 |
| Batting cages / hanging nets / net curtains, L-screens, pitching machines | only the ones visible in track26, at their solved positions; nets = thin `net` boxes (alpha), frames `steel_dark`, hung from the truss bottom chords | track26 |
| Wall pads along the SE wall | positions/heights from track26 (dark pads + the red ones); `wall_dark` / `pad_red` | track26 |
| High-bay lights | rows/count from track26 + ngn08 (square fixtures between the trusses), `light` | photos |
| Window netting on the inside of the glazing | NGN 2022-05 text: "windows heavily netted against batted balls" — model only where a photo shows it (track26 top-left nets), as `net` planes | NGN text + track26 |

## Helpers
No WALK_ (shell owns floors). `COL_C_…` for columns (oriented boxes), batting-cage frames and the L-screens
(0..2.5 m). Nets that hang above 2.5 m need no collider.

## Acceptance
- Compares: track26 viewpoint (main), ngn08 viewpoint (structure only). Columns, truss lines, lane/turf edges within
  ±1 column module of the photo; colours checked against the photo under game lighting.
- Plan overlay: everything inside `hall_ui`.
- Budget report (tris, objects, linked duplicates). Notes: solved cameras, element → source table, ASK list.
