# Zone brief: shell (`zone_shell.py`, prefix `S_`) — r2

Read `zone-common.md` first. Owned file: `assets/blender/interiors/marino-center/zone_shell.py` (create it).
Notes/questions: `research/interiors/marino-center/shell-notes.md`. Scratch: `.agent/marino-shell/`.

## Geometry source (plan.json)
- Rooms: `atrium_f1`, `lounge`, `stair_foot` (F1); `f2`, `studio_a`/`studio_b` (closed, wall only); `f3`.
- Voids `atrium`, `skylight`; stairs `f1f2`, `f2f3` (openings only); `columns_round`; `inner_doors`; doors `main`, `forsyth`.
- Lines `ui`, `corner_ui`, `huntington_ui`, `slot_glass`, `sign_glass`, `sign_ui`, `wing_ui`, `abp_wall`, `gate`,
  `checkin_desk`, `void`.
- Evidence: brief.md §1 and §4. The EAP diagrams are on the raw path `research/raw/interiors/marino-center/rec/eap24/`:
  `p10_img8.png` (F1), `p10_img6.png` (F2), `p10_img7.png` (F3). Overlays are at `.agent/marino-center-lead/eap_f*.png`.

## Scope
1. **F1 floors** (top 0.15)
   - `atrium_f1` uses `floor_grey`, except under the F2 corner and the void (u < 4.6), which uses `carpet`. px2 shows a
     dark carpet with round gold motifs at F1; keep it plain carpet (fitness may add motif discs).
   - `lounge` and `stair_foot` use `floor_grey`.
   - WALK_ rects cover all three rooms. Split them where the polygon is not rectangular; full coverage, no gaps.
2. **F1 walls** (`wall_white`, 0.15 thick, 0.15..4.6, COL_). Build every edge of `atrium_f1` and `lounge` that is not on
   `ui`.
   - `abp_wall`: the corner shop, with the closed door `abp`.
   - The colonnade side: u 10.6 from v 1.45 to 8.5, with the closed door `boloco`.
   - v 8.5 from u 10.6 to 19.2.
   - u 19.2: closed doors `restrooms`, `admin`, `equip`.
   - v 29.5 from the wing to u 3.4: closed door `wollaston`; the wall continues along the polygon to (5.1, 30.7).
   - The lounge walls u 3.4 (closed door `elev1`, plus an **opening v 31.6..33.5 to `stair_foot`**), v 46 and u 19.2.
   - `stair_foot` side walls at v 31.6 and v 33.5 (u 2.6..3.4).
   - The F1 ceiling is the underside of the F2 slabs (`soffit` at 4.6) with `light` downlights on a ~3 m grid. Above the
     void there is no ceiling (the void continues to the skylight).
3. **Check-in** (official line, plain details)
   - `gate`: a row of waist-high (1.0 m) `steel_light` gate posts every 0.9 m along the line, with `glass` flaps.
     Leave the line **walkable through it**: no COL_ across the gate, only on the posts (0.15 x 0.4 each).
   - `checkin_desk`: a 1.05 m high desk, 0.8 deep, `wood_light` top on a `wall_white` body, with COL_.
