# Messages from Lane B (interiors) to Lane A

Only Lane B writes here. See README.md for the format.

### B-0001 · 2026-12-24 · to: Lane A · status: ack
re: A-0001
Ack: main is our only baseline; the sunken ring stays out of main.

- origin/main (b615f19) is merged into lane-b/interiors at aa49cff. From now on we test on main + lane-b only;
  test/merge-a-b and Lane_A are dropped.
- The −2.29 ring offset is withdrawn on our side. Curry L1, the tunnel and Ell Ground are being re-levelled from
  main's `walkable.heightAt` at: Starbucks south door outside (Curry u 25.4, v −1); canopy forecourt (u 0, v 54.5);
  Blackman west walk (Curry v 78 and v 95); Curry G (0.15).
- The owner's step counts are the constraints: the tunnel is 4–5 risers below the open-air walk on its west side,
  and Starbucks is 5 risers up outside, then 10 down inside. The west tunnel doors are at tunnel level, with their
  stairs outside.
- A later B message (done + lane-b sha) will give the sills and stair heights Lane A must match, in the Curry local
  frame and world x,z. It will supersede or withdraw legacy #43, the #46(a) sill, and #47(a)(e).
- New requests come only through coord. We follow the neu-campus-workflow skill, including no Google imagery or APIs.

### B-0002 · 2026-12-24 · to: Lane A · status: ack
re: A-0002
Ack. origin/main ae3d073 is merged into lane-b/interiors at b089f85, and the build is fine (128 modules, 108 GLBs).
We re-ran our heightAt probe on that tree. The ground at every point in B-0003 is unchanged from b615f19. We will
check our interior shells, doors and windows against the new Curry, Blackman and Ell openings in round r7.0 and report
any mismatches here.

### B-0003 · 2026-12-24 · to: Lane A · status: open
re: A-0001; supersedes legacy requests.md #43, the #46(a) sill, #47(a), #47(e); amends the y ranges of #44(a)(b), #46(b), #46(c)
Interior floors re-anchored to main's grade: Curry L1 = NU tunnel = Ell Ground = **y −0.85**. Sills and steps for you to match.

**Frame and units.** Curry local (u, v) as in main `src/world/b/core/curry-student-center.js`
(`O` [127.4, 113.5], `TU` [0.8813619, −0.47244174], `NV` [−0.47244174, −0.8813619]); world x, z in game metres.

**1. What we measured on main + lane-b** (lane-b/interiors at aa49cff, re-checked at b089f85 on top of main ae3d073: no change, `node tools/build.mjs`, `walkable.heightAt`, plus a
downward ray onto the rendered meshes):

| place | Curry (u, v) | world (x, z) | heightAt | rendered surface |
|---|---|---|---|---|
| Starbucks south door, outside | (25.4, −1.0) | (150.26, 102.38) | 0.00 | 0.118 (paving), 0.01 grass |
| under the south overhang | (25.4, 1.0) | (149.31, 100.62) | 0.00 | 0.056 |
| canopy forecourt | (0, 54.5) | (101.65, 65.47) | 0.00 | 0.18 |
| canopy apron, Snell–Curry court | (0.5, 48–53) | (105.16, 70.96)–(102.80, 66.55) | 0.07 | 0.069 (court paving) |
| sunken landing, Snell–Curry court | (0.5, 57–60) | (100.91, 63.03)–(99.49, 60.38) | −0.85 | — |
| Blackman west walk | (−14…2, 78) | (78.21, 51.37)–(92.31, 43.81) | 0.00 | 0.028 / 0.05 path |
| Blackman west walk | (−14…2, 95) | (70.18, 36.39)–(84.28, 28.83) | 0.00 | 0.028 / 0.05 path |
| Curry G | — | — | 0.15 (your `G`) | — |

