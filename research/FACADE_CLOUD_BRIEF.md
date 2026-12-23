# Cloud facade session brief

You are a cloud session in the facade campaign. Your prompt names your building slugs; you own only those.
The lead session reviews and merges your branch.

## 0. Setup (your container is fresh)
```bash
bash tools/blender/setup.sh
npm ci
pip install -q numpy opencv-python-headless shapely pyproj scipy matplotlib
node tools/build.mjs --out=.agent/check
```
Chromium and Playwright are pre-installed. Don't reinstall them.

## 1. Read, then follow exactly
1. `.claude/skills/neu-campus-workflow/SKILL.md` (the whole loop and the rules)
2. `research/FACADE_CAMPAIGN.md` (the facade standard and budgets)
3. the `photo-to-model` and `blender-model` skills

Then run the loop for each of your buildings: references → rectify/measure → `facades.py` (headless Blender) →
GLB → same-pose compares → element check.

## 2. Hard rules
- **Images:**
  - No Google imagery or APIs of any kind. Never use the `GOOGLE_MAPS_API_KEY` environment variable.
  - References come from Mapillary (`fetch_mapillary.py`; the token is injected by the proxy, so never add an auth
    header), Wikimedia Commons, and the BPDA ortho/massing. Esri is reference only: never commit it and never put it
    into a compare.
- **Your files only:**
  - `assets/blender/<region>/<slug>.blend` and `assets/glb/<region>/<slug>.glb`
  - `src/world/b/<region>/<slug>.js` (keep the existing labels, POIs and doors)
  - `research/buildings/<slug>/**`

  Run `node tools/gen-registry.mjs` locally to test, but **do not commit** `src/world/b/_registry.js` or
  `src/world/b/_glb.js`; the lead regenerates them on merge. Don't touch tools/, src/core/, or other buildings.
- **Attribution:** write your lines to `research/buildings/<slug>/ATTRIBUTION.part.md`, not
  `research/ATTRIBUTION.md`. The lead folds them in.
- **Compares:** put them in `research/buildings/<slug>/compare/` (committed, unlike gitignored `refs/`). One per main
  facade: Mapillary or Commons photo vs game at the same pose (`tools/shot.mjs ... --exact`). Caption each with the
  source image id, licence, and the game pose.
- **Budgets** (from FACADE_CAMPAIGN.md): ≤80k tris for a large building, ≤40k medium, ≤20k small, and no more than
  about +15 draw calls per building. Measure before and after.

## 3. Finish
- **Commit and push:** commit only your files and push to your branch (the outcome branch the session was started
  with). Retry pushes on network errors.
- **Write `research/buildings/<slug>/spec.md` for each building**, covering:
  - the measurements;
  - which facades had references;
  - **which facades had none.** Don't invent them; list them so the lead can ask the owner for photos.
- **Final message:** a short report per building with files, tris/draw calls before and after, compare paths, and
  missing references.
