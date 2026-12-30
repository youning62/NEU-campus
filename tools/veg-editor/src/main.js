// Campus Vegetation Designer & Placer — UI wiring.
import { TYPES, TYPE_ORDER, sliderDefs, defaultParams, hslHex } from './veg.js';
import { Preview } from './preview.js';
import { Map2D, iconColor } from './map2d.js';
import { View3D } from './view3d.js';
import { plantableAt, buildingAt, CAMPUS } from './campus.js';
import { buildExport, buildLayout, parseImport, download, cleanParams } from './io.js';
import { ZoneEditor, ZONE_TYPES, ZONE_ORDER, SHAPE_LABEL, zoneAt, zoneInfo, cloneZone, rebuildZone, touchZone, prefillZones, setZoneSeq } from './zones.js';
import * as THREE from 'three';

const $ = (id) => document.getElementById(id);
const LS_PRESETS = 'campusVegEditor.presets.v1', LS_SCENE = 'campusVegEditor.scene.v1', LS_ZONES = 'campusVegEditor.zones.v1';
const fmt = (v, step) => (step >= 1 ? String(Math.round(v)) : step >= 0.1 ? Number(v).toFixed(1) : Number(v).toFixed(2));

function toast(msg, ms = 1800) { const t = $('toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('show'), ms); }

// ------------------------------------------------------------------ state
const lastParams = {}; // per-type last used params (switching type and back keeps your tweaks)
const state = {
  instances: [], nextId: 1, presets: [],
  current: { type: 'oak', params: defaultParams('oak', 4092), presetName: null },
  tool: 'plant', rotRandom: true, rotAngle: 0, seedRandom: true, spacing: 1.2,
  baseImage: { img: null, name: '', width: 200, height: 200, cx: 0, cz: 0, rot: 0, opacity: 0.8, visible: true },
  layers: { base: true, plantable: true, trees: true, vegetation: true, zoneRoads: true, zoneGreen: true, vectorAlpha: 0.35 },
  hoverId: null, view: '2d', mode: 'plant', zones: [],
};
const undoStack = [], redoStack = [];
let nextRot = Math.random() * Math.PI * 2;

try { state.presets = JSON.parse(localStorage.getItem(LS_PRESETS) || '[]').filter((p) => TYPES[p.type]); } catch { state.presets = []; }
try {
  const s = JSON.parse(localStorage.getItem(LS_SCENE) || 'null');
  if (s && Array.isArray(s.instances)) { state.instances = s.instances.filter((i) => TYPES[i.type]); state.nextId = s.nextId || state.instances.length + 1; }
} catch { /* ignore */ }
try {
  const zs = JSON.parse(localStorage.getItem(LS_ZONES) || 'null');
  if (Array.isArray(zs)) { state.zones = zs.filter((z) => ZONE_TYPES[z.type] && z.polygon?.length >= 3).map((z) => touchZone(z)); setZoneSeq(1 + Math.max(0, ...state.zones.map((z) => Number((z.id.match(/^zone_(\d+)$/) || [0, 0])[1]) || 0))); }
} catch { state.zones = []; }

const savePresets = () => localStorage.setItem(LS_PRESETS, JSON.stringify(state.presets));
let saveT = 0;
const saveScene = () => { clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem(LS_SCENE, JSON.stringify({ instances: state.instances, nextId: state.nextId })); } catch { /* quota */ } }, 300); };
let saveZT = 0;
const saveZones = () => { clearTimeout(saveZT); saveZT = setTimeout(() => { try { localStorage.setItem(LS_ZONES, JSON.stringify(state.zones.map(cloneZone))); } catch { /* quota: large prefills stay in memory; export to keep them */ } }, 600); };

// ------------------------------------------------------------------ views
const preview = new Preview($('pv'));
const app = {
  state,
  ghostRotation: () => (state.rotRandom ? nextRot : (state.rotAngle * Math.PI) / 180),
  plantAt, eraseNear, paintStart, paintMove, paintEnd, onHover,
  toast, plantCheck, sortedZones, nextLayerOrder, zoneOp, deleteZone, onZoneSelect,
};
app.zones = new ZoneEditor(app);
const map = new Map2D($('map'), app);
app.map = map;
let view3d = null;
const v3 = () => (view3d ||= new View3D($('v3'), app));

