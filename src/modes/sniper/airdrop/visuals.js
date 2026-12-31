// 狙击对局 Sniper Duel — 空投 Airdrop: white-box visual layer. It only listens to the airdrop event bus and reads the
// system state once per frame; it never changes gameplay state, so models / effects can be swapped here alone.
//   crate      vertex-coloured box with straps; falls inside the light pillar under a striped dome parachute
//   pillar     ~60 m additive, semi-transparent vertical beam + brighter core, pulsing; stays until the pickup
//   ring       ground ring: red-orange warning while falling, gold pickup ring once landed; the pie fill shows the
//              leading pickup progress (everyone sees it)
//   boards     low cover boards (their colliders live in the hitreg world, added by the system)
//   drop       death drop: small hovering gold box, short beam, its own ring
//   halo       gold ring over every other holder's head
//   gold       held airdrop weapon (viewmodel.weaponRoot()) and the holder's third-person weapon swap to a gold,
//              emissive material (gold.js), restored afterwards
//   x-ray      pulse_sniper while ADS >= 0.5: red silhouettes of every enemy drawn through walls (depthTest off),
//              this client only
// All geometry / materials are created once here (compiled at entry) and disposed by dispose().
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { swapMaterials, restoreMaterials, weaponOnly } from './gold.js';

const _c = new THREE.Color();
function colored(geo, color, x = 0, y = 0, z = 0) {
  const g = geo.index ? geo.toNonIndexed() : geo; geo !== g && geo.dispose(); g.translate(x, y, z);
  _c.set(color); const n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = _c.r; a[i * 3 + 1] = _c.g; a[i * 3 + 2] = _c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k);
  return g;
}
const merge = (parts) => { const g = mergeGeometries(parts); for (const p of parts) p.dispose(); g.computeBoundingSphere(); return g; };

