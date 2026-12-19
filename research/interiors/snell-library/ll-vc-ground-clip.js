// ll_vc request #1 for the Snell lead: paste into src/world/interiors/snell-library.js and call `clipGroundOverShaft(ctx, SHAFT1);`
// at the end of build() (after loadInteriorGLB). Tested in a scratch build (.agent/snell-ll-vc/game4, game6): no page errors, terrain gone from the shaft.
// Main Stairwell 1 continues to the Lower Level (-3.0). The terrain layers (ground-*, y ~0) run through the shaft, so from the F1 landing
// and the LL->F1 flight (eye above 0) the player would see grass at y 0 instead of the LL flights. Discard the ground fragments inside
// the shaft rectangle (plan_vc.json slab_holes_world, outer face of the shaft walls; the walls hide the cut edges). Nothing else changes.
const SHAFT1 = [[78.851, 156.041], [83.452, 153.41], [86.48, 158.705], [81.879, 161.336]];
function clipGroundOverShaft(ctx, quad) {
  const q = quad.map(([x, z]) => new ctx.THREE.Vector2(x, z));
  ctx.scene.traverse((o) => {
    if (!o.isMesh || !/^ground-/.test(o.name)) return;
    for (const m of [].concat(o.material)) {
      if (!m || m.userData.snellShaftClip) continue;
      m.userData.snellShaftClip = true;
      const prev = m.onBeforeCompile, prevKey = m.customProgramCacheKey;
      m.onBeforeCompile = function (sh, r) {
        if (prev) prev.call(this, sh, r);
        sh.uniforms.snellQ = { value: q };
        sh.vertexShader = 'varying vec2 vSnellW;\n' + sh.vertexShader.replace('#include <project_vertex>',
          '#include <project_vertex>\n  vSnellW = (modelMatrix * vec4(transformed, 1.0)).xz;');
        sh.fragmentShader = 'uniform vec2 snellQ[4];\nvarying vec2 vSnellW;\n' + sh.fragmentShader.replace('void main() {', `void main() {
  {
    bool inside = true;
    for (int i = 0; i < 4; i++) {
      vec2 a = snellQ[i], b = snellQ[(i + 1) % 4];
      vec2 e = b - a, p = vSnellW - a;
      if (e.x * p.y - e.y * p.x < 0.0) inside = false;
    }
    if (inside) discard;
  }`);
      };
      m.customProgramCacheKey = () => (prevKey ? prevKey.call(m) : '') + '|snellShaft';
      m.needsUpdate = true;
    }
  });
}
