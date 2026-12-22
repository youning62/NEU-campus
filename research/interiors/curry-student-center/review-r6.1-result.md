# Curry L1 r6.1 review (lead, 2026-12-22)

**Verdict: ACCEPT.** Integration can go ahead. The open points below go into r6.2. None of them blocks this round.

## Checks

- **Walk test, rerun by the lead:**
  - `flock /tmp/neu-blender.lock python3 -I tools/walktest_r5.py <blend> <repo>` → **SUMMARY 76 / 76 passed**;
  - this includes "portal passes" (the walker reaches v 65.97), lobby ↔ corridor, and S door → ramp → platform.
- **Budget:**
  - 54,753 tris (cap 55k; margin ≈ 250);
  - 21 materials;
  - GLB 1.74 MB.
- **Seam:**
  - nothing of Curry lies at v > 66.0;
  - `WALK_lobby` runs to 66.0;
  - no collider across the portal opening (u 2.7–6.0);
  - the whole entry group is parametric on `V_ENT`.
  - This matches Ell `r3-brief` §5 and `review-r6.1.md` §1.
- **Compare images** (`r61cmp_*`):
  - **p8 portal:** good. CSC roundel, tunnels key, painting, bins, screen with the plaque behind it, carpet strips, red LED header.
  - **p2 market / sushibar:** Sushi Bar (the user's "M") sits left of the IT'S GOOD column behind glass, with the pink wall, M ring, case and black counter. The checkout is straight along u, and the market is wider. This matches the user's feedback.
  - **sb ramp / lounge:** the room is deeper (purple north wall at 13.5, the L), ring R 2.265, ramp clear of the liner.
  - **p4 canopy:** see open point O1.

## The specialist's trade-offs (decided by the lead)

1. **Market south wall on the plan `hall_w` line, v ≈ 43.36: accepted.**
   - It is a real plan line, inside the photo estimate 44.3 ± 0.8 (1.2σ).
   - It gives the staff aisle behind the checkout that photo 2 shows.
   - The lost hall alcove (u 11.8–16.7, v 43.4–45.05) has no photo or plan content.
2. **Bins per photo 8** (in front of the NW fixed leaf, with the NW stone pier): **accepted.** The photo beats my unmeasured (5.95, 61.2). The bins sit ≈ 0.2 m past the sliding opening's NW edge. The walk test passes through the opening.
3. **Portal header underside at y 2.6** (2.45 m clear under the 2.7 ceiling): **accepted.** It is higher than Ell's throat header (2.30), so the frame reads as in photo 8.
4. **Stall names in the existing band style** (0.22 letters in the 0.4 band): **accepted.** My "0.5 m caps" did not fit the band.
5. **Starbucks platform west edge u 35.4 per plan; north stair u 34.5–35.4, v 10.38–12.4 (2.0 m wide, 1.0 m clear of the new north wall): accepted.** It is plan-sourced and keeps the §2 clearance.

## Open points for r6.2 (not blocking)

- **O1. Canopy view (photo 4) does not reproduce the deep view east.**
  - In photo 4, looking east through the sliding doors and the SE fixed leaf, you see deep into Curry: the Campus Crossroads purple wall with the info desk and people, and a long corridor behind the ELEVATORS leaf.
  - In the game, 4–7 m behind the screen you see the lobby's east wall (u 9.5) with the BOOKSTORE door.
  - That wall was my unsourced value: the Ell lead's "≈ 9.5" is the width of the request to lane A, not a measured wall.
  - This is a second hint, after the PCA diamond at v 52.4–57.0, that the vestibule may be further south than the Street View/OSM value (V_ENT 57.9), or that the lobby is open east to the corridor.
  - **r6.2 research task:** re-measure V_ENT and the lobby's east extent independently, using:
    - Street View: the API key is in the environment, read it only from the env;
    - photo 4 / photo 8 geometry;
    - the PCA plan's diamond.
  - Then move `V_ENT` and/or remove or replace the lobby east wall. Thanks to `V_ENT` this is a one-constant change plus one wall. v_P stays 66 ± 1.5 unless the new measurement says otherwise. If it changes, tell the Ell lead (seam).
- **O2. Shot pose for photo 4.**
  - The r6.1 pose (2.6, 59.4) facing +u is 1.7 m from the screen.
  - Photo 4 is taken from the outer doorway, looking ≈ ESE.
  - Use a pose on the u 2.45 door line, yawed toward the sliding opening, for future compares.
- **O3. Triangle margin ≈ 250.** Anything added in r6.2 must be paid for by removals. Candidates:
  - lounge chairs instanced as simpler protos;
  - coffers;
  - fewer brick joints.
- **O4. Optional items still not done:**
  - ATM move (OSM, low priority);
  - Coke ads;
  - carpet patches.
  - Microwave counter: NOT FOUND.
- **O5. Game build (TEST).**
  - Lane A's Curry north wall (v 57.41–57.83) and the Blackman base still block the lobby until #37/#38/#42/#43 are done. This is expected.
  - The canopy `out` stays at lane A's v 52 door; the JS comment has the later value.

## Files to commit (coordinator)

- `assets/blender/interiors/curry-student-center/zone_l1.py`
- `src/world/interiors/curry-student-center.js`
- `research/interiors/curry-student-center/tools/walktest_r5.py`
- the blend, `assets/glb/interiors/curry-student-center.glb`, `src/world/interiors/_glb/curry-student-center.glb.js`
- `research/interiors/curry-student-center/r6.1-notes.md`
- `research/interiors/curry-student-center/review-r6.1-result.md`
- my earlier files, if not yet committed: `review-r6.md`, `review-r6.1.md`, `review-r6-photos.md`, `requests.md` (#43).
