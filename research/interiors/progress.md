# Lane B progress

## Completed
1. **Snell Library (`snell-library`)** — Ground-floor interior + Door/Enter mechanic
   - `src/world/interiors/snell-library.js`, `src/world/interiors/registry.js`, `src/world/interiors/kit.js`
   - `src/ui/doors.js`, `src/ui/laneB.js`, single `[LANE B]` hook in `src/main.js`
2. **Curry Student Center (`curry-student-center`)** — Ground-floor interior
   - `src/world/interiors/curry-student-center.js`
   - Includes West double-height glass pavilion lounge, NW canopy entrance & Info Desk, Curry Food Court (Starbucks, Curry Market, Kitchen & Grill + dining tables), NEU Bookstore front, AfterHOURS lounge & stage, walkable central stair to 2F mezzanine.
   - Verified `node tools/build.mjs` succeeds cleanly.

## Next step
- Build (3) ISEC atrium interior (`src/world/interiors/isec.js`).
