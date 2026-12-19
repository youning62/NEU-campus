# Gym zone notes (`zone_gym.py`, prefix `G_`) — READY FOR REVIEW (r2)

> **Lead (r1):** see `review-gym.md`. Q1: remove the backboards. Q2: steel_dark fascia. Q3: ceiling_white for the deck only. Q4: not found, do not cut. Q5: yours. Q6: keep. Q7: thanks, fixed in common.

## r2: all 3 fixes from review-gym.md applied
1. **Backboards removed.** No posts or rims remain. The Built section below still lists the 6 backboards; that part is
   r1 only.
2. **Track fascia.** `G_track_fascia` is a `steel_dark` band, 0.02 thick, from 9.1 to 9.5 on the `track_inner` loop,
   on the void side. The slab underside stays `wall_white` and the top stays `track`.
3. **Vault deck.** The deck is now `ceiling_white`. Purlins, trusses and ledges stay `steel_light`.

**Stats:**
- Gym alone: 15,172 tris, 14 materials, scratch GLB 0.32 MB.
- Full run (shell + stairs + gym + fitness): 42,926 tris, 20 materials, shared GLB 1.01 MB.

**Shots and compares redone:**
- `research/raw/interiors/marino-center/compare-gym-px1-{0,90}.png`: the deck is now light, the far track shows a dark
  fascia band, and there are no backboards.
- `.agent/marino-gym/top12.png`: ring exact to plan.

**Walk test** on the **full** blend, with the real shell F3 corridor and no stand-in: **22/22 OK**.
- Corridor → track door → track, both laps, the fast lap and the two hugging laps all stay at y 9.50 with 0 airborne
  frames.
- 10 rail pushes and 5 wall pushes are all blocked.

## Questions / requests to the lead (please answer here)
1. **Backboards.** Neither end of the court in px1 (yaw 0) shows a lowered backboard, and the up view shows none hanging
   from the trusses. They may be folded up or not there at all. I built the 6 backboards as the brief asks, lowered for
   play. Should they stay lowered, be folded up toward the roof, or be removed?
