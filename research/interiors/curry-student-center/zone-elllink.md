# Zone brief: Curry → Ell Hall indoor link (`zone_elllink.py`, prefix `EL_`) — NEW in r3, geometry r3.1

Read first: `zone-common.md` (r3.1 block), `stacking.md` §6 (exact positions and the reasoning).

## What it is (r3.1)
The user's 2nd floor of Curry (**f2 = 5.2**) has an indoor route to Ell Hall. From the f2 north strip, `link_steps`
(circulation) go down 16 risers inside Curry along the north wall (v 52.6 → 57.1) to **2.575**. The corridor then passes
through Curry's north party wall and runs north inside **Blackman Auditorium's west wing** at **2.575** (the wing's
roof deck is at 7.2, so it cannot run at 5.2). The Blackman packet calls this the "Gallery hallway / Ell Concourse". It
enters Ell Hall's `corridor_w` at Ell's foyer level (2.575), level, with no steps at the Ell end.

## Geometry source
- `room('ell_link')`: rect **[7.4, 9.8, 57.1, 105.45]** in Curry plan coordinates, floor `ell_foyer` 2.575, clear width
  2.4 m. Walls are 0.2 thick outside it (u 7.2-7.4 and 9.8-10.0).
- Floor 2.575 over the whole rect + WALK_ to v 105.75 (0.3 m into Ell). The start overlaps the foot of `link_steps`
  (circulation's WALK_ ends at v 57.5).
- Ceiling `link_ceiling` = **5.4** over the whole corridor (= Ell corridor ceiling; under the wing roof 7.2).
- The frame is exactly Curry's: Blackman u = Curry u − 2.3 and Blackman v = 105.45 − Curry v. The wing is Blackman
  u 0-7.5, so the corridor is the east part of the wing, against the auditorium block (Blackman u ≥ 7.5 = Curry u ≥ 9.8).
  Do not build east of u 10.0.
- Ell end: Curry u 7.4-9.8 = Ell u 8.5-10.9 at Ell v 20.9 (Ell south face). The Ell team builds the matching leg (Ell u
  8.5-10.9, v 15.6-20.9 at 2.575).

## Scope
1. **Corridor shell**: floor slab (`floor_tile`, top 2.575), walls both sides to the ceiling 5.4 (`wall_paint`), ceiling
   slab (`ceiling`) with round downlights every 3 m and a lit slot along the centre. COL_ on both walls (full height).
   WALK_ rects at 2.575 (split into ≤ 12 m pieces).
2. **Curry portal** (v 57.4-57.8, at the foot of `link_steps`): dark steel frame 2.4 × 2.8 at the opening, a pair of
   glass fire doors parked open against the walls (visual only, no COL across). Overhead sign "Ell Hall · Blackman
   Auditorium →" (`sign_text` on `sign_bg`) hung inside Curry over the stair head at v ~52.4, y ~7.3, facing −v so it is
   readable from the f2 north strip; a second one on the portal facing −v.
3. **Gallery 360 walls** (west wall, v 62-98): 8-10 framed panels (1.2 × 0.9, `wood`/`trim_white` frames, `screen` or
   `sign_bg` fill), each with a small picture light (`light`). Add one wall-mounted text plaque, "Gallery 360".
4. **Mid fire doors** at v ~81: a steel frame + a door pair parked open (visual), no COL.
5. **Ell portal** (v 105.0-105.45): a frame matching the Curry one, and the sign "Curry Student Center ←" facing north.
6. Materials only from `M`. Budget: ≤ 4k tris, ≤ 60 visible objects (join per material), ≤ 20 helpers.

## Not yours
- `link_steps` (circulation).
- Openings in the exterior walls: lane A request #20 (Curry party wall, Blackman edges, Ell south face collider).
- The Ell-side leg (Ell lane B team).
- Until #20 is done, the exterior walls still render and block at both ends. Test with the colliders ignored and say so
  in your notes.

## Acceptance (lead reviews)
- Walk test with `lead_walktest.py` (lead adds the route): f2 north strip (8.6, 51.5) at 5.2 → down `link_steps` →
  (8.6, 58.0) at 2.575 → (8.6, 105.6) at 2.575. No snag, and the walls hold.
- Shots (eye = floor + 1.7):
  - (a) from the f2 north strip (u 8.6, v 50.5, y 5.2) looking +v (yaw 28.2): the stair head, the sign, the portal below;
  - (b) inside the corridor at v 75 looking +v: the gallery walls and lighting;
  - (c) at v 103 looking −v: the corridor back toward Curry and the foot of the steps.
- No geometry outside u 7.2-10.0 for v > 57.4; nothing above 5.6 north of v 57.4.
