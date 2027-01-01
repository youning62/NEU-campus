// 狙击对局 Sniper Duel — 皮肤 Skins: sound layers. They play ON TOP of the chosen shot / knife styles (never instead),
// through the knife audio engine (knives/knife-audio-engine.js: voice kit, voice limit, room) under the key 'SKIN'.
// Generic tier sounds live here; a theme registers its own in theme.registerAudio(engine, key) as '<id>:<name>'.
// Only the local player's weapon plays them (non-positional), and the levels stay under the shot / knife foley.
import { THEMES } from './registry.js';

export const SKIN_AUDIO_KEY = 'SKIN';

export function registerSkinAudio(engine) {
  if (!engine?.register) return false;
  const K = SKIN_AUDIO_KEY;
  // B tier equip: a soft, rising glass shimmer
  engine.register(K, 'shimmer', (v) => {
    for (const [i, f] of [[0, 1760], [1, 2217.5], [2, 2637]]) v.tone(0.03 + i * 0.05, 0.55, { f, gain: 0.018, attack: 0.06 });
    v.noise(0, 0.45, { type: 'bandpass', f: 4000, f1: 9000, q: 2, gain: 0.025, attack: 0.15, curve: 'lin' });
  }, { gain: 0.8 });
  // generic A tier (placeholders until a theme brings its own)
  engine.register(K, 'A:draw', (v) => {
    v.tone(0, 0.5, { f: 880, f1: 1760, gain: 0.03, attack: 0.05 });
    v.bank(0.15, { fs: [2637, 3520, 5274], q: 35, gain: 0.035, decay: 0.55 });
  });
  engine.register(K, 'A:swing', (v) => { v.noise(0, 0.18, { type: 'bandpass', f: 2200, f1: 5200, q: 1.5, gain: 0.045, attack: 0.03 }); }, { gain: 0.8 });
  engine.register(K, 'A:shot', (v) => { v.bank(0.01, { fs: [2200, 3300, 4950], q: 28, gain: 0.03, decay: 0.55 }); }, { gain: 0.8 });
  engine.register(K, 'A:burst', (v) => { v.noise(0, 0.2, { type: 'highpass', f: 2500, gain: 0.08 }); v.bank(0, { fs: [1975.5, 2960, 3951], q: 30, gain: 0.05, decay: 0.6 }); });
  engine.register(K, 'A:kill', (v, p) => {
    const n = Math.max(1, Math.min(5, p.streak | 0)), up = 2 ** ((2 * (n - 1)) / 12);
    v.tone(0, 0.7, { f: 1046.5 * up, gain: 0.045, attack: 0.004 }); v.tone(0.06, 0.7, { f: 1568 * up, gain: 0.035, attack: 0.004 });
    if (n >= 3) v.tone(0.12, 0.7, { f: 2093 * up, gain: 0.03, attack: 0.004 });
    if (n >= 5) v.tone(0, 0.3, { f: 90, f1: 45, gain: 0.1 });
  }, { gain: 0.9 });
  for (const t of THEMES) { try { t.registerAudio?.(engine, K); } catch (e) { console.error('[skins] audio', t.id, e); } }
  return true;
}
