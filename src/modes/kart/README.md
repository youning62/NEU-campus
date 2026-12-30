# 校园卡丁车 Campus Kart: replacing the placeholder models

The kart, the driver and the item box are placeholders built from primitives. Each one comes from a single loader
function in `models.js`, and nothing else in the mode builds those meshes:

| hook | returns | used by |
|---|---|---|
| `createKartModel(color, { name })` | `THREE.Object3D` (the chassis) | `index.js`, once per kart (8) |
| `createDriverModel(color, { name })` | `THREE.Object3D` (the driver) | `index.js`, placed at `kart.userData.seat` |
| `createItemBoxModel()` | `{ geometry, material }` | `items.js`, drawn as one `InstancedMesh` |

## Conventions (keep these)

- Units are metres and +y is up.
- The kart faces **−z** (forward). Its origin is on the ground, midway between the axles. The placeholder is about
  1.5 m wide and 2.6 m long, and the collision radius is 0.85 m (`KART.radius` in `kart.js`).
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

## Other files

- `track-test.js`: the track data. It holds the centreline points, width, boost pads, item rows, ramps, and the
  format notes, plus `trackFromLayoutZone()` for a road zone from campus_layout.json.
- `track.js`: the spline, projection, ground caches and track furniture.
- `arrows.js`: the ground chevrons.
- `kart.js`: physics.
- `drift.js`: drift and mini-turbo tiers.
- `items.js`: the items and item boxes.
- `ai.js`: the opponents.
- `fx.js`: particles.
- `audio.js`: WebAudio synthesis.
- `hud.js`: the HUD, pause menu and results.
- `index.js`: `enter()` / `exit()` and the race loop.

## Playing

- Start it from the menu (M → 模式 Mode: 校园卡丁车) or with `?mode=kart`. Leave it with 返回校园 in the pause menu
  or on the results screen, or with 校园漫游 in the menu. The walker returns to where it was.
- Keys: W/↑ throttle, S/↓ brake and reverse, A/D or ←/→ steer, Shift/Space drift (hold), E/Ctrl item (hold a 滑皮
  Slick to drag it behind you as a shield), R respawn, Esc/P pause. A gamepad works too (standard mapping): RT/A throttle, LT/B
  brake, the left stick or d-pad to steer, RB/X drift, LB/Y item, Back respawn, Start pause.
- 自动加速 Auto-accelerate: turn it on in the pause menu or with `?autoaccel=1`. The choice is remembered in
  localStorage under `neu.kart.autoaccel`.
- Other URL options: `?kartmute=1` turns the sound off, and `?kartseed=N` fixes the AI and item random seed.
- Tests drive the mode through `window.__kart`, which only exists while the mode is on. See `.agent/kart/test.mjs`.
