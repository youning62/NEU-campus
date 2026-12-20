# Ell Hall, MATERIALS / LIGHTING / SIGNAGE: specialist brief
Owner: materials specialist. Files: `assets/blender/interiors/ell-hall/materials.py` (palette, all zones use it) and
`assets/blender/interiors/ell-hall/zone_fixtures.py` (light fixtures, plaques, wayfinding, EXIT signs, the
"BLACKMAN AUDITORIUM" lettering if evidence exists). Reviewer: Ell Hall lead.

## Status (r1, lead)
`sign_red` was renamed to **`sign_exit` (green)**: green EXIT signs are documented in the hall (Commons DethWench photo). No
zone used the old name. The palette count is 15 of 16. Owned files: `materials.py`, `zone_fixtures.py`, scratch
`.agent/ell-hall-materials/`. Fixture owner list (avoid double placement): lobby downlights stay in zone_lobby until you
deliver `FIXTURES_lobby_light_*` (then the lead removes the r0 ones); foyer/corridor EXIT signs: you place them
(`FIXTURES_exit_*`) above the foyer's 4 south door pairs and both corridor end doors (positions in plan.json and the
zone briefs); room-number plaques next to the corridor doors (read the door u list from zone_corridors once delivered).

## What
1. Calibrate the palette in `materials.py` (r0 by the lead). photo003 is strongly warm-graded: derive a white-balance
   correction from a neutral reference (e.g. the steps' grey-veined marble, the white light panels seen through the doors).
   Document each hex: sample box, raw hex, corrected hex. Keep ≤ 16 materials total; names stay stable (zones use `M['name']`).
   Consider a subtle procedural texture only if the runtime keeps it (glb.js merges per material; textures embed in the GLB):
   ask the lead first, plain colours are the default.
2. Fixtures (zone_fixtures.py, names `FIXTURES_…`): lobby downlights (replace the r0 placeholders in zone_lobby: coordinate
   via the lead), EXIT signs (green in Blackman per the Commons DethWench photo; verify the lobby), room-number plaques, a
   wall directory sign if evidence exists. Use emissive materials (`downlight`, `sign_*`); they brighten at night automatically.
3. Night check: one shot at hours 22 (`... 22 960 540 ...`) of the lobby.

## Photos
photo003 (NGN, reference only), photo009, dethwench (Commons CC BY-SA 3.0, auditorium hall: EXIT signs, seat red, wood).

## Acceptance (lead review, written to review-materials.md)
1. A palette table (sample → corrected hex) appended to this file, and the compare of the lobby (photo003 viewpoint, raw dir)
   showing that floor, steps, mahogany, brass and plinth read like the photo.
2. ≤ 16 materials in the GLB; emissive only on lights and signs.
3. No new materials defined outside materials.py.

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
