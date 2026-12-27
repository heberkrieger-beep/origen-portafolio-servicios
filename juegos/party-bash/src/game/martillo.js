// MARTILLAZO REAL — en la plaza del castillo brotan cascos: pegale a los de tu color.
import { Minigame, DT, A, B, hyp, clamp, angDiff } from './base.js';
export const MR = 7.3, MI = { MINE: 100, GOLD: 101, BOMB: 102 }; // 100 casco (o = color), 101 dorado, 102 abrojo
export const SPOTS = [[0, 0], ...Array.from({ length: 6 }, (_, k) => [Math.sin(k * 1.047) * 2.7, Math.cos(k * 1.047) * 2.7]), ...Array.from({ length: 12 }, (_, k) => [Math.sin(k * .5236 + .26) * 5.4, Math.cos(k * .5236 + .26) * 5.4])];
export class Martillo extends Minigame {
  get bot() { return 'martillo'; }
  setup() { this.dur = 60; this.next = .2; this.turn_ = 0; this.p.forEach((p, i) => { const a = (i + .5) / this.n * 6.283; Object.assign(p, { x: Math.sin(a) * 6.3, z: Math.cos(a) * 6.3, f: a + Math.PI }); }); }
  movePawn(p, inp, host) {
    this.timers(p); const edge = inp.b & ~p.pb, ok = this.can(p); p.pb = inp.b & 7; let ix = inp.x, iz = inp.y, m = hyp(ix, iz); if (m > 1) { ix /= m; iz /= m; m = 1; } if (!ok) ix = iz = m = 0;
    const max = (p.spd > 0 ? 7.4 : 5.8) * (p.an === 8 ? .35 : 1), dx = ix * max - p.vx, dz = iz * max - p.vz, d = hyp(dx, dz), k = p.stun > 0 ? 7 : p.g ? 52 : 20, s = d ? Math.min(1, k * DT / d) : 0; p.vx += dx * s; p.vz += dz * s; if (ok && p.an !== 8) this.turn(p, ix, iz, 16);
    if (ok && edge & B && p.g) { p.vy = 8.4; p.g = 0; if (host) this.emit('jump', p.i); }
    if (ok && edge & A && p.cd <= 0) { p.cd = .46; this.act(p, 8, .36); p.q0 = .14; if (host) { this.emit('swing', p.i); this.stats[p.i].thr++; } }
    if (p.q0 > 0 && (p.q0 -= DT) <= 0) { p.q0 = 0; if (host) this.smash(p); }
    p.vy -= 25 * DT; p.x += p.vx * DT; p.z += p.vz * DT; p.y += p.vy * DT; if (p.y <= 0) { p.y = 0; p.vy = 0; p.g = 1; } const r = hyp(p.x, p.z); if (r > MR) { p.x *= MR / r; p.z *= MR / r; }
    for (const e of this.e) if (e.ty === 102 && e.s === 1 && p.y < .4) { const ex = p.x - e.x, ez = p.z - e.z, q = hyp(ex, ez); if (q < .75 && q > 1e-4) { p.x = e.x + ex / q * .75; p.z = e.z + ez / q * .75; } }
  }
  smash(p) {
    const x = p.x + Math.sin(p.f) * 1.05, z = p.z + Math.cos(p.f) * 1.05, st = this.stats[p.i]; this.emit('stomp', p.i, x, z); let hit = 0;
    for (const e of [...this.e]) if (e.s === 1 && hyp(e.x - x, e.z - z) < 1.15) { hit = 1; let v = e.ty === 101 ? 3 : e.ty === 102 ? -2 : e.o === p.i ? 1 : -1; if (v > 0 && p.str > 0) v *= 2; p.sc = Math.max(0, p.sc + v); if (v > 0) { st.hit++; st.tiles++; } else st.fall++; if (e.ty === 101) { st.item++; if (this.rnd() < .35) p.spd = 6; else if (this.rnd() < .3) p.str = 6; } if (e.ty === 102) { p.stun = 1; this.act(p, 4, 1); } this.emit('squash', p.i, v, e.ty === 100 ? e.o : e.ty, e.x, e.z); this.e.splice(this.e.indexOf(e), 1); }
    for (const q of this.p) if (q !== p && q.inv <= 0 && q.y < 1 && hyp(q.x - x, q.z - z) < 1.1) { q.stun = .85; q.inv = 1.7; this.act(q, 4, .85); const a = Math.atan2(q.x - p.x, q.z - p.z); q.vx = Math.sin(a) * 9; q.vz = Math.cos(a) * 9; if (q.sc > 0) { q.sc--; } st.push++; this.emit('push', p.i, q.i); }
  }
  update() {
    this.separate(.42, .8); if (!this.live) return; const pace = 1 - Math.min(.55, this.clock / this.dur * .55); if ((this.next -= DT) <= 0) { this.next = .42 * pace; this.grow(pace); }
    for (const e of [...this.e]) { e.t -= DT; if (e.s === 0 && e.t < e.L - .5) e.s = 1; if (e.s === 1 && e.t < .3) e.s = 2; e.y = e.s === 0 ? -(e.t - e.L + .5) * 1.6 : e.s === 2 ? -(.3 - e.t) * 3 : 0; if (e.t <= 0) this.e.splice(this.e.indexOf(e), 1); }
    if (this.clock >= this.dur) this.finish();
  }
  grow(pace) { const f = SPOTS.map((_, k) => k).filter(k => !this.e.some(e => e.k === k) && !this.p.some(p => hyp(p.x - SPOTS[k][0], p.z - SPOTS[k][1]) < .8)); if (!f.length) return; const k = this.pick(f), r = this.rnd(), L = 2.9 * pace + .9, ty = r < .8 ? 100 : r < .9 ? 101 : 102; this.e.push({ id: this.eid++, ty, s: 0, x: SPOTS[k][0], y: -.8, z: SPOTS[k][1], r: this.rnd() * 6, t: L, L, k, o: ty === 100 ? this.turn_++ % this.n : -1 }); } // un casco por turno para cada color
  finalOrder() { return this.rankBy(p => [p.sc]); }
}
