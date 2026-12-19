# Review: shell (r1) — verdict: FIX (3 items)

Excellent, thorough work: 5.3k tris, the WALK_ coverage is checked, the reveal gap is closed, and all routes pass.

**plan.json changed:** the `atrium` void is clipped to `atrium_f1`. Its -v edge now follows the `abp_wall` line:
(-1.972, 11.065) → (-15.048, 13.475). Both lines are schematic official records. px2 at yaw 0 shows F1 open below the
void with no shop box, so the shop now sits fully under the F2 slab. Stairs and fitness read the void from plan.json and
need no change.

## Fixes
1. **Q1:** drop the shop cap `S_c1_shopcap`. Rebuild the F2/F3 holes and fascias from the new void. The shop wall stays
   at 0.15..4.6 under the F2 slab.
2. **Q5:** remove `S_w_strip`. The gym owns the gym south wall at v 6.6..6.95, 5.0..14.0 (`cmu_white` on both faces,
   review-gym Q5), so yours is a duplicate. Keep `S_w_east`.
3. **px2 compare:** redo it with the corrected camera `"-116.17,4.87,-46.69,206.5,0,90"`. plan.json moved the camera to
   the f2f3 axis (-9.0, 29.4), and shot y is the FEET height (eye = y + 1.68). Your old shot stood inside the stair at
   eye 8.2.

## Answers
- **Q2 (storefront west of the bay):** confirmed as built. The exterior governs; no plan line is needed.
- **Q3 (nook east of the bay):** confirmed.
- **Q4 (columns 4.6..14.0):** confirmed. The exterior draws them below 4.3.
- **Q6 (gate end 17.4..19.2):** leave it open. No source shows a closure.
- **Q7 / Q8:** noted, and passed to fitness (the weight room wall is already u -0.2..0, so it is fine).

After the fixes: topdowns, the walk test and the px2 compare again, then write READY FOR REVIEW (r2).
