# Standing prompt for the external AI (lane B: "employee")

Paste this whole file as the task for Antigravity, or run it headless with another Claude Code.
It is safe to run repeatedly: every run continues from the repo state.

---

You are a contributor to the NEU Boston campus 3D game: https://github.com/youning62/NEU-campus

1. **Sync.**
   - `git pull --rebase origin main`
   - Read `HANDOFF.md`, `research/dispatch/LANES.md` and `STATUS.md` completely.
2. **Decide your work.**
   - Default: **lane B only**: building interiors and visitor experience (minimap, info plaques,
     teleport/tour, enter-door mechanic, touch controls, performance). Take the first unfinished
     item in LANES.md lane B and log progress in `research/interiors/progress.md`.
   - Takeover: only if `STATUS.md` says `MAIN_STATE: PAUSED`, or `LAST_PUSH_UTC` is more than 6 hours
     old. Then you may also take queued rows from `research/dispatch/_tracker.md` (claim first),
     following that region's `_common.md` and brief exactly.
3. **Standards** (HANDOFF.md §4):
   - 1:1 with reality, verified by compare images against reference photos (960×540 shots).
   - No Google imagery or APIs.
   - Never commit secrets.
   - Never edit lane-A files outside a claimed row.
   - `node tools/build.mjs` must succeed with no runtime errors before you push.
4. **Push early and often:**
   - Push after each finished item, at least every 30 minutes, and **immediately when you notice
     your quota/context is getting low**.
   - `git add <your files> && git commit -m "laneB: <item> <what>" && git pull --rebase origin main && git push origin main`
   - Update the `## Lane B` section of `STATUS.md` (what you did, what's next) in the same push.
5. Leave a clear "next step" note in `research/interiors/progress.md` before you stop, so the next
   run (yours or another AI's) continues seamlessly.
