// Lane B shared helper (r7.0-brief §3 C4): hide the terrain (`ground-*` meshes, y ≈ -0.05, single-sided) over our sunken
// interiors. Since r7.0 the floors are at -0.85 (Curry L1 = NU tunnel = Ell Ground), so the eye (floor + ~1.57) is ABOVE the
// terrain everywhere inside and would see grass / asphalt over the floor. Generalises r6.9's clipGroundOverCurry() (Curry
// main block only) and follows the pattern of snell-library.js clipGroundOverShaft().
//
// How: every ground material gets ONE shader patch (onBeforeCompile, chained with any earlier patch, e.g. Snell's) that
// discards fragments inside any registered quad. All callers share one uniform array, so a later call only updates uniform
// values (no recompile) unless new ground materials appeared. Regions are stored per `key`, so each interior owns its own set
// and a repeat call with the same key replaces it (call with null / [] to clear).
//
// API:
//   import { clipGround, clipVolume, CURRY_FRAME, uvToWorld } from './clipground.js';
//   clipGround(ctx, key, { uv, frame, quads })
//     ctx   : the interior build ctx ({ THREE, scene })
//     key   : string, e.g. 'curry-student-center' / 'ell-hall'
//     uv    : [[u0, u1, v0, v1], ...] axis-aligned rects in a plan frame (default CURRY_FRAME = Curry georef.py W/UV)
//     frame : { O: [x, z], TU: [x, z], NV: [x, z] } orthonormal plan frame for `uv`; world = O + u*TU + v*NV
//     quads : [[[x, z] x 3 or 4], ...] world (x, z) polygons (any 3–4 vertex polygon; even-odd test, so concave is fine).
//             Use this for plans whose georef is not orthonormal (e.g. Ell's similarity fit georef.T()): pass T() corners.
//   Returns the total number of quads now clipped (all keys). At most 48 quads in all; extra ones are dropped with a
//   console warning.
//   clipVolume(ctx, key, { root, uv, frame, quads, y0, y1 })  (r7.0, Curry): the same, but for the meshes under the scene
//     object named `root` (any depth) and only for world y0 < y < y1. Used to hide an exterior module's placeholder interior
//     behind its glass where lane B has the real one. The scene object is looked up again every second for up to 60 s (the
//     exterior GLB may arrive after the interior). At most 16 boxes in all.
// Keep outdoor holes (courts, walks) OUT of the regions: split rects around them. Lane A's roofs / walls must cover every
// clipped area from outside (check with an outside shot). Remove when lane A holes the terrain itself.

export const CURRY_FRAME = { O: [127.4, 113.5], TU: [0.8813619, -0.47244174], NV: [-0.47244174, -0.8813619] };  // src: curry georef.py

export function uvToWorld(u, v, F = CURRY_FRAME) {
  return [F.O[0] + u * F.TU[0] + v * F.NV[0], F.O[1] + u * F.TU[1] + v * F.NV[1]];
}

function toQuads(uv, frame, quads) {
  const list = [];
  for (const [u0, u1, v0, v1] of uv || []) {
    list.push([uvToWorld(u0, v0, frame), uvToWorld(u1, v0, frame), uvToWorld(u1, v1, frame), uvToWorld(u0, v1, frame)]);
  }
  for (const q of quads || []) list.push(q.length === 3 ? [q[0], q[1], q[2], q[2]] : q.slice(0, 4));
  return list;
}

