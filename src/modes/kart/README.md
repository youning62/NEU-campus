# 校园卡丁车 Campus Kart: models, vehicles and the race

Since v18i the karts are the owner's four campus vehicles (GLB files with their own rig and Jump clip, see
**Campus vehicles** below), picked on a select screen. The driver, the item box, the cruise-rocket shell and the
leader drone are still placeholders built from primitives; the primitive kart stays as the fallback if the vehicle
files fail to load. Each model comes from a single loader function in `models.js`, and nothing else in the mode builds
those meshes:

| hook | returns | used by |
|---|---|---|
| `createKartModel(color, { name, vehicle, alwaysNear })` | `THREE.Object3D`: with `vehicle` (`golf` / `patrol` / `trolley` / `shuttle`) the campus vehicle from `vehicles.js` (`userData.anim` = its rig), else the primitive kart | `index.js`, once per kart (8), again when a kart changes vehicle |
| `createDriverModel(color, { name })` | `THREE.Object3D` (the driver) | `index.js`, placed at `kart.userData.seat` |
| `createItemBoxModel()` | `{ geometry, material }` | `items.js`, drawn as one `InstancedMesh` |
| `createRocketShellModel(color, { name })` | `THREE.Object3D` (a rocket body, no face) | `index.js`: shown instead of the kart while `autopilot_missile` runs |
| `createDroneModel({ name })` | `THREE.Object3D`; optional `userData.rotors` (spun) and `userData.led` (blinks) | `items.js`: one per `leader_bomb` in flight |
| `createOutlineHull(kartRoot, scale)` | a back-face shell around the kart; `userData.material` is tinted | `index.js`: the `invincible_star` glow outline |

## Conventions (keep these)

- Units are metres and +y is up.
- The kart faces **−z** (forward). Its origin is on the ground, midway between the axles. The placeholder is about
  1.5 m wide and 2.6 m long, and the collision radius is 0.85 m (`RACE.kart.radius` in `raceConfig.ts`).
- The rocket shell also faces −z with its origin on the ground, about kart-sized. The drone is centred on its origin,
  about 1.2 m across; it flies 3.5 m above its target. All placeholder designs are original (no faces, eyes, spikes,
  wings or mascots).
- The kart root may set `userData.seat` (Vector3, where the driver's origin goes) and `userData.exhaust` (boost flame).
- The item box is centred on its origin and about 1.4 m across. It spins and bobs, and it is scaled to 0 while it
  respawns.
- `disposeTree()` frees everything on exit. GLB meshes are disposed the same way, so do not share their
  geometries or materials with the campus.

## Campus vehicles (`vehicles.js`, `select.js`)

The four files are in `assets/glb/kart/` and are bundled into `game.js` (esbuild `binary` loader, no runtime fetch):

| id | 名称 Name | file | notes |
|---|---|---|---|
| `golf` | 设施部电瓶车 Facilities Cart | `facilities_golf_cart_chibi.glb` | as supplied |
| `patrol` | 校警巡逻车 Campus Patrol | `nupd_patrol_kart_chibi.glb` | car-maker oval on the grille and rear replaced by a plain badge; 4 body textures 2048×1024 → 1024×512 |
| `trolley` | 绿线小电车 Green Line Trolley | `green_line_trolley_single.glb` | as supplied |
| `shuttle` | 红眼接驳车 RedEye Shuttle | `redeye_shuttle_chibi.glb` | same edits as `patrol` |

- **Files:** 3.0 m long, facing +z, origin on the ground. `createVehicle()` puts each in a holder turned 180° (karts
  face −z) and scaled by `VEH.scale` = 0.8, so they are 2.4 m long, 1.5–1.8 m wide and 1.8–2.0 m tall. All four drive
  the same (the same `RACE.kart` numbers and 0.85 m collision radius); only the look differs. They have no separate
  driver (`userData.seat = null`), so `index.js` adds none.
- **Rig the code uses (node names):** `BodyGroup`, `WheelsGroup`, `Wheel_FL/FR_Pivot` → `Wheel_FL/FR` (front:
  steer, then spin), `Wheel_RL/RR` (spin; under a `_Pivot` in some files), `SteeringWheelPivot` (golf cart). FL is the
  vehicle's left (+x in the file).
- **Clips:** every file has one clip, `Jump` (0.62 s: squash, take-off ≈0.1 s, top ≈0.32 s at ≈0.95 m, landing
  ≈0.44 s, landing squash). There are no turn clips, so turning is done on the rig: the front pivots turn up to
  `VEH.steerDeg` (28°) with the steering input, the steering wheel `VEH.wheelTurnDeg` (120°), and the wheels spin with
  the distance driven. A clip whose name matches left/right turn (`TurnLeft`, `turn_right`, `steerLeft`…) would be
  used automatically instead: scrubbed by the steering amount.
- **Jump in the race:** while the kart hops (drift press, `dstate` HOPPING) the clip's flight part (take-off to
  landing, found from `BodyGroup.position`) is scrubbed with the hop timer and its lift scaled to
  `RACE.drift.hopHeight` (0.5 m; the clip lifts the body itself, so `anim.hopOffset()` is 0 then); the landing part
  plays at its own speed. A longer fall (> 0.25 s in the air, e.g. off a ramp) plays the landing part at full size.
  The select screen's 试跳 Jump plays the whole clip as authored.
