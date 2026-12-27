// YUNQUE — jefe de las Ruinas. Batalla de cajas de uno contra uno: hay que hacerlo chocar contra la baranda y ahí pegarle.
import { DT, hyp, clamp, angDiff } from './base.js';
import { Crates, CR } from './crates.js';
export const BOSSHP = 20, ST = { CAZA: 0, AVISO: 1, CARGA: 2, GROGGY: 3, AGACHA: 4, AIRE: 5, RUGE: 6 };
const LIM = 6.75, WAVE = 5.6;
export class Jefe extends Crates {
  get bot() { return 'jefe'; }
  setup() { super.setup(); this.dur = 150; this.fijo = true; this.wv = null; const [q, b] = this.p; Object.assign(q, { x: 0, z: 5.6, f: Math.PI }); Object.assign(b, { x: 0, z: -4.4, f: 0, hp: BOSSHP, big: .55, q0: 0, q1: 1.4 }); this.e = this.e.filter(c => hyp(c.x - b.x, c.z - b.z) > 1.8 && hyp(c.x - q.x, c.z - q.z) > 1.3); }
  // q0 estado · q1 segundos que le quedan a ese estado
  meta() { const w = this.wv; return [this.small, this.half, w ? [w.x, w.z, Math.round(w.r * 100) / 100] : 0]; }
  go(b, s, t) { b.q0 = s; b.q1 = t; }
  movePawn(p, inp, host) {
    if (p.i !== 1) return super.movePawn(p, inp, host); this.timers(p); if (p.out) { p.y = Math.max(-.1, p.y - DT); return; } const q = this.p[0], rage = p.hp <= BOSSHP / 2;
    if (!this.live || p.frz > 0) { p.vx = p.vz = 0; return; } p.q1 -= DT; const dx = q.x - p.x, dz = q.z - p.z, d = hyp(dx, dz) || 1, a = Math.atan2(dx, dz);
    switch (p.q0) {
      case ST.CAZA: { const v = rage ? 3.5 : 2.6; p.f += clamp(angDiff(a, p.f), -4 * DT, 4 * DT); p.vx = Math.sin(p.f) * v; p.vz = Math.cos(p.f) * v; if (p.q1 <= 0 && !q.out) { const r = this.rnd(); if (rage && this.last !== ST.RUGE && r < .3) this.go(p, ST.RUGE, 1); else if (d < 4 && r < .62) this.go(p, ST.AGACHA, rage ? .42 : .6); else this.go(p, ST.AVISO, rage ? .6 : .9); this.last = p.q0; this.emit('aviso', 1, p.q0); } break; }
      case ST.AVISO: p.vx = p.vz = 0; this.act(p, 1, .15); if (p.q1 > .22) p.f += clamp(angDiff(a, p.f), -5 * DT, 5 * DT); if (p.q1 <= 0) { this.go(p, ST.CARGA, 1.7); this.emit('carga', 1); } break;
      case ST.CARGA: { const v = rage ? 14 : 12; p.vx = Math.sin(p.f) * v; p.vz = Math.cos(p.f) * v; if (Math.abs(p.x + p.vx * DT) > LIM || Math.abs(p.z + p.vz * DT) > LIM) { this.emit('choca', p.x, p.z); this.go(p, ST.GROGGY, rage ? 1.9 : 2.6); p.stun = p.q1; p.vx = p.vz = 0; } else if (p.q1 <= 0) this.go(p, ST.CAZA, 1); break; }
      case ST.GROGGY: p.vx = p.vz = 0; if (p.q1 <= 0) { p.stun = 0; this.go(p, ST.CAZA, .9); } break;
      case ST.AGACHA: p.vx = p.vz = 0; this.act(p, 1, .15); if (p.q1 <= 0) { p.vy = 11; p.vx = (clamp(q.x, -LIM, LIM) - p.x) / .88; p.vz = (clamp(q.z, -LIM, LIM) - p.z) / .88; p.g = 0; this.go(p, ST.AIRE, 2); this.emit('salta', 1); } break;
      case ST.AIRE: p.vy -= 25 * DT; p.y += p.vy * DT; if (p.y <= 0 && p.vy < 0) { p.y = p.vy = p.vx = p.vz = 0; p.g = 1; this.act(p, 8, .5); this.wv = { x: p.x, z: p.z, r: .8 }; this.emit('pisa', p.x, p.z); if (d < 1.6) this.hurt(q, 2, dx, dz, 12, 1); for (const c of [...this.e]) if (c.ty < 10 && c.s === 1 && hyp(c.x - p.x, c.z - p.z) < 1.7) this.smash(c); this.go(p, ST.CAZA, rage ? .8 : 1.3); } break;
      case ST.RUGE: p.vx = p.vz = 0; this.act(p, 5, .15); if (p.q1 <= 0) { for (let k = 0; k < 5; k++) { const c = this.crate(k < 3 ? CR.BOMB : this.pick([CR.NORMAL, CR.HEAVY]), clamp(q.x + (this.rnd() - .5) * 6, -6, 6), clamp(q.z + (this.rnd() - .5) * 6, -6, 6)); if (c.ty === CR.BOMB) c.t = 2.8 + this.rnd(); } this.go(p, ST.CAZA, 1.4); } break;
    }
    p.x = clamp(p.x + p.vx * DT, -LIM, LIM); p.z = clamp(p.z + p.vz * DT, -LIM, LIM); const car = p.q0 === ST.CARGA;
    if (p.y < 1) for (const c of [...this.e]) if (c.ty < 10 && c.s === 1) { const cx = c.x - p.x, cz = c.z - p.z, e = hyp(cx, cz) || 1; if (e < 1.15) { if (car) { if (c.ty === CR.BOMB) this.boom(c); else this.smash(c); } else if (p.vx || p.vz) { c.s = 4; c.o = 1; c.n = 1; c.mul = 1; c.vx = cx / e * 6; c.vz = cz / e * 6; } } }
    if (!q.out && p.y < 1 && p.q0 !== ST.GROGGY && hyp(q.x - p.x, q.z - p.z) < (car ? 1.4 : 1.15) && q.y < 1.5 && q.inv <= 0) this.hurt(q, car ? 2 : 1, car ? p.vx : dx, car ? p.vz : dz, car ? 13 : 9, 1);
  }
  hurt(p, dmg, dx, dz, k, by) {
    if (p.i !== 1) return super.hurt(p, dmg, dx, dz, k, by); if (p.inv > 0 || p.out || by === 1) return false; const g = p.q0 === ST.GROGGY; dmg = Math.max(1, dmg) * (g ? 2 : 1); p.hp = Math.max(0, p.hp - dmg); p.inv = .55; const st = this.stats[0]; st.hit++; st.dmg += dmg; this.emit('dano', 1, dmg, g ? 1 : 0);
    if (!p.hp) { p.out = 2; p.stun = 9; p.q5 = this.tick; this.emit('ko', 1, 0); } return true;
  }
  update() {
    super.update(); const w = this.wv, q = this.p[0]; if (!w) return; const r0 = w.r; w.r += 8 * DT; const d = hyp(q.x - w.x, q.z - w.z); if (!w.hit && !q.out && q.y < .4 && d > r0 - .3 && d < w.r + .3) { w.hit = 1; this.hurt(q, 1, q.x - w.x, q.z - w.z, 8, 1); } if (w.r > WAVE) this.wv = null;
  }
  finalOrder() { return this.rankBy(p => p.out === 2 ? [0, p.q5] : [1, p.i ? 9 : p.hp]); } // si se acaba el tiempo, gana el jefe
}
