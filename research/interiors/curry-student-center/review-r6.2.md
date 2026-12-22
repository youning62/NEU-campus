# Curry L1 r6.2 + Ell tunnel seam: lead review (2026-12-22)

**Verdict: ACCEPT (both tasks).** Task C (Curry) and Task E (Ell) meet `r6.2-brief.md`. The lead finished the three items
left over (a–c below). One finding from the photo-8 compare goes to the next round as **O-E1** (Ell throat). It does not
block r6.2.

## Checks, rerun by the lead on the shared exports

| check | result |
|---|---|
| Curry `walktest_r5.py` on the shared `curry-student-center.blend` | **83 / 83** |
| Ell `walktest_r3_int.py` on the shared `ell-hall.blend` | **55 / 55** |
| Ell `walktest_tg.py`, now the committed `research/interiors/ell-hall/tools/walktest_tg.py` (item b) | **24 / 24** |
| In-game `walk_game_r3_int.mjs`: full lane-b build, `node tools/build.mjs --out=.agent/lead-r62/dist`, with the **final** shared Curry and Ell GLBs (item a) | **14 / 17**, no page errors (details below) |
| Curry budget | 50,537 tris (cap 55k, target 54k); 21 materials; GLB 1.73 MB |
| Ell budget | 26,393 tris; 20 materials |

**In-game details:**
- **Both `r6.2 CROSS-SEAM` routes pass:**
  - forward: canopy `in` → inner sliding opening → lobby → portal → tunnel v 100;
  - reverse: the same path back.
  - Both have ymin 0.15 and fall 0.
- **SEAM PROBE CLEAN.** 93 samples at u 2.9 / 4.35 / 5.5, v 67–70:
  - the floor is 0.150 everywhere;
  - with radius 0.05 the push is 0 everywhere, so no collider sits on any sample point;
  - at u 4.35, the push with the player radius (0.35) is also 0.
  - At u 2.9 and u 5.5 there is a sideways push from the wall beside the sample point. That is wall clearance, not a collider in the opening; the brief's "push 0" could not hold there.
- **The 3 failures are the known lane A #44 set, the same as in r3:**
  - both END-TO-END routes stop at the Blackman/Ell seam, world (81.58, 18.80);
  - r2 N2 → foyer C stops at the duplicate husky.
- **Seam geometry** (from the notes, checked against the code):
  - nothing of Curry lies at v > 68.5;
  - the Ell tunnel starts at 68.51; `WALK_TUN_main` starts at 68.45, so it overlaps Curry's `WALK_lobby` (to 68.5) by 0.05;
  - in u 2.7–5.6 × v 67.4–70.1 there is no collider except the allowed `COL_TUN_throat_E`.

## Task C: rulings on the specialist's points

1. **Red return u 11.7–13.0, v V+5.6 … V+5.8: KEEP (L).** It is the smallest piece that closes the corner between two L pieces (the R9 backdrop and the R10 purple wall). Without it the lobby would look into the void. It is tagged L in code and notes. Replace it when the east extent is measured.
2. **Lane A's Curry north wall hides the brick, the plaque and the filler: expected.** Request #45(b) covers it. Nothing to fix in Curry.
3. **Photo-4 compare at the R17 fallback pose: accepted.** The compare reproduces the deep view east through the opening: the Crossroads desk, the purple "Campus / Crossroads" wall, and the open band ending at the red backdrop. It no longer shows a white wall 4 m away. O1 is resolved.
4. **Photo-8 compare from Curry (4.3, 69.0): accepted.** The frame is out of view from that pose. The real photo-8 pose is in the Ell compare, see (c).
5. **Carpet strips clipped; ceiling and LEDs re-spaced: accepted** (decorative, within budget).
6. **Bins: accepted** (R15 clearances met). The optional black bin at (7.3, V+1.1) is accepted (+12 tris; it is in photo 8 and photo 4).
7. **Desk collider stands up to 0.1 m in front of the slanted face: accepted.** It is below the player radius and cannot be seen.
8. **C0 reserves (b)/(c) not used: accepted.** The chair merge alone gave −4,656, leaving a 4.46k margin to the 55k cap.
9. **Through the screen glass, the top of the lobby ceiling shows between 2.7 and 3.0: accepted for r6.2.** This is O-C1 below.

## Task E: rulings

- **Notes file name** `r6.2-tunnel-notes.md` (the brief said `r6.2-seam-notes.md`): accepted as is.
- **`STORE_OPEN` is now VP-relative (70.20–72.20):** accepted. It is clear of the throat (ends 70.10) and of the west-wall
  openings. The `plan.json` `tunnel_r3` edits match brief E1.
