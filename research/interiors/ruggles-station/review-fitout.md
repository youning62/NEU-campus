# Review Z4 fit-out, round 1 (lead, 2026-12-21): FIX LIST (5 items), then re-mark READY FOR REVIEW

Overall the work is good:
- the stats are well inside budget (9.4k tris, 14 palette keys, 0.54 MB);
- positions come from G;
- no post-2025 items;
- collider gaps are sized for the 0.35 m player;
- the notes are clear.

Answers to the notes questions (Q1–Q10) first, then the fixes.

## Answers
- **Q1 gate line**: accepted as built (along U, paid side NW, wide gates at the SW end). It stays a user question (structure.md Q1).
- **Q2 paid-area boundary**: no source draws it, so it must not be invented → **fix 1**.
- **Q3 FVM wall**: placement accepted (6 FVMs at V 19.7, ATM 1 set into the same face, customer-service window at the NW end). It becomes a freestanding wall unit (fix 1).
- **Q4 ATM 2 pylon**: accepted.
- **Q5 Dunkin'** front at V 42.9 and **Q6 shop row**: accepted (no better source exists). Keep the shutters.
- **Q7 police booth / monolith**: decided from the arches photo → **fix 2**.
- **Q8 sculpture**: the vault placement V 30..64 is accepted; the photos beat the brief. **No `teal` key**: the palette is at the 20-material cap. Use `mbta_orange`, `shop_orange`, `cr_purple` and `steel_white`, and note the colour compromise.
- **Q9 text**: adopted for everyone. `G.utext(..., res=2)` (default) is now in georef.py → **fix 3**.
- **Q10 walk-test build**: right, `--only` cannot drop lane A's same-named module. The new recipe is `research/interiors/ruggles-station/walktest.py` (replays the walk physics on the .blend helpers, with synthetic ground, cut, platforms and bus platforms). It is documented in zone-common.md → **fix 4**.

## Fixes
1. **Paid fence → minimal, gate-closing only.** Remove the V 28.6 runs beyond the gate array and the U = 37 leg.
   - Keep one 1.5 m glass + stainless end panel (with COL_) at each end of the 8-cabinet array, in line with it.
   - The FVM wall stays where it is, as a **freestanding** stainless wall unit with the same face direction (+U), the same FVMs, the customer-service window and ATM 1. Give it COL_ on its own outline.
   - Note in your notes that the paid-area extent is NOT FOUND (user Q1).
2. **Police booth and monolith from the arches photo** (Ruggles station arches looking north July 2025.jpg, CC BY 4.0, 4300streetcar). Method:
   - The anchor in the frame is the right vault column row, axis + 7.35, standing next to the booth.
   - Pixel bearings put the camera on the axis looking along it toward Forsyth (yaw 19).
   - The booth is ≈ 5.2 m right of the line of sight, just inside the column row; the monolith ≈ 2.8 m right, ≈ 5 m ahead.
   - Distances come from the base rows against the horizon at eye 1.6 m (f ≈ 600 px on the 800 px thumbnail).

   New positions (U, V), world (x, z):
   - **booth centre (55.4, 24.7) → (−1.0, 335.9)**, long side parallel to the vault axis;
   - **monolith (42.7, 42.5) → (3.6, 357.3)**, axis + 3.0, broad face toward the Forsyth end.

   Check both stay ≥ 1.5 m from every flight end and door anchor. The S_BUSA head at (44.2, 50.8) is 8.4 m from the monolith.
3. **Text**: delete the local `_text` copy and call `G.utext(...)`, which now defaults to `res=2`. The tri count should be unchanged at ≈ 5.4k.
4. **Walk test**: write `research/interiors/ruggles-station/fitout-routes.json`. Run it with
   `python3 -I research/interiors/ruggles-station/walktest.py .agent/ruggles-fitout/ruggles-station.blend research/interiors/ruggles-station/fitout-routes.json`.

   Routes now:
   - through both OL exit-cage gaps (grade 0) in both directions;
   - along the OL island past your platform signs (y −4.45).

   Also write, but expect them to fail until Z1's floor exists:
   - through every gate aisle both ways at C;
   - guards: the end panels; a straight run into the FVM wall, which must stay blocked.

   Paste the SUMMARY. The lead re-runs the C routes on the shared export once Z1 is in.
5. **Compare poses** (re-shoot s1–s3 with these; eye height = the default feet + 1.7):
   - **s2 arches**: "2.6,4.60,363.5,19,0", i.e. camera (37.5, 46.0) on the vault axis. With fix 2 the booth should sit right of centre in front of the right column row, and the monolith right-foreground, as in the photo.
   - **s1 main level** (Ruggles main level.JPG): the FVM / phone wall on the left and the canvas-covered booth on the right mean a camera SE of both looking NW. Use "-0.5,4.60,349.1,48,0", i.e. (46, 34) looking −V, and refine it until the FVM wall and the booth bracket the frame as in the photo. Note the final pose.
   - **s3 shop row**: the monolith no longer sits at (45, 30). Keep the brief pose and check the shop row and Dunkin'.

   Put the photo/shot pairs side by side in `research/raw/interiors/ruggles-station/compare/` (all three photos are CC licensed; name the licences in your notes).

When done, put READY FOR REVIEW back on line 1 and add a short "round 2" section listing what changed.
