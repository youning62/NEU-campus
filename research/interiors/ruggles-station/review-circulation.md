# Review: Z2 circulation (VC_), lead

## Round 1 (2026-12-21): ACCEPT

**Verdict: ACCEPT.** The zone is frozen. Only the lead changes `zone_circulation.py` from now on.

### Checks (lead, scratch two-pass 4-zone build `.agent/ruggles-lead/r_all2`)
- Totals: 48,274 visible tris, 20 materials, 2.77 MB GLB. COL_ 382 / WALK_ 576 / STAIR_ 23.
- walktest.py, with no ignores:

| routes | passed |
|---|---|
| circulation | 36/36 |
| shell | 22/22 |
| below | 13/13 |
| fitout | 23/23 |

- The Forsyth compare matches the photo order (escalator SW, E851 in the middle, stair NE beyond the landing).

### Rulings on the specialist's open items
1. **OLN ceiling hole (lead change to frozen Z3).**
   - `zone_below.py` now opens `HOLES['OLN']` 1.0 m further NE, to U 38.44.
   - `zone_circulation.py` `Z3_HOLES['OLN']` matches it.
   - `circulation-geometry.json` now shows `hole_short_by_m 0.0`, and the shell well rect follows. This needs a two-pass build: pass 1 writes the json, pass 2 builds the shell from it.
   - This is recorded in review-below.md.
2. **S_FORSYTH 7.75 m off its GTFS node:** accepted (photo order, lead update 3).
3. **S_COLUMBUS 4.01 m off its GTFS node:** accepted. The runtime door anchor `columbus` moves to the flight foot (U 1.72, V 121.5 out / V 108.5 in), as suggested.
4. **S_BUSA straight:** accepted (Dec 2019 photo).
5. **Dark OL ceiling:** by design. Z3 ceilings use `grille` #2c2a2b, the dark tile/grille soffit of the pre-2025 platforms. Not a fault.

### Cross-zone route maintenance (lead)
After circulation's final layout and the fit-out fare line went in, 12 earlier routes were stale. Their waypoints walked through:
- S_OLS / S_OLN feet on the OL island;
- E849's shaft;
- the S_OLEXIT top tread;
- the old GTFS Forsyth stair line;
- the fit-out back rooms and fare fence.

No geometry was wrong. The lead re-pathed these routes, tagged `[lead re-path 12-21]`, in:
- `shell-routes.json` (4, plus 1 new paid-strip route);
- `below-routes.json` (3);
- `fitout-routes.json` (5).

### Residuals (not blocking)
- The Forsyth landing and parapets are simpler than the photo (no tile cladding on the stair-side parapet).
- The deck SE end at V 110.3 is entirely the head of the wide S_COLUMBUS stair, so a "guard" there walks down the stair. This is intended.
