# Ell Hall r3 zone GROUND: lead review (2026-12-22)

**Verdict: ACCEPT, with one position change done in the integration pass (I-9, elevator group).** Walk test, compares and
budget: see `review-tunnel-r3.md`. The ground guards all pass. The full-build failures come from the r2 collider bases
(I-10), not from ground.

## Rulings
1. **Both stairs north of the corridor: ACCEPTED.** This is forced by the 1.6 m rise (stairs-r3-notes §2.1). Ground's openings
   and its ceiling cut-backs (`STAIR1_HALL`, `STAIRW_OPEN`) match the stairs zone's handover lines.
2. **Elevator side: SOUTH wall, moved east to face the Stair 1 foot.**
   - The two photos agree once the stair is placed:
     - U30, looking west: the elevator is on the left = south;
     - U31, at "B" looking up the east-rising lower flight: the elevator is on the right = south, directly beside the foot.
   - So the elevator goes on the south wall opposite the B opening (u ≈ 43.1–44.7). The south-wall U30 items (fire-door
     pair, MEN door, locker unit C) keep their measured spacing to the elevator (+3.2 m). FedEx stays on the north wall,
     west of the hall.
   - Tags stay L. Done in I-9.
3. **Store glass to v 110.67:** see the tunnel review (accepted).
4. **New local materials:** merged in I-11.
5. **Carpet:** I-8.
6. **South-side absolute positions ±2 m (L): ACCEPTED as tagged.**
   - The corrections to tunnel-research §3 are accepted: the restroom graphics are on the south side and Enabling
     Engineering on the north side.
   - plan.json values accepted (I-13): corridor axis (OSM), width 3.40 (M), ceiling 2.40.

## Files accepted
- `assets/blender/interiors/ell-hall/zone_ground.py`
- `research/interiors/ell-hall/ground-r3-notes.md`
