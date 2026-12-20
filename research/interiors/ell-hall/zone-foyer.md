# Ell Hall, zone FOYER (Blackman Auditorium foyer): specialist brief
Owner: foyer specialist. File: `assets/blender/interiors/ell-hall/zone_foyer.py`. Reviewer: Ell Hall lead.

## Status (r1, lead)
The official Blackman packet (research/raw/interiors/ell-hall/Blackman_Packet.pdf, reference only) has **no drawing of the
foyer**; its p12 auditorium/stage schematic is not to scale. It does establish: (a) "Ell Hall Lobby" and "Blackman's inner
lobby" are two distinct spaces, the inner lobby being where registration tables and merchandise sales may go (so: an open
hall, room for tables); (b) the auditorium lies SOUTH of Ell with the stage at the far (Curry) end; (c) the BPDA auditorium
block is centred on the lobby axis (u 23.12 vs 23.22). Everything below that is not tagged otherwise is **inferred**.
Owned file: `assets/blender/interiors/ell-hall/zone_foyer.py` (and scratch `.agent/ell-hall-foyer/`).

## What
The Blackman **inner lobby** (orchestra-level foyer) behind the 3 mahogany lobby doors at the top of the marble steps, up
to Ell's south wall, where double doors lead on (into the rest of the inner lobby / auditorium, closed, out of scope).

## Geometry (plan.json → zones.foyer, blackman_doors, blackman_block, levels)
- Floor: u 11.1–35.34, v 10.3–20.5 at `levels.foyer` (2.575) **+0.01** (= the lobby landing level; landing walkable top =
  2.575, keep the 1 cm step-free: your WALK top 2.585 must meet `WALK_LOBBY_landing` without a gap; overlap the landing
  walkable by 0.1 m in v). Ceiling `levels.foyer_ceiling` 5.4 (inferred).
- Width source: the BPDA auditorium block walls map to Ell u 10.58 / 35.66 (`G.blackman_u(7.5)`, `G.blackman_u(32.8)`);
  inner faces made symmetric about the lobby axis → 11.1 / 35.34. Read them from plan.json, don't hard-code.
- North wall: the lobby zone owns the mahogany door wall u 17.37–29.07, v 10.0–10.3 (do NOT duplicate it). You build the
  foyer side of it only as a lining if needed (≥ 1 cm gap, v ≥ 10.31) and the north wall segments u 11.1–17.37 and
  29.07–35.34 at v 10.1–10.3 (plaster above a 1.0 m wood wainscot, `M['plaster']` / `M['door_wood']`).
- The 3 lobby door openings (u 20.22 / 23.22 / 26.22, width 2.0, h 2.45 from `blackman_doors`) must be open and walkable.
- South wall v 20.5–20.7 (inside Ell's south party wall) with **4 double doors** (1.8 × 2.3 m, closed, `M['door_wood']`,
  small square vision panels `M['glass']`, push plates `M['brass']`) at `foyer.auditorium_door_pairs_u` = 13.0 / 18.1 /
  28.34 / 33.44 (on the seating-chart aisles, inferred). A green EXIT sign (`M['sign_exit']`, 0.35 × 0.15 m) above each:
  ask the materials specialist (fixtures) whether they place them; default: you place them as `FOYER_exit_*`.
- Side walls u 11.1 / 35.34 (0.2 m, outside the floor: u 10.9–11.1 and 35.34–35.54), plaster over a 1.0 m wood wainscot,
  each with a 2.6 m opening v 13.0–15.6 (`foyer.side_openings`) into the corridors; opening head at foyer + 2.6 m.
- No box office / counter / furniture (no evidence; the packet only allows temporary tables). Leave the hall open.
- Ceiling: recessed downlight grid at ~2.4 m pitch (`M['downlight']`, 0.3 m squares, 2 cm below the ceiling), photo003
  shows warm downlights through the door glass.
- Colliders: south wall (with the closed doors: full collider), side walls except the openings, north wall segments.
  WALK: one slab for the whole foyer floor.

## Photos
- photo003 (NGN, reference only, `research/raw/interiors/ell-hall/photos/ngn_040122_MM_Ell_Hall_Husky_003.jpg`): only the
  view THROUGH the door glass (warm-lit ceiling with downlights, light walls).
- dethwench (Commons CC BY-SA 3.0, `photos/blackman_dethwench.jpg`) and the Event Venues photos `photos/ev_blackman_auditorium-1.jpg`,
  `photos/ev_Northeastern-Blackman-Auditorium-FPO-1.jpg` (© Northeastern, reference only): the hall itself (red seats,
  light wood, green EXIT signs) → palette for the door side.
- No photo of the inner lobby is known. Search slowly (Commons "Blackman Auditorium", news.northeastern.edu event photos;
  never Google). If none: the report states "inferred, no photo".

## Acceptance (lead review, written to review-foyer.md)
1. Shot from the lobby landing (u 23.22, v 9.6, feet y 2.585, yaw 206.6) through the middle doors: openings coincide with
   the lobby door bays exactly; no wall visible in the openings; floor continuous (no step or gap at v 10.0–10.3).
