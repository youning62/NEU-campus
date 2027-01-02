// Sun shadow update policy (render-pipeline perf pass). ?shpol=0: the previous policy (main.js: re-render every 0.25 s,
// after 2 m of movement, 8 deg of turning or a sun change); ?shsplit=0: no static / moving split; ?perfpass=0: both off.
//
// A shadow update re-renders every caster in the ~240 m frustum around the player (hundreds of draw calls). The old
// policy did that 4 times a second even when nothing had changed (for the moving cars, people and trains) and about 19
// times a second while turning. Now:
//   - the frustum is re-fitted, and the static casters re-rendered, only when it has to move: the player walked 8 m
//     (?shmove=<m>), the view turned 30 deg (?shturn=<deg>; while turning fast up to 75 deg, then once the turn slows),
//     the sun moved, the preset changed the frustum or the map; or when something asked for an update (farCull module
//     swaps, prop-shadow switches, a caster band or other static instanced caster changed); while the player moves, at
//     most every 3 s anyway (?shsafe=<s>, 0 = never) as a catch-all. The texel snapping keeps static shadows exactly in
//     place across re-fits: only the frustum's far edge (170 m ahead) moves.
//   - split: the static casters' map is kept in a cache (one extra colour texture the size of the map). Casters that
//     move (instanced meshes whose instances change every frame: cars, people, trains; found at run time) are drawn on a
//     restored copy ?shdyn=<n> times a second (default 20; the old policy updated them 4 times a second with a full
//     re-render). Restore = one full-screen pass writing the cached colour and the depth it encodes. Only for maps up to
//     ?shsplitmax=<px> (4096: a 64 MB cache; Ultra's 8192 map would need 256 MB more): above it, moving casters get a
//     full re-render 4 times a second while any is in view (as before), everything else as above.
// In a game mode (kart, sniper) the old policy runs unchanged (its casters move in ways this does not track).
import * as THREE from 'three';
import { perfOn, perfNum } from './perfSwitch.js';
import { onSeason } from './season.js';

/**
 * main: { refit(yaw) - the frustum fit (moves the sun camera, sets shadowMap.needsUpdate), fit() - {x, z, yaw} of the
 * last fit, sunMoved() - true when the sun moved since the last fit }
 */
