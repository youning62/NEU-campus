# Ell Hall r3, zone GROUND: specialist brief

Owner: ground specialist. Reviewer: Ell Hall lead. Read first:
- `r3-brief.md` §3.2, §4, §6, §10;
- `tunnel-research.md` §2.5, §3.

## Owned files
- `assets/blender/interiors/ell-hall/zone_ground.py` (stub now);
- `research/interiors/ell-hall/ground-notes.md`;
- scratch `.agent/ell-hall-ground/`.

## What
Ell's Ground Floor ("B") corridor from the tunnel junction (Ell u ≈ 4.1) east to Stair 1 / the elevator and on to the
corridor's east exit from Ell (u ≈ 45.7). It contains:
- restroom wall graphics: blue Women / All-gender, red accessible Men "←";
- the grey smart-locker wall ("CURRY BOOKSTORE LOCKER BANK");
- the "← NU REPROGRAPHICS COPY CENTER" red panel with a black glazed door and a service window;
- the Enabling Engineering 002 door;
- the grey fire-door pair, held open;
- the FedEx box and a wood door;
- the teal "EL" elevator (closed doors);
- the service room door (blue bins);
- closed fire doors at the west branch (toward Hayden / Richards, U21) and at the east end (Dodge / Mugar).

Stair 1 itself belongs to the stairs zone. Ground leaves its opening.

## Geometry (r3-brief §3.2)
- **Frame:** Ell plan, `G.pbox / pslab / pwalk / pcol`.
- **Axis:** OSM v 13.97 (u 4.1) → 14.63 (u 45.7), a straight line. Width ≈ 3.0 ± 0.5: count the 2×4 ft ceiling tiles across in
  U28 / U29 and write the result into your notes. The lead puts it into plan.json.
- **Levels:**
  - floor `LV['ground']` 0.15 (user-confirmed: Ell Ground = Curry);
  - ceiling ≤ `LV['ground_ceiling_max']` 2.45 (the foyer and r2 corridors sit above at 2.575).
- **Room order:** known (tunnel-research §3). Metres: no official plan exists (r3-brief §8) and the user will not be asked;
  derive them by camera solves of U28–U31 (2×4 ft ceiling tiles, carpet planks, the 0.9 m door leaves as scale) between the
  junction (Ell u ≈ 7.1, the tunnel's east edge) and the Stair 1 / elevator envelope (Ell u ≈ 38–46, south side; stairs zone).
  Write each position with its method and tag (M/L) in `ground-notes.md`; the lead copies accepted values to plan.json.
  - Build the wall kit parametrically: door set, graphic panel, locker run, fire-door pair, elevator front.
  - The north wall is a closed wall line. Every door is closed except the fire-door pair (held open).
- **Junction with the tunnel zone:** at Ell u ≈ 3–7, v ≈ 12.5–16.
  - Boundary: the junction square Ell u 2.7–7.1 belongs to the tunnel zone (with the red end wall); the west branch fire doors
    (toward Hayden/Richards, OSM line leaving the west face at Ell v 13.93) are ground's, west of it.
  - Leave a clean opening; the walkables overlap 5 cm.
- **Clearance:** nothing above 2.45 inside Ell. The lobby (1.75) is above the north rooms, so north-side doors are fronts
  only, with no rooms behind them.

## Photos (`research/raw/interiors/ell-tunnel/user-2026-12-22/`)

All of these look west, so left = south.

| photo | position | shows |
|---|---|---|
| U28 | middle | copy center + lockers |
| U29 | a little east of U28 | accessible Men panel, Enabling Engineering |
| U30 | east end | elevator, FedEx, fire doors |
| U31 | Stair 1 foot | service room, elevator |
| U21 | west end | old tunnel through fire doors |

Also U9 (directory text: room numbers).

## Acceptance (lead → `review-ground.md`)
1. **Top-down:** the corridor on the OSM axis inside Ell's footprint, under the foyer, with no face above 2.45.
2. **Compares** at the U28, U29, U30 poses: wall graphics, locker run, carpet (red centre strips), ceiling LEDs within about
   10 % in image space.
3. **Walk test:** tunnel junction → east end → Stair 1 foot at y 0.15. Guards: closed doors, lockers, the elevator.
4. **Budget:**
   - ≤ 15k visible tris, ≤ 450 KB GLB share;
   - lockers as one joined mesh;
   - materials from `M` only.
