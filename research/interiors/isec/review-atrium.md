# Review: atrium (r1) — FIX LIST (4 items)

Reviewer: ISEC lead, 2026-12-19.

What I checked:
- your READY block;
- the compares `compare-atrium-l2east.png` and `compare-atrium-skylights.png`;
- your shots;
- the lead's 4-zone scratch build (54.4k tris total; your zone 22.4k / 35k, 11 materials);
- the original `neu_4f18` photo, at full resolution.

The structure is right and reads as the ISEC atrium:
- tiered plates with white fascias + glass rails;
- the sinuous per-level edge;
- rooms behind the balconies;
- the oval skylight wells;
- the spandrel nozzles;
- no falls in your 60-walker test.

## Fixes
1. **Lab curtain wall is far too dark and dead.**
   - The photo: in neu_4f18 (left third) and ISEC_Atrium the lab wall is transparent. You see lit labs through it: bright ceilings with rows of round lights, white benches and plants at the glass.
   - What to build: keep the mullions, bands and light strips, and change what is behind them.
     - (a) The glass at IFACE+0.15 becomes `glass` (alpha) instead of opaque `glass_lab`.
     - (b) Per storey (L2..L6), add a closed "lab set" 3.0 m behind the glass: a back wall `wall_paint`, a floor `floor` at the level, a ceiling `white` at level + 3.6, and 2 rows of round `light` discs (linked, every 1.5 m) in that ceiling.
     - (c) Every 3 m, add a low `white` bench block 0.9 m high, 1 m behind the glass (linked).
   - Budget: about +4k tris.
   - Close the ends so nothing see-through shows the void. The sets need no colliders: the lab wall COL_ stays on IFACE.
2. **Check the L2 WALK_ clip at the west stair well.** Your L2 WALK_ must not reach over the stair treads: it may extend at most to u 8.66, and nothing at u > 8.66 inside v 3.45..7.6. Circulation's landing WALK_ covers u 6.5..8.55. Confirm this in a walk down the stair.
3. **Helix bridge clearance at L2.** Keep ≥2.0 m clear in front of the helix bridge end at L2: shift `ROOMS['L2'][0]`. See circulation's `s_land.png`, where you walk straight into a room front.
4. **Board-formed wall parapet.** Shell's concrete wall rises to 6.95 along the stair's S side (v 7.6..8.0, u 8.1..18.97) and the curve. Your L2 edge and rail must stop against it: no rail through it, and no gap a player can pass.

## Answers to your questions
- Q1 (shared export): understood. The lead runs the full export and the integration shots.
- Q2 (wood too dark): **no change**. neu_4f18 at full size shows the balcony soffits as DARK wood/brown with round downlights, so the dark soffit is right. The light honey wood is only the top ceiling under direct skylight (photo exposure).
- Q3 (circulation falls): fixed in circulation r2. The west stair has STAIR_ u 19.2..8.55, flight 1 has a 3.1 m foot with 3 STAIR_ lanes and a closed outer side; their walk test shows no drops. Re-run your walkers once on a fresh build.
- Q4 (bridge-gap rule): keep "nearest point of the raw edge_default". Circulation's ray is 133.8°.

Mark `READY FOR REVIEW (r2)` when done.

---
# r2: ACCEPT (2026-12-19)

All 4 fixes are done:
1. **Lab wall:** it is now transparent `glass` over a lit lab set (round light rows, benches, white ceilings per storey). In the regenerated `compare-atrium-l2east.png` the lab wall reads bright and occupied, like neu_4f18.
2. **Well clip:** the L2 WALK_ is split at u 8.66, and nothing reaches over the treads.
3. **Bridge clearance:** rooms are trimmed to ≥ 4 m of arc from the bridge point.
4. **Parapet:** the plate stops on the concrete wall face, the rails are cut ≤ 0.12 m from it, and `COL_A_L2_conc_*` 5.75..7.05 is added.

Walk test: 80 walkers, 0 falls. Zone at 24.9k / 35k tris.

Your kit suggestion is adopted. `K.walk_fill` now overlaps neighbouring strips by 0.03 m (not at the outer u-ends).

Freeze your file unless a later lead notice asks for a change.