// ------------------------------------------------------------------ instances + undo
function newId() { const id = 'veg_' + String(state.nextId++).padStart(3, '0'); return id; }
function makeInstance(x, z) {
  const c = state.current;
  const params = { ...c.params };
  if (state.seedRandom) params.seed = Math.floor(Math.random() * 1e6);
  const inst = { id: newId(), type: c.type, presetName: c.presetName || null, position: { x: Math.round(x * 100) / 100, y: 0, z: Math.round(z * 100) / 100 }, rotationY: Math.round(app.ghostRotation() * 10000) / 10000, params: cleanParams(c.type, params) };
  nextRot = Math.random() * Math.PI * 2;
  return inst;
}
function changed() { map.dirty = true; if (view3d) { view3d.dirtyPlants = true; if (state.view === '3d') view3d.rebuildPlants(); } saveScene(); updateCounts(); }
function pushUndo(op) { undoStack.push(op); if (undoStack.length > 300) undoStack.shift(); redoStack.length = 0; }
function apply(op, dir) { // dir 1 = do, -1 = undo
  if (op.kind === 'add') { if (dir > 0) state.instances.push(...op.items); else { const ids = new Set(op.items.map((i) => i.id)); state.instances = state.instances.filter((i) => !ids.has(i.id)); } }
  else if (op.kind === 'remove') { if (dir > 0) state.instances = state.instances.filter((i) => i.id !== op.item.id); else state.instances.splice(Math.min(op.index, state.instances.length), 0, op.item); }
  else if (op.kind === 'replace') { state.instances = (dir > 0 ? op.after : op.before).slice(); state.nextId = dir > 0 ? op.nextAfter : op.nextBefore; }
  else if (op.kind === 'zone') {
    const tgt = dir > 0 ? op.after : op.before, id = (op.after || op.before).id;
    state.zones = state.zones.filter((z) => z.id !== id);
    if (tgt) state.zones.push(rebuildOrTouch(JSON.parse(JSON.stringify(tgt))));
    if (app.zones.selId === id && !tgt) app.zones.select(null);
  } else if (op.kind === 'zonesReplace') { state.zones = (dir > 0 ? op.after : op.before).map((z) => touchZone(JSON.parse(JSON.stringify(z)))); app.zones.select(null); }
  else if (op.kind === 'zoneOrder') { for (const [id, a, b] of op.changes) { const z = state.zones.find((q) => q.id === id); if (z) z.layerOrder = dir > 0 ? b : a; } }
  else if (op.kind === 'multi') { const list = dir > 0 ? op.ops : op.ops.slice().reverse(); for (const o of list) apply(o, dir); }
  if (op.kind.startsWith('zone')) zonesChanged(false);
}
const rebuildOrTouch = (z) => touchZone(z);
function undo() { const op = undoStack.pop(); if (!op) return toast('没有可撤销的操作'); apply(op, -1); redoStack.push(op); changed(); refreshZoneProps(); toast('已撤销'); }
function redo() { const op = redoStack.pop(); if (!op) return; apply(op, 1); undoStack.push(op); changed(); refreshZoneProps(); toast('已重做'); }

function plantAt(x, z) {
  const inst = makeInstance(x, z);
  state.instances.push(inst); pushUndo({ kind: 'add', items: [inst] }); changed();
  return inst;
}
function nearest(x, z, maxD) {
  let best = null, bd = Infinity;
  for (const i of state.instances) {
    const d = Math.max(0, Math.hypot(i.position.x - x, i.position.z - z) - (i.type === 'hedge' ? 0 : i.params.canopyRadius * 0.7));
    const dd = Math.hypot(i.position.x - x, i.position.z - z);
    const score = d + dd * 0.01;
    if (score < bd && (d <= maxD || dd <= Math.max(maxD, i.type === 'hedge' ? (i.params.hedgeLength || 6) / 2 : i.params.canopyRadius))) { bd = score; best = i; }
  }
  return best;
}
function eraseNear(x, z, maxD) {
  const it = nearest(x, z, maxD);
  if (!it) { toast('附近没有可删除的植物'); return null; }
  const index = state.instances.indexOf(it);
  state.instances.splice(index, 1); pushUndo({ kind: 'remove', item: it, index }); changed();
  toast(`已删除 ${it.id}（${TYPES[it.type].label}）`);
  return it;
}
let paint = null;
function paintStart(x, z) { paint = { items: [], last: null }; paintMove(x, z); }
function paintMove(x, z) {
  if (!paint) return;
  if (paint.last && Math.hypot(paint.last.x - x, paint.last.z - z) < state.spacing) return;
  const inst = makeInstance(x, z); state.instances.push(inst); paint.items.push(inst); paint.last = { x, z };
  map.dirty = true; updateCounts();
}
function paintEnd() { if (paint && paint.items.length) { pushUndo({ kind: 'add', items: paint.items }); changed(); } paint = null; }
function onHover(x, z) {
  if (x == null) { $('stCoord').textContent = 'X —  Z —'; $('stZone').textContent = ''; $('stBld').textContent = ''; $('stHover').textContent = ''; state.hoverId = null; return; }
  $('stCoord').textContent = `X ${x.toFixed(2)}  Z ${z.toFixed(2)} m`;
  const ok = plantCheck(x, z);
  $('stZone').innerHTML = ok.ok ? `<span class="ok">● 可种植区（${ok.why || '草坪 / 花坛'}）</span>` : `<span class="warn">● ${ok.why}（仍可种植）</span>`;
  const b = buildingAt(x, z); $('stBld').textContent = b ? `建筑：${b.name || '未命名'}（高 ${b.h} m）` : '';
  const it = state.mode === 'plant' && (state.tool === 'erase' || state.tool === 'pan') ? nearest(x, z, 14 / map.view.scale) : null;
  const hid = it ? it.id : null;
  if (hid !== state.hoverId) { state.hoverId = hid; map.dirty = true; }
  $('stHover').textContent = it ? `${it.id} · ${TYPES[it.type].label}${it.presetName ? ' · ' + it.presetName : ''} · 高 ${it.params.height} m` : '';
}


