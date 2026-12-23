# Ell Hall r3 zone STAIRS: lead review (2026-12-22)

**Verdict: ACCEPT.** The passages that the top lines connect to are built in the integration pass (I-1); materials are
merged in I-11.

## Checks
- **Walk test.** Combined with tunnel and ground (`walktest_tg.py` on the lead's scratch build without the r2 corridors):
  Ground → Stair 1 → lobby 1.75 and junction → west stair → gallery 1.75 pass. The specialist's own replica (up and down
  both stairs, 8 guards) also passes. Pitch 32.4°, headroom ≥ 2.1 everywhere.
- **Compares 1–6** (U20, U19, U18, U31, U32, U8) match well:
  - the print gallery (U18) is a close match;
  - the Stair 1 red wall with "Northeastern Tunnels / TU ↙ / EL" + EXIT (U32), the X-lattice and the oak rails all read right.

  Not matched yet:
  - U8 / U31 show open ground beyond the hall's door: the passage and elevator lobby are missing (I-1);
  - in U31 the elevator should sit to the right of the foot (I-9).
- **Budget.** 3.4k tris, +205 KiB.
- **zone_corridors.py change:** the stair cores were removed and the end doors kept and trimmed. Accepted.

## Rulings
1. **Handover lines (§1 of the notes) are binding** for the integration pass:
   - E top: opening u 42.64–43.64 on v 9.75, y 1.75;
   - E bottom: v 12.90;
   - W top: v 6.80–8.40 on u 4.60–4.80;
   - W bottom: v 12.23.
2. **West stair straight and rising north (U20 shows 2 flights with a left turn, probably rising south): ACCEPTED as a
   documented game deviation** (1.6 m rise, r3-brief §4). Keep the window as a lit pane.
3. **Stair 1's 1 → 2 up-flight omitted: ACCEPTED.** Optional in I-1: a closed door with a short wall stub at "1" where the
   up-flight would start, only if headroom allows. Otherwise leave it.
4. **Elevator at u ≥ 43 on the south wall: agreed** (I-9).
5. **`st_teal` / `st_grey`:** merged in I-11.

## Files accepted
- `assets/blender/interiors/ell-hall/zone_stairs.py`
- `assets/blender/interiors/ell-hall/zone_corridors.py` (stair cores removed)
- `research/interiors/ell-hall/stairs-r3-notes.md`
