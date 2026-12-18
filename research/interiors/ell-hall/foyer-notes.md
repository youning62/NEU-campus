# Ell Hall, zone FOYER (Blackman inner lobby): specialist notes

**Status: READY FOR REVIEW (r2, 2026-12-18)** (r2 = review-foyer.md fix list 1–2, no geometry change). File: `assets/blender/interiors/ell-hall/zone_foyer.py`.

## Requests
> **Lead:** r2 verdict ACCEPT (see `review-foyer.md`).
1. (lead, briefs) Shot camera height: `tools/shot.mjs` → `main.js` passes the `cam` y to `player.teleport` as the
   **feet** height (eye = y + 1.68, and y > 3 switches on fly mode). "camera y = floor + 1.6" in the zone briefs puts
   the eye 3.3 m above the floor (above the 5.4 m foyer ceiling from the landing). All my shots use y = floor (2.58/2.59 on
   the landing/foyer, 1.76 in the lobby).
2. (lead → lobby, corridors) **Sunlit band under ceilings**: three.js renders shadow casters with their back faces, so a
   ceiling slab stores its *underside* in the shadow map and the bias lets the sun light a ~0.3 m band along the top of
   any sun-facing wall (r1–r3 shots; the band height changes with the hour; a thicker slab does not help). Fixed in the
   foyer with a hidden cap slab 0.6 m above the ceiling, overhanging the walls (`FOYER_ceiling_cap`). The lobby and the
   corridors probably need the same (check a north-wall shot at 14 h).