// ------------------------------------------------------------------ zones (地形/区域画笔)
let sortedCache = null;
function sortedZones() { if (!sortedCache) sortedCache = state.zones.slice().sort((a, b) => a.layerOrder - b.layerOrder); return sortedCache; }
function zonesChanged() {
  sortedCache = null; map.dirty = true; saveZones(); updateCounts();
  if (view3d) { clearTimeout(zonesChanged.t); zonesChanged.t = setTimeout(() => view3d.paintGround(), 400); }
}
function nextLayerOrder() { return state.zones.reduce((m, z) => Math.max(m, z.layerOrder), 0) + 1; }
function zoneOp(before, after) { pushUndo({ kind: 'zone', before, after }); zonesChanged(); refreshZoneProps(); }
function deleteZone(z) {
  state.zones = state.zones.filter((q) => q !== z); app.zones.select(null);
  zoneOp(cloneZone(z), null); toast(`已删除区域 ${z.id}`);
}
let propT = 0;
function onZoneSelect(z, live) { map.dirty = true; if (live) { clearTimeout(propT); propT = setTimeout(refreshZoneProps, 60); } else refreshZoneProps(); }
/** plantable check: topmost drawn zone wins, else the baked game landcover */
function plantCheck(x, z) {
  const top = zoneAt(sortedZones(), x, z);
  if (top) {
    if (top.type === 'green_zone') return { ok: true, why: top.label || '绿化带', zone: top };
    if (top.type === 'building') return { ok: false, why: '建筑区域' + (top.label ? '：' + top.label : ''), zone: top };
    return { ok: false, ring: true, why: ZONE_TYPES[top.type].label, zone: top };
  }
  return plantableAt(x, z);
}
function moveLayer(z, how) {
  const S = sortedZones(), bb = z._bb;
  const ov = (q) => q !== z && !(q._bb.maxX < bb.minX || q._bb.minX > bb.maxX || q._bb.maxZ < bb.minZ || q._bb.minZ > bb.maxZ);
  const changes = [];
  if (how === 'up' || how === 'down') {
    const c = S.filter((q) => ov(q) && (how === 'up' ? q.layerOrder >= z.layerOrder : q.layerOrder <= z.layerOrder));
    const up = how === 'up';
    // the nearest overlapping zone above / below in drawing order
    const idx = S.indexOf(z);
    const t = up ? S.slice(idx + 1).find((q) => c.includes(q)) : S.slice(0, idx).reverse().find((q) => c.includes(q));
    if (!t) return toast(up ? '已在相交区域的最上层' : '已在相交区域的最下层');
    if (t.layerOrder === z.layerOrder) changes.push([z.id, z.layerOrder, z.layerOrder + (up ? 1 : -1)]);
    else changes.push([z.id, z.layerOrder, t.layerOrder], [t.id, t.layerOrder, z.layerOrder]);
  } else if (how === 'top') changes.push([z.id, z.layerOrder, S[S.length - 1].layerOrder + (S[S.length - 1] === z ? 0 : 1)]);
  else changes.push([z.id, z.layerOrder, S[0].layerOrder - (S[0] === z ? 0 : 1)]);
  const op = { kind: 'zoneOrder', changes };
  apply(op, 1); pushUndo(op); refreshZoneProps();
}
function refreshZoneProps() {
  const box = $('zoneProps'); if (!box) return;
  const z = app.zones.sel;
  if (!z) { box.innerHTML = '<div class="hint">未选择区域。用「选择/编辑」工具单击区域查看与修改属性。</div>'; return; }
  const I = zoneInfo(z), T = ZONE_TYPES[z.type];
  const f2 = (v) => Number(v).toFixed(2);
  box.innerHTML = `
    <div class="row2"><b>${z.id}</b><span class="hint">${SHAPE_LABEL[z.shape]}${z.source === 'game' ? ' · 来自游戏数据' : ''}${z.surface ? ' · 表面：' + z.surface : ''}</span></div>
    <div class="row2"><span class="hint" style="width:52px">类型</span><select id="zpType" style="flex:1">${ZONE_ORDER.map((t) => `<option value="${t}" ${t === z.type ? 'selected' : ''}>${ZONE_TYPES[t].label}</option>`).join('')}</select><span class="swatch" style="background:${T.fill}"></span></div>
    <div class="row2"><span class="hint" style="width:52px">标签</span><input type="text" id="zpLabel" style="flex:1" placeholder="如：图书馆前红砖步道"></div>
    <table class="kv">
      <tr><td>面积</td><td id="zpArea"><b>${f2(I.area)} m²</b></td></tr>
      <tr><td>外包尺寸</td><td>${f2(I.w)}m × ${f2(I.h)}m</td></tr>
      ${z.shape === 'road' ? `<tr><td>中心线长度</td><td>${f2(I.length)} m</td></tr>` : ''}
      <tr><td>顶点数</td><td>${I.n}${z.shape === 'road' ? `（中心线 ${z.centerline.length}）` : ''}</td></tr>
      <tr><td>图层顺序</td><td>${z.layerOrder}</td></tr>
    </table>
    ${z.shape === 'road' ? `<div class="row2"><span class="hint" style="width:52px">宽度 (m)</span><input type="number" id="zpWidth" step="0.1" min="0.3" style="width:80px" value="${z.width}"><select id="zpJoin"><option value="miter">斜接转角</option><option value="round">圆角转角</option></select></div>` : ''}
    ${z.shape === 'circle' ? `<div class="row2"><span class="hint" style="width:52px">半径 (m)</span><input type="number" id="zpRadius" step="0.1" min="0.1" style="width:80px" value="${z.radius}"></div>` : ''}
    <div class="row2"><button class="btn small" id="zpUp">上移一层</button><button class="btn small" id="zpDown">下移一层</button><button class="btn small" id="zpTop">置顶</button><button class="btn small" id="zpBottom">置底</button></div>
    <div class="row2"><button class="btn small" id="zpDelV" ${app.zones.selVertex == null || z.shape === 'circle' ? 'disabled' : ''}>删除选中顶点</button><button class="btn small" id="zpDel" style="color:#a33">删除区域</button></div>
    <div class="hint">拖动白色方块移动顶点${z.shape === 'road' ? '（道路为中心线点）' : ''}；单击边线插入顶点；右键顶点或按 Delete 删除顶点；拖动区域内部可整体移动。</div>`;
  $('zpLabel').value = z.label || '';
  const edit = (fn) => { const before = cloneZone(z); fn(); rebuildZone(z); zoneOp(before, cloneZone(z)); };
  $('zpType').onchange = () => edit(() => { z.type = $('zpType').value; });
  $('zpLabel').onchange = () => { const before = cloneZone(z); z.label = $('zpLabel').value.trim(); zoneOp(before, cloneZone(z)); };
  if ($('zpWidth')) { $('zpJoin').value = z.join || 'miter'; $('zpWidth').onchange = () => edit(() => { z.width = Math.max(0.3, Number($('zpWidth').value) || z.width); }); $('zpJoin').onchange = () => edit(() => { z.join = $('zpJoin').value; }); }
  if ($('zpRadius')) $('zpRadius').onchange = () => edit(() => { z.radius = Math.max(0.1, Number($('zpRadius').value) || z.radius); });
  $('zpUp').onclick = () => moveLayer(z, 'up'); $('zpDown').onclick = () => moveLayer(z, 'down');
  $('zpTop').onclick = () => moveLayer(z, 'top'); $('zpBottom').onclick = () => moveLayer(z, 'bottom');
  $('zpDel').onclick = () => deleteZone(z);
  $('zpDelV').onclick = () => { if (app.zones.selVertex != null) app.zones.deleteVertex(z, app.zones.selVertex); };
}
function buildZoneUI() {
  const box = $('zoneTypes'); box.innerHTML = '';
  for (const t of ZONE_ORDER) {
    const b = document.createElement('button'); b.dataset.zt = t;
    b.innerHTML = `<span class="swatch" style="width:14px;height:14px;background:${ZONE_TYPES[t].fill};border-color:${ZONE_TYPES[t].stroke}"></span>${ZONE_TYPES[t].label}`;
    b.onclick = () => setZoneType(t); box.append(b);
  }
  for (const b of $('zoneTools').children) b.onclick = () => setZoneTool(b.dataset.zt);
  $('zWidth').onchange = () => { app.zones.width = Math.max(0.3, Number($('zWidth').value) || 3); map.dirty = true; };
  $('zJoin').onchange = () => { app.zones.join = $('zJoin').value; map.dirty = true; };
  $('zSnapV').onchange = () => { app.zones.snapVertex = $('zSnapV').checked; };
  $('zSnapG').onchange = () => { app.zones.snapGrid = $('zSnapG').checked; };
  $('bPrefill').onclick = () => prefill($('zPrefillRange').value);
  $('bZonesClear').onclick = () => {
    if (!state.zones.length || !confirm(`确定删除全部 ${state.zones.length} 个区域？（可撤销）`)) return;
    const op = { kind: 'zonesReplace', before: state.zones.map(cloneZone), after: [] }; apply(op, 1); pushUndo(op); refreshZoneProps(); toast('已清空全部区域');
  };
  setZoneType('red_brick'); setZoneTool('select');
}
function setZoneType(t) {
  app.zones.type = t; for (const b of $('zoneTypes').children) b.classList.toggle('on', b.dataset.zt === t);
  $('zWidth').value = ZONE_TYPES[t].width; app.zones.width = ZONE_TYPES[t].width; map.dirty = true;
}
function setZoneTool(t) {
  app.zones.setTool(t); for (const b of $('zoneTools').children) b.classList.toggle('on', b.dataset.zt === t);
  const tips = { select: '单击选择区域 · 拖动顶点/边/内部编辑 · Delete 删除 · 空白处拖动平移', polygon: '左键依次点击顶点 · 双击或右键闭合 · Backspace 撤回上一点 · Esc 取消', rect: '按住左键拖出矩形', circle: '从圆心按住左键拖出半径（存为 48 边形 + 圆心/半径）', road: '左键点击中心线 · 双击或右键结束 · 宽度见左侧设置' };
  $('mapTip').textContent = tips[t];
  $('map').style.cursor = t === 'select' ? 'default' : 'crosshair';
}
function prefill(range) {
  const B = range === 'view' ? (() => { const w = map.w / map.view.scale / 2, h = map.h / map.view.scale / 2; return { x0: map.view.cx - w, x1: map.view.cx + w, z0: map.view.cz - h, z1: map.view.cz + h }; })() : null;
  const t0 = performance.now();
  const fresh = prefillZones(B);
  const keep = state.zones.filter((z) => z.source !== 'game');
  const op = { kind: 'zonesReplace', before: state.zones.map(cloneZone), after: keep.map(cloneZone).concat(fresh.map(cloneZone)) };
  apply(op, 1); pushUndo(op); refreshZoneProps();
  const c = {}; for (const z of fresh) c[z.type] = (c[z.type] || 0) + 1;
  toast(`已从游戏数据导入 ${fresh.length} 个区域（${ZONE_ORDER.filter((t) => c[t]).map((t) => ZONE_TYPES[t].label.replace(/（.*）/, '') + ' ' + c[t]).join('，')}）· ${(performance.now() - t0).toFixed(0)} ms`, 3200);
  return { count: fresh.length, byType: c };
}
function setMode(m) {
  state.mode = m;
  for (const b of $('modeSeg').children) b.classList.toggle('on', b.dataset.m === m);
  document.body.classList.toggle('zoneMode', m === 'zones');
  if (m === 'zones') { setZoneTool(app.zones.tool); refreshZoneProps(); }
  else { app.zones.finishDraft(false); $('mapTip').textContent = '左键：种植 · 右键：删除最近 · 拖动：平移 · 滚轮：缩放 · Q/E：旋转朝向 · Ctrl+Z：撤销'; setTool(state.tool); }
  if (state.view !== '2d') setView('2d');
  map.dirty = true;
}
for (const b of $('modeSeg').children) b.onclick = () => setMode(b.dataset.m);

