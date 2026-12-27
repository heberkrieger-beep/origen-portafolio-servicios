// NetworkManager: una sola interfaz con dos caminos.
//  · directo  (WebRTC, celular a celular; PeerJS solo presenta a los jugadores)
//  · servidor (WebSocket propio, carpeta server/): para WiFi sin internet o redes móviles que bloquean lo directo
const ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', PRE = 'party-bash-1-', CFG = () => globalThis.PB_CONFIG || {};
export const newCode = () => Array.from(crypto.getRandomValues(new Uint32Array(6)), n => ABC[n % ABC.length]).join('');
export const cleanCode = s => (s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
const ERR = { 'peer-unavailable': 'No encontramos esa sala. Revisá el código y que el anfitrión siga ahí.', 'unavailable-id': 'ocupado', network: 'No pudimos llegar al servicio de salas. Revisá tu conexión.', 'server-error': 'El servicio de salas no responde. Probá en un minuto.', 'browser-incompatible': 'Este navegador no permite conexión directa.', nosala: 'No encontramos esa sala. Revisá el código y que el anfitrión siga ahí.', llena: 'La sala está llena.' };
export class NetworkManager {
  constructor() { this.links = new Map(); this.role = null; }
  // manejadores: onjoin(id) onleave(id) onmsg(id,msg) onclose(motivo)
  relay() { const r = CFG().relay; return r ? r.replace(/^http/, 'ws') : null; }
  async host() {
    this.role = 'host'; for (let k = 0; k < 4; k++) { const code = newCode(); try { await (this.relay() ? this.ws({ r: 'host', code }) : this.peerHost(code)); this.code = code; this.watch(); return code; } catch (e) { if (e.message !== 'ocupado') throw e; } } throw new Error('No se pudo crear la sala.');
  }
  async join(code) { this.role = 'client'; this.code = code; await (this.relay() ? this.ws({ r: 'join', code }) : this.peerJoin(code)); this.away = false; this.watch(); }
  async peer(id) {
    const { Peer } = await import('../vendor/peerjs.js'); return new Promise((ok, no) => { const o = { debug: 0, ...(CFG().peer || {}) }, p = this.pr = id ? new Peer(id, o) : new Peer(o), t = setTimeout(() => { p.destroy(); no(new Error(ERR.network)); }, 12000); p.on('open', () => { clearTimeout(t); ok(p); }); p.on('error', e => { clearTimeout(t); if (e.type === 'peer-unavailable') this.fail?.(new Error(ERR[e.type])); no(new Error(ERR[e.type] || ERR.network)); }); p.on('disconnected', () => { if (this.role && !p.destroyed) setTimeout(() => { try { p.reconnect(); } catch {} }, 1500); }); });
  }
  async peerHost(code) { const p = await this.peer(PRE + code); let n = 1; p.on('connection', c => { const id = n++; c.on('open', () => { this.links.set(id, { send: s => c.send(s), close: () => c.close(), buf: () => c.dataChannel?.bufferedAmount || 0 }); this.onjoin?.(id); }); this.wire(c, id); }); }
  wire(c, id) { const bye = () => { if (this.links.delete(id)) id ? this.onleave?.(id) : this.onclose?.(); }; c.on('data', d => this.got(id, d)); c.on('close', bye); c.on('error', bye); c.on('iceStateChanged', s => { if (s === 'failed' || s === 'closed') bye(); }); }
  async peerJoin(code) { const p = await this.peer(); await new Promise((ok, no) => { this.fail = no; const t = setTimeout(() => no(new Error('No se pudo conectar directo con el anfitrión. Si están con datos móviles, prueben los dos en la misma WiFi.')), 14000), c = p.connect(PRE + code, { reliable: true, serialization: 'raw' }); c.on('open', () => { clearTimeout(t); this.links.set(0, { send: s => c.send(s), close: () => c.close(), buf: () => 0 }); ok(); }); this.wire(c, 0); }); }
  ws(hello) {
    return new Promise((ok, no) => { const w = new WebSocket(this.relay()), t = setTimeout(() => { w.close(); no(new Error(ERR['server-error'])); }, 45000); let up = false; w.onopen = () => w.send(JSON.stringify(hello)); w.onerror = () => { clearTimeout(t); no(new Error(ERR['server-error'])); };
      w.onclose = () => { clearTimeout(t); if (!up) return no(new Error(ERR['server-error'])); if (!this.role) return; const h = this.role === 'host'; for (const id of [...this.links.keys()]) { this.links.delete(id); if (h) this.onleave?.(id); } this.onclose?.(h ? 'Se cortó la conexión con el servidor de salas.' : ''); };
      w.onmessage = e => { const m = JSON.parse(e.data); if (m.ok) { up = true; clearTimeout(t); if (hello.r === 'join') this.links.set(0, { send: s => w.send(s), close: () => w.close(), buf: () => 0 }); this.sock = w; ok(); } else if (m.err) { clearTimeout(t); no(new Error(m.err === 'ocupado' ? 'ocupado' : ERR[m.err] || m.err)); w.close(); } else if (m.in) { this.links.set(m.in, { send: s => w.send(`{"to":${m.in},"d":${s}}`), close: () => w.send(`{"kick":${m.in}}`), buf: () => w.bufferedAmount }); this.onjoin?.(m.in); } else if (m.out) { if (this.links.delete(m.out)) this.onleave?.(m.out); } else if (m.f !== undefined) this.got(m.f, m.d); }; });
  }
  // vigía: si un enlace queda mudo se da por caído (WebRTC puede tardar medio minuto en avisar)
  watch() { clearInterval(this.wd); this.wd = setInterval(() => { const now = performance.now(), lim = this.away ? 60000 : 9000; for (const [id, l] of [...this.links]) if (now - (l.seen ||= now) > lim) { this.links.delete(id); try { l.close(); } catch {} this.role === 'host' ? this.onleave?.(id) : this.onclose?.(); } }, 2000); }
  got(id, d) { const l = this.links.get(id); if (l) l.seen = performance.now(); let m; try { m = typeof d === 'string' ? JSON.parse(d) : d; } catch { return; } if (m && typeof m === 'object') this.onmsg?.(id, m); }
  send(id, m) { const l = this.links.get(id); if (l) try { l.send(JSON.stringify(m)); } catch {} }
  all(m, drop) { if (!this.links.size) return; const s = JSON.stringify(m); for (const l of this.links.values()) if (!(drop && l.buf() > 60000)) try { l.send(s); } catch {} }
  kick(id) { this.links.get(id)?.close(); this.links.delete(id); }
  close() { this.role = null; clearInterval(this.wd); for (const l of this.links.values()) try { l.close(); } catch {} this.links.clear(); const p = this.pr, w = this.sock; this.pr = this.sock = null; setTimeout(() => { p?.destroy(); w?.close(); }, 150); }
}
