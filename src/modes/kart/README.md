# 校园卡丁车 Campus Kart: replacing the placeholder models

The kart, the driver, the item box, the cruise-rocket shell and the leader drone are placeholders built from
primitives. Each one comes from a single loader function in `models.js`, and nothing else in the mode builds those
meshes:

| hook | returns | used by |
|---|---|---|
| `createKartModel(color, { name })` | `THREE.Object3D` (the chassis) | `index.js`, once per kart (8) |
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

## Swapping in a GLB

The game is bundled into one `game.js` that also runs from `file://`, so do not fetch files at runtime. Import the
GLB as bytes; esbuild's `binary` loader is already configured for `.glb`, the same way `src/world/b/_glb.js` embeds
the building GLBs:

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
`respawn`, `drift`, `boosts`, `items` (one block per item id), `odds` (tiers, weights, limits), `ai`, `camera`.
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

The item is rolled at pickup. The tier comes from r = (rank − 1) / max(1, N − 1): T1 for 1st, T2 for r ≤ 0.25, T3 for
≤ 0.55, T4 for ≤ 0.85, T5 above that. With N = 2 the 2nd is T2. Distance gate: less than 18 % of a lap behind 1st caps
the tier at T3. In a duel (N = 2), 2nd more than 30 % of a lap behind gets T3, and more than 60 % gets T4. Weights per
tier are in `RACE.odds.weights`. Limits:

- During the opening 30 s there is no lightning, drone, ink or missile.
- For 30 s after anyone fires lightning, a drone or ink, none of those three can be rolled. This is one shared
  cooldown for the group (`odds.cooldownShared`; set it to `false` for per-item cooldowns).
- On-map caps count items held, rolling or active (ink and lightning effect windows, drones in flight, karts in a
  missile): lightning 1, drone 1, ink 1, missile 2 (`caps.autopilot_missile`).

A disabled item gets weight 0 and the rest are renormalised. AI karts roll with the same tiers and limits.

## Debug panel (F9, kart mode only)

F9 opens a collapsible panel (F9 is not used by the core game or the sniper mode). It has:

- one button per item that puts it in your slot;
- 生成测试对手, which puts three AI karts around you and lets them drive;
- a collision-mode toggle;
- a live readout of the drift state, charge and tier, speed and top speed, status flags and timers, item tier T1–T5
  with rank and gap, opening protection, cooldowns, on-map caps and disabled items.

## Other files

- `track-test.js`: the track data. It holds the centreline points, width, boost pads, item rows, ramps, and the
  format notes, plus `trackFromLayoutZone()` for a road zone from campus_layout.json.
- `track.js`: the spline, projection, ground caches and track furniture.
- `arrows.js`: the ground chevrons.
- `raceConfig.ts`: every gameplay number.
- `kart.js`: physics, status state machine, kart-vs-kart contact.
- `drift.js`: the hop/drift state machine and mini-turbo tiers.
- `items.js`: the 12 items and the item boxes.
- `odds.js`: item tiers, weights and limits.
- `ai.js`: the opponents.
- `fx.js`: particles.
- `audio.js`: WebAudio synthesis.
- `hud.js`: the HUD, item icons, ink overlay, lightning flash, golden ring, debug panel, pause menu and results.
- `index.js`: `enter()` / `exit()` and the race loop.

## Playing

- Start it from the menu (M → 模式 Mode: 校园卡丁车) or with `?mode=kart`. Leave it with 返回校园 in the pause menu
  or on the results screen, or with 校园漫游 in the menu. The walker returns to where it was.
- Keys:
  - W/↑ throttle, S/↓ brake and reverse, A/D or ←/→ steer.
  - Space/Shift hop and drift: press to hop, hold a direction through the landing to drift, release to fire the boost.
  - E/Ctrl item: press for most items; hold a 滑皮 Slick to drag it behind you as a shield; press Gold Turbo
    repeatedly.
  - R respawn, Esc/P pause, F9 debug panel.
- Gamepad (standard mapping): RT/A throttle, LT/B brake, the left stick or d-pad to steer, RB/X hop and drift, LB/Y
  item, Back respawn, Start pause.
- 自动加速 Auto-accelerate: turn it on in the pause menu or with `?autoaccel=1`. The choice is remembered in
  localStorage under `neu.kart.autoaccel`.
- Other URL options: `?kartmute=1` turns the sound off, and `?kartseed=N` fixes the AI and item random seed.
- Tests drive the mode through `window.__kart`, which only exists while the mode is on. See `.agent/kart/test.mjs`.