// ------------------------------------------------------------------ left panel: types, sliders, presets
function buildTypes() {
  const box = $('types'); box.innerHTML = '';
  for (const t of TYPE_ORDER) {
    const b = document.createElement('button'); b.dataset.type = t;
    const dot = document.createElement('span'); dot.className = 'swatch'; dot.style.width = dot.style.height = '12px'; dot.style.borderRadius = '50%';
    dot.style.background = t === 'flowers' ? '#b8434f' : defaultParams(t).color;
    b.append(dot, document.createTextNode(TYPES[t].label));
    const g = document.createElement('span'); g.className = 'g'; g.textContent = TYPES[t].group; b.append(g);
    b.onclick = () => selectType(t);
    box.append(b);
  }
}
function selectType(t, params = null, presetName = null) {
  lastParams[state.current.type] = state.current.params;
  state.current = { type: t, params: params ? { ...defaultParams(t), ...params } : (lastParams[t] || defaultParams(t, Math.floor(Math.random() * 1e5))), presetName };
  for (const b of $('types').children) b.classList.toggle('on', b.dataset.type === t);
  buildSliders();
  refreshPreview(true);
  renderPresets();
  map.dirty = true;
}
function buildSliders() {
  const { type, params } = state.current;
  const box = $('sliders'); box.innerHTML = '';
  for (const [k, label, min, max, step] of sliderDefs(type)) {
    const row = document.createElement('div'); row.className = 'row';
    const id = 'sl_' + k;
    row.innerHTML = `<label for="${id}">${label}</label><input type="range" id="${id}" min="${min}" max="${max}" step="${step}"><output></output>`;
    const inp = row.querySelector('input'), out = row.querySelector('output');
    inp.value = params[k]; out.textContent = fmt(params[k], step);
    inp.oninput = () => { params[k] = Number(inp.value); out.textContent = fmt(params[k], step); paramsChanged(); };
    box.append(row);
  }
  const ex = $('extra'); ex.innerHTML = '';
  if (type === 'maple') {
    ex.innerHTML = `<div class="row2"><label class="chk"><input type="checkbox" id="exAutumn"> 秋色（红 / 橙 / 黄）</label><span class="hint">季相滑块控制秋色深浅</span></div>`;
    const c = $('exAutumn'); c.checked = params.season === 'autumn'; c.onchange = () => { params.season = c.checked ? 'autumn' : 'summer'; paramsChanged(); };
  } else if (type === 'shrub') {
    ex.innerHTML = `<div class="row2"><span class="hint">形态</span><select id="exForm"><option value="round">圆球形（修剪）</option><option value="natural">自然形</option></select></div>`;
    const s = $('exForm'); s.value = params.form || 'round'; s.onchange = () => { params.form = s.value; paramsChanged(); };
  } else if (type === 'flowers') {
    ex.innerHTML = `<div class="row2"><span class="hint">花色</span><input type="color" id="exFlower"><span class="hint" id="exFlowerV"></span>
      <span style="flex:1"></span>${['#b8434f', '#e0b83a', '#f2efe6', '#8a5bb0', '#e07a3a', '#d96a9a'].map((c) => `<span class="swatch fc" data-c="${c}" style="background:${c};width:16px;height:16px;cursor:pointer"></span>`).join('')}</div>`;
    const f = $('exFlower'); f.value = params.flowerColor; $('exFlowerV').textContent = params.flowerColor;
    f.oninput = () => { params.flowerColor = f.value; $('exFlowerV').textContent = f.value; paramsChanged(); };
    for (const s of ex.querySelectorAll('.fc')) s.onclick = () => { f.value = s.dataset.c; f.oninput(); };
  }
  $('seed').value = params.seed;
  updateSwatch();
}
function updateSwatch() {
  const p = state.current.params; p.color = hslHex(p.hue, p.saturation, p.lightness);
  $('swatch').style.background = p.color; $('pickColor').value = p.color;
  $('presetTag').textContent = state.current.presetName ? `（预设：${state.current.presetName}）` : '';
}
let pvT = 0;
function refreshPreview(refit = false) {
  clearTimeout(pvT);
  pvT = setTimeout(() => {
    const { type, params } = state.current;
    const s = preview.show(type, params, refit);
    $('pvBadge').textContent = TYPES[type].label + (state.current.presetName ? ' · ' + state.current.presetName : '');
    $('pstats').textContent = `三角面 ${s.tris.toLocaleString()} · 实例 ${s.inst.toLocaleString()} · 生成 ${s.ms.toFixed(0)} ms · 种子 ${params.seed}`;
  }, refit ? 0 : 40);
}
function paramsChanged() { state.current.presetName = null; updateSwatch(); refreshPreview(); map.dirty = true; renderPresets(); }

