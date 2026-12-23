# r6.4 (C4 Curry portal jamb + red ceiling, E4 Ell throat rebuild): lead review (2026-12-23)

**Verdict: ACCEPT (both tasks), with no geometry changes.** I added one comment to `zone_l1.py`, which does not change
the build, so no re-export was needed. The shared Curry GLB is still md5 `0d7059fc…`, the one the Ell specialist ran
in-game. Open point **O-R2** (photo 27 vs photo 8) goes to research.

## 1. Checks, rerun by the lead on the shared exports

| check | result |
|---|---|
| Curry `walktest_r5.py` | **84 / 84** |
| Ell `walktest_r3_int.py` / `walktest_tg.py` | **62 / 62** / **31 / 31** |
| In-game `walk_game_r3_int.mjs` (full `node tools/build.mjs --out=.agent/lead-r64/dist2`, log `.agent/lead-r64/game.log`) | **14 / 17** |
| Budgets | Curry 50,657 tris / 21 materials; Ell 26,441 tris / 20 materials |
| Seam | Curry max v 68.500; no collider in u 3.16–6.0 across the frame (Curry) or in u 3.20–5.95 at the door line (Ell) |

In-game details:
- both CROSS-SEAM routes pass;
- SEAM PROBE CLEAN at u 3.4 / 4.35 / 5.6, v 67–72;
- the 3 failures are only the known lane A #44 set.

## 2. Rulings

### C4 (1): red ceiling south end. **Keep V+8.4 as built; do not extend to v ≈ 61.**

The specialist's premise "photo 27 shows red right above the camera" does not hold:
- Under the U27 camera solve (5.03, 61.33, eye 1.92, f 1267), the top row of photo 27 looks about 24° up. It meets a 3.45 ceiling at **v ≈ 64.9**, not at v 61.
- The two downlights land at about (3.6, 65.2) and (4.5, 66.3).
- So photo 27 has nothing to say about the ceiling south of ~64.9.

The two photos do disagree about the step from the grey 2.7 ceiling to the red 3.45 ceiling:
- **Photo 27:** with the fitted camera, no 2.7 ceiling may reach north of ~63.1. If it did, grey would fill the top of the frame, but the top is all red.
- **Photo 8:** the step (the LED bulkhead) is at V+8.4 = 65.8. Two independent cues give this:
  - the bulkhead end lies on the same image x as the red/white change on the west wall, so it is at the same v;
  - the grey tile band below the red band under the header starts at ray slope ≈ 0.24, which gives v ≈ 65.7.

**Test.** I tried `RED_CEIL_V0` = V+7.0 (64.4, the smallest value that clears the U27 ray to the ceiling/portal-wall corner) in a scratch build (`.agent/lead-r64/u27.png`). The red ceiling is still not visible from the U27 pose. Only a step at ≤ ~63.1 would reproduce photo 27, and that contradicts photo 8.

**Ruling.**
- I reverted the test.
- I trust the U27 camera less than photo 8's same-x cue. The three-panel compare `r64cmp_u27_portal.jpg` shows a scale mismatch at the same pose and FOV: in the photo the CSC wall is much nearer and larger and the frame is smaller. That looks like a wider lens or a different camera position than the fit's f 1267 / v 61.33.
- **The build stays at V+8.4.**
- I added one comment line in `zone_l1.py` that names O-R2. Comment only; the export is unchanged.

### C4 (2): portal pass at u 3.4 slides to u 3.51. **ACCEPT.**
- With radius 0.35 and the jamb face at 3.16, the walker's centre cannot get closer to the jamb than about 3.51.
- The guard checks the right thing: the walker reaches v > 68.35 at y 0.15.

### C4, other: **ACCEPT.**
- West jamb u 2.7–3.16 with a collider, and the white −v strip face.
- Tunnels key and fire pull on the jamb's inner face (photo 27).
- The header LEDs start inside the opening.
- The walls are raised to 3.45 in the red band.
- In the photo-8 compare (`r64cmp_c_p8_portal`), both red jambs frame the view.

### E4: **ACCEPT.**
- `throat_E` and the old leaves are gone.
- Nib u 2.70–3.16; east face u 6.0; dark mat up to the door line.
- Door frame at 71.55–71.70 with its head at 2.33. The two 1.40 m leaves are flat, the east one as L.
- `STORE_OPEN` is 71.90–73.90.

In the U27 and photo-8 compares the door line, mat, leaves and both red jambs read as in the photos.

The door line itself does not depend on the questioned U27 scale. It is held by the steel-stair window, which starts right at the door line in photo 27 (SV 71.8), and by photo 26 (the store entrance opposite the window). It stays **M**.

The specialist's unrequested changes are all **accepted**:
- radiator 0 now starts at 71.75: it was moved out of the door frame;
- the carpet inlays start north of the door line, so the throat is plain mat, as in photo 27;
- ceiling soffit 0 is deleted, as allowed in my list;
- the probe's v range runs to 72.0, so it now crosses the leaves and the door line.

Notes file name `r6.4-tunnel-notes.md`: fine. The `plan.json` `tunnel_r3.throat_r64` notes block is valid JSON, inside `tunnel_r3`, with its trailing newline.

## 3. Open points (not blocking)
- **O-R2 (research):** re-solve photo 27 with the lens free (test the 0.5× hypothesis, f ≈ 730 at 2000 px).
  - Use more points than the frame: the CSC wall's floor line, the portal-wall top line at 3.43, the steel-stair window edge, and the downlights.
  - Then decide the red-ceiling south end against photo 8's V+8.4, and re-check the U27-based values: the opening width u 3.16 and the east-leaf angle.
- **O4 (Curry, later):** the BOOKSTORE Curry entrance is open in photo 27 (glazed sliding doors, lit sign). It stays closed while the store interior is not modelled.
- **Lane A:** #44 and #45 are unchanged.

## 4. Files to commit for r6.4 (coordinator)

**Curry (C4 + lead comment):**
- `assets/blender/interiors/curry-student-center/zone_l1.py`
- `assets/blender/interiors/curry-student-center.blend`
- `assets/glb/interiors/curry-student-center.glb`
- `src/world/interiors/_glb/curry-student-center.glb.js`
- `research/interiors/curry-student-center/tools/walktest_r5.py`
- `research/interiors/curry-student-center/r6.4-notes.md`
- `research/interiors/curry-student-center/review-r6.4.md` (this file)

**Ell (E4):**
- `assets/blender/interiors/ell-hall/zone_tunnel.py`
- `assets/blender/interiors/ell-hall.blend`
- `assets/glb/interiors/ell-hall.glb`
- `src/world/interiors/_glb/ell-hall.glb.js`
- `research/interiors/ell-hall/plan.json`
- `research/interiors/ell-hall/tools/walktest_r3_int.py`, `walktest_tg.py`, `routes_r3_int.py`, `walk_game_r3_int.mjs`
- `research/interiors/ell-hall/r6.4-tunnel-notes.md`

**Do not commit:**
- `l2_quad.py`, `l2_shell.py`, `l2-notes.md` (Curry L2 is paused);
- `*.blend1`;
- `research/raw/**`;
- `.agent/**`.
