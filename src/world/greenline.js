// MBTA transit: Green Line E (Huntington Ave reservation, stations, portal, animated LRVs),
// Symphony / Prudential / Mass Ave headhouses, Ruggles station + Southwest Corridor (Orange Line) cut.
//
// Rendering note: open cuts (E-branch portal ramp, Orange Line trench) are below the road/land surfaces that
// other modules draw at y≈0. All meshes of this module use renderOrder -2; afterwards an invisible "cap"
// (colorWrite:false, renderOrder -1) is drawn over each open cut, writing depth at y=0.12 (with polygonOffset) so that road / grass /
// land planes (renderOrder 0) cannot paint over the trench interior that was already drawn.
import * as THREE from 'three';
import { Batch, makeTextures, tLogoTexture, MBTA_GREEN } from './greenline/common.js';
import { analyseNetwork, buildTracks } from './greenline/track.js';
import { buildStations, SIGN_ROWS } from './greenline/stations.js';
import { buildTrains } from './greenline/trains.js';
import { buildHeadhouses } from './greenline/headhouses.js';
import { buildCorridor } from './greenline/corridor.js';
import { buildEdges } from './greenline/edges.js';
import { useGLB, loadGreenlineProps, placeGreenlineProps } from './greenline/props.js';
import { canvasTexture, flatGeometry } from '../core/util.js';

export const replaces = ['w29803203', 'r20296998', 'w29600101'];

function signAtlas() {
  const rows = SIGN_ROWS.length, RH = 128, W = 1024;
  return canvasTexture(W, RH * rows, (g) => {
    SIGN_ROWS.forEach((name, i) => {
      const y0 = i * RH;
      g.fillStyle = '#1a1a1a'; g.fillRect(0, y0, W, RH);
      g.fillStyle = MBTA_GREEN; g.fillRect(0, y0 + RH - 18, W, 18);
      const c = RH * 0.42, r = RH * 0.34, cx = 18 + r;
      g.fillStyle = '#fff'; g.beginPath(); g.arc(cx, y0 + c, r, 0, 7); g.fill();
      g.fillStyle = '#111'; g.beginPath(); g.arc(cx, y0 + c, r * 0.86, 0, 7); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(cx, y0 + c, r * 0.76, 0, 7); g.fill();
      g.fillStyle = '#111';
      g.fillRect(cx - r * 0.47, y0 + c - r * 0.48, r * 0.94, r * 0.25);
      g.fillRect(cx - r * 0.13, y0 + c - r * 0.48, r * 0.26, r * 1.0);
      g.fillStyle = '#fff'; g.font = 'bold 66px Helvetica, Arial, sans-serif'; g.textBaseline = 'middle'; g.textAlign = 'left';
      g.fillText(name, cx + r + 22, y0 + c + 2, W - (cx + r + 40));
    });
  }, { anisotropy: 8 });
}

function mapPanelTex() {
  return canvasTexture(128, 192, (g, w, h) => {
    g.fillStyle = '#f2f2ee'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#1b1b1b'; g.fillRect(0, 0, w, 22);
    g.fillStyle = '#fff'; g.font = 'bold 13px Helvetica'; g.fillText('MBTA  System Map', 8, 15);
    g.lineWidth = 5;
    const lines = [['#00843d', [[20, 170], [50, 120], [64, 80], [64, 40]]], ['#ed8b00', [[100, 175], [70, 110], [64, 40]]], ['#da291c', [[110, 30], [70, 60], [40, 175]]], ['#003da5', [[10, 50], [118, 60]]]];
    for (const [c, pts] of lines) { g.strokeStyle = c; g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.stroke(); }
    g.fillStyle = '#333'; for (let i = 0; i < 8; i++) g.fillRect(10, 30 + i * 3, 30, 1);
  });
}
function picketTex() {
  return canvasTexture(64, 64, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.fillStyle = '#1e2220';
    for (let x = 0; x < w; x += 16) g.fillRect(x + 6, 0, 4, h);
    g.fillRect(0, 4, w, 4); g.fillRect(0, h - 10, w, 4);
  }, { repeat: [1 / 0.6, 1 / 1.15] });
}
function chainTex() {
  return canvasTexture(64, 64, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.strokeStyle = '#8a8f91'; g.lineWidth = 2.2;
    for (let i = -w; i < w * 2; i += 12) {
      g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.stroke();
      g.beginPath(); g.moveTo(i, h); g.lineTo(i + h, 0); g.stroke();
    }
  }, { repeat: [1 / 0.35, 1 / 0.35] });
}