2. **Track fascia colour.** In px1 (yaw 0), the far track's slab edge reads as a dark band, not white. The brief says
   `wall_white`, so that is what I built (the slab's side faces). Should I switch the fascia to `steel_dark`?
3. **Vault deck colour.** The px1 up view shows a light, nearly white deck. `steel_light` (metal 0.7) renders mid/dark
   grey in the game because there is no environment map, so the vault looks darker than px1. Two options: lower
   `steel_light` metalness in materials.py (your call), or let me use `ceiling_white` for the deck only. The trusses
   would stay `steel_light`.
4. **Openings in the west wall.** Along the track, px1 shows several glazed openings or doors in the wall next to the
   track: two at yaw 180 (about ±2 m either side of the camera), one near at yaw 90 and more further on, and two at
   yaw 270. plan.json has only `track_door`, so these are **not** modelled. If you add records (for example
   `inner_doors` / windows with conf `pano`), I will cut them.
5. **South wall ownership.** I built the gym south wall as a box at v 6.6..6.95 from 5.0 to 14.0, `cmu_white` on both
   faces. It closes the gym off from the F2/F3 Huntington strip. The shell brief doesn't list a wall there, so I took
   it as the twin of the west wall. If the shell skins the strip side (as `wall_white`), tell me and I'll trim my box
   to v 6.8..6.95.
6. **Extra COL_.** I added COL_ on the gym's west and south walls at F2 (5.0..7.5), with the closed court doors
   included. Without them, the player could walk from the F2 corridor or strip onto the court floor (the court WALK_
   safety net is at 5.0). The brief only lists the track level.
7. **Camera convention (FYI).** In `tools/shot.mjs`, y is the player's **feet** (eye = y + 1.68), even in fly mode.
   Track shots therefore use y 9.4..9.5. zone-common's "F3 eye: y 11.2" puts the camera about 1.7 m too high.

## Built (all positions from plan.json / exterior constants; small local constants only)
- **Courts.**
  - `court_wood` slab over the whole `gym` poly at 5.0 (0.4 thick).
  - 6 WALK_ safety-net rectangles.
  - One marking set, placed 3x as linked duplicates:
    - 28.7 x 15.2 court, long axis along u, 0.05 `wall_white` lines;
    - NCAA lane 3.66 x 5.79, FT semicircle, 3-pt arc r 6.75 with corners at 6.6;
    - `court_red` key fills and centre circle, plain, no lettering.
  - Placement:
    - v: centred in the official court rect, which keeps the 15.2 m court between the curtains. Court 3 (v 8.1..23.3)
      therefore starts under the south track, as on a suspended track.
    - u: centred between the track's inner edges.
- **Divider curtains** on v 24.43 and 41.92, spanning u from inner edge + 0.3 to inner edge - 0.3:
  - `net` 6.0..14.5;
  - `machine_black` band 5.0..6.0;
  - `steel_dark` pipe at 14.5.
- **Walls.**
  - West wall u 5.0..5.35, v 6.6..59.7, `cmu_white` on both faces.
    - It has the closed doors `court3` and `court2` at F2: 2.4 high, a pair of `wall_white` leaves, a `steel_dark`
      frame on both faces, and push bars.
    - It has the open `track_door` (2.2 high, `steel_dark` frame) with a `floor_grey` threshold.
    - Above 14.0 the wall is set back to u 5.05 so it doesn't z-fight with the exterior's own face on u 5.0.
  - South wall v 6.6..6.95, 5.0..14.0.
    - The arch end above it is glazed from 14.0 to the vault: 24 trapezoid panes, `steel_dark` mullions every 1.5 m
      (the exterior's module), a transom at 15.6, a `steel_light` sill and a `wall_white` head fascia along the arch.
  - East: a `cmu_white` skin on ui (0.2 outward), 5.0..17.2.
  - North: `cmu_white` 5.0..13.95, `K.glazing` clerestory 13.95..16.05 (module 1.5), `cmu_white` 16.05..17.2, and a
    `cmu_white` gable from 17.2 to the vault curve.
  - `steel_light` ledges at the springing on both long walls.
- **Track at 9.5.**
  - Ring = the `gym` poly with the `track_inner` hole, exact to plan.
    - `wall_white` structure 9.1..9.48; its side faces form the white fascia.
    - `track` top 9.48..9.5.
  - 2 white lane dividers, 0.05 wide, at 1.067 / 2.133 from the inner edge (3 lanes).
  - WALK_ rectangles: S, W, 6 N and 6 E segments, and the NE corner. They overlap at the corners and never cross the
    inner edge; the leftover wedge is at most 0.27 m, behind the rail COL.
  - WALK_ strip under the track door (u 4.9..5.45).
  - `K.cable_rail` on the inner edge (wood rail, dark posts, cables, COL_).
  - 30 `steel_dark` knee brackets to the walls, about 6 m apart, as linked duplicates (none at the door).
- **Vault.**
  - `steel_light` deck on `y(s) = 17.2 + 1.8(1-(2s-1)^2)` - 0.06, 24 segments across u, following the slanted
    E and N walls.
  - 7 purlins along v.
  - 8 curved Warren trusses (1.2 m deep, 16 panels) at v = k/9 of the gym length (about every 5.9 m). This is one
    mesh with linked duplicates, scaled along u to each span and rotated to the slanted north wall.
  - 14 high-bay lamps (`light` disc r 0.35 at 15.42..15.5, `steel_dark` housing and stem), in 2 rows (s 1/3, 2/3)
    over the 7 inner bays.
- **Backboards (6).**
  - Glass 1.83 x 1.07 board, bottom at 7.9, face 1.22 m inside the baseline.
  - `steel_dark` edge frame, white shooter's square, `banner_red` rim at 8.05.
  - Hung from the vault on a `steel_dark` post, arms and a back brace. One mesh, linked duplicates.
- **COL_.**
  - Every gym wall at 9.5..11.5; the west wall is split at the open track door, plus jamb COLs.
  - West and south walls at 5.0..7.5 (Q6).
  - The rail (from `K.cable_rail`).

**Stats (gym alone):**
- 17,068 visible tris (budget 35k), 14 materials, 238 visible objects (many linked duplicates), 15 COL_, 22 WALK_.
- Scratch GLB 0.33 MB.
- Full run (stairs + gym + fitness; shell missing at the time): 38,852 tris, 19 materials, 0.65 MB.

## Tests
**Walk test** (`.agent/marino-gym/walktest.py`). It replicates engine walkable/colliders and the player update over the
helper objects. It ran on the gym-only blend, with a stand-in F3 corridor WALK_ (u 0..5, 9.5) because the shell isn't
built yet. Result: **22/22 OK**.

Routes:
- F3 corridor → track door → track;
- full lap S→E→N→W and the reverse, 40 s each;
- a 9 m/s lap;
- a lap hugging the rail at 0.45 m and a lap hugging the walls at 0.45 m;
- track → door → corridor.

On every route y stays 9.50, with 0 airborne frames and no drops; the corners are smooth.

Guard tests:
- 10 pushes into the rail (4 sides + 4 corners + 2 extra), all blocked at y 9.5;
- 5 pushes into the outer walls, all blocked.

**Topdown.**
- `.agent/marino-gym/top12.png` (cut 12, `--floor=9.5`): the ring and lane lines sit exactly on the plan's
  `gym`/`track_inner` outlines (built from the same polygons, error 0).
- `.agent/marino-gym/top8.png` (cut 8, floor 5): 3 courts, curtains, court doors and backboards.

**Game shots** (`.agent/marino-gym/`, 960x540, no page errors):
- `g_px1_0.png`, `g_px1_90.png`: px1 match, camera on the west track opposite court 2.
- `g_door.png`: the track door from the F3 corridor.
- `g_north.png`: from the north track toward the south arch glass, trusses and lamps.

**px1 compare** (raw only): `research/raw/interiors/marino-center/compare-gym-px1-0.png` and `-90.png` (top = pano
view, bottom = game).
- Camera: plan (7.3, 33.18), y 9.4, game yaw 296.5 (pano yaw 0 = +u). Why there: curtains on both sides when looking
  along u means the middle court; px1's glazed openings in the wall behind and alongside point to the interior west
  wall, not the blank east facade. It is still not located: ±3 m.
- Matches:
  - red-brown track with 2 white lines;
  - wood rail on dark posts with cables;
  - translucent curtains with a dark bottom band on both sides of the view;
  - maple court with a red key and centre circle;
  - white CMU wall alongside the track;
  - curved trusses, deck and hanging lamps;
  - the far track as a balcony across the end.
- Differences:
  - the vault deck is darker (Q3);
  - the far fascia is white rather than dark (Q2);
  - backboards are present (Q1);
  - the openings in the west wall are missing (Q4);
  - the maple is a little darker than px1 (palette).

## Known gaps
- Closed-door leaves use the shell convention. The track door position is inferred (plan.json).
- The F1 rooms under the gym belong to the shell; the vault exterior belongs to lane A.
