// campusSouth materials: procedural facade styles + shared trim materials.
import * as THREE from 'three';
import { canvasTexture, rng } from '../../core/util.js';

const B = 128; // px per bay / floor in a 512 tile (4x4)

function glassFill(g, x, y, w, h, R, c0 = '#33495a', c1 = '#9db4c2') {
  const gr = g.createLinearGradient(x, y + h, x + w * 0.5, y);
  gr.addColorStop(0, c0); gr.addColorStop(1, c1);
  g.fillStyle = gr; g.fillRect(x, y, w, h);
}

// custom drawers ----------------------------------------------------------
function curtainDraw({ c0, c1, mull = '#c9ced2', spandrel = '#46525b', spH = 0.2, vdiv = 2, hdiv = 1, interior = 0.25, mw = 3 }) {
  return (g, T, R, lit) => {
    for (let fl = 0; fl < 4; fl++) {
      const fy = T - (fl + 1) * B;
      for (let bay = 0; bay < 4; bay++) {
        const bx = bay * B;
        for (let k = 0; k < vdiv; k++) {
          const x = bx + (k * B) / vdiv, w = B / vdiv;
          const c = new THREE.Color(c0).multiplyScalar(0.85 + R() * 0.3);
          glassFill(g, x, fy, w, B * (1 - spH), R, '#' + c.getHexString(), c1);
          if (R() < interior) { g.fillStyle = `rgba(230,220,200,${0.25 + R() * 0.3})`; g.fillRect(x, fy + B * (1 - spH) * (0.3 + R() * 0.4), w, B * 0.25); }
          lit.push([x, fy, w, B * (1 - spH)]);
        }
      }
      g.fillStyle = spandrel; g.fillRect(0, fy + B * (1 - spH), T, B * spH);
      g.fillStyle = mull;
      g.fillRect(0, fy + B * (1 - spH) - mw / 2, T, mw); // sill mullion
      g.fillRect(0, fy, T, mw * 0.8);
      for (let k = 1; k < hdiv; k++) g.fillRect(0, fy + (B * (1 - spH) * k) / hdiv, T, mw * 0.7);
      for (let x = 0; x <= T; x += B / vdiv) g.fillRect(x - mw / 2, fy, mw, B);
    }
  };
}

function atriumDraw(g, T, R, lit) {
  // tall clear glass, interior slabs & warm wood soffits visible
  for (let fl = 0; fl < 4; fl++) {
    const fy = T - (fl + 1) * B;
    const gr = g.createLinearGradient(0, fy + B, 0, fy);
    gr.addColorStop(0, '#5f7680'); gr.addColorStop(0.6, '#8aa3ae'); gr.addColorStop(1, '#b7cad2');
    g.fillStyle = gr; g.fillRect(0, fy, T, B);
    // interior: wood soffit band + slab edge
    g.fillStyle = 'rgba(176,120,70,0.55)'; g.fillRect(0, fy, T, B * 0.1);
    g.fillStyle = 'rgba(235,235,230,0.65)'; g.fillRect(0, fy + B * 0.1, T, B * 0.05);
    for (let i = 0; i < 6; i++) { g.fillStyle = `rgba(40,45,50,${0.15 + R() * 0.2})`; g.fillRect(R() * T, fy + B * 0.55, 6 + R() * 18, B * 0.4); }
    lit.push([0, fy, T, B]);
  }
  g.fillStyle = '#e8ecee';
  for (let x = 0; x <= T; x += B / 2) g.fillRect(x - 2, 0, 4, T);
  for (let y = 0; y <= T; y += B / 2) g.fillRect(0, y - 1.5, T, 3);
}

