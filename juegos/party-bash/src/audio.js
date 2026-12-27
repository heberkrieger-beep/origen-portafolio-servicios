// AudioManager: música en loop sin cortes, efectos en un solo archivo, voces por personaje y volúmenes separados.
import { CHARS } from './game/registry.js';
import { asset } from './view/actors.js';
export class AudioManager {
  constructor(save) { this.save = save; this.buf = {}; this.last = {}; }
  async init() { // se llama en el primer toque (los navegadores no dejan sonar antes)
    if (this.ctx) return this.ctx.resume(); const c = this.ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); const L = c.createDynamicsCompressor(); L.threshold.value = -12; L.ratio.value = 6; L.connect(c.destination); for (const k of ['musica', 'efectos', 'voces']) { this[k] = c.createGain(); this[k].connect(L); } this.volumes();
    this.meta = await (await fetch(asset('assets/audio/audio.json'))).json(); const b = await this.load('efectos'); const d = b.getChannelData(0), n = b.sampleRate * .3; let m = 0, at = 0; for (let i = 0; i < n; i++) if (Math.abs(d[i]) > m) { m = Math.abs(d[i]); at = i; } this.off = at / b.sampleRate - this.meta.efectos.marca; this.ready = true; if (this.want) this.music(this.want, true);
  }
  async load(n) { return this.buf[n] ||= await fetch(asset(`assets/audio/${n}.mp3`)).then(r => r.arrayBuffer()).then(a => this.ctx.decodeAudioData(a)); }
  volumes() { if (!this.ctx) return; const s = this.save.d.audio, t = this.ctx.currentTime; this.musica.gain.setTargetAtTime(s.musica * .42, t, .05); this.efectos.gain.setTargetAtTime(s.efectos * .8, t, .05); this.voces.gain.setTargetAtTime(s.voces * .75, t, .05); }
  play(n, { v = 1, r = 1, x = null, bus = 'efectos' } = {}) {
    if (!this.ready || this.ctx.state !== 'running') return; const q = this.meta.efectos.s[n]; if (!q) return console.warn('sonido?', n); const t = this.ctx.currentTime; if (t - (this.last[n] || -1) < .035) return; this.last[n] = t;
    const s = this.ctx.createBufferSource(), g = this.ctx.createGain(); s.buffer = this.buf.efectos; s.playbackRate.value = r * (.95 + Math.random() * .1); g.gain.value = v; s.connect(g); if (x !== null && this.ctx.createStereoPanner) { const p = this.ctx.createStereoPanner(); p.pan.value = Math.max(-.7, Math.min(.7, x / 11)); g.connect(p).connect(this[bus]); } else g.connect(this[bus]); s.start(t, Math.max(0, q[0] + this.off), q[1] + .02);
  }
  voz(ch, k) { const n = { ay: 3, esfuerzo: 2, caer: 2, gana: 2, pierde: 1, hola: 1 }[k]; this.play(k + (1 + Math.random() * n | 0), { r: CHARS[ch]?.pitch || 1, bus: 'voces', v: k === 'esfuerzo' ? .5 : .9 }); }
  async music(n, force) { if (this.want === n && !force) return; this.want = n; if (!this.ready) return; this.stop(.35); if (!n) return; const b = await this.load(n); if (this.want !== n) return; const s = this.ctx.createBufferSource(), g = this.ctx.createGain(); s.buffer = b; const L = this.meta[n]?.loop; if (L) { s.loop = true; s.loopStart = .2; s.loopEnd = .2 + L; } s.connect(g).connect(this.musica); g.gain.value = 1; s.start(0, L ? .2 : 0); this.cur = { s, g }; }
  stop(f = .4) { const c = this.cur; if (!c) return; const t = this.ctx.currentTime; c.g.gain.setTargetAtTime(0, t, f / 3); c.s.stop(t + f * 2); this.cur = null; }
  hurry(on) { if (this.cur) this.cur.s.playbackRate.setTargetAtTime(on ? 1.13 : 1, this.ctx.currentTime, .4); }
}