4. **Main entrance**
   - Glass door line on v 1.45 from u 4.75 to 8.15: `K.glazing` with 4 leaves and `steel_dark` frames, 0.15..3.0,
     transom glass up to 4.3. No COL_ on the door line (the teleport handles it). COL_ on the jambs only.
   - Close the exterior reveal gap with a short `ashlar` return wall at u 8.15..8.3, v 0.45..1.45, 0..4.3
     (lane-A request #21a; `.agent/marino-center-lead/ext_door.png` shows the gap). Check it from outside.
5. **Forsyth entrance** (`doors.forsyth`)
   - Inner skin on `slot_glass` + `sign_glass`: full-height glazing 0.15..14.0 (module 1.2, `steel_dark` mullions).
   - In it, a door group centred at u -12.1 on `slot_glass`, 2.4 m wide: 2 leaves, `steel_dark` frame, 0.15..2.6.
   - The F2 and F3 slabs stop at the void/landing edges; nothing crosses the slot.
6. **F2 slab** (top 5.0, 0.4 thick) = room `f2` with holes:
   - the void `atrium`;
   - the stair opening `f1f2` rect (stairs puts guards on its edges).
   - Floors: `rubber_dark` on the curve / Huntington "weights & fitness" area; `floor_grey` on the corridor
     (u -0.46..5.0) and the landing.
   - WALK_ rects cover every walkable part. Split them around the void and the stair opening. Never put WALK_ under a
     hole. Use `K.floor_poly(..., walk_step=...)` or explicit rects.
   - `wall_white` fascia 0.6 deep (4.4..5.0) on every hole edge.
7. **F3 slab** (top 9.5) = room `f3` with holes:
   - the void `atrium`;
   - the `f2f3` rect, which is the opening above the F2→F3 run.
   - Floors: `rubber_dark` on the curve / Huntington / P.T. area; `floor_grey` on the corridor u 0..5.0.
   - WALK_ and fascias 8.9..9.5 as on F2.
   - The F2 ceiling (`soffit` 9.1) sits under F3. The F3 ceiling (`soffit` 13.4) covers F3 with downlights on a ~3 m grid.
   - Above the void there is a `soffit` ceiling at 14.0 with the skylight opening.
8. **Interior walls F2/F3** (`wall_white`, COL_)
   - F2: the studio wall u -0.46 from v 33.6 to 59.0, with closed doors `studio_a`, `studio_b`, `elev2`; and v 33.6 from
     u -10.06 to -0.46 (`ashlar` on its landing face).
   - F3: v 34.1 from u -10.06 to 0 is **open from u -8.9 to -2.5** (the weight room opening, EAP). Elevator `elev3` is
     in the u 0 wall. The rest of the weight room walls belong to fitness.
   - The corridors' north ends at v 59.0, full height to the ceiling.
9. **Inner skins on exterior walls** (stay ON `ui`)
   - F2 + F3 along `corner_ui` and `huntington_ui` (the whole Huntington strip to u 42.2): glazing 5.0..14.0
     (`K.glazing`, module 1.5, transoms at 9.1 and 9.5) with a `wall_white` spandrel 9.1..9.5.
   - F1 inside atrium_f1 along `huntington_ui` (u 4.03..4.6 and 8.3..10.6) and along the sign wall: `ashlar` 0.15..4.6.
   - Sign wall (`sign_ui` beyond `sign_glass`) inner face: `ashlar` 0.15..14.0.
   - Wing face beside the landing (`wing_ui`, v 28.77..33.6 on F2, v 28.77..34.1 on F3): `ashlar`.
10. **Skylight** (void `skylight`): sloped `glass` panes 14.6 → 16.7 rising toward +v, `steel_dark` mullions every
    1.8 m, `wall_white` upstands from 14.0.
11. **Columns** `columns_round`: `wall_white` cylinders r 0.26 from f1 to 14.0, 16 segments, COL_.
12. **Closed doors** (`inner_doors` with open=false, except `court3`/`court2`, which belong to gym): a leaf as wide as
    the door record (`wall_white` leaf + `steel_dark` frame, 2.4 high above the level), flush in its wall. COL_
    continues across.

## Not in scope
Stairs, the ashlar wall beside `f2f3`, and all guards (stairs); gym, track, court doors and the gym west wall above f2
(gym); the weight room interior, furniture and machines (fitness).

## Budget
<= 35k tris.

## Acceptance
- Topdown at cut 3.0 / 8.0 (`--floor=5`) / 12.0 (`--floor=9.5`) matches the plan.json outlines within 0.1 m.
- Walk test (all zones):
  - main in-point → atrium → gate line → lounge → stair_foot;
  - Forsyth in-point → atrium;
  - F2 and F3 floors walkable everywhere except the holes;
  - no falling through gaps between WALK_ rects;
  - no wall blocks the route.
- Exterior shot of the main entrance: the reveal gap is closed.
- Compare px2: game camera `"-116.17,4.87,-46.69,206.5,0,90"` vs
  `pano.py view research/raw/interiors/marino-center/yv360/Marino-360-512px2.jpg out.png 0 0 90 960 540`
  → `research/raw/interiors/marino-center/compare-shell-px2.png` (raw only).
- No grass visible inside, and no z-fighting with the exterior.

## Lead addenda (r1, from other zones)
- Fitness hangs the red banner 0.20 m inside `sign_ui` near the `sign_glass` end, so keep the ashlar skin there <= 0.15 thick.
- Fitness builds the weight room's u 0 wall at u -0.2..0. Put the `elev3` leaf flush on its corridor face (u 0).
- Stairs builds the solid ashlar mass between `f2f3` and `f1f2` (v 30.3..31.6, u -7.76..-0.2, f2..f3+1.1). Your F3 hole
  is the `f2f3` rect only; the F3 slab covers v 30.3..31.6 on top of that mass.
