> **LEAD NOTICE (2026-12-19, BCDC plans):** `stairs.west_straight`, `rooms.west_stair` and `stairs.helix` are UNCHANGED.
> The BCDC Level One/Two plans confirm a wide straight stair rising W from the atrium (between back-of-house rooms and the
> auditorium) to the W end of L2. Its N side now faces the closed `rooms.service` (not a walkable hall). BCDC's helix is a
> 2013 schematic ~10 m east of the as-built one: keep ours.

# circulation notes (specialist)

## READY FOR REVIEW (r2, 2026-12-19) — fixes for review-circulation.md r1
1. **Flight 1 flare + closed outer side.** The first tread keeps the plan's line, now 3.10 m long from its inner end
   (35.51, 8.89) toward the S/E (outer end (37.99, 10.74); the plan's drawn tread is 1.41 m). The outer edge tapers on a
   Bezier to the helix band at the 45° merge (width ~2.9 m at mid-run). This puts the outer edge up to ~1 m outside
   the dotted S edge of the teardrop in its middle third, which is unavoidable with a >= 3 m first tread.
   - Outer side closed: the outer band now goes down to the floor wherever the structure line is <= 2.5 m. Between 2.5
     and 4.0 m it sweeps up smoothly (smoothstep) to the normal 0.85 m band. The outer COL_ there runs from -0.1.
   - STAIR_ = **3 parallel lanes** × 23 segments (70 boxes). Each lane follows its own line across the fanned treads, so
     the ramp stays on the treads across the full 3 m width.
   - Re-shot: `compare-vc-helix-foot.png` (broad foot + deep white sweep, like the photo), `s_tip.png`, `s_side.png`,
     `c_down.png` / `compare-vc-helix-down.png`.
2. **West stair top.** STAIR_ now runs from u 19.20 (floor 0.05) to u 8.55 (L2 5.85) = from half a going before the
   first riser to half a tread past the last riser. The landing WALK_ runs u 6.5..8.55. Feet ride on the nosing line,
   at most one riser above the last tread. The joint with atrium's L2 strip (ends at u 8.66) is now 0.06.
   Walk test: max step 0.134 up and down, no drop.
3. **S side wall:** I do not build it (shell). I keep the steel handrail on brackets (v 7.52) and COL_ v 7.58..7.72.
   N closure + W-end closure kept.

**Walk test r2** (full 4-zone scratch build `.agent/isec-circulation/full/isec.blend`, 0.2 m steps):
- Helix floor -> flight 1 -> L2 landing -> bridge -> L2 plate and back: max step 0.112, no drop, no hit. The furniture
  set is now clear.
- Flight 1 along the 15 % and 85 % lines of its width, up and down: max step 0.161 / 0.116, no drop.
- Cross-width profile (20..80 %): no jump > 0.13 per 5 cm, except 0.133 at the landing joint.
- Stop COL_ blocks the start of flight 2.
- Sideways off flight 1: blocked.
- West stair up and down: max step 0.134, no drop, no hit.
- West stair sideways N: blocked.
- Ground walk at v 12.86 now meets the closed outer side of flight 1 at u ~33.3. This is expected: the low part is closed.

Counts r2: 8.9k visible tris, 6 materials; COL_ 86, WALK_ 11, STAIR_ 70. Full scratch GLB 2.07 MB, 54.3k tris, 19 materials.

## r1 (superseded where r2 says so)

### Requests / questions to the lead (and via the lead to atrium / shell / furniture)
1. **Atrium – helix landing gaps.** My landing bridges (L2..L6) all lie on ONE plan ray from the helix centre
   (28.904, 12.859) at plan angle **133.8°** (atan2(v-vc, u-uc); unit (-0.692, +0.722)) = the nearest point of
   `void.edge_default` (26.18, 15.69), r 3.93. Bridge = rectangle 1.80 m wide centred on that ray, r 2.53 .. 4.83 from the
   centre, top = level - 0.03 (so where it runs under your plate it is hidden inside the slab, no z-fight). Current
   atrium build (`helix_gap()` = nearest edge vertex) already puts the rail gap on this ray at every level (checked: no
   atrium rail within 0.84 m of the bridge axis at L2..L6). Please keep it so (if you change the sinuous offsets, the gap
   should stay centred on this ray, width >= 1.8). No plate cut needed.
2. **Atrium – L2 room front at the bridge end.** Standing on the L2 bridge you walk straight into a white room box
   (room front ~3 m behind the edge, slightly right of the bridge axis): shot `.agent/isec-circulation/s_land.png`.
   Walkable to the left, but please keep ~2 m clear in front of the bridge (shift `ROOMS['L2'][0]` a bit) if cheap.
3. **Furniture – helix foot.** `COL_F_cafe_set_0` sits ~2 m NE of the first tread (walk test hit at (37.69, 8.14));
   the first tread is the plan's at (35.51, 8.89)-(36.64, 9.73), walking direction (-0.60, +0.80). Please keep 1.5 m clear
   in front of it (your brief) - currently OK at 1.5 m, tight at 2 m.
4. **Shell – west stair S side.** I assume your board-formed wall (or another solid wall) closes the stair's S side along
   v 7.6 for u 8.1..18.9 up to L2 (shot `s_ws.png`: it does). I add only a steel handrail on brackets (v 7.52) and COL_
   at v 7.58..7.72. I also close the N side (v 3.45..3.60, `wall_dark` under a white stringer) and the W end under the
   top landing (u 8.15..8.25): if shell already has walls there, tell me and I drop mine.
6. **Atrium – L2 WALK_ over the west stair well.** In the current atrium build `WALK_A_L2_0_29/30` (walk_fill u-strips,
   step 0.8) reach into the well up to u ≈ 8.8 at 5.85, i.e. over my top treads: going DOWN the west stair the player
   drops 0.29 m at u 8.8 (walk test). Please clip the L2 WALK_ at u <= 8.1 along the well (e.g. a strip boundary exactly at
   `wu0`, or walk_fill the plate part u < 8.1 separately). My own top-landing WALK_ (u 6.5..8.4) already covers the joint.
5. **Helix eye radius.** Plan gives r_eye 1.04 (used). The top-down photos (062525, 120224_008, 120225_006) show an eye
   with 3-4 Bloom chairs + poufs, i.e. ~2.6-3 m across (r ≈ 1.3-1.5). I keep the plan value; say if you prefer 1.3.

### Decisions
- **Rotation sense: CLOCKWISE ascending seen from above** (plan angle increases going up). Evidence: `052821_RW`
  (a man walking DOWN toward the camera has the eye on his LEFT -> ascending, the eye is on the right); the plan's first
  treads (walking direction (-0.59, +0.81), loop centre on the walker's right); `ISEC_Atrium` (flight 1 rises away W/SW
  from its NE foot; the next turn sweeps S -> N on the far side). The plan's dotted N line ("tail") curving N -> W into the
  loop cannot be the inner edge of a CW stair; I read it as the projection of the upper turn's stringer and only keep
  flight 1 inside the teardrop (inner edge between the tail and the S edge, outer edge along the teardrop's S edge).
- **Flight 1** (floor 0.05 -> L2 5.85, 36 risers 0.161, going 0.28 on the walkline, walkline 9.80 m): a fanned flight from
  the plan's first tread (1.41 m at the tip, ~1.8 m at mid-run) on two Bezier edges that merge tangentially into the circle
  at 45°, then winders on the circle (r_eye 1.04 .. r_outer 2.71, centre per plan) to the landing at 111.8°.
- **Landings** 111.8° .. 169.8° at every level (58°), bridge ray 133.8° (see request 1). **Flights 2..5** = 302° each:
  L2->L3 28 risers 0.164, L3->L4 / L4->L5 / L5->L6 27 risers 0.163. Headroom under every turn >= 3.5 m.
- Visual section (photos 080924, 052821, 120224_008): deep white outer band (0.85 below the structure line, 0.12 thick),
  white inner band round the eye (0.55, 0.10), ruled white soffit between the band bottoms, white treads + risers with a
  dark_metal nosing strip each (the photos' dark anti-slip lines), frameless glass balustrade on BOTH edges (the photos show
  glass above the outer white band too, not a solid 1.1 m band) with a steel handrail; glass/handrail open at the bridges.
  40 segments per turn.
- **West straight stair**: 36 risers 0.1611, 35 treads 0.30 (u 18.9 -> 8.4) + top step 8.4..8.1 at L2; treads = one
  linked mesh (terrazzo top, white riser) x 35. N side: wall_dark closure + white stringer + glass + steel handrail;
  S side: steel handrail on brackets; W end closure under the landing. STAIR_ box u 8.25..19.05 (offset half a going so
  the ramp passes through the middle of every tread; 0.05 at the foot, 5.85 at the top) - brief said 8.1..18.9.

### Helpers
- STAIR_: 23 chained segments (<= 0.45 m on the walkline, width = clear tread width, 0.12 m extrapolated overlap at both
  ends) + 1 for the west stair. WALK_: L2 landing (7 chord boxes) + bridge (1, r 2.31..4.83, overlaps atrium's L2 WALK_ at
  5.85) + west top landing (u 6.5..8.4, 2 strips). COL_: both balustrades of flight 1 (2 x 30 segments, y line-0.3 ..
  line+1.12), L2 landing eye side + outer side outside the bridge, bridge sides (L2), **stop across the start of flight 2
  (5.85..7.0)**, west stair N/S sides (6 pieces each, floor .. line+1.12) + W end.

### Counts
Zone alone: **8.9k visible tris** (budget 25k), 6 materials used (white, glass, steel, dark_metal, floor, wall_dark),
~45 visual objects (35 linked treads), COL_ 86, WALK_ 10, STAIR_ 24. Full scratch GLB (all 4 zones): 2.25 MB, 58.2k tris, 19 materials.

### Walk test (`.agent/isec-circulation/walktest.py` = Python port of glb.js helper reading + engine heightAt / collider
y-test + player step rules, 0.2 m steps; run on the full scratch .blend)
| path | result |
|---|---|
| ground 2 m before the helix tip -> flight 1 -> L2 landing -> bridge -> atrium L2 plate | end y 5.85; max step up 0.111 / 0.2 m (< 0.55), no drop, no collider hit on the stair (only furniture COL 2 m before the tip, request 3) |
| reverse (L2 plate -> bridge -> landing -> flight 1 -> floor) | end y 0.05; max step down 0.111 (< 0.25 snap), no drop |
| flight 1 profile across the width (5 lines at 20..80 % of the tread, 5 cm steps) | no jump > 0.13 except 0.16 at the inner 20 % line at the landing (fine) |
| L2 landing toward flight 2 | blocked by `COL_VC_helix_stop` (cannot climb past L2) |
| flight 1 sideways to the outer edge | blocked by `COL_VC_helix_O_*` |
| atrium floor (u 21) -> west stair -> top landing -> L2 plate (u 5) | end y 5.85, max step 0.29 (atrium WALK_ over the well, request 6; 0.19 with my helpers alone), no hit |
| reverse | end y 0.05; one 0.29 m drop at u 8.8 caused by request 6 (0.19 max step with my helpers alone) |
| west stair sideways N | blocked by `COL_VC_ws_N_*` |
| ground walk across the helix (v 12.86, u 24 -> 33.5, under the eye/flight 2) | no hit, stays at 0.05 |

### Shots (`.agent/isec-circulation/`, scratch game built with all 4 zones from `full/isec.glb`, no shared file written)
`s_foot.png` (cafe -> helix foot), `s_side.png` (from the lab side, u 30 v 4, looking +v up), `s_tip.png` (flight 1 from
the S), `s_ws.png` (west stair from the atrium), `s_plate.png` (L2 plate -> bridge -> helix), `s_land.png` (on the bridge),
`s_down.png` / `c_down.png` (straight down the helix), `td_helix.png`, `td_levels.png` (sections at L2 / L3 / L6).

### Compares (reference only, under research/raw/interiors/isec/)
- `compare-vc-helix-down.png` (062525 vs (28.9, 12.86), y 25.5, pitch -89): concentric white turns with the glass +
  steel rail lines and the dark nosing strips read like the photo; the eye is smaller than in the photo (request 5).
- `compare-vc-helix-foot.png` (ISEC_Atrium vs u 40 v 13, yaw 40, pitch 8): spiral position, white bands and flight 1
  rising away to the W/SW match; photo's flight 1 looks wider at its foot and its outer stringer sweeps down to the floor
  as one deep white surface (ours is open under the soffit, 0.85 m band); flat colours make the treads hard to read.

### Known gaps
- Helix flights 2..5 are visual only (by design); upper landings are bridges only (no balcony doors / elevator).
- Flight 1 is ~1.4-1.8 m wide, not the full 4-5 m "flare" of the dotted teardrop (see Decisions).
- No mid-landing on the west stair (36 risers in one run, as in the plan note/photo).
