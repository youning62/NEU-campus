# Ell Hall, zone CORRIDORS: specialist brief
Owner: corridors specialist. File: `assets/blender/interiors/ell-hall/zone_corridors.py`. Reviewer: Ell Hall lead.

## What
The main level-2 corridors that open off the Blackman foyer's west and east sides (behind the lobby doors), running west and east to the stair cores, with closed
classroom/office doors, the stair cores (enclosed, closed doors with vision panels, no stair geometry needed beyond the
door) and an elevator if evidence is found.

## Geometry (plan.json → zones.corridor_w, corridor_e, stair_w, stair_e) – INFERRED, no plan yet
- Evidence for the position: OSM's NEU tunnel footway (layer -1, basement) runs E–W through Ell at v 14.1–14.5 and turns
  south at both ends (u 4.0 and u 45.6). The level-2 corridor is assumed to sit above this spine.
- Corridor W: u 4.2–13.0, v 13.0–15.6; Corridor E: u 33.44–42.24, v 13.0–15.6; floor = plan.json levels.foyer (2.575,
  the landing level, +0.01); dropped ceiling at levels.corridor_ceiling (5.4) with linear/2×2 light panels every ~3.85 m.
- Walls on both sides 0.2 m (north wall v 12.8–13.0, south wall v 15.6–15.8). Doors (closed, 0.95 × 2.2 m, wood
  frames, small vision panel, room number plaque) on the bay rhythm: the front facade has window strips at
  u = 46.44 − (3.97 + 3.85 k), so put front-room doors between strips. Rear rooms: same rhythm.
- Ends: stair core doors at u 4.2 (W) and u 42.24 (E): double doors with vision panels, EXIT sign above. Cores:
  plan.json stair_w / stair_e (u 0.4–4.2 / 42.24–46.04, v 10–18.5), enclosed, closed doors only.
- The foyer specialist owns the foyer side openings (v 13.0–15.6 at u 13.0 / 33.44). The corridor floors start at
  u 13.0 / 33.44 exactly, with no overlap with the foyer floor.
- Colliders: both corridor walls (full length), end walls; WALK slabs for the corridor floors.

## Photos
- None known yet. Search slowly: Commons ("Ell Hall" interior/corridor), news.northeastern.edu articles mentioning Ell Hall
  classrooms, orientation office (Ell Hall 2nd floor area), Sacred Space (Ell Hall floor 2). Reference only unless Commons.
  List each with URL, licence and viewpoint in your report.

## Acceptance
1. Corridor axis meets the foyer side openings exactly (shot from the foyer centre looking W and E).
2. Doors don't cut through exterior window strips (top-down shot with the facade strip positions).
3. Walk test along both corridors: no gaps between walkables; colliders on both walls.
4. ≤ 20k tris; materials only from M; no z-fighting.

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
  Game: `node tools/build.mjs --out=.agent/ell-hall-<zone> --only=ground` (interior only, no exterior: best for geometry)
  and `--only=ground,buildings,ell-hall` (integration with the exterior; the lane-A placeholder vestibule still overlaps the lobby).
  Shots: `node tools/shot.mjs .agent/ell-hall-<zone>/x.png "x,y,z,yawDeg,pitchDeg,fov" 14 960 540 --dir=.agent/ell-hall-<zone>`
  (camera y = floor + 1.6; yawDeg 0 = north, 90 = west, 180 = south, 270 = east; looking +v (south into the building) =
  yaw ≈ 206.6). World position of a plan point: `python3 -I -c "import sys; sys.path.insert(0,'assets/blender/interiors/ell-hall'); import georef as G; print(G.T(u, v))"`.
  The shared browser semaphore allows at most 4 browsers. Use only `tools/shot.mjs`.
- Deliver: compare PNGs `research/interiors/ell-hall/compare-<zone>-<n>.png` (photo | game, 960×540 each, side by side,
  via PIL or `.claude/skills/photo-to-model/scripts/compare.py`) ONLY when the photo is openly licensed (Commons CC/PD).
  For NGN/© photos, write the compare to `research/raw/interiors/ell-hall/compare-<zone>-<n>.png` (git-ignored) and describe
  it. Also one top-down shot of your zone (`pitch -89`, high y), plus a short report: what matches and what doesn't, tris,
  materials used.
- Never: edit files outside your zone file and your scratch dir `.agent/ell-hall-<zone>/`; any git write command
  (add/commit/checkout/stash/reset/push); Google imagery/APIs. Downloads go only under `research/raw/interiors/ell-hall/`.
  Use a descriptive User-Agent (`neu-campus-research/1.0`) and back off on HTTP 429.
