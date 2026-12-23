# Ell Hall, zone LOBBY: specialist brief
Owner: lobby specialist. File: `assets/blender/interiors/ell-hall/zone_lobby.py` (r0 shell by the lead already there:
keep what's good). Reviewer: Ell Hall lead.

## r3 rework (2026-12-22): this section supersedes the r1/r2 text below where they conflict

Read `r3-brief.md` §3.4, §6, §10 and `tunnel-research.md` §7. The source is the user photos U9–U17 in
`research/raw/interiors/ell-tunnel/user-2026-12-22/`. They are reference only and have **many more views** than photo003.

**Owned:** `zone_lobby.py`, an `## r3` section at the top of `lobby-notes.md`, and the scratch dir `.agent/ell-hall-lobby/`.

**Keep from r2 (positions sourced):**
- the lobby box u 17.37–29.07 × v 0.4–10.0;
- the 3 entrance openings;
- the Blackman steps (5 × 0.165), the 3 door bays + piers, the brass rails;
- the husky + plinth position;
- the threshold walkables.

**Change:**
1. **Floor.**
   - Beige limestone tiles with a green-black marble border band along the walls (U9, U10, U17). Measure the border width
     against the 0.33 m tread in U10.
   - Dark entrance mats inside the 3 doors (U15, U16).
2. **Ceiling.**
   - Suspended tile with downlights.
   - A raised coffer band on the axis (u 23.22) with **3 brass bowl pendants** (U15, U16).
   - **"BLACKMAN AUDITORIUM"** letters on the soffit over the steps (U15).
3. **Side walls.**
   - Replace the closed mahogany side walls with **angled-in-plan horizontal cherry slat walls** beside the entrance on both
     sides (U10, U15, U16).
   - Include the fire-alarm / FDC / lattice-grille inserts on the east column (U10).
   - The angle and extent come from U15 / U16 (relative): note your measurement method.
4. **E–W passage** at L2 1.75 in front of the Blackman steps, through openings in both side walls (U10 looking east, U17 looking
   east from the west passage).
   - It reaches the elevator lobby + Stair 1 door at the east end (U9, U10: patterned elevator wrap, directory panel, "Men's
     Restroom Lower Level ↘") and the poppy-painting passage + print gallery at the west end (U17, U18).
   - Sides are user-confirmed: east (left when facing the steps) = elevator + Stair 1; west = the print-gallery stair (Richards
     side). Opening widths and how far the passage runs: camera solves of U10/U15/U16/U17 (tag M/L). The handover lines to
     the stairs zone come from `stairs-notes.md`.
   - Level: the lobby **stays at 1.75** (r3-brief §4); your 1.75 work stands.
5. **Glass-walled office** with red chairs at the north-east (east side) of the lobby (U15, U16).
6. **King Husky colour:** warm golden bronze with a polished nose (U11–U14). This is a value change of `bronze` in materials.py,
   which the lead makes. Ask for it in your notes; do not change the mesh unless U11–U14 show a shape error.
7. **Lit digital screens** on the piers beside the doors (U10, U15).

**r3 acceptance:**
- Compares at the U15, U16, U10 and U17 poses: floor border, coffer + pendants, slat walls, passage openings, office. Compares
  go to `research/raw/…`.
- Walk test: entrance → lobby → passage → both stair heads, and the r2 route to the foyer still passes.
- Only one husky is visible. Lane A's duplicate is request #40 / #11; if it is still there, report it, do not hide it.
- Budget: ≤ +15k tris, ≤ +450 KB.

The r2 text below is kept for its common rules. Blender now runs through `flock /tmp/neu-blender.lock` with `--out=`, and
shots use `SHOT_SLOTS=1` (r3-brief §10).

## Status (r1, lead)
The lobby layout comes from the exterior module (entrances, width) and photo003 (steps, door bays). The official Blackman
packet (reference only) has no drawing of the lobby but confirms it is the "Ell Hall Lobby" (egress route, no tables or
sales there) in front of "Blackman's inner lobby" (our foyer). The BPDA auditorium block is centred on the lobby axis
(u 23.12 vs 23.22), which supports the doors/statue being symmetric about u 23.22. No geometry change from r0.
Owned file: `assets/blender/interiors/ell-hall/zone_lobby.py` (r0 shell by the lead: keep what's good) and scratch
`.agent/ell-hall-lobby/`. The downlights are yours until the fixtures specialist replaces them (coordinate via the lead).

## What
The entrance lobby behind the 3 north entrance doors (Krentzman Quad), King Husky on its plinth, the full-width marble
steps and the 3 mahogany Blackman door bays at the top of the steps, plus the lobby ceiling and its lights.

## Geometry (plan.json → zones.lobby, blackman_steps, blackman_doors, entrances)
- Lobby u 17.37–29.07, v 0.40–10.0; floor L2 = 1.75 (+0.01); ceiling 6.4 (inferred, keep it unless a photo says otherwise).
- Entrance doors (inside face of the front, v 0.40): 3 openings 1.70 × 3.20 m centred at u 19.37 / 23.22 / 27.07. They
  must line up exactly with the exterior doors (already true in r0: keep the `xs` logic).
- Side walls u 17.37 / 29.07: closed (no evidence of openings; the corridors leave from the foyer behind the doors). Mahogany wainscot/panelling continues from the door wall (photo003 shows panelling at both image edges).
- Steps: 5 risers × 0.16, treads 0.33, top landing 0.6 m; the top edge at v 10.0; full lobby width; dark green-black marble
  first riser (no flush floor strip, r1) – photo003.
- Door wall at v 10.0–10.3 from y 2.55 (1.75 + 5 × 0.165 ≈ 2.57: use plan values): 3 glazed double doors (pair 2.0 m,
  height 2.45 assumed) centred at u 20.22 / 23.22 / 26.22 (pitch 3.0 m, measured on photo003 with a 0.91 m door leaf as
  scale; NOT the exterior bay pitch). Mahogany stiles (dark), brass kick plates 0.29 m, brass push bar at 1.15 m, vertical
  brass pulls 1.0–1.27 m. Between the pairs: 1.0 m mahogany piers with 2 small dark vent slots at 1.72 / 1.88 m. Mahogany
  panelling continues above and to both side walls (photo003). All values are in plan.json → blackman_doors.
- 2 brass handrails (posts + rail) down the steps at u 21.72 / 24.72 (on the pier centres; plan.json `rails_u`, r1 fit).
- The first riser is dark green-black marble (the "base band" in photo003); the other risers and treads are light marble.
- King Husky: plinth 0.78 × 0.78 × 0.57 m black/green veined marble at (u 23.22, v 4.82), dog ~1.40 m (plan.json, r1 photo fit); seated husky ~1.1 m tall, facing north
  (toward the entrance). Model a recognisable low-poly seated dog (≤ 3k tris), bronze, nose region in brass (polished).
- Colliders: front-wall piers between the doors, side walls (not the openings), the door-wall piers (the 3 Blackman door
  openings stay walkable into the foyer zone: model the leaves as glazed doors standing open or as a passable frame), the plinth.
  Walkables: lobby floor, STAIR for the steps, landing.

## Photos
- photo003 (NGN, reference only): `research/raw/interiors/ell-hall/photos/ngn_040122_MM_Ell_Hall_Husky_003.jpg`. The viewpoint
  is about (u 23.22, v 2.2), camera height about 1.75 + 1.1, looking south (yaw ≈ 206.6), horizontal FOV ≈ 50°: find the
  exact one by matching the step edges and door bays. Main compare.
- photo009: husky head close-up (shape and colour of the bronze).

## Acceptance (lead review, written to review-lobby.md)
1. The compare with photo003 from the matched viewpoint: step count, step width (wall to wall), 3 door bays + piers
   widths, kick-plate/pull/rail positions and colours match within about 10 % in image space.
2. Entrance openings coincide with the exterior doors (integration shot from outside on the terrace looking in, with
   `--only=ground,buildings,ell-hall`).
3. Walk test: STAIR and WALK ok (feet at 1.75 on the floor, 2.55 on the landing), and colliders block walls and the plinth.
4. Top-down shot (pitch -89) of the lobby: walls on the plan.json lines. ≤ 15k tris for the zone; no z-fighting (no coplanar faces with each other or with the exterior); materials only from M.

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
