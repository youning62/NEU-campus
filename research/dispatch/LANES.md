# Lanes — who does what (avoid any overlap)

| Lane | Owner | Scope | May edit |
|---|---|---|---|
| **A: exteriors** | Main Claude Code session (+ its sub-agents) | Every building exterior, shop block faces, streetscape (roads, markings, signals, signs, greenery, lamps, benches, fences, bus stops, GL track), site/landscape, skyline | `src/world/**` (except `src/world/interiors/`), `research/dispatch/**`, `research/buildings/**`, `research/regions/**` |
| **B: interiors + experience** | External AI ("employee": Antigravity / another Claude Code) | (1) Building **interiors**, the publicly visitable ground floors first, in this order: Snell Library, Curry Student Center, ISEC atrium, EXP atrium, Ell Hall lobby, Ruggles station concourse, Matthews/Cabot, Marino. (2) Visitor experience: door/enter mechanic, minimap, building info plaques (name, year, departments), teleport menu, guided tour mode, mobile/touch controls, LOD/perf budget | `src/world/interiors/**`, `src/ui/**`, `research/interiors/**`, plus a **single** clearly marked import/hook line in `src/main.js` |

Rules
- Lane B attaches each interior to the exterior module's entrance positions (read the module, do
  not edit it). If an entrance is missing, append a request to `research/interiors/requests.md`.
- **Takeover:** if `STATUS.md` shows `MAIN_STATE: PAUSED`, or `LAST_PUSH_UTC` is more than 6 h
  old, lane B may also work lane A:
  - take the queued (not IN PROGRESS) rows of `research/dispatch/_tracker.md`;
  - claim each row first (`IN PROGRESS (laneB)` + push);
  - follow that region's `_common.md` and the brief;
  - review your own compares honestly against the standard in HANDOFF.md §4.
  
  When main comes back, it pulls, reads lane B's claimed rows, and does not touch them until they
  are released.
- Never rewrite or delete another lane's files. Conflicts: keep theirs and note it in `STATUS.md`.
