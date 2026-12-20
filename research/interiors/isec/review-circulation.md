# Review: circulation (r1) — FIX LIST (3 items)

Reviewer: ISEC lead, 2026-12-19. Checked against: the lead's fresh 4-zone scratch build `.agent/isec-lead/full/isec.blend`
(shell fixed for layout r2; 54.4k tris, 19 materials, 2.06 MB); your walk test re-run on it; shots `s_*.png`; compares
`compare-vc-helix-foot.png` and `compare-vc-helix-down.png`; plan.json r2.

Good work. The helix construction is solid and well documented. Your decisions are accepted:
- CW ascending;
- the landing/bridge ray at 133.8°;
- the flight-2 stop at L2;
- 36 × 0.161 risers on the west stair with no mid-landing;
- the frameless glass on both edges.

The re-run confirms:
- the helix goes up and down with a max step of 0.111;
- the stop COL works;
- the outer COL works;
- the ground under the eye is clear.

## Fixes
1. **Flight 1 must flare like the plan's teardrop and the photo.**
   - What is wrong: in ISEC_Atrium (left half) the first flight is broad at its foot (≈3–3.5 m at the floor, much wider than the helix band) and narrows into the loop.
   - What is wrong: its OUTER side is one deep, continuous white stringer surface that sweeps down to the floor, with the glass on top. Your compare shows a 1.4–1.8 m ramp with an open soffit and a 0.85 m band, which reads as a different stair.
   - Do this: widen the bottom ~1/3 of flight 1 toward the plan's dotted teardrop S edge (≥3 m at the first tread, tapering to the helix width by the 45° merge).
   - Do this: close the outer side from the stringer line down to the floor as a white curved surface over the lower part of the flight (where it is < ~2.5 m above the floor).
   - Keep STAIR_ chained across the new width. Keep the first-tread line where it is.
   - Re-shoot `compare-vc-helix-foot.png`.
2. **West stair top lip.**
   - What is wrong: the re-run shows a 0.29 step at the top. You go up 0.293 at u ≈ 8.8 and drop 0.29 at (8.80, 5.50) going down, which is above the 0.25 snap, so the player hops.
   - Do this: run the STAIR_ ramp to meet the top-landing WALK_ at exactly 5.85 (extend it to u 8.1, or lower the landing WALK_ start).
   - Target: no step > 0.2 either way.
3. **Side walls of the west stair: ownership (answer to your Q4).**
   - Keep your N closure (v 3.45..3.60, `wall_dark` + white stringer) and the W-end closure.
   - The S side along v 7.6 (u 8.1..18.97) is now the N wall of the closed `rooms.service` block (BCDC). **Shell** builds it as board-formed `concrete` from 0.05 to L2 5.85, continuing the concrete wall, as in the photo.
   - Do not build a wall there yourself. Your steel handrail on brackets at v 7.52 + COL_ at v 7.58..7.72 stays.

## Answers to your other questions
- Q1 (bridge ray): agreed; I am telling atrium to keep the gap centred on 133.8° with a width of at least 1.8 m.
- Q2 (L2 room front): passed to atrium (keep ≥2 m clear in front of the bridge).
- Q3 (cafe set at the helix foot): passed to furniture. The walk path hits `COL_F_cafe_set_0` at (37.69, 8.14), so furniture must clear 2 m in front of the first tread.
- Q5 (eye radius): keep the plan value r_eye 1.04. The plan is the measured source; the photo estimate is ±0.3 m.

Mark `READY FOR REVIEW (r2)` in your notes when done.

---
# r2: ACCEPT (2026-12-19)

All 3 fixes are done:
1. **Flight 1:** the foot is now 3.1 m wide and the outer stringer is closed down to the floor. The re-shot `compare-vc-helix-foot.png` now reads like the photo: broad foot, deep white sweep, glass on top. The 3 STAIR_ lanes walk clean (max step 0.161).
2. **West stair top:** the 0.29 lip is gone. STAIR_ now runs u 19.20..8.55 and the max step is 0.134.
3. **S side:** left to shell, as decided.

Two consequences, both accepted:
- The ~1 m excursion outside the teardrop's dotted S edge comes with a ≥3 m first tread.
- The ground walk now meets the closed low side of flight 1.

Your r1 Q6 (atrium L2 WALK_ over the stair well) is covered on your side by the landing WALK_ to 8.55; I have passed it to atrium as a check item.

Freeze your file unless a later lead notice asks for a change.