- **Clip repair at load:** the golf cart and the trolley have a one-frame drop inside the flight (the body rises to
  ≈0.65 m, falls to ≈0.2 m, rises again). `jumpInfo()` detects a single step against the motion on both sides of more
  than a quarter of the lift and replaces that track's flight with a smooth arc (the stats list the repaired tracks).
- **Draws:** each vehicle is merged at load into skinned meshes, one per material, whose bones are the rig nodes
  (every vertex follows the node that owned it): golf 12, patrol 14, trolley 7, shuttle 13 draws. Beyond
  `VEH.lodFar` (20 m) from the camera an AI vehicle switches to one merged mesh (textures replaced by their average
  colour) and back below `VEH.lodNear` (16 m); the player's vehicle always keeps the full model.
- **Pennant:** each kart carries a small flag with a ball on the tip in its racer colour (red is the player), so the
  two karts of each vehicle can be told apart. It is hidden in the showroom and excluded from the Halo glow.
- **Select screen:** `enter()` opens it (phase `select`): the camera orbits the player's vehicle on the start grid,
  the other karts are hidden, the front wheels swing to show the steering. ←/A and →/D switch, Space 试跳 Jump, Enter
  开始比赛 Start, Esc 返回校园 Back; gamepad: d-pad or stick, A/Start start, X jump, B back. The pick is remembered in
  localStorage (`neu.kart.vehicle`); the grid then gets the other three twice. The pause menu and the results screen
  have 🚗 换车 Change vehicle. `?kartcar=1..4` or an id skips the screen.
- **Disposal:** `loadVehicles()` parses the four files once per visit to the mode; each kart clones the template
  (shared geometry and textures, its own materials and skeleton). `setKartVehicle()` frees the per-kart parts,
  `exit()` frees the karts, then `disposeVehicles()` the templates: a second enter/exit cycle returns to the same GPU
  geometry and texture counts.
- **Tests:** `window.__kart.vehicles` = `{ list, current, selecting, loaded, pick(i|id), confirm(), select(),
  jump(holdAt?), stats(), lineup(), lod(), anim(i), height(i) }`. `jump(0.31)` freezes the showroom pose at that clip
  time (screenshots); `jump()` plays it normally.

## Swapping in a GLB

`vehicles.js` is the worked example for the karts. For the other placeholders: the game is bundled into one
`game.js` that also runs from `file://`, so do not fetch files at runtime. Import the GLB as bytes; esbuild's `binary`
loader is already configured for `.glb`, the same way `src/world/b/_glb.js` embeds the building GLBs:

```js
// models.js
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import kartGLB from '../../../assets/glb/kart/kart.glb';      // Uint8Array (esbuild binary loader)

let kartTemplate = null;                                       // parsed once, cloned per kart
export async function preloadKartModels() {
  const gltf = await new GLTFLoader().parseAsync(kartGLB.buffer.slice(kartGLB.byteOffset, kartGLB.byteOffset + kartGLB.byteLength), '');
  kartTemplate = gltf.scene;
}
export function createKartModel(color, { name = 'kart' } = {}) {
  const root = kartTemplate.clone(true);                       // shares geometry; give each kart its own body material:
  root.traverse((o) => { if (o.isMesh) { o.castShadow = true; if (o.material.name === 'body') { o.material = o.material.clone(); o.material.color.set(color); } } });
  root.name = name;
  root.userData.seat = new THREE.Vector3(0, 0.5, 0.2);
  return root;
}
```

Then call `await preloadKartModels()` at the top of `enter()` and make `enter` async. `main.js`'s `ctx.setMode`
already awaits it. If you use Draco/meshopt compression, set the decoder the way `src/world/lib/glb.js` does. Then:

