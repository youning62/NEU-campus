// 狙击对局 Sniper Duel — serverless WebRTC peer-to-peer for 2-4 players (star topology through the host).
//
// Signalling is manual, so it works from file:// with no server of ours:
//   host  createOffer()           -> room code (one per guest; "再邀请一人" makes another)
//   guest acceptOffer(roomCode)    -> reply code
//   host  acceptAnswer(replyCode)  -> connected
// Codes are the complete SDP after ICE gathering (no trickle), deflate-compressed (CompressionStream) and base64url
// encoded, prefixed "SN1." ("SN0." = uncompressed fallback for browsers without CompressionStream).
// ICE: public STUN only, configurable with ?stun=stun:host:port[,stun:...] or ?stun=none (LAN / same machine).
// Default stun:stun.cloudflare.com:3478. No TURN is included, so some strict / symmetric NATs cannot connect.
// Two data channels per peer: 'u' unordered + no retransmits (snapshots, inputs) and 'r' reliable (events).
export const DEFAULT_STUN = ['stun:stun.cloudflare.com:3478'];

export function stunFromURL() {
  const q = new URLSearchParams(location.search);
  if (!q.has('stun')) return DEFAULT_STUN;
  const v = q.get('stun');
  if (v === 'none' || v === '') return [];
  return v.split(',').map((s) => s.trim()).filter((s) => /^stuns?:/.test(s) && !/google/i.test(s)); // never Google STUN
}

const b64u = (u8) => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const unb64u = (s) => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; const b = atob(s); const u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
async function pipe(u8, stream) { const r = new Blob([u8]).stream().pipeThrough(stream); return new Uint8Array(await new Response(r).arrayBuffer()); }
/** drop SDP lines a data-channel-only session never needs (shorter codes) */
function slim(sdp) { return sdp.split(/\r?\n/).filter((l) => l && !/^a=(extmap|rtcp-fb|ssrc|msid-semantic)/.test(l)).join('\r\n') + '\r\n'; }

export async function encodeCode(obj) {
  const json = new TextEncoder().encode(JSON.stringify(obj));
  if (typeof CompressionStream !== 'undefined') { try { return 'SN1.' + b64u(await pipe(json, new CompressionStream('deflate-raw'))); } catch { /* fall through */ } }
  return 'SN0.' + b64u(json);
}
export async function decodeCode(code) {
  code = String(code || '').trim().replace(/\s+/g, '');
  const [pre, body] = [code.slice(0, 4), code.slice(4)];
  if (pre === 'SN1.') return JSON.parse(new TextDecoder().decode(await pipe(unb64u(body), new DecompressionStream('deflate-raw'))));
  if (pre === 'SN0.') return JSON.parse(new TextDecoder().decode(unb64u(body)));
  throw new Error('不是有效的房间码 Not a valid code');
}

/** non-trickle ICE: wait for gathering to complete, or for `ms` once at least one candidate exists (a code without
 *  candidates can never connect; a busy page can take longer than `ms` to gather the first one). Hard cap 15 s. */
function waitIce(pc, ms) {
  return new Promise((res) => {
    const t0 = performance.now();
    const has = () => /\na=candidate:/.test(pc.localDescription?.sdp || '');
    const tick = () => {
      if (pc.iceGatheringState === 'complete' || (performance.now() - t0 >= ms && has()) || performance.now() - t0 > 15000) { pc.removeEventListener('icegatheringstatechange', tick); clearInterval(iv); res(); }
    };
    const iv = setInterval(tick, 100);
    pc.addEventListener('icegatheringstatechange', tick);
    tick();
  });
}
const noCandidates = (sdp) => !/\na=candidate:/.test(sdp);

/**
 * @param o { stun: [urls], onMessage(peerId, msg), onPeer(peerId, state), iceWait (ms) }
 */
