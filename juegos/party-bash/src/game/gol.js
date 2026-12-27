// CHAPA Y GOL — autitos chocadores que se deslizan defendiendo su arco. Cinco vidas; gana el último con resistencia.
import { Minigame, DT, A, B, hyp, clamp, angDiff } from './base.js';
export const GH = 8, GO = 4.9, BT = { NORMAL: 70, FAST: 71, HEAVY: 72, ICE: 73, SPLIT: 74, BOMB: 75 }, GI = { WIDE: 80, WALL: 81, TURBO: 82 };
// lado de cada jugador: normal hacia adentro (n) y eje por donde se desliza (e)
export const SIDE = [{ n: [0, -1], e: [1, 0] }, { n: [0, 1], e: [-1, 0] }, { n: [1, 0], e: [0, 1] }, { n: [-1, 0], e: [0, -1] }];
const BR = .42, LINE = GH - 1.15, SP = { 70: 1, 71: 1.35, 72: .8, 73: 1, 74: 1, 75: .95 };
export class Gol extends Minigame {
  get bot() { return 'gol'; }
  setup() { this.dur = 110; this.nx = .4; this.itemT = 9; this.p.forEach((p, i) => { const s = SIDE[i]; Object.assign(p, { hp: 5, x: -s.n[0] * LINE, z: -s.n[1] * LINE, f: Math.atan2(s.n[0], s.n[1]) }); }); }
  // q0 posición sobre el riel · q1 adelanto · q2 pelota imantada (id) · str auto ancho · shd arco cerrado
  half(p) { return p.str > 0 ? 1.75 : 1.1; }
  movePawn(p, inp, host) {
    this.timers(p); const s = SIDE[p.i]; if (p.out) { p.y -= p.y > -6 ? DT * 5 : 0; if (p.y < -5) p.out = 2; return; }
    const ok = this.can(p), edge = inp.b & ~p.pb; p.pb = inp.b & 7; const st = ok ? clamp(inp.x * s.e[0] + inp.y * s.e[1], -1, 1) : 0, max = p.spd > 0 ? 13 : 9.5;
    p.vx += clamp(st * max - p.vx, -(st ? 42 : 20) * DT, (st ? 42 : 20) * DT); const L = GO - this.half(p) * .55; p.q0 += p.vx * DT; if (Math.abs(p.q0) > L) { p.q0 = Math.sign(p.q0) * L; p.vx *= -.35; }
    if (ok && edge & A && p.cd <= 0) { p.dash = .2; p.cd = .75; this.act(p, 6, .3); if (host) { this.emit('ram', p.i); this.stats[p.i].thr++; } }
    p.q1 += ((p.dash > 0 ? 1.25 : 0) - p.q1) * Math.min(1, DT * (p.dash > 0 ? 22 : 9)); p.ch = ok && inp.b & B && !p.dcd ? Math.min(1, p.ch + DT) : 0;
    p.x = s.e[0] * p.q0 - s.n[0] * (LINE - p.q1); p.z = s.e[1] * p.q0 - s.n[1] * (LINE - p.q1); p.f = Math.atan2(s.n[0], s.n[1]) - clamp(p.vx * .02, -.22, .22); p.y = 0;
  }
  spawn() {
    const al = this.p.filter(p => !p.out); if (!al.length) return; if (!this.bag?.length) this.bag = al.map(p => p.i).sort(() => this.rnd() - .5); let q = this.p[this.bag.pop()]; if (q.out) q = this.pick(al); const s = SIDE[q.i], r = this.rnd(), late = this.clock > 25;
    const ty = !late ? (r < .75 ? 70 : r < .9 ? 71 : 72) : r < .4 ? 70 : r < .55 ? 71 : r < .68 ? 72 : r < .79 ? 73 : r < .9 ? 74 : 75, a = Math.atan2(-s.n[0], -s.n[1]) + (this.rnd() - .5) * .8; this.ball(ty, 0, 0, a, 1.1); this.emit('launch', ty, a);
  }
  ball(ty, x, z, a, wait = 0, o = -1) { const v = this.pace() * SP[ty]; this.e.push({ id: this.eid++, ty, s: wait ? 0 : 1, x, y: BR, z, vx: Math.sin(a) * v, vz: Math.cos(a) * v, r: a, t: wait, o }); }
  pace() { return 6.6 + Math.min(6, Math.max(0, this.clock) * .065); }
  update() {
    if (!this.live) return; const balls = this.e.filter(b => b.ty < 80), ll = this.opts.mod === 'lluvia', want = ll ? 6 : Math.min(6, 2 + Math.floor(this.clock / 13)); if (balls.length < want && (this.nx -= DT) <= 0) { this.nx = ll ? .4 : .9; this.spawn(); }
    if ((this.itemT -= DT) <= 0 && !this.e.some(e => e.ty >= 80)) { this.itemT = 11; const a = this.rnd() * 6.28, r = 2 + this.rnd() * 1.8; this.e.push({ id: this.eid++, ty: this.pick([80, 81, 82]), s: 1, x: Math.sin(a) * r, y: .6, z: Math.cos(a) * r, r: 0, t: 12, o: -1 }); }
    for (const b of [...this.e]) { if (b.ty >= 80) { b.t -= DT; if (b.t <= 0) this.kill(b); } else this.stepBall(b); }
    if (this.p.filter(p => !p.out).length <= 1 || this.clock >= this.dur) this.finish();
  }
  kill(o) { const i = this.e.indexOf(o); if (i >= 0) this.e.splice(i, 1); }
  stepBall(b) {
    if (!b.s) { if ((b.t -= DT) <= 0) { b.s = 1; b.t = 0; this.emit('shot', b.x, b.z); } return; }
    const h = b.s === 2 && this.p[b.o]; if (h) { // imantada al paragolpes
      const s = SIDE[h.i]; b.t -= DT; if (h.ch > 0 && b.t > 0 && !h.out && h.stun <= 0) { b.x = h.x + s.n[0] * 1.15; b.z = h.z + s.n[1] * 1.15; return; } b.s = 1; h.q2 = 0; h.dcd = 1.2; const a = Math.atan2(s.n[0], s.n[1]) + clamp(h.vx * .07, -.75, .75) * (s.e[0] * s.n[1] - s.e[1] * s.n[0] > 0 ? 1 : -1), v = this.pace() * 1.75; b.vx = Math.sin(a) * v; b.vz = Math.cos(a) * v; this.emit('kickball', h.i, b.x, b.z); this.stats[h.i].thr++;
    }
    const T = this.pace() * SP[b.ty]; let v = hyp(b.vx, b.vz) || 1, k = v > T ? 1 - Math.min(.9, 1.1 * DT) : 1 + Math.min(1, 2 * DT) * (T / v - 1); if (v * k < T && v > T) k = T / v; b.vx *= k; b.vz *= k; b.x += b.vx * DT; b.z += b.vz * DT; b.r += v * DT;
    for (const e of this.e) if (e.ty >= 80 && b.o >= 0 && hyp(e.x - b.x, e.z - b.z) < 1) { const p = this.p[b.o]; if (!p.out) { if (e.ty === 80) p.str = 9; else if (e.ty === 81) p.shd = 7; else p.spd = 9; this.stats[b.o].item++; this.emit('get', b.o, e.ty); this.kill(e); } break; }
    // esquinas a 45°
    const ax = Math.abs(b.x), az = Math.abs(b.z), D = (GH + GO) - BR * 1.41; if (ax + az > D) { const nx = -Math.sign(b.x) * .7071, nz = -Math.sign(b.z) * .7071, o = (ax + az - D) * .7071; b.x += nx * o; b.z += nz * o; const vn = b.vx * nx + b.vz * nz; if (vn < 0) { b.vx -= 2 * vn * nx; b.vz -= 2 * vn * nz; this.emit('boing', b.x, b.z); } }
    for (const p of this.p) { // autos
      if (p.out) continue; const s = SIDE[p.i], H = this.half(p) - .45, dx = b.x - p.x, dz = b.z - p.z, u = clamp(dx * s.e[0] + dz * s.e[1], -H, H), cx = p.x + s.e[0] * u, cz = p.z + s.e[1] * u, ex = b.x - cx, ez = b.z - cz, d = hyp(ex, ez), R = BR + .62; if (d >= R) continue;
      if (b.ty === 75) { this.boom(b, p.i); return; }
      let n = Math.atan2(ex, ez); const nx = Math.sin(n), nz = Math.cos(n), rel = b.vx * nx + b.vz * nz - (p.vx * (s.e[0] * nx + s.e[1] * nz)); b.x = cx + nx * R; b.z = cz + nz * R; if (rel > 0) continue;
      if (p.ch > 0 && p.q2 === 0 && nx * s.n[0] + nz * s.n[1] > .5 && b.ty !== 72) { b.s = 2; b.o = p.i; b.t = 1.3; p.q2 = b.id; this.emit('magnet', p.i); return; }
      const fr = Math.atan2(s.n[0], s.n[1]), off = clamp((dx * s.e[0] + dz * s.e[1]) / this.half(p), -1, 1), sg = s.e[0] * s.n[1] - s.e[1] * s.n[0] > 0 ? 1 : -1; // el punto de contacto decide el ángulo
      let vx = b.vx - 2 * (b.vx * nx + b.vz * nz) * nx, vz = b.vz - 2 * (b.vx * nx + b.vz * nz) * nz, a = Math.atan2(vx, vz); a = fr + clamp(angDiff(a, fr) * .55 + off * .62 * sg + p.vx * .02 * sg, -1.15, 1.15); const kick = p.dash > 0, sp = Math.max(T, hyp(b.vx, b.vz)) * (kick ? 1.7 : 1.04); b.vx = Math.sin(a) * Math.min(sp, 21); b.vz = Math.cos(a) * Math.min(sp, 21); b.o = p.i;
      this.stats[p.i].hit += kick ? 1 : 0; this.stats[p.i].push++; this.emit(kick ? 'kickball' : 'tap', p.i, b.x, b.z); if (b.ty === 72) { p.vx += -off * 5; p.stun = kick ? 0 : .18; } if (b.ty === 73 && p.frz <= 0 && !kick) { p.frz = .9; p.vx = 0; this.emit('ice', p.i); b.ty = 70; }
      if (b.ty === 74) { b.ty = 70; for (const q of [-.5, .5]) this.ball(70, b.x, b.z, a + q, 0, p.i); this.emit('split', b.x, b.z); } break;
    }
    for (let i = 0; i < 4; i++) { // línea de gol o pared
      const s = SIDE[i], w = -(b.x * s.n[0] + b.z * s.n[1]), t = b.x * s.e[0] + b.z * s.e[1]; if (Math.abs(t) > GO + .3) continue; const p = this.p[i], open = p && !p.out && p.shd <= 0;
      if (!open) { if (w > GH - BR) { const vn = b.vx * s.n[0] + b.vz * s.n[1]; if (vn < 0) { b.vx -= 2 * vn * s.n[0]; b.vz -= 2 * vn * s.n[1]; b.vx += (this.rnd() - .5) * .8; b.vz += (this.rnd() - .5) * .8; this.emit('boing', b.x, b.z); } b.x += s.n[0] * (w - GH + BR); b.z += s.n[1] * (w - GH + BR); } }
      else if (w > GH + .5) { this.kill(b); if (p.q2 === b.id) p.q2 = 0; p.hp--; const by = b.o === i ? -1 : b.o; if (by >= 0) { this.stats[by].dmg++; this.stats[by].coin++; } this.act(p, 4, .7); this.emit('goal', i, by, b.x, b.z); if (p.hp <= 0) { p.out = 1; p.q5 = this.tick; if (by >= 0) this.stats[by].ko++; this.emit('ko', i, by); } return; }
    }
    if (ax > GH + 3 || az > GH + 3) this.kill(b);
    if (b.s === 1) { if (Math.abs(b.vx) < .6 && Math.abs(b.vz) > 3) b.vx += Math.sign(b.x || 1) * -.05; if (Math.abs(b.vz) < .6 && Math.abs(b.vx) > 3) b.vz += Math.sign(b.z || 1) * -.05; }
  }
  boom(b, by) { this.kill(b); this.emit('boom', b.x, .6, b.z); for (const p of this.p) if (!p.out && hyp(p.x - b.x, p.z - b.z) < 2.6) { p.stun = .8; p.vx = (this.rnd() < .5 ? -1 : 1) * 9; this.act(p, 4, .7); } for (const o of this.e) if (o.ty < 80 && o.s === 1) { const dx = o.x - b.x, dz = o.z - b.z, d = hyp(dx, dz) || 1; if (d < 4) { o.vx = dx / d * 15; o.vz = dz / d * 15; } } }
  finalOrder() { return this.rankBy(p => p.out ? [0, p.q5] : [1, p.hp]); }
}