export function createAirdropVisuals(sys) {
  const { C, S } = sys;
  const { me, vm } = S;
  const root = new THREE.Group(); root.name = 'sniper-airdrop'; S.group.add(root);
  const geos = [], mats = [];
  const G = (g) => { geos.push(g); return g; }, Mt = (m) => { mats.push(m); return m; };

  // ---- shared geometry
  const cs = C.crate.size, ch = C.crate.height;
  const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const crateGeo = G(merge([
    colored(B(cs, ch, cs), C.crate.color, 0, ch / 2, 0),
    colored(B(cs + 0.03, 0.1, 0.12), C.crate.strap, 0, ch / 2, -cs * 0.25), colored(B(cs + 0.03, 0.1, 0.12), C.crate.strap, 0, ch / 2, cs * 0.25),
    colored(B(0.12, ch + 0.03, cs + 0.03), C.crate.strap, 0, ch / 2, 0),
    colored(B(cs * 0.5, 0.04, cs * 0.5), '#ffffff', 0, ch + 0.02, 0),
  ]));
  const cr = C.fall.chuteRadius;
  const domeParts = [];
  for (let i = 0; i < 8; i++) domeParts.push(colored(new THREE.SphereGeometry(cr, 2, 6, (i / 8) * Math.PI * 2, Math.PI / 4, 0, Math.PI / 2.4), i % 2 ? '#ffffff' : '#ff5a4e'));
  const domeGeo = G(merge(domeParts));
  const lineGeo = G(new THREE.BufferGeometry());
  {
    const lift = C.fall.chuteLift, rimY = lift + Math.cos(Math.PI / 2.4) * cr, rimR = Math.sin(Math.PI / 2.4) * cr, p = [];
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; p.push(Math.cos(a) * rimR, rimY, Math.sin(a) * rimR, Math.cos(a) * cs * 0.4, ch, Math.sin(a) * cs * 0.4); }
    lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  }
  const pillarGeo = G(new THREE.CylinderGeometry(1, 1, 1, 20, 1, true).translate(0, 0.5, 0));
  const R = C.ring.radius, W = C.ring.lineWidth;
  const ringGeo = G(new THREE.RingGeometry(R - W, R, 72, 1).rotateX(-Math.PI / 2));
  const fillSeg = 72;
  const boardGeo = G(merge([
    colored(B(C.cover.width, C.cover.height, C.cover.thick), C.cover.color, 0, C.cover.height / 2, 0),
    colored(B(C.cover.width + 0.01, 0.14, C.cover.thick + 0.01), C.cover.stripe, 0, C.cover.height * 0.72, 0),
    colored(B(0.08, C.cover.height + 0.01, C.cover.thick + 0.02), '#8a929c', -C.cover.width / 2 + 0.04, C.cover.height / 2, 0),
    colored(B(0.08, C.cover.height + 0.01, C.cover.thick + 0.02), '#8a929c', C.cover.width / 2 - 0.04, C.cover.height / 2, 0),
  ]));
  const dropGeo = G(new THREE.OctahedronGeometry(C.drop.boxSize * 0.75, 0));
  const haloGeo = G(new THREE.TorusGeometry(C.ui.haloRadius, C.ui.haloTube, 6, 24).rotateX(Math.PI / 2));

  // ---- materials
  const lambertVC = Mt(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true })); lambertVC.name = 'airdrop-props';
  const chuteMat = Mt(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide })); chuteMat.name = 'airdrop-chute';
  const lineMat = Mt(new THREE.LineBasicMaterial({ color: '#f4f4f4' }));
  const beam = (color, opacity) => Mt(new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false }));
  const pillarMat = beam(C.pillar.color, C.pillar.opacity), coreMat = beam('#fff6c8', C.pillar.coreOpacity);
  const groundMat = (color, opacity) => Mt(new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, fog: false }));
  const warnMat = groundMat(C.ring.warnColor, 0.9), ringMat = groundMat(C.ring.color, 0.95), fillMat = groundMat(C.ring.color, C.ring.fillOpacity), warnFillMat = groundMat(C.ring.warnColor, 0.22);
  const dropMat = Mt(new THREE.MeshStandardMaterial({ color: C.ui.gold, emissive: C.ui.goldEmissive, emissiveIntensity: 1.2, metalness: 0.6, roughness: 0.3, flatShading: true }));
  const haloMat = Mt(new THREE.MeshBasicMaterial({ color: '#ffd54a', toneMapped: false, fog: false }));
  const xrayMat = Mt(new THREE.MeshBasicMaterial({ color: C.pulse.xrayColor, transparent: true, opacity: C.pulse.xrayOpacity, depthTest: false, depthWrite: false, toneMapped: false, fog: false }));
  xrayMat.name = 'airdrop-xray';
  // gold for the viewmodel (its own lit scene: keep the viewmodel's colour-block defines) and for third-person weapons
  const goldVM = Mt(new THREE.MeshStandardMaterial({ color: C.ui.gold, emissive: C.ui.goldEmissive, emissiveIntensity: C.ui.goldEmissiveIntensity, metalness: 0.85, roughness: 0.26, flatShading: true }));
  goldVM.defines = { REAL_SATK: '1.0', REAL_SATM: '1.01' }; goldVM.name = 'airdrop-gold-vm';
  const goldTP = Mt(new THREE.MeshStandardMaterial({ color: C.ui.gold, emissive: C.ui.goldEmissive, emissiveIntensity: C.ui.goldEmissiveIntensity * 1.2, metalness: 0.6, roughness: 0.32, flatShading: true }));
  goldTP.name = 'airdrop-gold-tp';

  // ---- per-entity objects
  const crates = new Map(); // id -> { g, crate, chute, pillar, core, ring, fill, fillGeo, chuteT }
  const drops = new Map();  // id -> { g, box, pillar, ring, fill, fillGeo }
  const boardSets = new Map(); // id -> group
  const halos = new Map(); // actorId -> mesh
  const ghosts = new Map(); // actor -> [meshes]
  const tpGold = new Map(); // actor -> [meshes swapped]
  let vmGoldRoot = null, fovKick = 0, xrayOn = false;

  function makeFill(mat) {
    const g = new THREE.CircleGeometry(R - W, fillSeg).rotateX(-Math.PI / 2);
    g.setDrawRange(0, 0);
    const m = new THREE.Mesh(g, mat); m.renderOrder = 2; m.position.y = 0.035;
    return { m, g };
  }
  function setFill(f, p) { f.g.setDrawRange(0, Math.round(Math.max(0, Math.min(1, p)) * fillSeg) * 3); }
  function beamPair(h, r, rc) {
    const p = new THREE.Mesh(pillarGeo, pillarMat); p.scale.set(r, h, r); p.renderOrder = 3; p.frustumCulled = false;
    const c = new THREE.Mesh(pillarGeo, coreMat); c.scale.set(rc, h, rc); c.renderOrder = 3; c.frustumCulled = false;
    return [p, c];
  }

  function addCrate(e) {
    if (crates.has(e.id)) return;
    const g = new THREE.Group(); g.name = 'airdrop-crate-' + e.id; g.position.set(e.x, e.y, e.z);
    const crate = new THREE.Mesh(crateGeo, lambertVC); crate.castShadow = true; crate.name = 'airdrop-crate';
    const chute = new THREE.Group(); chute.name = 'airdrop-chute';
    const dome = new THREE.Mesh(domeGeo, chuteMat); dome.position.y = C.fall.chuteLift; dome.castShadow = true; chute.add(dome);
    chute.add(new THREE.LineSegments(lineGeo, lineMat));
    crate.add(chute);
    const [pillar, core] = beamPair(C.pillar.height, C.pillar.radius, C.pillar.coreRadius);
    const ring = new THREE.Mesh(ringGeo, e.landed ? ringMat : warnMat); ring.position.y = 0.04; ring.renderOrder = 2; ring.name = 'airdrop-ring';
    const fill = makeFill(e.landed ? fillMat : warnFillMat);
    g.add(crate, pillar, core, ring, fill.m);
    root.add(g);
    crates.set(e.id, { g, crate, chute, dome, pillar, core, ring, fill, chuteT: e.landed ? 9 : -1 });
    if (e.landed) chute.visible = false;
  }
  function removeCrate(id) {
    const o = crates.get(id); if (!o) return;
    root.remove(o.g); o.fill.g.dispose(); crates.delete(id);
  }
  function addDrop(e) {
    if (drops.has(e.id)) return;
    const g = new THREE.Group(); g.name = 'airdrop-drop-' + e.id; g.position.set(e.x, e.y, e.z);
    const box = new THREE.Mesh(dropGeo, dropMat); box.position.y = C.drop.hover; box.castShadow = true;
    const [pillar, core] = beamPair(C.drop.pillarHeight, C.pillar.radius * 0.45, C.pillar.coreRadius * 0.6);
    const ring = new THREE.Mesh(ringGeo, ringMat); ring.position.y = 0.04; ring.renderOrder = 2;
    const fill = makeFill(fillMat);
    g.add(box, pillar, core, ring, fill.m);
    root.add(g);
    drops.set(e.id, { g, box, pillar, ring, fill });
  }
  function removeDrop(id) { const o = drops.get(id); if (!o) return; root.remove(o.g); o.fill.g.dispose(); drops.delete(id); }
  function addBoards(id, defs) {
    removeBoards(id);
    const g = new THREE.Group(); g.name = 'airdrop-boards-' + id;
    for (const d of defs) { const m = new THREE.Mesh(boardGeo, lambertVC); m.position.set(d.x, d.y, d.z); m.rotation.y = d.yaw; m.castShadow = true; m.receiveShadow = true; m.name = 'airdrop-board'; g.add(m); }
    root.add(g); boardSets.set(id, g);
  }
  function removeBoards(id) { const g = boardSets.get(id); if (!g) return; root.remove(g); boardSets.delete(id); }

  // ---- holders: halo (others), gold third-person weapon
  const RIFLE = new Set(['heavy_sniper', 'pulse_sniper']);
  function holderOn(a) {
    holderOff(a);
    if (!a.char) return;
    if (a !== me) {
      const h = new THREE.Mesh(haloGeo, haloMat); h.position.y = C.ui.haloLift; h.name = 'airdrop-halo'; h.castShadow = false;
      a.char.joints.headC.add(h); halos.set(a.id, h);
    }
    const W = a.char.weaponMeshes, item = a.ad.item;
    const list = item === 'shadow_blade' ? [W.knife] : RIFLE.has(item) ? [W.sniper] : [W.sniper, W.knife];
    for (const m of list) swapMaterials(m, goldTP);
    tpGold.set(a, list);
  }
  function holderOff(a) {
    const h = halos.get(a.id); if (h) { h.removeFromParent(); halos.delete(a.id); }
    const list = tpGold.get(a); if (list) { for (const m of list) restoreMaterials(m); tpGold.delete(a); }
    if (a === me) setVMGold(null);
  }
  function setVMGold(rootObj) {
    if (vmGoldRoot === rootObj) return;
    // a knife module set (viewmodel.weaponRoot() while a knife is held) swaps its own knife meshes losslessly
    if (vmGoldRoot) { if (vmGoldRoot.setGoldenOverride) vmGoldRoot.setGoldenOverride(false); else restoreMaterials(vmGoldRoot); }
    vmGoldRoot = rootObj;
    if (rootObj) { if (rootObj.setGoldenOverride) rootObj.setGoldenOverride(true, goldVM); else swapMaterials(rootObj, goldVM, { filter: weaponOnly }); }
  }

  // ---- x-ray: ghost copies of the enemies' body segments (shared geometry, one red material), depth test off
  function ghostsFor(a) {
    let list = ghosts.get(a);
    if (list) return list;
    list = [];
    for (const s of Object.values(a.char.segs)) { const g = new THREE.Mesh(s.mesh.geometry, xrayMat); g.renderOrder = 999; g.castShadow = false; g.name = 'airdrop-xray'; s.mesh.add(g); list.push(g); }
    ghosts.set(a, list);
    return list;
  }
  function clearGhosts() { for (const list of ghosts.values()) for (const g of list) g.removeFromParent(); ghosts.clear(); }

  // ---- bus wiring
  sys.on('spawn', (d) => addCrate(d.ent));
  sys.on('land', (d) => {
    const o = crates.get(d.ent.id);
    if (o) { o.ring.material = ringMat; o.fill.m.material = fillMat; o.chuteT = 0; }
    addBoards(d.ent.id, d.boards);
  });
  sys.on('crateRemoved', (d) => removeCrate(d.id));
  sys.on('pickup', (d) => { if (d.id != null) removeCrate(d.id); if (d.actor?.ad) holderOn(d.actor); });
  sys.on('dropPickup', (d) => { removeDrop(d.id); if (d.actor?.ad) holderOn(d.actor); });
  sys.on('drop', (d) => addDrop(d.ent));
  sys.on('dropRemoved', (d) => removeDrop(d.id));
  sys.on('effectEnd', (d) => holderOff(d.actor));
  sys.on('coverRemoved', (d) => removeBoards(d.id));
  sys.on('dash', (d) => { if (d.actor === me) { fovKick = C.shadow.dashFovKick; sys.hud.speedLines(); } });

  const _v = new THREE.Vector3();
  /** per frame: dt (0 while paused), extra = fixed-step remainder (smooth fall at any refresh rate), time = wall seconds */
  function update(dt, extra, time) {
    // actors that left the game take their halo / gold with them
    for (const a of tpGold.keys()) if (!S.actors.includes(a)) holderOff(a);
    for (const [id, h] of halos) if (!S.actors.some((x) => x.id === id)) { h.removeFromParent(); halos.delete(id); }
    for (const a of ghosts.keys()) if (!S.actors.includes(a)) { for (const g of ghosts.get(a)) g.removeFromParent(); ghosts.delete(a); }
    const pulse = 0.5 + 0.5 * Math.sin(time * Math.PI * 2 * C.pillar.pulseHz);
    pillarMat.opacity = C.pillar.opacity * (0.75 + 0.5 * pulse); coreMat.opacity = C.pillar.coreOpacity * (0.7 + 0.5 * pulse);
    warnMat.opacity = 0.55 + 0.45 * pulse;
    for (const e of sys.st.ents.values()) {
      if (e.kind === 'crate') {
        const o = crates.get(e.id); if (!o) continue;
        const k = e.landed ? 1 : Math.min(1, (e.t + extra) / e.fall);
        o.crate.position.y = (1 - k) * C.fall.startHeight;
        o.crate.rotation.set(e.landed ? 0 : Math.sin(time * 1.7) * 0.06, e.landed ? 0 : time * 0.4, e.landed ? 0 : Math.cos(time * 1.3) * 0.06);
        if (o.chuteT >= 0 && o.chuteT < 9) {
          o.chuteT += dt;
          const c = Math.min(1, o.chuteT / C.fall.chuteCollapseSec);
          o.dome.scale.set(1 + 0.4 * c, Math.max(0.05, 1 - c), 1 + 0.4 * c); o.dome.position.y = C.fall.chuteLift * (1 - 0.8 * c);
          if (c >= 1) { o.chute.visible = false; o.chuteT = 9; }
        }
        setFill(o.fill, e.landed ? e.lead / C.ring.pickupSec : k); // falling: the warning fill counts down to touchdown
      } else {
        const o = drops.get(e.id); if (!o) continue;
        o.box.rotation.y = time * 2.2; o.box.position.y = C.drop.hover + Math.sin(time * 3) * 0.08;
        setFill(o.fill, e.lead / C.ring.pickupSec);
      }
    }
    for (const h of halos.values()) h.rotation.y = time * 2.5;
    // own gold viewmodel weapon follows the held weapon (rifle items: the rifle; shadow: the knife; sky: either)
    const want = me.alive && sys.active(me) && sys.goldHeld(me);
    setVMGold(want ? vm.weaponRoot() : null);
    // x-ray (local pulse holder scoping)
    const xr = me.alive && S.phase === 'play' && sys.active(me) && me.ad.item === 'pulse_sniper' && me.ads >= C.pulse.xrayAds;
    if (xr) {
      for (const a of S.actors) {
        if (a === me || !a.char) continue;
        const on = a.alive && !a.spectator;
        if (on || ghosts.has(a)) for (const g of ghostsFor(a)) g.visible = on;
      }
    } else if (xrayOn) clearGhosts();
    xrayOn = xr;
    // dash FOV punch (after the camera rig set the FOV this frame)
    if (fovKick > 0.01) {
      const cam = S.ctx.camera; cam.fov += fovKick; cam.updateProjectionMatrix();
      fovKick *= Math.exp(-dt * 9);
    }
  }

  /** compile every airdrop program now (no hitch at the first spawn / pickup) */
  function compile(renderer, camera, scene) {
    const tmp = new THREE.Group(); tmp.position.set(S.arena.center.x, -60, S.arena.center.z);
    const fill = makeFill(fillMat);
    tmp.add(new THREE.Mesh(crateGeo, lambertVC), new THREE.Mesh(domeGeo, chuteMat), new THREE.LineSegments(lineGeo, lineMat), new THREE.Mesh(pillarGeo, pillarMat), new THREE.Mesh(pillarGeo, coreMat), new THREE.Mesh(ringGeo, warnMat), new THREE.Mesh(ringGeo, ringMat), fill.m, new THREE.Mesh(boardGeo, lambertVC), new THREE.Mesh(dropGeo, dropMat), new THREE.Mesh(haloGeo, haloMat), new THREE.Mesh(boardGeo, goldTP), new THREE.Mesh(boardGeo, xrayMat));
    root.add(tmp);
    try { renderer.compile(tmp, camera, scene); } catch (e) { console.warn('[airdrop] compile', e); }
    root.remove(tmp); fill.g.dispose();
    // the viewmodel gold: compiled against the viewmodel's own scene / lights / tone mapping
    const vmTmp = new THREE.Mesh(boardGeo, goldVM); vmTmp.visible = true;
    vm.scene.add(vmTmp);
    const tm = renderer.toneMapping; renderer.toneMapping = THREE.ACESFilmicToneMapping;
    try { renderer.compile(vmTmp, vm.cam, vm.scene); } catch (e) { console.warn('[airdrop] compile vm', e); }
    renderer.toneMapping = tm; vm.scene.remove(vmTmp);
  }

  function clearAll() {
    for (const id of [...crates.keys()]) removeCrate(id);
    for (const id of [...drops.keys()]) removeDrop(id);
    for (const id of [...boardSets.keys()]) removeBoards(id);
    for (const a of [...tpGold.keys()]) holderOff(a);
    for (const h of halos.values()) h.removeFromParent(); halos.clear();
    setVMGold(null); clearGhosts(); xrayOn = false; fovKick = 0;
  }

  return {
    root, update, compile, clearAll, holderOn, holderOff,
    get stats() {
      let ghostVisible = 0; for (const l of ghosts.values()) for (const g of l) if (g.visible && g.parent) ghostVisible++;
      return { crates: crates.size, drops: drops.size, boardSets: boardSets.size, boards: [...boardSets.values()].reduce((n, g) => n + g.children.length, 0), halos: halos.size, haloIds: [...halos.keys()], ghosts: ghostVisible, xray: xrayOn, vmGold: !!vmGoldRoot, fovKick };
    },
    /** test / sheet helpers */
    objects: { crates, drops, boardSets, halos, ghosts, get vmGoldRoot() { return vmGoldRoot; }, mats: { goldVM, goldTP, xrayMat, pillarMat, ringMat, warnMat } },
    dispose() {
      clearAll();
      root.removeFromParent();
      for (const g of geos) g.dispose();
      for (const m of mats) m.dispose();
    },
  };
}