- **Driver:** use the same pattern in `createDriverModel`, or return an empty `Group` if the kart GLB already includes
  the driver.
- **Item box:** it must stay ONE geometry plus ONE material, because it is instanced. Merge the GLB's meshes
  (`BufferGeometryUtils.mergeGeometries`) and use a single material, or a texture atlas for multi-part boxes. For a
  box with several materials, replace the `InstancedMesh` in `items.js` with per-box clones. There are only 8 boxes, so
  that is cheap.
- **Disposal:** when the template is cloned, `disposeTree()` disposes the shared geometry with the first kart that is
  freed. That is harmless, because three re-uploads it on next use. To keep the parsed template for the next race,
  dispose it only in `exit()`.

## Gameplay numbers: `raceConfig.ts`

Every number that drives the race is in `raceConfig.ts` (`export const RACE`); esbuild bundles the `.ts` file
directly. Physics, drift, items, odds, limits, AI and camera import it. Sections: `kart`, `collision`, `spin`,
`respawn`, `drift`, `boosts`, `items` (`slots`, then one block per item id), `odds` (lag-seconds tiers, rank caps,
weights, per-item rules, anti-bagging, pair rules), `ai`, `camera`.
Change a value there and rebuild; `window.__kart.config` shows the live values.

## Kart status (one main state + two side effects)

`kartState(k)` in `kart.js` gives the main state, checked in this order (first match wins):

| precedence | state | what it means |
|---|---|---|
| 1 | `AUTOPILOT_MISSILE` | drives itself along the spline at +50 %, fully invincible, rams spin others out (6.5 s, extended up to 8.0 s until the road is straight) |
| 2 | `INVINCIBLE_STAR` | +33 % top speed, no off-road slowdown, immune to everything, rams spin others out (7.5 s) |
| 3 | `SPINOUT` | spinning in place, no control, speed held at 30 % (1.2 s; items may set their own time) |
| 4 | `INVULN_BLINK` | 1.0 s after a spin: blinking, cannot be hit again, accelerates 2.4x faster |
| 5 | `NORMAL` | |

`SHRUNK` (lightning: half size, top speed −20 %) and `INKED` (ink: HUD blobs for the human, steering −15 %) are side
effects that stack on any main state (`kartFlags(k)`). An attack or trap that reaches a kart is resolved by
`applyHit()` in the same order: missile/star → immune; spinning/blinking/respawning → immune; shield → absorbs it and
is used up; otherwise spin-out. Lightning skips star/missile karts, is absorbed by a shield, and otherwise always
shrinks (a kart already spinning or blinking is shrunk but not spun again). Ink only skips star/missile karts.

## Drift (state machine in `drift.js`)

`NORMAL → HOPPING` only on the Space/Shift keydown edge while on the ground (holding never re-hops). The hop is
0.5 m high and lasts 0.20 s. On landing: Space held with left or right gives `DRIFTING_LEFT` / `DRIFTING_RIGHT`. With
no direction the kart goes back to `NORMAL`, with a 0.1 s grace window on both sides of the landing. While drifting,
the direction is locked. No steer gives yaw and charge 1.0x; steering into the turn gives yaw 1.6x and charge 1.5x;
steering out of it gives yaw 0.28x and charge 0.5x, and never flips the drift. Below 40 % of the base top speed the
drift is cancelled with no boost. Charge tiers are 1.0 (blue, +25 % for 0.65 s), 2.3 (orange, +32 % for 1.6 s) and
4.0 (pink-purple, +40 % for 2.5 s); below 1.0 there is only white smoke. Releasing Space ends the drift at once: the
boost fires, the FOV kicks out by 8°, and the body eases back from its 27° drift yaw and 6° roll.

## Kart-vs-kart contact

`RACE.collision.mode` is `'soft_bump'` (the default) or `'passthrough'` (no kart-kart contact at all). The debug
panel can toggle it. In soft_bump there is no vertical impulse and no roll or pitch (the kart root only ever yaws),
and the yaw rate never changes faster than `kart.yawAccelMax`. There is one impulse per contact, with restitution
0.12, capped at 1.6 m/s, and its sideways part is capped at 3 m/s. Each kart keeps 92–100 % of its speed along its
own heading. Nose-to-tail contacts are turned into a sideways nudge. A star or missile kart touching a normal kart
spins it out (1.2 s).

## Items (12 ids, icons drawn on canvas in `hud.js`)

