// lamps-furniture: Blender prop GLBs (assets/glb/props/*.glb, parsed by the lead's shared loader propGLB.js loadProp)
// -> plain vertex-coloured geometry so every prop type can share ONE BatchedMesh draw call (S.furnMat), and the
// "lamp…" materials (glass, beacons) share one emissive glow batch. Material base colour becomes the vertex colour.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { loadProp } from '../propGLB.js';
import lampBostonPendant from '../../../../assets/glb/props/lamp-boston-pendant.glb';
import lampBostonPendantBanner from '../../../../assets/glb/props/lamp-boston-pendant-banner.glb';
import lampAcorn from '../../../../assets/glb/props/lamp-acorn.glb';
import lampCobra from '../../../../assets/glb/props/lamp-cobra.glb';
import lampLed from '../../../../assets/glb/props/lamp-led.glb';
import benchCampus from '../../../../assets/glb/props/bench-campus.glb';
import binBigbelly from '../../../../assets/glb/props/bin-bigbelly.glb';
import rackHoop from '../../../../assets/glb/props/rack-hoop.glb';
import rackWave from '../../../../assets/glb/props/rack-wave.glb';
import rackGrid from '../../../../assets/glb/props/rack-grid.glb';
import rackHitch from '../../../../assets/glb/props/rack-hitch.glb';
import hydrantBoston from '../../../../assets/glb/props/hydrant-boston.glb';
import hydrantBostonRed from '../../../../assets/glb/props/hydrant-boston-red.glb';
import meterSingle from '../../../../assets/glb/props/meter-single.glb';
import meterKiosk from '../../../../assets/glb/props/meter-kiosk.glb';
import bollardSteel from '../../../../assets/glb/props/bollard-steel.glb';
import newsboxRow from '../../../../assets/glb/props/newsbox-row.glb';
import uboxCabinet from '../../../../assets/glb/props/ubox-cabinet.glb';
import bluebikeDock from '../../../../assets/glb/props/bluebike-dock.glb';
import bluebikeDockEmpty from '../../../../assets/glb/props/bluebike-dock-empty.glb';
import bluebikeKiosk from '../../../../assets/glb/props/bluebike-kiosk.glb';
import bluelightTower from '../../../../assets/glb/props/bluelight-tower.glb';
import bluelightWall from '../../../../assets/glb/props/bluelight-wall.glb';
import repairFixit from '../../../../assets/glb/props/repair-fixit.glb';
import lampPostLantern from '../../../../assets/glb/props/lamp-post-lantern.glb';
import lampMastArm from '../../../../assets/glb/props/lamp-mast-arm.glb';
import compostOscar from '../../../../assets/glb/props/compost-oscar.glb';

/** pool key (near) / far key / glow keys per prop GLB */
const MAP = [
  [lampBostonPendant, 'gooseN', 'gooseF', 'gooseGN', 'gooseGF'],
  [lampBostonPendantBanner, 'gooseBN', null, null, null],
  [lampAcorn, 'acornN', 'acornF', 'acornGN', 'acornGF'],
  [lampCobra, 'cobraN', 'cobraF', 'cobraGN', 'cobraGF'],
  [lampLed, 'ledN', 'ledF', 'ledGN', 'ledGF'],
  [lampPostLantern, 'lanternN', 'lanternF', 'lanternGN', 'lanternGF'],
  [lampMastArm, 'mastN', 'mastF', 'mastGN', 'mastGF'],
  [benchCampus, 'bench', 'benchF'], [binBigbelly, 'belly', 'bellyF'],
  [rackHoop, 'hoop', 'hoopF'], [rackWave, 'wave', 'waveF'], [rackGrid, 'grid', 'gridF'], [rackHitch, 'hitch', 'hitchF'],
  [hydrantBoston, 'hydS', 'hydF'], [hydrantBostonRed, 'hydR', null],
  [meterSingle, 'meter', 'meterF'], [meterKiosk, 'kiosk', 'kioskF'],
  [bollardSteel, 'bollard', 'bollardF'], [newsboxRow, 'news', 'newsF'], [uboxCabinet, 'ubox', 'uboxF'],
  [bluebikeDock, 'bbB', 'bbBF'], [bluebikeDockEmpty, 'bbE', 'bbEF'], [bluebikeKiosk, 'bbK', 'bbKF'],
  [bluelightTower, 'phT', 'phTF', 'phTG', 'phTGF'], [bluelightWall, 'phW', null, 'phWG', null],
  [repairFixit, 'repair', null], [compostOscar, 'compost', null],
];

function plain(geo, color) {
  const g = (geo.index ? geo.toNonIndexed() : geo.clone());
  for (const k of Object.keys(g.attributes)) if (!['position', 'normal'].includes(k)) g.deleteAttribute(k);
  if (!g.attributes.normal) g.computeVertexNormals();
  const n = g.attributes.position.count, col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { col[i * 3] = color.r; col[i * 3 + 1] = color.g; col[i * 3 + 2] = color.b; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  return g;
}
function split(list) {
  const body = [], glass = [];
  for (const { geo, mat } of list) (/^lamp/i.test(mat.name || '') ? glass : body).push(plain(geo, mat.color || new THREE.Color(1, 1, 1)));
  const m = (a) => (a.length ? (a.length > 1 ? mergeGeometries(a) : a[0]) : null);
  return { body: m(body), glass: m(glass) };
}

/** -> { furn: Map key->geometry, glow: Map key->geometry, tris: {key: n} } */
export async function propGeometries(ctx) {
  const furn = new Map(), glow = new Map(), tris = {};
  for (const [bytes, kN, kF, gN, gF] of MAP) {
    try {
      const P = await loadProp(ctx, bytes);
      const near = split(P.near), far = split(P.far);
      if (near.body) { furn.set(kN, near.body); tris[kN] = near.body.attributes.position.count / 3; }
      if (kF && far.body) { furn.set(kF, far.body); tris[kF] = far.body.attributes.position.count / 3; }
      if (gN && near.glass) glow.set(gN, near.glass);
      if (gF && far.glass) glow.set(gF, far.glass);
    } catch (e) { console.warn(`[lamps-furniture] prop GLB ${kN}: ${e.message}`); }
  }
  return { furn, glow, tris };
}
