# Review: zone FU (r1), Snell lead, 2026-12-18

**Verdict: NOT YET: fix list below (6 items).** Placement discipline is excellent (map icons, column/collider checks, 0 dropped, 0 nudged,
everything on `G.Y[f]`, 22.7k tris, existing materials). The F4 photo compares, though, do not yet match their photos in viewpoint or arrangement,
and those are the acceptance test ("layout matches the map icons AND the photos").

## Checked
| acceptance item | result |
|---|---|
| 1. Layout vs map icons | **pass.** Printers, booths, pods and room furniture sit on the map icons/rooms (lead checked `top-F2/F3/F4.png`). F2/F3 open-floor fills are plausible, and the assumption is stated (no photos): accepted. |
| 1. Layout vs photos (F4) | **fail**, see fixes 1–5. |
| 2. No intersections, nothing floating | **pass** (world re-check against every COL_, F2 columns, holes). |
| 3. Budget / materials / clean export | **pass.** 22.7k tris, ~0.4 MB, 12 existing materials. |

## Fix list
1. **Compare viewpoints.** Each compare must be shot from the photo's camera: eye height 1.5–1.6 m above `G.Y['F4']`, the same heading and a similar FOV,
   so that the same objects sit in the same parts of the frame. Now `compare-fu-f4-banquette` and `-east` look down from high up, along the room, at objects
   2–6 m away, while the photos are taken from 2–3 m. Re-shoot `ring`, `banquette`, `pods` and `east` and say in the notes where each camera is (world x,y,z,yaw).
2. **Photo 4th-Floor-5 banquette**: a free-standing back-to-back banquette, parallel to the window wall about 1.5–2 m in front of it, with a short return
   at the near end (L), a dark rectangular table on a column base on the window side, and two round-backed lounge chairs (`fab_grey`/`fab_teal`) facing it.
   Not against the wall. Segment colours stay as they are (patterned fabric → coloured segments is accepted).
3. **Photo 4th-Floor-3 window lounge**: the grey-teal high-back chairs stand against the window wall (≤ 0.4 m clearance, as in the photo; the map
   clearance does not apply to furniture on the facade), with small round side tables between them, and a round dark table with 4 low lounge chairs
   (`fab_orange`, the nearest key to the photo's magenta) in front. Set the cap of the high backs at ~1.3 m.
4. **Pods (Students-Studying-3)**: alternate the orientation in each row, so the pods face each other in pairs (opening to opening, bench seat with a
   cushion in `fab_teal`), and offset the rows by half a pod to approach the S-curve nesting. Keep the shells in `wall` (see "felt" below).
5. **Planters**: NEW key `plant` (#4d7a3c). Add the planters visible in 4th-Floor-1 (by the teal banquette), -3 and -5 (tall plant by the banquette end),
   plus 3–5 more along the F4 windows: pot = `core` cylinder Ø 0.5 × 0.5 m, foliage = 2–3 stacked low-poly `plant` boxes/cones to ~1.4 m. No colliders needed below 0.6 m Ø.
6. **Ring lounge (4th-Floor-1)**: the dark tables in the photo are oval/rectangular at ~0.75 m with a pedestal, surrounded by orange task chairs. Check that the dark
   flat shape in the left foreground of `compare-fu-f4-ring` is a table at table height, not a floor slab, and give the tables a visible pedestal.

## Requests: answers
- **`felt` material: declined.** `wall` (#e4e2dc) vs `#d6cfc3` is a small difference under flat shading, and the building is at 20 materials.
  The free slot (`steel` is now an alias of `fab_grey`) goes to `plant`, which every F4 photo needs.
- **F4 void (photo 4th-Floor-2)**: VC decides; the lead will relay it if VC publishes F4 holes. FU's auto-drop over `G.holes()` is the right behaviour.
- Partial exports now go to `.agent/snell-library-<zones>/` only (lead-notes.md, 3rd round): FU's report that partial runs overwrote the shared GLB is fixed.

## r2 (2026-12-18): **ACCEPT**
The lead checked the four re-shot compares side by side (`compare-fu-f4-{ring,banquette,pods,east}.png`, raw). All six r1 fixes are done:
1. **Viewpoints**: all four are now shot at eye height (feet y 13.4) with the photo's heading and framing, and the same objects fall in the same parts of the frame.
2. **4th-Floor-5**: a free-standing L banquette parallel to the windows, its dark table and two round-backed chairs, and a planter at the window end. This matches the photo's arrangement.
3. **4th-Floor-3**: high-back chairs against the window wall with small side tables between them, and the round dark table with 4 orange lounge chairs in front. This matches.
4. **Pods**: an offset chain of tall curved off-white shells with teal benches, alternating openings. This reads like the photo's nested pods.
5. **Planters**: 11, in `plant` with `core` pots, including the photo positions.
6. **Ring lounge**: the dark tables stand on pedestals at 0.72–0.75 m, and the yellow/orange back-to-back banquette is in the photo's position with orange chairs around it.

Accepted limits (flat-colour, low-poly style, not defects): the chair silhouettes are boxy (the photo's tub and high-back chairs are rounded), the patterned banquette
fabric is shown as colour segments, and the magenta lounge chairs are `fab_orange`. One item belongs to other zones, not FU: the F4 window sills sit higher than in
`4th-Floor-3`, because they follow the exterior F4 window row of 14.8–16.1 m (window heights come from lane A's exterior spec). 24.0k tris (budget 35k).
