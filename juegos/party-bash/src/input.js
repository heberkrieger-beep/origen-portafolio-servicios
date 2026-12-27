// InputManager: táctil multitoque, teclado y mandos. Devuelve siempre el mismo formato {x,y,b,ax,ay}.
import { A, B, X, ASSIST, hyp } from './game/base.js';
const KEYS = { ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', KeyJ: 'A', KeyZ: 'A', Enter: 'A', Space: 'B', KeyK: 'X', KeyX: 'X', KeyE: 'X' }, BIT = { A, B, X };
export class InputManager {
  constructor(root, save) {
    this.root = root; this.save = save; this.keys = {}; this.st = null; this.bt = {}; this.stick = { x: 0, y: 0 }; this.aim = { x: 0, y: 0 }; this.device = save.touch ? 'touch' : 'key'; this.on = false; this.btns = {};
    root.innerHTML = `<div class="zone" data-z="joy"></div><div class="joy" data-c="joy"><i></i></div>${['X', 'B', 'A'].map(k => `<button class="tb tb${k}" data-c="${k}" tabindex="-1" aria-label="${k}"><b></b><span></span></button>`).join('')}`; this.joy = root.querySelector('.joy'); this.knob = this.joy.firstChild;
    addEventListener('keydown', e => { const k = KEYS[e.code]; if (!k || !this.on || e.target.tagName === 'INPUT') return; e.preventDefault(); this.keys[k] = 1; this.setDev('key'); }); addEventListener('keyup', e => { const k = KEYS[e.code]; if (k) this.keys[k] = 0; }); addEventListener('blur', () => this.clear());
    root.addEventListener('pointerdown', e => this.down(e)); for (const t of ['pointermove', 'pointerup', 'pointercancel']) addEventListener(t, e => t === 'pointermove' ? this.move(e) : this.up(e)); root.addEventListener('contextmenu', e => e.preventDefault()); this.layout();
  }
  setDev(d) { if (this.device !== d) { this.device = d; this.root.classList.toggle('hid', d !== 'touch'); this.onDevice?.(d); } }
  clear() { this.keys = {}; this.st = null; this.bt = {}; this.stick = { x: 0, y: 0 }; this.aim = { x: 0, y: 0 }; this.root.querySelectorAll('.on').forEach(n => n.classList.remove('on')); this.knob.style.transform = ''; this.joy.style.translate = ''; }
  show(btns) { this.btns = btns || {}; this.on = !!btns; this.clear(); this.root.hidden = !btns; this.root.classList.toggle('hid', this.device !== 'touch'); for (const k of ['A', 'B', 'X']) { const n = this.root.querySelector('.tb' + k); n.hidden = !this.btns[k]; n.lastChild.textContent = this.btns[k] || ''; } }
  text(k, t) { const n = this.root.querySelector('.tb' + k).lastChild; if (n.textContent !== t) n.textContent = t; }
  cool(k, v) { this.root.querySelector('.tb' + k).style.setProperty('--cd', v); }
  layout() { const c = this.save.d.ctl, s = this.root.style; s.setProperty('--k', c.size); s.setProperty('--al', c.alpha); this.root.classList.toggle('left', c.left); for (const n of this.root.querySelectorAll('[data-c]')) { const p = c.pos[n.dataset.c]; n.style.left = p ? p[0] * 100 + '%' : ''; n.style.top = p ? p[1] * 100 + '%' : ''; n.classList.toggle('mv', !!p); } }
  down(e) {
    if (e.pointerType !== 'mouse') this.setDev('touch'); const b = e.target.closest('[data-c]'), k = b?.dataset.c; e.preventDefault(); if (e.target.releasePointerCapture && e.target.hasPointerCapture?.(e.pointerId)) e.target.releasePointerCapture(e.pointerId);
    if (this.edit) { if (b) { const r = b.getBoundingClientRect(); this.drag = { id: e.pointerId, b, dx: e.clientX - r.left - r.width / 2, dy: e.clientY - r.top - r.height / 2 }; } return; }
    if (k && k !== 'joy') { this.bt[e.pointerId] = { k, x: e.clientX, y: e.clientY }; b.classList.add('on'); this.buzz(8); return; } if (this.st) return;
    const r = this.joy.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, near = hyp(e.clientX - cx, e.clientY - cy) < r.width * .55; this.st = { id: e.pointerId, x: near ? cx : e.clientX, y: near ? cy : e.clientY, R: r.width * .42 }; if (!near) this.joy.style.translate = `${e.clientX - cx}px ${e.clientY - cy}px`; this.joy.classList.add('on'); this.move(e);
  }
  move(e) {
    if (this.drag?.id === e.pointerId) { const { b, dx, dy } = this.drag, x = Math.min(.96, Math.max(.04, (e.clientX - dx) / innerWidth)), y = Math.min(.92, Math.max(.08, (e.clientY - dy) / innerHeight)); this.save.d.ctl.pos[b.dataset.c] = [x, y]; this.layout(); return; }
    if (this.st?.id === e.pointerId) { const s = this.st, c = this.save.d.ctl; let dx = e.clientX - s.x, dy = e.clientY - s.y; const d = hyp(dx, dy) || 1, m = Math.min(1, d / s.R); this.knob.style.transform = `translate(${dx / d * m * s.R}px,${dy / d * m * s.R}px)`; const v = m < c.dead ? 0 : Math.min(1, (m - c.dead) / (1 - c.dead) * c.sens); this.stick = { x: dx / d * v, y: dy / d * v }; }
    const b = this.bt[e.pointerId]; if (b?.k === 'A') { const dx = e.clientX - b.x, dy = e.clientY - b.y, d = hyp(dx, dy); this.aim = d > 22 ? { x: dx / d, y: dy / d } : { x: 0, y: 0 }; }
  }
  up(e) { if (this.drag?.id === e.pointerId) { this.drag = null; this.save.write(); return; } if (this.st?.id === e.pointerId) { this.st = null; this.stick = { x: 0, y: 0 }; this.knob.style.transform = ''; this.joy.style.translate = ''; this.joy.classList.remove('on'); } const b = this.bt[e.pointerId]; if (b) { delete this.bt[e.pointerId]; if (!Object.values(this.bt).some(o => o.k === b.k)) this.root.querySelector('.tb' + b.k).classList.remove('on'); if (b.k === 'A') this.clearAim = 2; } }
  read() {
    if (!this.on) return { x: 0, y: 0, b: 0, ax: 0, ay: 0 }; const k = this.keys; let x = this.stick.x + (k.r ? 1 : 0) - (k.l ? 1 : 0), y = this.stick.y + (k.d ? 1 : 0) - (k.u ? 1 : 0), b = 0, ax = this.aim.x, ay = this.aim.y; const only = !this.btns.B;
    for (const n of ['A', 'B', 'X']) if (k[n] || Object.values(this.bt).some(o => o.k === n)) b |= only && n === 'B' ? A : BIT[n];
    for (const g of navigator.getGamepads?.() || []) if (g?.connected) { const D = Math.max(.16, this.save.d.ctl.dead), s = (a, c) => { const m = hyp(a, c); return m < D ? [0, 0] : [a / m * Math.min(1, (m - D) / (1 - D)), c / m * Math.min(1, (m - D) / (1 - D))]; }, [lx, ly] = s(g.axes[0] || 0, g.axes[1] || 0), [rx, ry] = s(g.axes[2] || 0, g.axes[3] || 0), P = i => g.buttons[i]?.pressed; x += lx + (P(15) ? 1 : 0) - (P(14) ? 1 : 0); y += ly + (P(13) ? 1 : 0) - (P(12) ? 1 : 0); if (P(2) || P(7) || P(5)) b |= A; if (P(0)) b |= only ? A : B; if (P(1) || P(3)) b |= X; if (rx || ry) { ax = rx; ay = ry; } if (lx || ly || b) this.setDev('pad'); }
    const m = hyp(x, y); if (m > 1) { x /= m; y /= m; } if (this.clearAim && !--this.clearAim && !Object.values(this.bt).some(o => o.k === 'A')) this.aim = { x: 0, y: 0 }; if (this.save.d.ctl.assist) b |= ASSIST; const q = v => Math.round(v * 100) / 100; return { x: q(x), y: q(y), b, ax: q(ax), ay: q(ay) };
  }
  buzz(ms) { if (this.save.d.ctl.vibra && this.device === 'touch') navigator.vibrate?.(ms); }
}