$('pickColor').oninput = () => {
  const c = new THREE.Color($('pickColor').value); const o = {}; c.getHSL(o, THREE.SRGBColorSpace);
  const p = state.current.params; p.hue = Math.round(o.h * 360); p.saturation = Math.round(o.s * 100); p.lightness = Math.max(8, Math.min(70, Math.round(o.l * 100)));
  buildSliders(); paramsChanged();
};
$('bReroll').onclick = () => { state.current.params.seed = Math.floor(Math.random() * 1e6); $('seed').value = state.current.params.seed; paramsChanged(); };
$('seed').onchange = () => { state.current.params.seed = Math.max(0, Math.floor(Number($('seed').value) || 0)); paramsChanged(); };
$('bDefaults').onclick = () => { state.current.params = defaultParams(state.current.type, state.current.params.seed); buildSliders(); paramsChanged(); };

function renderPresets() {
  const ul = $('presets'); ul.innerHTML = '';
  if (!state.presets.length) { ul.innerHTML = '<li class="hint" style="cursor:default">还没有预设。调好参数后输入名称并保存。</li>'; return; }
  for (const p of state.presets) {
    const li = document.createElement('li');
    if (state.current.presetName === p.name) li.classList.add('on');
    const dot = document.createElement('span'); dot.className = 'swatch'; dot.style.cssText = `width:12px;height:12px;border-radius:50%;background:${iconColor({ type: p.type, params: p.params })}`;
    const n = document.createElement('span'); n.textContent = p.name;
    const t = document.createElement('span'); t.className = 't'; t.textContent = TYPES[p.type].label + ' · 高' + p.params.height + 'm';
    const x = document.createElement('button'); x.className = 'x'; x.textContent = '×'; x.title = '删除预设';
    x.onclick = (e) => { e.stopPropagation(); if (confirm(`删除预设「${p.name}」？`)) { state.presets = state.presets.filter((q) => q !== p); savePresets(); renderPresets(); } };
    li.append(dot, n, t, x);
    li.onclick = () => { selectType(p.type, { ...p.params }, p.name); toast(`已载入预设「${p.name}」`); };
    ul.append(li);
  }
}
$('bSavePreset').onclick = () => {
  const name = $('presetName').value.trim();
  if (!name) { toast('请输入预设名称'); $('presetName').focus(); return; }
  const { type, params } = state.current;
  const entry = { name, type, params: cleanParams(type, params) };
  const i = state.presets.findIndex((p) => p.name === name);
  if (i >= 0) state.presets[i] = entry; else state.presets.push(entry);
  savePresets(); state.current.presetName = name; updateSwatch(); renderPresets(); refreshPreview();
  toast(`预设「${name}」已保存`);
};

