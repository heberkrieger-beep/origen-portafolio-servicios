// GameManager + TournamentManager: sala, fases, puntos y sincronización. El anfitrión manda; local es lo mismo sin invitados.
import { DT, PF, PI, NOINPUT, angDiff, clamp } from './game/base.js';
import { GAMES, CHARS, POINTS } from './game/registry.js';
import { Bot } from './game/bots.js';
export const VER = '0.5.0', EMOTES = ['¡Dale!', 'Jajaja', 'Fue sin querer', 'Te tengo', 'Revancha', 'Bien jugado'];
const CH = Object.keys(CHARS), IDS = Object.keys(GAMES), text = (s, n = 14) => String(s ?? '').replace(/[<>&"'`]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);
export const AWARDS = [ // premios con estadísticas reales de la partida
  ['push', 'El más agresivo', v => `${v} empujones`, 3], ['fall', 'Amigo del vacío', v => `se cayó ${v} veces`, 2], ['thr', 'Gatillo fácil', v => `${v} lanzamientos y embestidas`, 5], ['acc', 'Ojo de halcón', v => `${v}% de puntería`, 20], ['vel', 'El más inquieto', v => `${v} metros recorridos`, 30], ['coin', 'Mano larga', v => `${v} cosas juntadas`, 3], ['tiles', 'Brocha gorda', v => `${v} casillas pintadas`, 20], ['ko', 'Verdugo', v => `sacó ${v} rivales`, 1]];
export function awards(st) { const val = (s, k) => k === 'acc' ? (s.thr >= 5 ? Math.min(100, Math.round(s.hit / s.thr * 100)) : 0) : k === 'vel' ? Math.round(s.dist) : s[k], got = st.map(() => 0), out = []; for (const [k, n, f, min] of AWARDS) { const v = st.map(s => val(s, k)), m = Math.max(...v); if (m < min) continue; const w = v.map((x, i) => [x, i]).filter(x => x[0] === m).sort((a, b) => got[a[1]] - got[b[1]])[0][1]; if (got[w] > 2) continue; got[w]++; out.push([w, n, f(m)]); } return out.sort((a, b) => 0).slice(0, 6); }
export function lerpState(a, b, u) { // interpola posiciones entre dos estados; los datos sueltos salen del más nuevo recién al llegar
  if (a === b || u <= 0) return a; const mix = (x, y) => x + (y - x) * u;
  const p = b.p.map((q, i) => { const o = a.p[i]; if (o[PI.out] !== q[PI.out] || Math.abs(o[0] - q[0]) + Math.abs(o[2] - q[2]) > 4 || q[1] - o[1] > 3) return u < 1 ? o : q; const r = o.slice(); r[0] = mix(o[0], q[0]); r[1] = mix(o[1], q[1]); r[2] = mix(o[2], q[2]); r[PI.f] = o[PI.f] + angDiff(q[PI.f], o[PI.f]) * u; const f = PI.q4; r[f] = q[f] >= o[f] ? mix(o[f], q[f]) : o[f]; r[PI.vx] = mix(o[PI.vx], q[PI.vx]); r[PI.vz] = mix(o[PI.vz], q[PI.vz]); r[PI.q0] = Math.abs(q[PI.q0] - o[PI.q0]) < 1 ? mix(o[PI.q0], q[PI.q0]) : q[PI.q0]; return r; });
  const M = new Map(b.e.map(e => [e[0], e])), e = a.e.map(o => { const q = M.get(o[0]); if (!q || q[2] !== o[2] && (o[2] === 2 || q[2] === 2)) return o; const r = o.slice(); for (const k of [3, 4, 5]) r[k] = mix(o[k], q[k]); if (o[2] !== undefined && Math.abs(q[6] - o[6]) < 3) r[6] = mix(o[6], q[6]); return r; });
  return { t: mix(a.t, b.t), k: mix(a.k, b.k), p, e, m: a.m };
}
export class Session {
  // app: {save, input, net, onLobby(room), onPhase(ph), onFrame(state), onEvent(e), onEmote(i,k), onStatus(txt|null), onEnd(motivo)}
  constructor(app) { this.app = app; this.net = app.net; this.me = 0; this.phase = { k: 'lobby', id: 0 }; this.acc = 0; this.pid = 0; }
  get isHost() { return !this.guest; } get humans() { return this.seats.filter(s => s.k === 'h' && s.on); }
  human(name, c, id, tok) { return { n: text(name) || CHARS[c].name, c, k: 'h', id, tok, r: false, on: true, ping: 0 }; }
  bot(c) { return { n: CHARS[c].name, c, k: 'b', id: null, r: true, on: true, ping: 0 }; }
  // ---------- anfitrión
  async open(online) { const s = this.app.save.d; this.cfg = structuredClone(s.cfg); this.seats = [this.human(s.name, s.char, 0, s.tok)]; this.fillSeats(); if (online) { this.hookHost(); this.code = await this.net.host(); } this.sync(); }
  fillSeats() { while (this.seats.length > this.cfg.n) { let k = this.seats.length - 1; while (k > 0 && this.seats[k].k !== 'b') k--; if (!k) break; this.seats.splice(k, 1); } this.cfg.n = Math.max(this.cfg.n, this.seats.length); while (this.seats.length < this.cfg.n) this.seats.push(this.bot(this.freeChar())); }
  freeChar() { return CH.find(c => !CHARS[c].lock && !this.seats.some(s => s.c === c)) || CH[0]; }
  setCfg(o) { Object.assign(this.cfg, o); this.fillSeats(); this.app.save.d.cfg = structuredClone(this.cfg); this.app.save.write(); this.sync(); }
  room() { return { code: this.code, cfg: this.cfg, seats: this.seats.map(({ n, c, k, r, on, ping }) => ({ n, c, k, r, on, ping })) }; }
  sync() { if (this.isHost) { const r = this.room(); this.seats.forEach((s, i) => s.id && s.on && this.net.send(s.id, { t: 'lob', ...r, you: i })); } this.app.onLobby(this.room()); }
  pick(c) { if (!CHARS[c]) return; if (this.guest) return this.net.send(0, { t: 'set', c }); this.setChar(this.me, c); }
  setChar(i, c) { const s = this.seats[i], o = this.seats.findIndex((q, j) => j !== i && q.c === c); if (o >= 0) { if (this.seats[o].k === 'h') return; const b = this.seats[o]; b.c = CHARS[s.c].lock ? this.freeChar() : s.c; b.n = CHARS[b.c].name; } if (s.n === CHARS[s.c].name) s.n = CHARS[c].name; s.c = c; this.sync(); }
  ready(v) { if (this.guest) this.net.send(0, { t: 'set', r: v }); }
  hookHost() {
    this.net.onjoin = () => {}; this.net.onclose = why => this.app.onEnd(why || 'Se cortó la sala.');
    this.net.onleave = id => { const i = this.seats.findIndex(s => s.id === id); if (i < 0) return; const s = this.seats[i]; if (this.phase.k === 'lobby') this.seats[i] = this.bot(s.c); else { s.on = false; s.id = null; s.r = false; this.app.onStatus?.(`${s.n} se desconectó. Juega un bot hasta que vuelva.`, 3500); } this.sync(); this.checkReady(); };
    this.net.onmsg = (id, m) => {
      const i = this.seats.findIndex(s => s.id === id), s = this.seats[i];
      if (m.t === 'hi') {
        if (s) return; const no = why => { this.net.send(id, { t: 'kick', why }); setTimeout(() => this.net.kick(id), 400); }; if (m.v !== VER) return no('Tenés otra versión del juego. Recargá la página en los dos celulares.'); const tok = String(m.tok).slice(0, 40); let j = this.seats.findIndex(q => q.k === 'h' && q.tok === tok && q.id !== 0);
        if (j >= 0) { const o = this.seats[j]; if (o.id) this.net.kick(o.id); o.id = id; o.on = true; } else { j = this.seats.findIndex(q => q.k === 'b'); if (j < 0 && this.seats.length < 4 && this.phase.k === 'lobby') { this.cfg.n = this.seats.length + 1; this.fillSeats(); j = this.seats.length - 1; } if (j < 0) return no('La sala está llena.'); let c = CHARS[m.c] ? m.c : 'zorro'; if (this.phase.k !== 'lobby' || this.seats.some((q, k) => k !== j && q.k === 'h' && q.c === c)) c = this.phase.k !== 'lobby' ? this.seats[j].c : this.seats[j].c; else { const o = this.seats.find((q, k) => k !== j && q.c === c); if (o) { o.c = this.seats[j].c; o.n = CHARS[o.c].name; } } this.seats[j] = this.human(m.n, c, id, tok); }
        this.sync(); if (this.phase.k !== 'lobby') this.net.send(id, { t: 'ph', p: this.phase }); this.app.onStatus?.(`${this.seats[j].n} entró a la sala`, 2500); return;
      }
      if (!s) return;
      if (m.t === 'in' && Array.isArray(m.i) && Number.isInteger(m.s)) { const q = s.q ||= []; for (let k = 0; k < Math.min(m.i.length, 12); k++) { const a = m.i[k]; if (!Array.isArray(a) || m.s + k <= (s.seq || 0)) continue; const f = v => clamp(Number(v) || 0, -1, 1); s.seq = m.s + k; q.push([s.seq, { x: f(a[0]), y: f(a[1]), b: a[2] & 15, ax: f(a[3]), ay: f(a[4]) }]); } }
      else if (m.t === 'set' && this.phase.k === 'lobby') { if (m.c && CHARS[m.c]) this.setChar(i, m.c); if (typeof m.r === 'boolean') { s.r = m.r; this.sync(); } } else if (m.t === 'rd' && m.p === this.phase.id) { this.rd.add(i); this.checkReady(); }
      else if (m.t === 'em') this.emote(m.k | 0, i); else if (m.t === 'pi') { s.ping = clamp(m.r | 0, 0, 9999); this.net.send(id, { t: 'po', n: m.n }); if (this.phase.k === 'lobby') this.sync(); }
    };
  }
  setPhase(k, d = {}, limit = 0) { this.phase = { k, id: ++this.pid, ...d }; this.rd = new Set(); this.limit = limit; this.pt = 0; this.net.all({ t: 'ph', p: this.phase }); this.enter(this.phase); }
  start() { // arma la lista del torneo sin repetir seguidas
    const c = this.cfg; if (!this.canStart()) return; this.tot = this.seats.map(() => 0); this.wins = this.seats.map(() => 0); this.sum = this.seats.map(() => ({})); this.round = 0; this.plan = [];
    if (c.mode === 'uno') this.plan = [c.game]; else { const L = c.list.filter(g => GAMES[g]); let bag = []; while (this.plan.length < c.len) { if (!bag.length) bag = L.slice().sort(() => Math.random() - .5); let k = bag.findIndex(g => g !== this.plan.at(-1)); if (k < 0) k = 0; this.plan.push(bag.splice(k, 1)[0]); } } this.next();
  }
  canStart() { return this.seats.every(s => s.k === 'b' || s.id === 0 || s.r) && (this.cfg.mode === 'uno' || this.cfg.list.length > 0); }
  next() { const game = this.plan[this.round]; if (this.cfg.mode === 'uno') return this.intro(game); this.setPhase('ruleta', { list: this.cfg.list, game, round: this.round, total: this.plan.length }, 4.4); }
  intro(game) { this.seats.forEach(s => { s.q = []; }); this.setPhase('intro', { game, seed: Math.random() * 1e9 | 0, chars: this.seats.map(s => s.c), names: this.seats.map(s => s.n), round: this.round, total: this.plan.length, opts: this.adv?.opts }, 14); }
  play() { const p = this.phase; this.setPhase('play', { game: p.game, seed: p.seed, chars: p.chars, names: p.names, round: p.round, total: p.total, opts: p.opts }); }
  mark() { if (this.guest) this.net.send(0, { t: 'rd', p: this.phase.id }); else { this.rd.add(0); this.checkReady(); } } // "listo" en intro y resultados
  checkReady() { if (!this.isHost || !['intro', 'res', 'podio'].includes(this.phase.k)) return; const need = this.seats.map((s, i) => s.k === 'h' && s.on ? i : -1).filter(i => i >= 0); this.app.onReady?.(this.rd.size, need.length); if (this.phase.k !== 'podio' && this.cfg.mode !== 'uno' | this.phase.k === 'intro' && need.every(i => this.rd.has(i))) this.advance(); }
  advance() { const k = this.phase.k; if (k === 'ruleta') this.intro(this.phase.game); else if (k === 'intro') this.play(); else if (k === 'res') { if (this.cfg.mode === 'uno') return; if (++this.round < this.plan.length) this.next(); else this.podium(); } }
  again() { this.start(); }
  lobby() { this.seats.forEach((s, i) => { if (s.k === 'h' && !s.on) this.seats[i] = this.bot(s.c); s.r = s.k === 'b'; }); this.setPhase('lobby'); this.sync(); }
  podium() { const o = this.tot.map((v, i) => ({ i, v, w: this.wins[i] })).sort((a, b) => b.v - a.v || b.w - a.w); let pl = 0; o.forEach((r, k) => { if (k && (r.v !== o[k - 1].v || r.w !== o[k - 1].w)) pl = k; r.place = pl; }); this.setPhase('podio', { order: o, awards: awards(this.sum), chars: this.seats.map(s => s.c), names: this.seats.map(s => s.n) }); }
  // ---------- invitado
  async enterRoom(code) { this.guest = true; this.code = code; this.cfg = {}; this.seats = []; this.hookGuest(); await this.net.join(code); this.hi(); }
  hi() { const s = this.app.save.d; this.net.send(0, { t: 'hi', v: VER, tok: s.tok, n: s.name, c: s.char }); clearInterval(this.pg); this.pg = setInterval(() => this.net.send(0, { t: 'pi', n: performance.now(), r: this.rtt || 0 }), 2000); }
  hookGuest() {
    this.net.onclose = () => this.retry(); this.net.onmsg = (_, m) => {
      if (m.t === 'lob') { this.me = m.you; this.cfg = m.cfg; this.seats = m.seats; this.code = m.code; this.app.onLobby(m); if (this.lost) { this.lost = false; this.app.onStatus?.('Volviste a la partida', 2000); } } else if (m.t === 'ph') { this.phase = m.p; this.enter(m.p); } else if (m.t === 's') this.recv(m); else if (m.t === 'em') this.app.onEmote(m.i, m.k); else if (m.t === 'po') this.rtt = Math.round(performance.now() - m.n); else if (m.t === 'hid') this.net.away = m.v, this.app.onStatus?.(m.v ? 'El anfitrión salió un momento del juego…' : null); else if (m.t === 'kick') { this.closed = true; this.app.onEnd(m.why); }
    };
  }
  async retry() { if (this.closed || this.lost) return; this.lost = true; clearInterval(this.pg); const t0 = performance.now(); for (let k = 0; performance.now() - t0 < 35000 && !this.closed; k++) { this.app.onStatus?.(`Se cortó la conexión. Reintentando… (${k + 1})`); await new Promise(r => setTimeout(r, 1200 + k * 900)); if (this.closed) return; try { this.net.pr?.destroy(); await this.net.join(this.code); this.hi(); return; } catch {} } if (!this.closed) this.app.onEnd('Perdimos la conexión con el anfitrión.'); }
  recv(m) {
    if (this.phase.k !== 'play' || m.p !== this.phase.id || !this.sim) return; const s = m.s, L = this.buf.at(-1); if (L && s.t <= L.t) return; this.buf.push(s); if (this.buf.length > 40) this.buf.shift(); for (const e of m.e) this.evq.push(e);
    const late = performance.now() - s.t / 60 * 1000; this.base = this.base === undefined ? late : Math.min(this.base + .4, late); this.jit = Math.max((this.jit || 0) * .985, late - this.base); // retardo que se adapta a la red
    const p = this.sim.p[this.me], ox = p.x, oy = p.y, oz = p.z, had = this.pend.length, wasOut = p.out; this.sim.load(s); const ack = m.a[this.me] || 0; this.pend = this.pend.filter(q => q[0] > ack); if (this.pend.length > 90) this.pend.splice(0, this.pend.length - 90); for (const [, inp] of this.pend) this.sim.movePawn(p, inp, false);
    if (had && wasOut === p.out) { this.err[0] += ox - p.x; this.err[1] += oy - p.y; this.err[2] += oz - p.z; if (Math.hypot(...this.err) > 2.5) this.err = [0, 0, 0]; } else this.err = [0, 0, 0];
  }
  // ---------- común
  enter(p) {
    if (p.k === 'play') { this.sim = new GAMES[p.game].sim(p.chars.length, { ...p.opts, seed: p.seed }); this.acc = 0; this.buf = []; this.evq = []; this.pend = []; this.seq = 0; this.err = [0, 0, 0]; this.rt = null; this.base = undefined; this.jit = 0; this.out = []; this.endT = 0; this.bots = this.seats.map((_, i) => new Bot(i, this.adv?.lv?.[i] || this.cfg.diff)); if (this.isHost) { this.seats.forEach(s => { s.q = []; s.seq = 0; s.ack = 0; s.lastIn = null; }); this.cur = this.prev = this.sim.snap(); this.hold = 0; } } else if (p.k !== 'play') this.sim = p.k === 'intro' ? null : this.sim;
    this.app.onPhase(p);
  }
  emote(k, i = this.me) { if (!EMOTES[k]) return; if (this.guest) return this.net.send(0, { t: 'em', k }); const now = performance.now(); if (now - (this.seats[i].em || 0) < 700) return; this.seats[i].em = now; this.net.all({ t: 'em', i, k }); this.app.onEmote(i, k); }
  hidden(v) { if (this.isHost) this.net.all({ t: 'hid', v }); }
  frame(dt) {
    if (this.isHost && this.limit) { this.pt += dt; if (this.pt > this.limit) { this.limit = 0; if (this.phase.k !== 'res' || this.cfg.mode !== 'uno') this.advance(); } }
    if (this.phase.k !== 'play' || !this.sim) return; dt = Math.min(dt, .1); this.isHost ? this.hostFrame(dt) : this.guestFrame(dt);
  }
  hostFrame(dt) {
    if (this.paused || this.app.loading) return; this.acc += dt; const s = this.sim;
    while (this.acc >= DT) {
      this.acc -= DT; const inp = this.seats.map((q, i) => { if (q.k === 'b' || !q.on) return this.bots[i].think(s); if (i === this.me) return this.auto ? this.bots[i].think(s) : this.app.read(); if (q.q.length > 14) q.q.splice(0, q.q.length - 6); const n = q.q.shift(); if (n) { q.ack = n[0]; q.lastIn = n[1]; q.dry = 0; } else if (++q.dry > 30) q.lastIn = null; return q.lastIn || NOINPUT; });
      s.step(inp); this.prev = this.cur; this.cur = s.snap(); for (const e of s.ev) { if (e[0] === 'fin') { const pl = []; s.ranking().forEach(r => pl[r.i] = r.place); e.push(pl); } this.app.onEvent(e); this.out.push([s.tick, e]); } s.ev.length = 0;
      if (s.tick % 3 === 0 && this.net.links.size) { this.net.all({ t: 's', p: this.phase.id, s: this.cur, e: this.out, a: this.seats.map(q => q.ack || 0) }); this.out = []; } else if (!this.net.links.size) this.out = [];
      if (s.over && (this.endT += DT) > 3) return this.finish();
    }
    this.app.onFrame(lerpState(this.prev, this.cur, this.acc / DT));
  }
  finish() { const s = this.sim, rank = s.ranking(), pts = this.seats.map(() => 0); rank.forEach(r => { pts[r.i] = POINTS[r.place]; if (!r.place) this.wins[r.i]++; }); this.tot = this.tot.map((v, i) => v + pts[i]); s.stats.forEach((o, i) => { for (const k in o) this.sum[i][k] = (this.sum[i][k] || 0) + o[k]; }); const sc = s.p.map(p => p.sc), g = this.phase.game; this.setPhase('res', { game: g, rank, pts, tot: this.tot, score: sc, hp: s.p.map(p => p.hp), st: s.stats, round: this.round, total: this.plan.length, chars: this.phase.chars, names: this.phase.names, solo: this.cfg.mode === 'uno' }, this.cfg.mode === 'uno' ? 0 : 14); }
  guestFrame(dt) {
    this.acc += dt; const p = this.sim.p[this.me]; while (this.acc >= DT) { this.acc -= DT; if (!this.buf.length) continue; const i = this.auto ? this.bots[this.me].think(this.sim) : this.app.read(), inp = { ...i }; this.pend.push([++this.seq, inp]); (this.send ||= []).push([inp.x, inp.y, inp.b, inp.ax, inp.ay]); if (this.sim.live) this.sim.movePawn(p, inp, false); if (this.send.length >= 2) { this.net.send(0, { t: 'in', s: this.seq - this.send.length + 1, i: this.send }); this.send = []; } }
    if (this.buf.length < 2) return; const last = this.buf.at(-1).t, delay = clamp(5 + this.jit * .06, 5, 16), tg = last - delay + Math.min(4, (performance.now() - this.base) * .06 - last); if (this.rt === null || Math.abs(this.rt - tg) > 45) this.rt = tg; this.rt += dt * 60; this.rt += (tg - this.rt) * Math.min(1, dt * 3);
    let k = this.buf.length - 2; while (k > 0 && this.buf[k].t > this.rt) k--; const a = this.buf[k], b = this.buf[k + 1], st = lerpState(a, b, clamp((this.rt - a.t) / (b.t - a.t), 0, 1)); while (this.evq.length && this.evq[0][0] <= this.rt) this.app.onEvent(this.evq.shift()[1]);
    const d = Math.exp(-10 * dt); this.err = this.err.map(v => v * d); if (!p.out && this.sim.live) { const r = PF.map(f => p[f]); r[0] += this.err[0]; r[1] = Math.max(p.y + this.err[1], Math.min(p.y, 0)); r[2] += this.err[2]; r[PI.c] = st.p[this.me][PI.c]; st.p = st.p.slice(); st.p[this.me] = r; } this.app.onFrame(st);
  }
  leave() { if (this.isHost) this.net.all({ t: 'kick', why: 'El anfitrión cerró la sala.' }); this.closed = true; clearInterval(this.pg); this.net.close(); }
}
