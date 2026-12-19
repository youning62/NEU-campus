# Zone brief: Curry → Ell Hall indoor link (`zone_elllink.py`, prefix `EL_`) — NEW in r3

Read first: `zone-common.md`, `stacking.md` §6 (exact positions and the reasoning).

## What it is
The user's "2nd floor" of Curry has an indoor route to Ell Hall. It leaves the north lounge (L2 1.75) through Curry's
north party wall and runs north inside **Blackman Auditorium's west wing**. The Blackman packet calls this route the
"Gallery hallway / Ell Concourse" (west of the auditorium, at the stage end, which is the Curry end). It climbs 5
risers and enters Ell Hall's `corridor_w` at the Ell foyer level (2.575).

## Geometry source
- `room('ell_link')`: rect **[7.4, 9.8, 57.4, 105.45]** in Curry plan coordinates. This is the clear width (2.4 m). Walls
  are 0.2 thick outside it (u 7.2-7.4 and 9.8-10.0).
- Floor L2 1.75 from v 57.4 to 102.0. Then `link_steps` [7.4, 9.8, 102.0, 103.5] (circulation builds the treads). Then a
  landing at **2.575** from v 103.5 to 105.45 + 0.3 (overlap into Ell).
- Ceiling `ceiling=4.6`; at the landing it is 5.4 (Ell corridor ceiling).
- The frame is exactly Curry's: Blackman u = Curry u − 2.3 and Blackman v = 105.45 − Curry v. The wing is Blackman
  u 0-7.5, so the corridor is the east part of the wing, against the auditorium block (Blackman u ≥ 7.5 = Curry u ≥ 9.8).
  Do not build east of u 10.0.
- Ell end: Curry u 7.4-9.8 = Ell u 8.5-10.9 at Ell v 20.9 (Ell south face). The Ell team builds the matching leg (Ell u
  8.5-10.9, v 15.6-20.9 at 2.575). Your WALK_ landing goes to Curry v 105.75 (0.3 m into Ell).

## Scope
1. **Corridor shell**: floor slab (`floor_tile`, top 1.75), walls both sides to the ceiling (`wall_paint`), ceiling slab
   (`ceiling`) with round downlights every 3 m and a lit slot along the centre. COL_ on both walls (full height). WALK_
   rects at 1.75 (split into ≤ 12 m pieces) and at 2.575 for the landing.
2. **Curry portal** (v 57.4-57.8): dark steel frame 2.4 × 2.85 at the opening, a pair of glass fire doors parked open
   against the walls (visual only, no COL across), and an overhead sign "Ell Hall · Blackman Auditorium →"
   (`sign_text` on `sign_bg`), readable from the north lounge.
3. **Gallery 360 walls** (west wall, v 62-98): 8-10 framed panels (1.2 × 0.9, `wood`/`trim_white` frames, `screen` or
   `sign_bg` fill), each with a small picture light (`light`). Add one wall-mounted text plaque, "Gallery 360".
4. **Mid fire doors** at v ~81: a steel frame + a door pair parked open (visual), no COL.
5. **Ell portal** (v 105.0-105.45): a frame matching the Curry one, and the sign "Curry Student Center ←" facing north.
6. Materials only from `M`. Budget: ≤ 4k tris, ≤ 60 visible objects (join per material), ≤ 20 helpers.

## Not yours
- `link_steps` (circulation).
- Openings in the exterior walls: lane A request #20 (Curry party wall, Blackman edges, Ell south face collider).
- The Ell-side leg (Ell lane B team).
- Until #14 is done, the exterior walls still render and block at both ends. Test with the colliders ignored and say so
  in your notes.

## Acceptance (lead reviews)
- Walk test with `lead_walktest.py` (lead adds the route): north lounge (8.6, 55) → (8.6, 101.5) at 1.75 → up
  `link_steps` → (8.6, 105.6) at 2.575. No snag, and the walls hold.
- Shots (eye = floor + 1.7):
  - (a) from the north lounge (u 8.6, v 52, L2) looking +v (yaw 28.2): the portal and sign;
  - (b) inside the corridor at v 75 looking +v: the gallery walls and lighting;
  - (c) at the landing looking -v: the steps and the corridor back toward Curry.
- No geometry outside u 7.2-10.0 for v > 57.4; nothing above 5.6.