function garageDraw(pier, spandrel, opening = '#1d1f22', { brick = true } = {}) {
  return (g, T, R, lit) => {
    g.fillStyle = spandrel; g.fillRect(0, 0, T, T);
    for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(0,0,0,${R() * 0.06})`; g.fillRect(R() * T, R() * T, 3 + R() * 20, 2 + R() * 6); }
    for (let fl = 0; fl < 4; fl++) {
      const fy = T - (fl + 1) * B;
      const oy = fy + B * 0.08, oh = B * 0.52;
      const gr = g.createLinearGradient(0, oy, 0, oy + oh);
      gr.addColorStop(0, '#0f1012'); gr.addColorStop(1, opening);
      g.fillStyle = gr; g.fillRect(0, oy, T, oh);
      // cars hint
      for (let c = 0; c < 6; c++) {
        if (R() < 0.4) continue;
        const cx = R() * T; const col = ['#7a1e1e', '#2a3c5a', '#c9c9c9', '#3d3d3d', '#e6e6e6', '#5a5f66'][(R() * 6) | 0];
        g.fillStyle = col; g.fillRect(cx, oy + oh - 26, 50, 18); g.fillRect(cx + 8, oy + oh - 36, 32, 12);
      }
      // ceiling light
      lit.push([0, oy, T, oh * 0.25]);
      // cable rail / guard
      g.fillStyle = 'rgba(160,160,160,0.6)';
      for (let k = 1; k < 4; k++) g.fillRect(0, oy + oh * (0.55 + k * 0.1), T, 1);
      // spandrel edge shadow
      g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, oy + oh, T, 3);
    }
    // piers
    for (let bay = 0; bay <= 4; bay++) {
      const x = bay * B - 10;
      if (brick) {
        const R2 = rng(bay + 5);
        const c = new THREE.Color(pier);
        for (let y = 0; y < T; y += 3) for (let xx = x - ((y / 3) % 2) * 4; xx < x + 20; xx += 8) {
          g.fillStyle = '#' + c.clone().multiplyScalar(0.85 + R2() * 0.3).getHexString();
          g.fillRect(Math.max(x, xx), y, Math.min(7.3, x + 20 - xx), 2.4);
        }
      } else { g.fillStyle = pier; g.fillRect(x, 0, 20, T); }
    }
  };
}

function storefrontDraw({ frame = '#2d3033', interior = '#c8b89a', bulk = '#3a3d40' } = {}) {
  return (g, T, R, lit) => {
    for (let fl = 0; fl < 4; fl++) {
      const fy = T - (fl + 1) * B;
      // glass with interior
      const gr = g.createLinearGradient(0, fy + B, 0, fy);
      gr.addColorStop(0, '#3c464c'); gr.addColorStop(0.5, '#55636b'); gr.addColorStop(1, '#8ea2ad');
      g.fillStyle = gr; g.fillRect(0, fy, T, B);
      for (let i = 0; i < 10; i++) { g.fillStyle = `rgba(${200 + R() * 50 | 0},${180 + R() * 50 | 0},${140 + R() * 60 | 0},${0.2 + R() * 0.3})`; g.fillRect(R() * T, fy + B * (0.35 + R() * 0.3), 10 + R() * 40, B * 0.3); }
      lit.push([0, fy + B * 0.22, T, B * 0.68]);
      g.fillStyle = bulk; g.fillRect(0, fy + B * 0.9, T, B * 0.1);
      g.fillStyle = frame;
      g.fillRect(0, fy + B * 0.22, T, 4); // transom
      g.fillRect(0, fy, T, 5);
      for (let x = 0; x <= T; x += B / 2) g.fillRect(x - 2.5, fy, 5, B);
    }
  };
}

function lightviewDraw(g, T, R, lit) {
  // charcoal grid with terracotta & light panels, irregular window widths
  g.fillStyle = '#3c3f43'; g.fillRect(0, 0, T, T);
  const pal = ['#b4583c', '#c8c4ba', '#3c3f43', '#8e4a34'];
  for (let fl = 0; fl < 4; fl++) {
    const fy = T - (fl + 1) * B;
    let x = 0;
    while (x < T) {
      const w = [B / 2, B, B * 0.75][(R() * 3) | 0];
      const ww = Math.min(w, T - x);
      g.fillStyle = pal[(R() * pal.length) | 0]; g.fillRect(x, fy, ww, B);
      const wx = x + ww * 0.12, wy = fy + B * 0.18, wW = ww * 0.76, wH = B * 0.62;
      g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillRect(wx - 1, wy - 1, wW + 2, wH + 2);
      glassFill(g, wx, wy, wW, wH, R, '#2d3b45', '#8aa1b0');
      g.fillStyle = '#2a2c2e'; g.fillRect(wx + wW / 2 - 1, wy, 2, wH);
      lit.push([wx, wy, wW, wH]);
      x += ww;
    }
    g.fillStyle = '#2c2e31'; g.fillRect(0, fy + B - 4, T, 4);
  }
}

function isecLabDraw(g, T, R, lit) {
  // light metal panel w/ tall slot windows of varying placement (fins added as geometry)
  g.fillStyle = '#d4d8d9'; g.fillRect(0, 0, T, T);
  for (let fl = 0; fl < 4; fl++) {
    const fy = T - (fl + 1) * B;
    for (let k = 0; k < 8; k++) {
      const x = k * (B / 2);
      if (R() < 0.75) {
        const wx = x + 6, ww = B / 2 - 12;
        glassFill(g, wx, fy + 10, ww, B * 0.78, R, '#304350', '#90a8b6');
        lit.push([wx, fy + 10, ww, B * 0.78]);
        g.fillStyle = '#9aa3a8'; g.fillRect(wx, fy + 10 + B * 0.55, ww, 2);
      }
    }
    g.fillStyle = '#b9bec1'; g.fillRect(0, fy + B - 8, T, 8);
  }
  g.strokeStyle = 'rgba(0,0,0,0.12)';
  for (let x = 0; x <= T; x += B / 2) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, T); g.stroke(); }
}

function expDraw(g, T, R, lit) {
  // EXP: high-performance glass, white horizontal spandrel band, fritted vertical strips
  for (let fl = 0; fl < 4; fl++) {
    const fy = T - (fl + 1) * B;
    for (let k = 0; k < 8; k++) {
      const x = k * (B / 2);
      glassFill(g, x, fy, B / 2, B * 0.8, R, ['#2e4452', '#3b5361', '#284050'][(R() * 3) | 0], '#a9c0cc');
      if (R() < 0.3) { g.fillStyle = 'rgba(240,240,235,0.35)'; g.fillRect(x, fy + B * 0.45, B / 2, B * 0.35); }
      lit.push([x, fy, B / 2, B * 0.8]);
    }
    g.fillStyle = '#e9ecec'; g.fillRect(0, fy + B * 0.8, T, B * 0.2);
    g.fillStyle = 'rgba(0,0,0,0.15)'; g.fillRect(0, fy + B * 0.8, T, 2);
    g.fillStyle = '#d8dcdd'; for (let x = 0; x <= T; x += B / 2) g.fillRect(x - 2, fy, 4, B * 0.8);
  }
}

function gymGlassDraw(g, T, R, lit) {
  for (let fl = 0; fl < 4; fl++) {
    const fy = T - (fl + 1) * B;
    const gr = g.createLinearGradient(0, fy + B, 0, fy);
    gr.addColorStop(0, '#41545e'); gr.addColorStop(1, '#a3bac6');
    g.fillStyle = gr; g.fillRect(0, fy, T, B);
    // gym equipment silhouettes + ceiling lights
    for (let i = 0; i < 8; i++) { g.fillStyle = 'rgba(25,28,30,0.5)'; g.fillRect(R() * T, fy + B * 0.7, 14 + R() * 12, B * 0.25); }
    g.fillStyle = 'rgba(255,255,240,0.35)'; for (let i = 0; i < 8; i++) g.fillRect(i * 64 + 10, fy + 8, 40, 4);
    lit.push([0, fy, T, B]);
    g.fillStyle = '#5a6066'; g.fillRect(0, fy + B - 10, T, 10);
  }
  g.fillStyle = '#6a7177'; for (let x = 0; x <= T; x += B / 2) g.fillRect(x - 2, 0, 4, T);
}

// ------------------------------------------------------------------------
export function defineMaterials(kit) {
  const F = (key, style, seed, o) => kit.defFacade(key, style, seed, o);
  const limestone = '#d3cab7', castStone = '#d9cfbd';

  // West Village: orange-red "Northeastern" brick + cast stone; precast upper floors; big glazed corner bays
  F('wvBrick', { bay: 2.9, floor: 3.05, wallType: 'brick', wall: '#9c4a36', brickVar: 0.12, win: [0.2, 0.8, 0.2, 0.8], cols: 2, frame: '#e7e2d6', sill: { c: castStone, h: 5 }, lintel: { c: castStone, h: 6 }, shade: 0.45 }, 11);
  F('wvBrick2', { bay: 2.9, floor: 3.05, wallType: 'brick', wall: '#84402f', brickVar: 0.1, win: [0.18, 0.82, 0.2, 0.8], cols: 2, frame: '#e7e2d6', sill: { c: castStone, h: 5 }, lintel: { c: castStone, h: 6 }, shade: 0.45 }, 12);
  F('wvPrecast', { bay: 3.2, floor: 3.05, wallType: 'smooth', wall: '#d5cab5', wallNoise: 0.03, win: [0.12, 0.88, 0.18, 0.85], cols: 3, frame: '#5b5f62', frameW: 3, band: { y: 0.0, h: 6, c: '#c4b8a1' }, shade: 0.4, panelLines: 'rgba(0,0,0,0.06)' }, 13);
  // classic NEU brick w/ limestone trim (Knowles, Stearns, Cargill, Lake, Meserve, 407 Huntington)
  F('neuBrick', { bay: 2.8, floor: 3.6, wallType: 'brick', wall: '#8a3b2c', brickVar: 0.12, win: [0.22, 0.78, 0.18, 0.82], rows: 2, transom: 0.5, frame: '#ebe6dc', sill: { c: limestone, h: 6, ext: 4 }, lintel: { c: limestone, h: 9, ext: 5 }, shade: 0.4 }, 21);
  F('neuBrickTall', { bay: 3.2, floor: 4.2, wallType: 'brick', wall: '#7f3426', brickVar: 0.12, win: [0.25, 0.75, 0.12, 0.88], cols: 2, rows: 3, frame: '#ebe6dc', sill: { c: limestone, h: 7, ext: 4 }, lintel: { c: limestone, h: 10, ext: 5 }, shade: 0.2 }, 22);
  // 1960s–80s brick with dark aluminum strip windows (Ryder, Dockser, Kariotis, Nightingale, Holmes)
  F('brickStrip', { bay: 3.0, floor: 3.4, wallType: 'brick', wall: '#93503b', brickVar: 0.1, win: [0.0, 1.0, 0.3, 0.78], cols: 3, frame: '#34373a', frameW: 3, band: { y: 0.0, h: 10, c: '#c7bba6' }, shade: 0.45 }, 31);
  F('brickPunch', { bay: 2.6, floor: 3.2, wallType: 'brick', wall: '#7c3a2b', brickVar: 0.13, win: [0.25, 0.75, 0.25, 0.8], cols: 1, rows: 2, transom: 0.35, frame: '#3a3b3c', frameW: 3, sill: { c: '#bdb3a2', h: 5 }, shade: 0.5 }, 32);
  F('brickBrown', { bay: 2.7, floor: 2.95, wallType: 'brick', wall: '#6d3427', brickVar: 0.1, win: [0.2, 0.8, 0.25, 0.78], cols: 2, frame: '#c9c4ba', sill: { c: '#a99d8a', h: 5 }, shade: 0.5 }, 33);
  F('brickShillman', { bay: 3.0, floor: 3.9, wallType: 'brick', wall: '#9a4433', brickVar: 0.12, win: [0.16, 0.84, 0.2, 0.84], cols: 3, rows: 2, transom: 0.7, frame: '#3d4044', frameW: 3, sill: { c: castStone, h: 7 }, band: { y: 0.0, h: 12, c: castStone }, shade: 0.35 }, 34);
  // precast & glass (Behrakis, IV)
  F('precastBeige', { bay: 3.0, floor: 3.9, wallType: 'smooth', wall: '#cbbda4', wallNoise: 0.03, win: [0.14, 0.86, 0.22, 0.86], cols: 2, frame: '#4a4f53', frameW: 3, band: { y: 0, h: 8, c: '#b9aa90' }, panelLines: 'rgba(0,0,0,0.07)', shade: 0.3 }, 41);
  F('ivPrecast', { bay: 3.0, floor: 2.95, wallType: 'smooth', wall: '#e0d8c6', wallNoise: 0.025, win: [0.1, 0.9, 0.18, 0.82], cols: 2, frame: '#7b8288', frameW: 3, glass: ['#29443f', '#86a8a2'], band: { y: 0, h: 7, c: '#cfc5b0' }, shade: 0.4 }, 42);
  F('ivBrick', { bay: 3.0, floor: 2.95, wallType: 'brick', wall: '#8e4532', win: [0.15, 0.85, 0.2, 0.8], cols: 2, frame: '#d9d4c8', sill: { c: castStone, h: 5 }, shade: 0.4 }, 43);
  // curtain walls
  F('glassBlue', { bay: 3.0, floor: 4.0, draw: curtainDraw({ c0: '#2f4655', c1: '#9ab3c1', spandrel: '#3a4a55', spH: 0.22, vdiv: 2 }) }, 51, { metalness: 0.3, nightGain: 0.9 });
  F('glassGreen', { bay: 3.0, floor: 2.95, draw: curtainDraw({ c0: '#2c4744', c1: '#8fb2ac', spandrel: '#35504d', mull: '#b8c0c0', spH: 0.18, vdiv: 2 }) }, 52, { metalness: 0.3, nightGain: 0.9 });
  F('glassAtrium', { bay: 3.0, floor: 4.6, draw: atriumDraw }, 53, { metalness: 0.2, nightGain: 1.2 });
  F('glassEXP', { bay: 3.0, floor: 4.3, draw: expDraw }, 54, { metalness: 0.25, nightGain: 1.0 });
  F('isecLab', { bay: 3.0, floor: 4.6, draw: isecLabDraw }, 55, { metalness: 0.15 });
  F('gymGlass', { bay: 3.0, floor: 5.0, draw: gymGlassDraw }, 56, { metalness: 0.2, nightGain: 1.3 });
  F('glassDark', { bay: 2.4, floor: 3.4, draw: curtainDraw({ c0: '#1f2a33', c1: '#5d7586', spandrel: '#22292f', mull: '#2a2f33', spH: 0.25, vdiv: 2 }) }, 57, { metalness: 0.35, nightGain: 0.9 });
  // storefront / lobbies
  F('storefront', { bay: 3.0, floor: 4.5, draw: storefrontDraw({}) }, 61, { nightGain: 1.6 });
  F('lobbyWhite', { bay: 3.0, floor: 5.0, draw: storefrontDraw({ frame: '#dfe3e5', bulk: '#c9cdcf' }) }, 62, { nightGain: 1.6 });
  // garages
  F('garageBrick', { bay: 5.4, floor: 3.1, draw: garageDraw('#8b4232', '#b7b0a3') }, 71, { nightGain: 0.6 });
  F('garageTan', { bay: 5.4, floor: 3.1, draw: garageDraw('#a2654a', '#c2b9aa') }, 72, { nightGain: 0.6 });
  // metal panels
  F('metalPanel', { bay: 3.0, floor: 4.0, wallType: 'smooth', wall: '#9a9fa4', wallNoise: 0.02, win: [0.04, 0.96, 0.4, 0.7], cols: 4, frame: '#3a3d40', frameW: 3, panelLines: 'rgba(0,0,0,0.18)', shade: 0.2 }, 81, { metalness: 0.35 });
  F('lightview', { bay: 3.0, floor: 3.0, draw: lightviewDraw }, 82);
  F('davenport', { bay: 2.7, floor: 3.0, wallType: 'brick', wall: '#9d4b38', win: [0.22, 0.78, 0.22, 0.8], rows: 2, frame: '#f0ece2', sill: { c: '#e2d6bf', h: 5 }, lintel: { c: '#e2d6bf', h: 7 }, shade: 0.45 }, 83);
  F('davenportTan', { bay: 2.7, floor: 3.0, wallType: 'smooth', wall: '#d2b58d', wallNoise: 0.03, win: [0.22, 0.78, 0.22, 0.8], rows: 2, frame: '#f4f1ea', shade: 0.45 }, 84);
  F('officeBrick', { bay: 3.0, floor: 3.8, wallType: 'brick', wall: '#87412f', win: [0.12, 0.88, 0.25, 0.8], cols: 3, frame: '#2f3235', frameW: 3, band: { y: 0, h: 8, c: '#c8bea9' }, shade: 0.3 }, 85);

  // plain materials
  const M = (key, p, o) => kit.defMat(key, new THREE.MeshStandardMaterial(p), o);
  const roofTex = canvasTexture(256, 256, (g) => {
    g.fillStyle = '#8a8c8c'; g.fillRect(0, 0, 256, 256);
    const R = rng(5);
    for (let i = 0; i < 1500; i++) { const v = 110 + R() * 50 | 0; g.fillStyle = `rgb(${v},${v},${v - 4})`; g.fillRect(R() * 256, R() * 256, 2, 2); }
    g.fillStyle = 'rgba(0,0,0,0.12)'; for (let y = 0; y < 256; y += 64) g.fillRect(0, y, 256, 2);
  }, { repeat: [1 / 8, 1 / 8] });
  M('roof', { map: roofTex, roughness: 0.95, color: 0xd0d0d0 });
  M('roofWhite', { map: roofTex, roughness: 0.9, color: 0xf2f2ee });
  M('roofGreen', { color: 0x5f7a3c, roughness: 1 });
  M('mech', { color: 0xb3b6b6, roughness: 0.6, metalness: 0.3 });
  M('mechLight', { color: 0xd2d4d2, roughness: 0.5, metalness: 0.4 });
  const louverTex = canvasTexture(64, 64, (g) => { g.fillStyle = '#9ea2a2'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#5f6363'; for (let y = 0; y < 64; y += 8) g.fillRect(0, y, 64, 3); }, { repeat: [1, 1] });
  M('louver', { map: louverTex, roughness: 0.6, metalness: 0.4 });
  M('trimDark', { color: 0x3a3d40, roughness: 0.6, metalness: 0.4 });
  M('trimLight', { color: 0xddd5c4, roughness: 0.8 });
  M('limestone', { color: 0xcfc4ae, roughness: 0.85 });
  M('concrete', { color: 0xaaa69e, roughness: 0.9 });
  M('concreteLight', { color: 0xc9c5bb, roughness: 0.9 });
  M('finWhite', { color: 0xeef0ef, roughness: 0.45, metalness: 0.2 });
  M('finAlu', { color: 0xbfc4c7, roughness: 0.35, metalness: 0.7 });
  M('steelWhite', { color: 0xe9ebea, roughness: 0.5, metalness: 0.3 });
  M('steelDark', { color: 0x4a4f53, roughness: 0.5, metalness: 0.6 });
  M('neuRed', { color: 0xc8102e, roughness: 0.55 });
  M('brickPlain', { color: 0x8a3f2e, roughness: 0.9 });
  M('wood', { color: 0x9a6a3e, roughness: 0.7 });
  M('glassRail', { color: 0xbfd6dd, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide }, { cast: false });
  M('canopyGlass', { color: 0x9fb8c2, roughness: 0.1, metalness: 0.3, transparent: true, opacity: 0.55, depthWrite: false }, { cast: false });
  M('grass', { color: 0x5d7f3a, roughness: 1 }, { cast: false });
  M('hedge', { color: 0x3f5f2a, roughness: 1 });
  M('mulch', { color: 0x4a3426, roughness: 1 }, { cast: false });
  M('granite', { color: 0x9c9a95, roughness: 0.8 });
  M('paver', { color: 0xb9ada0, roughness: 0.9 }, { cast: false });
  M('doorGlass', { color: 0x5c7480, roughness: 0.1, metalness: 0.3 });
  M('bridgeDeck', { color: 0xb5b1a8, roughness: 0.85 });
  M('bridgeSteel', { color: 0xe6e8e6, roughness: 0.45, metalness: 0.35, side: THREE.DoubleSide });
  const meshTex = canvasTexture(64, 64, (g) => { g.clearRect(0, 0, 64, 64); g.fillStyle = '#d8dcdc'; for (let y = 0; y < 64; y += 8) for (let x = 0; x < 64; x += 8) { g.fillRect(x, y, 8, 1.5); g.fillRect(x, y, 1.5, 8); } }, { repeat: [1, 1] });
  meshTex.repeat.set(10, 10);
  M('meshScreen', { map: meshTex, alphaTest: 0.4, transparent: false, side: THREE.DoubleSide, roughness: 0.5, metalness: 0.5 }, { cast: true });
  M('rail', { color: 0x2f3236, roughness: 0.5, metalness: 0.6 });
  return kit.mats;
}
