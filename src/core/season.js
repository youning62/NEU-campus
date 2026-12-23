// Global season state (seasons agent, 2026-12-23). One of SEASONS; trees, shrubs and grass follow it (src/world/lib/seasonal.js,
// streetscape greenery, campusSouth landscape).
//   URL  ?season=spring|summer|autumn|winter   (also accepted: fall, 春 夏 秋 冬)
//   key  J (季节) cycles spring -> summer -> autumn -> winter in game (hud.js shows a toast)
//   code import { getSeason, setSeason, onSeason } from '../core/season.js'
//        onSeason((s, prev) => ...) is called on every change (not initially: read getSeason() once when you build).
// DEFAULT_SEASON is the season without a URL parameter: winter, because the owner's reference photos are December ones.
export const DEFAULT_SEASON = 'winter';
export const SEASONS = ['spring', 'summer', 'autumn', 'winter'];
export const SEASON_NAMES = { spring: '春 Spring', summer: '夏 Summer', autumn: '秋 Autumn', winter: '冬 Winter' };

const ALIAS = { fall: 'autumn', '春': 'spring', '夏': 'summer', '秋': 'autumn', '冬': 'winter' };
const fromUrl = () => {
  try {
    const v = new URLSearchParams(globalThis.location?.search || '').get('season');
    const s = v && (ALIAS[v.toLowerCase()] || v.toLowerCase());
    return SEASONS.includes(s) ? s : null;
  } catch { return null; }
};

let season = fromUrl() || DEFAULT_SEASON;
const subs = new Set();

export const getSeason = () => season;
/** subscribe to changes; returns an unsubscribe function */
export function onSeason(fn) { subs.add(fn); return () => subs.delete(fn); }
export function setSeason(s) {
  s = ALIAS[s] || s;
  if (!SEASONS.includes(s) || s === season) return season;
  const prev = season; season = s;
  for (const fn of [...subs]) { try { fn(s, prev); } catch (e) { console.error('[season] listener', e); } }
  globalThis.dispatchEvent?.(new CustomEvent('season', { detail: { season: s, prev } }));
  return season;
}
export const nextSeason = (dir = 1) => setSeason(SEASONS[(SEASONS.indexOf(season) + (dir < 0 ? 3 : 1)) % 4]);
