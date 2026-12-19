# Review: atrium (r1) — ACCEPT

Reviewed 2026-12-18 by the Curry lead: `up.png`, `pe.png`, `ovC.png`, `qa.png`,
`compare-atrium-overview.png`, `compare-atrium-balconies.png`, `compare-atrium-up.png`, notes r1, lead overlay.

Acceptance criteria (zone-atrium.md) met:
- Looking up from the pit: reads as a skylit 4-storey atrium; balconies close at the corners, the white fascia sits in front
  of the shell's 4.2 ceiling edge (no z-fighting), max y 16.64 < roof 16.7, nothing outside the void + ring footprint
  above 16.0.
- Overview compare (ovC, f4 SE corner) shows the photo's elements: white columns with red accents, glass rails + steel
  top rail, glazed elevator tower with white mullions, bleachers/kiosk below, bright skylight. The changed viewpoint
  (request 6) is accepted: the brief's point is inside the west back corridor.
- Balcony compare with neu_m041v018x: match.
- 8.0k tris, 9 materials, all from `M`; COL_ on the columns.

## Lead answers
1. Daylight panel: **OK**. 2: OK. 3: resolved (circulation measured 0.14 m clearance; no change). 4. White columns above the
   balcony ring, visual only: **OK**. 6. Overview viewpoint: **OK**.

## Optional (not blocking; do only if you have time, keep < +1k tris)
- Thin steel balustrade posts every ~1.5 m (photo neu_m041). Use one linked-duplicate post mesh.
- Build time: 74 s in the lead's last full export (171 s earlier). If cheap, cache repeated parts as linked duplicates.
- After the export change (GLB compaction, zone-common "Export compaction"), re-shoot `pe.png` once from a full build to
  confirm nothing changed.

## r4 review (2026-12-19, 04:00): FIX LIST (2)
The geometry description matches the r4 delta (F1 gallery rails + COL_, bridge/stair gaps, east ledge, rings at 8.5/12.5,
no f4 ring, no Ballroom, white skylight grid, columns). The r4-1/r4-2 answers are at the top of atrium-notes.md.
1. **Shots and compares missing** (`SHOTS_PLACEHOLDER`). Build with the shared export (`--allow-failed` if shell/quad still
   throw; say which zones were missing) and shoot from the bleacher top, eye ≈ 1.75 + 1.6 (u 14.4, v 30.0), yaw 0 / −110 / 180 /
   +90 (convert plan yaw: +u = 298.2), pitch 10 and 35, fov 100. Make panorama views at the same yaw/pitch/fov with
   `tools/pano_view.py` and save side-by-side compares under `research/raw/interiors/curry-student-center/compare-atrium-r4-*.png`.
   Also one F1 gallery shot (u 9.5, v 25, eye 4.3 + 1.6, looking +u).
2. **Section check**: `topdown.py` (now fixed) at cut y 6.0 and y 10.0 on your scratch .blend: rings only round the high part,
   low ceiling east of `uc`, nothing over the curved-stair arrival or the elevator bridge.