/** one clipper = one registry + one shared uniform set + one shader patch per target material */
function makeClipper(tag, MAX, withY) {
  const REG = new Map();      // key -> [{ q: [[x, z] x 4], y0, y1 }]
  const N = withY ? 3 : 2;    // vec4 per quad
  let U = null;
  const refresh = () => {
    const all = [];
    for (const qs of REG.values()) all.push(...qs);
    if (all.length > MAX) console.warn(`[clipground:${tag}] ${all.length} quads > ${MAX}; extra dropped`);
    const n = Math.min(all.length, MAX);
    for (let i = 0; i < n; i++) {
      const { q, y0, y1 } = all[i];
      U.Q.value[N * i].set(q[0][0], q[0][1], q[1][0], q[1][1]);
      U.Q.value[N * i + 1].set(q[2][0], q[2][1], q[3][0], q[3][1]);
      if (withY) U.Q.value[N * i + 2].set(y0, y1, 0, 0);
    }
    U.n.value = n;
    return n;
  };
  const patch = (m) => {
    if (!m || m.userData[tag]) return;
    m.userData[tag] = true;
    const prev = m.onBeforeCompile, prevKey = m.customProgramCacheKey;
    const q = `${tag}Q`, c = `${tag}N`, vw = `v${tag}W`;
    m.onBeforeCompile = function (sh, r) {
      if (prev) prev.call(this, sh, r);
      sh.uniforms[q] = U.Q; sh.uniforms[c] = U.n;
      sh.vertexShader = `varying vec3 ${vw};\n` + sh.vertexShader.replace('#include <project_vertex>',
        `#include <project_vertex>\n  ${vw} = (modelMatrix * vec4(transformed, 1.0)).xyz;`);
      sh.fragmentShader = `uniform vec4 ${q}[${N * MAX}];\nuniform int ${c};\nvarying vec3 ${vw};\n` +
        sh.fragmentShader.replace('void main() {', `void main() {
  for (int i = 0; i < ${MAX}; i++) {
    if (i >= ${c}) break;
    vec4 A = ${q}[${N} * i], B = ${q}[${N} * i + 1];
    ${withY ? `vec4 Y = ${q}[${N} * i + 2]; if (${vw}.y <= Y.x || ${vw}.y >= Y.y) continue;` : ''}
    vec2 P[4]; P[0] = A.xy; P[1] = A.zw; P[2] = B.xy; P[3] = B.zw;
    bool c = false;
    for (int k = 0; k < 4; k++) {
      vec2 a = P[k], b = P[(k + 3) % 4];
      if ((a.y > ${vw}.z) != (b.y > ${vw}.z) && ${vw}.x < (b.x - a.x) * (${vw}.z - a.y) / (b.y - a.y) + a.x) c = !c;
    }
    if (c) discard;
  }`);
    };
    m.customProgramCacheKey = () => (prevKey ? prevKey.call(m) : '') + '|' + tag;
    m.needsUpdate = true;
  };
  return {
    set(T, key, list) {
      if (!U) U = { Q: { value: Array.from({ length: N * MAX }, () => new T.Vector4()) }, n: { value: 0 } };
      if (list.length) REG.set(key, list); else REG.delete(key);
      return refresh();
    },
    patchMesh(o) { for (const m of [].concat(o.material)) patch(m); },
  };
}

const GROUND = makeClipper('laneBClipGround', 48, false);
const VOLUME = makeClipper('laneBClipVol', 16, true);

export function clipGround(ctx, key, { uv = [], frame = CURRY_FRAME, quads = [] } = {}) {
  const T = ctx && ctx.THREE; if (!T || !ctx.scene) return 0;
  const n = GROUND.set(T, key, toQuads(uv, frame, quads).map((q) => ({ q })));
  ctx.scene.traverse((o) => { if (o.isMesh && /^ground-/.test(o.name)) GROUND.patchMesh(o); });
  return n;
}

export function clipVolume(ctx, key, { root, uv = [], frame = CURRY_FRAME, quads = [], y0 = -1e4, y1 = 1e4 } = {}) {
  const T = ctx && ctx.THREE; if (!T || !ctx.scene || !root) return 0;
  const n = VOLUME.set(T, key, toQuads(uv, frame, quads).map((q) => ({ q, y0, y1 })));
  const apply = () => {
    const r = ctx.scene.getObjectByName(root);
    if (!r) return false;
    r.traverse((o) => { if (o.isMesh) VOLUME.patchMesh(o); });
    return true;
  };
  if (!apply() && ctx.updaters) {   // the exterior GLB may arrive later: retry once a second for 60 s
    let t = 0, k = 0, done = false;   // (no splice while main.js iterates the updaters: the fn just goes idle)
    ctx.updaters.push((dt) => {
      if (done) return;
      t += dt || 1 / 60;
      if (t < 1) return; t = 0; k++;
      done = apply() || k >= 60;
    });
  }
  return n;
}