3. (lead → materials) `M['carpet']` (#5a2228) renders almost black (#2a0f12 on screen) under the interior lighting; the
   floor reads as a hole in the wide shots. Please lighten it (e.g. ~#7a3038) or tell me to use another floor material
   (the carpet itself is inferred: no photo of the inner lobby).
4. (lead → materials) photo003 shows a **red** sign through the middle door glass (upper left of the middle pair, i.e. in
   the foyer, ~door-head height): the inner-lobby EXIT signs may be red, not green (the green ones are inside the hall).
   I do not place EXIT signs: `FIXTURES_exit_foyer_*` exist (zone-materials.md); `PLACE_EXIT_SIGNS = False` in my file.
5. (lead → lobby) The lobby door leaves now stand **closed** in the 3 openings (glass, no collider): walkable, but the
   player walks through glass. The brief allowed "standing open or a passable frame". If they are swung open into the
   foyer later: my lining is at v 10.31–10.35 (the leaves must not fold flat against it).
6. (lead, plan.json) Constants I added (top of zone_foyer.py, `# src:`): lining gap/thickness 0.01/0.02, wainscot 1.0 m ×
   0.02 + cap rail 0.04 × 0.035 (`mahogany_dark`), door casing 0.10 × 0.03 (`mahogany_dark`), leaves 5 cm set 5 cm into the
   wall, vision panels 0.25 m at floor + 1.55, push plates 0.10 × 0.30 at floor + 1.0, downlight grid pitch target 2.4,
   shadow cap 0.3 m at +0.6 m, side collider pieces ≤ 1.3 m. Nothing needs to move into plan.json unless you want it.
7. (lead, photos) Commons category "Event recognizing Michael Dukakis at Northeastern University (April 12, 2024)" has
   ~45 photos (Governor's office Flickr). The venue is not stated; if it was Blackman, some may show the inner lobby.
   thumb.wikimedia.org is blocked by the proxy and upload.wikimedia.org/API answered 429, so I could not look.

8. (lead → materials) Fix 2 criterion not met with `carpet` #7a3038: the rendered floor is #480e18 (luma 25–27) against the
   wall's 162–173 → **15–16 %** (target ≥ 25 %). It now reads clearly as dark red carpet, not as a hole (r7 shots). The floor
   gets far less light than the walls in this renderer (rendered/albedo ≈ 0.6 for R vs ≈ 0.7 for plaster, G nearly 0), so
   25 % would need an albedo around #a84858 (pink-red). Your call: accept 16 % or have materials raise it; I did not
   change anything outside my file.
9. (lead, photos) Dukakis event photos (request 7): one 960 px thumbnail via upload.wikimedia.org/…/thumb/ worked
   (`research/raw/interiors/ell-hall/foyer/dk/a.jpg`, 53662243352). It shows a flat-floored modern event hall with folding
   chairs and a tiled floor: **not Blackman**. Not pursued further.

## r2 (review-foyer.md fixes)
Build: full `ell-hall.py` run, game `--only=ground,buildings,ell-hall,blackman-auditorium` with the exterior (no `noglb`;
lane-A vestibule gone). Shots `.agent/ell-hall-foyer/r7-{landing,north,south}-{10,14,17}.png` (sheet `r7-sheet.png`),
same cameras as r5.
1. Sun check (fix 1): wall crops just under the ceiling (south shot 350,205–600,215; north shot 100,222–280,232) equal the
   mid-wall crops (350,235–600,260 / 100,250–280,290) at all hours: 162/162, 166/166, 162/162 (south, h 10/14/17) and
   173/173, 172/172, 166/166 (north). No band or sun patch anywhere in the foyer; the landing shots (through the closed
   lobby glass) show none either.
2. Carpet (fix 2): floor crop 300,380–700,520 (south) / 300,400–700,520 (north) = #45 0d 16 … #48 0e 18, luma 25–27 vs wall
   162–173 → 15–16 % (r6 with #66272d: 9–10 %). See request 8.
3. photo003-direction compare redone with the exterior: `research/raw/interiors/ell-hall/compare-foyer-1.png` (raw, NGN).

## Report
### What was built (all inferred, no photo of the inner lobby: "inferred, no photo")
- Floor `FOYER_floor` (carpet) u 11.1–35.34 × v 10.3–20.5, top 2.585 (= lobby landing top; step-free), ceiling at 5.4
  (`foyer_ceiling`), 3 marble thresholds (`step_marble`) through the lobby door openings at v 10.0–10.3, top 2.585.
- North: wall cores u 11.1–17.37 / 29.07–35.34 at v 10.1–10.3 (plaster) + a full-width lining at v 10.31–10.33 (1 cm off the
  lobby's mahogany door wall) with the 3 openings (u 20.22 / 23.22 / 26.22 ± 1.0, head at landing + 2.45 = the lobby's);
  the lobby door wall itself is not duplicated.
- Side walls u 10.9–11.1 / 35.34–35.54 with the 2.6 m openings v 13.0–15.6 (head at 2.575 + 2.6), plaster.
- South wall v 20.5–20.7 with 4 closed double doors 1.8 × 2.3 at u 13.0 / 18.1 / 28.34 / 33.44 (`door_wood` leaves, 0.25 m
  square vision panels `glass` over a `dark_marble` backing, `brass` push plates, `mahogany_dark` casings).
- 1.0 m `door_wood` wainscot with a `mahogany_dark` cap rail on all 4 walls (cut at the openings and door casings).
- Downlights: 10 × 4 grid of 0.3 m squares 2 cm below the ceiling (pitch 2.42 × 2.52, symmetric about u 23.22).
- Visible geometry uses `G.pprism` with the exact plan corners: a `pbox` long in v is skewed up to 0.19 m by the bilinear
  georef (the footprint is not a rectangle). Colliders/walk are boxes (glb.js needs OBBs).
- Colliders: `COL_FOYER_north_W/E`, `COL_FOYER_sideW/E_k_q` (12 pieces ≤ 1.3 m, skew ≤ 0.045 m), `COL_FOYER_south`
  (whole south wall incl. the closed doors), all y 0 → 5.4. Walk: one `WALK_FOYER_floor` (top 2.585, v 10.05–20.6,
  overlapping `WALK_LOBBY_landing` v 10.05–10.25 and running 0.15 m under the side walls).
- Tris 1680 (budget 15k). Materials (10, all `M[...]`): carpet, step_marble, plaster, ceiling, downlight, door_wood,
  mahogany_dark, glass, dark_marble, brass.

### Shots (scratch `.agent/ell-hall-foyer/`, `--only=ground` build, `--q=noglb`, 14 h, 960×540; script `shots.sh`)
| shot | cam (x, feet y, z, yaw, pitch, fov) | file |
|---|---|---|
| landing (u 23.22, v 9.6) | 92.14, 2.58, -0.13, 206.6, -3, 70 | r5-landing.png |
| from the lobby (v 6.9) through the 3 doors | 90.94, 1.76, -2.54, 206.6, 2, 60 | r5-lobby.png |
| foyer centre → north (v 18) | 95.90, 2.59, 7.36, 26.6, 0, 75 | r5-north.png |
| → south, 4 auditorium doors (v 12.5) | 93.44, 2.59, 2.45, 206.6, -4, 80 | r5-south.png |
| → W / E side openings (v 14.3) | 94.25, 2.59, 4.06, 116.6 / 296.6, 0, 70 | r5-west.png / r5-east.png |
| top-down + plan overlay | 94.74, 60, 5.04, 0, -89, 26 | r5-top.png, r5-top-ov.png (`ov.py`) |
| photo003 direction (viewpoint not solved, lobby's job) | 88.83, 1.76, -6.74, 206.6, 0, 31 | r5-photo003.png |

Compare: `research/raw/interiors/ell-hall/compare-foyer-1.png` (photo003 | game; NGN, reference only, not committed).
Through the door glass the photo shows a light ceiling with recessed downlights, a light-coloured horizontal band at about
door-head height beyond the middle pair (soffit or a lit sign band: not identifiable, not modelled) and a red sign; the
game shows the light ceiling, the downlight grid, light walls and the south doors. No openly licensed photo → no committed
compare.

### Acceptance self-check
1. Landing/lobby shots: the openings are exactly the lobby door bays (same cut values from `blackman_doors`); no wall in
   the openings; floor continuous: landing top 2.585 → thresholds 2.585 (v 10.0–10.3) → carpet 2.585. OK.
2. Centre shots N / S / W / E: done (r5-north/south/west/east). OK.
3. Plan lines: every wall is a prism on the plan corners; inverse-mapping all vertices back to plan (`planchk.py`) gives
   exactly u 10.9 / 11.1 / 35.34 / 35.54, v 10.1 / 10.3 / 10.31–10.33 / 20.5 / 20.7 (0.000 m); overlay lines lie on the
   ceiling/cap edges within 1 px (~0.05 m). The top-down shows the cap (ceilings hide the walls). OK.
4. Walk test (`walk.py`: offline replica of glb.js + player.js step-up 0.55 / step-down 0.25 / r 0.35 vs collider
   segments, all zones, without lane-A exterior colliders): lobby → steps → each of the 3 doors → foyer: OK, no collider
   touched, feet 1.76 → 2.585; foyer → W and → E side openings into the corridors: OK; walking into the S wall at a door,
   the W wall and the N wall: blocked by `COL_FOYER_south` / `COL_FOYER_sideW_1_1` / `COL_FOYER_north_W`. OK (in-game
   walk with the lane-A vestibule notch not tested; brief §6 issue 2).
5. 1680 tris, only `M[...]`; coplanar-face check (`zfight.py`): no same-facing coplanar overlap with the lobby door wall
   (the cap's north edge sits inside the lobby wall at v 10.05). Remaining coplanar pairs are hidden: rail/wainscot backs
   on the wall plane, my north core end vs `LOBBY_side*` (inside the lobby door wall), and two ≤ 0.01 m² slivers where the
   corridor walls (pbox, 4 mm skew) meet my opening jambs at v 13.0 / 15.6. Names OK.
