# 狙击对局 Sniper Duel

A low-poly, goofy sniper-and-knife deathmatch on the NEU campus, in **Krentzman Quad**. All characters, weapons, animations, sounds and UI are original: everything is procedural geometry and WebAudio synthesis, with no downloaded models or audio. The first-person knife arm (glove, three knives, every clip) is built by our own headless Blender script from a JSON timing table (see [Knives](#刀具-knives-v2)). It runs from `file://` inside the single bundled `game.js`.

- **Start it:** press `M` and pick **模式 Mode → 狙击对局**, or open the game with `?mode=sniper`.
- **Leave it:** pick **校园漫游** in the same menu, click **退出 Leave** in the lobby or results screen, or teleport anywhere. You are put back where you were walking.

## Controls

| Key | Action |
|---|---|
| `W A S D` | Move |
| `Space` | Jump |
| `C` | Crouch (no Ctrl: Ctrl+W closes the browser tab on Windows) |
| `Shift` | Walk. When scoped, it also holds your breath (about 4 s, then the sway gets worse for a moment) |
| Left mouse button (click on a trackpad) | Fire the sniper, or a light knife slash. Hold it to keep slashing |
| Right mouse button | Sniper: hold to scope. Knife: heavy attack |
| `E` | Sniper: scope on/off, so you can play on a trackpad. Knife: heavy attack. `E` is only bound while the mode is on |
| `1` | Sniper |
| `Q` / `2` / `3` | Knife: the three keys do the same. From the sniper: your last knife, with its deploy. Pressed again with a knife out: the next knife type (M9 bayonet → butterfly → karambit → M9), with its own deploy |
| Scroll wheel | Cycle all four weapons: sniper → M9 → butterfly → karambit |
| `R` | Sniper: reload (5-round magazine; it also reloads by itself when empty). Knife: cancel the deploy / inspect / finished slash straight back to idle |
| `F` | Inspect (again during an inspect: restart it) |
| `Shift` / `F` during 影刃疾走 Shadow Sprint | Dash (instead of walk / inspect), see [Airdrop](#空投-airdrop) |
| `F9` | Airdrop debug panel |
| `Tab` (hold) | Scoreboard (`` ` `` works too). During a match `Tab` belongs to the scoreboard (also under pointer lock); in the lobby it still opens the campus menu. `Tab` never moves the browser focus while the mode is on |
| `H` | Show/hide the help overlay |
| `Esc` | Release the mouse. In single player this pauses; click to resume |
| `M` | Campus menu (map, teleport, mode switch) |

There is no crosshair when you hip-fire the sniper. That is on purpose: a no-scope is a gamble.

## Rules

- **Mode:** free-for-all deathmatch. The match ends at the score target (5, 10 or 20 points; a kill is worth 1, airdrop kills 2, see [Airdrop](#空投-airdrop)) or when the timer runs out (2, 5 or 10 min). The scoreboard ranks by score, then kills. You respawn 3 s after dying, at the spawn point farthest from living enemies.
- **Health:** 100 HP.
- **Sniper:** 100 damage, multiplied by the body part hit. Head ×2.5 (separate head hitbox), body ×1, upper arm ×0.65, forearm ×0.55, thigh ×0.75, shin ×0.6.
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
- **Behaviour:** they patrol the lanes, scope and shoot, run to cover behind the props, crouch, peek out, hunt where they last saw you, and charge with knives at close range.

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

## 刀具 Knives v2

The first-person knife arm is one rigged, skinned low-poly arm with a cartoon glove, holding one of three original knife models: an M9-type bayonet, a butterfly knife and a karambit. `tools/blender/sniper_viewmodel.py` builds it headless and deterministically from `assets/modes/sniper/knife-anim.json` (re-runs give a byte-identical GLB). The runtime reads the same JSON for clip lengths, sound events, flip / free windows and tuning. The GLB is parsed only when the mode starts, from a lazily imported module; with the mode off none of it loads.

- **Deploys** (`Q` / `2` / `3`, the wheel): M9 unsheathe → tilted 360° toss → catch (scrape 0.05 s, clench 0.38 s); butterfly flick → flip → lock (clack 0.10, flip 0.24, lock 0.42); karambit hook → 360° spin on the index finger → brake (whoosh from 0.12, grip 0.45). The butterfly has a rare deploy and a rare inspect (3 %; `?knife_rare=1` always plays them).
- **Inspect** (`F`) on every knife, with its own clicks. Light / heavy / backstab work exactly as before.
- **Feel**: every sound is scheduled ahead on the WebAudio clock, so it lands on the frame it belongs to; a lock is a hard brake plus a short wrist spring (1–2 frames of overshoot); a knife in the air trails its path by a frame or so.
- **Cancel**: `R`, `F` again, a slash or a switch cuts a deploy / inspect at any frame and cross-fades from the pose it was in (no snapping back to a rest pose). The cut clip coasts: it keeps its speed at the cut and slows to a stop as it fades out, and every bone blends along the arc that stays continuous, so a toss or spin cut mid-air never flips the other way round.
- **Layers**: the Blender clips (AnimationMixer), then the lock spring on the wrist, the airborne knife follower, the karambit ring pin, then the viewmodel's sway / bob / recoil.

### 调参指南（中文）

**打开调参面板**：地址后加 `?knifetune=1`（如 `index.html?mode=sniper&knifetune=1`），右上角出现「刀具调参」面板。先按 `Esc` 释放鼠标，再拖滑块；改动立即生效，点「出刀 deploy」「检视 inspect」「换刀 next」直接看效果。满意后点「复制配置 copy config」（剪贴板不可用时会弹出文本框，手动全选复制），粘贴覆盖 `assets/modes/sniper/knife-anim.json` 里的 `"tune": { ... }`，再 `node tools/build.mjs` 重新打包。「重置 reset」恢复默认。只改 `tune` 不用重跑 Blender。

| 参数（`tune.` 下） | 默认 M9 / 蝴蝶 / 爪刀 | 手感：调大 ↔ 调小 | 安全范围 |
|---|---|---|---|
| `knife.*.timeScale` | 1 / 1 / 1 | 整段动作速度。大：更快更利落；小：更慢更"沉"。音效自动跟着对齐 | 0.8 – 1.3 |
| `knife.*.flipSpeed` | 1 / 1 / 1 | 只改空中翻转那几帧（M9 抛刀、蝴蝶刀翻转；爪刀没有翻转段，此项无效）。大：翻得更猛；小：更飘更慢 | 0.7 – 1.5 |
| `knife.*.overshoot` | 1.0 / 0.8 / 0.9 | 锁定"咔哒"瞬间手腕急刹后的回弹幅度。0：硬停不弹；大：更有劲，过大像果冻 | 0 – 1.5 |
| `knife.*.settleHz` | 7.5 / 9 / 8 | 回弹快慢。大：更脆更短；小：更软更拖 | 6 – 12 |
| `knife.*.settleDamp` | 0.42 / 0.45 / 0.40 | 回弹晃几下。小：多晃几下更弹；接近 1：一下停住 | 0.3 – 0.7 |
| `knife.*.lagFrames` | 1.5 / 1 / 1 | 刀离手时（M9 抛刀、蝴蝶刀稀有动作）刀身落后路径几帧。大：更飘、甩感强；0：死跟手 | 0 – 3 |
| `blend.switch` | 0.08 s | 收刀 / 换刀的过渡（也是换刀后的等待）。短：切得更快更干脆；太短会闪 | 0.05 – 0.15 |
| `blend.inspect` | 0.12 s | 进入检视的过渡。短：更突然；长：更顺 | 0.08 – 0.2 |
| `blend.restart` | 0.10 s | 检视中再按 `F` 重新开始的过渡 | 0.06 – 0.15 |
| `blend.cancel` | 0.10 s | 按 `R` 取消回待机的过渡。短：收得更快 | 0.06 – 0.15 |
| `blend.attack` | 0.09 s | 出刀 / 检视中挥砍的过渡。短：挥砍更跟手 | 0.05 – 0.12 |
| `blend.end` | 0.12 s | 动作播完回待机的过渡 | 0.08 – 0.2 |
| `rareChance` | 0.03 | 蝴蝶刀稀有出刀 / 稀有检视的概率（0.03 = 3 %；`?knife_rare=1` 必出） | 0 – 0.1 |
| `eventOffset.<音效>` | 0 s | 某个音效整体提前（负）或推后（正），画面不动。音效名：scrape、clench、clack、flip、lock、whoosh、grip、catch | −0.015 – +0.015（保持在 1 帧内） |

过渡时间都短于 0.05 s 会看到跳帧。影刃疾走 Shadow Sprint 期间所有刀动作 ×1.5（与 `timeScale` 相乘）。

改动作本身（姿势、关键帧、事件时间）要重新导出模型：编辑 `knife-anim.json` 的 `poses` / `clips`，运行后台 Blender `blender -b --factory-startup -P tools/blender/sniper_viewmodel.py`（会打印每段的刀刃—手指最小间隙 `minClearance_mm`，必须 > 0），再重新打包。骨骼名（`Shoulder`、`Forearm`、`Hand`、各手指、`Weapon`、`M9_Root`、`SafeHandle_Root` → `Blade` → `BiteHandle`、`Karambit_Root`）是运行时约定，不要改名。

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
| `?knifetune=1` | Knife tuning panel (sliders + 复制配置 copy config), see [调参指南](#调参指南中文) |
| `?knife_rare=1` | Always play the rare butterfly deploy / inspect |

## Changing the arena

All the arena data is in **`arena-test.js`**:

- the bounds polygon (outside it you are pushed back in),
- spawn points,
- cover props,
- bot patrol points,
- the lobby overview camera,
- hand-picked airdrop landing spots (`AIRDROP_ST`, the fallback when the automatic grid finds none).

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
| Viewmodel knife arm | `assets/modes/sniper/sniper-viewmodel.glb`, built by `tools/blender/sniper_viewmodel.py` | One skinned arm (materials named `sleeve` / `glove` / `cuff`), the three knives parented to their bones, one action per clip. Bone names are fixed (see the script header); `knife-vm.js` plays it |
| Rifle animations | `SNIPER_TRACKS` | Spline keyframes: `{ t, pos, rot, ...extras, ease }`, sampled by `anim.js` |
| Knife clips | `assets/modes/sniper/knife-anim.json` | Poses, keys, events, windows and tuning; Blender bakes the keys, the runtime reads the rest |

Character contract:

- `joints` must include `headC`, `neck`, `hips`, `shoulderL`/`shoulderR`, `elbowL`/`elbowR`, `handL`/`handR`, `hipL`/`hipR`, `kneeL`/`kneeR`, `footL`/`footR` and `grip`.
- `segs` maps the body-segment names (`torso`, `head`, `upperArmL`, …) to `{ mesh, pivot }`.
- The hitboxes (`hitreg.js` `HITBOX_DEF`) and the ragdoll (`ragdoll.js`) read these names.

GLBs are imported as bytes (the esbuild `binary` loader is set up for `.glb`) and parsed with `GLTFLoader.parseAsync`; the knife arm does exactly that, from a lazily imported module, when the mode starts. Never fetch files at runtime: the game must keep working from `file://`.

## Files

| File | What it does |
|---|---|
| `index.js` | `enter` / `exit`, the match flow, the fixed 60 Hz simulation, shooting, damage, events, network glue, test hooks (`window.__sniper`) |
| `arena-test.js` | Arena data |
| `player-fps.js` | Input, shared actor movement, the first-person camera rig (recoil springs, breathing sway, FOV zoom, zoom-scaled sensitivity) |
| `weapons/sniper.js` | Rifle model, tuning, tracks (draw, bolt, inspect, reload), state machine, magazine timing |
| `weapons/knives.js` | Knife gameplay numbers (`KNIFE`) and names |
| `weapons/knife-sim.js` | Knife state machine (deploy / idle / inspect / slashes / cancel, rare rolls), fixed 60 Hz, clip time from `knife-anim.json` |
| `knife-anim.js` | Clip table from `knife-anim.json`, live `TUNE`, clip-time maths (time scale, flip windows, real time between two clip times) |
| `knife-vm.js` | Rigged knife arm: GLB parse, AnimationMixer layer stack with cross-fades, lock spring, weapon follower, karambit ring pin, foley scheduling |
| `knife-foley.js` | Synthesised knife sounds (scrape, clench, clack, flip, lock, whoosh, grip, catch) |
| `knife-tune.js` | The `?knifetune=1` panel |
| `viewmodel.js` | First-person rifle + arms and the knife rig in an overlay pass, the procedural sway / bob / recoil layers, compile at entry |
| `assets/modes/sniper/` | `knife-anim.json` (timing / tuning source), `sniper-viewmodel.glb` (+ `.blend`), built by `tools/blender/sniper_viewmodel.py` |
| `anim.js` | Easing, springs, Catmull-Rom keyframe sampling, a seeded RNG |
| `characters.js` | Cartoon characters and their procedural animation |
| `ragdoll.js` | Verlet ragdoll with a comedic launch |
| `bots.js` | AI |
| `hitreg.js` | Ray vs. head sphere and limb capsules, wall occlusion, melee traces, arena bounds |
| `net.js` | WebRTC and the room codes |
| `fx.js` | Hitmarker, floating damage numbers, tracers, confetti / dust bursts |
| `audio.js` | Synthesised gunshot (crack, boom, metallic ring, convolution reverb, slap echo), bolt, hit / kill confirms, knife sounds |
| `hud.js` | DOM HUD, scope overlay, lobby, scoreboard, results |
| `airdrop/index.js` | Airdrop mechanic: rhythm, spawn / land / pickup, items, death drops, scoring hooks, net state, F9 panel actions, test hooks |
| `airdrop/airdropConfig.ts` | Every airdrop number |
| `airdrop/landing.js` | Landing-spot grid, drawn-ground check, balanced choice |
| `airdrop/visuals.js` | Crate, parachute, light pillar, rings, boards, drop, halo, gold swap, x-ray |
| `airdrop/gold.js` | Generic material swap with restore (any Object3D, skinned meshes included) |
| `airdrop/hud.js` | Banners, pickup bar, badge, dash bar, sky crosshair, debug panel |
| `airdrop/bots.js` | Bot roles (contest / overwatch) and item use |
| `airdrop/nav.js` | Bots' walk grid + A* (to the drop, round the cover boards) |
