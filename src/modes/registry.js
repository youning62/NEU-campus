// Game-mode registry, shared by main.js (ctx.setMode, ?mode=<name>) and the HUD menu (M -> 模式 Mode buttons).
//   register(name, { label, title, enter(ctx), exit(ctx) })
// enter() dynamically imports the mode so nothing of it runs (or exists) while the mode is off; the mode sets
// ctx.mode = { name, update(dt), exit() } and owns the frame loop's player update until it exits. 'walk' = no mode.
export const MODES = {};
export function register(name, def) { MODES[name] = { name, exit: (ctx) => ctx.mode?.exit(), ...def }; return MODES[name]; }

register('kart', { label: '校园卡丁车', title: '校园卡丁车 Campus Kart', enter: async (ctx) => (await import('./kart/index.js')).enter(ctx) });
register('sniper', { label: '狙击对局', title: '狙击对局 Sniper Duel', enter: async (ctx) => (await import('./sniper/index.js')).enter(ctx) });
