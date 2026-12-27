// Modo Historia: zonas, desafíos, diálogos y desbloqueos. El progreso queda en el dispositivo.
import { CHARS, GAMES } from './game/registry.js';
export const TIPOS = [['trofeo', 'Trofeo', 'Ganá la prueba'], ['gema', 'Gema', ''], ['cristal', 'Cristal', '']];
// arcos: índice del arco de la sala -> prueba. El 2 es siempre el del jefe.
export const ZONAS = [{ id: 'ruinas', name: 'Las Ruinas', arcos: { 0: 'cajas', 1: 'pogo', 3: 'gol' }, boss: 'toro', retos: {
  cajas: { gema: ['Arrancás con un corazón menos', { hp: [4, 6, 6, 6] }], cristal: ['Solo caen cajas bomba', { mod: 'bombas' }] },
  pogo: { gema: ['Los demás ya tienen terreno pintado', { ini: [0, 7, 7, 7] }], cristal: ['Piso lleno de trampas', { mod: 'trampas' }] },
  gol: { gema: ['Arrancás con 3 vidas y ellos con 5', { hp: [3, 5, 5, 5] }], cristal: ['Lluvia de bolas de acero', { mod: 'lluvia' }] } } }];
const P = 'patrona', MOTIVO = { zorro: 'Ese motor era de mi pueblo. Vine a llevármelo.', oso: 'Demoliste mi barrio para hacer esta arena. Me toca a mí.', lagarto: 'Yo corro por plata. Y vos tenés demasiada.', mapache: 'Ese motor lo construí yo. Lo quiero de vuelta.', toro: 'Trabajé años para vos. Hoy vengo a cobrar.', pantera: 'No vine por el premio. Vine por vos.' };
export const ESCENAS = {
  intro: c => [[P, 'Probando… probando. ¡Bienvenidos a la Copa del Desguace!'], [P, 'El premio es el Corazón de Hierro, el motor que mueve toda la isla. El que pierde se vuelve repuesto.'], [c, MOTIVO[c]], [P, 'Ja. Todos vienen con una historia. Primero pasá por las Ruinas: ganá los tres trofeos y se abre el portón.'], [P, 'Atrás del portón está Yunque. No le gustan las visitas.']],
  porton: c => [[P, 'Tres trofeos. Mirá vos. Yunque, tenés trabajo.'], [c, 'Que se vaya preparando.']],
  jefe: c => [['toro', c === 'toro' ? '¿Y vos quién sos? Esa cara es mía.' : 'Nadie cruza este portón. Ni los que me caen bien.'], [c, 'Entonces hoy hacés una excepción.']],
  fin: c => [['toro', 'Hacía años que nadie me volteaba.'], ['toro', 'Ella me paga con chatarra. Vos por lo menos pegás de frente. Voy con vos.'], [P, '¡Traidor! Disfruten las Ruinas mientras puedan. En la Fábrica los van a hacer tuercas a los dos.']],
  sombra: () => [['pantera', 'Tres gemas y tres cristales. Hace rato que te sigo y nadie había llegado hasta acá.'], ['pantera', 'La Patrona y yo tenemos una cuenta pendiente. Contá conmigo.']] };
