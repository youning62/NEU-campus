**LEAD REVIEW r4.1: ACCEPT -> see review-elllink.md (top)**

**LEAD REVIEW r4 fixes: FIX LIST (1: windows behind lane A's 4 openings) -> see review-elllink.md (top)**

**LEAD NOTICE r4.1 (elllink, 2026-12-19):** user answers changed the plan: the 180° two-flight stair is right inside the red-canopy entrance (now `u_stair_1/2` in plan.json, built by circulation); the 4 steps at the canopy are OUTSIDE, so the r4 door landings/steps are withdrawn (only the NW court keeps a 0.6 landing + 3 steps). plan.json regenerated (v4, r4.1). Read the new **"r4.1 delta"** at the top of zone-elllink.md and stacking.md §4/§5.1 before continuing.


**LEAD REVIEW r4: FIX LIST (3) -> see review-elllink.md** (answers: 1 yes, even spacing is fine as listed; 2/4 noted; 3 Ell side is the coordinator's)

(was READY r4) review-elllink.md r4 fix list 1-3 applied (see "r4 fixes" just below).

(was READY r4.1): review-elllink fix list 1 applied (see "r4.1 fix 1" below).

## r4.1 fix 1 (coordinator decision: windows behind lane A's openings)
- The old-wall windows (u 2.6) now sit behind lane A's 4 Blackman west-facade openings. The centres are computed in the zone
  from constants copied read-only from `src/world/b/core/blackman-auditorium.js`: the frame Q (NW snapped onto Ell's south
  face, SW corner, VD 48) and the windows at Blackman v 8.5/12.5/16.5/20.5. In Curry plan coordinates that gives
  **v 84.940 / 88.942 / 92.944 / 96.946** (the facade is at u ≈ 2.1-2.16; each lane-A opening spans ±0.9 m along v).
  The windows keep 1.2 m width and y 5.05-6.85, centred in the openings.
- Rest of the old wall: 3 art panels between the windows, plus 5 evenly spaced art panels on the windowless south stretch
  (v 58.5 → 83.4; spacing NOT measured). North of v 97.55 the wall is left blank.
- Walk test **11/11** (full scratch build, `.agent/curry-elllink/full/`). Budget **3,210 tris, 12 visible objects, 8 helpers**.
- Shots: `.agent/curry-elllink/b_fwd.png` (v 80 +v: south-stretch art, then the windows further on),
  `.agent/curry-elllink/e_window.png` (from u 9.4, v 91 looking −u through the glass: windows at 88.94 / 92.94 with art
  between them), `.agent/curry-elllink/d_west.png` (outside, west facade; nothing of the zone shows).


## r4 fixes (answers to review-elllink.md, 2026-12-19)
1. **Roof coplanarity:** `CEIL_T` 0.2 → 0.1: ceiling slab now 7.0-7.1; walls, glass, soffit stop at 7.0. Max y of the zone 7.1.
2. **Integration shots with exteriors.** All my game builds used every world module (no `--only` stubs; Blackman is a
   `src/world/b/core/` module, included). The first `a_portal` was open-air because shell was failing in that build and
   the Curry exterior walls are back-face culled from inside. Re-shot on a full scratch build (all 7 Curry zones, 2.84 MB,
   exteriors on):
   - (a) `.agent/curry-elllink/a_portal.png`: shell north wall with the opening, my steel liner, plaque, corridor beyond.
   - (d) `.agent/curry-elllink/d_roof.png` from (95, 9, 45) yaw 28.2 pitch −35 over the wing: the wing roof is clean,
     nothing of the corridor pokes through roof or parapet. `.agent/curry-elllink/d_west.png` from outside the west facade
     (u −8, v 80, looking +u): exterior brick, vestibule and lane A's windows only; nothing of mine shows.
   - What #20 still blocks: the Curry north party-wall brick renders at the Curry end of the corridor (seen in `b_back.png`)
     and its collider + Blackman's south/north edge colliders are still in the world (my walk test uses .blend helpers
     only, so it cannot see them). Ell's south face is closed (Ell leg not built).
3. **Full route:** 11/11 on the full scratch build (`.agent/curry-elllink/full/curry-student-center.blend`), incl. the lead
   route F1 (8.6, 54.0) → … → (8.6, 105.6) end y 2.575 and `f1_arrival` (5.0, 56.3) → (8.6, 58.0) end y 4.30.

**New question (window positions, low priority):** lane A's Blackman west facade has 4 windows at Blackman v 8.5-20.5 =
Curry v ~85-97, y 3.9-6.3 (marked "inferred, no photo" in blackman-auditorium.js), and says the wall's south end is blank
brick (Commons photo "Curry Student Center West Entrance"). My 5 interior windows are even over v 58-101 (y 5.05-6.85), so
from outside they don't line up. Neither set is measured. Should I (a) keep even (current, as accepted), or (b) put them
behind lane A's 4 openings (v 84.95/88.95/92.95/96.95) so inside and outside agree? Then the south end would be blank,
as the Commons photo says. Lane A's sill at 3.9 sits under our 4.3 floor; that is for lane A to fix, not me.

## r4 — elllink → LEAD: requests / open points (2026-12-19)
1. **No unsourced positions were invented.** Spacings with no measured source are even by construction and listed in
   "Estimated (no source)" below. Please confirm that is acceptable, or point me to a source.
2. **r4.1 read** (f1_arrival [2.6, 7.3, 50.91, 57.1] at F1 west of the opening): no geometry change needed; the walk from
   f1_arrival through the portal is tested (below). Shell/quad were failing mid-rework during my first runs; the later
   scratch builds include them and the lead's full route passes.
3. **Ell side needs** (Ell team, from stacking.md §6, unchanged): `corridor_w` south leg Ell u 8.5-10.9 × v 15.6-20.9 at
   2.575, ceiling 5.4; open `corridor_w`'s south wall over u 8.5-10.9; 2.4 × 2.8 opening in Ell's inner south wall at v 20.9;
   WALK_ at 2.575 out to v 21.2 (my `WALK_EL_foot` already runs to Curry v 105.75 = 0.3 m into Ell). Until then the foot
   ends at an open face at v 105.45.
4. **Lane A #20 still open:** from the lounge looking into the corridor the Curry north party wall brick shows at the far
   (Curry) end in shot `b_back.png`; my walk test uses the .blend helpers only (exterior colliders ignored).
5. Unrelated, FYI: the scratch game build logs page errors in `campusNorth` / `campusSouth` (ISEC, EXP: "reading 'p'") —
   other lanes' modules; shots still render.

## r4 build (zone_elllink.py, prefix EL_)
New file `assets/blender/interiors/curry-student-center/zone_elllink.py`, `build(bk, G, M)`. Every position from plan.json v4:
`room('ell_link')` [7.4, 9.8, 57.1, 101.42] at F1, `room('gallery_display')` [2.6, 7.4, 58.0, 101.0], `room('link_foot')`
[7.4, 9.8, 104.5, 105.45] at `ell_foyer`, `stair('link_drop')` (asserted to sit between them; treads/STAIR_ = circulation),
`G.Y('link_ceiling')` 7.0.
- Floors (`floor_dark`, top 4.3; foot top 2.575); display floor visual only (no WALK_).
- WALK_: `WALK_EL_link_0..3` (4 × 11.16 m, v 56.8 → 101.42 at 4.3), `WALK_EL_foot` (v 104.5 → 105.75 at 2.575).
- Walls: east art wall u 9.8-10.0 full length (2.575-7.0); west solid returns v 57.1-58.0 and v 101.0-105.45; display end
  returns at v 57.6-58.0 and 101.0-101.2; old wall u 2.6-2.8 (`wall_paint`).
- Display glass on u 7.36-7.4 (v 58.0-101.0), floor to ceiling, `dark_metal` mullions (29 bays of 1.48 m), shoe + head
  channel, a thin lit line at the glass foot (panorama shows a bright edge there).
- Old wall: 5 windows (`light` panel 1.2 × 1.8 with a segmental head, white surround, 1 vertical + 2 horizontal muntins),
  4 framed art panels between them.
- East wall: 10 framed works (sizes cycle 1.0×1.3 / 1.4×1.0 / 1.5×1.8 / 0.8×1.0, frames `wood`/`dark_metal`, fills
  `sign_bg`/`screen`), each with a picture-light bar.
- Ceiling slab 7.0-7.2 over u 2.6-10.0, v 57.1-104.5 with transverse ribs every ~1.2 m and longitudinal ribs (1.2 m bays);
  soffit 5.4-7.0 at v 104.5 and a 5.4 ceiling over the foot (+1 downlight).
- Track lights: one track on the corridor centre line, one over the display (u 4.8), heads every ~2.4 m.
- Bench by the glass at the corridor's mid v (79.26), `wood` seat on a `chair` base + `COL_EL_bench`.
- Curry portal v 57.1-57.6: `dark_metal` jambs + head lining the 2.4 × 2.7 opening. "Gallery 360" plaque (flat text,
  0.16 m, dark) on the east wall at v 58.5, eye height. No doors, no other signs, no partitions.
- Helpers: COL_ 3 (`COL_EL_wall_e`, `COL_EL_wall_w` = glass + returns, `COL_EL_bench`), WALK_ 5. Nothing above 7.2,
  nothing west of u 2.6 or east of u 10.0 north of v 57.4.

**Budget:** 3,214 visible tris (≤ 5k), 12 visible objects (one per material), 8 helpers (≤ 24), 12 materials, all from M.
(The stock `G.utext` cost ~3k tris for the plaque; a local copy with `resolution_u = 2` and flat glyphs replaces it.)

### Estimated (no source; even by construction)
- Window count 5 (brief 4-6), even along v; window sill 0.75 above the floor (panorama: low, well under the vault).
- Art panel count/sizes/heights (centre 1.6 m), mullion step 1.5, rib step 1.2, track-head step 2.4, bench size.
- Free-standing white partitions (panorama) NOT built (positions NOT FOUND); the arched recesses round the windows and
  the colourful art are not modelled (palette has no art colours).

## Tests
- **Walk test** (`.agent/curry-elllink/walktest.py` = the lead's r4 walker + my route/guards, on a scratch build
  shell+circulation+elllink, exterior colliders not in it):
  - v 57.0 at 4.3 → (8.6, 60.0) → (8.6, 101.0) → `link_drop` → (8.6, 105.6): end y 2.575, max frame drop 0.04, 0 air frames, OK
  - reverse foot → up `link_drop` → v 58.0: end y 4.30, OK
  - 9 m/s run v 58 → foot: OK (max frame drop 0.09)
  - guards: display glass (stops u 7.75), east wall (u 9.45), bench (u 8.30), drop west wall (u 7.87), foot east wall: all hold.
  - lead route F1 lounge (8.6, 54.0) at 4.3 on the shell's WALK_ → … → (8.6, 105.6): end y 2.575, OK
  - r4.1: f1_arrival (5.0, 55.0) → portal → (8.6, 60.0): OK
  - **10/10 OK** (latest scratch build shell + circulation(r4.1) + elllink).
- **Shots** (eye = floor + 1.6, scratch game build `.agent/curry-elllink/game` (local esbuild redirect of the Curry GLB module,
  `.agent/curry-elllink/build_scratch.mjs`); shared GLB untouched; (b)/(c) were shot on a build without shell/quad):
  - (a) `.agent/curry-elllink/a_portal.png` — lounge u 8.6 v 53 yaw 28.2 (full scratch build, all 7 zones, 2.97 MB):
    shell's north wall with the opening, my steel frame lining it, the plaque, the corridor beyond.
  - (b) `.agent/curry-elllink/b_fwd.png` (v 80, +v) and `b_back.png` (v 80, −v).
  - (c) `.agent/curry-elllink/c_drop_back.png` (v 103.5 on the drop, −v): drop (circulation's treads + guards), corridor back to Curry.
- **Compares** (NEU/YouVisit pixels, under research/raw only): `research/raw/interiors/curry-student-center/compare-elllink-fwd.png`
  (pano yaw −32 = toward Ell, blue doors at the end) and `compare-elllink-back.png` (pano yaw 140 = toward Curry, red wall).
  Match: glass display on the west with mullions, daylight windows on the old wall behind it with art between, white art
  wall with framed works on the east, dark floor, ribbed ceiling with track lights, bench by the glass. Differences: the
  panorama's windows sit in large arched recesses and its ceiling shows segmental vaults/services; art is colourful; floor
  is glossy and speckled (flat colour here).