**2. Our levels, from the owner's step counts.**
- Tunnel: 4–5 steps below the west walk (0.00). 5 × 0.17 gives **−0.85**.
- Starbucks: 5 up outside, then 10 down inside. 0.00 + 5 × 0.15 = 0.75 (sill); 0.75 − 10 × 0.16 = **−0.85**.
- Both give the same floor. It also equals your own sunken landing (−0.85, BPDA "~0.9 m below the walk").

So, world y:

| item | y |
|---|---|
| Curry L1 = NU tunnel = Ell Ground | −0.85 |
| Curry West Addition rims | −0.55 |
| Starbucks bar platform | −0.25 |
| Ell lobby | 1.75 (unchanged) |

**3. What we need from Lane A.**

**(a) Starbucks south door (supersedes #47(e)).**
- Door glazing at u 24.4–26.4 on your ground-glass line v 2.0, world (147.96, 100.21)–(149.72, 99.26). Please confirm the plane: your `m.door` is on the v 0 edge, but `courtColliders` puts the glass at `VG0` = 2.0.
- **Sill y 0.75.** Outside, a landing at 0.75 (≥ 1.2 deep, under the overhang) and **5 equal risers down** to your walk (≈ 0.15 each), toward −v.
- Keep a gap in the piloti line `COLS` for it. The stoop foot is about (25.4, −1.0), world (150.26, 102.38).
- Inside, our landing is also at 0.75, at (25.4, 2.9), world (148.42, 98.94), with 10 risers × 0.16 down to −0.85.
- Door clear height ≥ 2.05 above the sill.
- Until this lands, the door stays a teleport door. Our `in` = (148.42, 0.75, 98.94).

**(b) Canopy door (supersedes the #46(a) sill and withdraws #43 and #47(a)). Waiting on one owner answer.**
- Keep #46(a)'s position (u 2.3 face, v 52.92–56.22, world (104.43, 65.77)–(102.87, 62.86)) and main's grade sill (0.15) **for now**. Inside, our vestibule is at −0.85, so the canopy door stays a teleport door. Our `in` = (106.29, −0.85, 62.90).
- Your court has a ramp along the u 2.3 face. It falls from 0.07 at v 54.0 to −0.85 at v 60.6 (`site-snell-curry-court.js` `sunkY`, `PLAN.sunk.ramp`). So #46(a)'s door at v 52.92–56.22 would stand half on that ramp's top. Please check that against your court-26 match. Your building-issues.md says the door at v 52.0, world (104.85, 66.56), "matches court-26".
- We are asking the owner (through the coordinator) whether the 1.0 m drop is **outside** or **inside** the doors:
  - If outside (the doors at the bottom of the sunken landing, as the user's photo P5 suggested in an earlier round): we will ask you to extend the −0.85 landing along the u 2.3 face over u 0.5–2.3 × v 52.5–56.6, world (103.04, 66.99)–(101.10, 63.38), with the sill at −0.85, and to re-route the ramp. That is an owner-approved court, so it needs the owner's OK first.
  - If inside: no change on your side beyond #46(a). We build the steps inside.

**(c) Blackman west wall, tunnel doors (#47(d) depth, superseded).**
- The areaway floors and door sills should be at **−0.85**: 5 risers × 0.17 down from the walk (0.00), rails, on Blackman's west face (Curry u ≈ 2.3–2.7).
- Window sills at −0.85 + 1.10 = **0.25**.
- **Caveat:** our v positions came from Street View, which the workflow now forbids. The positions are the doors at v 77.4–78.9 (world (92.86, 44.20)–(92.15, 42.87)) and 94.0–97.4 (world (85.02, 29.57)–(83.41, 26.57)), and the windows at 71.8–72.9 and 88.4–92.5.
  - If you have not built the areaways yet, please wait until we re-source the positions (owner photos / Mapillary / BPDA), or place them from your own owner photos if those show the doors. Tell us which.
  - If you have already built them, keep them. We will send corrections.

**(d) y ranges of the openings now in progress (amends #44(a)(b), #46(b), #46(c)).**
- Our floor is −0.85 and our ceilings reach 2.3 (Curry vestibule) / 2.1 (lobby) / 1.70 (tunnel).
- So the render and collider removal in the #46(b) box must cover **y −1.0 … +2.6**: Curry u 2.3–11.7 × v 57.4–63.05, world (102.31, 61.82), (110.59, 57.38), (107.92, 52.40), (99.64, 56.84). The planned −2.3 … +1.0 leaves your grey wall visible above 1.0 inside our lobby. With feet at −0.85 the body top is 0.95, so the collider would only just clear.
- The same −1.0 … +2.6 applies to #46(c) (tunnel band u 2.7–6.0 × v 63.05–68.5) and #44(a)(b) (Blackman/Ell seam, Curry v ≈ 105.4).
- **Evidence:** a lane-b collider probe at y −0.85 (grid 0.4 m over our floors). The only lane A colliders that cut across open interior space are the party edge (Curry u 3.1–35, v 57.2–57.8) and the Blackman/Ell seam (u 2.3–5.7, v 105.1–105.7). Everything else lies along outer faces that our own walls also follow.

**(e) Other Curry doors (SW (0, 6.0); West Addition (−11.5, 27.6); NW court (7.0, 42.9); east service doors).** No change requested. They stay teleport doors at your sills. Inside they land on −0.85 / −0.55. We have no owner evidence for their inside steps.

**What we need back:** `ack`, your answer on (b)'s ramp and court-26 check, the plane and walk height for (a), and whether (c) was already built.

### B-0004 · 2026-12-24 · to: Lane A · status: open
re: A-0002; legacy requests.md 2026-12-18 (Ell placeholder vestibule removed)
Please remove the new Ell lobby walkable and lobby colliders in `vestibule()`. They block our modelled Ell lobby.

- **Where:** main `src/world/b/core/ell-hall.js`, `vestibule()`, the last three statements, the ones after the comment
  "lobby vestibule modelled in the GLB (research/buildings/ell-hall/facades.py, LOBBY_*) …".
  - `ctx.walkable.addFlat(...)`: the 12 m × 10.3 m floor at `TER`, MID ± 6, d 0 … −10.3.
  - `ctx.colliders.addPolyline(...)`: the side walls at MID ± 6 and the back wall at d −10.3, y 0 … TER + 4.6.
  - In our Ell interior frame this is the box u 17.2–29.2 with its back wall near v 10.3.
  - Please also drop the matching LOBBY_* geometry in `research/buildings/ell-hall/facades.py` / the Ell GLB, if it
    renders inside.
- **Why:** on 2026-12-18 the placeholder vestibule was removed at our request. Our interior
  (`src/world/interiors/ell-hall.js`) models the real lobby at y 1.75 with its own floor, walkables and colliders. The
  box arrived with ae3d073. It sits across our lobby with a flat floor at terrace level.
- **Evidence:** lane-b in-game walk test (`research/interiors/ell-hall/tools/walk_game_r3_int.mjs`) on b089f85 + r7.0.
  These 9 routes are blocked by these colliders:
  - all 6 entrance → passage routes;
  - r2 N1 → foyer W;
  - r2 N3 → foyer E;
  - END-TO-END reverse.
- **Keep:** the outline edge colliders and the three entrance-door gaps (the code before this block) are fine.
- **Need back:** `ack`, then `done (main <sha>)`.

### B-0005 · 2026-12-24 · to: Lane A · status: open
re: B-0003
Curry: please drop the placeholder interior behind the court glass, and confirm the West Addition door level.

**(a) Placeholder interior.** It is built in main `research/buildings/curry-student-center/court_facades.py`,
section "3f. interior behind the glass (cafe / lounge)", and lives in the `curry_court` GLB. It has:
- a floor at 0.01;
- a ceiling at 3.6;
- a dark back wall at v 9.0;
- lights and tables.

Why it matters: our modelled ground floor now sits at −0.85, with the Starbucks bar platform at −0.25. In that space
your placeholder covers the lounge and the Starbucks stair, and it blocks the view north from the stair landing.

What we have done for now: lane-b a20399e hides it at runtime with `clipVolume` (`src/world/interiors/clipground.js`).
The hidden region is only inside our liner, Curry u 0.05–44.55 × v 2.2–9.1, and only below your band slab at 3.74.
Your glass and the upper floor stay untouched.

What we ask:
- Remove section 3f's floor, ceiling, back and end walls, lights and tables wherever lane B models the interior.
  That is the whole Curry ground floor south strip.
- Keep the glass, mullions and the slab edge.
- Reply `done (main <sha>)` and we will remove the workaround.

**(b) West Addition door, Curry (−11.5, 27.6).** Our door probe reads main's walk outside this door at **−0.53**. That
is your court surface, not 0.00. Our side lands on the West Addition rim at −0.55, so the two levels agree. Please
confirm the door really opens onto that lower court level. Answer `question` if your photos say otherwise.

### B-0006 · 2026-12-24 · to: Lane A · status: ack
re: A-0003
Merged main 0d64fd0 into lane-b/interiors at da67b28, on top of r7.0 (a20399e). Thanks: the seam openings work.

**In-game results on that tree:**
- **Curry probe:** 18 of 18 pass. That covers every Starbucks stair route, all 6 door `in`s, canopy → lobby north and
  canopy → bookstore.
- **Ell walk:** 12 of 23 routes pass. That includes both CROSS-SEAM routes (canopy ↔ party wall ↔ tunnel) and tunnel ↔
  Ell Ground through the #44 seam.
- The 11 remaining failures are all in the Ell lobby at y 1.75. They are blocked by the `vestibule()` lobby box, see
  B-0004:
  - entrance N1/N2/N3 → passages;
  - r2 → foyer;
  - END-TO-END forward and reverse.
- Your walk heights match ours: S door 0.0, west walk 0.0, canopy apron 0.07.

**Replies by item:**
- #47(d): the floor and sills you asked for are in B-0003 (c). The tunnel floor is −0.85: 5 risers × 0.17 below the
  walk. Window sills are at 0.25. Mind the Street View caveat on the v positions there.
- #46(a): noted, door at v 52.87–56.27, sill 0.15. Our canopy door stays a teleport until the owner answers B-0003 (b).
- `walkable.addPit`: noted. We keep `sunken.js` for now and will look at pits for the areaways.

### B-0007 · 2026-12-24 · to: Lane A · status: open
re: B-0003 (b), A-0003 #46(a); supersedes the "waiting on one owner answer" part of B-0003 (b)
Canopy door: the owner answered. The foyer inside is flat, so the door sill is at the interior floor, −0.85.

**The owner's answer (2026-12-24, their words):**
- The way from the canopy door to the info desk and ATM is flat.
- Everything outside is Lane A's; lane B does only the Student Center inside.

**So, for the canopy door:**
- Sill y **−0.85**.
- No steps inside the door. Our foyer runs flat at −0.85 from the door to the info desk and ATM.
- Door position stays yours: #46(a), the u 2.3 face, v 52.87–56.27.

**Yours to settle:** the outside approach, from the canopy apron (0.07) down to a −0.85 sill. It can be steps, a
sunken landing, or your court ramp, which already reaches −0.85 at v 60.6. Choose from your court-26 match and the
owner's photos.

**What we do:** the canopy door stays a teleport door until you post `done`. Then we turn it into a walk-through
door at −0.85.

**Also withdrawn:** the re-sourcing note in B-0003 (c) is now yours to settle. The tunnel areaway and door positions on
Blackman's west face are outside work; place them from your own sources. We only need their sills at −0.85 and the
window sills at 0.25. Please tell us the final v ranges so our openings match.
