# Knife harness

A small page that runs the real Sniper Duel viewmodel and knife modules over a plain test world (sky, checker
ground, a few boxes, the same hemi + sun lights the game copies into the viewmodel scene). It loads in about a second,
so per-knife work never needs the 140 MB campus build.

## Build

```bash
node tools/knife-harness/build.mjs --out=.agent/kh
node tools/knife-harness/build.mjs --out=.agent/kh-karambit --only=karambit   # other two knives taken from git HEAD
```

`--only=<id>` (m9 | butterfly | karambit) bundles the other two knives (module file, `anim.json`, GLB) from git HEAD,
so a knife owner never sees another owner's unfinished edits while three passes run in one tree.

Open `.agent/kh/index.html` (file:// works). Query parameters:
`knife=m9|butterfly|karambit`, `manual=1` (fixed-step clock), `mute=1`, `lock=0` (no pointer lock), `box=0`
(hide the composition overlay), `panel=1` (debug panel open), `dpr=`, `bg=`, `seed=`, `shirt=`.

Keys as in the game: 1 rifle, 2 / 3 knives, Q previous weapon, F inspect, R return, mouse attack (left light,
right heavy), WASD + Shift + Space for sway / bob / jump, B overlay on/off, P pause. F8 toggles the debug panel.

The overlay draws the composition box from `viewmodelConfig.ts` (green), the measured hand + knife box (white),
the blade-tip dot and the fist dot.

## Scripted shots (Playwright)

```bash
flock <scratch>/game.lock node tools/knife-harness/shoot.mjs --page=.agent/kh/index.html --knife=karambit --out=DIR \
  --still=idle@0,draw@0.4,inspect@1.2 --sheet=draw,inspect --timeline=idle,draw,inspect,inspect_return \
  --audio=KB_deploy,KB_inspect --sound=whoosh,grip
```

Writes PNG stills, contact sheets, `timeline-<anim>.json` (per-frame composition + worst case: tip off screen,
lowest tip y, highest top edge, leftmost edge, largest area), WAV renders of clips and single sounds
(offline, the same engine as the game) and `report.json`.

## `window.KH` (for your own scripts)

`ready` (promise), `manual(on)`, `step(n)`, `renderNow()`, `key(code, down)`, `act(name)`, `select(id)`,
`pose(id, anim, t, variant)` (exact still, no blends), `state()`, `measure()` (composition + `checkComposition`),
`timeline(id, anim, {fps, variant})`, `clipAudio(clip)`, `soundAudio(key, name)`, `patternAudio(events)`
(each returns `{ wav: base64, peak, stats }`), `panel`.