// ------------------------------------------------------------------ right panel: tools, layers, base image
for (const b of $('tools').children) b.onclick = () => setTool(b.dataset.t);
function setTool(t) {
  state.tool = t;
  for (const b of $('tools').children) b.classList.toggle('on', b.dataset.t === t);
  $('map').style.cursor = t === 'pan' ? 'grab' : t === 'erase' ? 'not-allowed' : 'crosshair';
  map.dirty = true;
}
$('rotRandom').onchange = () => { state.rotRandom = $('rotRandom').checked; map.dirty = true; };
$('seedRandom').onchange = () => { state.seedRandom = $('seedRandom').checked; };
$('rotAngle').oninput = () => { state.rotAngle = Number($('rotAngle').value); $('rotAngleV').textContent = state.rotAngle; state.rotRandom = false; $('rotRandom').checked = false; map.dirty = true; };
$('spacing').oninput = () => { state.spacing = Number($('spacing').value); $('spacingV').textContent = state.spacing.toFixed(1); };
const layerBind = (id, key) => { $(id).onchange = () => { state.layers[key] = $(id).checked; map.dirty = true; }; };
layerBind('lyBase', 'base'); layerBind('lyRoads', 'zoneRoads'); layerBind('lyGreen', 'zoneGreen'); layerBind('lyVeg', 'vegetation'); layerBind('lyTrees', 'trees'); layerBind('lyPlantable', 'plantable');