export function createNet(o) {
  const iceServers = (o.stun || DEFAULT_STUN).length ? [{ urls: o.stun || DEFAULT_STUN }] : [];
  const peers = new Map(); // id -> { pc, u, r, state, pending }
  let role = null, nextId = 1, myId = null, sessionId = Math.random().toString(36).slice(2, 8);
  const stats = { sent: 0, recv: 0, bytesOut: 0, bytesIn: 0, byType: {} };
  function wire(id, ch) {
    const P = peers.get(id);
    P[ch.label] = ch;
    ch.onopen = () => { if (P.u?.readyState === 'open' && P.r?.readyState === 'open' && P.state !== 'open') { P.state = 'open'; o.onPeer?.(id, 'open'); } };
    if (ch.readyState === 'open') queueMicrotask(ch.onopen); // a channel handed over by ondatachannel may already be open
    ch.onclose = () => { if (P.state !== 'closed') { P.state = 'closed'; o.onPeer?.(id, 'closed'); } };
    ch.onmessage = (e) => { stats.recv++; stats.bytesIn += e.data.length; let m; try { m = JSON.parse(e.data); } catch { return; } stats.byType[m.t] = (stats.byType[m.t] || 0) + 1; o.onMessage?.(id, m); };
  }
  function mkPC(id) {
    const pc = new RTCPeerConnection({ iceServers });
    const P = { pc, u: null, r: null, state: 'new', id };
    peers.set(id, P);
    pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed' || pc.connectionState === 'closed') { P.state = 'closed'; o.onPeer?.(id, 'closed'); } };
    return P;
  }
  const api = {
    get role() { return role; }, get myId() { return myId; }, get peers() { return peers; }, stats, iceServers,
    openPeers: () => [...peers.values()].filter((p) => p.state === 'open').map((p) => p.id),
    /** host: a new room code for the next guest */
    async createOffer() {
      role = 'host'; myId = 'h';
      const id = 'g' + nextId++;
      const P = mkPC(id);
      wire(id, P.pc.createDataChannel('u', { ordered: false, maxRetransmits: 0 }));
      wire(id, P.pc.createDataChannel('r', { ordered: true }));
      await P.pc.setLocalDescription(await P.pc.createOffer());
      await waitIce(P.pc, o.iceWait ?? 3500);
      if (noCandidates(P.pc.localDescription.sdp)) throw new Error('没有可用的网络地址 No network candidates gathered');
      P.state = 'offered';
      return encodeCode({ v: 1, t: 'o', id, s: sessionId, sdp: slim(P.pc.localDescription.sdp) });
    },
    /** host: paste a guest's reply code */
    async acceptAnswer(code) {
      const a = await decodeCode(code);
      if (a.t !== 'a' || a.s !== sessionId) throw new Error('回复码不属于这个房间 Reply code is for another room');
      const P = peers.get(a.id); if (!P) throw new Error('未知玩家 Unknown guest ' + a.id);
      if (noCandidates(a.sdp)) throw new Error('回复码不完整 Reply code has no network candidates');
      await P.pc.setRemoteDescription({ type: 'answer', sdp: a.sdp });
      P.state = 'connecting';
      return a.id;
    },
    /** guest: paste the host's room code, get the reply code */
    async acceptOffer(code) {
      const of = await decodeCode(code);
      if (of.t !== 'o') throw new Error('这不是房间码 Not a room code');
      role = 'guest'; myId = of.id; sessionId = of.s;
      const P = mkPC('h');
      P.pc.ondatachannel = (e) => wire('h', e.channel);
      if (noCandidates(of.sdp)) throw new Error('房间码不完整 Room code has no network candidates');
      await P.pc.setRemoteDescription({ type: 'offer', sdp: of.sdp });
      await P.pc.setLocalDescription(await P.pc.createAnswer());
      await waitIce(P.pc, o.iceWait ?? 3500);
      if (noCandidates(P.pc.localDescription.sdp)) throw new Error('没有可用的网络地址 No network candidates gathered');
      P.state = 'connecting';
      return encodeCode({ v: 1, t: 'a', id: of.id, s: of.s, sdp: slim(P.pc.localDescription.sdp) });
    },
    /** send to one peer id or '*' (all open peers). reliable -> 'r' channel */
    send(to, msg, reliable = true) {
      const s = JSON.stringify(msg);
      for (const P of peers.values()) {
        if (to !== '*' && P.id !== to) continue;
        const ch = reliable ? P.r : P.u;
        if (ch && ch.readyState === 'open') { try { ch.send(s); stats.sent++; stats.bytesOut += s.length; } catch { /* buffer full: drop (unreliable) */ } }
      }
    },
    close() { o.onPeer = o.onMessage = null; for (const P of peers.values()) { try { P.u?.close(); P.r?.close(); P.pc.close(); } catch { /* closed */ } } peers.clear(); role = null; },
  };
  return api;
}