- **(a) In-game rerun with the final Curry GLB:** done; results in the table above.
- **(b) `walktest_tg.py`:** the specialist's copy, with only lines 85/88 made VP-relative, is now committed as
  `research/interiors/ell-hall/tools/walktest_tg.py`, with its header updated. Result 24/24. The scratch file in
  `.agent/ell-r3-tg/` is retired.
- **(c) Photo-8 mismatch (compare `r62cmp_p8_tunnel.jpg`)**
  - **What the photo shows.** Seen from the photo-8 pose (Curry (5.1, 70.7)), the nearest things on the left and at the top are the **red portal frame**: the inner face of the left jamb at u 6.0, from Z 2.21 to Z 3.32 (report §5.2), and the red header soffit with the red LED line. There is no lower white header in front of them.
  - **What the game shows.** Ell's throat hides the frame:
    - `TUN_throat_header`: plaster, underside y 2.30, from VP + 0.02 to VP + 0.35. It sits below Curry's red header, whose underside is at 2.60.
    - `TUN_throat_E`: its face is at u 5.6, from VP to VP + 1.6. The ray from the camera to the near edge of the jamb (6.0, 68.5) crosses u 5.6 at v ≈ 69.5, so this wall blocks the jamb up to about VP + 1.0.
  - **Ruling: the geometry is accepted for r6.2.** The seam is correct and the photo-8 camera v has ±0.9 m uncertainty. The fix goes to **O-E1**, because it changes geometry built from U27 ("grey leaves held open just inside the red portal frame; east wall ~0.4 m proud"), which must be re-checked against photo 8 first.
  - In the r6.1 review the lead had accepted the 2.30 throat header ("the frame reads as in photo 8"). That was judged without a compare taken from the real photo-8 pose, and it is now withdrawn.

## Open points for the next round (not blocking)

- **O-E1 (Ell, `zone_tunnel.py`): throat against photo 8.**
  - Raise `throat_header` to the Curry head height (underside 2.60), or remove it.
  - Move the proud part of `throat_E` (u 5.6) north of about VP + 1.0. Between VP and VP + 1.0 the east face stays flush with the jamb, at u 6.0.
  - Keep the held-open grey leaves north of that.
  - Check the result at the U27 pose (from Curry) and the photo-8 pose (the R17 pose, inside the tunnel).
  - Re-run `walktest_r3_int`, `walktest_tg` and the in-game seam probe.
- **O-C1 (Curry): screen transom.** The vestibule ceiling (3.3) and the lobby ceiling (2.7) show through the screen glass between 2.7 and 3.0. Close the lobby side with an opaque head band at 2.7–3.0 (≤ 24 tris).
- **O-R (research):** the items still NOT FOUND in brief §0:
  - the east end of the open view (replaces the R9 backdrop and the red return);
  - the north ends of the desk and the purple wall;
  - the lobby ↔ corridor opening (R8's `OPEN_U` east end);
  - whether the r5 photo 08/09 desk is the same desk;
  - the portal opening width.
- **Lane A:** #45 (canopy door, lobby box, liner opening) and #44 (Blackman/Ell seam, husky). The in-game END-TO-END routes and the TEST-build canopy/liner views depend on these.
- **Cosmetic:** `src/world/interiors/ell-hall.js` still has a comment saying "Curry v ~66". Change it to 68.5 in the next Ell lead edit.

## Files to commit (coordinator)

**Curry (Task C):**
- `assets/blender/interiors/curry-student-center/zone_l1.py`
- `assets/blender/interiors/curry-student-center.blend`
- `assets/glb/interiors/curry-student-center.glb`
- `src/world/interiors/_glb/curry-student-center.glb.js`
- `src/world/interiors/curry-student-center.js`
- `research/interiors/curry-student-center/tools/walktest_r5.py`
- `research/interiors/curry-student-center/r6.2-notes.md`
- `research/interiors/curry-student-center/review-r6.2.md` (this file)

**Ell (Task E + lead):**
- `assets/blender/interiors/ell-hall/zone_tunnel.py`
- `assets/blender/interiors/ell-hall.blend`
- `assets/glb/interiors/ell-hall.glb`
- `src/world/interiors/_glb/ell-hall.glb.js`
- `research/interiors/ell-hall/plan.json`
- `research/interiors/ell-hall/tools/routes_r3_int.py`
- `research/interiors/ell-hall/tools/walk_game_r3_int.mjs`
- `research/interiors/ell-hall/tools/walktest_r3_int.py`
- `research/interiors/ell-hall/tools/walktest_tg.py` (new, lead)
- `research/interiors/ell-hall/r6.2-tunnel-notes.md`

**Do not commit:**
- `assets/blender/interiors/curry-student-center/l2_quad.py`, `l2_shell.py` and `research/interiors/curry-student-center/l2-notes.md` (Curry L2 is paused; they are not part of this round);
- `*.blend1`;
- `research/raw/**`;
- `.agent/**`.
