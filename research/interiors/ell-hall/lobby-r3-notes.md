# Ell Hall lobby r3 rework: lobby specialist notes (2026-12-22) -- READY FOR REVIEW

Brief: `zone-lobby.md` (r3 section), `r3-brief.md` §3.4. Sources: user photos U9–U18
(`research/raw/interiors/ell-tunnel/user-2026-12-22/photo9…18.jpg`, reference only, never committed or embedded).
Files changed: `assets/blender/interiors/ell-hall/zone_lobby.py`, `materials.py`, `assets/blender/interiors/ell-hall.py`
(the compact() port only), this note. The full shared export was run (`ell-hall.blend`, `assets/glb/interiors/ell-hall.glb`,
`src/world/interiors/_glb/ell-hall.glb.js`). No git write commands were run.

## Requests (lead)
1. **compact() is ported** into `ell-hall.py` (from Curry, logic unchanged; names `ELL_visual` / `ELL_unit_cube`; UV maps
   dropped). It runs on the export copy only, so the `.blend` keeps the named objects. It also runs for `--out=` scratch
   builds; `--no-compact` skips it for size comparisons. `--selftest` is green. The walk test on the compacted GLB passes:
   the helpers' unit cubes are read as colliders and walkables (see Walk test).
2. **FIXTURES lobby downlights are now hidden.** The new tile ceiling is at 5.40 (U15), so the 13 `FIXTURES_lobby_light_*`
   at `lobby_ceiling` 6.4 sit unseen above it. The lobby zone now builds its own 15 `LOBBY_downlight_*` on tile centres.
   Please delete the lobby block in `zone_fixtures.py`, or move it to `TILE_Y`. The FIXTURES EXIT signs over the 3
   entrances (top L2 + 3.61 = 5.36) fit under 5.40. This is why `TILE_Y` is 5.40 and not the measured 5.24.
3. **plan.json:** please record `lobby_tile_ceiling: 5.40`, keeping `lobby_ceiling` 6.4 as the structural top. The
   constants `TILE_Y`, `COF_N/S`, `SLAT_V0/V1`, `OFF_GV` and `SCREEN_E` are in the zone file for now.
4. **Lane A's duplicate King Husky is still in the full build** (request #40 / #11). It is the dark one on a veined
   plinth at about v 7.5 on the axis, shown in `.agent/ell-r3/full_dup.png` (full `node tools/build.mjs`, h14). It is not
   hidden here. The `--only=…` builds stub `husky-statue`, so the compares show only ours.
5. **Finding: the Blackman steps are not full width.** U15 shows 4 brass rails: the 2 r2 rails on the pier centres, plus
   one at each step end at u ≈ 27.49 / 18.52 (back-projected; ±4.5 from the axis). The steps end there, with mahogany
   faces beyond: the east screen and the west passage with its screen. r3 keeps the r2 full-width steps as the brief says,
   but adds the 2 end rails at the measured u. Narrowing the steps goes with the passage openings (Q3 / Q4).
6. **Finding: U15 and plan depth disagree by about 2 m.** The U15 camera, solved on 7 door-wall points plus the 2 plinth
   corners, lands at v −1.7 (outside the front, rms 4.1 px). A camera standing on the mat (v ≈ 0.5–1.0) would need the
   door wall about 2 m deeper, or the husky farther south / smaller, than plan.json (photo003 solve). All U15 measurements
   below use the plan-consistent solve, so they line up with the steps and husky. Their error bars include the other case.

## What was built (r3)

