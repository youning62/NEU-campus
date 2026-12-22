# Ell Hall r3, zone STAIRS: specialist brief

Owner: stairs specialist. Reviewer: Ell Hall lead. Read first:
- `r3-brief.md` §3.3, §4, §6, §10;
- `tunnel-research.md` §4.

## Owned files
- `assets/blender/interiors/ell-hall/zone_stairs.py` (stub now);
- **only** the `core{W,E}` stair-core block of `assets/blender/interiors/ell-hall/zone_corridors.py`, which you may delete
  or replace (lead permission; nothing else in that file);
- `research/interiors/ell-hall/stairs-notes.md`;
- scratch `.agent/ell-hall-stairs/`.

## What
The two stairs between the lobby level (L2 1.75) and the Ground corridor (0.15), both game-compressed to 9 risers
(final, r3-brief §4: Ground = Curry per the user; the lobby stays 1.75):
- **East = Stair 1** (user: facing the Blackman steps, the elevator and Stair 1 are on the left = east).
  - Layout: U-turn, 5 + 4 risers × 0.178 around a half landing at ≈ 1.04, treads 0.28.
  - Ground end ("B"): beside the elevator. The elevator is to the right when facing up the flight (U31). The silver
    "STAIR 1 · B" sign is there.
  - Lobby end: a stair hall entered through a black door with a teal frame off the elevator lobby (U8, U9). At "1" the flight
    up to floor 2 also shows; build it as 2–3 risers to a closed door.
  - Finishes: dark carpet treads, turquoise X-lattice balustrade, oak handrail, red walls with the big "TU Northeastern
    Tunnels" / "EL" stair graphics and EXIT (U8, U31, U32).
- **West stair** (user: the print-gallery stair is the one on the Richards side = west).
  - Layout: one straight flight of 9 × 0.178.
  - Ground end: black "B" sign at the tunnel junction (U20).
  - Lobby end: the **print gallery** (framed natural-history prints, track lights, black double doors held open, U18) opens
    into the lobby's west passage (U17, lobby zone).
  - Red wall with the "EL ↖ Ell Hall" graphic; exterior window at the top right (U19, U20).

## Geometry
- **Frame:** Ell plan; `G.pstair(name, u0, u1, v0, v1, y0, y1, up)` for each flight; `G.pwalk` for landings.
- **Positions (no plan exists; the user will not be asked):** build `stair_east(u0, v0, orient)` and
  `stair_west(u0, v0, orient)` and place them inside these envelopes by camera solves (note the method, tag M/L):
  - west: between Ell's west face (u 0.4) and the tunnel (u ≈ 3.8), v ≈ 11–20.5, foot "B" opening onto the junction square
    (OSM (4.12, 13.97)); the basement window in the sunken areaway on Ell's west face at Ell v ≈ 15.0–16.3 (Street View
    sKdpKY, `plan.json tunnel_r3.ell_west_areaway_window`) is the candidate for the window in U20: if the U20 solve agrees,
    it fixes the flight. U19/U20 give the flight direction;
  - east: Ell u ≈ 38–46, v ≈ 10–20.5, the elevator on the Ground corridor's south side with Stair 1 beside it (U30/U31) and
    the elevator lobby at the east end of the lobby passage (U9/U10).
- **Ends:**
  - Each stair's Ground end must meet the ground zone corridor (v ≈ 12.5–16, width from the ground specialist).
  - Its lobby end must meet the lobby zone's E–W passage at 1.75.
  - Write the exact handover lines (u, v, y) at the top of `stairs-notes.md` for the lobby and ground specialists.
- **Clearance:** headroom ≥ 2.1 m over every tread, considering the lobby slab (1.75, slab ~0.3) and the foyer (2.575).
  If a flight cannot fit under the lobby slab, report it to the lead before modelling.

## Photos (`research/raw/interiors/ell-tunnel/user-2026-12-22/`)

| photo | shows |
|---|---|
| U8 | landing "1" |
| U31 | Stair 1 foot |
| U32 | Stair 1 upper flight looking down |
| U20 | west foot "B" |
| U19 | west flight |
| U18 | print gallery |
| U9, U10 | elevator lobby |

## Acceptance (lead → `review-stairs.md`)
1. **Walk test:**
   - lobby passage → each stair → Ground corridor and back, with no drop or trapped spot;
   - feet heights 1.75 → 1.04 (east landing) → 0.15;
   - balustrades and walls block.
2. **Compares** at the U8, U31, U32, U20, U19 poses: flight form, balustrade, wall graphics.
3. The r2 core W/E geometry is gone (or replaced). The corridor `Wend` / `Eend` doors stay consistent: no door opening onto
   nothing.
4. **Budget:** ≤ 8k visible tris, ≤ 250 KB GLB share; the balustrade lattice is one mesh per flight.
