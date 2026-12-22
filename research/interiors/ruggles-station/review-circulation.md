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

## Round r2 (2026-12-21, lead): ACCEPT

The zone is frozen again. Check build: lead two-pass 4-zone scratch `.agent/ruggles-lead/r2`, then the shared export.
- 48,033 tris, 20 materials, GLB 2.77 MB.
- Walk test on the exported .blend: shell 25/25, below 13/13, fitout 28/28, circulation 46/46 (112/112).

Rulings:
- **Bus flights:** S_BUSA, ESC135 and S_BUSB at 90° to the vault are accepted.
- **ESC135 and S_BUSB heads** are 8.9 m and 4.1 m from GTFS. Accepted: platform A's extent, lane A's bus-level columns (17, 54) and (36, 72.4), and the Z3 girder force them. If lane A moves those columns, `place()` re-solves.
- **Door anchors applied** in georef.py and ruggles-station.js:
  - out points as proposed;
  - **bus_a in faces SE down the bridge** (NW is lane A's V 48 glass 1 m away, and SW is a display board);
  - **bus_b in faces NW up the vault**.
- **Q-r2-C (Columbus):** stays straight, per the July 2021 photo. Same status as Q-r2-A (Forsyth) and Q-r2-B (CR): with the user. The `VC_COLUMBUS=side` variant stays off.
- **Stale shell routes:** taken by shell-r2.
