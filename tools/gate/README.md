# Geometry gate + multi-shot tools

Copies of the scratch tools used to enforce the owner's rule "不准改任何现有结构" (no structural changes in
appearance-only passes). They default to paths under `.agent/mat/` (local scratch, not in git), so copy them there first:

```
mkdir -p .agent/mat && cp tools/gate/* .agent/mat/
flock <scratch>/game.lock node .agent/mat/geomgate.mjs --check --build=.agent/mat/b   # exit 1 on any difference
```

- `geom-baseline.json`: baseline recorded at commit `ee54bb5`. A `--check` lists every GLB triangle change, runtime
  collider/walkable change and scene-geometry change against it. Owner-approved differences are listed in the
  CURRENT STATE box of `HANDOFF.md`; anything else is a regression.
- `mshot.mjs`: headless multi-camera screenshots of a build (`--dir=<build> --cams=<json> --out=<dir> --t=<hour>
  "--q=season=winter&quality=high"`). Camera files are `{note, cams:[{name, cam:[x,y,z,yawDeg,pitchDeg]}]}`.