// plain-colour material keys -> [shared vertex-colour material, colour]
const REMAP = {
  rail: ['vc', 0x6f645a], ties: ['vc', 0x4a3c30], pole: ['vc', 0x3b3f3c], insul: ['vc', 0x8a5a3a], steel: ['vc', 0xb9bec2],
  steelDark: ['vc', 0x2c3230], roof: ['vc', 0x4a4f53], mbtaGreen: ['vc', 0x00843d], mbtaOrange: ['vc', 0xed8b00],
  black: ['vc', 0x050505], fvm: ['vc', 0x9aa0a4], darkGlass: ['vc', 0x223038], guard: ['vc', 0x181a19],
  glass: ['glassRoof', null], panel: ['cvc', 0x8e8c88], curb: ['cvc', 0xa9a7a2], concrete: ['cvc', 0xd4d0c8], platformEdge: ['cvc', 0xc4c0b8], wall: ['cvc', 0xbfbab0],
};

function makeMaterials() {
  const T = makeTextures();
  const S = (o, extra = {}) => ({ mat: new THREE.MeshStandardMaterial(o), cast: false, receive: true, ...extra });
  const atlas = signAtlas();
  const tlogo = tLogoTexture(256);
  const M = {
    grass: S({ map: T.grass, roughness: 0.95, color: 0xb8c4a0, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }),
    verge: S({ map: T.verge, roughness: 1, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }),
    trackbed: S({ map: T.trackbed, roughness: 0.95 }),
    // shared vertex-coloured materials (plain-colour keys are remapped into these by the Batch: fewer draw calls)
    vc: S({ vertexColors: true, roughness: 0.55, metalness: 0.45 }, { cast: false }),   // rails/steel: shadows not worth a pass
    cvc: S({ map: T.concrete, vertexColors: true, roughness: 0.85, side: THREE.DoubleSide }, { cast: true }),
    ballast: S({ map: T.ballast, roughness: 0.95 }),
    curb: S({ color: 0xa9a7a2, roughness: 0.8, map: T.concrete }),
    panel: S({ color: 0x8e8c88, roughness: 0.85, map: T.concrete, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }),
    rail: S({ color: 0x6f645a, roughness: 0.45, metalness: 0.6 }, { cast: false }),
    ties: S({ color: 0x4a3c30, roughness: 0.9 }),
    concrete: S({ map: T.concrete, color: 0xd4d0c8, roughness: 0.85 }),
    platformEdge: S({ color: 0xc4c0b8, roughness: 0.8, map: T.concrete }),
    tactile: S({ map: T.tactile, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }),
    wall: S({ map: T.concrete, color: 0xbfbab0, roughness: 0.9, side: THREE.DoubleSide }, { cast: true }),
    tunnel: S({ map: T.tunnel, color: 0x4a4844, roughness: 0.95, side: THREE.DoubleSide }, { cast: true }),
    black: S({ color: 0x050505, roughness: 1 }),
    pole: S({ color: 0x3b3f3c, roughness: 0.6, metalness: 0.5 }, { cast: true }),
    insul: S({ color: 0x8a5a3a, roughness: 0.5 }),
    steel: S({ color: 0xb9bec2, roughness: 0.35, metalness: 0.8 }, { cast: true }),
    steelDark: S({ color: 0x2c3230, roughness: 0.5, metalness: 0.6 }, { cast: true }),
    roof: S({ color: 0x4a4f53, roughness: 0.6, metalness: 0.4 }, { cast: true }),
    mbtaGreen: S({ color: 0x00843d, roughness: 0.5, metalness: 0.2 }, { cast: true }),
    mbtaOrange: S({ color: 0xed8b00, roughness: 0.5, metalness: 0.2 }, { cast: true }),
    glass: S({ color: 0xa9c4cf, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.28, depthWrite: false }),
    glassRoof: S({ color: 0xb7d2dc, roughness: 0.1, metalness: 0.2, transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide }),
    signs: S({ map: atlas, roughness: 0.5, emissive: 0xffffff, emissiveMap: atlas, emissiveIntensity: 0.05 }),
    tlogo: S({ map: tlogo, roughness: 0.5, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: tlogo, emissiveIntensity: 0.05 }),
    lamp: S({ color: 0xeeeeee, emissive: 0xfff1d6, emissiveIntensity: 0.2, roughness: 0.4 }),
    mapPanel: S({ map: mapPanelTex(), emissive: 0xffffff, emissiveMap: null, emissiveIntensity: 0.0, roughness: 0.3 }),
    fvm: S({ color: 0x9aa0a4, roughness: 0.4, metalness: 0.6 }),
    picket: S({ map: picketTex(), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.6, metalness: 0.4 }),
    chain: S({ map: chainTex(), alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.5, metalness: 0.6 }),
    brick: S({ map: T.brick, roughness: 0.85 }, { cast: true }),
    busway: S({ color: 0x55575a, map: T.concrete, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }),
    pavers: S({ map: T.pavers, roughness: 0.85 }),
    darkGlass: S({ color: 0x223038, roughness: 0.1, metalness: 0.6 }, { cast: true }),
    redBrick: S({ map: T.brick, color: 0xffffff, roughness: 0.85 }, { cast: true }),
  };
  M.mapPanel.mat.emissiveMap = M.mapPanel.mat.map;
  return { M, T };
}

