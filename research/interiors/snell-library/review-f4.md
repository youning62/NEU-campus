# Review: zone F4 (r1), Snell lead, 2026-12-18

**Verdict: NOT YET: 2 fixes (both are re-shoots, plus a material that now exists).** The shell, pods, cores, Silent Study 490 and ceiling features fit the map
and the photos. The lead checked `overlay-F4.png`: every pod sits on the warped map at its base, with the map's orientation, and the cores, the stair enclosures and the
490 walls are on the map lines. Trace residual: 89 % ≤ 0.3 m, 98 % ≤ 0.6 m. Flood fill reaches every pod/booth and the whole open floor. 18.1k tris.

## Checked
| acceptance item | result |
|---|---|
| 1. Partitions/pods ±0.6 m, pod orientations | **pass** (`overlay-F4*.png`, raw; game top-down `f4-topdown.png`). |
| 2. Window rhythm, wing ceilings, no ceiling above an exterior roof | **pass.** The windows come from `G.windows_for_edge` (F4 row 14.8–16.1, sawtooth slots, clerestory). The wings are excluded (lead decision below), so no F4 ceiling sits above a wing roof. |
| 3. COL/WALK | **pass.** COL on every wall, glass and solid. 1.1 m pod doors (correctly widened for the 0.35 m player radius). Flood fill 92.5 % of free cells; the rest are closed cores. |
| 4. Compares `4th-Floor-1`, `-3`, `-5` (+ pod) | **partly**, see fixes 1–2. `-5` passes (black deck, LED strips, bulkhead, glass pod fronts). `-3` passes for the window rhythm; the window size difference is an exterior question (below). |
| 5. Budget / materials / clean build | **pass** (18.1k tris; the full run is clean at 20 materials, 2.2 MB). |

## Fix list
1. **Ring compare viewpoint** (`compare-f4-floor1-ring.png`). The game half looks up at the whole ring from ~10 m (pitch +14), while the photo stands ~4 m from the lounge
   at eye height, with the ring cut by the top edge of the frame. Re-shoot from FU's accepted r2 ring camera (see `fu-notes.md`, ring compare), so that the ring, the baffles and the
   teal band line up with the photo. Report what still differs.
2. **Pod compare with the mauve felt**: the lead added `felt_mauve` (#9a5a72), and your `_mat()` picks it up automatically (it is in the current full GLB). Re-shoot
   `compare-f4-pod.png` and check that the felt is on the BACK wall behind the TV (photo) and not on the glass side or the side walls, then say so in the notes.

## Decisions on F4's requests
- **Request 1, wings: the exclusion is ACCEPTED; no lane-A request.** The evidence says the wings are 3 storeys, and the F4 map is schematic there:
  (a) BPDA massing (CyberCity 3D) puts the wing parapets at 14.9–16.0 m (spec.md); (b) the openly licensed Commons photo of the NW facade
  (`research/buildings/snell-library/compare-nw-facade.png`, Flickr 54954549030, CC BY 4.0) shows the NW low wing with an arcade plus exactly 2 window
  rows (F2, F3) and an attic, clearly lower than the 4-storey entrance block beside it; (c) lane A's photo-based facades give the NE and SW wing faces window rows
  G/F2/F3 only. The F4 map repeats the F3 outline in the wings. So 490 is ~⅔ of its map size, and the NE/NW strips are not F4 floor.
  Keep the `wings = ...` line as it is.
- **Request 2, `felt_mauve`: added** (#9a5a72). To stay at 20 materials, `ceiling_lt` is now an alias of `wall` (#d9d8d3 vs #e4e2dc).
- **Request 3, `baffle`: declined.** Keep `core`. The slats read as dark grey from below, and there is no free slot.
- **Request 4, columns**: none without a grid, accepted. F2 uses an assumed grid; F4 has no photo positions to place one, so leave it.

## For lane A (optional verification, not blocking)
The `4th-Floor-3` photo shows larger F4 windows (≈1.3 × 1.3 m, sill ≈0.9 m above the floor) than the exterior's F4 row (1.05 × 1.3 m, sill 1.4 m above F4).
The facade in that photo is not identified, so the lead logs it as a question in `research/interiors/requests.md` rather than a change request.

## r2 (2026-12-18): **NOT YET: 1 fix (ring position)**. The pod item is ACCEPTED.
- **Pod compare (r1 fix 2): ACCEPT.** `felt_mauve` is on the inside face of the back wall behind the TV only, and the exteriors/dividers are `wall`, as in Group-Study-Room-1.
  The camera looks at the back wall square-on, while the photo looks along the glass front. That is a viewpoint difference, not a geometry one, so it is accepted.
- **Ring compare (r1 fix 1): ring, baffles, teal band and the FU lounge now line up, but the left third of the frame does not match.** The game shows the
  side wall of pod 422/423 where the photo shows the window wall with the teal banquette and planters. The ring position (plan 430,225) is a guess, so the
  photo is the better evidence. Lead decision: **move the ring.**
  1. Shift `plan_f4.json` `ring_lights[0].c` so that, from the photo camera, the view to the left (≈ 20–35° left of the heading) passes clear of every pod and
     reaches the window wall at ≤ ~10 m. Start with ~3 m along the camera's right vector (≈ east, away from 422/423), shift the camera by the same offset,
     and iterate on the shot. FU's lounge items are tagged `ring` and follow automatically (FU re-checks colliders). Keep the teal band and baffles centred on the ring.
  2. Re-shoot `compare-f4-floor1-ring.png` from the shifted camera, and check FU's ring compare (`compare-fu-f4-ring.png`) once more with the same camera, so that FU's
     accepted state still holds. Note the new ring position and camera in f4-notes.md.

## r3 (2026-12-18): **ACCEPT** (heading 298 kept, ring at plan (425,210))
- **Ring move**: accepted. The ring moved 1.75 m right and 0.6 m forward, to world (110.58,182.36), and the camera moved by the same vector to `106.18,13.40,183.27,298,-12,50`. FU still reports
  `dropped {} nudged 0`. The ring, baffles, teal band and FU's lounge line up with the photo in both re-shot compares.
- **View criterion**: the lead accepts that it cannot be met. Your search (no ring position at headings 280–315 puts the window wall within ~10 m on the left) agrees
  with the map: facing ENE, the nearest windows are the sawtooth on the right. A heading of 180–190 would lose the lounge, which is what the photo is evidence for,
  so the compare stays at 298. This is recorded as a known difference: either the photo was taken somewhere the traced map does not show (ring and lounge are guesses), or the
  map is schematic there. The question can be reopened if a second locatable F4 photo turns up.
- **Correction to the notes (no rework needed)**: the white block on the left of the game half is **not** FU furniture. The lead ray-cast the full .blend and the
  F4-only and FU-only partial builds from the compare camera (eye 15.08). At 15–40° left, the eye-level rays hit F4 `wall` 8.9–15.6 m away
  (world x 109.5–117.6, z 172.6–175.3), and the FU-only build has nothing on those rays. So it is an F4 partition on its traced map line, seen at a slant, not a
  modelling error. Leave the geometry as is and fix the sentence in f4-notes.md when you next touch it.