export class Aventura {
  constructor(app) { this.app = app; this.z = ZONAS[0]; }
  get d() { return this.app.save.d.adv; }
  tiene(g, k) { return !!((this.d.w[g] || 0) & 1 << k); }
  cuenta(k) { return Object.values(this.z.arcos).filter(g => this.tiene(g, k)).length; }
  get abierto() { return this.cuenta(0) === 3; }
  get completo() { return this.cuenta(1) + this.cuenta(2) === 6; }
  proximo(g) { return [0, 1, 2].find(k => !this.tiene(g, k)) ?? 0; }
  // ---------- sesión local con reglas propias
  sesion() { const a = this.app, S = a.open(); S.cfg = { mode: 'uno', diff: 'normal', n: 1, list: [], len: 1 }; S.adv = {}; this.S = S; }
  asientos(rivales) { const S = this.S, s = this.app.save.d, c = this.app.libre(s.char) ? s.char : 'zorro', R = rivales || Object.keys(CHARS).filter(k => k !== c && !CHARS[k].lock).slice(0, 3); this.c = c; S.seats = [S.human(s.name, c, 0, s.tok), ...R.map(k => S.bot(k))]; S.tot = S.seats.map(() => 0); S.wins = S.tot.slice(); S.sum = S.seats.map(() => ({})); S.round = 0; S.plan = [0]; }
  sala(pos) { this.asientos([]); this.S.adv = { sala: 1, opts: { pos } }; this.S.setPhase('play', { game: 'sala', seed: 1, chars: [this.c], names: [this.S.seats[0].n], opts: { pos }, round: 0, total: 1 }); }
  async entrar() { this.sesion(); this.sala(); if (!this.d.intro) { this.d.intro = 1; this.app.save.write(); await this.app.ui.escena(ESCENAS.intro(this.c)); } }
  // ---------- arcos
  info(i) { const g = this.z.arcos[i]; if (i === 2) return { boss: 1, abierto: this.abierto }; if (!g) return { cerrado: 1 }; return { g, k: this.proximo(g) }; }
  cerca(i) { this.i = i; this.app.ui.arco(i < 0 ? null : this.info(i)); this.app.input.text('A', i < 0 ? '—' : 'Entrar'); }
  entra(i) { const f = this.info(i); if (f.cerrado || f.boss && !f.abierto) return this.app.snd.play('escudo', { v: .5 }); f.boss ? this.jefe() : this.reto(f.g, f.k); }
  boost(o) { const b = CHARS[this.c].boost; return b ? { ...o, boost: { 0: b } } : { ...o }; }
  reto(g, k) { k = +k; this.asientos(); const t = TIPOS[k][0], o = this.boost(this.z.retos[g][t]?.[1]); this.S.adv = { g, k, opts: o, lv: k ? null : [0, 'facil', 'facil', 'normal'] }; this.last = [g, k]; this.S.intro(g); }
  async jefe() { const S = this.S; if (this.S.adv.sala) await this.app.ui.escena(ESCENAS.jefe(this.c)); if (this.app.S !== S) return; this.asientos([this.z.boss]); S.adv = { g: 'jefe', boss: 1, opts: this.boost() }; this.last = null; S.intro('jefe'); } // en la revancha no repite el diálogo
  otra() { this.last ? this.reto(...this.last) : this.jefe(); }
  volver() { const a = this.S.adv, i = a.boss ? 2 : +Object.keys(this.z.arcos).find(k => this.z.arcos[k] === a.g); this.S.paused = false; this.app.snd.ctx?.resume(); this.sala([[-4.2, .6], [-3, -2.6], [0, -3.9], [3, -2.6], [4.2, .6]][i]); return this.novedades(); }
  // ---------- premios: se anotan apenas termina la prueba, aunque se cierre el juego
  gano() { const a = this.S.adv, d = this.d; if (a.boss) { a.nuevo = !d.boss; d.boss = 1; } else { a.nuevo = !this.tiene(a.g, a.k); d.w[a.g] = (d.w[a.g] || 0) | 1 << a.k; } this.app.save.write(); }
  async novedades() { // escenas pendientes al volver a la sala
    const d = this.d, ui = this.app.ui, S = this.S, v = d.vio ||= {}, una = async (k, f) => { if (v[k] || this.app.S !== S) return; v[k] = 1; this.app.save.write(); await f(); };
    if (d.boss) await una('fin', async () => { await ui.escena(ESCENAS.fin(this.c)); await this.desbloquea('toro'); }); else if (this.abierto) await una('porton', () => ui.escena(ESCENAS.porton(this.c))); if (this.completo) await una('sombra', async () => { await ui.escena(ESCENAS.sombra()); await this.desbloquea('pantera'); });
  }
  async desbloquea(c) { const u = this.app.save.d.un; if (!u.includes(c)) u.push(c); this.app.save.write(); await this.app.ui.nuevo(c); }
}
