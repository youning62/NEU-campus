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
The two stairs between the lobby level (L2 1.75) and the Ground corridor (0.15), both game-compressed (option A, PENDING
Q1):
- **East = Stair 1.**
  - Layout: U-turn, 5 + 4 risers × 0.178 around a half landing at ≈ 1.04, treads 0.28.
  - Ground end ("B"): beside the elevator. The elevator is to the right when facing up the flight (U31). The silver
    "STAIR 1 · B" sign is there.
  - Lobby end: a stair hall entered through a black door with a teal frame off the elevator lobby (U8, U9). At "1" the flight
    up to floor 2 also shows; build it as 2–3 risers to a closed door.
  - Finishes: dark carpet treads, turquoise X-lattice balustrade, oak handrail, red walls with the big "TU Northeastern
    Tunnels" / "EL" stair graphics and EXIT (U8, U31, U32).
- **West stair.**
  - Layout: one straight flight of 9 × 0.178.
  - Ground end: black "B" sign at the tunnel junction (U20).
  - Lobby end: the **print gallery** (framed natural-history prints, track lights, black double doors held open, U18) opens
    into the lobby's west passage (U17, lobby zone).
  - Red wall with the "EL ↖ Ell Hall" graphic; exterior window at the top right (U19, U20).

## Geometry
- **Frame:** Ell plan; `G.pstair(name, u0, u1, v0, v1, y0, y1, up)` for each flight; `G.pwalk` for landings.
- **Positions: PENDING-USER** Q3 (west) and Q4 (east).
  - Until then, build both stairs as parametric functions `stair_east(u0, v0, orient)` and `stair_west(u0, v0, orient)` and
    test them in scratch at the r2 core sites (u 0.4–4.2 / 42.24–46.04 × v 10–18.5). Those sites are a test stand-in, not a
    position.
- **Ends:**
  - Each stair's Ground end must meet the ground zone corridor (v ≈ 12.5–16, PENDING width).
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
