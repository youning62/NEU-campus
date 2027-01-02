# Weapon skins, content phase: rules for every skins agent (read all of this first)

## 1. The owner's requests (verbatim)

> 另外，给游戏里三把刀每把刀设计二十种皮肤。参考 CS 和瓦罗兰特。需要分四个等级。C的十把，B 级的五把，A 级的五把。C 级的就参考 CSGO，B 级和 A 级参考瓦罗兰特，A 级要求对标瓦罗兰特的最高等级的皮肤要有特效、音效之类的。并且有特殊检视。B 级也去对标瓦罗兰特较次一点的皮肤，但是也需要有一点特效。把这个东西做好了，不然你会受到惩罚。
>
> 再包括狙击枪也涉及二十种皮肤，同理
>
> A 级要有击杀特效和音效。

What this means in practice:
- **Reference tiers.** "Reference" means the quality tier of a classic tactical shooter's knife finishes (C) and a hero
  shooter's premium bundles (B / A). Never copy them.
- **B tier:** clearly animated, with a little effect on draw, swing/shot and inspect.
- **A tier:** top tier. It has:
  - an animated finish;
  - its own draw effect and sound;
  - an attack/shot sound layer;
  - a **special inspect** per weapon;
  - a **kill effect and kill sound** that escalates with the streak.

## 2. Where things are

- **Worktree:** `/tmp/claude-0/s/457294319962/scratchpad/wt18c`. It is at commit 62e97bb plus the uncommitted skins
  framework; the same framework is now also in the integration worktree `rb`, pending commit.
- **Framework:** `src/modes/sniper/skins/`. Read it and understand it before writing anything:
  - `DESIGN.md` is the design, including the theme table and the kill-effects table;
  - the `README.md` section "皮肤 Skins" covers how to add a theme;
  - `themes/b01-neon-night.js` and `themes/a01-husky-spirit.js` are the reference implementations;
  - `system.js` and `effects.js` hold the ctx API, `material.js` the shader, `paint.js` the painters, `inspect.js` the
    flourishes, `killfx.js` the banner, `sound.js` the audio.
- **Placeholders:** each B02–B05 and A02–A05 theme has its own file, e.g. `themes/b02-glacier.js`. Today it re-exports a
  first-pass finish from `themes/wip.js`. Replace that file's content with your full theme, and stop importing
  `wip.js` there. Never edit `wip.js` or `registry.js`; the lead cleans them up.
- **Prior agent's tools:** `/tmp/claude-0/s/457294319962/scratchpad/skins/tools/`. `shots.mjs` makes contact sheets,
  draw/inspect/attack sequences, kill shots and third-person shots; `compose.mjs` builds sheets; there are also `net.mjs`,
  `gold.mjs`, `windup-smoke.mjs` and `perf-panel.mjs`. Example outputs are in
  `/tmp/claude-0/s/457294319962/scratchpad/skins/shots/`. Copy the tools into your scratch and adapt them; don't
  edit the originals.
- **Test page:** `dev.html?mode=sniper&sniperseed=7&snipermute=1&skin_rifle=A02&skin_m9=B03&skin_bf=..&skin_kb=..`
  (file://).
  - Wait for `window.__ready` and `window.__sniper.knivesReady`.
  - Hooks: `window.__sniper.skins` (list, get, set, preview, demo, stats) plus the existing `__sniper` API (manual,
    step, start, equip, inspect, attack, freezeBots, god, input, knifeRig, state, renderNow).
  - Key B opens the picker.

## 3. Rules

- **Originality.** Every name, pattern, emblem, effect and sound is our own.
  - Never use another game's skin, bundle or collection names, logos, patterns or signature effect designs.
  - Never name those games anywhere in code, comments, UI, docs or file names.
  - No brand names, no personal data, no model names.
- **Weapon only.** Arms, sleeves, gloves and hands never change (owner: 手臂不能变).
  - The airdrop gold look wins while it is on and gives the skin back afterwards.
  - Bots' and other players' third-person weapons show the base finish and glow.
- **Owner-approved motions must not change:**
  - the butterfly inspect cut 8.67–12.31 s;
  - butterfly draw/inspect +20 %;
  - the M9 spin draw;
  - the knife draw wind-up (no attack until the draw has played through).

  Draw effects and special inspects ride on top of the existing clips and timings. The flourish keeps the hand on the
  weapon.
- **Performance** (DESIGN.md "Rules"):
  - textures are canvas-painted once, at most 512², cached, and freed when unused;
  - no new shader program at select, draw, inspect, panel or kill time (warm-up covers it);
  - particles are pooled, with no per-frame allocations;
  - effects add at most 4 draw calls in total, kill effects included;
  - the default look costs nothing.
- **Sound:** synthesised on the knife audio engine (WebAudio), original, pleasant, never harsh or clipping, and mixed
  below the shot.
  - Check loudness: render offline if you can, or measure peak/RMS through an AnalyserNode in a test page.
  - Keep kill sounds for the killer only, escalating with the streak (1 → 5+).
- **Keys:** no Ctrl bindings, no browser-reserved function keys.
- **Network:** theme ids are already synced (20-bit code). The world kill effect runs from the replicated `hit` event on
  every client. Don't break `net.mjs`.

## 4. Machine and worktree protocol

- **Two agents share wt18c,** each owning different files (your brief lists yours).
  - Edit only your files.
  - No git writes of any kind: no commit, push, add, stash, checkout, reset, restore or clean.
  - Keep your files buildable at all times.
- **Lock:** run every build and browser run as `flock /tmp/claude-0/s/457294319962/scratchpad/game2.lock <cmd>`.
  - This is the skins lane; the campus agents use `game.lock`.
  - Lock per command; never hold it across a long sequence.
  - Put `timeout` in front of every browser command inside the lock.
  - At most ONE job queued or running per agent on this lane at a time (perf agents share it too).
  - A test that opens two game pages (net tests) needs two browsers' memory: hold both locks, always in this order:
    `flock …/game.lock flock …/game2.lock timeout 1200 node …`.
  - Kill only PIDs you started; never pkill by pattern.
- **Resources:** 4 CPUs, 16 GB RAM, about 8 GB of disk shared by everyone.
  - Keep one build per agent: `cd wt18c && node tools/build.mjs --out=<your scratch>/build` (about 180 MB).
  - Save shots as PNG/JPG, delete intermediates, and keep scratch under 1.5 GB.
  - The harness stops background commands after 30 minutes, so split long capture runs into phases.
- **Untrusted downloads:** you should not need any. If you do, put each in its own directory and run Python with `-I`.

## 5. Deliverables

- **Shots:** for each of your themes, on each of the 4 weapons:
  - the contact-sheet cell (idle plus turntable);
  - draw ×3, inspect ×3, attack or shot ×2;
  - for A themes, kill frames (rifle kill, knife kill, a bot's kill) and the banner.
- **Sheets:** one contact sheet per weapon showing all 21 looks, with your themes no longer marked WIP.
- **Checks:**
  - 0 console errors;
  - no new programs when cycling looks;
  - draw calls and particle peaks within budget;
  - gold precedence still holds;
  - `windup-smoke` still 26/26;
  - `net.mjs` passes (A agent).
- **`<your scratch>/REPORT.md`:**
  - per theme: the finish, draw, inspect, kill and sound design, with file names;
  - perf numbers;
  - test results;
  - shot paths;
  - known issues;
  - requests for the other agent or the lead.
- **Final message:** a short summary plus the path to `REPORT.md`.
