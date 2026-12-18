# Ell Hall, zone FOYER (Blackman Auditorium foyer): specialist brief
Owner: foyer specialist. File: `assets/blender/interiors/ell-hall/zone_foyer.py`. Reviewer: Ell Hall lead.

## What
The orchestra-level foyer of Blackman Auditorium, behind the 3 lobby doors (top of the marble steps), and the auditorium
entrance doors on its south side. Auditorium hall itself out of scope (closed doors).

## Geometry (plan.json → zones.foyer) – INFERRED, no plan yet
- Foyer u 13.0–33.44, v 10.3–20.5, floor = landing level (plan.json levels.foyer; 1.75 + 5 × 0.165) (the lobby landing level), ceiling 5.4 (inferred). North wall = back of the
  lobby door wall (v 10.3, its 3 door openings at u 20.22 / 23.22 / 26.22, width 2.0, h 2.45 from plan.json blackman_doors: match the lobby zone).
- South wall v 20.5 (just inside Ell's south wall/party wall with Blackman) with 4 double doors into the auditorium at
  u 16.0 / 20.6 / 25.84 / 30.44 (closed, dark wood, small round/square vision panels; EXIT sign above each, green: see
  the Commons DethWench photo of the hall, which shows green EXIT signs).
- Side walls u 13.0 / 33.44 (plaster over wood wainscot), each with a 2.6 m opening at v 13.0–15.6 into the main corridors
  (plan.json foyer.side_openings; corridors zone) – inferred from the OSM tunnel spine at v ≈ 14.3.
- Possibly a box-office/coat counter: no evidence. Do NOT invent one; leave the walls plain.
- Ceiling: downlights grid (photo003 shows recessed downlights through the door glass).
- Colliders: all walls; WALK slab for the foyer floor at 2.55.

## Photos
- photo003 (NGN, reference only): only the view THROUGH the door glass (warm-lit ceiling with downlights).
- dethwench (Commons CC BY-SA 3.0) inside the hall: palette for the doors/walls (beige walls, light-wood trim, red seats).
- Search more (slowly): Commons "Blackman Auditorium", "Blackman lobby"; www.northeastern.edu / news.northeastern.edu
  articles with event photos in the Blackman foyer (reference only). Record each in your report with licence and viewpoint.

## Acceptance
1. Door openings in the north wall exactly coincide with the lobby zone's door bays (shot from the lobby landing looking south through the doors).
2. A shot from the foyer looking north back at the doors, plus one looking south at the auditorium doors; colours from M.
3. If a photo of the foyer turns up: a compare (Commons → commit; NGN → raw only). Otherwise the brief states "inferred, no photo".
4. ≤ 15k tris; colliders/walkable correct; no z-fighting with the lobby door wall (leave a 1 cm gap or share the one wall).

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
