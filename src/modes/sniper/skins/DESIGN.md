# 武器皮肤 Weapon skins — design (owner request 2027-01-01)

Owner: 三把刀每把刀二十种皮肤，狙击枪也二十种。分等级：C 级十把、B 级五把、A 级五把（加上现在的默认外观 = 四个等级）。
C 级参考经典战术射击游戏的刀皮（喷漆、水转印、阳极氧化、做旧这类表面处理，静态，没有特效）；B / A 级参考英雄射击游戏
的付费皮肤：B 级要有一点特效，A 级对标最高等级：特效 + 音效 + 特殊检视。

**Originality rule.** Every name, pattern and effect here is our own. Never use another game's skin names, collection names,
logos, patterns or effect designs, and never name those games in code, UI or docs. The themes are built around Boston and
the campus (brick, granite, the river, the Green Line, the husky, the winter storms, the glass science building).

## Weapons and slots
Four weapons, 21 looks each (默认 Default + 20 skins): `rifle` (the sniper), `M9`, `BF` (butterfly, the owner's GLB), `KB`
(karambit). The same 20 themes exist for every weapon (a theme = one collection, like a bundle), adapted to each weapon's
parts. Skins change the **weapon only**: never the arms, sleeves, gloves or hands (owner: 手臂不能变).

| tier | count | colour in UI | what it has |
|---|---|---|---|
| 默认 Default | 1 | white | today's look |
| C | 10 | steel blue `#7f9cc6` | static finish (procedural texture + PBR values) |
| B | 5 | violet `#a56bf0` | animated finish (emissive motion), a draw glow sweep, coloured swing trail (knives) / tracer + muzzle tint (rifle), a soft equip shimmer sound |
| A | 5 | gold `#ffb545` | everything in B, plus its own draw effect + sound, attack / shot sound layer, a **special inspect** (a per-weapon timeline of effects, sounds and one flourish move on top of the inspect) and a **kill effect + kill sound** (owner 2027-01-01: A 级要有击杀特效和音效, see [Kill effects](#kill-effects-a-tier)) |

## The 20 themes
C tier (static finishes):
| id | 中文 | English | finish |
|---|---|---|---|
| C01 | 石墨哑光 | Graphite Matte | matte dark graphite, fine grain, satin edge highlight |
| C02 | 红砖 | Campus Brick | brick red with running-bond mortar lines (hydro-dip look), dark grip |
| C03 | 花岗岩 | Kerb Granite | speckled grey-pink granite, polished |
| C04 | 查尔斯河 | Charles River | anodised blue, soft wave lines, silver edges |
| C05 | 芬斯秋叶 | Fens Foliage | autumn leaves hydro-dip (orange / red / gold on dark olive) |
| C06 | 雪泥迷彩 | Slush Camo | winter blotch camo: white, ash grey, blue-grey |
| C07 | 绿线 | Green Line | trolley green with one white stripe and rivet dots (no transit logo) |
| C08 | 铜绿 | Copper Patina | verdigris over copper, brighter copper on worn edges |
| C09 | 回火蓝 | Temper Blue | heat-tint gradient on steel: straw -> bronze -> purple -> blue |
| C10 | 赤黑数码 | Red-Black Digital | pixel camo in red, black and charcoal |

B tier (animated finish + light effects):
| id | 中文 | English | finish and effect |
|---|---|---|---|
| B01 | 霓虹夜 | Neon Night | black body, pink / cyan neon edge lines that pulse slowly and run along the edges on inspect |
| B02 | 冰川 | Glacier | ice-blue translucent-looking blade, frost crystals, sparkles; cold mist on draw |
| B03 | 熔岩 | Magma | cracked obsidian, orange cracks breathing; a few embers on draw |
| B04 | 电路 | Circuit | green board with copper traces, light pulses running along the traces |
| B05 | 极光 | Aurora | deep navy with green / teal / violet bands drifting through the finish |

A tier (top tier: effects + sounds + special inspect):
| id | 中文 | English | look | draw | special inspect (per weapon, see below) | sounds |
|---|---|---|---|---|---|---|
| A01 | 哈士奇之魂 | Husky Spirit | silver-white with ice-blue energy veins | frost wisps curl up the weapon | a spectral husky head forms out of frost particles, howls, then bursts into ice shards | frost crackle, a synthesised howl |
| A02 | 东北风暴 | Nor'easter | slate grey, white lightning veins | a crackle and a flash along the edge | storm cloud at the hilt / receiver, lightning arcs jump along the weapon three times, snow flecks | thunder rumble, electric zaps |
| A03 | 星海 | Stellar Tide | deep space inside the metal: moving stars and nebula | the weapon fades in from stars | the weapon dissolves into stars and re-forms | chimes, a soft shimmer |
| A04 | 熔炉 | Foundry | dark iron with molten seams | a spark shower | the metal heats dull red -> white, sparks fly, then quench: steam hiss, cools back | anvil clang, hiss |
| A05 | 全息 | Hologram (ISEC glass) | translucent-looking holographic panels, scan lines | materialises from voxels | holographic rings orbit, a scan line sweeps, brief glitches, abstract data glyphs (no text) | digital chirps |

Special inspect = the weapon's normal inspect motion + the theme's effect / sound timeline (keyed to inspect progress) + one
flourish move that keeps the hand on the weapon: knives roll about the grip axis (karambit: a spin round the finger ring),
the butterfly keeps its GLB clip and gets the effect timeline plus a blade-axis roll in its open window, the rifle tilts /
rolls to show its side and scope. Each A skin has its own timeline for each of the four weapons.

## Kill effects (A tier)
Owner 2027-01-01: A 级要有击杀特效和音效. Every A skin has a kill effect and a kill sound, on all four weapons.
- **Trigger:** a kill made with the weapon that wears the A skin: a rifle shot (`ev.w === 'sniper'`: the attacker's rifle
  skin) or a knife hit (`ev.w === 'knife'`: the skin of the knife the attacker holds). It runs from the replicated `hit`
  event with `kill` (index.js `applyEvent`, right after the streak is counted), so host, guests and bots all go through the
  same path; the attacker's skin comes from his synced skin code (`a.skinPack`), the local player's from his own choice.
- **World effect (everyone, at the victim):** pooled particles in the campus scene (the world `Points` draw call, at
  most two spirit shapes at a time, plus a tiny normal-blended pool for a spirit's glowing head sprite so it reads on
  bright walls), about 1–1.5 s; a spirit scales with each viewer's distance. Bots with A skins trigger it too.
- **Killer only (the local player):** a themed banner with the theme's own emblem (original canvas art, the theme name
  中文 + English, `×N` from a 2-kill streak up), the same emblem as a small icon in the kill feed, and a brief screen-edge
  tint in the theme colour.
- **Kill sound (killer only):** a themed layer on top of the normal kill confirm, below the shot's level, that escalates
  with the killer's streak (`a.streak` 1 → 5+).
- **Hook** (theme file): `kill: { banner: { zh, en, color, emblem(g, S) }, world(fxCtx, victimPos, dir), sound: 'name' }`;
  `sound` gets `p.streak`. A themes without one get a generic star-badge banner, a burst in the theme colours and the shared
  `A:kill` chime.

| id | kill effect (world) | kill sound |
|---|---|---|
| A01 | frost burst, ice shards, a spectral husky head rises from the body, howls and shatters | ice-bell chord climbing 2 semitones per streak step; 2+: octave bell, 3+: a short howl, 5+: shimmer + low thump |
| A02 | a lightning strike on the victim, arcs crawling over the ground, a puff of snow | thunder crack, longer rumble with the streak |
| A03 | the body's spot collapses into a small star that flares and scatters stardust | rising chimes, more voices with the streak |
| A04 | a molten splash with sparks that bounce off the ground, then steam | anvil clang, pitch and hiss grow with the streak |
| A05 | the victim's outline dissolves into voxels, a scan ring sweeps outwards | digital chirp arpeggio, longer with the streak |

## Rules
- Weapon only (arms never change). The airdrop gold override wins while it is on and gives the skin back afterwards.
- Performance: textures generated once (canvas, <= 512 x 512, cached per skin, disposed when unused); shaders compiled
  before first use (no hitch on select / draw); effects pooled (no per-frame allocations); at most +4 draw calls for
  effects (kill effects included); no new cost at all with the default look.
- Other players and bots: the third-person weapon shows the skin's base finish (and A / B glow); skins go over the network
  in the player input and snapshots. Bots pick a seeded random skin.
- Saved per weapon in localStorage; URL switches for tests.
- No Ctrl key bindings; no browser-reserved function keys.