export async function build(ctx) {
  const group = new THREE.Group();
  group.name = 'greenline';
  ctx.scene.add(group);
  const { M, T } = makeMaterials();
  const B = new Batch(REMAP); Batch.src = {};
  const G = { ctx, B, BT: B, M, T, caps: [], wires: [], stationPlatforms: [], resRuns: [], _fenced: new Set(), group,
    glb: useGLB(), props: null, items: { pole: [], shelter: [], guard: [], picket: [], post: [] }, verge: [] };
  // Blender props (catenary poles, shelters, guard rail / picket bays, Type 8 LRV); ?noglb -> legacy JS geometry
  if (G.glb) { try { G.props = await loadGreenlineProps(ctx); } catch (e) { console.error('[greenline] props', e); G.glb = false; } }

  const net = analyseNetwork(ctx);
  G.net = net;
  buildTracks(G, net);
  const stops = buildStations(G, net);
  try { buildEdges(G, net); } catch (e) { console.error('[greenline] edges', e); }
  try { buildHeadhouses(G); } catch (e) { console.error('[greenline] headhouses', e); }
  let corridor = null;
  try { corridor = buildCorridor(G); } catch (e) { console.error('[greenline] corridor', e); }

  Batch.stats = [];
  B.flush(group, M, { renderOrder: -2 });
  if (G.glb) { try { placeGreenlineProps(G); } catch (e) { console.error('[greenline] place props', e); } }
  console.log('[greenline-dbg] ' + Batch.stats.join(' '));
  if (Batch.src) console.log('[greenline-src] ' + Object.entries(Batch.src).sort((a, b) => b[1] - a[1]).map(([k, n]) => k + ':' + (n / 1000).toFixed(1) + 'k').join(' '));
  Batch.stats = null;

  // shared geometry for other streetscape slugs (lamps-furniture / greenery place verge lamps and trees themselves)
  ctx.greenline = {
    verge: G.verge,   // [{pts (verge centreline), inner (fence line), outer (curb line), width, side}] west of Parker St
    platforms: G.stationPlatforms.map((p) => ({ label: p.label, poly: p.poly, width: p.width })),
    poles: G.items.pole.map((p) => [p.x, p.z]),
  };

  // overhead wires: one LineSegments draw
  if (G.wires.length) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(G.wires, 3));
    const lines = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x2a2a2a }));
    lines.renderOrder = -2; lines.matrixAutoUpdate = false;
    group.add(lines);
  }
  // depth caps over open cuts
  if (G.caps.length) {
    const geoms = G.caps.map((p) => flatGeometry(p, 0.12));
    const { mergeGeometries } = await import('three/examples/jsm/utils/BufferGeometryUtils.js');
    const cap = new THREE.Mesh(mergeGeometries(geoms), new THREE.MeshBasicMaterial({ colorWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }));
    cap.renderOrder = -1; cap.name = 'greenline:depthcap';
    cap.matrixAutoUpdate = false;
    group.add(cap);
  }

  // trains
  let trains = null;
  try { trains = buildTrains(G, net, stops, corridor); } catch (e) { console.error('[greenline] trains', e); }

  // labels
  const L = (name, zh, x, z, yaw, extra = {}) => ctx.labels.add({ name, zh, x, z, kind: 'station', radius: 25, teleport: { x, z, yaw: (yaw * Math.PI) / 180 }, ...extra });
  L('Northeastern (Green Line E)', '东北大学站 (绿线E)', -36.5, -25.6, 299);
  L('Museum of Fine Arts (Green Line E)', '美术馆站 (绿线E)', -468.5, 209.4, 299);
  L('Longwood Medical Area (Green Line E)', '长木医学区站 (绿线E)', -826, 397.6, 299);
  L('Symphony (Green Line E)', '交响乐厅站 (绿线E)', 336, -329, 220);
  L('Prudential (Green Line E)', '保诚中心站 (绿线E)', 652, -646, 220);
  L('Ruggles (Orange Line / Commuter Rail)', '拉格斯站 (橙线/通勤铁路)', 15, 375, 140);
  L('Massachusetts Avenue (Orange Line)', '麻省大道站 (橙线)', 480, -207, 30);
  L('Green Line Tunnel Portal', '绿线隧道口', 60, -76, 300, { kind: 'landmark', radius: 15 });

  // night lighting
  const nightMats = [[M.lamp.mat, 0.2, 2.2], [M.signs.mat, 0.05, 0.9], [M.tlogo.mat, 0.05, 0.8], [M.mapPanel.mat, 0.0, 0.9]];
  ctx.time.onChange((t) => {
    for (const [m, d, n] of nightMats) m.emissiveIntensity = d + (n - d) * t.night;
    trains?.setNight(t.night);
  });
  if (trains) ctx.onUpdate((dt, el) => trains.update(dt, el));
}
