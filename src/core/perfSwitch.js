// URL switches of the render-pipeline perf pass (warm-up, shadow policy, presets). ?perfpass=0 turns off everything
// the perf pass added (the game then renders exactly as before it); each feature also has its own ?<name>=0.
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();

/** false with ?perfpass=0 */
export const PERFPASS = Q.get('perfpass') !== '0';
/** feature switch: on unless ?perfpass=0 or ?<name>=0 */
export const perfOn = (name) => PERFPASS && Q.get(name) !== '0';
/** numeric option ?<name>=<n> (default d) */
export const perfNum = (name, d) => { const v = Q.get(name); return v !== null && v !== '' && Number.isFinite(+v) ? +v : d; };
