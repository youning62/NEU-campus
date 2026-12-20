# ACCEPTED by the EXP lead (2026-12-19, after fix 1) — see review-shell.md
# EXP shell zone — notes

**READY FOR REVIEW** (r2 plan, 2026-12-19; fix list of `review-shell.md` applied)

### Fix 1 (review-shell.md): done
Gold slats now also cover the open part of `f2_corridor` from u = spiral_lounge west edge (12) to its east end (34),
merged with the ideation / spiral lounge / east lounge runs (same 0.3 m pitch, 8.8..8.92, cut on the 1.2 m band round
the spiral oval and the cores) -> one continuous field up to the white band. Black deck + LED lines stay only west of
u 11.5 in the corridor and over f2_walk_w. Scratch re-export: **22.5k tris** (was 19.7k; budget 35k), 1.23 MB,
1233 objects. Ceiling plan check: `.agent/exp-shell/top3.png` / `top3c.png` (topdown cut 9.0, floor 8.9).

## LEAD NOTICE (r2, 00:35) — geometry moved to the official BPDA PNF 2019 plans
plan.json was re-fitted to the official Level 1/2 plans (rms 0.53 m / 0.44 m). `zone-shell.md` and `zone-common.md` are
rewritten — re-read them before continuing. Key changes:
- Doors: `main` in the blue-glass notch (glass u -2.6, v 3.3; in-point world (131.56, 327.97)), `east` at the EN notch
  (u 44.1, v 21.3; in (156.30, 288.86)), `west` on the W face (u -24.0, v 21.6; in (108.13, 327.52)). Old `columbus`/
  `isec`/`busway` ids are gone.
- Ground: `vest_main`, `lobby` = narrow double-height stair hall u -5.4..0.54 / v 6..19.1, `robotics` high bay u 0.5..42
  v 0..12.6 (whole Columbus face east of the entrance), `labs_s` (not public), `corr_main` E-W v 19.1..23.5,
  `elev_hall`, `makerspace_g`, `restrooms_g`.
- Front stair: rect u -2.1..0.3, v 9.6..19.1, 0 -> 5.0, landing v 13.75..14.95. Spiral unchanged (center u 20.74, v 27.45).
- Elevators: `elev_s` (core u -20..-13.2, v 9.7..16.3) and `elev_n` (core u -13.2..-6.3, v 23.5..27.2).
- F2: `f2_walk_w`, `f2_corridor`, `ideation`, `seminar_f2`, `spiral_lounge`, `east_lounge`, `cafe`, `makerspace`.
- Removed ids: `f2_commons`, `link_n`, `corr_isec`, `corr_bus`, `elev_g`, `security_desk`.
Always read coordinates from plan.json via G (never hard-code).

## Requests / questions to the EXP lead (newest first)
**LEAD ANSWERS to #1-7 (01:10):** 1 confirmed: keep your clip (one pair inside Gi, vestibule + closing wall); plan.json
stays (the in-point reaches the door). 2 OK (commons puts 2 chairs at (-4.55, 4.6), not at the old anchor). 3 keep the wall on
u 28.3: PNF L2 shows the shaft + egress-stair block starting exactly there (u 28.3..~37.5, v 12.6..18), so the wall is that
block's west face — correct. 4 OK. 5 OK. 6 OK (good catch on the ring loops). 7 OK.

1. **East door group does not fit the plan.** `door('east')` (door_line (43.93, 21.31), t (-0.196, -0.981), opening 3.3)
   runs along the NE-face line; its +v half (v 21.3..22.9) lies OUTSIDE the building (inside the exterior EN notch, past
   the F line at v ~22.5). I clip the group to the part inside the raw Gi ring: s 0.08..1.65 from door_line = v 19.7..21.3,
   1.57 m wide = ONE pair of leaves (brief: 2 pairs). The 2.6 m vestibule follows that span (inner end u ~41.2) and a
   short white wall from its north inner corner to the corr_main NE corner (41.42, 23.5) closes the notch. The east
   in-point (40.94, 21.9) is then ~0.85 m north of the vestibule axis (still reaches the door; walk test OK).
   -> Please confirm, or move the door/opening in plan.json (e.g. centre v ~20.4, opening 1.8-2.0).