| id | name | effect |
|---|---|---|
| `single_boost` | 加速罐 Nitro | +35 % for 1.0 s |
| `triple_boost` | 三连加速 Nitro ×3 | three single boosts |
| `shield` | 护盾 Bubble | absorbs one attack, trap, lightning or blast (max 12 s) |
| `slip_trap` | 滑皮 Slick | dropped 2 m behind; 1.0 s spin. Hold the item key to drag it behind as a rear shield |
| `straight_proj` | 直线弹 Bolt | flies straight, reflects off walls (4x), Spin-Out 1.2 s |
| `homing_proj` | 追踪弹 Seeker | homes on the nearest opponent ahead, Spin-Out 1.2 s |
| `ink_splat` | 墨汁 Ink Splash | everyone ranked ahead of the user: 6.0 s of ink, then a fade. The human gets blobs on the HUD; everyone gets steering −15 %, and AI also get noisier steering. Any boost clears it |
| `global_lightning` | 雷暴 Thunderstorm | every opponent: 0.6 s spin, held item lost, half size, top speed −20 %. Recovers by rank: 1st in 11 s, last in 5 s, linear. White flash and thunder |
| `golden_turbo` | 金色涡轮 Gold Turbo | a 9.5 s timer (ring around the icon), unlimited presses, each +35 % for 0.85 s. Not invincible; a hit or lightning ends it |
| `invincible_star` | 无敌光环 Halo | 7.5 s of gold/rainbow glow, see `INVINCIBLE_STAR` |
| `autopilot_missile` | 自动巡航 Cruise Rocket | see `AUTOPILOT_MISSILE`; the kart is drawn as a rocket shell |
| `leader_bomb` | 头名无人机 Leader Drone | flies at 70 m/s to whoever is 1st *now* (the user too, if they are 1st), hovers for 0.7 s, then a 6 m blast: 1st and everyone in range spin 1.4 s |

Leader-drone rule ("清空护盾以外的防御"): a raised shield still absorbs the blast and is used up. Every other defence is
cleared and does not protect, so a dragged slip_trap is lost and its holder is hit.

## Item odds and limits (`odds.js`)

Every kart, player and AI alike, draws through the same roll when it takes a box (`rollFor` in `odds.js`). All the
numbers are in `RACE.odds`.

**Tier from lag seconds (D0–D6).** `lagSeconds` = distance behind the race leader along race progress
(laps × track length + arc length), divided by `kart.maxSpeed` (25 m/s, unboosted). The thresholds `lagThresholds`
(1.0 / 2.5 / 5.0 / 8.0 / 12.0 / 18.0 s) give D0 to D6. The leader, or anyone less than 1 s behind, is D0; 18 s or more
is D6. On a track without progress distance the fallback is the straight-line distance to the leader divided by
`kart.maxSpeed`, and the tier is then capped at `openAreaCapTier` (D4). The cap applies only when the fallback is used.

**Rank cap.** With r = (rank − 1) / max(1, N − 1):

| who | highest tier |
|---|---|
| rank 1 | D0 |
| rank 2 | D3 (D4 in a two-kart race once 10 s or more behind) |
| r ≤ 0.45 | D4 |
| r ≤ 0.70 | D5 |
| everyone else | D6 |

The final tier is min(lag tier, rank cap, open-area cap). The weights per tier are in `RACE.odds.weights`: one row per
item, one column per tier, and each column sums to 100.

**Per-item rules** (`RACE.odds.rules`; items not listed have no grace, no cooldown and no cap):

| item | grace after GO | cooldown | max on map |
|---|---|---|---|
| `global_lightning` 雷暴 | 30 s | 30 s | 1 |
| `autopilot_missile` 自动巡航 | 30 s | – | 2 |
| `golden_turbo` 金色涡轮 | 30 s | – | – |
| `leader_bomb` 头名无人机 | 30 s | 30 s | 1 |
| `ink_splat` 墨汁 | 20 s | 30 s | 1 |
| `invincible_star` 无敌光环 | 15 s | – | – |

- **Grace** counts from GO.
- **Cooldown** is per item. By default it starts when the item is used. For `leader_bomb` it starts when the drone
  explodes or disappears. `odds.cooldownFrom: 'draw'` starts it when the item is drawn from a box instead.
- **Max on map** counts every kart: items held in either slot, a roll in progress, and items active or in flight
  (ink and lightning effect windows, drones in flight, karts in a missile).

**Anti-bagging** (`RACE.odds.bagging`). A kart that is not 1st gets a random weak item (`slip_trap`, `straight_proj` or
`single_boost`) instead of the roll when either of these is true:

