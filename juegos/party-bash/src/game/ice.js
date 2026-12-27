// TOPETAZO GLACIAL — jabalíes de guerra sobre un témpano que se inclina y se rompe. 3 rondas.
import { Minigame, DT, A, hyp, clamp, angDiff } from './base.js';
export const RC = 3.6, RM = 6.4, RO = 9.2, NM = 10, NO = 16, IP = { HEAVY: 30, TURBO: 31, SHIELD: 32 };
export const KINDS = ['Témpano firme', 'Témpano giratorio', 'Témpano agujereado'];
const RAD = .72;
export class Ice extends Minigame {
  get bot() { return 'ice'; }
  setup() { this.dur = 60; this.round = 0; this.rounds = 3; this.newRound(); }
  newRound() {
    this.gap = 0; this.rt = 0; this.kind = this.round % 3; this.rot = 0; this.tx = this.tz = 0; this.cells = Array(1 + NM + NO).fill(0); this.brk = 9; this.pow = 6; this.e = []; this.shr = 0; this.rout = [];
    if (this.kind === 2) for (const k of [1, 4, 6, 9, 13, 17, 21, 25]) this.cells[k] = 2;
    this.p.forEach((p, i) => { const a = (i + .5) / this.n * Math.PI * 2, r = this.kind === 2 ? 2.4 : 5.4; Object.assign(p, { x: Math.sin(a) * r, z: Math.cos(a) * r, y: 0, vx: 0, vy: 0, vz: 0, out: 0, stun: 0, dash: 0, cd: 0, ch: 0, spd: 0, str: 0, shd: 0, f: a + Math.PI, by: -1, q0: 0, an: 0, at: 0 }); });
  }
  meta() { return [this.round, this.kind, this.rot, this.tx, this.tz, this.cells.join(''), this.shr, this.gap].map(v => typeof v === 'number' ? Math.round(v * 1e3) / 1e3 : v); }
  setMeta(m) { [this.round, this.kind, this.rot, this.tx, this.tz, , this.shr, this.gap] = m; this.cells = [...m[5]].map(Number); }
  cell(x, z) { const r = hyp(x, z); if (r < RC - this.shr) return 0; if (r < RC && this.shr) return -1; if (r > RO) return -1; const a = ((Math.atan2(x, z) - this.rot) / 6.283185 % 1 + 1) % 1; return r < RM ? 1 + Math.floor(a * NM) : 1 + NM + Math.floor(a * NO); }
  on(x, z, give = .28) { const r = hyp(x, z), k = r > give ? 1 - give / r : 0; for (const [px, pz] of [[x * k, z * k], [x + give, z], [x - give, z], [x, z + give], [x, z - give]]) { const c = this.cell(px, pz); if (c >= 0 && this.cells[c] < 2) return true; } return false; }
  movePawn(p, inp, host) {
    this.timers(p); if (p.out === 2) return;
    if (p.out === 1) { p.vy -= 20 * DT; p.x += p.vx * DT; p.z += p.vz * DT; p.y += p.vy * DT; return; }
    const ok = p.stun <= 0 && this.gap <= 0, rel = p.pb & ~inp.b & A; p.pb = inp.b & 7;
    let ix = inp.x, iz = inp.y, m = hyp(ix, iz); if (m > 1) { ix /= m; iz /= m; m = 1; } if (!ok) ix = iz = m = 0;
    if (p.dash > 0) { this.turn(p, ix, iz, 1.6); const s = hyp(p.vx, p.vz); p.vx = Math.sin(p.f) * s; p.vz = Math.cos(p.f) * s; }
    else {
      const slow = p.ch > 0 ? .35 : 1, ac = 15 * (p.spd > 0 ? 1.35 : 1) * slow, max = 6 * (p.spd > 0 ? 1.3 : 1); this.turn(p, ix, iz, 8);
      p.vx += ix * ac * DT; p.vz += iz * ac * DT;
      let dr = p.stun > 0 ? .8 : m > .1 ? 1.25 : 2.6; const s = hyp(p.vx, p.vz); if (s > max && p.stun <= 0) dr += 2.5; p.vx *= 1 - dr * DT; p.vz *= 1 - dr * DT;
      if (m > .1) { const nx = ix / m, nz = iz / m, along = p.vx * nx + p.vz * nz, lx = p.vx - nx * along, lz = p.vz - nz * along; p.vx -= lx * 2.4 * DT; p.vz -= lz * 2.4 * DT; } // agarre lateral: derrapa pero se maneja
      if (ok && p.cd <= 0 && inp.b & A) p.ch = Math.min(.8, p.ch + DT);
      if (p.ch > 0 && (rel || !ok)) { if (ok) { const v = 7 + 6 * p.ch / .8; if (m > .3) p.f = Math.atan2(ix, iz); p.vx = Math.sin(p.f) * v; p.vz = Math.cos(p.f) * v; p.dash = .34; p.cd = p.spd > 0 ? .55 : .95; this.act(p, 6, .4); if (host) { this.emit('ram', p.i); this.stats[p.i].thr++; } } p.ch = 0; }
    }
    const g = 7.5; p.vx += this.tx * g * DT; p.vz += this.tz * g * DT;
    p.x += p.vx * DT; p.z += p.vz * DT;
    if (this.kind === 1 && this.clock > 0) { const w = .3 * DT, c = Math.cos(w), s = Math.sin(w), x = p.x; p.x = x * c + p.z * s; p.z = p.z * c - x * s; p.f += w; }
    p.y = -(p.x * this.tx + p.z * this.tz) * 1;
  }
  update() {
    const L = this.p.filter(p => !p.out);
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) this.bump(L[i], L[j]);
    for (const p of this.p) {
      if (!p.out && !this.on(p.x, p.z)) { p.q0 += DT; if (p.q0 > .1) { p.out = 1; p.ch = 0; p.vy = 1; this.rout.push(p.i); p.q5 = this.tick; this.stats[p.i].fall++; if (p.by >= 0) this.stats[p.by].ko++; this.emit('fall', p.i, p.by); } } else if (!p.out) p.q0 = 0;
      if (p.out === 1 && p.y < -2.2) { p.out = 2; this.emit('splash', p.x, p.z); }
    }
    let mx = 0, mz = 0; for (const p of L) if (!p.out) { const w = p.str > 0 ? 2 : 1; mx += p.x * w; mz += p.z * w; }
    const lim = .14, gx = clamp(mx * .0075, -lim, lim), gz = clamp(mz * .0075, -lim, lim); this.tx += (gx - this.tx) * 1.6 * DT; this.tz += (gz - this.tz) * 1.6 * DT;
    if (this.kind === 1 && this.clock > 0) this.rot += .3 * DT;
    if (this.clock < 0 || this.over) return;
    if (this.gap > 0) { if ((this.gap -= DT) <= 0) { if (++this.round >= this.rounds) { this.round--; this.gap = 0; return this.finish(); } this.newRound(); this.clock = -2.2; this.emit('round', this.round, this.kind); } return; }
    this.rt += DT; this.crack(); this.power();
    if (L.filter(p => !p.out).length <= 1) this.endRound();
  }
  endRound() { // 3/2/1/0 puntos por ronda
    const al = this.p.filter(p => !p.out); al.forEach(p => { p.sc += 3; this.act(p, 5, 2.4); }); [...this.rout].reverse().forEach((i, k) => { this.p[i].sc += Math.max(0, 3 - Math.max(1, al.length) - k + (al.length ? 0 : 1)); });
    this.gap = 2.6; this.emit('rend', al.length === 1 ? al[0].i : -1);
  }
  crack() {
    this.cells.forEach((s, k) => { if (s === 1 && (this.ct ||= {})[k] !== undefined && (this.ct[k] -= DT) <= 0) { this.cells[k] = 2; this.emit('break', k); } });
    if (this.rt > this.brk) {
      const out = [], mid = []; this.cells.forEach((s, k) => { if (!s && k) (k > NM ? out : mid).push(k); }); const pool = out.length ? out : mid;
      if (pool.length) { const k = this.pick(pool); this.cells[k] = 1; (this.ct ||= {})[k] = 1.7; this.emit('crack', k); this.brk = this.rt + (out.length ? 1.05 : 1.25); } else this.brk = this.rt + 1;
    }
    if (this.rt > 40) this.shr = Math.min(RC, this.shr + .16 * DT); // final asegurado: se achica el centro
  }
  power() {
    if ((this.pow -= DT) <= 0) { this.pow = 7; for (let k = 0; k < 10; k++) { const a = this.rnd() * 6.28, r = 1 + this.rnd() * 5, x = Math.sin(a) * r, z = Math.cos(a) * r, c = this.cell(x, z); if (c >= 0 && !this.cells[c] && !this.p.some(p => !p.out && hyp(p.x - x, p.z - z) < 1.8)) { this.e.push({ id: this.eid++, ty: this.pick([30, 31, 32]), s: 0, x, y: 5, z, r: 0, t: 11, o: -1 }); break; } } }
    for (const e of [...this.e]) { e.t -= DT; e.r += 2 * DT; if (e.y > .5) e.y = Math.max(.5, e.y - 4.5 * DT); else e.s = 1; const c = this.cell(e.x, e.z); if (e.t <= 0 || c < 0 || this.cells[c] === 2) { this.e.splice(this.e.indexOf(e), 1); continue; } if (e.s) for (const p of this.p) if (!p.out && hyp(p.x - e.x, p.z - e.z) < 1.15) { if (e.ty === 30) p.str = 7; else if (e.ty === 31) p.spd = 7; else p.shd = 7; this.stats[p.i].item++; this.emit('get', p.i, e.ty); this.e.splice(this.e.indexOf(e), 1); break; } }
  }
  bump(a, b) {
    let dx = b.x - a.x, dz = b.z - a.z, d = hyp(dx, dz); const ra = RAD * (a.str > 0 ? 1.25 : 1), rb = RAD * (b.str > 0 ? 1.25 : 1); if (d >= ra + rb) return; if (d < 1e-4) { dx = 1; d = 1; }
    const nx = dx / d, nz = dz / d, ma = a.str > 0 ? 2.2 : 1, mb = b.str > 0 ? 2.2 : 1, o = ra + rb - d; a.x -= nx * o * mb / (ma + mb); a.z -= nz * o * mb / (ma + mb); b.x += nx * o * ma / (ma + mb); b.z += nz * o * ma / (ma + mb);
    const va = a.vx * nx + a.vz * nz, vb = b.vx * nx + b.vz * nz, vn = va - vb; if (vn <= 0) return;
    const J = 1.85 * vn / (1 / ma + 1 / mb), aR = a.dash > 0 && va > 3, bR = b.dash > 0 && vb < -3; let ka = J / ma, kb = J / mb;
    if (aR && !bR) { kb *= 1.12; ka *= .8; } if (bR && !aR) { ka *= 1.12; kb *= .8; } if (a.shd > 0) ka *= .35; if (b.shd > 0) kb *= .35;
    a.vx -= nx * ka; a.vz -= nz * ka; b.vx += nx * kb; b.vz += nz * kb;
    if (aR && !bR) { b.stun = .26; b.by = a.i; b.byT = 5; this.act(b, 4, .4); a.dash = 0; this.stats[a.i].push++; this.stats[a.i].hit++; } if (bR && !aR) { a.stun = .26; a.by = b.i; a.byT = 5; this.act(a, 4, .4); b.dash = 0; this.stats[b.i].push++; this.stats[b.i].hit++; }
    if (aR && bR) { a.dash = b.dash = 0; a.stun = b.stun = .25; a.by = b.i; b.by = a.i; a.byT = b.byT = 4; }
    if (vn > 1.5) this.emit('bump', (a.x + b.x) / 2, (a.z + b.z) / 2, Math.round(vn), a.i, b.i);
  }
  // a igual puntaje gana quien aguantó más en la última ronda
  finalOrder() { return this.rankBy(p => [p.sc, p.out ? p.q5 : 1e9]); }
}
