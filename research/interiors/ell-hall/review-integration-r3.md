# Ell Hall r3 integration pass: lead review (2026-12-22)

**Verdict: ACCEPT.** I-1 to I-11 and I-13 are accepted. I also did I-12 and I-14 and fixed the one plan.json item that was
mine. One problem remains, and it is in lane A: the tunnel is blocked at the Blackman/Ell seam. Lane B now has a temporary
teleport across it, and the request is re-pinged as **#44**.

## Verification on the shared export (I-14)
- **Build.** `flock /tmp/neu-blender.lock python3 -I assets/blender/interiors/ell-hall.py` (full 7 zones, compact on).
  - 26,465 visible tris, **20 materials**.
  - GLB 1,419 KiB; `_glb/ell-hall.glb.js` 1,892 KiB.
  - `ell-hall.blend`, `assets/glb/interiors/ell-hall.glb` and `src/world/interiors/_glb/ell-hall.glb.js` were rewritten.
- **Blender walk tests on the shared blend.**
  - `walktest_r3_int.py`: **55/55**.
  - `.agent/ell-r3-tg/walktest_tg.py`: **24/24**. The I-10 blocker is gone.
- **In-game walk test** (`tools/walk_game_r3_int.mjs`), full lane-b/interiors game build with no `--only` stubs:
  **12/15**, no page errors.
  - **Blackman/Ell seam:** both end-to-end tunnel routes are blocked at world (81.58, 18.80) = Curry (4.36, 105.09). The
    segment tags (stack-traced `addSeg`) name:
    - `src/world/b/core/blackman-auditorium.js:155` `K.collide()`: the north edge, y 0–7.8;
    - `src/world/b/core/ell-hall.js:254` `vestibule()` ring: the south edge, y 0–19.5.
  - **Lobby:** route r2 N2 → foyer C is blocked by `src/world/b/core/husky-statue.js:62`, the duplicate husky's collider in
    the lobby (#11/#40). The specialist's build stubbed that module (13/15). Players can walk round it; the U10/U16 compares
    show two huskies.
  - **Control run:** with exactly those 5 lane A segments switched off, the build passes **15/15**.
- **Answer to the coordinator: yes, the block is in the lane-B-only build.**
  - Those lane A files are in lane-b/interiors' own tree, last changed by the 2026-12-18 import and the #-requests commit,
    with no newer lane A merge.
  - Lane B cannot remove engine colliders from `src/world/interiors/`; there is no API for it.
  - So: (1) `requests.md` #44 gives the exact segments and the gaps needed (Curry u 2.7–6.0, y 0–3.0, on both edges) and
    asks to remove the duplicate husky; (2) a **temporary seam teleport** is added in `ell-hall.js` (see I-12).
- **Compares** (photo left, game right) are in `research/raw/interiors/ell-tunnel/r3-final/compare-U{8,10,16,17,29,30,31}.jpg`.
  They are git-ignored; do not commit.
  - **U8:** from the passage, the "1" door now opens onto the Stair 1 hall (teal frame, lattice, EL wall). The open-ground
    gap is fixed.
  - **U10 / U16:** both side openings are visible beside the slat walls. The steps are narrowed to the rails. The husky
    tone is OK. Lane A's second husky is visible (#44 c).
  - **U17:** the west passage runs to the gallery doors, with black border bands and the painting on the left. The poppy
    painting is a stand-in (L).
  - **U29:** the red Men panel and lockers are in the photo's order. The carpet now reads dark grey, not black (I-8 OK).
  - **U30:** the teal elevator is on the left at the east end, with the fire doors beyond and FedEx on the right (I-9 OK).
  - **U31:** the half-landing graphics (TU / EL, "Northeastern Tunnels", EXIT) and the lattice.

## Rulings on the specialist's points
1. **MEN door and FedEx not moved: ACCEPTED.** My I-9 text was wrong: they are on the north wall in both the code and
   U30. The elevator, fire doors and locker C moved; the order in U30 is kept.
2. **1 cm step between lobby FL 1.76 and the passages at 1.75: ACCEPTED.** It snaps; it is not a fall.
3. **`zones.lobby.side_openings` in plan.json:** fixed by the lead. It now lists both openings (u 17.37 / 29.07, v 6.15–10.0,
   y 1.75–4.95, destinations) and has a new src.
4. **I-7: keep the door wall at v 10.0.** The U15 lens is not settled, and the coffer residual is noted. There is no
   geometry change in r3.
5. **I-5 `PASS_CEIL` 4.95 (L): ACCEPTED.**
6. **`research/interiors/ell-hall/tools/`: ACCEPTED** as committed test tools.
   - `solve_u15_r3_int.py` and the comments depend on `.agent/ell-r3/solve.py` (scratch). That is acceptable for a
     verification tool.

## I-12: runtime doors (`src/world/interiors/ell-hall.js`)
- I recomputed the specialist's poses with `georef.door_pose_c`: **identical**.
- Changes:
  - The `out` y is set to 0, the walk grade measured in-game (heightAt 0.00). The `in` y is 0.15 (tunnel floor). Both are
    clear of colliders (push 0).
  - **R3-D1** "Ell Hall" tunnel door: out (82.89, 0, 28.78, 2.063), in (86.02, 0.15, 27.10, 0.492).
  - **R3-D2** tunnel exit: out (91.18, 0, 44.24, 2.063), in (94.31, 0.15, 42.57, 0.492).
  - **Temporary seam door** (until #44 a/b): out (81.91, 0.15, 19.43, 3.634) is `door_pose_c(4.35, 104.4, 0.15, '-v')`;
    in (80.92, 0.15, 17.58, 0.492) is `door_pose_c(4.35, 106.5, 0.15, '+v')`. Radius 1.2. Both poses are walkable at 0.15
    and push 0.
  - The header comment now names the r3 scope.

## Files to commit
- `assets/blender/interiors/ell-hall/`:
  - `materials.py`, `zone_corridors.py`, `zone_fixtures.py`, `zone_foyer.py`, `zone_ground.py`, `zone_lobby.py`,
    `zone_stairs.py`, `zone_tunnel.py`;
  - `ell-hall.blend`.
- Export outputs: `assets/glb/interiors/ell-hall.glb`, `src/world/interiors/_glb/ell-hall.glb.js`.
- `src/world/interiors/ell-hall.js`.
- `research/interiors/ell-hall/`:
  - `plan.json`, `integration-r3-notes.md`, `review-integration-r3.md`;
  - `tools/` (4 files).
- `research/interiors/requests.md` (#44).
- **Not Ell's files:** `curry-student-center/l2_*.py` and `l2-notes.md` belong to the Curry lead.
- **Never commit:** `research/raw/**` and `.agent/**`.