- (a) It takes a box from the same item-box row for the 3rd time or more in one lap. Pickups are counted per kart, per
  row and per lap, and the counts reset on a respawn (R or the fall rescue). Only box touches that start a roll count.
- (b) It slowed hard or stopped just before the box: speed below 35 % of `kart.maxSpeed`, or more than 40 % below its
  own peak of the last 1.0 s. A slowdown does not count while a hit, spin-out, blink, ink, shrink, respawn or wall bump
  is active, nor for 1.0 s after it (`exemptTail`), nor in the first 6 s after GO (`startGrace`).

**Pair rules** (`RACE.odds.pair`) apply only with a second item slot (`RACE.items.slots: 2`; the default is 1). The
item in slot 1 limits what the roll for slot 2 can give. The same item twice is allowed only for `slip_trap`,
`straight_proj`, `homing_proj` and `single_boost`. Next to a `golden_turbo` there is no `single_boost`. With two slots,
the slot 2 item moves up when slot 1 is used, and the HUD shows it after a `+`.

The filtered items get weight 0 and the rest are renormalised. If nothing survives, the 1st gets `slip_trap` and
everyone else gets `single_boost`. Every tier D1–D6 keeps a basic item without grace time (`single_boost` or
`triple_boost`), and the test checks this.

## Debug panel (F9, kart mode only)

F9 opens a collapsible panel (F9 is not used by the core game or the sniper mode). It has:

- one button per item that puts it in your slot;
- 生成测试对手, which puts three AI karts around you and lets them drive;
- a collision-mode toggle;
- a live readout of the drift state, charge and tier, speed and top speed, status flags and timers, and the item odds:
  - `lagSeconds`, `distTier`, `rankCap` and the final D-tier;
  - each filtered item and why (grace with time left, cooldown with time left, cap, pair);
  - the anti-bagging state (speed, drop, exemption, row pickups this lap);
  - the per-item cooldown timers and the on-map counts;
  - the last roll, and whether anti-bagging replaced it.

## Other files

- `track-test.js`: the track data. It holds the centreline points, width, boost pads, item rows, ramps, and the
  format notes, plus `trackFromLayoutZone()` for a road zone from campus_layout.json.
- `track.js`: the spline, projection, ground caches and track furniture.
- `arrows.js`: the ground chevrons.
- `raceConfig.ts`: every gameplay number.
- `kart.js`: physics, status state machine, kart-vs-kart contact.
- `drift.js`: the hop/drift state machine and mini-turbo tiers.
- `items.js`: the 12 items and the item boxes.
- `odds.js`: the item roll: lag-seconds tiers, rank caps, weights, per-item limits, anti-bagging, pair rules.
- `ai.js`: the opponents.
- `fx.js`: particles.
- `audio.js`: WebAudio synthesis.
- `hud.js`: the HUD, item icons, ink overlay, lightning flash, golden ring, debug panel, pause menu and results.
- `vehicles.js`: the four campus vehicles: loading, the skinned merge, the far model, the Jump clip and the rig.
- `select.js`: the 选车 select screen overlay (index.js drives the showroom camera and the keys).
- `index.js`: `enter()` / `exit()`, the select phase and the race loop.

## Playing

- Start it from the menu (M → 模式 Mode: 校园卡丁车) or with `?mode=kart`. The 选车 select screen comes first (see
  Campus vehicles). Leave it with 返回校园 in the pause menu or on the results screen, or with 校园漫游 in the menu.
  The walker returns to where it was.
- Keys:
  - W/↑ throttle, S/↓ brake and reverse, A/D or ←/→ steer.
  - Space/Shift hop and drift: press to hop, hold a direction through the landing to drift, release to fire the boost.
  - E item (no Ctrl: Ctrl+W closes the browser tab on Windows): press for most items; hold a 滑皮 Slick to drag it behind you as a shield; press Gold Turbo
    repeatedly.
  - R respawn, Esc/P pause, F9 debug panel.
- Gamepad (standard mapping): RT/A throttle, LT/B brake, the left stick or d-pad to steer, RB/X hop and drift, LB/Y
  item, Back respawn, Start pause.
- 自动加速 Auto-accelerate: turn it on in the pause menu or with `?autoaccel=1`. The choice is remembered in
  localStorage under `neu.kart.autoaccel`.
- Other URL options: `?kartmute=1` turns the sound off, `?kartseed=N` fixes the AI and item random seed, and
  `?kartcar=1..4|golf|patrol|trolley|shuttle` drives that vehicle without the select screen.
- Tests drive the mode through `window.__kart`, which only exists while the mode is on. See `.agent/kart/test.mjs`.
