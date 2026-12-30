# 狙击对局 Sniper Duel

A low-poly, goofy sniper-and-knife deathmatch on the NEU campus, in **Krentzman Quad**. All characters, weapons, animations, sounds and UI are original: everything is procedural geometry and WebAudio synthesis, with no downloaded models or audio. It runs from `file://` inside the single bundled `game.js`.

- **Start it:** press `M` and pick **模式 Mode → 狙击对局**, or open the game with `?mode=sniper`.
- **Leave it:** pick **校园漫游** in the same menu, click **退出 Leave** in the lobby or results screen, or teleport anywhere. You are put back where you were walking.

## Controls

| Key | Action |
|---|---|
| `W A S D` | Move |
| `Space` | Jump |
| `Ctrl` / `C` | Crouch |
| `Shift` | Walk. When scoped, it also holds your breath (about 4 s, then the sway gets worse for a moment) |
| Left mouse button (click on a trackpad) | Fire the sniper, or a light knife slash. Hold it to keep slashing |
| Right mouse button | Sniper: hold to scope. Knife: heavy attack |
| `E` | Sniper: scope on/off, so you can play on a trackpad. Knife: heavy attack. `E` is only bound while the mode is on |
| `1` | Sniper |
| `2` | Knife (your current one) |
| `3` / scroll wheel | Next knife: M9 bayonet → butterfly → karambit |
| `F` | Inspect |
| `` ` `` or hold `Q` | Scoreboard (`Tab` is taken by the campus menu) |
| `H` | Show/hide the help overlay |
| `Esc` | Release the mouse. In single player this pauses; click to resume |
| `M` | Campus menu (map, teleport, mode switch) |

There is no crosshair when you hip-fire the sniper. That is on purpose: a no-scope is a gamble.

## Rules

- **Mode:** free-for-all deathmatch. The match ends at the kill target (5, 10 or 20) or when the timer runs out (2, 5 or 10 min). You respawn 3 s after dying, at the spawn point farthest from living enemies.
- **Health:** 100 HP.
- **Sniper:** 100 damage, multiplied by the body part hit. Head ×2.5 (separate head hitbox), body ×1, upper arm ×0.65, forearm ×0.55, thigh ×0.75, shin ×0.6.
  - After each shot the bolt cycles. The cooldown is 1.2 s (`SNIPER.cooldown` in `weapons/sniper.js`), and you cannot fire during it.
  - Hip-fire and moving add spread. Scoped and still is pin-point.
- **Knives:**
  - Light attack: 38 damage, 90 as a backstab.
  - Heavy attack: 65 damage, 180 as a backstab, which always kills.
  - A backstab means you are behind the victim, who is facing away. All melee values are in `KNIFE` in `weapons/knives.js`.
- **Callouts:** 爆头 HEADSHOT, 盲狙 NO-SCOPE (kill while not scoped), 空中击杀 AIRBORNE (shooter or victim in the air), 背刺 BACKSTAB, and kill streaks.

### Bots

- **Count and difficulty:** 1–5 bots, each easy, normal or hard. The difficulty sets reaction time, aim error, turn rate, how often a bot aims for the head and how keen it is on knives.
- **Behaviour:** they patrol the lanes, scope and shoot, run to cover behind the props, crouch, peek out, hunt where they last saw you, and charge with knives at close range.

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
| `?kills=N` | Kill target |
| `?time=seconds` | Time limit |
| `?sniperseed=N` | Random seed (makes runs deterministic) |
| `?stun=…` | STUN server(s), see above |
| `?icewait=ms` | ICE gathering timeout |
| `?snipermute=1` | Mute the mode's audio |

## Changing the arena

All the arena data is in **`arena-test.js`**:

- the bounds polygon (outside it you are pushed back in),
- spawn points,
- cover props,
- bot patrol points,
- the lobby overview camera.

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
| Viewmodel knives | `weapons/knives.js` `buildKnifeModels(M)` | Returns `{ knives: [{ group, parts }] }`, with the grip at the origin and the blade along −z. See the notes below the table |
| Animations | `SNIPER_TRACKS`, `KNIFE_TRACKS` | Spline keyframes: `{ t, pos, rot, ...extras, ease }`, sampled by `anim.js` |

Character contract:

- `joints` must include `headC`, `neck`, `hips`, `shoulderL`/`shoulderR`, `elbowL`/`elbowR`, `handL`/`handR`, `hipL`/`hipR`, `kneeL`/`kneeR`, `footL`/`footR` and `grip`.
- `segs` maps the body-segment names (`torso`, `head`, `upperArmL`, …) to `{ mesh, pivot }`.
- The hitboxes (`hitreg.js` `HITBOX_DEF`) and the ragdoll (`ragdoll.js`) read these names.

Knife `parts` are driven by `applyKnifeExtras()`:

- M9: `flip`, `roll`
- butterfly: `ha`, `hb` (handle angles), `spin`
- karambit: `ring` (twirl about the finger ring)

To use a GLB, import it as bytes; the esbuild `binary` loader is set up for `.glb`. Parse it with `GLTFLoader.parseAsync` at the start of `enter()`, and return clones from the builders. Never fetch files at runtime: the game must keep working from `file://`. See `src/modes/kart/README.md` for a worked example of the same pattern.

## Files

| File | What it does |
|---|---|
| `index.js` | `enter` / `exit`, the match flow, the fixed 60 Hz simulation, shooting, damage, events, network glue, test hooks (`window.__sniper`) |
| `arena-test.js` | Arena data |
| `player-fps.js` | Input, shared actor movement, the first-person camera rig (recoil springs, breathing sway, FOV zoom, zoom-scaled sensitivity) |
| `weapons/sniper.js` | Rifle model, tuning, tracks, state machine |
| `weapons/knives.js` | Three knives, their tracks and state machine |
| `viewmodel.js` | First-person arms and weapons in an overlay pass, the procedural sway / bob / recoil layers, compile at entry |
| `anim.js` | Easing, springs, Catmull-Rom keyframe sampling, a seeded RNG |
| `characters.js` | Cartoon characters and their procedural animation |
| `ragdoll.js` | Verlet ragdoll with a comedic launch |
| `bots.js` | AI |
| `hitreg.js` | Ray vs. head sphere and limb capsules, wall occlusion, melee traces, arena bounds |
| `net.js` | WebRTC and the room codes |
| `fx.js` | Hitmarker, floating damage numbers, tracers, confetti / dust bursts |
| `audio.js` | Synthesised gunshot (crack, boom, metallic ring, convolution reverb, slap echo), bolt, hit / kill confirms, knife sounds |
| `hud.js` | DOM HUD, scope overlay, lobby, scoreboard, results |
