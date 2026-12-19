# Zone brief: Gallery 360, the Curry → Ell Hall indoor link (`zone_elllink.py`, prefix `EL_`), r4

Read first: `zone-common.md` (r4 block), `stacking.md` §6 (r4). `zone_elllink.py` does not exist yet: create it with
`def build(bk, G, M)`; the main script already lists `elllink` in ZONES.

## r4.1 delta (2026-12-19, user answers; overrides the r4 delta where they differ)
1. Gallery 360 is now reached from the U-stair arrival gallery `room('f1_arrival')` [2.6, 7.3, 50.91, 57.1] at F1 (just west of
   the opening) as well as from the lounge. No change to your geometry. The user does not remember the levels (Q3): r4 stays.

## r4 delta (2026-12-19; REBUILT from scratch, the r3.1 text below is history)
**What it is.** The route to Ell Hall leaves "the north side of the first floor" of Curry "through Gallery 360" (S7); Gallery
360 is "on the first floor of the Curry Student Center (enter through Curry or Ell)" (S6), "a corridor between the Curry
Student Center and Ell Hall" with floor-to-ceiling glass (S5); the Blackman packet puts the "Gallery hallway" on the
auditorium's west side = Blackman's west wing (Curry u 2.3-9.9). The user's 2nd floor = NEU First = **F1 4.3**, so the
corridor runs **flat at 4.3** (panorama `ell-gallery360-512-2.jpg`: one level, no steps) and the game-only drop to Ell's
foyer level is `link_drop` at the Ell end (circulation).

**Geometry (plan.json v4, Curry plan frame):**
- `room('ell_link')` walk zone **[7.4, 9.8, 57.1, 101.42]** at F1 4.3: floor slab (top 4.3) + WALK_ (≤ 12 m pieces, the
  first overlaps the shell's F1 WALK_ by 0.3 m at v 57.1). Ceiling `link_ceiling` **7.0**.
- `room('gallery_display')` **[2.6, 7.4, 58.0, 101.0]**: display zone behind glass, NOT walkable: floor at 4.3 (visual),
  **floor-to-ceiling glass wall on u 7.4** (thin `steel`/`dark_metal` mullions ~1.5 m apart, COL_ along it), the old wall on
  u 2.6 (pale greenish cream `wall_paint`, art panels hung on it, daylight window openings with round/segmental heads as
  `light` panels, ~1.2 × 1.8, 4-6 of them spread along v: the panorama shows windows with trees behind; spacing NOT
  measured, keep them even and say so).
- East wall of the corridor at u 9.8-10.0 (auditorium side): white art walls (`trim_white`/`wall_paint`) with framed works
  (`screen`/`sign_bg` fills, `wood`/`dark_metal` frames) and picture lights; a couple of free-standing white partitions are
  visible in the panorama, but their positions are NOT FOUND: do not add them.
- Floor: dark speckled tile (`floor_dark`). Ceiling: coffered/waffle concrete look (`ceiling`; a grid of shallow ribs,
  ~1.2 m bays, low tris) with track lights (`steel` + `light`). One upholstered bench (`wood`/`chair`) in the corridor by
  the glass (panorama), v ~ the middle.
- `room('link_foot')` **[7.4, 9.8, 104.5, 105.45]** at the Ell foyer level **2.575**: floor + WALK_ out to v 105.75 (0.3 m into
  Ell, meets Ell's future `corridor_w` south leg). Over the drop and the foot the ceiling steps down to **5.4** at v 104.5
  (Ell's south-face opening is y 2.575-5.4): a soffit 5.4-7.0 across u 7.4-9.8 at v 104.5.
- Side walls of `link_drop` (v 101.42-104.5): continue both corridor walls down to 2.575; the display glass ends at v 101.0
  with a short solid return to u 7.4.
- **Curry portal** at v 57.1-57.6: a simple dark steel frame 2.4 wide × 2.7 high at the party-wall opening (u 7.4-9.8,
  y 4.3-7.0). One text plaque "Gallery 360" on the east wall just past the portal (name from S5/S6; the exact sign position
  is NOT FOUND, keep it small). No invented fire doors, no other signs.
- Do not build east of u 10.0 or west of u 2.6 for v > 57.4; nothing above 7.2.

**Not yours:** `link_drop` treads/STAIR_ (circulation); the shell's F1 floor and north wall (opening u 7.4-9.8 left by the
shell); exterior openings (lane A #20: until done, the Curry party wall and Blackman edges still render/block: test with
colliders ignored and say so); the Ell-side leg (Ell team).

**Budget:** ≤ 5k tris, ≤ 60 visible objects (join per material), ≤ 24 helpers.

**Acceptance (lead):**
- Walk test: F1 lounge (8.6, 54.0) at 4.3 → (8.6, 60.0) → (8.6, 101.0) at 4.3 → `link_drop` → (8.6, 105.6) at 2.575; the glass
  and walls hold (COL_).
- Shots (eye = floor + 1.6): (a) F1 lounge u 8.6, v 53, looking +v (yaw 28.2): portal; (b) corridor v 80 looking +v and −v,
  compared with panorama views of `ell-gallery360-512-2.jpg` (find the two corridor directions with `pano_view.py`, fov 90;
  keep the compare under research/raw); (c) v 103.5 looking −v: the drop and the corridor back to Curry.

---
## History: r3.1 brief (superseded)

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
