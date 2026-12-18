# Lanes — who does what (avoid any overlap)

| Lane | Owner | Scope | May edit |
|---|---|---|---|
| **A: exteriors** | Main Claude Code session (+ its sub-agents) | Every building exterior, shop block faces, streetscape (roads, markings, signals, signs, greenery, lamps, benches, fences, bus stops, GL track), site/landscape, skyline | `src/world/**` (except `src/world/interiors/`), `research/dispatch/**`, `research/buildings/**`, `research/regions/**` |
| **B: interiors + experience** | External Claude Code session ("employee"), branch `lane-b/interiors` | (1) Building **interiors**. **Current assignment (2026-12-18): Snell Library, Curry Student Center, Ell Hall**, one lead agent per building, floor plan → photos → exact placement (see LANE_B_PROMPT.md). Later: ISEC atrium, EXP atrium, Ell Hall lobby, Ruggles station concourse, Matthews/Cabot, Marino. (2) Visitor experience: door/enter mechanic, minimap, building info plaques (name, year, departments), teleport menu, guided tour mode, mobile/touch controls, LOD/perf budget | `src/world/interiors/**`, `src/ui/**`, `research/interiors/**`, plus a **single** clearly marked import/hook line in `src/main.js` |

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

## Interior approach (lane B) — as implemented by lane B on 2026-12-17
- Interiors are built **in place**, inside each building's real footprint and world coordinates
  (src/world/interiors/<slug>.js via registry.js), and hidden beyond cullRadius (default 110 m).
- Entering: walk up to the real entrance → **[E] prompt** → 0.22 s fade → player moved across the wall
  collider to the matching inside door (src/ui/doors.js). Exiting works the same way.
- Optional later upgrade (user to decide): make main entrances true walk-through openings (no prompt) for the
  biggest public spaces, keeping [E] for the rest.
- 1:1 standard applies: public photos (Commons, Mapillary indoor), compares, no Google imagery.

## Lane B organisation (from 2026-12-18)
- Lane B works only on branch `lane-b/interiors`; lane A merges it into `main` per accepted building.
- One **lead per building** (Snell, Curry, Ell first). Each lead: official NEU floor plan (reference
  only, git-ignored) → georeference to the real footprint (±0.3 m) → model from real interior photos →
  960×540 compares per room → ACCEPT or a fix list.
- Modelling happens in Blender (`assets/blender/interiors/<slug>.blend` → `assets/glb/interiors/<slug>.glb`).
