// DERRAPE ORBITAL — circuito corto flotante, vista de arriba, siete vueltas. Si te salís de la pista, caés.
import { Minigame, DT, A, B, hyp, clamp, angDiff } from './base.js';
export const LAPS = 7, W = 2.15, RI = { FUEL: 60, PULSE: 61, GEL: 62, PUDDLE: 63, COMET: 64 };
const C = [[-1.5, 7.2], [5, 7.4], [10.6, 6.2], [12.4, 1.6], [8.4, -.6], [10.4, -5.4], [6.4, -7.8], [.8, -4.2], [-3.4, -7.6], [-9, -7.2], [-12.4, -3.2], [-8.6, .4], [-11.8, 4.4], [-7.6, 7.4]];
export const NP = 224; // línea central: curva suavizada (sin horquillas imposibles) y puntos a igual distancia
export const PTS = (() => {
  let q = Array.from({ length: 560 }, (_, k) => { const u = k / 560 * C.length, i = Math.floor(u), t = u - i, P = j => C[(i + j + C.length) % C.length], [a, b, c, d] = [P(-1), P(0), P(1), P(2)]; return [0, 1].map(q => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3)); });
  for (let n = 0; n < 1700; n++) q = q.map((p, k) => { const a = q[(k + 1) % 560], b = q[(k + 559) % 560]; return [p[0] * .5 + (a[0] + b[0]) * .25, p[1] * .5 + (a[1] + b[1]) * .25]; });
  const L = [0]; for (let k = 1; k <= 560; k++) L.push(L[k - 1] + hyp(q[k % 560][0] - q[k - 1][0], q[k % 560][1] - q[k - 1][1])); const o = []; let j = 0; for (let k = 0; k < NP; k++) { const d = k / NP * L[560]; while (L[j + 1] < d) j++; const t = (d - L[j]) / (L[j + 1] - L[j]), a = q[j], b = q[(j + 1) % 560]; o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } return o;
})();
export const DIR = PTS.map((p, k) => { const a = PTS[(k + 2) % NP], b = PTS[(k - 2 + NP) % NP]; return Math.atan2(a[0] - b[0], a[1] - b[1]); });
export const PADS = [30, 92, 160].map(k => [...PTS[k], DIR[k], k]), CUT = { a: 116, b: 177, w: 1.15, P: PTS[116], Q: PTS[177] }; // atajo que aparece y desaparece
const near = (x, z, g) => { let b = 1e9, r = 0; const lo = g < 0 ? 0 : g - 26, n = g < 0 ? NP : 53; for (let j = 0; j < n; j++) { const k = (lo + j + NP) % NP, d = (PTS[k][0] - x) ** 2 + (PTS[k][1] - z) ** 2; if (d < b) { b = d; r = k; } } return [r, Math.sqrt(b)]; };
export const cutState = c => { const t = ((c % 13) + 13) % 13; return t < 6 ? 1 : t < 7.5 ? 2 : 0; };
export class Carrera extends Minigame {
  get bot() { return 'carrera'; }
  setup() { this.dur = 120; this.done = []; this.itemT = 2; this.com = 14; this.p.forEach((p, i) => { const k = (NP - 5 - (i >> 1) * 7) % NP, s = i % 2 ? .85 : -.85, d = DIR[k]; Object.assign(p, { x: PTS[k][0] + Math.cos(d) * s, z: PTS[k][1] - Math.sin(d) * s, f: d, q0: k, q1: k - NP, q2: 1, hp: 0 }); }); }
  // q0 índice de pista · q1 avance total · q2 turbo (0-1) · q3 objeto guardado · q4 derrape · sc vueltas
  onCut(x, z) { if (!cutState(this.clock)) return false; const { P, Q, w } = CUT, dx = Q[0] - P[0], dz = Q[1] - P[1], L = dx * dx + dz * dz, t = clamp(((x - P[0]) * dx + (z - P[1]) * dz) / L, 0, 1); return hyp(x - P[0] - dx * t, z - P[1] - dz * t) < w ? t : false; }
  movePawn(p, inp, host) {
    this.timers(p); if (p.out === 2) return; if (p.out === 1) { p.vy -= 22 * DT; p.y += p.vy * DT; p.x += p.vx * DT; p.z += p.vz * DT; return; }
    const ok = p.stun <= 0 && p.frz <= 0, end = p.sc >= LAPS; p.pb = inp.b & 7; let ix = inp.x, iz = inp.y, m = Math.min(1, hyp(ix, iz)); if (end) { const k = (Math.round(p.q0) + 9) % NP; ix = PTS[k][0] - p.x; iz = PTS[k][1] - p.z; m = .5; } if (!ok) m = 0;
    const turbo = ok && !end && inp.b & A && p.q2 > .02, max = (turbo ? 12.4 : 9) * (p.dash > 0 ? 1.35 : 1) * (end ? .5 : 1);
    if (m > .15) { const d = angDiff(Math.atan2(ix, iz), p.f); p.f += clamp(d, -4.1 * DT, 4.1 * DT); const go = Math.max(.25, Math.cos(d)) * m; p.vx += Math.sin(p.f) * go * 21 * DT * (turbo ? 1.35 : 1); p.vz += Math.cos(p.f) * go * 21 * DT * (turbo ? 1.35 : 1); }
    const fx = Math.sin(p.f), fz = Math.cos(p.f), al = p.vx * fx + p.vz * fz, lx = p.vx - fx * al, lz = p.vz - fz * al, sl = hyp(lx, lz), grip = p.stun > 0 ?   .8 : 4.3; p.vx -= lx * grip * DT; p.vz -= lz * grip * DT; p.q4 = sl;
    const v = hyp(p.vx, p.vz), dr = m > .15 ? .9 : 1.9; p.vx *= 1 - dr * DT; p.vz *= 1 - dr * DT; if (v > max) { const k = Math.max(max / v, 1 - 4 * DT); p.vx *= k; p.vz *= k; }
    p.q2 = clamp(p.q2 + (turbo ? -.62 * DT : sl > 2.4 && v > 5 ? .28 * DT : .02 * DT), 0, 1); p.ch = turbo ? 1 : 0; p.x += p.vx * DT; p.z += p.vz * DT; p.y = Math.max(0, p.y + p.vy * DT); if (p.y > 0) p.vy -= 22 * DT;
    const [k] = near(p.x, p.z, Math.round(p.q0) % NP); p.q0 = k;
  }
  update() {
    if (this.clock < 0) return; const bump = (a, b) => { let dx = b.x - a.x, dz = b.z - a.z, d = hyp(dx, dz); if (d >= 1.12) return; if (d < 1e-4) { dx = 1; d = 1; } const nx = dx / d, nz = dz / d, o = (1.12 - d) / 2; a.x -= nx * o; a.z -= nz * o; b.x += nx * o; b.z += nz * o; const vn = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz; if (vn <= 0) return; const J = vn * .85; a.vx -= nx * J; a.vz -= nz * J; b.vx += nx * J; b.vz += nz * J; if (vn > 2) { this.emit('bump', (a.x + b.x) / 2, (a.z + b.z) / 2, Math.round(vn), a.i, b.i); const w = hyp(a.vx, a.vz) > hyp(b.vx, b.vz) ? [b, a] : [a, b]; w[0].by = w[1].i; w[0].byT = 3; this.stats[w[1].i].push++; } };
    for (let i = 0; i < this.n; i++) for (let j = i + 1; j < this.n; j++) if (!this.p[i].out && !this.p[j].out) bump(this.p[i], this.p[j]);
    for (const p of this.p) {
      const st = this.stats[p.i]; if (p.out === 1) { if (p.y < -9) this.back(p); continue; } if (p.out) continue;
      const cut = this.onCut(p.x, p.z), k = near(p.x, p.z, cut !== false ? -1 : p.q0), idx = cut !== false && k[1] > W ? Math.round(CUT.a + (CUT.b - CUT.a) * cut) : k[0]; p.q0 = idx; const old = ((p.q1 % NP) + NP) % NP; let d = idx - old; if (d > NP / 2) d -= NP; if (d < -NP / 2) d += NP; p.q1 += d;
      const lap = Math.floor(p.q1 / NP); if (lap > p.sc && p.sc < LAPS) { p.sc = lap; if (lap >= LAPS) { this.done.push(p.i); p.q5 = this.tick; this.act(p, 5, 9); this.emit('meta', p.i, this.done.length); } else this.emit('lap', p.i, lap); }
      if (cut === false && k[1] > W + .28 && p.y < .4) { p.out = 1; p.vy = 0; st.fall++; if (p.by >= 0) st && this.stats[p.by].ko++; this.emit('fall', p.i, p.by); continue; }
      for (const [x, z, f] of PADS) if (p.dash <= 0 && p.dcd <= 0 && hyp(p.x - x, p.z - z) < 1.25 && Math.cos(angDiff(f, Math.atan2(p.vx, p.vz))) > .3) { p.dash = .55; p.dcd = .8; const v = 13; p.vx = Math.sin(f) * v; p.vz = Math.cos(f) * v; this.emit('pad', p.i); }
      if (p.pb & B && p.q3 && p.stun <= 0) { const it = p.q3; p.q3 = 0; if (it === 61) { this.emit('pulse', p.i); for (const q of this.p) if (q !== p && !q.out) { const dx = q.x - p.x, dz = q.z - p.z, D = hyp(dx, dz) || 1; if (D < 3.6) { q.vx += dx / D * 9; q.vz += dz / D * 9; q.stun = .35; q.by = p.i; q.byT = 3; this.act(q, 4, .4); st.hit++; } } } else { this.e.push({ id: this.eid++, ty: 63, s: 1, x: p.x - Math.sin(p.f) * 1.3, y: 0, z: p.z - Math.cos(p.f) * 1.3, r: 0, t: 9, o: p.i }); this.emit('drop', p.i); } st.thr++; }
    }
    if ((this.itemT -= DT) <= 0) { this.itemT = 2.1; if (this.e.filter(e => e.ty < 63).length < 6) { const k = this.rnd() * NP | 0, s = (this.rnd() - .5) * 2.2, d = DIR[k], x = PTS[k][0] + Math.cos(d) * s, z = PTS[k][1] - Math.sin(d) * s; if (!this.p.some(p => hyp(p.x - x, p.z - z) < 2.5)) this.e.push({ id: this.eid++, ty: this.pick([60, 60, 60, 61, 62]), s: 1, x, y: .6, z, r: 0, t: 14, o: -1 }); } }
    if ((this.com -= DT) <= 0) { this.com = 9; const k = this.rnd() * NP | 0; this.e.push({ id: this.eid++, ty: 64, s: 0, x: PTS[k][0], y: 16, z: PTS[k][1], r: 0, t: 1.9, o: -1 }); }
    for (const e of [...this.e]) { e.t -= DT; e.r += 2 * DT; if (e.ty === 64) { e.y = e.t * 8; if (e.t <= 0) { this.emit('boom', e.x, .4, e.z); for (const p of this.p) if (!p.out && hyp(p.x - e.x, p.z - e.z) < 1.7) { const dx = p.x - e.x, dz = p.z - e.z, d = hyp(dx, dz) || 1; p.vx = dx / d * 6; p.vz = dz / d * 6; p.stun = .8; p.vy = 4; p.y = .05; this.act(p, 4, .8); } this.kill(e); } continue; }
      if (e.t <= 0) { this.kill(e); continue; } for (const p of this.p) if (!p.out && p.y < .8 && p.sc < LAPS && hyp(p.x - e.x, p.z - e.z) < (e.ty === 63 ? .85 : 1)) { if (e.ty === 63) { if (e.t > 8.4 && p.i === e.o || p.stun > 0) continue; p.stun = .75; this.act(p, 4, .8); p.by = e.o; p.byT = 3; this.stats[e.o].hit++; this.emit('slip', p.i); } else if (e.ty === 60) { p.q2 = Math.min(1, p.q2 + .4); this.stats[p.i].coin++; this.emit('get', p.i, 60); } else { if (p.q3) continue; p.q3 = e.ty; this.stats[p.i].item++; this.emit('get', p.i, e.ty); } this.kill(e); break; } }
    if (this.done.length && !this.endAt) this.endAt = this.clock + 12; if (this.done.length >= this.n || this.endAt && this.clock > this.endAt || this.clock >= this.dur) this.finish();
  }
  kill(o) { const i = this.e.indexOf(o); if (i >= 0) this.e.splice(i, 1); }
  back(p) { const k = ((Math.round(p.q1) % NP) + NP) % NP; Object.assign(p, { x: PTS[k][0], z: PTS[k][1], y: 0, vx: 0, vy: 0, vz: 0, f: DIR[k], out: 0, stun: .25, inv: 1.5, q0: k, q2: Math.max(p.q2, .35), by: -1 }); this.emit('back', p.i); }
  place(i) { const s = this.p.map(p => [p.sc >= LAPS ? 1e9 - p.q5 : p.q1, p.i]).sort((a, b) => b[0] - a[0]); return s.findIndex(x => x[1] === i); }
  finalOrder() { return this.rankBy(p => p.sc >= LAPS ? [1, -p.q5] : [0, p.q1]); }
}
