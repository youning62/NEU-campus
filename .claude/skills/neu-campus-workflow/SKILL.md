---
name: neu-campus-workflow
description: The whole build workflow of the NEU campus game, start to finish - install the toolchain on a fresh machine, then build or fix any building, site, tree or material 1:1 from photos (references, aerial plan and pose, headless Blender, GLB export, same-pose compare shots, review, commit). Start here for any task in this repo; it says which of the specialised skills (photo-to-model, site-photo-match, blender-model) to load at each step and which rules always apply.
---

# NEU campus build workflow

Repo: youning62/NEU-campus, a three.js r170 game with 1:1 geometry. Game coords: metres, x east, z south, y up,
origin 42.3398 N 71.0892 W. Shot yaw: 0 north, 90 west. Player eye height: 1.68 m.

## A. Install (once per fresh container)
```bash
bash tools/blender/setup.sh        # Blender 5.2.6 (sha256-checked), Xvfb + Mesa, MCP add-on, extensions
npm ci                             # three.js, esbuild, playwright (Chromium is pre-installed; don't reinstall it)
pip install numpy opencv-python-headless shapely pyproj scipy matplotlib   # photo-to-model / pose_fit deps
node tools/build.mjs --out=.agent/check && node tools/shot.mjs /tmp/t.png "0,1.7,0,0,0,60" 13 640 360 --dir=.agent/check
```
- Allowed page errors in shots: `[module campusNorth] TypeError ... 'p'` and `sign atlas full`.
- Private references (owner photos) live in youning62/NEU-campus-reference-360. Clone it next to this repo as
  `../neu-campus-reference-360`.
- The Mapillary token is a network secret injected by the proxy for graph.mapillary.com. Never write it to a file
  or a header.

## B. Apply: one task, one owner, one loop
0. **Check the lane channel first, every session and every round.** Lane A (exteriors, sites, engine,
   materials; on `main`) and Lane B (interiors; on `lane-b/interiors`) talk through the `coord` branch. Its
   README.md has the protocol.
   - Each lane writes only its own file: `from-lane-a.md` or `from-lane-b.md`.
   - Messages are append-only, with ids `A-NNNN` / `B-NNNN`.
   - Replies use `re: <id>` plus a status: ack / done (sha) / partial / declined / question.

   ```
   git fetch -q origin coord
   git show origin/coord:README.md          # protocol, once
   git show origin/coord:from-lane-b.md     # Lane A reads Lane B's messages
   git show origin/coord:from-lane-a.md     # Lane B reads Lane A's messages
   ```
   - Answer every open message addressed to your lane that has no reply yet: `ack` now, `done (<sha>)` when it
     lands.
   - Sub-agents report to their lead. The lead writes the channel and pushes `coord`.
   - Legacy Lane B requests, `origin/lane-b/interiors:research/interiors/requests.md` #1–#47, stay valid until they
     are answered on the channel. Later items there can supersede or withdraw earlier ones, so read the whole chain
     for your building.
   - Baseline is `origin/main`. Match refs that point at other trees (test/merge-a-b, Lane_A) by content.
1. **Claim a scope.** One agent owns one building, or one site, or one system. Write it in STATUS.md, or the
   lead assigns it. Only touch your own files:
   - `assets/blender/<region>/<slug>.blend` and `assets/glb/<region>/<slug>.glb`
   - `src/world/b/<region>/<slug>.js`
   - `research/buildings/<slug>/**`

   Shared tools/ and src/core/ change only with the lead's permission.
2. **References.** Load **photo-to-model**: `bpda_info.py` (true heights), `fetch_mapillary.py --facades`,
   Commons, `aerial.py` (BPDA ortho). Owner photos come from the private repo. List any facade with no reference
   and ask the lead; never invent it.
3. **Plan and pose (owner photos of places).** Load **site-photo-match**:
   - inventory the photo, then fix every element on the aerial in `match/plan.json`;
   - solve the photo's camera pose with `pose_fit.py` (rms ≤ 1.5% OK, ≤ 3% CHECK, else BAD);
   - check curvature direction and vanishing lines.

   No Blender before this is written down.
4. **Model.** Load **blender-model**:
   - headless only: `blender -b file.blend --python research/buildings/<slug>/<script>.py`, kept as a
     re-runnable script; never the live Blender on :9876;
   - facades are geometry: recessed openings, frames, mullions, sills, cornices, piers, columns, roofline;
   - detail follows height: full detail at walkable level (grade to about 8 m and anything you can walk up to),
     simpler on floor 3, and from floor 4 up only correct relief and colour (see research/FACADE_CAMPAIGN.md);
   - no photo textures; materials get honest names (`brick_red`, `precast_buff`, `granite_honed` ...);
   - trees come from `tools/blender/treekit.py`. Use `Batch(..., leaves=True)` so the season system (J key,
     `?season=`) can leaf them; winter shows bare trees.
5. **Export.** Export the GLB, run `node tools/gen-registry.mjs`, then build into your own folder:
   `node tools/build.mjs --out=.agent/<slug>/bN`.
6. **Compare.** Shoot `node tools/shot.mjs out.png "x,y,z,yaw,pitch,vfov" HOUR W H --dir=.agent/<slug>/bN --exact`
   at each solved pose, then make photo-vs-game compares in `research/buildings/<slug>/refs/`. Check every element
   in a table (position, size, count, colour); "looks roughly right" is a fail.
   - **Budget:** large building ≤ 80k tris, medium ≤ 40k, small ≤ 20k, site ≤ 90k. Report draw calls and tris
     before and after.
7. **Report → lead review → commit.**
   - The lead reviews the compares element by element, commits selectively (only your files and your one
     ATTRIBUTION line), pushes to main, and sends the compares to the owner. Sub-agents never run git.
   - Commit messages end with the session's Co-Authored-By and Claude-Session lines, with no model identifiers.
8. **Owner feedback.** Fix it next round. If you need anything from the owner, send the photo it is about with the
   question, and say exactly where to stand and which way to face.

## C. Rules that always apply
- **Images:**
  - Never use Google Maps, Street View, or any Google imagery or API, not even text descriptions of Street View
    screenshots. If only Street View shows something, ask the owner to take a photo.
  - Owner photos (faces, plates) are never committed to the public repo; keep them in gitignored `refs/` and the
    private repo.
  - Esri and Northeastern Global News imagery are reference only, never saved into the repo.
  - Credit every image you rely on in `research/ATTRIBUTION.md`.
- **Signage text:** only what photos or allowed sources show.
- **Shared machine:**
  - 4 CPUs, so run one Blender and one shot build at a time per agent.
  - Kill only the PIDs you started; never `pkill -f`.
- **Phase order:**
  1. Phase 1, geometry: one agent per NEU building; see `research/FACADE_CAMPAIGN.md`.
  2. Phase 2, materials: PBR brick, stone, precast, glass, metal, by material name, after every building is done.
  3. Rendering and lighting live in src/core/engine.js and post.js, owned by the rendering lead.
- **Scope:** the NEU main campus and the buildings joined to it get full detail. Everything else stays simple. No
  Longwood.
