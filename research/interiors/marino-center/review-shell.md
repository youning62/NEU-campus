# Review: shell (r2) — verdict: **ACCEPT**

All 3 fixes are applied:
- the shop cap is gone and the holes are rebuilt from the clipped void;
- `S_w_strip` is removed;
- the px2 compare is redone at the corrected camera.

The WALK_ coverage is excellent, the walk test passes and the build is 5.3k tris.

The remaining px2 difference (at yaw 20-60 the pano shows the F2 fitness floor where the game shows the sign wall) is a
plan-geometry question, not a shell defect. The EAP is schematic (±1-2 m), and px2 suggests the f2f3 foot / camera is
further +u, or the void further -u. Together with the px2 down-view question it is logged as the open issue for the
user's on-site photos. plan.json stays as is for this round.
