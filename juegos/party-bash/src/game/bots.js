// Bots: ven lo mismo que un jugador, con retraso de reacción y puntería según dificultad. No tienen poderes.
import { A, B, X, hyp, angDiff, clamp } from './base.js';
import { CR, HALF, GAP } from './crates.js';
import { N, TI } from './tiles.js';
export const LEVELS = { facil: { every: .42, aim: .5, dodge: .25, smart: .45, drive: .8 }, normal: { every: .24, aim: .36, dodge: .6, smart: .75, drive: .95 }, dificil: { every: .11, aim: .13, dodge: .88, smart: 1, drive: 1 } };
import { BOTS2 } from './bots2.js';
const R = Math.random;
export class Bot {
  constructor(i, level = 'normal') { this.i = i; this.k = LEVELS[level] || LEVELS.normal; this.t = R() * .3; this.o = { x: 0, y: 0, b: 0, ax: 0, ay: 0 }; this.hold = 0; this.wx = this.wz = 0; }
  think(sim, dt = 1 / 60) {
    const p = sim.p[this.i]; if (!sim.live || p.out) { this.o.b = 0; return this.o; }
    this.t -= dt; if (this.t <= 0) { this.t = this.k.every * (.7 + R() * .6); this.o.b &= ~(B | X); this[sim.bot](sim, p); }
    if (this.hold > 0 && (this.hold -= dt) <= 0) this.o.b &= ~A; return this.o;
  }
  go(p, x, z, stop = 0) { const dx = x - p.x, dz = z - p.z, d = hyp(dx, dz); if (d < stop + .05) { this.o.x = this.o.y = 0; return d; } const v = this.k.drive; this.o.x = dx / d * v; this.o.y = dz / d * v; return d; }
  crates(s, p) {
    const o = this.o, k = this.k, foes = s.p.filter(q => q !== p && !q.out); o.ax = o.ay = 0; const held = p.c && s.e.find(c => c.id === p.c);
    for (const c of s.e) { // peligros
      if (c.ty < 10 && (c.s === 3 || c.s === 4) && c.o !== p.i) { const dx = p.x - c.x, dz = p.z - c.z, v = hyp(c.vx, c.vz), al = (dx * c.vx + dz * c.vz) / (v || 1), off = Math.abs(dx * c.vz - dz * c.vx) / (v || 1); if (v > 3 && al > 0 && al < v * .55 && off < 1 && R() < k.dodge) { const sd = (dx * c.vz - dz * c.vx) > 0 ? 1 : -1; o.x = c.vz / v * sd; o.y = -c.vx / v * sd; if (p.g) o.b |= B; return this.safe(s, p); } }
      if (c.ty === CR.BOMB && c.t > 0 && c.t < 1.7 && c.s !== 2 && hyp(c.x - p.x, c.z - p.z) < 3.1 && R() < k.dodge + .15) { this.go(p, p.x * 2 - c.x, p.z * 2 - c.z); return this.safe(s, p); }
      if (c.ty < 10 && !c.s && hyp(c.x - p.x, c.z - p.z) < 1 && R() < k.dodge) { this.go(p, p.x * 2 - c.x + .1, p.z * 2 - c.z); return this.safe(s, p); }
    }
    const near = foes.map(q => [hyp(q.x - p.x, q.z - p.z), q]).sort((a, b) => a[0] - b[0]); if (!near.length) return;
    if (held) {
      let q = near[0][1]; if (k.smart > .7) for (const [d, f] of near) if (d < 7.5 && f.hp < q.hp && f.inv <= 0) q = f; const d = hyp(q.x - p.x, q.z - p.z);
      if (this.hold > 0) { this.aimAt(p, q, d); return; } this.go(p, q.x, q.z, 3.2);
      if ((d < 6.8 || held.ty === CR.BOMB && held.t < 1.9) && q.inv < .5 && R() < .06 + k.smart * .2) { this.aimAt(p, q, d); o.b |= A; this.hold = .1 + R() * .25; } else o.b &= ~A; return this.safe(s, p);
    }
    const [d, q] = near[0];
    if (d < 1.6 && p.cd <= 0 && q.inv <= 0 && R() < .15 + k.smart * .3) { this.go(p, q.x, q.z); if (Math.abs(angDiff(Math.atan2(q.x - p.x, q.z - p.z), p.f)) < .8) o.b |= X; return this.safe(s, p); }
    let b = 1e9, g = null; for (const c of s.e) { let w = hyp(c.x - p.x, c.z - p.z); if (c.ty >= 10) w += c.ty === 10 ? 2.5 : c.ty === 11 ? (p.hp < 6 ? -2 : 6) : 0; else if (c.s === 1) w += c.ty === CR.HEAL ? (p.hp < 5 ? -5 : 5) : c.ty === CR.LUCKY ? -1.5 : c.ty === CR.BOMB && c.t > 0 ? 50 : 0; else continue; if (!s.floor(c.x, c.z)) continue; const om = Math.min(...foes.map(f => hyp(f.x - c.x, f.z - c.z))); if (c.ty === 10 && p.hp < 6) w -= 1.5; if (om < w) w += 1.5 * k.smart; if (w < b) { b = w; g = c; } }
    if (g) { const dd = this.go(p, g.x, g.z); if (g.ty < 10 && dd < 1.55) { if (o.b & A) o.b &= ~A; else { o.b |= A; this.hold = .05; } } } else this.go(p, Math.sin(this.i * 2) * 2, Math.cos(this.i * 2) * 2);
    this.safe(s, p);
  }
  aimAt(p, q, d) { const t = d / 13, e = (R() - .5) * 2 * this.k.aim, a = Math.atan2(q.x + q.vx * t * this.k.smart - p.x, q.z + q.vz * t * this.k.smart - p.z) + e; this.o.ax = Math.sin(a); this.o.ay = Math.cos(a); }
  safe(s, p) { const o = this.o, L = s.half - .9, t = .32; for (const [u, v, w, ou, ov] of [['x', 'z', 'vx', 'x', 'y'], ['z', 'x', 'vz', 'y', 'x']]) { const nx = p[u] + p[w] * t; if (Math.abs(nx) > L && (s.small || Math.abs(p[v]) < GAP + .8) || s.small === 1 && Math.abs(p[u]) > 4.4) { if (R() < .55 + this.k.smart * .45) o[ou] = -Math.sign(p[u]); } } }
  ice(s, p) {
    const o = this.o, k = this.k, t = .5 + k.smart * .35, fx = p.x + p.vx * t, fz = p.z + p.vz * t, foes = s.p.filter(q => q !== p && !q.out), c = s.cell(p.x, p.z), safe = (x, z) => { const q = s.cell(x, z); return q >= 0 && s.cells[q] === 0; };
    if (!safe(fx, fz) || c > 0 && s.cells[c] === 1) { if (R() < .5 + k.smart * .5) { o.b &= ~A; this.hold = 0; let b = 1e9, g = [0, 0]; for (let a = 0; a < 8; a++) for (const r of [1.6, 3]) { const x = p.x + Math.sin(a * .785) * r, z = p.z + Math.cos(a * .785) * r; if (safe(x, z)) { const w = hyp(x, z) * .5 + r * .3 - (Math.sin(a * .785) * p.vx + Math.cos(a * .785) * p.vz) * .15; if (w < b) { b = w; g = [x, z]; } } } this.go(p, g[0], g[1]); return; } }
    const it = s.e.find(e => hyp(e.x - p.x, e.z - p.z) < 4.5 && safe(e.x, e.z)); let q = null, b = 1e9; for (const f of foes) { const w = hyp(f.x - p.x, f.z - p.z) - hyp(f.x, f.z) * .55 * k.smart + (f.shd > 0 || f.str > 0 ? 3 : 0); if (w < b) { b = w; q = f; } } if (!q) return this.go(p, 0, 0);
    if (it && R() < .7 && !p.ch) return void this.go(p, it.x, it.z);
    const d = hyp(q.x - p.x, q.z - p.z), lead = d / 12 * k.smart, qx = q.x + q.vx * lead, qz = q.z + q.vz * lead;
    if (hyp(p.x, p.z) > hyp(q.x, q.z) + 1.2 && k.smart > .6 && !p.ch) { const a = Math.atan2(q.x, q.z); this.go(p, Math.sin(a + Math.PI * .6) * 1.5, Math.cos(a + Math.PI * .6) * 1.5); return; } // buscar el centro: pegar hacia afuera
    this.go(p, qx, qz); const e = (R() - .5) * 2 * k.aim * .7, x = o.x, y = o.y; o.x = x * Math.cos(e) + y * Math.sin(e); o.y = y * Math.cos(e) - x * Math.sin(e);
    if (p.cd <= 0 && !p.ch && d < 5.5 && this.hold <= 0) { o.b |= A; this.hold = d < 2.5 ? .12 : .2 + R() * .4; }
  }
  tiles(s, p) {
    const o = this.o, k = this.k, best = { v: -1e9 }, lead = s.p.reduce((a, q) => q !== p && q.sc > (a?.sc ?? -1) ? q : a, null), trap = new Set(s.e.filter(e => e.ty === TI.TRAP).map(e => e.o * N + e.r)), item = new Map(s.e.filter(e => e.ty !== TI.TRAP).map(e => [e.o * N + e.r, 3.5]));
    const val = c => { const w = s.own[c]; let v = w === p.i ? -.15 : s.lock[c] > 0 ? -.3 : (w < 0 ? 1 : w === lead?.i ? 1.5 : 1.25) * s.mul[c]; if (trap.has(c)) v -= 6 * k.smart; if (item.has(c)) v += item.get(c); return v; };
    const seen = []; const dfs = (x, z, d, v, first) => { if (!d) { v += R() * (1.25 - k.smart) * 6; if (v > best.v) { best.v = v; best.d = first; } return; } for (let u = 0; u < 8; u++) { const a = (u + this.i * 3 + s.tick) % 8, dx = [0, 1, 1, 1, 0, -1, -1, -1][a], dz = [1, 1, 0, -1, -1, -1, 0, 1][a], nx = x + dx, nz = z + dz; if (nx < 0 || nz < 0 || nx >= N || nz >= N) continue; const c = nz * N + nx; if (d === 3 && s.taken(p, nx, nz)) continue; const nv = seen.includes(c) ? -.2 : val(c); seen.push(c); dfs(nx, nz, d - 1, v + nv * (.7 + d * .1), first || [dx, dz]); seen.pop(); } };
    dfs(p.q2, p.q3, 3, 0, null);
    let far = null, fd = 1e9; if (best.v < 1.2) { s.own.forEach((w, c) => { if (w !== p.i && !(s.lock[c] > 0) && !trap.has(c)) { const d = Math.max(Math.abs(c % N - p.q2), Math.abs((c / N | 0) - p.q3)) - s.mul[c] * .5; if (d < fd) { fd = d; far = c; } } }); if (far !== null) best.d = [Math.sign(far % N - p.q2), Math.sign((far / N | 0) - p.q3)]; }
    if (best.d) { const m = hyp(...best.d) || 1; o.x = best.d[0] / m; o.y = best.d[1] / m; }
    if (p.dcd <= 0 && !p.ch) { let n = 0; for (const q of s.p) if (q !== p && Math.abs(q.q2 - p.q2) <= 1 && Math.abs(q.q3 - p.q3) <= 1) n += 2; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const x = p.q2 + a, z = p.q3 + b; if (x >= 0 && z >= 0 && x < N && z < N && s.own[z * N + x] !== p.i) n += .6; } if (n > 4.2 && R() < k.smart) { o.b |= A; this.hold = .08; } }
  }
}
Object.assign(Bot.prototype, BOTS2, { sala() {}, jefe(s, p) { if (!p.i) this.crates(s, p); } }); // el jefe se mueve solo desde sus reglas
