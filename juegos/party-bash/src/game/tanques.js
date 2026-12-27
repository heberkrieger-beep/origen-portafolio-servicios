// CAÑONAZO — tanques de juguete en un laberinto. Los tiros rebotan una vez; las cajas se rompen.
import { Minigame, DT, A, B, hyp, clamp, angDiff } from './base.js';
export const TN = 11, TC = 1.45, tx = c => (c - (TN - 1) / 2) * TC, tc = v => Math.round(v / TC + (TN - 1) / 2), KI = { SHELL: 50, MINE: 51, METEOR: 52, HEAL: 90, SHIELD: 91, TRIPLE: 92, SPEED: 93 };
const MAPS = [ // # acero, x caja, . libre — simétricos en los dos ejes
  ['...........', '..x.....x..', '.xx.#.#.xx.', '....x.x....', '..#.....#..', '.x...#...x.', '..#.....#..', '....x.x....', '.xx.#.#.xx.', '..x.....x..', '...........'],
  ['...........', '..#x...x#..', '.#...x...#.', '.x..#.#..x.', '....x.x....', '..x..#..x..', '....x.x....', '.x..#.#..x.', '.#...x...#.', '..#x...x#..', '...........'],
  ['...........', '.x#..x..#x.', '.#.......#.', '...x#.#x...', '..x.....x..', '.x..#x#..x.', '..x.....x..', '...x#.#x...', '.#.......#.', '.x#..x..#x.', '...........']];