2. Shot from the foyer centre (u 23.22, v 18, yaw ≈ 26.6) looking north back at the doors, one looking south at the 4
   auditorium doors, and one W and one E through the side openings into the corridors (yaw 116.6 / 296.6).
3. Top-down shot (pitch -89) of the foyer with the lobby: walls on the plan.json lines (± 0.05 m to the values).
4. Walk test: from the lobby up the steps through each of the 3 doors into the foyer and out both side openings.
5. ≤ 15k tris; only `M[...]`; no z-fighting with the lobby door wall; colliders/walkables named per the rules.

## Common rules (all Ell Hall specialists)
- Read first: `research/interiors/ell-hall/brief.md` (sources, georeference, layout), `research/interiors/ell-hall/plan.json`
  (all dimensions, PLAN coordinates), `assets/blender/interiors/ell-hall/georef.py` (helpers), `research/interiors/tools/bkit.py`.
- Model ONLY in your zone file, with PLAN coordinates (u along the north front from the NW corner, v inward/south) through
  `G.pbox(name, mat, u0,u1, y0,y1, v0,v1)`, `G.pprism`, `G.pslab`, `G.pstair`, `G.pwalk`, `G.pcol`. Read dimensions from
  `G.PLAN` (plan.json); no long hand-written coordinate lists. If you need a dimension that is not in plan.json, put it
  as a named constant at the top of your zone file with a `# src:` comment, and tell the lead (the lead owns plan.json).
- Materials: only `M[...]` from `materials.py` (no new bpy materials in zone files). Ask the materials specialist (via
  the lead) for a new one. Budget for the whole building: ≤ 16 materials, ≤ 150k tris, GLB < 3 MB.
- Names: visible objects `<ZONE>_…`; colliders `COL_<ZONE>_…` (boxes, ≥ 0.15 m thick, from y 0 to the ceiling);
  walkables `WALK_<ZONE>_…` (top = floor); stairs `STAIR_<ZONE>_…` (`G.pstair`, rises in the given plan direction).
  Floors at L2 sit at `L2 + 0.01` (1 cm above the exterior vestibule floor). Interior faces of exterior walls are ≥ 0.40 m
  inside the facade plane (v ≥ 0.40, u ≥ 0.40, u ≤ 46.04, v ≤ 20.5).
- Build (any zone set, for testing): `python3 -I assets/blender/interiors/ell-hall.py lobby <yourzone>`. The lead re-runs the
  full build before delivery. **Exports are serialised:** the script writes the shared .blend/.glb/.glb.js, so wait for any
  other running export and run it only for a quick check.
  Game: `node tools/build.mjs --out=.agent/ell-hall-<zone> --only=ground` + shots with **`--q=noglb`** (interior only: lane A's
  baked exterior GLB `assets/glb/core/ell-hall.glb` is NOT stubbed by --only, only `?noglb` removes it; best for geometry)
  and `--only=ground,buildings,ell-hall` (integration with the exterior; the lane-A placeholder vestibule still overlaps the lobby).
  Shots: `node tools/shot.mjs .agent/ell-hall-<zone>/x.png "x,y,z,yawDeg,pitchDeg,fov" 14 960 540 --dir=.agent/ell-hall-<zone> --q=noglb`
  (camera y = FEET height = the floor top, the game adds the 1.68 m eye; y > 3 switches to fly mode; yawDeg 0 = north, 90 = west, 180 = south, 270 = east; looking +v (south into the building) =
  yaw ≈ 206.6). World position of a plan point: `python3 -I -c "import sys; sys.path.insert(0,'assets/blender/interiors/ell-hall'); import georef as G; print(G.T(u, v))"`.
  The shared browser semaphore allows at most 4 browsers. Use only `tools/shot.mjs`.
- Deliver: compare PNGs `research/interiors/ell-hall/compare-<zone>-<n>.png` (photo | game, 960×540 each, side by side,
  via PIL or `.claude/skills/photo-to-model/scripts/compare.py`) ONLY when the photo is openly licensed (Commons CC/PD).
  For NGN/© photos, write the compare to `research/raw/interiors/ell-hall/compare-<zone>-<n>.png` (git-ignored) and describe
  it. Also one top-down shot of your zone (`pitch -90`, high y; overlay helper: `python3 -I .agent/ell-hall-lead/overlay.py
  <shot.png> <out.png> x y z fov pitch` draws plan.json on it), plus a short report: what matches and what doesn't, tris,
  materials used.
- Report/requests: keep `research/interiors/ell-hall/<zone>-notes.md` (yours): put open requests to the lead at the TOP
  under `## Requests` (one numbered line each), then your report. The lead answers there and writes the verdict to
  `review-<zone>.md` (ACCEPT or a numbered fix list).
- Never: edit files outside your zone file, your `<zone>-notes.md` and your scratch dir `.agent/ell-hall-<zone>/`; any git write command
  (add/commit/checkout/stash/reset/push); Google imagery/APIs. Downloads go only under `research/raw/interiors/ell-hall/`.
  Use a descriptive User-Agent (`neu-campus-research/1.0`) and back off on HTTP 429.
