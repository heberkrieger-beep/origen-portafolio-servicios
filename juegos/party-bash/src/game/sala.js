// Sala de portales de la Historia: se camina hasta un arco y se entra. No tiene final.
import { Minigame, DT, A, B, hyp, clamp } from './base.js';
export const SR = 7.7, ARCOS = [[-6.1, .6], [-4.5, -4.2], [0, -6.2], [4.5, -4.2], [6.1, .6]]; // el del medio es el del jefe
export class Sala extends Minigame {
  get bot() { return 'sala'; }
  setup() { this.clock = 0; this.dur = 1e9; const [x, z] = this.opts.pos || [0, 3.2]; Object.assign(this.p[0], { x, z, f: this.opts.pos ? Math.atan2(-x, -z) : 0, q3: 0 }); }
  movePawn(p, inp) {
    this.timers(p); const edge = inp.b & ~p.pb; p.pb = inp.b & 7; let ix = inp.x, iz = inp.y, m = hyp(ix, iz); if (m > 1) { ix /= m; iz /= m; m = 1; } const dx = ix * 5.7 - p.vx, dz = iz * 5.7 - p.vz, d = hyp(dx, dz), s = d ? Math.min(1, (p.g ? 52 : 20) * DT / d) : 0; p.vx += dx * s; p.vz += dz * s; this.turn(p, ix, iz, 16);
    if (edge & B && p.g) { p.vy = 8.4; p.g = 0; this.emit('jump', 0); } p.vy -= 25 * DT; p.x += p.vx * DT; p.z += p.vz * DT; p.y += p.vy * DT; if (p.y <= 0) { p.y = p.vy = 0; p.g = 1; } const r = hyp(p.x, p.z); if (r > SR) { p.x *= SR / r; p.z *= SR / r; }
    let n = 0; ARCOS.forEach(([x, z], k) => { const e = hyp(p.x - x, p.z - z); if (e < 1.9) n = k + 1; if (e < .75) { const q = .75 / (e || 1); p.x = x + (p.x - x) * q; p.z = z + (p.z - z) * q; } }); if (n !== p.q3) { p.q3 = n; this.emit('cerca', n - 1); } if (n && edge & A) this.emit('entra', n - 1);
  }
  finalOrder() { return this.rankBy(() => [0]); }
}
