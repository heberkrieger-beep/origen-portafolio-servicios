// Base de todos los minijuegos: reglas puras, sin dibujo ni red. Se puede correr en Node (ver tests/).
export const DT = 1 / 60, A = 1, B = 2, X = 4, ASSIST = 8;
export const NOINPUT = { x: 0, y: 0, b: 0, ax: 0, ay: 0 };
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
export const hyp = Math.hypot;
// Campos de cada jugador. El orden ES el formato de red: agregar siempre al final.
export const PF = ['x', 'y', 'z', 'vx', 'vy', 'vz', 'f', 'g', 'hp', 'stun', 'inv', 'dash', 'dcd', 'cd', 'ch', 'frz', 'spd', 'str', 'shd', 'out', 'c', 'sc', 'an', 'at', 'pb', 'q0', 'q1', 'q2', 'q3', 'q4', 'q5'];
export const EF = ['id', 'ty', 's', 'x', 'y', 'z', 'r', 't', 'o'];
export const PI = Object.fromEntries(PF.map((k, i) => [k, i])), EI = Object.fromEntries(EF.map((k, i) => [k, i]));
// Acciones para animar: 1 agarrar 2 lanzar 3 empujar 4 golpe 5 festejo 6 embestida 7 esquive 8 pisotón 9 premio
const TIMERS = ['stun', 'inv', 'dash', 'dcd', 'cd', 'frz', 'spd', 'str', 'shd', 'at'];
const r3 = v => Math.round(v * 1000) / 1000;

export class Minigame {
  // players: cantidad · opts: {seed}
  constructor(players, opts = {}) {
    this.n = players; this.opts = opts; this.seed = (opts.seed ?? Math.random() * 1e9) >>> 0;
    this.tick = 0; this.clock = -3.6; this.over = false; this.ev = []; this.e = []; this.eid = 1; this.outs = [];
    this.stats = Array.from({ length: players }, () => ({ thr: 0, hit: 0, fall: 0, push: 0, coin: 0, dist: 0, ko: 0, tiles: 0, item: 0, dmg: 0 }));
    this.p = Array.from({ length: players }, (_, i) => Object.assign(Object.fromEntries(PF.map(k => [k, 0])), { i, g: 1, by: -1, byT: 0 }));
    this.setup(); const o = opts; this.p.forEach((p, i) => { if (o.hp) p.hp = o.hp[i]; }); // desafíos de la Historia: hp de arranque, ini (casillas) y mod (regla cambiada)
  }
  rnd() { let t = this.seed += 0x6D2B79F5; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }
  pick(a) { return a[this.rnd() * a.length | 0]; }
  emit(...a) { this.ev.push(a); }
  get live() { return this.clock >= 0 && !this.over; }
  // --- para implementar en cada minijuego
  setup() {} movePawn(p, inp) {} update() {} meta() { return []; } setMeta(m) {} finalOrder() { return []; }
  step(inputs) {
    this.tick++; this.clock += DT; if (this.opts.boost && !this.bst && this.clock >= 0) { this.bst = 1; for (const i in this.opts.boost) Object.assign(this.p[i], this.opts.boost[i]); }
    for (const p of this.p) {
      const inp = this.live ? inputs[p.i] || NOINPUT : NOINPUT, x = p.x, z = p.z;
      this.movePawn(p, inp, true);
      if (!p.out) this.stats[p.i].dist += Math.min(1, hyp(p.x - x, p.z - z));
      if (p.byT > 0 && (p.byT -= DT) <= 0) p.by = -1;
    }
    this.update();
  }
  timers(p) { for (const k of TIMERS) if (p[k] > 0) p[k] = Math.max(0, p[k] - DT); if (p.at <= 0) p.an = 0; }
  act(p, an, t) { p.an = an; p.at = t; }
  can(p) { return !p.out && p.stun <= 0 && p.frz <= 0; }
  finish() { if (!this.over) { this.over = true; this.emit('fin'); } }
  // Puestos con empates: [{i, place}] ordenado
  ranking() {
    const o = this.finalOrder(); // [{i, key:[...]}] mejor primero
    let place = 0; return o.map((r, k) => { if (!k || r.key.join() !== o[k - 1].key.join()) place = k; return { i: r.i, place }; });
  }
  rankBy(f) {
    const cmp = (a, b) => { for (let k = 0; k < a.key.length; k++) if (a.key[k] !== b.key[k]) return b.key[k] - a.key[k]; return 0; };
    return this.p.map(p => ({ i: p.i, key: f(p) })).sort(cmp);
  }
  // --- estado que viaja por la red y que lee el dibujo (en el anfitrión también)
  snap() {
    return { t: this.tick, k: r3(this.clock), p: this.p.map(p => PF.map(k => r3(p[k]))), e: this.e.map(o => EF.map(k => r3(o[k] || 0))), m: this.meta() };
  }
  load(s) {
    this.tick = s.t; this.clock = s.k; s.p.forEach((a, i) => PF.forEach((k, j) => this.p[i][k] = a[j]));
    this.e = s.e.map(a => Object.fromEntries(EF.map((k, j) => [k, a[j]]))); this.setMeta(s.m);
  }
  // --- utilidades compartidas de movimiento
  turn(p, tx, tz, rate) { if (tx || tz) p.f += clamp(angDiff(Math.atan2(tx, tz), p.f), -rate * DT, rate * DT); }
  separate(rad, soft = 1) { // choque entre personajes: no se atraviesan y se transmiten impulso
    for (let i = 0; i < this.n; i++) for (let j = i + 1; j < this.n; j++) {
      const a = this.p[i], b = this.p[j]; if (a.out || b.out || Math.abs(a.y - b.y) > 1.2) continue;
      let dx = b.x - a.x, dz = b.z - a.z, d = hyp(dx, dz); if (d >= rad * 2) continue;
      if (d < 1e-4) { dx = 1; dz = 0; d = 1; } const nx = dx / d, nz = dz / d, o = (rad * 2 - d) / 2;
      a.x -= nx * o; a.z -= nz * o; b.x += nx * o; b.z += nz * o;
      const vn = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz; if (vn < 0) { const k = -vn * .5 * soft; a.vx -= nx * k; a.vz -= nz * k; b.vx += nx * k; b.vz += nz * k; }
    }
  }
}