const bi = state.baseImage;
function baseChanged() {
  bi.width = Number($('biW').value) || 200; bi.height = Number($('biH').value) || 200; bi.cx = Number($('biX').value) || 0; bi.cz = Number($('biZ').value) || 0;
  bi.rot = Number($('biR').value) || 0; bi.visible = $('biVis').checked; bi.opacity = Number($('biOp').value); state.layers.vectorAlpha = Number($('vecOp').value);
  $('biOpV').textContent = bi.opacity.toFixed(2); $('vecOpV').textContent = state.layers.vectorAlpha.toFixed(2);
  map.dirty = true;
  if (view3d) { clearTimeout(baseChanged.t); baseChanged.t = setTimeout(() => view3d.paintGround(), 250); }
}
for (const id of ['biW', 'biH', 'biX', 'biZ', 'biR', 'biVis', 'biOp', 'vecOp']) { $(id).oninput = baseChanged; $(id).onchange = baseChanged; }
const pickImg = () => $('fImg').click();
$('bImgImport').onclick = pickImg; $('bImgImport2').onclick = pickImg;
$('fImg').onchange = () => {
  const f = $('fImg').files[0]; if (!f) return;
  const img = new Image();
  img.onload = () => {
    bi.img = img; bi.name = f.name;
    $('imgName').textContent = `${f.name}（${img.naturalWidth}×${img.naturalHeight}px）`;
    if (!Number($('biX').value) && !Number($('biZ').value)) { $('biX').value = map.view.cx.toFixed(1); $('biZ').value = map.view.cz.toFixed(1); }
    $('biH').value = (Number($('biW').value) * img.naturalHeight / img.naturalWidth).toFixed(1);
    baseChanged(); toast('底图已导入：请设置实际尺寸（米）与位置/旋转以对齐');
  };
  img.src = URL.createObjectURL(f);
  $('fImg').value = '';
};
$('biCenter').onclick = () => { $('biX').value = map.view.cx.toFixed(1); $('biZ').value = map.view.cz.toFixed(1); baseChanged(); };
$('biKeep').onclick = () => { if (bi.img) { $('biH').value = (Number($('biW').value) * bi.img.naturalHeight / bi.img.naturalWidth).toFixed(1); baseChanged(); } };
$('biRemove').onclick = () => { bi.img = null; bi.name = ''; $('imgName').textContent = '未导入（仅本地读取，不上传）'; baseChanged(); };

function updateCounts() {
  const c = {}; for (const i of state.instances) c[i.type] = (c[i.type] || 0) + 1;
  $('counts').innerHTML = TYPE_ORDER.filter((t) => c[t]).map((t) => `<span>${TYPES[t].label}：<b>${c[t]}</b></span>`).join('') || '<span class="hint">尚未种植</span>';
  const zc = {}; for (const z of state.zones) zc[z.type] = (zc[z.type] || 0) + 1;
  $('zoneCounts').innerHTML = ZONE_ORDER.filter((t) => zc[t]).map((t) => `<span>${ZONE_TYPES[t].label.replace(/（.*）/, '')}：<b>${zc[t]}</b></span>`).join('') || '<span class="hint">尚无区域</span>';
  $('stCount').textContent = `植被 ${state.instances.length} 株 / 处 · 区域 ${state.zones.length} 个`;
}

