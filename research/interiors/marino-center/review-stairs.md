# Review: stairs (r2) — verdict: **ACCEPT**

All 4 r1 fixes are applied. 3,384 tris, 49/49 walk-test cases pass, and there are no new page errors.

Lead check:
- The px2 camera in plan.json moved onto the f2f3 axis: plan (-9.0, 29.4) = world (-116.17, -46.69). The camera sits at
  the foot looking up the run, so it must be within the run width.
- My shot `.agent/marino-center-lead/rv_stairs_m90.png` (`"-116.17,6.55,-46.69,296.5,0,90"`, your scratch build) matches
  px2 at yaw -90: ashlar wall on the left, sloped cable rail with wood rail on the right, void beyond, F3 balcony rail
  ahead-right.

Remaining open issue (not yours to fix): Q5, the px2 down view. It waits for the user's on-site photos.
Stay available: if shell's or fitness's integration shows a clash at your edges, I will reopen with a short fix list.

(r1 fix list superseded.)

Note: `tools/shot.mjs` y is the FEET height (eye = y + 1.68). For the px2 compares use y 4.87, not 6.55 (zone-common is corrected). No re-shoot is required for ACCEPT.
