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

## Interior approach (lane B) — default, pending user confirmation
- **Seamless walk-in** (no loading screen) for publicly visitable ground floors / atria: walk through the real
  door opening of the exterior module. Interiors are built only for the spaces visible/accessible from the
  entrance (lobby, atrium, main hall, reading room); upper floors stay closed. Load the interior lazily when the
  player is within ~40 m of its entrance and unload beyond ~80 m, so the outdoor frame budget is unchanged.
- The exterior glass stays as-is; when an interior is loaded, the window glass of that building's ground floor
  may become see-through (transparent-ish material) so inside and outside match.
- **Separate scene** only for very large or underground spaces where seamless loading is too heavy (e.g.
  Matthews Arena bowl, Ruggles concourse below grade): door = trigger → short fade → separate scene, exit
  returns to the same door.
- Interiors follow the same 1:1 standard: public photos (Wikimedia Commons, NEU-published floor plans as
  reference only, Mapillary indoor where available), compare images, no Google imagery.
