// 狙击对局 Sniper Duel — 训练场 Training range (single player): targets on the quad, a stats panel, live distance
// labels and a firing line. index.js runs it through the normal match flow (startMatch(cfg, { training: true })):
//   - the targets are bot actors flagged a.dummy (layout: arena.training.targets) driven by createDummyBrain (bots.js):
//     standing at 10 / 20 / 35 / 50 / 60 / ~70 m, two strafers (27 m, 48 m), one crouched (24 m),
//     one peeking from behind the north-east kiosk (~40 m). Same characters in their own target palette (tan, red
//     beanie, a bullseye on the chest), no weapon. They never shoot or chase.
//   - hits go through the normal hitreg (part multipliers, headshots, knives, backstabs), deaths through the normal
//     ragdoll; a target stands up on its spot again after TRAIN_RESPAWN s. The player cannot die. No score target, no
//     timer; airdrops only if the lobby's 训练场空投 toggle is on.
// This module owns what only the range has: the stats (shots, hits, headshots, accuracy, kills, the last hit's part /
// damage / distance), the panel (bottom right, over the weapon slots: reset, endless ammo, strafe speed, lobby, leave), the floating distance
// labels (under the scope mask: inside the lens only) and the ground marks. Everything is removed by dispose().
import * as THREE from 'three';
import { PART_ZH } from './hitreg.js';
import { SNIPER } from './weapons/sniper.js';

export const TRAIN_RESPAWN = 1.5;
/** strafer speed (fraction of the run speed) for the slow / fast toggle */
export const STRAFE_MUL = { slow: 0.35, fast: 0.85 };
const KIND = { stand: ['靶子', 'Target'], crouch: ['蹲姿靶', 'Crouched'], strafe: ['横移靶', 'Strafer'], peek: ['探头靶', 'Peeker'] };
const TAG = { stand: '', crouch: '蹲 crouch', strafe: '横移 strafe', peek: '探头 peek' };

const CSS = `
#sn-root .tr-labels{position:absolute;inset:0;overflow:hidden}
#sn-root .tr-lab{position:absolute;left:0;top:0;transform:translate(-50%,-100%);white-space:nowrap;font-weight:800;font-size:13px;line-height:1.15;color:#fff;background:rgba(20,20,26,.62);border:1.5px solid rgba(255,210,63,.85);border-radius:7px;padding:1px 6px;text-align:center;display:none;will-change:transform}
#sn-root .tr-lab small{display:block;font-size:10px;font-weight:700;opacity:.8}
#sn-root .tr-panel{position:absolute;right:18px;bottom:92px;width:318px;background:rgba(20,20,26,.74);border-radius:12px;padding:9px 12px;font-size:13px;line-height:1.5;pointer-events:auto;border:2px solid rgba(255,210,63,.7)}
#sn-root .tr-panel h4{margin:0 0 3px;font-size:15px;color:#ffd23f}
#sn-root .tr-panel .last{background:rgba(255,255,255,.08);border-radius:7px;padding:3px 7px;margin:3px 0 5px;min-height:24px}
#sn-root .tr-panel .last b{color:#ffd23f}
#sn-root .tr-panel .st{font-variant-numeric:tabular-nums}
#sn-root .tr-panel .btns{display:flex;flex-wrap:wrap;gap:4px;margin-top:5px}
#sn-root .tr-panel button{font:inherit;font-size:12px;font-weight:700;padding:4px 8px;border-radius:7px;border:none;cursor:pointer;background:#3a3a48;color:#fff;box-shadow:0 2px 0 #1d1d26}
#sn-root .tr-panel button.on{background:#ffd23f;color:#222;box-shadow:0 2px 0 #a5861a}
#sn-root .tr-panel button.red{background:#ff5a4e;box-shadow:0 2px 0 #a3271f}
#sn-root .tr-panel .note{font-size:11px;opacity:.7;margin-top:4px}
#sn-root .tr-panel kbd{display:inline-block;background:#fff;color:#222;border-radius:4px;padding:0 4px;font:700 11px monospace}
`;