// ------------------------------------------------------------------ top bar: views, undo, clear, import/export
for (const b of $('viewSeg').children) b.onclick = () => setView(b.dataset.v);
function plantedCenter() {
  if (!state.instances.length) return { x: map.view.cx, z: map.view.cz, dist: 160 };
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (const i of state.instances) { x0 = Math.min(x0, i.position.x); x1 = Math.max(x1, i.position.x); z0 = Math.min(z0, i.position.z); z1 = Math.max(z1, i.position.z); }
  return { x: (x0 + x1) / 2, z: (z0 + z1) / 2, dist: Math.max(40, Math.min(600, Math.hypot(x1 - x0, z1 - z0) * 0.9 + 30)) };
}
function setView(v) {
  state.view = v;
  for (const b of $('viewSeg').children) b.classList.toggle('on', b.dataset.v === v);
  $('mapWrap').style.display = v === '2d' ? 'block' : 'none';
  $('v3Wrap').style.display = v === '3d' ? 'block' : 'none';
  if (v === '3d') { const V = v3(); const first = !V.focused; V.activate(true, first ? plantedCenter() : null); V.focused = true; }
  else { if (view3d) view3d.activate(false); map.resize(); }
}
$('bWalk').onclick = () => { const V = v3(); V.setWalk(!V.walk); $('bWalk').classList.toggle('on', !!V.walk); $('v3Tip').textContent = V.walk ? '漫步：W/A/S/D 或方向键移动 · Shift 加速 · 拖动鼠标环顾' : '鸟瞰：左键旋转 · 右键平移 · 滚轮缩放'; };
$('bFocus').onclick = () => { const V = v3(); V.setWalk(false); $('bWalk').classList.remove('on'); V.focus(plantedCenter()); };
$('bRebuild').onclick = () => { const s = v3().rebuildPlants(); toast(`植被已刷新：${s.plants} 株，${(s.tris / 1000).toFixed(0)}k 三角面，${s.draws} 次绘制调用`); };
$('bBld').onclick = () => { const V = v3(); V.buildings.visible = !V.buildings.visible; $('bBld').classList.toggle('on', V.buildings.visible); V.needs = 2; };
$('bUndo').onclick = undo; $('bRedo').onclick = redo;
$('bClear').onclick = () => {
  if (!state.instances.length) return;
  if (!confirm(`确定清空全部 ${state.instances.length} 个植物实例？（可用 Ctrl+Z 撤销）`)) return;
  pushUndo({ kind: 'replace', before: state.instances.slice(), after: [], nextBefore: state.nextId, nextAfter: state.nextId });
  state.instances = []; changed(); toast('已清空');
};
$('bExport').onclick = () => {
  const data = buildExport(state);
  download('campus_vegetation.json', JSON.stringify(data, null, 2));
  toast(`已导出 ${data.metadata.totalCount} 个实例`);
};
$('bExportAll').onclick = () => {
  const data = buildLayout(state);
  download('campus_layout.json', JSON.stringify(data));
  toast(`已导出完整配置：${data.metadata.counts.zones} 个区域、${data.metadata.counts.vegetation} 株植被`);
};
$('bImport').onclick = () => $('fJson').click();
$('fJson').onchange = async () => {
  const f = $('fJson').files[0]; if (!f) return;
  try { importText(await f.text()); } catch (e) { alert('导入失败：' + e.message); }
  $('fJson').value = '';
};
function importText(text) {
  const d = parseImport(text);
  let n = 0;
  const seen = new Set();
  for (const i of d.instances) { if (!i.id || seen.has(i.id)) i.id = 'veg_imp_' + (++n); seen.add(i.id); }
  const maxNum = Math.max(0, ...d.instances.map((i) => Number((i.id.match(/(\d+)$/) || [0, 0])[1]) || 0));
  const ops = [{ kind: 'replace', before: state.instances.slice(), after: d.instances.slice(), nextBefore: state.nextId, nextAfter: maxNum + 1 }];
  state.instances = d.instances; state.nextId = maxNum + 1;
  if (d.zones) { const zop = { kind: 'zonesReplace', before: state.zones.map(cloneZone), after: d.zones.map(cloneZone) }; apply(zop, 1); ops.push(zop); }
  pushUndo(ops.length > 1 ? { kind: 'multi', ops } : ops[0]);
  for (const p of d.presets) { const k = state.presets.findIndex((q) => q.name === p.name); if (k >= 0) state.presets[k] = p; else state.presets.push(p); }
  savePresets(); renderPresets(); changed();
  if (d.instances.length) { const c = plantedCenter(); map.centerOn(c.x, c.z); }
  toast(`已导入 ${d.instances.length} 株植被、${d.presets.length} 个预设` + (d.zones ? `、${d.zones.length} 个区域` : '') + (d.warnings.length ? `（${d.warnings.length} 条警告）` : ''), 2600);
  return { instances: d.instances.length, presets: d.presets.length, zones: d.zones ? d.zones.length : null, warnings: d.warnings };
}

window.addEventListener('keydown', (e) => {
  const tag = (e.target.tagName || '').toLowerCase();
  if (tag === 'input' && e.target.type !== 'range' && e.target.type !== 'checkbox') return;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); }
  else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') { e.preventDefault(); redo(); }
  else if (view3d?.walk) return;
  else if (state.mode === 'zones' && state.view === '2d') { if (app.zones.key(e)) { e.preventDefault(); map.dirty = true; } }
  else if (e.key === 'q' || e.key === 'e') {
    const cur = state.rotRandom ? Math.round((nextRot * 180) / Math.PI) : state.rotAngle;
    state.rotRandom = false; $('rotRandom').checked = false;
    state.rotAngle = (((cur + (e.key === 'q' ? 15 : -15)) % 360) + 360) % 360; $('rotAngle').value = state.rotAngle; $('rotAngleV').textContent = state.rotAngle; map.dirty = true;
  } else if (e.key === 'Escape') setTool('plant');
});

// ------------------------------------------------------------------ boot
buildTypes();
buildZoneUI();
selectType('oak', defaultParams('oak', 4092));
renderPresets(); updateCounts(); setTool('plant');
map.centerOn(-20, 120, 1.3); // Krentzman Quad (72,-35) .. Centennial Common (-95,300)
if (state.instances.length) toast(`已恢复上次的 ${state.instances.length} 个实例（自动保存）`);

// test / automation hooks
window.__veg = {
  app, state, map, preview, get view3d() { return view3d; }, CAMPUS, importText, buildExport: () => buildExport(state), buildLayout: () => buildLayout(state), selectType, setView, setTool, undo, redo,
  zones: app.zones, setMode, setZoneTool, setZoneType, prefill, moveLayer, plantCheck, sortedZones, refreshZoneProps,
  worldToClient(x, z) { const r = $('map').getBoundingClientRect(); const s = map.toScreen(x, z); return { x: r.left + s.x, y: r.top + s.y }; },
  /** random plantable points inside the current map view */
  plantablePoints(n, seed = 1) {
    const out = []; let s = seed; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const r = $('map').getBoundingClientRect();
    for (let k = 0; k < 20000 && out.length < n; k++) {
      const sx = 40 + rnd() * (r.width - 80), sy = 60 + rnd() * (r.height - 100); const w = map.toWorld(sx, sy);
      if (plantCheck(w.x, w.z).ok && out.every((o) => Math.hypot(o.x - w.x, o.z - w.z) > 9)) out.push({ x: w.x, z: w.z, cx: r.left + sx, cy: r.top + sy });
    }
    return out;
  },
};
