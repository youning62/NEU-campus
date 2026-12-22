# Ell Hall lobby r3: lead review (2026-12-22)

**Verdict: ACCEPT (r3 phase 1).** The remaining lobby work (passage openings, step narrowing, west screen, directory, fixtures
downlights, husky tone) goes into one integration pass: `r3-integration.md` items I-1 to I-7. It runs after stairs, tunnel
and ground are accepted, so only one specialist edits `zone_lobby.py` at a time.

## Checks run by the lead
- **Game build.** `node tools/build.mjs --out=.agent/ell-hall-lead/r3dist --only=ground,buildings,ell-hall,blackman-auditorium`,
  on the shared compacted GLB `assets/glb/interiors/ell-hall.glb` (675,308 B).
- **Walk test re-run** (`.agent/ell-r3/walk.mjs .agent/ell-hall-lead/r3dist`, `SHOT_SLOTS=1`; log
  `.agent/ell-hall-lead/walk_r3.txt`). No page errors.

  | route | result |
  |---|---|
  | N1, N2, N3 (each entrance → steps → landing → foyer) | pass. Heights 1.75 → 2.585, no drop |
  | into the slat wall | blocked (correct) |
  | into the office glass | blocked (correct) |
  | through the end-rail gap | reaches the landing |

- **compact() port.** Accepted.
  - Size: the r2 geometry goes from 758 KB to 383 KB; r3 is 659 KiB.
  - The helpers still work as colliders and walkables in the compacted GLB (walk test above).
- **Budget.** 13.4k visible tris and 18 of 20 materials: within the r3 limits.
- **Compares** (`research/raw/interiors/ell-tunnel/r3cmp_u15/u16/u10/husky.jpg`, not committed). These match:
  - the coffer layout with the 3 bowl pendants;
  - the BLACKMAN AUDITORIUM letters on the fascia;
  - the slat-wall triangle with its grilles, hose cabinet and annunciator;
  - the glass office with red chairs;
  - the floor colour and green-black border;
  - the mahogany front wall;
  - the step end rails;
  - the east screen.

  They do not match yet:
  - (a) the steps are full width; the real ones stop at the end rails (ruling 1);
  - (b) the side walls are closed; the real lobby has the E–W passage (I-1);
  - (c) the husky reads too light and flat orange-tan in the game (U13 is dark bronze with gold highlights) (I-6).

## Rulings on the specialist's points
1. **Steps not full width: ACCEPTED as a finding.**
   - The real steps run between the two end rails (u 18.73–27.71 ± 0.3; rails at 23.22 ± 4.49).
   - The floor continues past each step end into the E–W passage (U10: the step end with its rail; the passage runs east past
     the slat "column").
   - Narrowing the steps is done together with the passage openings (I-2), not before, so the lobby never has a step end
     facing a closed wall.
2. **Lobby depth, ≈ 2 m deeper per U15: NOT ADOPTED for r3. Plan depth stays: door wall v 10.0, husky v 4.82.**
   - The U15 solve is ill-conditioned. Focal length was a free parameter (hfov 110.7°). 7 of the 9 points lie on one plane
     (the door wall), so depth and focal length trade off against each other. The other 2 points are the plinth corners, whose
     own position comes from the photo003 solve. The camera lands outside the front wall (v −1.7), but U15 shows the entrance
     mat in the foreground. The U16 solve did not converge.
   - The plan depth rests on:
     - the photo003 solve (Nikon D5, EXIF focal length 42 mm, i.e. a known focal length);
     - the 3 entrance doors from lane A, residual 0.01 m;
     - the Blackman block axis.
   - It stays until a better-conditioned test disagrees. That test is I-7, a verification task.
3. **The FIXTURES lobby downlights sit above the 5.40 tile ceiling: agreed.** The `FIXTURES_lobby_light_*` block is deleted
   in I-4. The lobby keeps its own 15 `LOBBY_downlight_*`. The FIXTURES EXIT signs (top 5.36) stay.
4. **plan.json: done.** `levels.lobby_tile_ceiling = 5.40` is recorded with its source. `lobby_ceiling` 6.4 stays as the
   structural top.
5. **Duplicate King Husky from lane A: still open** (requests #11, #40). It is not hidden from lane B; the coordinator chases
   lane A.

## Files accepted
- `assets/blender/interiors/ell-hall/zone_lobby.py`;
- `assets/blender/interiors/ell-hall/materials.py` (+ `cherry_slat`, `red_paint`, `tunnel_carpet`; `floor_marble` and
  `bronze` changed);
- `assets/blender/interiors/ell-hall.py` (compact() port);
- `assets/blender/interiors/ell-hall.blend`;
- `assets/glb/interiors/ell-hall.glb`;
- `src/world/interiors/_glb/ell-hall.glb.js`;
- `research/interiors/ell-hall/lobby-r3-notes.md`;
- this review;
- `research/interiors/ell-hall/plan.json` (lead).

The compares stay in `research/raw` (user photos).