2. **f2_walk_w south end.** The rect starts at v 3.6 but `lounge_f2_south` (-4.6, 2.0) sits between Gi and Ui. I extend
   the F2 floor (terrazzo top layer on the Ui outline) and `WALK_S_f2_walk_w` down to Ui + 0.15 (v ~2.3), with the Ui
   skin and the west wall reaching Ui. OK?
3. **Ideation east edge.** plan.json ends `ideation` at u 28.3 and nothing public covers u 28.3..~31 (v 12.6..19.1),
   while PNF L2 seems to continue the yellow public area to the shaft/stair block (u ~30.6). I put a white wall on u 28.3
   (exactly the plan). Extend if you agree.
4. **Bridge door.** Brief: "u 35..40.6, v 40..44.5 (PNF L2 bump)". The bump is outside Ui/Fin (u > ~40), so the closed
   glass double door + "To ISEC ->" sign sit ON the Ui skin for v 40.5..44.0 (nothing outside the curtain wall).
5. **F2 void edge on v 19.1** (corridor side): I guard u -3.7..-2.1 and the 0.24 m stub u 0.3..0.54 (stair top between
   is the stairs zone's). The u -3.7 guard runs from Ui to v 19.1.
6. FYI the F2 slab: white structure 4.6..4.96 on the cleaned Gi ring + terrazzo top 4.96..5.0 on the cleaned Ui ring
   (only the top layer crosses the Gi->Ui strip, above the exterior soffit at 4.94, so nothing hangs below the soffit
   outside the ground glass). Both cut along robotics (v 12.6) + lobby_void; holes for both cores. The offset rings have
   small self-intersection loops at the EN notch and the Columbus notch: removed in my copy (`_clean_ring`).
7. Brief r1 asked for room-number plates; to stay in budget the plates are dark plates with a light bar (no digits).

## Status (r2)
Built `assets/blender/interiors/exp/zone_shell.py` against plan.json r2 (every position from G; no coordinate lists).
Zone alone: 1228 objects, **19.7k visible tris** (budget 35k), 15 materials of the shared palette, 1.08 MB scratch GLB;
86 COL_, 54 WALK_. Full run (all 4 zones): 75.2k tris, 20 materials, 2.74 MB shared GLB.

What is in it
- Ground: terrazzo floors (vest_main, lobby, corr_main, elev_hall) + grey band in the corridor; WALK_ split around the
  front-stair footprint. Door groups on Gi: main (2 pairs, 5.3 m), west (1 pair), east (1 pair, clipped: request 1);
  dark frames, glass leaves, transom to 4.6, no COL_ across. vest_main: ceiling 3.2, mat, inner glass screen on v 6.0 with
  an open pair of leaves. East/west: 2.6 m vestibules (glass sides; east north side opaque), ceiling 3.2, header to 4.6.
  Inner glazing on Gi (notch, east end, W face incl. elev_hall) 0..4.94, transom 3.1, ledge 4.6..5.0, COL_.
- Walls: stair hall west (EXP letters h 1.0 at sign_exp_lobby, facing +u) and east behind the stair (0..9.1, void side);
  corr_main south: dark wall with 3 doors | stair-hall opening | labs_s glass fronts 0..3.0 (4 glass doors) + white above |
  dark wall + door; north: white with 2 restroom doors, elev_n core, makerspace_g double doors at u 1 / 11 / 18, 3 NE lab
  doors; elev_hall: south wall + door, dark east wall around elev_s, directory panel. Closed doors: dark leaf recessed 0.1,
  dark frame, pull, plate. Cheap labs_s interior behind the glass (floor, ceiling 3.0, partitions, benches).
- Ceilings: ceiling_dark 4.5..4.6 over corr_main / elev_hall / stair-hall strip, white 3.2 over the vestibules; wavy LED
  lines (photo 034) in the corridor, straight ones elsewhere; hanging signs "<- Ruggles · Busway / ISEC ->" at the stair
  hall, "ISEC ^" and "Ruggles · Busway ^" in the corridor.
- Stair hall double height: fascia inside Gi 4.6..5.0 + cap to Ui 4.97..5.04 over the notch, Ui skin 5.04..9.1 (transom
  7.0) from u -5.4 to 0.54, white top ceiling 9.1 with 4 downlights, glass guards on u -3.7 (Ui..19.1) and v 19.1
  (-3.7..-2.1, 0.3..0.54).
- Cores elev_s / elev_n: wall_dark 0..9.1, steel door pairs on the door_face side at G and F2, frame, indicator, call
  plate; COL_ at both levels.
- Columns: [-5.08, 5.06] and the 4 at v 19.13 are in public rooms on both floors -> one shaft 0..9.1 (16 sides) + COL_ per
  floor; the 3 others are in closed rooms (skipped).
- F2: slab (see request 6), WALK_ over f2_walk_w (to Ui, request 2), f2_corridor (split round elev_n), ideation,
  spiral_lounge, east_lounge (1 m scan slices of its polygon). Walls: walk_w west, corridor south/west/north (doors),
  ideation west/east, lounge south (v 19.1), spiral lounge north, east-lounge west (4 classroom doors); seminar_f2 glass
  fronts + cheap rooms (ceiling 8.0, tables, TVs, doors); makerspace glass on v 24.3 + u 12 with a concrete floor, white
  back walls, tool wall, LED; east-lounge Ui skin (NE face + corner, transom 7.7) with the closed ISEC bridge door +
  "To ISEC ->" sign (request 4).
- F2 ceiling: ceiling_dark backing 9.1..9.2 on the Ui outline (holes: spiral oval, cores); white band 1.2 m round the oval
  8.8..9.1 with 4 LED arcs; gold slats 0.04 x 0.12 at 0.3 m pitch (8.8..8.92) over ideation + spiral_lounge +
  east_lounge (191 slats); LED lines over the corridor and walk_w.

Walk test (`.agent/exp-shell/walktest.py`, engine copy of heightAt/resolve/player on the full `.blend`): **26 / 26 OK**
- main in -> stair foot -> corr -> east in; east in -> west in; west in -> elev hall -> main in; each in-point -> through its
  door group (no snag); stair hall -> front stair -> F2 corridor (0 -> 5.0); F2 corridor W end -> E end; F2 -> east lounge
  -> bridge door; east lounge north end (v 58); ideation -> spiral lounge; corridor -> f2_walk_w south end (stops at the
  commons lounge, v 6.4); walk_w -> stair down -> stair hall.
- Blocked as wanted: walk_w guard (u stays -4.2, y 5), corridor guard v 19.1, ideation overlook (robotics COL), bridge
  door, elev_n core (G + F2), elev_s core, robotics glass from the stair hall, labs glass, makerspace_g doors, makerspace
  glass, seminar glass, W glazing.
- No trapped spots found; dead-end slivers beside the vestibules are < 0.7 m wide (not enterable).

Shots (`.agent/exp-shell/`, full build, 960x540, no new page errors): a.png (main in-point +v: stair hall, EXP, stair,
robotics glass), b1/b2 (F2 ideation yaw 38 / 218: slats, white band, overlook), c.png / c2.png (corr_main from the east
in-point / toward the east door), d.png (vest_main looking out), e.png (corridor + elev_n), eh.png (elevator hall + W
glazing), f2w.png (F2 corridor), ww.png (f2_walk_w over the void to the Ui skin), br.png (east lounge + bridge door).
Topdowns: top.png (3.0), top2.png (8.0 --floor=5).
Known gaps: no photo compare of the shell alone (the x760 compare is commons' pose; b1 is the shell part); the corridor
wall rhythm/doors are from PNF L1 by eye; room-number digits omitted.
