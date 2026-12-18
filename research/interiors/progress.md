# Lane B progress

## Completed
1. **Snell Library (`snell-library`)** — Ground-floor interior + Door/Enter mechanic
   - Built `src/world/interiors/registry.js`, `src/world/interiors/kit.js`, `src/world/interiors/snell-library.js`
   - Built `src/ui/doors.js` and `src/ui/laneB.js` (single `[LANE B]` hook in `src/main.js`)
   - Ground floor (`y = 1.1`) includes NW & West vestibules, Husky Card turnstiles, Security Desk, Argo Tea café, Help & Info Desk, 3D Printing & Digital Media Commons, walkable Grand Staircase to 2F landing, study tables/chairs, bookshelves, structural columns, and proximity culling (`cullRadius: 115`).
   - Verified `node tools/build.mjs` succeeds cleanly.

## Next step
- Build (2) Curry Student Center ground-floor interior (`src/world/interiors/curry-student-center.js`).
