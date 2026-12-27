// POGO PINTURA — conquista de casillas en 90 segundos.
import { Minigame, DT, A, hyp, clamp } from './base.js';
export const N = 10, TS = 1.35, TI = { BOMB: 20, FREEZE: 21, LOCK: 22, SPEED: 23, TRAP: 24 };
export const cx = c => (c - (N - 1) / 2) * TS;
const idx = (x, z) => z * N + x, inb = (x, z) => x >= 0 && z >= 0 && x < N && z < N;
export class Tiles extends Minigame {
  get bot() { return 'tiles'; }
  setup() {
    this.dur = 90; this.own = Array(N * N).fill(-1); this.lock = Array(N * N).fill(0); this.mul = Array(N * N).fill(1); this.pw = 4; this.tr = 10; this.gold = 0; this.moveGold();
    const c = [[1, 1], [8, 8], [8, 1], [1, 8]]; this.p.forEach((p, i) => { const [x, z] = c[i]; Object.assign(p, { q0: x, q1: z, q2: x, q3: z, q4: 0, q5: .34, x: cx(x), z: cx(z), f: Math.atan2(-cx(x), -cx(z)) }); }); const ini = this.opts.ini; if (ini) this.p.forEach((p, i) => { let n = ini[i]; for (let r = 0; r < 3 && n > 0; r++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) { const x = p.q0 + a, z = p.q1 + b; if (n > 0 && inb(x, z) && this.own[idx(x, z)] < 0) { this.own[idx(x, z)] = i; n--; } } }); if (this.opts.mod === 'trampas') this.tr = 1;
  }
  moveGold() { this.gold = 22; this.mul.fill(1); let k = 0; while (k < 4) { const x = 1 + this.rnd() * 4 | 0, z = 1 + this.rnd() * 4 | 0; for (const [a, b] of [[x, z], [9 - z, x], [9 - x, 9 - z], [z, 9 - x]]) { this.mul[idx(a, b)] = 3; k++; } } } // simétricas: nadie arranca con ventaja
  meta() { return [this.own.map(o => o + 1).join(''), this.mul.map(m => m > 1 ? 1 : 0).join(''), this.lock.map(t => t > 0 ? 1 : 0).join('')]; }
  setMeta(m) { this.own = [...m[0]].map(c => c - 1); this.mul = [...m[1]].map(c => +c ? 3 : 1); this.lock = [...m[2]].map(Number); }
  taken(p, x, z) { return this.p.some(q => q !== p && q.q2 === x && q.q3 === z); }
  aim(p, inp) {
    if (hyp(inp.x, inp.y) < .35) return false; const a = Math.round(Math.atan2(inp.x, inp.y) / (Math.PI / 4)) * Math.PI / 4, dx = Math.round(Math.sin(a)), dz = Math.round(Math.cos(a)); p.f = a;
    for (const [ux, uz] of [[dx, dz], [dx, 0], [0, dz]]) { if (!ux && !uz) continue; const x = p.q0 + ux, z = p.q1 + uz; if (inb(x, z) && !this.taken(p, x, z)) { p.q2 = x; p.q3 = z; return true; } if (dx === ux && dz === uz && inb(x, z)) return false; }
    return false;
  }
  movePawn(p, inp, host) {
    this.timers(p); if (this.clock < 0) { p.y = Math.abs(Math.sin(this.clock * 6 + p.i)) * .15; p.pb = inp.b & 7; return; }
    if (inp.b & ~p.pb & A && p.dcd <= 0 && this.can(p)) p.ch = 1; p.pb = inp.b & 7;
    if (p.frz > 0) return;
    if (p.stun > 0) { // rebote de castigo hasta la casilla destino, sin pintar
      p.q4 = Math.min(p.q5, p.q4 + DT); const s = p.q4 / p.q5; p.x += (cx(p.q2) - p.x) * .2; p.z += (cx(p.q3) - p.z) * .2; p.y = Math.max(0, Math.sin(Math.min(1, s) * Math.PI) * .8); if (p.stun <= DT * 1.5) { p.q0 = p.q2; p.q1 = p.q3; p.q4 = 0; p.q5 = .3; } return;
    }
    p.q4 += DT;
    if (p.q4 < p.q5 * .35 && p.q0 === p.q2 && p.q1 === p.q3 && !p.dash) this.aim(p, inp); // respuesta inmediata si estabas picando en el lugar
    if (p.q4 >= p.q5) {
      const smash = p.q5 > .5; if (host && this.live) this.land(p, smash); if (p.stun > 0 || p.frz > 0) return;
      p.q0 = p.q2; p.q1 = p.q3; p.q4 = 0; p.q5 = p.spd > 0 ? .23 : .32; this.aim(p, inp);
      if (p.ch) { p.ch = 0; p.q5 = .6; p.dcd = 4; this.act(p, 8, .7); if (host) this.emit('smash', p.i); } else if (host) this.emit('hop', p.i);
    }
    const s = p.q4 / p.q5, big = p.q5 > .5; p.x = cx(p.q0 + (p.q2 - p.q0) * s); p.z = cx(p.q1 + (p.q3 - p.q1) * s); p.y = 4 * (big ? 2.5 : .85) * s * (1 - s);
  }
  paint(i, x, z) { if (!inb(x, z)) return 0; const k = idx(x, z); if (this.own[k] === i || this.lock[k] > 0 && this.own[k] !== i) return 0; this.own[k] = i; this.lock[k] = 0; this.stats[i].tiles++; return 1; }
  land(p, smash) {
    const x = p.q2, z = p.q3, i = p.i; let n = this.paint(i, x, z);
    if (smash) {
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) n += this.paint(i, x + a, z + b); this.emit('stomp', i, x, z);
      for (const q of this.p) if (q !== p && Math.abs(q.q2 - x) <= 1 && Math.abs(q.q3 - z) <= 1 && q.stun <= 0) this.knock(q, Math.sign(q.q2 - x), Math.sign(q.q3 - z), .85, i);
    }
    if (n) { this.emit('paint', i, x, z); const c = this.close(i); if (c) this.emit('area', i, c); }
    for (const e of [...this.e]) if (e.s && e.r === x && e.o === z) { this.e.splice(this.e.indexOf(e), 1); this.take(p, e); }
  }
  knock(q, dx, dz, t, by) { q.stun = t; q.ch = 0; this.act(q, 4, t); for (const [a, b] of [[dx, dz], [dx, 0], [0, dz]]) { const x = q.q2 + a, z = q.q3 + b; if ((a || b) && inb(x, z) && !this.taken(q, x, z)) { q.q2 = x; q.q3 = z; break; } } q.q4 = 0; q.q5 = .4; if (by >= 0) { this.stats[by].push++; this.stats[by].hit++; this.emit('push', by, q.i); } }
  take(p, e) {
    const i = p.i, x = p.q2, z = p.q3; if (e.ty === TI.TRAP && p.shd > 0) { p.shd = 0; return this.emit('block', i); } if (e.ty === TI.TRAP) { p.stun = 1.3; p.q4 = 0; p.q5 = .4; this.act(p, 4, 1.3); this.stats[i].fall++; return this.emit('trap', i); }
    this.stats[i].item++; this.emit('get', i, e.ty);
    if (e.ty === TI.BOMB) { for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) if (Math.abs(a) + Math.abs(b) < 4) this.paint(i, x + a, z + b); this.emit('pbomb', i, x, z); this.close(i); }
    else if (e.ty === TI.FREEZE) { for (const q of this.p) if (q !== p) { q.frz = 1.4; this.emit('ice', q.i); } } else if (e.ty === TI.LOCK) this.own.forEach((o, k) => { if (o === i) this.lock[k] = 5; }); else p.spd = 6;
  }
  close(i) { // cerrar un borde sin huecos (las diagonales cuentan como hueco) conquista lo de adentro
    const seen = new Uint8Array(N * N), st = []; const go = (x, z) => { if (inb(x, z)) { const k = idx(x, z); if (!seen[k] && this.own[k] !== i) { seen[k] = 1; st.push(x, z); } } };
    for (let k = 0; k < N; k++) { go(k, 0); go(k, N - 1); go(0, k); go(N - 1, k); } while (st.length) { const z = st.pop(), x = st.pop(); go(x + 1, z); go(x - 1, z); go(x, z + 1); go(x, z - 1); go(x + 1, z + 1); go(x - 1, z - 1); go(x + 1, z - 1); go(x - 1, z + 1); }
    let n = 0; for (let k = 0; k < N * N; k++) if (!seen[k] && this.own[k] !== i && !(this.lock[k] > 0)) { this.own[k] = i; this.stats[i].tiles++; n++; } return n;
  }
  update() {
    if (!this.live) return; for (let k = 0; k < N * N; k++) if (this.lock[k] > 0) this.lock[k] = Math.max(0, this.lock[k] - DT);
    if ((this.pw -= DT) <= 0) { this.pw = 5; this.drop(this.pick([20, 20, 21, 22, 23, 23]), 11); } if ((this.tr -= DT) <= 0) { this.tr = this.opts.mod === 'trampas' ? 1.5 : 7; this.drop(TI.TRAP, 12); } if ((this.gold -= DT) <= 0) { this.moveGold(); this.emit('gold'); }
    for (const e of [...this.e]) { e.t -= DT; if (!e.s && (e.y -= 5 * DT) <= 0) { e.y = 0; e.s = 1; } if (e.t <= 0) this.e.splice(this.e.indexOf(e), 1); }
    for (const p of this.p) p.sc = 0; this.own.forEach((o, k) => { if (o >= 0) this.p[o].sc += this.mul[k]; });
    if (this.clock >= this.dur) this.finish();
  }
  // Los objetos caen con sombra de aviso, lejos de todos y sin favorecer a nadie. s=0 avisa, s=1 activo; r,o = casilla
  drop(ty, t) { let b = -1, g; for (let k = 0; k < 10; k++) { const x = this.rnd() * N | 0, z = this.rnd() * N | 0; if (this.e.some(e => e.r === x && e.o === z)) continue; const d = Math.min(...this.p.map(p => hyp(p.q2 - x, p.q3 - z))); if (d > b) { b = d; g = [x, z]; } } if (g && b >= 1.5) this.e.push({ id: this.eid++, ty, s: 0, x: cx(g[0]), y: 5, z: cx(g[1]), r: g[0], o: g[1], t }); }
  finalOrder() { return this.rankBy(p => [p.sc]); }
}