| item | what | source / method | error |
|---|---|---|---|
| Floor | `floor_marble` → beige limestone `#d8b98a` (renders ≈ #b4a082 at h14 = U15 median); green-black `dark_marble` border band 0.10 wide, 0.18 off the wall base, along both side walls from the front to the step foot; built as adjacent slabs (no coplanar overlap) | U9/U10/U17 band; width read against the slat pitch (U10 corner: band 13 px, light strip 22 px, slat pitch 26 px = 0.12 m) | width ±0.03, gap ±0.05 |
| Entrance mat | one dark mat (`tunnel_carpet`), wall to wall, v 0.4–1.9 | U15 (south edge back-projects to v 1.1–2.0), U16 | ±0.4 |
| Front wall | mahogany panelling + dark skirt + transom bar on the inside face, up to the tiles (r2 was plaster) | U16 | — |
| Ceiling | 2×2 ft tiles at **5.40** with T-bars (grid symmetric about u 23.22) and 15 recessed downlights on tile centres | U15: the tiles meet the door wall 153 px above the landing vs 141 px for the 2.45 m door → 5.24 (±0.2, door_h is assumed); raised to 5.40 for the EXIT signs (request 2) | ±0.2 |
| Coffers | north: u 21.50–24.94 × v 1.0–3.3, 1 bowl; south (transverse): u 18.32–28.12 × v 4.3–7.0, 2 bowls; 2 tiers (+0.40, +0.18), tier-2 fascia glows warm white (cove) | U15 back-projection onto the tile plane: north far edge u 21.56–25.00 (centre 23.28 = axis), v 2.3 (plan-consistent) … 4.2 (camera on the mat); south near edge v 3.6–5.1, far edge 6.5–7.4, width 8.5–10.5; U16 confirms 1 + 2 pendants | v ±0.9 / ±0.8 / ±0.5; u ±0.5 |
| Pendants | 3 bowls: warm glass, brass rim, 3 rods, canopy; Ø 0.64, rim 0.55 below the tiles; at (23.22, 2.15), (20.82, 5.65), (25.62, 5.65) | U15 near bowl ≈ 208 px at ≈ 3 m; south pair at 25 % / 75 % of the coffer span | ±0.3 |
| BLACKMAN AUDITORIUM | brass caps, height 0.22, length 3.64 (U15 ≈ 3.7), on the north face of the south coffer's south fascia (v 7.0, y 5.51–5.73), readable from the lobby | U15: 16 px cap height / 267 px length at ≈ 72 px/m | ±0.05 / ±0.3 |
| East slat wall | horizontal `cherry_slat` slats (pitch 0.12, 0.09 tall, 0.095 proud) filling the triangle under the line from (v 1.50, floor) to (v 6.15, ceiling); dark backing; diagonal cherry fascia board; dark marble base; collider | U15 back-projected onto the east wall plane: wedge foot v 1.50, south end v 6.15, top at the ceiling; slat pitch from U10 against the 0.35 m annunciator | v ±0.7 |
| Slat inserts | 2 lattice grilles + plain panel (v 3.84–4.78, 0.25–1.53 above the floor); hose-valve cabinet (v 4.92–5.52, 0.90–1.52; steel frame, glass, red valve); red fire-alarm annunciator (v 5.07–5.37, 1.58–1.88) + red label; slats cut around them | U15 back-projection (v, y) + U10 (proportions) | ±0.3 |
| Glass office | frameless glass on the east wall line v 0.6–2.5, 2.67 high, mullion at v 1.38, dark sill / head / jamb; wall + panelling cut there; room behind with 3 red chairs, back door, light, closed by colliders | U15 (glass right edge v 2.5, top 2.67), U16 | ±0.5; **room depth u 29.07→31.47 and south wall v 4.0 are ESTIMATES** (no photo shows them) |
| King Husky | `bronze` → `#9a7440`, metal 0.35 (renders ≈ #725030 vs r2 #25150a); nose stays brass; mesh unchanged | U11–U14 (body mid #574012, highlight #9a7a3c) | — |
| Step rails | + 2 end rails at u 23.22 ± 4.49 (same form as r2) + colliders | U15 (request 5) | ±0.3 |
| Digital screen | east screen on the door wall: u 27.70–28.42, landing + 0.80 … 2.35; dark bezel, glowing face, red layout blocks | U15 back-projection on v 10.0; U10/U13 portrait ≈ 2.1:1 | ±0.2 |
| Materials | + `cherry_slat`, `red_paint` (sampled from U29 as the r3 brief asks; also used for the chairs), `tunnel_carpet` (U29; also used for the mat); values changed: `floor_marble`, `bronze`. Total 18 keys / 18 used (≤ 20). `blue_paint` and `teal_steel` are left to the lead / tunnel zone | | |

### U15 solve (method)
- Pinhole camera on the 2000×1125 frame (no distortion model; the iPhone output is already corrected).
- 9 plan points:
  - door-pair leaf edges at the landing (u 27.22, 25.22, 24.22, 22.22, 21.22; y 2.585; v 10.0);
  - the middle pair's heads (y 2.585 + 2.45);
  - the 2 front top corners of the plinth (u 23.61 / 22.83, y 2.32, v 4.43).
- Gauss–Newton fit of 7 unknowns (camera u, v, h, yaw, pitch, roll, f).
- Result: camera u 21.98, v −1.73, h 3.65, yaw +14.3° (toward +u), pitch −4.1°, roll −0.6°, f 691 px (hfov 110.7°,
  0.5× lens); rms 4.1 px.
- Back-projections intersect the rays with the named plane (tile plane, east wall u 28.95, door wall v 10.0, floor).
- Scripts: `.agent/ell-r3/solve.py`, `s15.py`, `bp15.py`.
- A U16 solve (8 points) did not converge (rms > 60 px; same depth conflict). The U16 / U10 game poses are set by eye.

## Not done (and why)
- **E–W passage openings in both side walls** (in front of the steps): PENDING-USER Q3 / Q4. The side walls stay closed.
  Interface for the stairs / lead:
  - The east opening would run from the slat wall's south end, v ≈ 6.15 (±0.7), to the door-wall line, v 10.0. It would
    replace the r2 east wall, panelling and `COL_LOBBY_sideE` there.
  - U10 shows the slats wrapping round that corner (a "column" end), the dark border turning east, and the step end
    (u ≈ 27.5) with its end rail. The east screen stays on the door-wall line continuing east.
  - West: the opening's north end is not measurable. U16 shows a short slat section at the NW corner and U17 a tall
    mahogany pier at the west wall's south end.
  - Narrow the steps to the end rails (u 18.73–27.71) when the openings are cut.
- **West screen:** it back-projects to u ≈ 13 on v 10.0, i.e. in the west passage (Q3). Not built.
- **Ell Hall directory panels:** U9 is the elevator lobby (Q4); U17 / U15 show the panel on the west passage's south wall
  (Q3). Neither is inside the lobby box.
  - The kit is ready: `r3_directory()` (navy header, frosted panel on stand-offs, dark text lines, no real text).
  - It is placed only when `DIRECTORY_POS = (u, v_face, into)` is set. The scratch preview is
    `ELL_LOBBY_PREVIEW_DIRECTORY=1` → `.agent/ell-r3/dirprev.png`.
- **West slat section at the NW corner** (U16, seen edge-on): its length and angle cannot be measured. Left as r2
  panelling.
- **"Angled in plan":** U15 shows the slat field's diagonal top edge in elevation and the wedge's low end standing a little
  in front of the office glass. The wall face is modelled parallel to the wall line. A real in-plan angle is not
  measurable without a second calibrated view.
- Floor tile joints were not modelled (saves tris; z-fight risk).
- The front-wall single frosted doors between the entrance pairs (U16) were not modelled.

## Budget / stats
- **GLB size, same geometry, before and after the compact() port:**

  | geometry | without compact | with compact |
  |---|---|---|
  | r2 | 758,236 B (the committed r2) | 383,464 B |
  | r3 | 1,200,276 B | **675,308 B (659 KiB)** |

  The shared export is the r3 compacted file; the r3 cost is +292 KB. `ell-hall.glb.js` is 900,531 B.
- Visible tris: 13,434 for the whole building (r2: 8,000).
  - The lobby share rose by ≈ 5.4k: T-bars 1.2k, letters 0.9k, slats 0.6k, pendants 0.5k, grilles 0.4k, downlights
    0.4k, office 0.4k.
  - Materials used: 18 (≤ 20).

## Checks
- `--selftest`: OK (every zone builds, frames OK).
- Full export run; `node tools/build.mjs --out=.agent/ell-r3/dist --only=ground,buildings,ell-hall,blackman-auditorium` and
  a full `node tools/build.mjs --out=.agent/ell-r3/dist_full` both succeed.
- Shots: no page errors with `--only`. The full build shows only the known `[module campusNorth] … reading 'p'`.
- **Walk test** (`.agent/ell-r3/walk.mjs`, the game's walkable.heightAt + colliders.resolve r 0.35, step-up 0.55, on the
  final GLB):
  - All 3 entrances: terrace 1.75 → lobby 1.76 → steps 2.05 / 2.35 → landing 2.585 → through the Blackman doors into the
    foyer (v 11.5). No drop to 0, no block. The N2 route steers round the plinth.
  - Walking into the slat wall stops at u 28.55. Walking into the office glass stops at u 28.49. The office is closed.
- **Compares** (photo | game, approximate same pose, h14, with the exterior; not committed):
  - `research/raw/interiors/ell-tunnel/r3cmp_u15.jpg`. The game camera is at v 0.5, not the solved v −1.7 (outside the
    facade), so the game view is shallower.
  - `research/raw/interiors/ell-tunnel/r3cmp_u16.jpg`.
  - `research/raw/interiors/ell-tunnel/r3cmp_u10.jpg`. The passage is not built, so the view ends on the closed east wall.
  - `research/raw/interiors/ell-tunnel/r3cmp_husky.jpg` (U13).
  - What matches: coffer layout + 3 pendants, the letters on the fascia, the slat triangle with its inserts and the office
    glass with red chairs, the mahogany walls, the floor colour and border, the mat, the step rails, the east screen, the
    golden husky.
  - What does not match:
    - the depth of the lobby (request 6);
    - the steps' width (request 5);
    - the missing passage openings;
    - the flat shading (no specular on the bronze or the polished floor).
