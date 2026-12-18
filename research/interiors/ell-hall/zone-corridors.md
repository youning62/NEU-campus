# Ell Hall, zone CORRIDORS: specialist brief
Owner: corridors specialist. File: `assets/blender/interiors/ell-hall/zone_corridors.py`. Reviewer: Ell Hall lead.

## Status (r1, lead)
The official Blackman packet has **no drawing of Ell's corridors** (its p12 schematic shows only the auditorium/stage and is
not to scale). It does say the "Gallery hallway" (Ell Concourse, Gallery 360) is on the auditorium's **west** side at the
stage (low) end, i.e. below the level-2 foyer. The corridor layout below is **inferred** from that and the OSM tunnel spine.
Owned file: `assets/blender/interiors/ell-hall/zone_corridors.py` (and scratch `.agent/ell-hall-corridors/`).

## What
The two level-2 corridors that leave the Blackman foyer's west and east side openings and run to the stair cores at the
building ends, with closed classroom/office doors, and the 2 enclosed stair cores (closed doors only).

## Geometry (plan.json → zones.corridor_w, corridor_e, stair_w, stair_e, foyer.side_openings)
- Corridor W: u 4.2–11.1, v 13.0–15.6; corridor E: u 35.34–42.24, v 13.0–15.6 (2.6 m wide, centre v 14.3 = the OSM
  tunnel spine). Floor `levels.foyer` + 0.01 (2.585), the same as the foyer: no step at the openings. Dropped ceiling at
  `levels.corridor_ceiling` (5.4; inferred) with 0.6 × 1.2 m light panels (`M['downlight']`) every ~3.85 m on the centre line.
- Floors start exactly at the foyer side wall planes u 11.1 / 35.34 and must not overlap the foyer floor (the foyer
  specialist owns the side walls and their openings; you own everything at u < 10.9 and u > 35.54).
- Walls 0.2 m: north v 12.8–13.0, south v 15.6–15.8: plain plaster (`M['plaster']`, no wainscot: no evidence) with a
  0.1 m dark base (`M['dark_marble']`). Floor `M['corridor_floor']`.
- Doors (closed, 0.95 × 2.2 m, `M['door_wood']`, frame `M['mahogany_dark']`, vision slot `M['glass']`, number plaque left
  for the fixtures specialist): north side (front rooms) centred between the facade window strips, i.e. at
  u = 46.44 − (3.97 + 3.85 k) − 1.925 for those inside the corridor span; south side (rear rooms) on the same u values.
  Compute them in code from these constants (`# src: ext ell-hall.js cK()`), no hand list.
- Ends: W at u 4.2, E at u 42.24: double doors (1.8 × 2.2 m) with vision panels into the stair cores, EXIT sign above
  (fixtures specialist or `CORRIDORS_exit_*` with `M['sign_exit']`). The W core is also the assumed way down to the
  Ell Concourse / Gallery hallway (packet).
- Stair cores `stair_w` u 0.4–4.2, `stair_e` u 42.24–46.04, v 10.0–18.5: enclosed boxes (walls 0.2 m, plaster); no stair
  geometry (closed doors). Their walls are colliders.
- Colliders: both corridor walls full length, the end walls with the closed doors; WALK slabs for both corridor floors
  (overlap the foyer WALK by 0.1 m at u 11.1 / 35.34 so there is no gap).

## Photos
- None known. Search slowly: Commons ("Ell Hall" interior/corridor), news.northeastern.edu articles on Ell Hall classrooms
  / Sacred Space (Ell Hall floor 2). Reference only unless Commons. List each (URL, licence, viewpoint) in your report;
  if none: "inferred, no photo".

## Acceptance (lead review, written to review-corridors.md)
1. Shot from the foyer centre (u 23.22, v 14.3) looking W (yaw 116.6) and E (yaw 296.6): corridor axis meets the foyer
   side openings exactly, floor continuous, end doors visible.
2. Top-down shot with the facade strip positions marked: no door sits on a facade strip; walls on the plan.json lines.
3. Walk test along both corridors: no gaps between walkables; colliders on both walls and at the ends.
4. ≤ 20k tris; only `M[...]`; no z-fighting.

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
