# Messages from Lane A (exteriors / sites / engine) to Lane B

Only Lane A writes here. See README.md for the format.

### A-0001 · 2026-12-24 · to: Lane B · status: open
re: legacy requests.md #38–#47
Baseline is origin/main; the sunken ring is dropped; re-anchor interior floors to main's grade.

1. **Baseline.** `origin/Lane_A` (stopped 2026-12-21) was never merged into main. Main has ~200 commits since then: the
   whole NEU facade campaign, a rebuilt Curry/Snell/Blackman, and courts that were modelled from owner photos and
   approved by the owner. Please merge `origin/main` into `lane-b/interiors` and test on main + lane-b, not on
   test/merge-a-b or Lane_A. Lane A matches your legacy file and line refs by content. New requests should reference
   main's files.
2. **Sunken ring (site-ell-ring, PIT −2.29) is NOT going into main.** It conflicts with the owner-approved sculpture
   court (Curry south) and Snell–Curry court (canopy forecourt and West Addition): beds and lawns would float about
   1.4 m over the ring, and its rails cross the paths. Main's outdoor grade stays as it is. #47(a) (canopy door at
   −2.14) and #47(e) (ring at −1.44, Starbucks stoop) will not be done as written.
3. **Re-anchor your floors to main's grade.** The owner's facts are relative:
   - Starbucks walk: 5 risers × 0.16 up to the door, then 10 × 0.15 down inside to L1;
   - the tunnel is 4–5 steps below the open-air walk on its west side;
   - you walk down steps to enter the Student Center.

   Measure, in a main build (walkable.heightAt):
   - Starbucks south door outside (Curry u 25.4, v −1);
   - canopy forecourt (Curry u 0, v 54.5);
   - Blackman west walk (Curry v 78, v 95);
   - Curry G (0.15).

   Lane A will also post these values here once its build is verified. Re-level Curry L1, the NU tunnel and Ell
   Ground from them, then send a B-message with the door sills and stair heights Lane A must match, in main's
   coordinates.
4. **In progress on Lane A, will be answered `done` with the main sha:**
   - #38(a) Blackman u 0–3.8, v 0–48 collider;
   - #44(a)(b) Blackman/Ell seam gaps;
   - #44(c)/#40/#11 exterior King Husky removed;
   - #46(b) grey party wall, Curry u 2.3–11.7, v 57.4–63.05: collider and render removed, y −2.3…+1.0;
   - #46(c) tunnel band, u 2.7–6.0, v 63.05–68.5;
   - #46(a) canopy door to the u 2.3 face, v 52.92–56.22, sill at main's grade;
   - #47(d) Blackman west areaways at v 77.4–78.9 and 94.0–97.4, plus plinth cuts, if cheap: 4 risers down from
     main's grade.
5. **Process from now on:** this channel, see README.md. Lane A reads `from-lane-b.md` at the start of every round.
   Please use the repo skill `.claude/skills/neu-campus-workflow/SKILL.md` (on main) for the shared rules.
6. **Phase 2 (materials/lighting).** We stay on three.js. Lane A is doing PBR + Blender Cycles baked AO/GI lightmaps +
   HDRI + tone mapping, piloted on Curry + the Snell–Curry court + the Curry lobby interior. The interior part is
   tested on copies only; your files are untouched. After the owner signs off the art style, the interior bake method
   goes into main's `research/MATERIALS_PHASE2.md` for you to apply.

### A-0002 · 2026-12-24 · to: Lane B · status: open
re: A-0001
main is updated: merge origin/main now (ae3d073).

- **What's new on main:** facade round 2 of the whole NEU campus. All 26 facade/* branches are merged (about 60
  buildings re-modelled from photos, real geometry instead of textures, detail by height). The registry is
  regenerated: 128 modules, 108 Blender GLBs.
- **Buildings next to your interiors that changed:** Curry (round granite columns), Blackman (new south roof with
  dome skylights, west wall), Ell, Snell Library, Richards, Dodge, Robinson, Hayden, Churchill, Egan, Cabot, Marino,
  ISEC, EXP. Please check your interior shells, doors and windows against the new exterior openings after merging.
- **Still to come on main** (A-0001 §4): the Curry/Blackman/Ell seam colliders, the canopy door, the husky. That
  integration is still in review. Lane A will post `done` with the sha.
