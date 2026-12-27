// Cámara: encuadra a los que siguen en juego, con zoom suave, sesgo hacia el jugador propio y sacudidas cortas.
import * as T from '../../vendor/three.js';
const V = T.Vector3, C = { cajas: { half: 7.9, dir: [0, .62, .78] }, hielo: { half: 9.2, round: 1, dir: [0, .58, .80] }, pogo: { half: 7.4, dir: [0, .70, .72] }, gol: { half: 8.9, dir: [0, .62, .78], spin: 1, fix: 1 }, tanques: { half: 8.6, dir: [0, .72, .69] }, jefe: { half: 7.9, dir: [0, .64, .77] }, sala: { half: 7.3, top: 4, round: 1, dir: [0, .55, .83], fix: 1 }, carrera: { half: 12, hz: 8.2, dir: [0, .74, .67], fix: 1 }, martillo: { half: 8.3, round: 1, dir: [0, .56, .82], fix: 1 } }, Q = new V(), UP = new V(0, 1, 0);
const clamp01 = v => Math.max(0, Math.min(1, v));
export class CameraManager {
  constructor() { this.c = new T.PerspectiveCamera(46, 1, .5, 220); this.at = new V(); this.pos = new V(0, 16, 16); this.d = 26; this.sh = 0; this.mode = 'menu'; this.t = 0; this.me = -1; this.amount = 1; this.yaw = 0; }
  shake(v, who = -1) { this.sh = Math.min(.8, Math.max(this.sh, v * (who >= 0 && who === this.me ? 1.5 : 1))); }
  start(mode, game) { this.mode = mode; if (game) this.cfg = C[game]; this.t = 0; }
  resize(w, h) { this.c.aspect = w / h; this.c.updateProjectionMatrix(); }
  // distancia mínima para que todos los puntos entren en el cuadro (deja lugar arriba para el marcador)
  need(pts, at, dir) {
    const f = Math.tan(this.c.fov * Math.PI / 360), fx = f * this.c.aspect * .97, up = new V(0, 1, 0).addScaledVector(dir, -dir.y).normalize(), rt = new V().crossVectors(up, dir); let D = 0;
    for (const p of pts) { Q.copy(p).sub(at); const z = Q.dot(dir), x = Math.abs(Q.dot(rt)), y = Q.dot(up); D = Math.max(D, z + x / fx, z + (y > 0 ? y / (f * .77) : -y / (f * .96))); } return D;
  }
  // pasa el joystick de la pantalla al mundo cuando la cámara está girada
  aim(i) { const y = this.yaw; if (!y || this.mode !== 'play') return i; const c = Math.cos(y), s = Math.sin(y), q = v => Math.round(v * 100) / 100; return { b: i.b, x: q(i.x * c + i.y * s), y: q(i.y * c - i.x * s), ax: q(i.ax * c + i.ay * s), ay: q(i.ay * c - i.ax * s) }; }
  corners(g) { const h = g.half, hz = g.hz || h, k = g.round ? .72 : 1, o = [[k, k], [-k, k], [k, -k], [-k, -k]]; if (g.round) o.push([1, 0], [-1, 0], [0, 1], [0, -1]); return o.map(([x, z]) => new V(x * h, z < 0 ? g.top || 2.3 : 0, z * hz)); }
  update(dt, stage) {
    this.t += dt; const k = 1 - Math.exp(-3.2 * dt), dir = new V(), tgt = new V();
    if (this.mode === 'menu') { const a = Math.sin(this.t * .11) * .55; dir.set(Math.sin(a) * .8, .42, Math.cos(a) * .8).normalize(); tgt.set(-this.menuX || 0, .4, 0); const p = tgt.clone().addScaledVector(dir, 15.5); this.pos.lerp(p, this.t < .1 ? 1 : k); this.at.lerp(tgt, this.t < .1 ? 1 : k); }
    else if (this.mode === 'podium') { const a = Math.sin(this.t * .35) * .3; this.pos.lerp(new V(Math.sin(a) * 11.5 + 3, 3.6, Math.cos(a) * 11.5), this.t < .1 ? 1 : k); this.at.lerp(new V(3.6, 1.7, 0), this.t < .1 ? 1 : k); }
    else {
      const g = this.cfg; dir.set(...g.dir).normalize(); this.yaw = g.spin && this.mode === 'play' && this.me > 0 ? [0, Math.PI, -Math.PI / 2, Math.PI / 2][this.me] : 0; if (this.yaw) { dir.applyAxisAngle(UP, this.yaw); } let x0 = 99, x1 = -99, z0 = 99, z1 = -99, n = 0; stage?.actors.forEach((a, i) => { if (!a.g.visible || a.body.position.y < -1) return; const p = a.g.position; x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); n++; });
      const mid = new V(0, 0, .6).applyAxisAngle(UP, this.yaw), full = this.need(this.corners(g).map(c => c.applyAxisAngle(UP, this.yaw)), mid, dir); let D = full; tgt.copy(mid);
      if (n && this.mode === 'play' && !g.fix) { tgt.set((x0 + x1) / 2 * .6, 0, (z0 + z1) / 2 * .6); const m = stage.actors[this.me]; if (m?.g.visible && m.body.position.y > -1) tgt.lerp(new V(m.g.position.x, 0, m.g.position.z), .16); const m2 = 2.6, P = []; for (const x of [x0 - m2, x1 + m2]) for (const z of [z0 - m2, z1 + m2 * .8]) P.push(new V(x, z < z0 ? 2.5 : 0, z)); D = Math.min(full, Math.max(full * .58, this.need(P, tgt, dir))); tgt.lerp(mid, clamp01((D / full - .6) / .4)); }
      if (this.mode === 'intro') { const a = -.9 + this.t * .16; dir.set(Math.sin(a) * .85, .5, Math.cos(a) * .85).normalize(); D = full * .92; tgt.y = .5; }
      this.d += (D - this.d) * (1 - Math.exp(-1.8 * dt)); this.at.lerp(tgt, k); this.pos.lerp(this.at.clone().addScaledVector(dir, this.d), this.mode === 'play' ? 1 - Math.exp(-6 * dt) : k);
    }
    this.sh *= Math.exp(-7 * dt); const s = this.sh * this.amount * .42; this.c.position.copy(this.pos).add(new V(Math.sin(this.t * 61) * s, Math.sin(this.t * 73 + 1) * s, 0)); this.c.lookAt(this.at);
  }
}
