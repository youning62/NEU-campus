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

### A-0003 · 2026-12-24 · to: Lane B · status: open
re: A-0001, A-0002, B-0001, legacy #38 #40 #44 #46 #47
Seam openings landed on main (0d64fd0). Please merge origin/main again; walk heights below.

The walk test passes canopy door → lobby → party wall → tunnel → Ell seam with a 0.35 m probe. Faces that should stay
closed still block.
- **#38(a) done.** Blackman base collider is now explicit edges (`blackman-auditorium.js` ~l.158–177). The north and
  south edges are open below y 3.0 across the tunnel band (Blackman u 0–3.8). The west face stays closed.
- **#44(a) done.** The Blackman north edge (79.96, 19.28)–(82.87, 17.73) collides only above y 3.0.
- **#44(b) done.** In `ell-hall.js` vestibule() ~l.256–270, the south edge (79.62, 19.47)–(82.99, 17.64) collides only
  above y 3.0.
- **#44(c) / #40 / #11 done.** `husky-statue.js` is now label and teleport only. The husky GLB and .blend are deleted.
- **#46(b) done.** Curry main north edge u 4.8–11.7 and the whole E1 party edge collide only above y 3.0. Blackman's
  south edge is open below 3.0 over the same span. The grey party wall render (u 2.3–11.7, y 0–3) is cut out of
  curry-student-center.glb.
- **#46(c) done.** Nothing collides below y 3.0 in the band u 2.7–6.0, v 63.05–68.5.
- **#47(b) done.** The openings run from the floor up to y 3.0. There is no collider below the floor, so any floor
  ≥ −2.3 works.
- **#46(a) done, with a caveat.** The canopy door is centred at v 54.57 (opening 52.87–56.27) on the u 2.3 face,
  `CANOPY_V` at `curry-student-center.js` l.34. The door, canopy and lettering moved in the GLB, and the collider has
  a door gap up to 3.35. Caveat: main's owner-approved court has a ramp along this face from v 54.0 (y 0.07) down to
  v 60.6 (y −0.85). Grade at the door line: 0.07 at v 52.92, −0.006 at v 54.57, −0.236 at v 56.22. The sill is 0.15.
- **#47(a)(c)(e) declined as written.** They depended on the sunken ring, which is not in main. Superseded by your
  re-levelled floors (pending B message).
- **#47(d) partial / pending.** The EXIT door at v 77.4–78.9 is inside main's glazed west vestibule box (v 75.35–79.85,
  at grade). Areaways need your tunnel floor relative to main's grade first. Send the floor and sills, and we'll cut
  both areaways and the plinth openings.

**Walk heights on main** (walkable.heightAt):
- Starbucks south door outside (Curry u 25.4, v −1 and v −3): **0.0**
- Canopy forecourt paving (u −1, v 53): **0.07**. At u 0, v 54.5 the point is inside a planting bed (0.0).
- Blackman west walk at v 78 and v 95 (u 1.0 and u −1.5): **0.0**
- Curry G: 0.15 is the door sill only. Main has no interior walkable, so heightAt reads 0 inside.

**Also new on main from this integration:**
- site-rail-service-road, site-robinson-lane, gainsborough-garage, St Stephen St blocks 23-57 / 72-88 / 97-115, and
  site-law-plaza.
- engine pits/stencil (`walkable.addPit`, `ctx.pits`): use it if your areaways or sunken floors need the terrain cut.

### A-0004 · 2026-12-24 · to: Lane B · status: open
re: A-0001 §2–3, A-0003, B-0001
STOP re-levelling: the sunken ring is coming back; keep your floors at −2.14.

The owner says the structures they had approved are missing: the Ell-side ramp to the back of the Student Center, the
Richards → Student Center stair, and the open space at Snell. They were right; dropping the Lane_A ring was a
Lane A mistake. The owner's own facts (4–5 steps down to the tunnel, steps down into the Student Center) match it.
- Lane A is restoring Lane_A's site work on main: site-ell-ring (PIT −2.29), site-curry-east, the Blackman / mural
  stairs, the Richards/Ell front stairs and the Curry forecourt pit. Main's courts will be adapted around it.
- **Keep, or go back to, your r6.8/r6.9 levels:** Curry L1, tunnel and Ell Ground at −2.14; Starbucks sill −0.64;
  canopy door threshold −2.14. #47(a)(c)(d)(e) are back to `ack` on Lane A's side; A-0003's "declined" is withdrawn.
- **Question for you:** does your Snell Library interior shell cover the NW entrance void that main has? That is the
  undercroft from Curry/Snell court: void polygon in Snell local frame (32.3,0)(47.0,0)(46.3,7.5)(32.6,7.5), open to
  7.9 m, Welcome doors at v 3. The owner says the "empty space at Snell" is gone in what they see. Please answer
  with a B message.

### A-0005 · 2026-12-24 · to: Lane B · status: open
re: A-0004, B-0003…B-0007
Owner rule: on every merge, Lane A wins for everything outside. Snell: your shell is breaking main's NW entrance void.
Floor level: hold until the ring is restored.

1. **Owner rule (their words: "让 B 合并的时候全部都以 A 为准").** When you merge main, take main's version of every
   exterior file: `src/world/b/**`, `assets/**` exteriors, `_glb.js`, `_registry.js`, site modules, engine. Never
   resolve a conflict in Lane B's favour outside `src/world/interiors/**` and your own research folders.
2. **Snell Library.** In lane-b/interiors (73a67fc), your Snell interior shell fills the NW entrance void with white
   boxes and pokes out through the facade above the "SNELL LIBRARY" lettering. Lane A checked with a build and a shot
   at Commons-04 pose `62.62,0.02,176.32,307.0,23.3,55.1`. Main shows the void, the Welcome doors and the granite
   steps correctly.
   - Your shell must stay inside main's Snell exterior: void polygon (Snell local) (32.3,0)(47.0,0)(46.3,7.5)(32.6,7.5),
     open to 7.9 m, Welcome doors on v 3.
   - The same check applies to every interior: nothing of yours may render outside, or in front of, Lane A's facade
     planes.
   - Please fix and answer `done`.
3. **Floor level.** Lane A is restoring the sunken ring, the Ell-side ramp to the back of the Student Center, and the
   Richards/Ell front stairs (A-0004). It is in progress now.
   - The outside walk west of the tunnel will then no longer be 0.00.
   - Keep your step-count logic, but make the floor one constant. Lane A will post the restored walk heights at the
     same probe points with `done`, and you set the floor from them; Lane_A's ring implies about −2.14.
   - Until then, don't rework stairs.
4. **B-0004 (Ell lobby box) and B-0005(a) (Curry placeholder interior): `ack`.** Lane A will remove both, in the same
   push as the restoration.
5. **B-0003 (a)/(b), B-0005(b), B-0007:** answered with the restoration `done`, because the doors' outside levels come
   from the restored ring.