const R = .56, LIM = TN * TC / 2 - R;
export class Tanques extends Minigame {
  get bot() { return 'tanques'; }
  setup() { this.dur = 100; this.map = [...MAPS[this.rnd() * MAPS.length | 0].join('')].map(c => c === '#' ? 9 : c === 'x' ? 2 : 0); this.itemT = 6; this.met = 0; [[0, 0], [10, 10], [10, 0], [0, 10]].forEach(([a, b], i) => { const p = this.p[i]; if (p) Object.assign(p, { x: tx(a), z: tx(b), hp: 6, f: Math.atan2(-tx(a), -tx(b)) }), p.q0 = p.f; }); }
  meta() { return [this.map.join('')]; } setMeta(m) { this.map = [...m[0]].map(Number); }
  solid(x, z) { return x < 0 || z < 0 || x >= TN || z >= TN || this.map[z * TN + x] > 0; }
  // q0 ángulo de torreta · q1 minas en el piso · str triple · spd motor · shd escudo
  movePawn(p, inp, host) {
    this.timers(p); if (p.out) return; const ok = this.can(p), edge = inp.b & ~p.pb; p.pb = inp.b & 7; let m = Math.min(1, hyp(inp.x, inp.y)); if (!ok) m = 0; let go = 0;
    if (m > .1) { const a = Math.atan2(inp.x, inp.y), d = angDiff(a, p.f), rev = Math.abs(d) > 2.1; p.f += clamp(rev ? angDiff(a + Math.PI, p.f) : d, -5.2 * DT, 5.2 * DT); go = m * (rev ? -.75 : Math.max(.15, Math.cos(d))); }
    const max = 4.6 * (p.spd > 0 ? 1.4 : 1), tvx = Math.sin(p.f) * go * max, tvz = Math.cos(p.f) * go * max, k = p.stun > 0 ? 4 : 22, dx = tvx - p.vx, dz = tvz - p.vz, d = hyp(dx, dz), s = d ? Math.min(1, k * DT / d) : 0; p.vx += dx * s; p.vz += dz * s; p.x += p.vx * DT; p.z += p.vz * DT;
    for (const u of ['x', 'z']) if (Math.abs(p[u]) > LIM) { p[u] = Math.sign(p[u]) * LIM; p['v' + u] = 0; } const cx = tc(p.x), cz = tc(p.z);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const X = cx + a, Z = cz + b; if (X < 0 || Z < 0 || X >= TN || Z >= TN || !this.map[Z * TN + X]) continue; const H = TC / 2 - .04, qx = clamp(p.x, tx(X) - H, tx(X) + H), qz = clamp(p.z, tx(Z) - H, tx(Z) + H), ex = p.x - qx, ez = p.z - qz, e = hyp(ex, ez); if (e < R && e > 1e-5) { p.x = qx + ex / e * R; p.z = qz + ez / e * R; const vn = (p.vx * ex + p.vz * ez) / e; if (vn < 0) { p.vx -= vn * ex / e; p.vz -= vn * ez / e; } } }
    let aim = p.f; if (hyp(inp.ax, inp.ay) > .3) aim = Math.atan2(inp.ax, inp.ay); else if (inp.b & 8) { const q = this.near(p); if (q) aim = Math.atan2(q.x - p.x + q.vx * .3, q.z - p.z + q.vz * .3); } p.q0 += clamp(angDiff(aim, p.q0), -9 * DT, 9 * DT);
    if (host && ok) { if (p.pb & A && p.cd <= 0) this.fire(p); if (edge & B && p.dcd <= 0) { p.dcd = 3; this.e.push({ id: this.eid++, ty: 51, s: 0, x: p.x - Math.sin(p.f) * .9, y: 0, z: p.z - Math.cos(p.f) * .9, r: 0, t: 20, o: p.i, a: .9 }); this.emit('mine', p.i); } }
  }
  near(p) { let b = 7.5, r = null; for (const q of this.p) if (q !== p && !q.out) { const d = hyp(q.x - p.x, q.z - p.z); if (d < b && this.see(p.x, p.z, q.x, q.z)) { b = d; r = q; } } return r; }
  see(x, z, X, Z) { const d = hyp(X - x, Z - z), n = Math.ceil(d / .35); for (let k = 1; k < n; k++) { const a = tc(x + (X - x) * k / n), b = tc(z + (Z - z) * k / n); if (this.solid(a, b)) return false; } return true; }
  fire(p) { p.cd = p.str > 0 ? .95 : .8; this.stats[p.i].thr++; this.act(p, 2, .2); const L = p.str > 0 ? [-.24, 0, .24] : [0]; for (const o of L) { const a = p.q0 + o; this.e.push({ id: this.eid++, ty: 50, s: 1, x: p.x + Math.sin(a) * .85, y: .75, z: p.z + Math.cos(a) * .85, vx: Math.sin(a) * 9.5, vz: Math.cos(a) * 9.5, r: a, t: 2.4, o: p.i, n: 0 }); } p.vx -= Math.sin(p.q0) * 1.4; p.vz -= Math.cos(p.q0) * 1.4; this.emit('fire', p.i, p.q0); }
  kill(o) { const i = this.e.indexOf(o); if (i >= 0) this.e.splice(i, 1); }
  hurt(p, dmg, by, dx, dz) { if (p.out || p.inv > 0) return; if (by >= 0 && by !== p.i) { p.by = by; p.byT = 4; } const d = hyp(dx, dz) || 1; p.vx += dx / d * 5; p.vz += dz / d * 5; this.act(p, 4, .4); if (p.shd > 0) { p.shd = 0; p.inv = .5; return this.emit('block', p.i); } p.hp -= dmg; p.inv = 1.3; this.emit('hit', p.i, by, dmg); if (by >= 0 && by !== p.i) { this.stats[by].hit++; this.stats[by].dmg += dmg; } if (p.hp <= 0) { p.hp = 0; p.out = 2; p.q5 = this.tick; const k = p.by; if (k >= 0) this.stats[k].ko++; this.emit('ko', p.i, k); } }
  crack(X, Z) { const k = Z * TN + X, m = this.map[k]; if (m > 0 && m < 9) { this.map[k]--; if (this.map[k] <= 0) { this.map[k] = 0; this.emit('brk', 0, tx(X), .5, tx(Z)); if (this.rnd() < .3) this.drop(tx(X), tx(Z)); } else this.emit('chip', tx(X), tx(Z)); return true; } return false; }
  drop(x, z) { this.e.push({ id: this.eid++, ty: this.pick([90, 91, 92, 93]), s: 1, x, y: .5, z, r: 0, t: 12, o: -1 }); }
  blast(x, z, r, by, ex) { this.emit('boom', x, .5, z); for (const p of this.p) if (!p.out && hyp(p.x - x, p.z - z) < r + .3) this.hurt(p, 1, by, p.x - x, p.z - z); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const X = tc(x) + a, Z = tc(z) + b; if (X >= 0 && Z >= 0 && X < TN && Z < TN && hyp(tx(X) - x, tx(Z) - z) < r + .4) this.crack(X, Z); } for (const m of [...this.e]) if (m !== ex && m.ty === 51 && hyp(m.x - x, m.z - z) < r) { this.kill(m); this.blast(m.x, m.z, 1.5, m.o); } }
  update() {
    this.separate(R, .6);
    for (const e of [...this.e]) {
      if (!this.e.includes(e)) continue; e.t -= DT;
      if (e.ty === 50) { let hit = false; e.x += e.vx * DT; e.z += e.vz * DT;
        const B = TN * TC / 2; for (const [u, v] of [['x', 'vx'], ['z', 'vz']]) if (Math.abs(e[u]) > B - .1) { e[u] = Math.sign(e[u]) * (B - .1); e[v] *= -1; hit = true; } const X = tc(e.x), Z = tc(e.z);
        if (!hit && this.solid(X, Z)) { if (this.crack(X, Z)) { this.kill(e); this.emit('puff', e.x, e.z); continue; } const px = e.x - e.vx * DT, pz = e.z - e.vz * DT, sx = tc(px) !== X, sz = tc(pz) !== Z; if (sx || !sz) e.vx *= -1; if (sz || !sx) e.vz *= -1; e.x = px; e.z = pz; hit = true; }
        if (hit) { e.r = Math.atan2(e.vx, e.vz); if (++e.n > 1) { this.kill(e); this.emit('puff', e.x, e.z); continue; } this.emit('ting', e.x, e.z); }
        let dead = e.t <= 0; for (const p of this.p) if (!dead && !p.out && (p.i !== e.o || e.n > 0) && hyp(p.x - e.x, p.z - e.z) < R + .16) { this.hurt(p, 1, e.o, e.vx, e.vz); this.emit('puff', e.x, e.z); dead = true; } for (const m of this.e) if (!dead && m.ty === 51 && hyp(m.x - e.x, m.z - e.z) < .45) { this.kill(m); this.blast(m.x, m.z, 1.6, e.o); dead = true; } if (dead) this.kill(e); }
      else if (e.ty === 51) { if (e.a > 0) { e.a -= DT; if (e.a <= 0) e.s = 1; } else if (e.t <= 0 || this.p.some(p => !p.out && hyp(p.x - e.x, p.z - e.z) < .8)) { this.kill(e); this.blast(e.x, e.z, 1.6, e.o); } }
      else if (e.ty === 52) { e.y = e.t * 9; if (e.t <= 0) { this.kill(e); this.blast(e.x, e.z, 1.5, -1); } }
      else { e.r += 2 * DT; if (e.t <= 0) { this.kill(e); continue; } for (const p of this.p) if (!p.out && hyp(p.x - e.x, p.z - e.z) < .9) { if (e.ty === 90) { p.hp = Math.min(6, p.hp + 1); this.emit('heal', p.i); } else if (e.ty === 91) p.shd = 9; else if (e.ty === 92) p.str = 9; else p.spd = 8; this.stats[p.i].item++; this.emit('get', p.i, e.ty); this.kill(e); break; } }
    }
    if (!this.live) return; if ((this.itemT -= DT) <= 0) { this.itemT = 8; for (let k = 0; k < 12; k++) { const X = this.rnd() * TN | 0, Z = this.rnd() * TN | 0; if (!this.solid(X, Z) && !this.p.some(p => !p.out && hyp(p.x - tx(X), p.z - tx(Z)) < 2.4)) { this.drop(tx(X), tx(Z)); break; } } }
    if (this.clock > 60) { if (!this.met) this.emit('warn'); if ((this.met -= DT) <= 0) { this.met = Math.max(.35, 1.5 - (this.clock - 60) * .03); const q = this.pick(this.p.filter(p => !p.out)); if (q) this.e.push({ id: this.eid++, ty: 52, s: 0, x: clamp(q.x + (this.rnd() - .5) * 4, -LIM, LIM), y: 13, z: clamp(q.z + (this.rnd() - .5) * 4, -LIM, LIM), r: 0, t: 1.5, o: -1 }); } } // final con lluvia de chatarra avisada
    if (this.p.filter(p => !p.out).length <= 1 || this.clock >= this.dur) this.finish();
  }
  finalOrder() { return this.rankBy(p => p.out ? [0, p.q5] : [1, p.hp, this.stats[p.i].dmg]); }
}
