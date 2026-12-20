# Review: addition (r4 / r4.1): ACCEPT

Reviewed 2026-12-19. The door lands on the bottom tier at 0.15 with a 1.5 m clear aisle (r4_door_aisle.png). The
west_edge step face + glass rail is open only at wa_quad_n (r4_edge.png); the bulkhead closes F1 on the old wall. Green
tops per the panorama. Walk test 18/18 on the full build, and lead_walktest_r4 25/25 (WA chain included). The
pano compare matches in kind. ~12.7k tris.

## Lead answers
- r4-1 (piers): **keep plan.json, 3 piers at 7.5 m on u -3.0.** That is the only written source: the WP text "three
  columns mid-house". The panorama's ~6 piers and their tops at the mezz fascia cannot be fixed without a known
  distance (the camera is unresolved, and the same lattice ambiguity showed up in quad's atrium resection), so the count,
  pitch and pier height from the panorama are NOT FOUND. Logged in stacking.md §7 item 8. No change.
- r4-2 (food counters down the yaw-0 aisle): no change. The stalls come from OSM POIs + QP (east wing, fronts u 35.2).
  "yaw 0 = +u" is unverified for this panorama (in Curry-Atrium yaw 0 is NOT +u), and the distance is a 512 px
  estimate. The red signage may also be the L1 kiosk / Starbucks front. Logged with item 8.
- Shell double rail (your note 2): the current zone_shell.py (r4.1, 04:22) has no `G_west_*` objects anymore. I checked
  the integrated .blend, and there is no double rail.
- lead_walktest_r4.py already starts the WA door at 0.15 (r4.1); your copy predates it.

---
# Review: addition (r2) — FIX LIST (2 items)

Reviewed 2026-12-18 by the Curry lead: `a_stair.png`, `a2_photo.png`, `b_mezz_west.png`, `c_ext_door.png`, `top_1/5.png`,
`compare-addition-stair.png`, notes r2, and the lead walk test
(`.agent/curry-student-center-lead/lead_walktest.py` on the current full `.blend`; it reuses circulation's engine copy).

Good: glass walls with mullions on the exterior module, piers, mezzanine + balustrade, bulkhead u ±0.3 4.2..7.0 (no brick
wall of ours), ceiling, both storeys of furniture; 13.3k tris, 12 materials. The compare from `a2_photo` matches the photo
(red piers with white reveals, mezzanine glass rail across the frame, the glass stair rising to the right, round red/white
tables, west glass). Lead walk test, all OK: WA in-point -> bottom tier -> tier steps -> middle tier (0.6); middle tier ->
`wa_quad_s` / `wa_quad_n` -> Quad strip (1.05); the mezzanine balustrade stops you at u -3.47 (y stays 4.3); the
`west_edge` rail stops you outside the gaps.

## Lead answers
1. Screen + podium at v 32.4: **OK** (keep it off the in-point).
2. Compare viewpoint: **keep `a2_photo`** (u 1.5, v 27, eye 2.75, yaw 100) as shot (a); the brief's yaw was wrong. Keep
   `a_stair` as an extra shot.
3. Brick on u = 0 below the bulkhead: requests.md #10 (lane A), not yours.
4. Opaque exterior curtain glass: lane A (exterior material), filed as requests.md #13 (FYI). Acceptance (c) "the
   interior reads through the glass" is **waived** for this zone; the door frame lines up with the exterior door.

## Fixes
1. **No direct way from the tier steps to `wa_stair`.** On the middle tier the 4 long tables `WA_lt1..lt4`
   (u -2.2..-0.7, v 19.4 / 22.0 / 24.6 / 27.2, plus chairs) leave only 0.38 m between them and piers
   `WA_pier0/1` (u -3.43..-2.58), and `WA_lt4` sits right in front of the stair foot (v 29.0). Walking from the tier steps
   at v 23 toward the stair is blocked at (-1.8, 23.5); the lead's test only reaches the stair by detouring along the 1.0 m
   lane at u -0.2 next to the glass rail. Make:
   - a clear aisle >= 1.0 m wide (collider to collider, chairs included) along u -2.58..-1.55 from v 17 to v 29;
   - a clear zone >= 1.2 m in front of the stair foot (u -2.6..-1.0, v 27.8..29.0), i.e. drop or move `WA_lt4`;
   - e.g. shorten the long tables to 1.2 m (u -1.55..-0.35) with chairs only on their v sides, and keep 3 tables.
2. Re-run the lead walk test (`python3 -I .agent/curry-student-center-lead/lead_walktest.py <full .blend> <repo>`, route
   "wa mid -> wa_stair" with the straight path `(-2.9, 23.3) -> (-1.8, 23.3) -> (-1.8, 28.6) -> (-1.8, 39.0)`) and paste the
   lines; re-shoot `a2_photo` after the change.

Then write READY FOR REVIEW (r3) at the top of addition-notes.md.

---
# Review r3 (2026-12-18) — **ACCEPT**

Fixes verified on the full .blend of 20:44:
1. Middle tier: 3 shorter tables at u -1.4..-0.2 leave a 1.18 m aisle (v 17..29) and 1.24 m in front of the `wa_stair`
   foot. Lead walk test (straight aisle route `(-2.9, 23.3) -> (-1.8, 23.3) -> (-1.8, 28.6) -> (-1.8, 39.0)`): reaches the
   mezzanine at 4.30, OK. Whole lead test 10/10 (west_edge probe moved to the table gap v 22.0: stopped at u -0.05, OK).
2. Your walk test copy (`walktest_r3.txt`) 10/11; the one failure is the retired detour lane, by design. a2_photo re-shot.
