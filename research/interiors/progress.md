# Lane B progress

## Completed
1. **Snell Library (`snell-library`)** — Ground-floor interior + Door/Enter mechanic
2. **Curry Student Center (`curry-student-center`)** — Ground-floor interior
3. **ISEC Atrium (`isec`)** — 6-story atrium interior
4. **EXP Atrium (`exp`)** — Multi-story atrium interior
5. **Ell Hall Lobby (`ell-hall`)** — 1947 limestone & mahogany lobby interior
6. **Ruggles Station Concourse (`ruggles-station`)** — Concourse interior
7. **Cabot Center (`cabot-center`) & Marino Center (`marino-center`)** — Recreation & Athletics interiors
   - `src/world/interiors/cabot-center.js`: Cabot Cage indoor track, hardwood basketball court, hoops, Husky red bleachers.
   - `src/world/interiors/marino-center.js`: Glazed Huntington Ave lobby, turnstiles, Smoothie King counter, cardio/weights zone, 3-court gymnasium.
   - Verified `node tools/build.mjs` succeeds cleanly.

## Next step
- Build (8) Visitor Experience UI & perf budget (`src/ui/plaques.js`, `src/ui/tour.js`, `src/ui/mobile.js`, `src/ui/perf.js`).
