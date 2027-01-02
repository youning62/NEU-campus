# 狙击对局 Sniper Duel

A low-poly, goofy sniper-and-knife deathmatch on the NEU campus, in **Krentzman Quad**. All characters, weapons, animations, sounds and UI are original: everything is procedural geometry and WebAudio synthesis, with no downloaded models or audio. The first-person knife arm (glove, three knives, every clip) is built by our own headless Blender scripts from JSON timing tables, one module per knife (see [Knives](#刀具-knives-v3)). It runs from `file://` inside the single bundled `game.js`.

- **Start it:** press `M` and pick **模式 Mode → 狙击对局**, or open the game with `?mode=sniper`.
- **Leave it:** pick **校园漫游** in the same menu, click **退出 Leave** in the lobby, the results screen or the training-range panel, or teleport anywhere. You are put back where you were walking.
- **Practise:** the lobby's **🎯 训练场 Training range** button (or `?mode=sniper&training=1`) opens a single-player range with targets from 10 to 70 m, see [训练场 Training range](#训练场-training-range).

## Controls

| Key | Action |
|---|---|
| `W A S D` | Move |
| `Space` | Jump |
| `C` | Crouch (no Ctrl: Ctrl+W closes the browser tab on Windows) |
| `Shift` | Walk. When scoped, it also holds your breath (about 4 s, then the sway gets worse for a moment) |
| Left mouse button (click on a trackpad) | Fire the sniper, or a light knife slash. Hold it to keep slashing (only after a click that started a slash). A knife cannot attack until its draw has played through (切刀前摇, see Knives) |
| Right mouse button | Sniper: hold to scope. Knife: heavy attack |
| `E` | Sniper: scope on/off, so you can play on a trackpad. Knife: heavy attack. `E` is only bound while the mode is on |
| `1` | Sniper |
| `Q` | Previous weapon: sniper ↔ your last knife (with its deploy), at any moment, mid-deploy too. During 影刃疾走 Shadow Sprint (knife only) and with `?qmode=next`: the next knife type |
| `2` / `3` | Knife. From the sniper: your last knife, with its deploy. Pressed again with a knife out: the next knife type (M9 bayonet → butterfly → karambit → M9), with its own deploy |
| Scroll wheel | Cycle all four weapons: sniper → M9 → butterfly → karambit |
| `R` | Sniper: reload (5-round magazine; it also reloads by itself when empty). Knife: during an inspect, the knife's own move back to the ready pose; after a slash has hit: straight back to idle. During a deploy `R` does nothing (the deploy always plays through) |
| `F` | Inspect (again during an inspect or its return: restart it). `F` in the first ~0.13 s of a deploy is remembered and starts the inspect right then |
| `F8` | Knife debug panel (live position / angle / size / FOV of the knife in hand, its options and timing, sound preview, copy JSON) |
| `Shift` / `F` during 影刃疾走 Shadow Sprint | Dash (instead of walk / inspect), see [Airdrop](#空投-airdrop) |
| `F9` | Airdrop debug panel |
| `F7` | Sound panel, tabs **枪声 Shot** (the 10 rifle sound styles: ▶ preview, the shot as in the game, no bolt sound since v18h) and **爪刀 / 蝴蝶刀 / M9** (the 10 sound styles of each knife: ▶ 切刀 the draw, 检视 the inspect), each with 选用 Use. Opened with a knife in hand it shows that knife's tab. Works in the lobby, in a match and in the training range; the mouse is released while it is open (`F7` / `✕` closes it and takes the mouse back, `Esc` closes it). See [枪声 Shot sounds](#枪声-shot-sounds) and [刀声 Knife sounds](#刀声-knife-sounds) |
| `B` | Skin panel: 21 looks for each of the four weapons with a 3D preview, 选用 Equip (saved, seen by other players). Works in the lobby, in a match and in the training range; the mouse is released while it is open (`B` / `✕` closes it and takes the mouse back, `Esc` closes it). See [皮肤 Skins](#皮肤-skins) |
| `Backspace` | Training range only: reset (stats to zero, every target and you back on your spot, full magazine) |
| `Tab` (hold) | Scoreboard (`` ` `` works too). During a match `Tab` belongs to the scoreboard (also under pointer lock); in the lobby it still opens the campus menu. `Tab` never moves the browser focus while the mode is on |
| `H` | Show/hide the help overlay |
| `Esc` | Release the mouse. In single player this pauses; click to resume |
| `M` | Campus menu (map, teleport, mode switch) |

There is no crosshair when you hip-fire the sniper. That is on purpose: a no-scope is a gamble.

## Rules

- **Mode:** free-for-all deathmatch. The match ends at the score target (5, 10 or 20 points; a kill is worth 1, airdrop kills 2, see [Airdrop](#空投-airdrop)) or when the timer runs out (2, 5 or 10 min). The scoreboard ranks by score, then kills. You respawn 3 s after dying, at the spawn point farthest from living enemies.
- **Health:** 100 HP.
- **Sniper:** 100 damage, multiplied by the body part hit. Head ×2.5 (separate head hitbox: a sphere of radius 0.185 m on the 0.165 m head ball), body ×1, upper arm ×0.65, forearm ×0.55, thigh ×0.75, shin ×0.6.
  - After each shot the bolt cycles. The cooldown is 1.2 s (`SNIPER.cooldown` in `weapons/sniper.js`), and you cannot fire during it.
  - Magazine: 5 rounds (`SNIPER.mag`; `0` = endless, no reloads). `R` reloads early; an empty magazine reloads by itself once the bolt has cycled. A reload takes 2.3 s (old magazine out, new one in at 1.18 s, bolt worked), blocks the scope, and a switch cancels it (rounds are only refilled when the new magazine seats). You respawn with a full magazine. The airdrop rifles (Heavy / Pulse) bring their own 3 rounds and suspend the magazine until they are used up.
  - Hip-fire and moving add spread. Scoped and still is pin-point.
- **Knives:**
  - Light attack: 38 damage, 90 as a backstab.
  - Heavy attack: 65 damage, 180 as a backstab, which always kills.
  - A backstab means you are behind the victim, who is facing away. All melee values are in `KNIFE` in `weapons/knives.js`.
  - Three knife types (real-world types, original models): M9-type bayonet, butterfly knife, karambit. They differ in their deploy / inspect animations and sounds, not in damage.
- **Callouts:** 爆头 HEADSHOT, 盲狙 NO-SCOPE (kill while not scoped), 空中击杀 AIRBORNE (shooter or victim in the air), 背刺 BACKSTAB, and kill streaks.

### Bots

- **Count and difficulty:** 1–5 bots, each easy, normal or hard. The difficulty sets reaction time, aim error, turn rate, how often a bot aims for the head and how keen it is on knives.
- **Behaviour:** they patrol the lanes, scope and shoot, run to cover behind the props, crouch, peek out, hunt where they last saw you, and charge with knives at close range. A head shot aims at the target's real (animated) head joint, so it works on crouched and scoped players too.

### Characters

Round-bodied cartoon people: a bean torso (0.5 m wide), a round head with googly eyes, nose, mouth and a team beanie with a pompom, mitten gloves and big shoes. The head ball is clearly smaller than the torso (radius 0.165 m, 0.33 m across; owner 2026-12-31, it was 0.27 m). A standing player is about 2.05 m to the top of the pompom, the head centre at 1.68 m. Every head part is laid out once and scaled with `DIM.headR` (`characters.js`); the head hitbox (`hitreg.js`, radius `DIM.headR` + 0.02) and the ragdoll's head particle (`ragdoll.js`) read the same number.

## 枪声 Shot sounds

Ten rifle report styles, all synthesised in code with WebAudio (noise bursts, swept oscillators, filters, generated reverbs and delay lines; no samples, no files). Pick one with the lobby's **枪声 Shot sound** row (▶ 试听 Preview) or the `F7` panel in game; the choice is saved in this browser (`localStorage` key `neu-sniper-shotsound-v2`), `?shotsound=1..10` sets it for one visit. With nothing saved the game uses **3 消音器 Suppressed** (the owner's pick, v18h; the key got its `-v2` then, so a choice saved by an older build no longer overrides it).

Only the report plays: since v18h the bolt cycle after each shot is silent (`SNIPER.boltSound: false` in `weapons/sniper.js`, owner's request). The reload keeps its sounds (magazine out, in, and its bolt). Each style still has its own bolt timbre in `audio.js`; set `boltSound: true` to hear it after every shot (and in ▶ preview) again.

| # | Style | Sound |
|---|---|---|
| 1 | 标准 Standard | Crisp crack, low boom, a metallic ring, the quad's reverb and slap echo |
| 2 | 重炮轰鸣 Heavy Boom | Thick blast, sub-bass boom and growl, a long rolling tail in a dark 4.4 s hall; a heavier, lower bolt |
| 3 | 消音器 Suppressed (default) | A muffled "pfft" thump, gas hiss and an action click, almost dry |
| 4 | 山谷回声 Valley Echo | The shot bounces off far hills: two long echoes (left / right), each pass darker |
| 5 | 城市峡谷 Urban Canyon | Sharp crack with dense short slaps off facades on both sides plus a flutter echo |
| 6 | 室内耳鸣 Indoor Ring | Deafening shot in a small bright room, then a ringing in the ears (own shots only) |
| 7 | 远方闷响 Distant Rumble | A thin supersonic crack first, a muffled thump 0.24 s later, then rumble |
| 8 | 电磁轨道 Rail Zap | Sci-fi: falling sawtooth zap, beating zing, sub thoom, crackle, stereo ping-pong echo; a servo-whirr bolt |
| 9 | 复古8位 Retro 8-bit | 1-bit noise burst and stepped square-wave drop with a chiptune echo; blip bolt |
| 10 | 卡通啵 Cartoon Pop | Cork pop, cork thud and a springy boing (its bolt, a slide whistle and wood block, is silent while `boltSound` is off) |

- Other players' shots (bots, friends) use **your** style, panned and muffled by distance as before. The airdrop rifles (Heavy / Pulse) go through the same rifle sound, so they follow the style too.
- ▶ preview plays the shot as in the game (plus its bolt cycle only if `SNIPER.boltSound` is on). Starting a new preview fades the previous one out in about 40 ms, so clicking through all ten never stacks voices. Everything ends in the master compressor and then a soft clipper: the output is left alone up to 0.7 and bends smoothly toward full scale above it, so shots that stack (or a burst of previews) never hard-clip. The ten styles are levelled against 标准 Standard (weighted loudness): 重炮轰鸣 Heavy Boom about 2 dB louder, the other six within 2 dB of it, 卡通啵 Cartoon Pop about 4.5 dB and 消音器 Suppressed about 7.5 dB quieter on purpose.

## 刀声 Knife sounds

v19 (owner: "三把刀都给我十种切刀的声音"): every knife has **10 sound styles**. The style covers all of that knife's foley: the draw (切刀, what the owner asked for), the inspect and the lock-ins. Everything is synthesised with WebAudio in `knives/foley/` (no samples, no files). Pick in the lobby's **刀声 Knife sound** rows (one select + ▶ 切刀 Draw per knife) or in the `F7` panel's knife tabs (▶ 切刀 previews the draw clip's sounds, 检视 the inspect clip's, both on the clip's own timing); the choice is saved in this browser (`localStorage` keys `neu-sniper-knifesound-KB` / `-BF` / `-M9`), `?kbsound=` / `?bfsound=` / `?m9sound=1..10` (or a style id) set it for one visit. Defaults: 1 of each.

**爪刀 Karambit and M9: the same ten** (`foley/blade-sounds.js`). The owner asked for metal mixed with the blade tearing the air ("金属划破风声"), from crisp to dull, and the same ten for the M9. Every style has both parts: the metal (struck-metal partials with material damping, a shimmer, and a "singing" ring that blooms with the swing and glides a little with the speed) and the air (a pink-noise band swept by the blade speed, an aeolian whistle on the same path, spin pulses, a muffling low-pass). Karambit sounds: unsheathe (steel scrape + the ring blooming), spin (one whoosh per turn of the ring + the singing blade), catch (grip + a metal tick). M9 sounds: whoosh (swing / turn + the singing blade), lock (the fist clamping the handle + a guard clink), drag (sheath scrape, not used by the current draw). The M9 plays every style about 0.8x lower with a bigger grip (`m9Style`).

| # | Style | Sound |
|---|---|---|
| 1 | 清脆银刃 Crisp Silver (default) | The crispest: a bright silver ring, a thin fast whistling whoosh |
| 2 | 锋利风哨 Sharp Whistle | Led by the sharp whistle of the edge in the air, a clear ring |
| 3 | 钢刃轻吟 Singing Blade | A long clear singing ring after the cut, with shimmer |
| 4 | 疾风钢刃 Gale Blade | A stronger gust with spinning pulses, a bright ring |
| 5 | 钢风平衡 Balanced | Half metal, half wind |
| 6 | 旋风钢环 Whirl Ring | The ring whirling: whup-whup pulses, ring friction, a round metal tail |
| 7 | 重刃破风 Heavy Cut | A heavier blade: lower ring, thick whoosh |
| 8 | 低沉风啸 Low Howl | A low howling wind, the metal held back |
| 9 | 厚重闷刃 Thick Muffled | Short muffled metal, a deep full whoosh |
| 10 | 沉闷钝响 Dull Thud | The dullest: a low whump and a blunt metal thunk |

**蝴蝶刀 Butterfly: ten crisp metal-on-metal clacks** (`foley/butterfly-sounds.js`). The owner: the old clack sounded like plastic. It was four 22-34 ms noise bands; now every clack is two struck parts ringing with pure inharmonic partials (free-bar / blade / plate / bell / tine / tube mode tables), 0.05-0.5 s tails from the damping, a sharp contact click, and per style a body knock, a second impact or little bounces. The lock-in is two such hits (bright, then lower) plus the grip; the pivot whoosh carries a faint metal sheen.

| # | Style | Sound |
|---|---|---|
| 1 | 清脆钢片 Crisp Steel (default) | Two steel leaves striking: a clean bright ting, ~0.2 s ring |
| 2 | 钛合金轻响 Titanium Tick | Lighter, brighter, shorter |
| 3 | 清亮长鸣 Long Ring | A clear ringing tail with a slight shimmer |
| 4 | 银铃叮当 Silver Chime | A small silver bell: a pitched ding |
| 5 | 双响咔嚓 Double Clack | Two hits a few ms apart |
| 6 | 碎响铮铮 Rattle | A main hit plus tiny bounces, like loose pins |
| 7 | 高音叮 High Ting | A very high thin ting: the crispest |
| 8 | 厚钢脆响 Heavy Steel | Thicker steel: crisp with some weight |
| 9 | 空心钢柄 Hollow Chime | A hollow handle: a dense clang |
| 10 | 短促脆响 Dry Snap | The shortest metal snap, almost no tail |

**Levels.** Each style has trims (`lv` in `blade-sounds.js`, `level` in `butterfly-sounds.js`) measured offline (OfflineAudioContext through the game's real audio chain, A-weighted LAmax over 50 ms windows) so switching style does not change the loudness: karambit draw -22 to -23 dBFS (as before v19), M9 draw -25 to -26 (about 5 dB louder than the old low whoosh, so the wind and metal are heard), butterfly clack -29 to -31 (about 5 dB louder than the old plastic clack). The grip sounds keep their own weight (the dull styles land harder). The engine's top roll-off moved from 9.5 to 13 kHz so the crisp partials come through, and it now allows 10 voices at once (long rings overlap in the butterfly inspect). Tuning a style: edit its `p` entry; the mode tables, whoosh and ring recipes are in `foley/kit.js`.

## 皮肤 Skins

Owner 2027-01-01: every weapon gets 20 skins in tiers (C 十把, B 五把, A 五把) on top of today's look, so **21 looks per weapon** for the sniper, the M9, the butterfly and the karambit. Every name, pattern, emblem and effect is our own, built around Boston and the campus; the design brief with all 20 themes is [`skins/DESIGN.md`](skins/DESIGN.md). Skins change the **weapon only**, never the arms, sleeves, gloves or hands.

**Using it.** Press `B` (in the lobby, a match or the training range) or the lobby's **🎨 选择皮肤 Choose skins** button. Tabs 狙击枪 / M9 / 蝴蝶刀 / 爪刀, 21 cards per weapon grouped by tier (tier badge, swatch, 中文 / English name, icons ✦ effects, ♪ sound, ⟳ special inspect, ☠ kill effect). A click shows the card on the 3D turntable on the right, **选用 Equip** (or a double click) keeps it, **▶ 演示 Demo** plays the draw and, for A skins, the special-inspect effects on the turntable. The mouse is released while the panel is open (a single-player round pauses); `B`, `✕` or `Esc` close it. The choice is saved in this browser (`localStorage` keys `neu-sniper-skin-rifle` / `-M9` / `-BF` / `-KB`); `?skin_rifle=` / `?skin_m9=` / `?skin_bf=` / `?skin_kb=` with an id (`C03`, `B01`, `A01`, …, `default`) set it for one visit. Other players see your skin on your third-person weapon (the base finish, with the B / A glow); bots wear a seeded random set (about 15 % default, 50 % C, 23 % B, 12 % A per weapon).

| Tier | Looks | What it has |
|---|---|---|
| 默认 Default | 1 | today's look (the original materials: nothing added) |
| C 经典 Classic | C01–C10 | static finish: procedural texture + roughness / metalness |
| B 精品 Premium | B01–B05 | animated glow in the finish, a glow sweep + sparks on the draw, a coloured swing trail (knives) / tracer and muzzle flash (rifle), an equip shimmer sound; glow bands run along the weapon during the inspect |
| A 至臻 Elite | A01–A05 | everything in B plus the theme's own draw effect and sound, a sound layer on every shot / slash, a **special inspect** (effects + sounds on the inspect's own clock and one flourish move, per weapon) and a **kill effect + kill sound** (world effect at the victim for everyone; banner, kill-feed emblem, edge tint and a streak-escalating sound for the killer) |

| id | 中文 | English | status |
|---|---|---|---|
| C01–C10 | 石墨哑光, 红砖, 花岗岩, 查尔斯河, 芬斯秋叶, 雪泥迷彩, 绿线, 铜绿, 回火蓝, 赤黑数码 | Graphite Matte, Campus Brick, Kerb Granite, Charles River, Fens Foliage, Slush Camo, Green Line, Copper Patina, Temper Blue, Red-Black Digital | done, all four weapons |
| B01 | 霓虹夜 | Neon Night | done: black body, pink / cyan neon lines that pulse, pink–cyan trails, pink tracer |
| B02 | 冰川 | Glacier | done: deep glacier ice with fracture planes at two depths (parallax), frost crystals and bubbles, a slow cold glow; wisps of cold mist curl off on the draw; inspect: frost grows band by band, then a glint runs up and pings at the tip |
| B03 | 熔岩 | Magma | done: glossy obsidian split by molten cracks that breathe from grip to tip; a heat sweep and embers on the draw; inspect: the cracks flare in a wave from grip to tip, embers puff off grip and tip |
| B04 | 电路 | Circuit | done: a green circuit board (traces, vias, pads, a chip footprint, gold plating) with light pulses running along the live traces; a boot-up pulse on the draw; inspect: data pulses race along the traces |
| B05 | 极光 | Aurora | done: aurora curtains folding through a starry navy night, drifting over the metal; a shimmer and rising motes on the draw, a teal-to-violet swing trail; inspect: the curtains brighten in one slow swell and drift faster |
| A01 | 哈士奇之魂 | Husky Spirit | done: silver-white frosted metal with ice-blue veins; frost wisps on the draw; special inspect: a spectral husky head forms from frost, howls (synthesised) and bursts into ice shards; kill: frost burst, ice shards and the husky spirit rising from the body |
| A02 | 东北风暴 | Nor'easter | done: storm-slate metal with flickering white lightning veins; an arc runs along the edge on the draw; special inspect: a dark storm cloud gathers over the receiver / hilt, three arcs jump from it into the weapon (the last the whole length, with thunder), snow drifts; a snap on every hit / shot; kill: a storm cloud over the victim, a lightning strike and re-strikes, arcs crawling over the ground, sparks, snow; thunder that rolls longer with the streak |
| A03 | 星海 | Stellar Tide | done: deep space inside the metal (a nebula with parallax, twinkling stars on three depths, tide lines); the weapon forms out of stars on the draw; special inspect: it breaks up into glowing star specks and moves as a shape of stars, a constellation draws itself over it, it re-forms as stardust flies back; a chime on every hit / shot; kill: the victim's outline streams into a small star that flares and scatters stardust, a tide ring rolls over the ground; rising chimes with one more voice per streak step |
| A04 | 熔炉 | Foundry | done: pattern-forged iron with molten weld seams; sparks and a forge glow on the draw; special inspect: the metal heats from the tip back to white, then a quench with steam; kill: a molten splash, bouncing sparks, a glowing pool and steam; an anvil clang that grows with the streak |
| A05 | 全息 | Hologram | done: dark diagrid glass with rainbow panes, glowing frames, scan lines and an iridescent sheen; it materialises from voxels on the draw; special inspect: a scan line, three orbiting rings, drifting glyphs, glitches; kill: the victim turns into voxels that dissolve behind a descending scan line, a scan ring over the ground; a chirp arpeggio that grows with the streak |

**Special inspect (A).** The normal inspect plays untouched (clips, timings and the owner-approved knife motions); on top of it a per-weapon timeline fires the theme's effects and sounds at clip times, and one flourish keeps the hand on the weapon: the rifle tilts and rolls to show its side and scope (the hands ride along), the M9 rolls a full turn about its blade / grip axis, the karambit spins a full turn round its finger ring, the butterfly keeps the owner's GLB clip and adds a blade-axis roll only while the knife is open (measured from its bones each frame). A full turn ends exactly where it started.

**Rules kept.** The airdrop gold look wins while it is on and gives the skin back afterwards (skins write into the gold swap's remembered slot). The default look costs nothing. Textures are painted once on a canvas (at most 512 × 512, 256 or less for most layers, 128 for third-person weapons), cached per layer and disposed when no look uses them. All skin materials share a handful of shader programs (viewmodel / third-person variant × the base material's flat shading and side), compiled when the mode starts and again once the knife rigs are in (the third-person one in the first campus frames), so selecting a skin, drawing a weapon or opening the panel never compiles. Effects are pooled in at most four draw calls, each hidden while empty: one `Points` for the viewmodel and the turntable (400 particles) and one for the world (520; kill effects), each with 48 normal-blended slots in the same draw call (dark clouds, solid dots on bright walls), and one lines mesh per space (bolts, rings and, in the viewmodel, the M9 / karambit swing trail; the butterfly recolours its own GLB trails). The lines blend premultiplied too: bolts and rings are additive, and the trail also covers part of what is behind it (by its strength and its colour's saturation, `fx.trailCover`), so a saturated trail keeps its colour over a bright sky. Measured in the headless test (SwiftShader, 960 × 540): the skin programs cost ~19–37 ms of main-thread time at mode entry; cycling all 21 looks on each weapon, drawing, inspecting and opening the panel compiled **no** new program (`renderer.info.programs` unchanged). Textures with the look on all four weapons (viewmodel, mipmaps included): default 0, C05 +2 / 0.42 MB, B01 +5 / 0.75 MB, A01 +5 / 0.85 MB, four different looks +16 / 3.1 MB; a player's or bot's third-person look adds 1–3 textures of 128 × 128 (~85 KB each). Painting a look takes 30–45 ms once (then cached). Effects: no extra draw call at rest, at most 4 while they play; the busiest special inspect of the 21 looks peaks at about 190 of the 400 viewmodel particles, one kill at 110–135 of the 520 world particles (two overlapping kills about 170), and the lines at about 390 (viewmodel) and 1170 (world) of their 2400 vertices.

**How it works.**
| File | What it does |
|---|---|
| `skins/registry.js` | Tiers, the four weapons, part maps (weapon material / bone → theme layer role), the theme list, selection (URL / localStorage), the 20-bit network code (4 × 5 bits), the bots' random pick |
| `skins/themes/*.js` | One file per theme (or tier): `c-tier.js` (C01–C10), `b01-neon-night.js` … `b05-aurora.js`, `a01-husky-spirit.js`, `a02-noreaster.js`, `a03-stellar-tide.js`, `a04-foundry.js`, `a05-hologram.js`; `wip.js` is the placeholder kit for themes not written yet (no theme uses it now) |
| `skins/paint.js` | Tileable canvas painters: periodic noise, quantile blotches, pixel camo, leaves, waves, bricks, grain, brushed lines, glow lines, veins |
| `skins/textures.js` | Canvas texture cache: paint once, refcount, upload at once, dispose when unused, byte count |
| `skins/material.js` | The skin material: `MeshStandardMaterial` + `onBeforeCompile`, object-space triplanar mapping (no UVs needed, sticks to animated parts), roughness / metalness from a mask, two animated glow masks (pulse, wave, flicker), the draw sweep, inspect run bands, flash, fresnel rim, iridescent sheen, "space" depth with procedural stars and a drifting deep layer, and the timelines dissolve / heat / scan / glitch; third-person variant with per-vertex part colours |
| `skins/apply.js` | Puts skin materials on meshes without fighting overrides (airdrop gold, the knife modules' own gold maps); splits the butterfly GLB's single mesh into parts by bone |
| `skins/effects.js` | Pooled particles in one draw call per space (additive and normal-blended in the same `Points`; kinds: dot, shard, sparkle, atlas sprite, star, voxel, glyph, puff, streak, cloud, wisp; ground bounce, follow / stick / home onto the weapon, fly toward a point, shape slots for spirits), the lines mesh (jagged bolts, rings, the swing ribbon), the sprite atlas, the husky drawing |
| `skins/inspect.js` | Timeline, windows and the four flourish movers |
| `skins/killfx.js` | The killer's banner, edge tint and kill-feed emblem |
| `skins/sound.js` | Registers the shared skin sounds and every theme's sounds on the knife audio engine (key `SKIN`) |
| `skins/panel.js` | The `B` picker |
| `skins/system.js` | The runtime: selection, material cache, viewmodel + third-person application, draw / inspect / swing / shot / kill hooks, the turntable, shader warm-up, stats, test hooks |

Hooks in existing files are marked `// [skins]`: `index.js` (creation, per-frame update, the turntable after the viewmodel pass, tracer colours, shot / swing / kill hooks, the skin code in the input / snapshot / roster, bots' random skins, the lobby action, test hooks, dispose), `hud.js` (lobby button, help line, kill-feed icon), `viewmodel.js` (rifle flourish hook, muzzle-flash material), `weapons/sniper.js` (part tags), `characters.js` (third-person part attribute), `fx.js` (tracer colour), the knife modules (`setSkin`, see `knives/contract.js`) and `knives/butterfly/external-glb.js` (trail colours, flourish).

### How to add a theme

1. **Make a file** `skins/themes/<id>-<name>.js` (copy `b01-neon-night.js` for B, `a01-husky-spirit.js` for A) that exports the theme, and put it in `THEMES` in `skins/registry.js` in place of its `wip.js` placeholder. Ids stay `C01`–`C10`, `B01`–`B05`, `A01`–`A05` (the network code stores the index in `SKIN_IDS`).
2. **Layers.** `layers: { primary, secondary, accent, trim }`. The part maps in `registry.js` (`PART_ROLES`) decide where each goes: primary = the blade / the rifle's stock, handguard, receiver and scope body; secondary = the handle / barrel and rails; accent = guard, inlays / scope rings, bolt knob, magazine; trim = pommel, latch, finger ring / chrome. A missing role falls back trim → accent → secondary → primary. A layer:
   - `albedo`: `'#hex'` or a painter `(g, S, R) => {}` on an `S × S` 2D canvas; `data`: a painter for the mask texture: **R** = wear / spec mask (0 → `rough[0]`, `metal[0]`; 1 → `rough[1]`, `metal[1]`), **G** / **B** = the two glow masks. Painters must be **tileable** (use `paint.js`: its noise is periodic, `wrap` / `dot` draw wrapped copies) and **deterministic** (use `R`, never `Math.random`).
   - `size` (px, ≤ 512, default 256), `scale` (tiles per metre on a knife; the rifle uses 0.45 ×), `tint`, `rough: [a, b]`, `metal: [a, b]`, `edge: ['#hex', strength]` (fresnel rim).
   - `glow: { a, b, ka, kb, pulse: [speedA, waveA, speedB, waveB], k: [minA, maxA, minB, maxB] }`: colours and strengths of glow A / B, pulse speed and a wave travelling from the grip, min / max of the pulse (B / A tiers).
3. **Effects** (B / A): `fx: { color, color2, trail: [a, b], trailInner, trailCover, tracer, flash, sweep, sparks, equipSound, drawSound, draw(ctx), attack, shot, inspectRun }`. `trailInner` (0..1) is how strongly the inner colour shows, and `trailCover` (default 0.85) how much of the background a saturated trail hides. Without `draw` the tier's generic draw plays (B: sweep + sparks + shimmer; A: a sparkle stream + `A:draw`). `attack` / `shot` are sound names layered on the chosen knife / rifle sound style.
4. **Special inspect** (A): `inspect: { rifle, M9, BF, KB }`, each `{ events: [[t, (ctx) => {}], …], flourish: { t0, t1, angle } }`. Times are the inspect's own clock (rifle `sn.t`, 2.6 s; knives `kn.t` in clip seconds). Flourish windows: rifle angle ≈ 0.75 rad (a bump), M9 / karambit a full turn `Math.PI * 2` (ends exactly where it started), butterfly ≈ 0.8 rad, only while the knife is open (it is scaled by the measured openness).
5. **Kill** (A): `kill: { banner: { zh, en, color, emblem(g, S) }, world(ctx, victimPos, dir), sound: 'name' }`. `world` runs on every client from the replicated kill event (victimPos: chest height, dir: attacker → victim, both fresh vectors); keep it within ~1.5 s and ≤ 120 particles + at most one spirit. `emblem` draws your original badge on an `S × S` canvas (used at 96 px in the banner and 36 px in the kill feed). `sound` plays for the killer only, with `p.streak` 1 → 5+; keep its peak under the shot.
6. **Sounds**: `registerAudio(engine, key)` with `engine.register(key, '<id>:name', (v, p) => {}, { gain })`. The voice kit `v`: `noise(t, dur, o)`, `tone(t, dur, o)`, `click(t, o)`, `bank(t, o)`, `ac`, `out`, `t`, `pitch`, `rand()`, `track(node, end)` (see `knives/foley/kit.js`). Prefix names with the theme id.

The effect context `ctx` (draw, inspect events, attack / shot layers, kill) and every primitive, with examples, is listed in [`skins/ENGINE_NOTES.md`](skins/ENGINE_NOTES.md). In short: `ctx.vm.emit / along / gather / stream / surface / at / bolt / ring / sprite / spirit`, `ctx.world.emit / emitSolid / body / bolt / ring / sprite / spirit / ground / eye`, the material timelines `ctx.dissolve / heat / scan / glitch`, `ctx.sweep(dur, k)`, `ctx.flash(k, dur)`, `ctx.sound(name, p)`, `ctx.after(s, fn)`, `ctx.weapon`, `ctx.preview`. Particle options: `pos`, `vel`, `spread`, `jitter`, `life`, `lifeJ`, `size`, `size1` (end size, metres), `color`, `color2` (end colour), `alpha`, `kind` (0 soft dot, 1 shard, 2 sparkle, 3 sprite, 4 star, 5 voxel, 6 glyph, 7 puff, 8 streak, 9 cloud), `blend: 'normal'`, `drag`, `grav`, `swirl`, `fadeIn`, `hold`, `bounce`, `follow`, `stick`, `toward` + `arrive`, `anchor`. Pools: 400 viewmodel particles, 520 world particles (48 normal-blended slots each), per space 28 bolts, 12 rings and 2400 line vertices, one 512² sprite atlas.

**Test it:** `?skin_m9=A02`, or in the console `__sniper.skins.preview('M9', 'A02')` (viewmodel only, not saved), `__sniper.skins.demo('M9', 'A02')` with the panel open, `__sniper.inspect()`, `__sniper.skins.stats()` (textures / bytes, materials, draw calls, sounds and missing sound names).

**Test hooks** (`window.__sniper.skins`): `list()`, `get(w)`, `set(w, id)` (saved, sent), `preview(w, id | null)`, `stats()`, `demo(w, id)`, `kill(ev, a, v, isMe)`, `panel(on, w)`, `turntable(angle)`, `pack(sel)`.

## 训练场 Training range

A single-player practice range on the same arena. Start it with the lobby's **🎯 训练场 Training range** button, or `?mode=sniper&training=1` (or `?sniperauto=training`). Leave it with the panel's **大厅 Lobby** / **退出 Leave** buttons, the campus menu (`M`) or a teleport, like a match.

- **You** start on the firing line (yellow strip) in the Ell Hall / Dodge Hall corner, facing the quad. You can walk anywhere (up to the targets for knife and backstab practice). You cannot die. There is no score target and no timer.
- **Targets** are the same cartoon characters in a target palette (tan, red beanie, a bullseye on the chest) with no weapon, arms out. They never shoot or chase. Hits use the normal hitreg (part multipliers, headshots, knives, backstabs) and kills the normal ragdoll; a target stands up again on its spot 1.5 s later. Each target has a bullseye mark on the ground and a floating label with its live distance from you (only inside the lens when scoped; where labels would overlap, the farther target's moves up above the nearer one's).

| Target | Distance from the firing line |
|---|---|
| Standing | 10 m, 20 m, 35 m, 50 m, 60 m, 70 m (toward the far corner; past 70 m every spot is partly behind a bench, lamp post or barrier) |
| Crouched | 24 m |
| Strafers (side-step 5 m, square to your line of sight) | 27 m and 48 m |
| Peeker: hides behind the north-east kiosk, steps out to its left, holds about 1–1.6 s, steps back, waits 1.4–2.8 s | about 40 m |

- **Panel** (bottom right): the last hit (body part, damage, distance in m, headshot / backstab / kill), shots, hits, headshots, accuracy, kills; buttons **重置 Reset** (`Backspace`), **无限子弹 Endless ammo** 开/关 (on by default: no magazine; off: the normal 5 rounds and reloads), **横移速度 Strafe** 慢/快 (slow / fast strafers), **大厅 Lobby**, **退出 Leave**. Press `Esc` to free the mouse and click them; click the game to play on. `F7` opens the sound panel here too (shot and knife sounds).
- **Damage numbers** float up from every hit point (yellow for headshots, red for kills).
- **Airdrops** are off on the range unless the lobby's 训练场 · 空投 Airdrops toggle is on.
- The range is single player: it is not offered while you are in an online room (a room code nobody has answered yet is dropped).
- The layout is in `arena-test.js` (`TRAIN_FIRE_ST`, `TRAIN_ST`: distance + bearing from the firing point, or a spot); every spot was checked from the firing eye for a clear line of sight to the head, chest, hips, knees and shins (and 0.2 m to either side), with no collider nearby; the 48 m strafer's feet are behind a low kerb.

## 空投 Airdrop

**中文简介**

- **刷新节奏**：只按时间投放（2026-12-31 确认）：对局中（只在 play 阶段）每 45–60 秒刷新一个空投，但这个常规计时只在地图上没有未拾取的空投箱或死亡掉落时才走。击杀不会触发空投（“25 秒没人击杀”的僵局补刷默认关闭，`spawn.stalemateSec` = 0）。地图上最多同时存在 1 个（未拾取的空投箱和死亡掉落一起算）。每次刷新都会重新随机下一次的 45–60 秒。
- **落点**：竞技场内约 2 m 一格的候选点，离墙和掩体 ≥ 5 m、离边界 ≥ 5 m、地面平坦，光圈和掩体范围内没有树篱、长椅、路缘等（检查实际画出来的地面），尽量离所有活着的玩家 ≥ 10 m，挑“到各玩家距离最均衡”的点再加一点随机。
- **下落**：全图播报“空投来袭！”，约 60 m 高的半透明光柱 + 地面红色预警圈，箱子挂着白模降落伞 4.5 秒落地，播报“空投已落地”。光柱一直保留到有人拾取。
- **掩体**：落地时在箱子周围 3.6 m 的圈上错落展开 4 块矮挡板（2.2 × 1.05 m，留有缺口、随机转角），能挡子弹、视线（机器人也看不穿）和移动。拾取 15 秒后、下一个空投刷新时、对局结束或退出时移除。
- **拾取**：站进半径 2.75 m 的金色光圈，连续 1.0 秒自动拾取，不用按任何键（`E` 仍然是开镜）。圈里可以随便走动、横跳；离开或死亡就清零。每个人的进度分开算，谁先到 1.0 秒谁拿到。光圈的填充显示领先者的进度，所有人都看得见；自己在圈里时屏幕中间有进度条。持有效果的人不能再拾取。
- **奖励**（四选一，默认等概率；空投用自己的随机数，每次进入模式都不一样，带 `?sniperseed` 时才固定，方便测试）：
  - **瞬秒重炮狙 Heavy Sniper**：自动切到狙击枪，3 发子弹（只有开枪才消耗，切刀不掉子弹，不能也不用换弹）。打中任何部位都秒杀；开枪时自己被后坐力往后推约 4 m/s，镜头后坐 ×2.5；被击中的人飞得更远（布娃娃冲量 ×3、旋转更猛）。打完 3 发恢复普通狙。
  - **脉冲透视狙 Pulse Sniper**：自动切到狙击枪，3 发。开镜 ≥ 50% 时所有敌人显示为穿墙的红色轮廓（只有自己看得到）；开镜没有晃动，屏息不会用完。
  - **飞天甩狙包 Sky Pack**：20 秒。重力 ×0.4，跳跃高度约 3.5 m；在空中开枪零散布；不开镜时出现一个极简准星。
  - **影刃疾走 Shadow Sprint**：18 秒。自动切出金色刀；移动速度 +40%（拿什么武器都一样）；刀的动作 ×1.5 倍速；`Shift` 或 `F` 冲刺约 5.5 m（0.15 秒，按移动方向，没有输入就朝正前方，会撞墙），冷却 3 秒（HUD 有冷却条）；每一刀都秒杀。
  - 持有期间：自己手里的武器变成金色，别人看你的武器也是金色，头顶有金色光环；自己的 HUD 有效果徽章。
- **积分**（和击杀数分开算，大厅的“目标分数”就是这个）：普通击杀 1 分；持有空投效果时击杀、或用最后一发空投子弹击杀 2 分；击杀空投持有者（赏金）2 分，全图播报“{击杀者} 反杀空投持有者 {被杀者} 赏金 +2”；两者同时成立默认取最大值 2 分（`points.stackMode: 'sum'` 可改成相加）。
- **死亡掉落**：持有者死亡时，剩余的子弹数或剩余时间掉在死亡位置（贴地，自带光圈，地上的计时冻结），30 秒没人拿就消失。其他人站进光圈 1 秒“接手”，播报“{名字} 接手了 {奖励}（剩 N 发 / N 秒）”。
- **机器人**：刷新时按难度随机分配角色：抢空投（冲进光圈左右横跳；简单 30% / 普通 45% / 困难 60%）、架枪（找 20–45 m 外能看到空投的位置开镜等着；25% / 30% / 30%），其余照常。路上遇到 18 m 内的敌人先打架（远处的狙击手不理，直接冲）；到了架枪位置看到敌人就开火；抢空投的机器人进了光圈就不再分心，拿满 1 秒。机器人用寻路网格（A*）绕开树、长椅、掩体，从挡板的缺口进圈。持有者：重炮/脉冲照常射击，飞天包经常跳，影刃拿刀冲向最近的可见敌人，8 m 内冲刺。
- **联机**：房主（或单机）决定节奏、落点、拾取、奖励、计时、掉落和所有计分；晚加入的玩家在 welcome 消息里拿到完整的空投状态。客户端自己处理自己的移动效果（低重力、加速、冲刺）和透视、准星；重炮和刀的秒杀由房主验证。
- **开关**：大厅“空投 Airdrop 开/关”（默认开），或 URL `?airdrop=0`。每局开始时重置，退出时全部清理（包括显存）。
- **调试**：`F9` 打开调试面板：在我前方约 8 m 刷出空投、立即落地、直接获得四种奖励之一、结束我的效果，以及实时计时器和持有者/掉落状态（仅房主或单机）。

**Rules in short (English)**

- **Rhythm** (host / single player, phase `play` only): timed drops only (owner, 2026-12-31): a regular airdrop every 45–60 s, counted only while the map has no uncollected crate or death drop. Kills trigger nothing (the stalemate airdrop is off: `spawn.stalemateSec` 0). Cap: 1 uncollected crate or drop on the map. Every spawn rolls a new 45–60 s target.
- **Landing spot:** a ~2 m grid inside the arena bounds, ≥ 5 m from walls, cover and the bounds, flat, and clear on the *drawn* ground too: the walkable ground ignores the quad's 0.15 m brick paving and walk-through hedges, so vertical rays over the footprint rule out hedges, benches, kerbs and paving edges, and the crate sits on the drawn surface. Then away from every alive player (10 m) when possible, lowest spread of distances to the players + a little randomness. Hand-picked fallback spots live in `arena-test.js`.
- **Fall:** banner for everyone, a ~60 m additive light pillar and a ground warning ring, a 4.5 s fall under a white-box parachute, landing banner. The pillar stays until the pickup.
- **Cover boards:** 4 low boards (2.2 × 1.05 × 0.12 m) staggered on a 3.6 m ring, with gaps and random rotation. They are real colliders in the mode's hitreg world (bullets, rays, bot line of sight, movement), removed 15 s after the pickup, at the next spawn, at match end and on exit.
- **Pickup:** stand inside the 2.75 m ring for 1.0 s, no key. Any movement inside is fine; leaving or dying resets that player's progress; per-player progress, the first to 1.0 s wins. The ring fill shows the leader's progress to everyone; you get a centre bar. Holders cannot pick up.
- **Items:** one of the four, equal odds by default. Every airdrop roll (timer, spot, boards, item, bot roles) uses the airdrop's own RNG: crypto-seeded per visit, or the mode's seeded RNG with `?sniperseed` (tests). See the Chinese summary for every number. Rifle items (Heavy, Pulse) have 3 rounds and no time limit; the timed ones (Sky 20 s, Shadow 18 s) run out. The held weapon (viewmodel and third person) turns gold, others see a golden halo over the holder, and you get a HUD badge.
- **Score:** normal kill 1; a kill by a holder, or with the last airdrop round, 2; killing a holder (bounty) 2; both: the max (2) by default.
- **Death drop:** the remaining rounds / seconds lie where the holder died (snapped to the ground, own ring, clock frozen) for 30 s; 1.0 s in its ring takes it over.
- **Bots:** on each spawn every bot rolls a role by difficulty: contest (run in, strafe inside the ring) or overwatch (a spot 20–45 m away with line of sight, scoped), else business as usual. On the way in they only break off for enemies closer than 18 m (snipers far away are ignored); at the overwatch spot they shoot anyone they see; a contest bot inside the ring commits to the 1 s grab. They walk an A* path on a walk grid (`airdrop/nav.js`) round trees, benches and cover, and in through a gap between the boards. Holders: Heavy / Pulse just shoot, Sky hops a lot, Shadow rushes the nearest visible enemy with the knife and dashes in from 8 m.

**Config knobs** — every number is in `airdrop/airdropConfig.ts` (`AIRDROP`; cloned at entry, so `window.__sniper.airdrop.config` overrides in tests never leak):

| Key | Default | What |
|---|---|---|
| `enabledDefault` | `true` | Lobby toggle default |
| `spawn.regularMinSec` / `regularMaxSec` | 45 / 60 | Regular timer range |
| `spawn.stalemateSec` | 0 (off) | > 0: no kill for this long → spawn as soon as the cap allows; 0 = timed drops only |
| `spawn.maxOnMap` | 1 | Cap (crates + drops) |
| `fall.durationSec` / `startHeight` | 4.5 / 55 | Fall |
| `pillar.height` / `opacity` | 60 / 0.3 | Light pillar |
| `ring.radius` / `pickupSec` / `verticalTol` | 2.75 / 1.0 / 2.5 | Pickup ring |
| `cover.count` / `width` / `height` / `thick` / `ringRadius` / `removeAfterSec` | 4 / 2.2 / 1.05 / 0.12 / 3.6 / 15 | Cover boards |
| `landing.wallClearance` / `boundsClearance` / `minPlayerDist` / `randomness` | 5 / 5 / 10 / 1.5 | Landing spot |
| `landing.surfaceMaxRaise` / `surfaceTol` | 0.35 / 0.06 | Drawn-ground check |
| `drop.expireSec` | 30 | Death drop lifetime |
| `items.weights` | 1 each | Item odds (rolled from the airdrop RNG; `?sniperseed` makes it the mode's seeded RNG) |
| `heavy.rounds` / `knockback` / `viewKickMul` / `ragdollImpulseMul` / `ragdollSpinMul` | 3 / 4 / 2.5 / 3 / 2.2 | Heavy Sniper |
| `pulse.rounds` / `xrayAds` / `xrayColor` | 3 / 0.5 / `#ff2a2a` | Pulse Sniper |
| `sky.durationSec` / `gravityMul` / `jumpApex` | 20 / 0.4 / 3.5 | Sky Pack |
| `shadow.durationSec` / `speedMul` / `animSpeed` / `dashDist` / `dashSec` / `dashCooldownSec` | 18 / 1.4 / 1.5 / 5.5 / 0.15 / 3 | Shadow Sprint |
| `holder.maxHoldSec` / `holderCanPickup` | 0 (no limit) / `false` | Holders |
| `points.normal` / `holderKill` / `bounty` / `stackMode` | 1 / 2 / 2 / `'max'` | Score |
| `bots.contest` / `bots.overwatch` | easy .3 / normal .45 / hard .6; .25 / .3 / .3 | Bot roles |
| `bots.fightRange` / `overwatchMin` / `overwatchMax` | 18 / 20 / 45 | Bots break off for enemies this close; overwatch distance |
| `bots.nav.cell` / `probeRadius` / `maxNodes` | 1 / 0.42 / 6000 | Bots' walk grid and A* |

**Code layout.** The mechanic lives in `airdrop/` (logic `index.js`, landing `landing.js`, looks `visuals.js`, gold swap `gold.js`, HUD + debug panel `hud.js`, bots `bots.js` + walk grid `nav.js`, numbers `airdropConfig.ts`). The rest of the mode only calls small hooks, each marked `// [airdrop]`, plus three knives-v2 APIs: `viewmodel.weaponRoot()` (the rifle rig, or the knife rig; the arm inside keeps its look by material name), `a.animSpeed` (multiplies every knife clip's speed) and `input.setOverride(code, action)` (rebinds a key from the shared `KEYMAP` in `player-fps.js`). The magazine lives on the actor: `a.mag`, `a.magMax`, `a.noReload`. Event bus: `S.airdrop.on(name, cb)` for `spawn`, `land`, `pickupProgress`, `pickup`, `effectEnd`, `holderKilled`, `drop`, `dropPickup`, `coverRemoved` (+ `crateRemoved`, `dropRemoved`, `rounds`, `dash`). Test hooks: `window.__sniper.airdrop` (state, spawn / land / grant / end, fast-forward `ff(sec)`, landing checks).

## 刀具 Knives v3

The first-person knife is one rigged, skinned low-poly arm with a cartoon glove, shared by three original knives: an M9-type bayonet, a butterfly knife and a karambit. Each knife is its **own module** behind one contract, with its own Blender script, GLB, clips, sounds and options, on top of a shared base (arm, animator, audio engine, motion, screen composition, debug panel). Everything is built by our own headless Blender scripts. The GLBs are parsed only when the mode starts (a lazily imported module), so with the mode off none of it loads.

| Part | Where |
|---|---|
| Contract | `knives/contract.js` (`IKnifeModule`): `meta`, `id`, `displayName`, `defaultViewmodelConfig { offset, rot, scale, fov, pivot }`, `rootGroup`, `load(ctx)`, `enterState(state, prev, info)`, `update(dt, input)`, `setGoldenOverride(on, mat)`, `registerAudio(engine)`, `dispose()`; optional `optionSpecs` / `getOption` / `setOption`, `sockets`, `knifeMeshes` / `armMeshes` |
| The three knives | `knives/m9Bayonet.js`, `knives/butterflyKnife.js`, `knives/karambit.js`, listed in `knives/registry.js` (index = network order: 0 M9, 1 butterfly, 2 karambit) |
| Clips + timing | `assets/modes/sniper/knives/<id>/anim.json`: poses, keys, events (sounds, lock clicks, hit frames), flip / free windows, the knife's `tune` and `fov`; merged over `assets/modes/sniper/knives/arm-base.json` (the arm, shared poses, shared tune) |
| Models | `tools/blender/knives/<id>.py` on the shared `tools/blender/knives/vm_common.py` → `assets/modes/sniper/knives/<id>/<id>.glb` (+ `.blend`) |
| Shared runtime | `knives/rig-knife.js` (layer-stack animator, lock spring, airborne follower, sounds on the audio clock), `knives/knife-manager.js` (placement, selection, gold), `knives/knife-audio-engine.js`, `knives/viewmodel-motion.js` (sway, bob, jump / land, camera micro-punch), `knives/composition.js` (screen box measurement), `knives/viewmodelConfig.ts` (camera, composition box, per-knife config slots), `knives/knife-debug-panel.js` (F8) |
| State machine | `weapons/knife-sim.js` (fixed 60 Hz, host-authoritative), clip maths in `knife-anim.js` |

**States.** DEPLOY → IDLE. `F` = INSPECT (from IDLE, from the inspect or its return = restart, from DEPLOY after its first 0.13 s; an earlier `F` is remembered and fires then). `R` during INSPECT = INSPECT_RETURN, the knife's own move back to the ready pose, then IDLE. Light / heavy attacks from any state once the draw has played through, a weapon switch at any moment. **切刀前摇 Draw wind-up** (owner, v19b): while a knife is being drawn it cannot attack, switch delay included (M9 0.60 s, butterfly 0.67 s, karambit 0.86 s at speed 1; Shadow Sprint's faster clips shorten it with them). A click, a right click or `E` during the draw is dropped, not saved for later; a button held from the rifle or through a knife switch never slashes by itself: click again once the knife is out. `F` during the draw still starts the inspect after its first 0.13 s, but the wind-up keeps its own clock, so it does not end sooner; `R` does nothing during the draw. Bots and guests go through the same gate (`weapons/knife-sim.js` `wind`, `canAttack`). Every interrupt is instant: the new state starts on the key press and cross-fades from the pose on screen in 0.04–0.06 s. When the pose has far to travel (a spin cut mid-air, say), the fade stretches, up to 0.2 s, so the hand never moves more than 3 cm and the blade tip 6 cm in one frame (`tune.blendLimit`).

**Camera and framing.** The knife has its own camera pass after the world (its own depth, so it never clips into walls): vertical FOV 60–65 per knife, near 0.015, far 10. In IDLE the hand and knife sit in the lower right: x 58–90 % of the screen (the arm may run off the right edge), top edge at least 36 % down, box area 12–18 % of the screen, blade tip on screen and at least 35 % down, the fist well clear of the crosshair. The checks are in `composition.js`; the target box is in `viewmodelConfig.ts`.

**Feel.** Spring sway on mouse look, a walk bob, a dip on jump and landing, and a small camera punch (0.4–1.2°) on lock clicks and heavy hits. A lock is a hard stop plus a short wrist spring; a knife in the air trails its path by about a frame.

**Sound.** `knife-audio-engine.js`: at most 10 voices (7 before v19; the oldest is stolen with a 10 ms fade, so `F` / `R` spam never chops a tail), every voice detuned ±40–80 cents and ±1.5 dB, panned a little right (the knife hand), a light compressor, a soft roll-off above 13 kHz (9.5 kHz before v19) and a short room (RT60 0.2 s, 7 % wet). Each knife synthesises its own sounds in 10 selectable styles (`knives/foley/`, see [刀声 Knife sounds](#刀声-knife-sounds); `engine.setStyle(key, i)`); a recorded slice wins over the synth when it exists: drop `assets/modes/sniper/knives/<id>/sfx/<name>.wav` in and rebuild (no file = the synth). Sounds are scheduled on the audio clock from the clip's events, so they land on the frame they belong to; an interrupted clip drops the sounds it has not started.

**Gold.** During 影刃疾走 Shadow Sprint the knife (never the sleeve, glove or cuff) turns gold, keeps it through knife switches and gets its own materials back exactly when it ends.

### M9 bayonet

`m9`, `knives/m9Bayonet.js`. FOV 62. A straight bayonet with a sawback spine and a ribbed grip.

| Clip | Length | What happens | Sounds |
|---|---|---|---|
| Draw | 0.536 s | Starts with the knife already in the air above the open palm (owner: no lead-in), finishes its spin (0–0.31 s), caught, the grip locks. Made from the earlier 0.9 s draw by `tools/blender/knives/retime_clip.py --from=0.257 --rate=1.2` (cut before 0.257 s, then 20 % faster) | whoosh 0.11 s, lock 0.34 s |
| Inspect (`F`) | 3.3 s | Turns to show the spine side, then the edge side, then back to ready; the grip locks after each turn | whoosh + lock ×3 |
| Inspect return (`R`) | 0.55 s | The shortest way back to the ready pose from wherever the inspect was | whoosh 0.22 s, lock 0.40 s |
| Light ×2 / heavy | 0.42 s / 0.95 s | Light 1: forehand diagonal slash down-left; light 2: backhand return sweep left to right; heavy: drawn back beside the cheek, straight thrust to the crosshair, a quarter-turn twist, ripped out | hit on the contact frame |

No options. Sounds (10 styles since v19, see [刀声 Knife sounds](#刀声-knife-sounds)): `whoosh` (swing / turn + the singing blade), `lock` (grip clamp + a guard clink in the crisp styles); `drag` (blade along the sheath) is still registered but the draw no longer uses it (the knife appears in the air).

To cut or speed up any plain-key knife clip: `python3 -I tools/blender/knives/retime_clip.py <anim.json> <clip> --from=SEC --rate=X --write`, then re-bake that knife's GLB.

### Butterfly knife

`butterfly`, `knives/butterflyKnife.js` (+ `knives/butterfly/external-glb.js`). FOV 62. Two handles on two pins: each handle turns about its own pin, in the blade's plane, through its own side only (0° open … 180° closed), so the handles never cross each other or the blade whatever the keys say. A latch rides on the bite handle. Rig channels: `safeClose`, `biteClose`, `hold` (which handle the hand holds), `latch`.

| Clip | Length | What happens | Sounds |
|---|---|---|---|
| Draw | 0.85 s | Flicked out from the lower right: the handles open, swing round, close and lock in the grip | clack ×3, whoosh, lock |
| Rare draw (3 %) | 1.15 s | The same with one more pair of swings | clack ×5, whoosh, lock |
| Inspect (`F`) | 3.0 s | The wrist turns flat, the handles open and flip round their pins, close, back to ready | clack ×5, whoosh, lock |
| Rare inspect (15 %) | 3.7 s | The inspect plus one more flip round | clack ×8, whoosh, lock ×2 |
| Inspect return (`R`) | 0.55 s | Back to the ready pose | whoosh, clack, lock |
| Light ×2 / heavy | 0.42 s / 0.95 s | Two alternating slashes / one stab | hit on the contact frame |

Sounds (10 crisp metal styles since v19, see [刀声 Knife sounds](#刀声-knife-sounds)): `clack` (handle on tang: two struck steel parts ringing with pure partials plus a contact click; until v18 four short noise bands, which sounded like plastic), `whoosh` (with a faint metal sheen), `lock` (two hits, bright then lower, plus the grip).

Options (F8 panel), both for the external GLB only: `butterflyArmMode` = `own_arms` (default: our arm, retargeted) / `use_glb_arms`, and `timeScale` 1.15–1.25 (default 1.2).

**Shipped external model.** The butterfly knife and its motion come from **"FPS butterfly knife" by BURNER** (https://sketchfab.com/Alexander_Ovelar, [source](https://sketchfab.com/3d-models/fps-butterfly-knife-fc1dcc17f9434540a7165255dfa7f66a)), licensed **CC-BY-4.0**, bundled unmodified as `assets/models/butterfly_knife.glb` (credit also in `research/ATTRIBUTION.md`). **The arm on screen stays ours** (sleeve / cuff / glove): option `butterflyArmMode` = `own_arms` (default) hides the model's own arms and retargets its knife hand onto our arm every frame (two-bone IK from our shoulder to its wrist, elbow bent its way; hand orientation matched by the knuckle frame; every finger / thumb bone points along the matching segment), then moves the model so its hand sits on our hand, so its knife keeps its grip. `use_glb_arms` shows the model's arms instead (debug only).

The model has one 33.5 s take, so a profile in the knife's `anim.json` (`externalGlb.profiles`, matched by clip name `Scene` + length 33.52 s) cuts it by time: draw 26.43–27.3 s, idle 27.3–30.2 s (looped), **inspect 8.67–12.31 s** (owner's choice; no rare inspect), light ×2 31.93→32.13 (strike)→32.6 s, heavy 30.22→30.84 (thrust)→31.5 s; its eye point (no camera object in the file, an empty named `Camera` at z 0.0474 m) goes onto our camera. With it: inspect 3.03 s, no rare draw / rare inspect (`rareDeploy` / `rareInspect` 0), sounds retimed to its flips. Fast flips: the profile resamples the knife / knife-arm tracks 4× (Catmull-Rom through the 30 Hz keys, `resample`, `resampleRe`) so spins follow arcs instead of chords, and `trails` draws short additive speed ribbons on the blade tip and both handle ends (lit above `v0` m/s, full at `v1`, gone after ~0.1 s; config `knifeTrails: false` turns them off). Our own rig still runs underneath (stow / show timing, the arm's base pose) and is what you see if the file is removed.

**External butterfly GLB (optional).** To use another butterfly model that you have the rights to:

1. put it at `assets/models/butterfly_knife.glb` and rebuild: it is bundled into the game; or
2. serve the built game over HTTP with the file at `./assets/models/butterfly_knife.glb` and add `?bfglb=1` to the address (no rebuild; does not work from `file://`).

A model with one take and no clip names needs a profile (see above). Clip names it maps to the states: draw `deploy` / `draw` / `equip`; idle `idle`; inspect `inspect` (rare: `inspect_rare` / `inspect2` / `inspect_alt`); light attacks `slash` / `attack` / `swing` / `light` (a `2` in the name = the second one); heavy `stab` / `heavy`. Meshes whose names contain `arm`, `hand`, `sleeve` or `glove` count as arms (`handle` and `armature` do not). Placement trims in the knife's config: `glbOffset` (m), `glbRot` (°), `glbScale`, `glbCamera` (align the GLB's own camera to ours). The console line `[knives] butterfly: external GLB in use` lists the mapping. Our sounds keep playing on our timing; the GLB's clips are cut to our state lengths and sped up by `timeScale`. With no file nothing is requested.

### Karambit

`karambit`, `knives/karambit.js`. FOV 62. A curved claw blade with a finger ring that rides on the index finger: a procedural pin keeps the ring on the finger after every blend (0 mm error in every clip, also mid-fade).

| Clip | Length | What happens | Sounds |
|---|---|---|---|
| Draw | 0.8 s | The hand flicks up from below the frame while the knife spins about 1¼ turns backward round the index finger, then the fingers close on it; blade and tip are on screen from about 0.11 s | unsheathe + spin 0.06 s, catch 0.65 s |
| Inspect (`F`) | 3.0 s | Two forward turns with the hand open, a catch, the flat of the blade, then the curve, one more forward turn, back to idle | spin ×3, catch ×2 |
| Inspect return (`R`) | 0.95 s | One backward turn into the idle grip (with a small wrist drop, so the tip stays low) | spin, catch |
| Light ×2 / heavy | 0.42 s / 0.95 s | Light 1: inward hook right to left (the claw whips round, curve leading); light 2: backhand rip left to right and up; heavy: wind-up high right, then a downward raking hook through the centre while punching forward | hit on the contact frame |

Sounds (10 styles since v19, see [刀声 Knife sounds](#刀声-knife-sounds)): `unsheathe` (an upward scrape + the ring blooming as the blade clears), `spin` (a 100–160 ms whoosh with the blade singing, pitched up on `F` and down on `R`), `catch` (the grip + a metal tick in the crisp styles).

Option (F8 panel) `karambitFacing` (刀刃朝向 Blade facing): `forward_left` (default: the claw curls forward-left of the fist, the curve faces the camera, the edge points at the target) or `right` (the fist in profile, the claw hangs below with its edge to the right). A live switch blends over 0.35 s in any state; with `right` the draw starts in the default hold and turns by 0.65 s, so the forearm never sweeps through the screen. Known limit: during that turn the ring cuts into the index finger by up to about 12 mm (only while switching, or in a `right` draw).

### 调参指南（中文）

**打开调试面板**：游戏里按 `F8`（或地址后加 `?knifetune=1`，开局就打开）。先按 `Esc` 释放鼠标再拖滑块，改动立即生效；面板上的按钮可以直接播「出刀 / 检视 / 回收 / 换刀 / 轻击 / 重击」看效果。

- **位置（当前手里这把刀）**：前后左右上下偏移、三个角度、大小、FOV。满意后点「一键复制当前 JSON 配置」，粘贴进 `src/modes/sniper/knives/viewmodelConfig.ts` 的 `knives.<刀名>`（或者该刀模块里的 `defaultViewmodelConfig`），再 `node tools/build.mjs` 打包。实时读数会显示构图框是否合格（手和刀的框、刀尖高度、拳头离准星的距离）。
- **选项**：每把刀自己的开关（见上面各刀说明）。
- **节奏**：这把刀的整体速度 `timeScale`、空中翻转速度、锁定回弹、刀身滞后；下面是三把刀共用的过渡时间、出刀→检视门限、打断时的移动上限、稀有动作概率。点「复制调参 JSON」，把这把刀那一段贴进它的 `assets/modes/sniper/knives/<刀名>/anim.json` 的 `"tune"`，共用部分贴进 `assets/modes/sniper/knives/arm-base.json` 的 `"tune"`。只改这些不用重跑 Blender。
- **声音试听**：每个音效单独播放，或只播某段动作的全部音效。

| 参数 | 手感：调大 ↔ 调小 | 安全范围 |
|---|---|---|
| `knife.*.timeScale` | 整段动作速度。大：更快更利落；小：更慢更"沉"。音效和命中帧自动跟着对齐 | 0.8 – 1.3 |
| `knife.*.flipSpeed` | 只改空中翻转 / 旋转那几帧。大：翻得更猛；小：更飘 | 0.7 – 1.5 |
| `knife.*.overshoot` | 锁定"咔哒"瞬间手腕急刹后的回弹幅度。0：硬停不弹；过大像果冻 | 0 – 1.5 |
| `knife.*.settleHz` / `settleDamp` | 回弹快慢 / 晃几下就停 | 6 – 12 / 0.3 – 0.7 |
| `knife.*.lagFrames` | 刀离手时刀身落后路径几帧。大：甩感强；0：死跟手 | 0 – 3 |
| `knife.*.rareDeploy` / `rareInspect` | 这把刀稀有出刀 / 稀有检视的概率（没有就用 `rareChance`；`?knife_rare=1` 必出） | 0 – 0.3 |
| `blend.*` | 各种切换的过渡时间（switch 换刀、inspect 进检视、restart 重按 F、cancel 回待机、return 回收、attack 挥砍、end 播完） | 0.03 – 0.1 s |
| `inspectGate` | 出刀后多久才能开始检视（更早按的 F 会记住） | 0.12 – 0.15 s |
| `blendLimit.hand` / `.tip` / `.max` | 打断时手 / 刀尖每帧最多移动多少米，过渡最长几秒（`max` = 0 关掉） | 0.02 – 0.05 / 0.04 – 0.1 / 0.15 – 0.3 |
| `eventOffset.<音效名>` | 某个音效整体提前（负）或推后（正），画面不动 | ±0.015 s（保持在 1 帧内） |

影刃疾走 Shadow Sprint 期间所有刀动作 ×1.5（与 `timeScale` 相乘）。

**改动作本身**（姿势、关键帧、事件时间）要重新导出模型：编辑该刀的 `anim.json`，运行后台 Blender
`blender -b --factory-startup -P tools/blender/knives/<刀名>.py`（`m9` / `butterfly` / `karambit`；会打印每段动作的统计：刀刃和手指的最小间隙必须 > 0，握把误差约为 0，锁定音效和画面差 1 帧以内），再重新打包。不用整个游戏也能看效果：`node tools/knife-harness/build.mjs --out=<目录>` 生成一个一秒就能打开的刀具测试页（说明见 `tools/knife-harness/README.md`）。

## Online play: host or join

This is peer-to-peer WebRTC for 2–4 players, with the host as the hub (star topology). **There is no server.** You and your friends swap two codes by hand, by chat or any messenger:

1. **Host:** in the lobby, click **创建房间 Create room**, then copy the room code and send it to a friend.
2. **Friend:** click **加入房间 Join room**, paste the room code, click **生成回复码 Make reply code**, then copy the reply code and send it back.
3. **Host:** paste the reply code and click **连接 Connect**.
4. **Host:** for a third or fourth player, click **再邀请一人 Invite another**. That makes a new room code; repeat steps 1–3.
5. **Host:** click **开始联机对局 Start online match**.

How it works:

- **Codes:** each code is the full connection description (SDP), deflate-compressed and base64url-encoded, about 400–1000 characters.
- **Authority:** the host decides every hit, kill and respawn.
  - Players predict their own movement, and others are drawn 100 ms behind, interpolated.
  - The host rewinds the targets of a friend's shot by half that friend's ping plus 100 ms, so shots land where the shooter saw the target.
  - Positions, aim, animation state, shots, hits, kills and ragdoll seeds are all synced, so every peer sees the same tumble.
- **ICE / STUN:** only public, non-Google STUN is used. The default is `stun:stun.cloudflare.com:3478`.
  - Change it with `?stun=stun:host:port[,stun:other:port]`.
  - Use `?stun=none` on a LAN, or on the same machine.
- **Privacy:** there is no server. A code contains your network addresses (the connection candidates, including the public address the STUN server reports). Share it only with the friend you are playing with. The game sends nothing else anywhere. No names are typed or sent: peers see generic labels ("房主 Host", "好友 Friend N").
- **NAT limits:** no TURN server is included. Some strict or symmetric NATs, such as many mobile networks and corporate firewalls, cannot connect directly and would need a TURN server, which this game does not provide. If a room will not connect, try another network, or set up your own TURN server.

## URL options

| Option | Effect |
|---|---|
| `?mode=sniper` | Enter the mode (opens the lobby) |
| `?sniperauto=1` | Skip the lobby and start a bot match |
| `?bots=1..5` | Number of bots |
| `?diff=easy\|normal\|hard` | Bot difficulty |
| `?kills=N` | Score target (the key keeps its old name) |
| `?time=seconds` | Time limit |
| `?sniperseed=N` | Random seed (makes runs deterministic, airdrop rolls included); without it every visit gets a fresh random seed |
| `?stun=…` | STUN server(s), see above |
| `?icewait=ms` | ICE gathering timeout |
| `?snipermute=1` | Mute the mode's audio |
| `?airdrop=0` | No airdrops (same as 空投 Airdrop 关 Off in the lobby; `?airdrop=1` forces them on) |
| `?knifetune=1` | Open the knife debug panel at start (`F8` toggles it), see [调参指南](#调参指南中文) |
| `?knife_rare=1` | Always play the rare deploy / inspect of the knives that have one |
| `?bfglb=1` | Butterfly: load an external model from `./assets/models/butterfly_knife.glb` next to the served game (HTTP only, not `file://`), see [Butterfly knife](#butterfly-knife) |
| `?qmode=next` | `Q` cycles the knife types instead of going back to the previous weapon |
| `?shotsound=1..10` | Rifle sound style for this visit (1 standard … 10 cartoon pop, see [枪声 Shot sounds](#枪声-shot-sounds)); the lobby / `F7` choice is saved instead; default 3 消音器 Suppressed |
| `?kbsound=1..10` `?bfsound=1..10` `?m9sound=1..10` | Karambit / butterfly / M9 sound style for this visit (see [刀声 Knife sounds](#刀声-knife-sounds)); the lobby / `F7` choice is saved instead; default 1 |
| `?skin_rifle=` `?skin_m9=` `?skin_bf=` `?skin_kb=` | Skin id for this visit (`default`, `C01`–`C10`, `B01`–`B05`, `A01`–`A05`, see [皮肤 Skins](#皮肤-skins)); the `B` panel's choice is saved instead |
| `?training=1` or `?sniperauto=training` | Skip the lobby and open the [训练场 Training range](#训练场-training-range) (with `?mode=sniper`) |

## Changing the arena

All the arena data is in **`arena-test.js`**:

- the bounds polygon (outside it you are pushed back in),
- spawn points,
- cover props,
- bot patrol points,
- the lobby overview camera,
- hand-picked airdrop landing spots (`AIRDROP_ST`, the fallback when the automatic grid finds none),
- the training range: firing point and targets (`TRAIN_FIRE_ST`, `TRAIN_ST`).

The points use the quad's own frame, `P(s, t)`:

- `t`: metres from the Ell Hall doors toward Huntington Ave,
- `s`: metres toward Dodge Hall.

To use another part of campus, write a new frame or plain world coordinates `[x, z]`, and keep the same exported fields. Cover kinds are `crate`, `crates`, `barrier`, `bales` and `kiosk`.

Line of sight and movement use the campus colliders near the arena (`ctx.colliders.query`), the cover boxes and the ground. The mode never adds anything to `ctx.colliders` or `ctx.walkable`.

## Replacing the models

Every model comes from one builder, so you can swap them one at a time:

| What | Where | Contract |
|---|---|---|
| Character | `characters.js` `createCharacter(kit, palette, name)` | Returns `{ root, segs, joints, animate(dt, st), setWeapon(kind), reassemble(), weaponMeshes }`. See the notes below the table |
| Character materials and geometry | `createCharacterKit()` | One shared material, with geometry cached per palette. `dispose()` frees them |
| Viewmodel rifle | `weapons/sniper.js` `buildSniperModel(M)` | Returns `{ group, bolt, muzzle, scope, sockets: { grip, guard, boltKnob } }`. The grip is the origin, the barrel points along −z, and `bolt` lifts on its z rotation and slides along +z |
| Viewmodel knife (one per knife) | `assets/modes/sniper/knives/<id>/<id>.glb`, built by `tools/blender/knives/<id>.py` | The shared skinned arm (materials named `sleeve` / `glove` / `cuff`) holding that knife under its `Weapon` bone, one action per clip. A knife module may load anything else that honours the `IKnifeModule` contract (`knives/contract.js`); the shared animator `knives/rig-knife.js` plays the built GLBs. The butterfly also takes an external model with its own arms and clips (`assets/models/butterfly_knife.glb`, see [Butterfly knife](#butterfly-knife)) |
| Rifle animations | `SNIPER_TRACKS` | Spline keyframes: `{ t, pos, rot, ...extras, ease }`, sampled by `anim.js` |
| Knife clips | `assets/modes/sniper/knives/<id>/anim.json` over `arm-base.json` | Poses, keys, events, windows, tuning and FOV; Blender bakes the keys, the runtime reads the rest |

Character contract:

- `joints` must include `headC`, `neck`, `hips`, `shoulderL`/`shoulderR`, `elbowL`/`elbowR`, `handL`/`handR`, `hipL`/`hipR`, `kneeL`/`kneeR`, `footL`/`footR` and `grip`.
- `segs` maps the body-segment names (`torso`, `head`, `upperArmL`, …) to `{ mesh, pivot }`.
- The hitboxes (`hitreg.js` `HITBOX_DEF`) and the ragdoll (`ragdoll.js`) read these names.

GLBs are imported as bytes (the esbuild `binary` loader is set up for `.glb`) and parsed with `GLTFLoader.parseAsync`; the knife modules do exactly that, from a lazily imported module, when the mode starts. Never fetch files at runtime: the game must keep working from `file://`. Optional files (a recorded knife sound, a drop-in model) use `import x from 'optional:<path>'`, which bundles the file when it exists and gives `null` when it does not (`tools/optional-assets.mjs`).

## Files

| File | What it does |
|---|---|
| `index.js` | `enter` / `exit`, the match flow, the fixed 60 Hz simulation, shooting, damage, events, network glue, test hooks (`window.__sniper`) |
| `arena-test.js` | Arena data |
| `player-fps.js` | Input, shared actor movement, the first-person camera rig (recoil springs, breathing sway, FOV zoom, zoom-scaled sensitivity) |
| `weapons/sniper.js` | Rifle model, tuning, tracks (draw, bolt, inspect, reload), state machine, magazine timing |
| `weapons/knives.js` | Knife gameplay numbers (`KNIFE`) and names |
| `weapons/knife-sim.js` | Knife state machine (DEPLOY / IDLE / INSPECT / INSPECT_RETURN / light / heavy, interrupts, the draw wind-up, the deploy → inspect gate, rare rolls), fixed 60 Hz, clip times from each knife's `anim.json` |
| `knife-anim.js` | Clip table (filled by the knife modules), live `TUNE`, clip-time maths (time scale, flip windows, real time between two clip times) |
| `knives/contract.js` | The `IKnifeModule` contract + its validator and the state names |
| `knives/registry.js` | The three knife modules in network order; registers their clip data |
| `knives/m9Bayonet.js`, `knives/butterflyKnife.js`, `knives/karambit.js` | One module per knife: model, clips, sounds, options |
| `knives/butterfly/external-glb.js` | Optional external butterfly model (`assets/models/butterfly_knife.glb` or `?bfglb=1`): clip-to-state mapping, arm modes, gold, placement trims |
| `knives/rig-knife.js` | Shared animator for a built knife GLB: layer stack with cross-fades (interrupt floor), lock spring, airborne follower, sounds on the audio clock, gold swap |
| `knives/knife-manager.js` | Holds the three modules: placement (offset / pivot / motion / rotation / scale), which knife is on screen, state changes, gold |
| `knives/knife-audio-engine.js` | Voice pool, detune, pan, compressor, roll-off, room; synths and optional recorded slices |
| `knives/viewmodel-motion.js` | Sway, bob, jump / land, camera micro-punch |
| `knives/composition.js` | Measures the hand + knife box, tip and fist on a 16:9 frame; checks the composition box |
| `knives/viewmodelConfig.ts` | Viewmodel camera, composition box, per-knife config slots, the `Q` mode |
| `knives/knife-debug-panel.js` | The F8 / `?knifetune=1` panel |
| `viewmodel.js` | First-person rifle + arms and the knife rig in an overlay pass, the procedural sway / bob / recoil layers, compile at entry |
| `assets/modes/sniper/knives/` | `arm-base.json` (shared arm + tune) and one folder per knife: `anim.json`, `<id>.glb` (+ `.blend`), built by `tools/blender/knives/<id>.py` on `vm_common.py` |
| `anim.js` | Easing, springs, Catmull-Rom keyframe sampling, a seeded RNG |
| `characters.js` | Cartoon characters (head ball radius `DIM.headR` 0.165 m, every head part scales with it; the training-target palette with its chest bullseye; `setWeapon('none')`) and their procedural animation |
| `ragdoll.js` | Verlet ragdoll with a comedic launch |
| `bots.js` | AI (bots; `createDummyBrain`: the training targets' stand / crouch / strafe / peek; `headPoint`: the real head centre for head shots) |
| `hitreg.js` | Ray vs. head sphere and limb capsules, wall occlusion, melee traces, arena bounds |
| `net.js` | WebRTC and the room codes |
| `fx.js` | Hitmarker, floating damage numbers, tracers, confetti / dust bursts |
| `audio.js` | Synthesised rifle report in 10 styles (`SHOT_STYLES`: noise, oscillators, filters; shared space buses: quad reverb + slap, hall, room, valley echoes, canyon slaps, ping-pong, chip echo), each with its bolt; previews that fade the previous one; hit / kill confirms, reload, knife sounds; an offline render lab for tests |
| `sound-panel.js` | The `F7` sound panel: tabs 枪声 (10 rifle styles) and 爪刀 / 蝴蝶刀 / M9 (10 knife sound styles each), preview / use |
| `knives/foley/` | Knife sound styles (v19): `index.js` (lists, defaults, URL / storage keys), `blade-sounds.js` (karambit + M9, the same ten), `butterfly-sounds.js` (ten metal clacks), `kit.js` (struck metal, whoosh + whistle, singing blade, scrape, grip, level trims) |
| `skins/` | Weapon skins (see [皮肤 Skins](#皮肤-skins)): `system.js` runtime, `registry.js` tiers / part maps / themes / network code, `themes/` one file per theme, `material.js` triplanar skin shader, `paint.js` + `textures.js` canvas textures, `effects.js` particles / trail, `inspect.js` special inspect, `killfx.js` kill banner, `sound.js`, `panel.js` the `B` picker, `DESIGN.md` |
| `training.js` | 训练场 Training range: stats, the panel (reset, endless ammo, strafe speed), distance labels, ground marks |
| `hud.js` | DOM HUD, scope overlay, lobby (with the shot sound row and the training range), scoreboard, results |
| `airdrop/index.js` | Airdrop mechanic: rhythm, spawn / land / pickup, items, death drops, scoring hooks, net state, F9 panel actions, test hooks |
| `airdrop/airdropConfig.ts` | Every airdrop number |
| `airdrop/landing.js` | Landing-spot grid, drawn-ground check, balanced choice |
| `airdrop/visuals.js` | Crate, parachute, light pillar, rings, boards, drop, halo, gold swap, x-ray |
| `airdrop/gold.js` | Generic material swap with restore (any Object3D, skinned meshes included) |
| `airdrop/hud.js` | Banners, pickup bar, badge, dash bar, sky crosshair, debug panel |
| `airdrop/bots.js` | Bot roles (contest / overwatch) and item use |
| `airdrop/nav.js` | Bots' walk grid + A* (to the drop, round the cover boards) |
