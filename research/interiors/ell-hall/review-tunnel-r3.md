# Ell Hall r3 zone TUNNEL: lead review (2026-12-22)

**Verdict: ACCEPT.** The remaining fixes are in `r3-integration.md`: I-8 (carpet tone), I-10 (collider bases),
I-11 (materials merge) and I-12 (runtime doors).

## Checks
- **Full scratch build** with all 7 zones (`.agent/ell-hall-lead/r3tg/`):
  - 24.5k visible tris, 1310 KiB GLB, 24 materials.
- **Walk test** (`.agent/ell-r3-tg/walktest_tg.py`):

  | build | result |
  |---|---|
  | lobby, foyer, fixtures, tunnel, ground, stairs (no corridors) | **24 / 24** |
  | full build (+ r2 corridors) | **18 / 24** |

  - The 6 routes that fail in the full build all cross Ell u ≈ 4–11 / 35–42 at v 13–15.6. The r2 foyer-level corridor
    walls there (`COL_CORRIDORS_{W,E}_wall{N,S}`, `_end`) have colliders that start at y 0, so they cut the junction and the
    Ground corridor at 0.15.
  - This is not a tunnel defect; the fix is I-10.
  - The foyer side-wall colliders (`COL_FOYER_side*`, from y 0 at u 11.1 / 35.34) narrow the Ground corridor in the same
    way. I-10 covers them too.
- **Compares** U22–U26 (`research/raw/interiors/ell-hall/compare-tunnel-U2*.png`). These match:
  - the corridor proportion;
  - the store-glass rhythm with the shallow display;
  - the soffit and red-beam alternation;
  - the west-wall sequence (radiators, windows, EXIT, "EL →" panel, "Ell Hall" door with mirrored transom letters);
  - the "← CSC" panel, stanchion and keypad door;
  - the red end wall with the oak door.

  The carpet reads almost black. That is a material value, fixed in I-8.

## Rulings on the specialist's items
1. **Materials:** merged in I-11 (≤ 20).
2. **`tunnel_carpet` → #615a52: accepted.** Re-check the lobby entrance mat and the stair treads, which use the same key, in
   the integration compares.
3. **Runtime doors:** a continuous west-wall collider is correct (the doors are teleports). I-12 registers R3-D1 and R3-D2.
4. **V_PORTAL from plan.json: correct.** It stays 66 until the Curry lead confirms (r3-brief §5, request #42).
5. **Lane A:** the windows look onto blank brick until #38 / #39 / #42 are done. No lane B action.
6. **Store glass to v 110.67 (not 105.45): ACCEPTED.**
   - U23 shows the glass running to the cross corridor.
   - The Ell directory lists the Bookstore on Ell's Ground Floor, so the store reaching into Ell is consistent.
   - r3-brief §3.1 is updated.

## Files accepted
- `assets/blender/interiors/ell-hall/zone_tunnel.py`
- `research/interiors/ell-hall/tunnel-r3-notes.md`
- the compares, which stay in `research/raw`
