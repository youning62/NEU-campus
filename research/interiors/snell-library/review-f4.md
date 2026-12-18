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