export function createShadowPolicy(ctx, main) {
  if (!perfOn('shpol')) return null;
  const R = ctx.renderer, scene = ctx.scene, sun = ctx.sun, sm = R.shadowMap;
  const split = perfOn('shsplit'), SPLIT_MAX = perfNum('shsplitmax', 4096); // the cache is one more RGBA8 map: 64 MB at 4096
  const splitOn = () => split && sun.shadow.mapSize.x <= SPLIT_MAX;
  const MOVE = perfNum('shmove', 8), TURN = (perfNum('shturn', 30) * Math.PI) / 180, TURN_MAX = (75 * Math.PI) / 180, FAST = 1.5; // rad/s
  const SAFE = perfNum('shsafe', 3), DYN_SPLIT = 1 / Math.max(1, perfNum('shdyn', 20)), DYN_FULL = 1 / 4;
  const stat = { refits: 0, statics: 0, dynamics: 0, dynCasters: 0, reasons: {} };
  ctx.shadowStats = stat;

  let now = 0, staticDirty = true, lastStaticT = -1e9, lastStaticX = 0, lastStaticZ = 0, dynAcc = 0, dynDrawn = 0;
  let prevYaw = null, yawRate = 0, lastMode = null, fcSig = 0, lastSS = null, lastMap = null;
  const why = (k) => { stat.reasons[k] = (stat.reasons[k] || 0) + 1; };
  onSeason(() => { staticDirty = true; why('season'); }); // leaf layers / seasonal materials of the casters

  // ---- casters that move: instanced meshes with castShadow, classified by how often their instances change
  let casters = [], scanT = -1e9, scanN = -1;
  const track = new WeakMap(), dyn = [];
  function rescan() {
    casters = [];
    scene.traverse((o) => { if (o.isInstancedMesh && o.castShadow && o.instanceMatrix) casters.push(o); });
    scanT = now; scanN = scene.children.length;
  }
  function trackCasters() {
    if (scene.children.length !== scanN) { rescan(); staticDirty = true; why('added'); } // objects added / removed
    else if (now - scanT > 4) rescan();
    dyn.length = 0;
    for (let i = 0; i < casters.length; i++) {
      const m = casters[i];
      let s = track.get(m);
      if (!s) { track.set(m, (s = { v: m.instanceMatrix.version, n: m.count, hit: -1e9, dyn: false })); continue; }
      const v = m.instanceMatrix.version, n = m.count;
      if (v !== s.v || n !== s.n) {
        s.v = v; s.n = n;
        if (!s.dyn && now - s.hit < 1) { s.dyn = true; staticDirty = true; why('newMover'); } // changed twice within 1 s
        else if (!s.dyn) { staticDirty = true; why('band'); } // a one-off change (distance band refresh)
        s.hit = now;
      } else if (s.dyn && now - s.hit > 10) { s.dyn = false; staticDirty = true; why('moverStopped'); }
      if (s.dyn && m.castShadow) dyn.push(m);
    }
    stat.dynCasters = dyn.length;
  }
  const shown = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };

  // farCull module swaps (it does not ask for a shadow update itself)
  function farCullSig() {
    const E = ctx.farCull && ctx.farCull.entries; if (!E) return 0;
    let h = E.length;
    for (let i = 0; i < E.length; i++) if (E[i].shown) h = (h * 31 + i + 1) | 0;
    return h;
  }

  /** per frame, before the render; false = not handled (a game mode: main.js runs the old policy) */
  function frame(dt, yaw) {
    if (ctx.renderHold) return true; // warm-up running, no render this frame
    now += dt;
    if (ctx.mode) { lastMode = ctx.mode; staticDirty = true; return false; }
    if (lastMode) { lastMode = null; staticDirty = true; why('mode'); }
    if (sm.needsUpdate) { staticDirty = true; why('external'); } // someone else asked (presets, farCull periphery, warm-up)
    const sig = farCullSig(); if (sig !== fcSig) { fcSig = sig; staticDirty = true; why('farCull'); }
    trackCasters();
    // turning speed (smoothed), for deferring re-fits during a fast turn
    if (prevYaw !== null && dt > 0) { const d = Math.abs(Math.atan2(Math.sin(yaw - prevYaw), Math.cos(yaw - prevYaw))) / dt; yawRate += (d - yawRate) * Math.min(1, dt * 12); }
    prevYaw = yaw;
    const f = main.fit(), p = ctx.player.pos;
    const moved = Math.hypot(p.x - f.x, p.z - f.z) > MOVE;
    const dyaw = Math.abs(Math.atan2(Math.sin(yaw - f.yaw), Math.cos(yaw - f.yaw)));
    const turned = dyaw > TURN && (yawRate < FAST || dyaw > TURN_MAX);
    const ss = ctx.qualitySettings && ctx.qualitySettings.shadowDist, mapSz = sun.shadow.mapSize.x;
    const cfg = ss !== lastSS || mapSz !== lastMap || !sun.shadow.map; lastSS = ss; lastMap = mapSz;
    const sunMv = main.sunMoved();
    if (moved || turned || sunMv || cfg) {
      why(moved ? 'move' : turned ? 'turn' : sunMv ? 'sun' : 'config');
      main.refit(yaw); stat.refits++; staticDirty = true;
    } else if (SAFE > 0 && now - lastStaticT > SAFE && Math.hypot(p.x - lastStaticX, p.z - lastStaticZ) > 0.5) { staticDirty = true; why('safe'); }
    // moving casters: on their own clock; one more update after the last one left the picture (erase its shadow)
    const sp = splitOn();
    dynAcc += dt;
    let dynNow = false;
    if (dynAcc >= (sp ? DYN_SPLIT : DYN_FULL)) {
      let vis = 0; for (let i = 0; i < dyn.length; i++) if (shown(dyn[i])) vis++;
      if (vis > 0 || dynDrawn > 0) { dynNow = true; dynAcc = 0; }
    }
    if (staticDirty) { lastStaticT = now; lastStaticX = p.x; lastStaticZ = p.z; }
    sm.needsUpdate = staticDirty || dynNow;
    if (!sp && sm.needsUpdate) { // full re-renders (no split, or a map too big for a cache)
      if (staticDirty) stat.statics++; else stat.dynamics++;
      staticDirty = false; dynDrawn = 0; for (let i = 0; i < dyn.length; i++) if (shown(dyn[i])) dynDrawn++;
    }
    return true;
  }

  // ---- split: static map cache + moving casters drawn over a restored copy
  let warmQuad = null;
  if (split) {
    let cache = null;
    const quadMat = new THREE.ShaderMaterial({
      name: 'shadowRestore',
      uniforms: { tCache: { value: null } },
      vertexShader: 'varying vec2 vUv;\nvoid main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4( position.xy, 0.0, 1.0 ); }',
      fragmentShader: '#include <packing>\nuniform sampler2D tCache;\nvarying vec2 vUv;\nvoid main() { vec4 c = texture2D( tCache, vUv ); gl_FragColor = c; gl_FragDepth = unpackRGBAToDepth( c ); }',
      depthTest: true, depthWrite: true, depthFunc: THREE.AlwaysDepth, blending: THREE.NoBlending, side: THREE.DoubleSide,
    });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
    quad.customDepthMaterial = quadMat; quad.frustumCulled = false; quad.castShadow = true; quad.matrixAutoUpdate = false; quad.name = 'shadow-restore';
    const root = new THREE.Object3D(); // not in the scene: its children array is filled per update, nothing is re-parented
    root.layers.mask = quad.layers.mask = 0xffffffff; // pass any camera's layer test (the shadow pass tests the player camera's)
    const kids = [quad], off = [], none = [];
    const orig = sm.render;
    sm.render = function (lights, sc, camera) {
      if (!splitOn()) { // a map too big for a cache (Ultra): full re-renders, cache freed
        if (cache) { cache.dispose(); cache = null; quadMat.uniforms.tCache.value = null; }
        return orig.call(this, lights, sc, camera);
      }
      if (ctx.shadowWarm || ctx.mode || lights.length !== 1 || lights[0] !== sun || !sm.enabled || !(sm.autoUpdate || sm.needsUpdate)) {
        if (sm.enabled && (sm.autoUpdate || sm.needsUpdate) && lights.length) staticDirty = true; // the cache no longer matches
        return orig.call(this, lights, sc, camera);
      }
      const shadow = sun.shadow;
      kids.length = 1;
      for (let i = 0; i < dyn.length; i++) if (shown(dyn[i])) kids.push(dyn[i]);
      if (staticDirty || !cache || !shadow.map || cache.image.width !== shadow.map.width || cache.image.height !== shadow.map.height) {
        off.length = 0;
        for (let i = 1; i < kids.length; i++) { off.push(kids[i]); kids[i].castShadow = false; }
        for (let i = 0; i < dyn.length; i++) if (dyn[i].castShadow) { off.push(dyn[i]); dyn[i].castShadow = false; } // hidden movers too
        try { orig.call(this, lights, sc, camera); } finally { for (const m of off) m.castShadow = true; }
        const map = shadow.map;
        if (!cache || cache.image.width !== map.width || cache.image.height !== map.height) {
          if (cache) cache.dispose();
          cache = new THREE.FramebufferTexture(map.width, map.height); cache.name = 'shadow.static';
          quadMat.uniforms.tCache.value = cache;
        }
        const prev = R.getRenderTarget(), face = R.getActiveCubeFace(), mip = R.getActiveMipmapLevel();
        R.setRenderTarget(map); R.copyFramebufferToTexture(cache); R.setRenderTarget(prev, face, mip);
        staticDirty = false; stat.statics++;
        if (kids.length === 1) { dynDrawn = 0; return; }
        sm.needsUpdate = true;
      } else stat.dynamics++;
      root.children = kids;
      try { orig.call(this, lights, root, camera); } finally { root.children = none; }
      dynDrawn = kids.length - 1;
    };
    warmQuad = quad;
  }

  const api = {
    frame, stat,
    /** warm-up (src/core/warmup.js): the restore pass's quad, drawn once as a caster there (its program is compiled at
     * load, not at the first moving-caster update); null when the split is off */
    warmMesh: () => (warmQuad && splitOn() ? warmQuad : null),
    invalidate() { staticDirty = true; },
    /** re-fit the frustum to the current view now (tests: the look the old 8 deg / 2 m policy would show) */
    refitNow() { main.refit(prevYaw ?? 0); staticDirty = true; why('forced'); },
  };
  ctx.shadowPolicy = api;
  return api;
}