/**
 * env: { me, hud, group, camera, world, layout (arena.training), actors() -> S.actors, onAction(a) ('reset' | 'lobby' |
 *        'leave'), strafe = 'slow', endless = true }
 */
export function createTraining(env) {
  const { me, hud, group, camera, world, layout } = env;
  const F = layout.fire;
  const targets = layout.targets.map((t) => {
    const d = Math.round(Math.hypot(t.x - F.x, t.z - F.z));
    const [zh, en] = KIND[t.kind] || KIND.stand;
    return { ...t, dist: d, name: `${zh} ${en} ${d} m` };
  });
  const st = { shots: 0, hits: 0, hs: 0, kills: 0, knifeHits: 0, last: null, strafe: env.strafe || 'slow', endless: env.endless ?? true, resets: 0 };

  // ---- ground marks: the firing line, a bullseye under every target spot, the strafe lanes (one merged mesh)
  const _c = new THREE.Color();
  const parts = [];
  const flat = (geo, color, x, z, yaw = 0, lift = 0.014) => {
    const g = geo.index ? geo.toNonIndexed() : geo; g.rotateX(-Math.PI / 2); g.rotateY(yaw); g.translate(x, world.groundAt(x, z, 5) + lift, z);
    _c.set(color); const n = g.attributes.position.count, c = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { c[i * 3] = _c.r; c[i * 3 + 1] = _c.g; c[i * 3 + 2] = _c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.deleteAttribute('uv');
    parts.push(g);
  };
  const strip = (a, b, w, color, lift) => { const L = Math.hypot(b.x - a.x, b.z - a.z); flat(new THREE.PlaneGeometry(w, L), color, (a.x + b.x) / 2, (a.z + b.z) / 2, Math.atan2(b.x - a.x, b.z - a.z), lift); };
  const bull = (x, z, r = 0.42) => { flat(new THREE.RingGeometry(r * 0.7, r, 20), '#e8413c', x, z); flat(new THREE.CircleGeometry(r * 0.7, 20), '#f4efe2', x, z, 0, 0.012); flat(new THREE.CircleGeometry(r * 0.25, 12), '#e8413c', x, z, 0, 0.016); };
  strip(layout.line[0], layout.line[1], 0.16, '#ffd23f', 0.014);
  for (const t of targets) {
    if (t.kind === 'strafe') { strip(t.a, t.b, 0.08, '#f4efe2', 0.012); bull(t.a.x, t.a.z, 0.26); bull(t.b.x, t.b.z, 0.26); }
    else if (t.kind === 'peek') bull(t.out.x, t.out.z, 0.32);
    else bull(t.x, t.z);
  }
  const markGeo = parts.length ? mergeFlat(parts) : null;
  const markMat = new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); markMat.name = 'sniper-train-marks';
  const marks = new THREE.Mesh(markGeo, markMat); marks.name = 'sniper-train-marks'; marks.receiveShadow = true;
  group.add(marks);

  // ---- DOM: styles, distance labels (first child of the HUD root: under the scope mask), the panel, a help line
  const style = document.createElement('style'); style.id = 'sn-train-style'; style.textContent = CSS; document.head.appendChild(style);
  const labels = document.createElement('div'); labels.className = 'tr-labels';
  hud.root.insertBefore(labels, hud.root.firstChild);
  const labEls = new Map();
  for (const t of targets) {
    const e = document.createElement('div'); e.className = 'tr-lab';
    e.innerHTML = `<span>${t.dist} m</span>${TAG[t.kind] ? `<small>${TAG[t.kind]}</small>` : ''}`;
    labels.appendChild(e); labEls.set(t.id, { el: e, num: e.firstChild, txt: `${t.dist} m`, shown: false });
  }
  const panel = document.createElement('div'); panel.className = 'tr-panel';
  hud.root.appendChild(panel);
  for (const ev of ['mousedown', 'click', 'wheel', 'pointerdown']) panel.addEventListener(ev, (e) => e.stopPropagation()); // no shot, no click-to-play
  const helpLine = document.createElement('span'); helpLine.className = 'tr-help';
  helpLine.innerHTML = '<br><b>训练场 Training range</b>: <kbd>Backspace</kbd> 重置 reset · 你不会死亡 you cannot die · 靶子 1.5 秒后复位 targets stand up after 1.5 s';
  hud.root.querySelector('.help')?.appendChild(helpLine);

  function drawPanel() {
    const acc = st.shots ? Math.round((100 * st.hits) / st.shots) : 0;
    const L = st.last;
    const last = L ? `<b>${L.part}</b> · ${L.dmg} 伤害 dmg · ${L.dist.toFixed(1)} m${L.tags ? ' · ' + L.tags : ''}<br><span style="opacity:.75">${L.name}</span>` : '<span style="opacity:.6">还没有命中 no hit yet</span>';
    panel.innerHTML = `<h4>🎯 训练场 Training range</h4>
      <div style="opacity:.8">上次命中 Last hit</div><div class="last">${last}</div>
      <div class="st">射击 Shots <b>${st.shots}</b> · 命中 Hits <b>${st.hits}</b> · 爆头 HS <b>${st.hs}</b></div>
      <div class="st">命中率 Accuracy <b>${acc}%</b> · 击杀 Kills <b>${st.kills}</b>${st.knifeHits ? ` · 刀 knife <b>${st.knifeHits}</b>` : ''}</div>
      <div class="btns">
        <button class="red" data-a="reset" title="Backspace">重置 Reset ⌫</button>
        <button class="${st.endless ? 'on' : ''}" data-a="ammo">无限子弹 Endless ammo: ${st.endless ? '开 on' : '关 off'}</button>
        <button class="${st.strafe === 'fast' ? 'on' : ''}" data-a="strafe">横移速度 Strafe: ${st.strafe === 'fast' ? '快 fast' : '慢 slow'}</button>
        <button data-a="lobby">大厅 Lobby</button><button data-a="leave">退出 Leave</button>
      </div>
      <div class="note"><kbd>F7</kbd> 枪声 shot sound · <kbd>Backspace</kbd> 重置 reset · <kbd>Esc</kbd> 鼠标 mouse (点按钮 to click)</div>`;
    for (const b of panel.querySelectorAll('button')) b.onclick = (e) => { e.stopPropagation(); b.blur?.(); action(b.dataset.a); };
  }
  function applyAmmo() {
    me.magMax = st.endless ? 0 : SNIPER.mag; me.mag = me.magMax; me.wantReload = false; // magMax 0 = no magazine (∞)
  }
  function action(a) {
    if (a === 'ammo') { st.endless = !st.endless; applyAmmo(); drawPanel(); }
    else if (a === 'strafe') { st.strafe = st.strafe === 'fast' ? 'slow' : 'fast'; drawPanel(); }
    else env.onAction?.(a);
  }
  applyAmmo();
  drawPanel();

  const _p = new THREE.Vector3(), _f = new THREE.Vector3();
  const api = {
    targets, fire: F,
    get strafeMul() { return STRAFE_MUL[st.strafe] ?? STRAFE_MUL.slow; },
    get endless() { return st.endless; },
    /** the local player fired a rifle round ('shot' event) */
    shot() { st.shots++; drawPanel(); },
    /** a 'hit' event: count it if it is the local player's */
    hit(ev, att, vic) {
      if (att !== me || !vic?.dummy) return;
      const knife = ev.w === 'knife';
      if (knife) st.knifeHits++; else { st.hits++; if (ev.hs) st.hs++; }
      if (ev.kill) st.kills++;
      const tags = [ev.hs && '爆头 headshot', ev.bs && '背刺 backstab', knife && '🔪 刀 knife', ev.kill && '击杀 kill'].filter(Boolean).join(' · ');
      st.last = { part: PART_ZH[ev.part] || ev.part, dmg: ev.dmg, dist: Math.hypot(vic.pos.x - me.pos.x, vic.pos.z - me.pos.z), tags, name: vic.name, hs: !!ev.hs, kill: !!ev.kill };
      drawPanel();
    },
    /** input edges while the range is on: true when consumed */
    edge(e) { if (e === 'train-reset') { env.onAction?.('reset'); return true; } return false; },
    /** zero the stats (index.js puts everyone back on their spot) */
    reset() { st.shots = st.hits = st.hs = st.kills = st.knifeHits = 0; st.last = null; st.resets++; drawPanel(); },
    action,
    /** per frame: the distance labels over the targets (live horizontal distance from the player). Labels that would
     *  overlap on screen are stacked: the nearer target keeps its spot, a farther one moves up above it. */
    render() {
      camera.updateMatrixWorld();
      camera.getWorldDirection(_f);
      const W = window.innerWidth, Hh = window.innerHeight, vis = [];
      for (const a of env.actors()) {
        if (!a.dummy) continue;
        const L = labEls.get(a.dummy.id); if (!L) continue;
        let show = a.alive && hud.root.style.display !== 'none';
        if (show) {
          const c = a.char.root.position;
          _p.set(c.x, c.y + 2.3 - 0.45 * a.crouch, c.z);
          const ahead = (_p.x - camera.position.x) * _f.x + (_p.y - camera.position.y) * _f.y + (_p.z - camera.position.z) * _f.z;
          _p.project(camera);
          show = ahead > 0.3 && Math.abs(_p.x) < 1.15 && Math.abs(_p.y) < 1.15;
          if (show) {
            const d = Math.hypot(a.pos.x - me.pos.x, a.pos.z - me.pos.z), txt = `${Math.round(d)} m`;
            if (txt !== L.txt) { L.txt = txt; L.num.textContent = txt; L.w = 0; }
            L.x = ((_p.x + 1) / 2) * W; L.y = ((1 - _p.y) / 2) * Hh; L.d = d;
            vis.push(L);
          }
        }
        if (show !== L.shown) { L.shown = show; L.el.style.display = show ? 'block' : 'none'; }
      }
      // sizes: measured when a label first shows or its text changes (one layout read for all of them)
      for (const L of vis) if (!L.w) { L.w = L.el.offsetWidth || 1; L.h = L.el.offsetHeight || 1; }
      vis.sort((p, q) => p.d - q.d);
      const placed = [];
      for (const L of vis) {
        const x0 = L.x - L.w / 2 - 2, x1 = L.x + L.w / 2 + 2;
        let y = L.y;
        for (let k = 0; k < vis.length; k++) { // move up above whatever it overlaps, until it is free
          const o = placed.find((r) => x0 < r.x1 && x1 > r.x0 && y - L.h - 2 < r.y1 && y > r.y0);
          if (!o) break;
          y = o.y0 - 1;
        }
        placed.push({ x0, x1, y0: y - L.h - 2, y1: y });
        L.sy = y;
        L.el.style.transform = `translate(${L.x}px, ${y}px) translate(-50%, -100%)`;
      }
    },
    state() {
      return {
        ...st, last: st.last ? { ...st.last, dist: +st.last.dist.toFixed(2) } : null, accuracy: st.shots ? +(st.hits / st.shots).toFixed(3) : 0, strafeMul: api.strafeMul,
        labels: [...labEls.entries()].map(([id, L]) => ({ id, shown: L.shown, text: L.txt, ...(L.shown ? { x: Math.round(L.x), y: Math.round(L.sy), w: L.w, h: L.h } : {}) })),
        targets: targets.map((t) => ({ id: t.id, kind: t.kind, dist: t.dist, name: t.name })),
      };
    },
    dispose() {
      group.remove(marks); markGeo?.dispose(); markMat.dispose();
      labels.remove(); panel.remove(); helpLine.remove(); style.remove();
      me.magMax = SNIPER.mag; me.mag = me.magMax; me.wantReload = false;
    },
  };
  return api;
}

// merge flat parts (position / normal / color) into one geometry without the examples' BufferGeometryUtils
function mergeFlat(list) {
  let n = 0; for (const g of list) n += g.attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3);
  let o = 0;
  for (const g of list) {
    pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); col.set(g.attributes.color.array, o * 3);
    o += g.attributes.position.count; g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return out;
}
