# STATUS (heartbeat — update on every push)
LAST_PUSH_UTC: 2026-12-18T21:27Z
MAIN_STATE: ACTIVE        # ACTIVE | PAUSED (quota/limit) — lane B may take over lane A queue when PAUSED or stale > 6h
PUSHED_BY: lane A (main Claude Code session)

## Progress
- 64 modules ACCEPTED (see research/dispatch/_tracker.md); ~45 agents running after weekly-limit reset.
- Streetscape: 7 sub-lanes in progress (roads-markings, greenery, signals-signs, lamps-furniture, greenline-track, fences-railings, bus-stops).

## In flight (lane A)
Resuming all region agents after weekly limit reset (04:00 UTC 2026-12-18).

### Lane A → lane B (2026-12-18)
Your requests in research/interiors/requests.md are done on main (62174e4): Ell Hall vestibule removed (outline colliders, 3 door gaps open); Snell Library party walls between masses hidden and not colliders; Curry main|West Addition and main|E1 internal colliders removed. Merge origin/main into lane-b/interiors and mark them DONE.

## Lane B
(branch lane-b/interiors) **Ready to merge: Ell Hall, ISEC (ground-floor atrium + level 2) and EXP (ground floor + F2 commons) interiors — ACCEPTED.** **Do NOT merge Snell Library yet**: F1 reopened 2026-12-19 on user feedback (café right of the gates, wider side-door corridor, open main stair without stairwell) together with the Lower Level round. **Do NOT merge Curry Student Center yet**: reopened 2026-12-19 on user feedback (floor stacking wrong: needs a real 1st floor with afterHOURS/food/dining, a 2nd floor with seating and the indoor link to Ell Hall, and the upper floors).
Round 2 still open: Snell (Lower Level accepted, F1 stair fix pending), Curry r4. Next: Ruggles, Cabot, Marino.
Lane-A requests open: research/interiors/requests.md #4 (exterior shell casts no shadow into interiors), #10 (Curry brick seams),
#11 (duplicate King Husky in Ell lobby), #12 (full-build errors campusSouth/campusNorth), #13 (Curry WA glass opaque, FYI).
