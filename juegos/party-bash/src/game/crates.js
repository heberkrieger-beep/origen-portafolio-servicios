// BATALLA DE CAJAS — último en pie. 6 medios corazones por jugador.
import { Minigame, DT, A, B, X, ASSIST, hyp, clamp, angDiff } from './base.js';
export const CR = { NORMAL: 0, HEAVY: 1, BOMB: 2, BOUNCE: 3, LUCKY: 4, ICE: 5, HEAL: 6 }, IT = { MANGO: 10, HEART: 11, SPEED: 12, STR: 13, SHIELD: 14 };
export const GAP = 2.3, HALF = 7.5, SMALL = 5.4;
const DMG = [1, 2, 0, 1, 1, 1, 1], S = { SKY: 0, REST: 1, HELD: 2, FLY: 3, SLIDE: 4, FALL: 5 }, R = .45, CRH = .9;
export const T_SHRINK = 66;
export class Crates extends Minigame {
  get bot() { return 'crates'; }
  setup() {
    this.dur = 100; this.half = HALF; this.small = 0; this.next = 2;
    const c = [[-4.5, -4.5], [4.5, 4.5], [4.5, -4.5], [-4.5, 4.5]];
    this.p.forEach((p, i) => { [p.x, p.z] = c[i]; p.f = Math.atan2(-p.x, -p.z); p.hp = 6; });
    for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2, r = k % 3 ? 3.1 : 5.4; this.crate(this.opts.mod === 'bombas' ? CR.BOMB : k % 6 === 0 ? CR.BOUNCE : k % 6 === 3 ? CR.HEAVY : CR.NORMAL, Math.sin(a) * r, Math.cos(a) * r, S.REST); }
  }
  crate(ty, x, z, s = S.SKY) { const c = { id: this.eid++, ty, s, x, y: s ? 0 : 9, z, vx: 0, vy: 0, vz: 0, r: 0, t: 0, o: -1, n: 0 }; this.e.push(c); return c; }
  item(ty, x, z, vx = 0, vz = 0) { this.e.push({ id: this.eid++, ty, s: 1, x, y: .6, z, vx, vy: 5, vz, r: 0, t: 9, o: -1 }); }
  meta() { return [this.small, this.half]; }
  setMeta(m) { [this.small, this.half] = m; }
  floor(x, z) { return Math.abs(x) <= this.half + .1 && Math.abs(z) <= this.half + .1; }
  walled(t) { return !this.small && Math.abs(t) > GAP; }
  // paredes bajas de troncos en las esquinas; en el medio de cada lado hay un hueco por donde te caés
  wall(o, r, bounce) {
    const L = this.half - r; let hit = 0;
    if (this.small || o.y < -.6) return 0;
    for (const [u, v, vu] of [['x', 'z', 'vx'], ['z', 'x', 'vz']]) if (Math.abs(o[u]) > L && Math.abs(o[u]) < L + 1 && this.walled(o[v])) { o[u] = Math.sign(o[u]) * L; if (o[vu] * o[u] > 0) { o[vu] *= -bounce; hit = 1; } }
    return hit;
  }
  movePawn(p, inp, host) {
    this.timers(p); if (p.out === 2) return;
    const edge = inp.b & ~p.pb, rel = p.pb & ~inp.b, ok = this.can(p); p.pb = inp.b & 7;
    let m = hyp(inp.x, inp.y), ix = inp.x, iz = inp.y; if (m > 1) { ix /= m; iz /= m; m = 1; }
    if (!ok || p.out) m = ix = iz = 0;
    const held = p.c && this.e.find(c => c.id === p.c), max = (held ? held.ty === CR.HEAVY ? 3.6 : 4.8 : 5.7) * (p.spd > 0 ? 1.35 : 1) * (p.ch > .15 ? .6 : 1);
    if (p.dash <= 0) {
      const k = p.stun > 0 ? 6 : p.g ? 52 : 20, dx = ix * max - p.vx, dz = iz * max - p.vz, d = hyp(dx, dz), s = d ? Math.min(1, k * DT / d) : 0; p.vx += dx * s; p.vz += dz * s;
    }
    if (ok && !p.out) {
      if (p.ch > .15 && hyp(inp.ax, inp.ay) > .3) this.turn(p, inp.ax, inp.ay, 20); else if (m > .1) this.turn(p, ix, iz, 16);
      if (edge & B) {
        if (p.g) { p.vy = 8.6; p.g = 0; if (host) this.emit('jump', p.i); }
        else if (p.dcd <= 0) { const a = m > .2 ? Math.atan2(ix, iz) : p.f; p.f = a; p.dash = .2; p.dcd = .9; p.vx = Math.sin(a) * 11; p.vz = Math.cos(a) * 11; p.vy = Math.max(p.vy, 2.2); this.act(p, 7, .35); if (host) this.emit('dive', p.i); }
      }
      if (host) this.actions(p, inp, edge, rel);
    } else p.ch = 0;
    p.vy -= 25 * DT; const oy = p.y; p.x += p.vx * DT; p.z += p.vz * DT; p.y += p.vy * DT;
    if (!p.out) this.wall(p, .42, 0);
    let top = this.floor(p.x, p.z) ? 0 : -99;
    for (const c of this.e) if (c.ty < 10 && (c.s === S.REST || c.s === S.SLIDE)) { // subirse o chocar con cajas quietas
      const dx = p.x - c.x, dz = p.z - c.z, ax = Math.abs(dx), az = Math.abs(dz), L = R + .34;
      if (ax < L && az < L && p.y < CRH + c.y) { if (oy >= CRH - .3 && p.vy <= 0) top = Math.max(top, CRH); else if (ax > az) { p.x = c.x + Math.sign(dx) * L; } else p.z = c.z + Math.sign(dz) * L; }
    }
    if (p.y <= top && oy >= top - .5) { if (!p.g && host && p.vy < -5) this.emit('land', p.i); p.y = top; p.vy = 0; p.g = 1; } else p.g = 0;
  }
  dirOf(p, inp) {
    if (hyp(inp.ax, inp.ay) > .3) return Math.atan2(inp.ax, inp.ay);
    if (!(inp.b & ASSIST) && !(p.asst)) return p.f;
    let best = .6, a = p.f; for (const q of this.p) if (q !== p && !q.out) { const d = hyp(q.x - p.x, q.z - p.z), t = d / 13, b = Math.atan2(q.x + q.vx * t * .6 - p.x, q.z + q.vz * t * .6 - p.z), e = Math.abs(angDiff(b, p.f)); if (d < 9 && e < best) { best = e; a = b; } } return a;
  }
  actions(p, inp, edge, rel) {
    const st = this.stats[p.i], held = p.c && this.e.find(c => c.id === p.c); if (p.c && !held) p.c = 0;
    p.asst = inp.b & ASSIST;
    if (held) {
      if (edge & A) p.ch = .001; else if (p.ch > 0 && inp.b & A) p.ch = Math.min(1, p.ch + DT);
      if (rel & A && p.ch > 0) {
        const a = this.dirOf(p, inp), hv = held.ty === CR.HEAVY, sp = (hv ? 9 : 11.5) + Math.min(p.ch, .5) * 6; p.f = a; p.c = p.ch = 0; held.s = S.FLY; held.o = p.i; held.vx = Math.sin(a) * sp; held.vz = Math.cos(a) * sp; held.vy = hv ? 3.2 : 2; held.y = 1.35; held.x = p.x + Math.sin(a) * .5; held.z = p.z + Math.cos(a) * .5; held.n = 0; held.mul = p.str > 0 ? 1.6 : 1;
        this.act(p, 2, .32); st.thr++; this.emit('throw', p.i, held.ty);
      } else if (edge & X) { p.c = p.ch = 0; held.s = S.REST; held.y = 0; held.x = clamp(p.x + Math.sin(p.f) * .95, -this.half + R, this.half - R); held.z = clamp(p.z + Math.cos(p.f) * .95, -this.half + R, this.half - R); this.emit('drop', p.i); }
      return;
    }
    if (edge & A && p.cd <= 0) {
      let best = 1.75, k = null; for (const c of this.e) if (c.ty < 10 && c.s === S.REST) { const dx = c.x - p.x, dz = c.z - p.z, d = hyp(dx, dz) + Math.abs(angDiff(Math.atan2(dx, dz), p.f)) * .15; if (d < best && p.y < CRH + .3) { best = d; k = c; } }
      if (k) {
        this.act(p, 1, .22);
        if (k.ty === CR.HEAL || k.ty === CR.LUCKY) { this.open(k, p); return; }
        k.s = S.HELD; k.o = p.i; p.c = k.id; p.ch = 0; if (k.ty === CR.BOMB && !k.t) k.t = 3.2; this.emit('grab', p.i); return;
      }
      this.shove(p); return;
    }
    if (edge & X && p.cd <= 0) this.shove(p);
  }
  shove(p) {
    const s = Math.sin(p.f), c = Math.cos(p.f), st = this.stats[p.i]; p.cd = .5; this.act(p, 3, .3); p.vx += s * 3; p.vz += c * 3;
    let hit = 0; for (const q of this.p) if (q !== p && !q.out && !q.big && q.inv <= 0) { const dx = q.x - p.x, dz = q.z - p.z, d = hyp(dx, dz); if (d < 1.65 && Math.abs(q.y - p.y) < 1.1 && (dx * s + dz * c) / d > .35) { const k = (p.str > 0 ? 14 : 9.5) * (q.shd > 0 ? .4 : 1); q.vx = s * k; q.vz = c * k; q.vy = 3.6; q.g = 0; q.stun = .42; q.by = p.i; q.byT = 5; this.act(q, 4, .4); this.loose(q); st.push++; hit = 1; this.emit('push', p.i, q.i); } }
    if (hit) return;
    let best = 1.7, k = null; for (const o of this.e) if (o.ty < 10 && o.s === S.REST) { const dx = o.x - p.x, dz = o.z - p.z, d = hyp(dx, dz); if (d < best && (dx * s + dz * c) / d > .4) { best = d; k = o; } }
    if (k) { if (k.ty === CR.HEAL || k.ty === CR.LUCKY) return this.open(k, p); const v = k.ty === CR.HEAVY ? 8 : 12.5; k.s = S.SLIDE; k.o = p.i; k.vx = s * v; k.vz = c * v; k.n = 0; k.mul = p.str > 0 ? 1.6 : 1; if (k.ty === CR.BOMB && !k.t) k.t = 2.6; st.thr++; this.emit('kick', p.i); } else this.emit('whiff', p.i);
  }
  loose(q) { const h = q.c && this.e.find(c => c.id === q.c); q.c = q.ch = 0; if (h) { h.s = S.SLIDE; h.y = 0; h.vx = q.vx * .5; h.vz = q.vz * .5; h.o = -1; } }
  open(k, p) { this.kill(k); this.emit('brk', k.ty, k.x, .4, k.z); if (k.ty === CR.HEAL) this.gain(p, IT.HEART); else this.gain(p, this.pick([IT.SPEED, IT.STR, IT.SHIELD, IT.HEART])); }
  gain(p, ty) {
    this.stats[p.i].item++;
    if (ty === IT.MANGO) { this.stats[p.i].item--; this.stats[p.i].coin++; if (++p.sc % 3 === 0 && p.hp < 6) { p.hp++; this.emit('heal', p.i); } }
    else if (ty === IT.HEART) { p.hp = Math.min(6, p.hp + 2); this.emit('heal', p.i); } else if (ty === IT.SPEED) p.spd = 7; else if (ty === IT.STR) p.str = 8; else p.shd = 9;
    this.emit('get', p.i, ty);
  }
  kill(o) { const i = this.e.indexOf(o); if (i >= 0) this.e.splice(i, 1); }
  hurt(p, dmg, dx, dz, k, by) {
    if (p.inv > 0 || p.out) return false; if (by >= 0 && by !== p.i) { p.by = by; p.byT = 5; }
    const d = hyp(dx, dz) || 1; if (p.shd > 0) { p.shd = 0; dmg = 0; k *= .4; this.emit('block', p.i); }
    p.vx = dx / d * k; p.vz = dz / d * k; p.vy = 4.5; p.g = 0; p.stun = .5; p.inv = 1.6; p.dash = 0; this.act(p, 4, .5); this.loose(p); p.hp -= dmg;
    if (dmg) { this.emit('hit', p.i, by, dmg); if (by >= 0 && by !== p.i) { this.stats[by].hit++; this.stats[by].dmg += dmg; } if (p.hp <= 0) this.elim(p); } return true;
  }
  elim(p) { p.hp = 0; p.out = 2; this.loose(p); this.outs.push(p.i); p.q5 = this.tick; if (p.by >= 0) this.stats[p.by].ko++; this.emit('ko', p.i, p.by); }
  boom(c) {
    this.kill(c); this.emit('boom', c.x, c.y + .4, c.z);
    for (const p of this.p) if (!p.out) { const dx = p.x - c.x, dz = p.z - c.z, d = hyp(dx, dz) - (p.big || 0); if (d < 2.6 && p.y < 2.4) this.hurt(p, d < 1.3 ? 2 : 1, dx, dz, 12, c.o); }
    for (const o of [...this.e]) if (o.ty < 10 && (o.s === S.REST || o.s === S.SLIDE)) { const dx = o.x - c.x, dz = o.z - c.z, d = hyp(dx, dz); if (d < 2.8) { if (o.ty === CR.BOMB) o.t = Math.min(o.t || 9, .18); else { o.s = S.SLIDE; o.o = c.o; o.vx = dx / (d || 1) * 8; o.vz = dz / (d || 1) * 8; } } }
  }
  smash(c) { this.kill(c); this.emit('brk', c.ty, c.x, c.y + .4, c.z); if (c.ty === CR.NORMAL || c.ty === CR.HEAVY) { const n = 1 + this.rnd() * 3 | 0; for (let i = 0; i < n; i++) { const a = this.rnd() * 6.28; this.item(IT.MANGO, c.x, c.z, Math.sin(a) * 2, Math.cos(a) * 2); } } }
  update() {
    this.separate(.42, .8);
    for (const c of [...this.e]) {
      if (c.ty >= 10) { this.stepItem(c); continue; }
      if (c.ty === CR.BOMB && c.t > 0 && (c.t -= DT) <= 0) { if (c.s === S.HELD) { const p = this.p[c.o]; c.x = p.x; c.y = 1; c.z = p.z; p.c = 0; } this.boom(c); continue; }
      if (c.s === S.SKY) { const w = c.y; c.y -= 9 * DT; if (w > 1.4 && c.y <= 1.4) for (const p of this.p) if (!p.out && hyp(p.x - c.x, p.z - c.z) < .75) { this.hurt(p, 1, p.x - c.x, p.z - c.z, 5, -1); } if (c.y <= 0) { c.y = 0; c.s = S.REST; this.emit('thud', c.x, c.z); if (!this.floor(c.x, c.z)) c.s = S.FALL; for (const p of this.p) if (!p.out && hyp(p.x - c.x, p.z - c.z) < .7) { const a = Math.atan2(p.x - c.x, p.z - c.z); p.x = c.x + Math.sin(a) * .85; p.z = c.z + Math.cos(a) * .85; } } continue; }
      if (c.s === S.HELD) { const p = this.p[c.o]; c.x = p.x + Math.sin(p.f) * .1; c.z = p.z + Math.cos(p.f) * .1; c.y = p.y + 1.5; c.r = p.f; continue; }
      if (c.s === S.FALL) { c.vy -= 25 * DT; c.y += c.vy * DT; c.x += c.vx * DT; c.z += c.vz * DT; if (c.y < -7) this.kill(c); continue; }
      if (c.s === S.REST) { if (!this.floor(c.x, c.z)) c.s = S.FALL; continue; }
      c.x += c.vx * DT; c.z += c.vz * DT; c.r += c.s === S.FLY ? 9 * DT : 0; const sp = hyp(c.vx, c.vz);
      if (c.s === S.FLY) { c.vy -= 13 * DT; c.y += c.vy * DT; } else { const k = Math.max(0, 1 - (c.ty === CR.HEAVY ? 9 : 5.5) * DT / (sp || 1)); c.vx *= k; c.vz *= k; if (sp < .7) { c.s = S.REST; c.vx = c.vz = 0; c.o = -1; } }
      let gone = false;
      for (const p of this.p) { // impacto validado acá, en el anfitrión
        if (p.out || p.i === c.o && c.s === S.FLY && c.n === 0 || p.i === c.o && sp < 4 || sp < 2.5) continue; const dx = p.x - c.x, dz = p.z - c.z;
        if (hyp(dx, dz) < .85 + (p.big || 0) && c.y < p.y + (p.big ? 2.6 : 1.35) && c.y + CRH > p.y + .05) {
          if (p.i === c.o && c.s === S.SLIDE && c.n === 0) continue;
          if (c.ty === CR.BOMB) { this.boom(c); gone = true; break; }
          if (p.inv > 0) continue;
          const kb = (c.ty === CR.HEAVY ? 13 : c.ty === CR.BOUNCE ? 9 : 8) * (c.mul || 1), sh = p.shd > 0; this.hurt(p, DMG[c.ty] + (c.mul > 1 ? 1 : 0), c.vx, c.vz, kb, c.o); if (c.ty === CR.ICE && !p.out && !sh) { p.frz = 1.5; p.vx *= .3; p.vz *= .3; this.emit('ice', p.i); }
          if (c.ty === CR.BOUNCE && c.n < 5) { c.n++; const d = hyp(dx, dz) || 1; c.vx = -dx / d * sp * .8; c.vz = -dz / d * sp * .8; this.emit('boing', c.x, c.z); } else { this.smash(c); gone = true; } break;
        }
      }
      if (gone) continue;
      for (const o of this.e) if (o !== c && o.ty < 10 && o.s === S.REST && c.y < CRH * .8 && hyp(o.x - c.x, o.z - c.z) < .92 && sp > 1.5) { // carambola
        if (c.s === S.FLY && c.ty !== CR.HEAVY && c.ty !== CR.BOUNCE && c.ty !== CR.BOMB) { this.smash(c); gone = true; break; }
        const dx = o.x - c.x, dz = o.z - c.z, d = hyp(dx, dz) || 1; o.s = S.SLIDE; o.o = c.o; o.n = 1; o.mul = 1; o.vx = dx / d * sp * .8; o.vz = dz / d * sp * .8; if (o.ty === CR.BOMB && !o.t) o.t = 1.6; c.vx *= .2; c.vz *= .2; this.emit('thud', c.x, c.z); break;
      }
      if (gone) continue;
      if (c.y < 1.1 && this.wall(c, R, c.ty === CR.BOUNCE ? .95 : .3)) { c.n++; if (c.ty === CR.BOMB) this.emit('thud', c.x, c.z); else if (c.ty === CR.BOUNCE) { this.emit('boing', c.x, c.z); if (c.n > 6) { this.smash(c); continue; } } else if (sp > 6 && c.ty !== CR.HEAVY) { this.smash(c); continue; } else this.emit('thud', c.x, c.z); }
      if (!this.floor(c.x, c.z)) { if (c.y <= 0 || c.s === S.SLIDE) { c.s = S.FALL; c.vy = Math.min(0, c.vy); } }
      else if (c.s === S.FLY && c.y <= 0 && c.vy < 0) { c.y = 0; c.n++; if (c.ty === CR.BOUNCE && c.n < 7) { c.vy = 4.6; this.emit('boing', c.x, c.z); } else { c.s = S.SLIDE; c.vx *= .6; c.vz *= .6; this.emit('thud', c.x, c.z); } }
    }
    for (const p of this.p) {
      if (p.out === 1) { if (p.y < -7) { p.hp -= 1; if (p.hp <= 0) this.elim(p); else this.respawn(p); } }
      else if (!p.out && p.y < -1.2) { p.out = 1; this.loose(p); this.stats[p.i].fall++; if (p.by >= 0) this.stats[p.by].ko++; this.emit('fall', p.i, p.by); }
    }
    if (!this.live) return;
    if ((this.next -= DT) <= 0 && this.e.filter(c => c.ty < 10).length < 15) { this.next = this.small ? 1 : 1.35; this.spawn(); }
    if (!this.fijo && !this.small && this.clock > T_SHRINK) { this.small = 1; this.warn = 3; this.emit('warn'); }
    if (this.warn > 0 && (this.warn -= DT) <= 0) { this.half = SMALL; this.small = 2; this.emit('collapse'); }
    if (this.p.filter(p => p.out !== 2).length <= 1 || this.clock >= this.dur) this.finish();
  }
  respawn(p) { let b = -1, bx = 0, bz = 0; for (let k = 0; k < 14; k++) { const x = (this.rnd() - .5) * 8, z = (this.rnd() - .5) * 8; let d = 9; for (const q of this.p) if (q !== p && !q.out) d = Math.min(d, hyp(q.x - x, q.z - z)); for (const c of this.e) if (c.ty < 10) d = Math.min(d, hyp(c.x - x, c.z - z) * 1.5); if (d > b) { b = d; bx = x; bz = z; } } Object.assign(p, { x: bx, z: bz, y: 7, vx: 0, vy: 0, vz: 0, out: 0, stun: 0, inv: 2.6, g: 0, by: -1 }); this.emit('back', p.i); }
  spawn() {
    for (let k = 0; k < 12; k++) {
      const L = (this.small ? SMALL : HALF) - 1, x = (this.rnd() * 2 - 1) * L, z = (this.rnd() * 2 - 1) * L;
      if (this.p.some(p => !p.out && hyp(p.x - x, p.z - z) < 1.7) || this.e.some(c => c.ty < 10 && hyp(c.x - x, c.z - z) < 1.2)) continue;
      const low = this.p.some(p => p.out !== 2 && p.hp <= 2), r = this.rnd() * (low ? 100 : 94); // equilibrio: la curativa sale más si alguien está mal
      this.crate(this.opts.mod === 'bombas' ? r < 86 ? 2 : 6 : r < 38 ? 0 : r < 52 ? 1 : r < (this.small ? 76 : 67) ? 2 : r < 79 ? 3 : r < 87 ? 4 : r < 93 ? 5 : 6, x, z); return;
    }
  }
  stepItem(c) {
    c.t -= DT; if (c.t <= 0) return this.kill(c); c.r += 2.5 * DT; c.vy -= 18 * DT; c.x += c.vx * DT; c.z += c.vz * DT; c.y += c.vy * DT; if (c.y < .35 && this.floor(c.x, c.z)) { c.y = .35; c.vy = c.vy < -2 ? -c.vy * .4 : 0; c.vx *= .8; c.vz *= .8; } if (c.y < -6) return this.kill(c);
    if (c.t < 8.6) for (const p of this.p) if (!p.out && hyp(p.x - c.x, p.z - c.z) < .8 && Math.abs(p.y + .5 - c.y) < 1.1) { this.gain(p, c.ty); return this.kill(c); }
  }
  finalOrder() { return this.rankBy(p => p.out === 2 ? [0, p.q5, 0] : [1, p.hp, p.sc]); }
}
