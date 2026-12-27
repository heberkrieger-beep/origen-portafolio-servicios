// Sala de portales de la Historia: plaza de piedra gastada entre ruinas, de noche y con antorchas.
import * as T from '../../vendor/three.js';
import * as K from './kit.js';
import { mats, start, water, bush, palm, wind } from './arenas.js';
import { SR } from '../game/sala.js';
const { bb, at, rnd, mesh, rock, lathe } = K;
export function ruinas(q) {
  K.seed(47); const { stone, wood, leaf: LF, metal } = mats(), S = start({ ex: 1.45, sun: '#b8c8ff', si: 2.5, dir: [6, 12, 6], sky: '#8fa4d8', gnd: '#5a4030', hi: 2 }, K.sky('#070b1a', '#1c2648', '#4a3a5a', { sun: [690, 120, 15, '#f2f4ff'], clouds: '#39446a', stars: 160, hills: [[262, 46, '#1a2036', 'pico'], [280, 34, '#131826']] }), ['#1a2038', 24, 72]), R = SR + 1.4;
  // plaza: anillos de losas con el piso quebrado en el borde
  const fl = [at(new T.CylinderGeometry(R * .98, R * .8, 1.6, 28), 0, -1.02, 0)]; K.paint(fl[0], '#4a443c'); const cols = ['#8d8470', '#7d7562', '#9a917c', '#726a59'];
  for (let k = 0, r = 1.5; r < R; r += 1.32, k++) { const n = Math.round(r * 4.4); for (let i = 0; i < n; i++) { const a = (i + (k % 2) * .5) / n * 6.283, w = 6.283 * r / n - .06; if (r > R - 1.4 && rnd() < .14) continue; fl.push(at(bb(w, .3, 1.24, .05, cols[rnd(4) | 0]), Math.sin(a) * r, -.15 + rnd(-.02, .015), Math.cos(a) * r, 0, a, 0)); } }
  fl.push(at(bb(1.5, .3, 1.5, .06, '#b09a6a'), 0, -.13, 0, 0, .785, 0)); S.add(mesh(fl, stone));
  // emblema: engranaje de bronce incrustado
  const ge = [at(K.paint(new T.TorusGeometry(.95, .09, 6, 28).rotateX(1.571), '#b8801e'), 0, .02, 0)]; for (let k = 0; k < 10; k++) { const a = k * .628; ge.push(at(bb(.26, .1, .24, .03, '#b8801e'), Math.sin(a) * 1.14, .02, Math.cos(a) * 1.14, 0, a, 0)); } S.add(mesh(ge, metal));
  // columnas rotas, cabezas de piedra y escombros alrededor
  const st = [], gr = []; for (let k = 0; k < 9; k++) { const a = -2.75 + k * .6875 + .34, x = Math.sin(a) * (R + 1.6), z = Math.cos(a) * (R + 1.6); if (z > 5) continue; const h = [5.4, 3.2, 6.4, 4.2][k % 4]; for (let y = 0; y < h; y += 1.05) st.push(at(lathe([[.62, 0], [.66, .1], [.6, .95], [.64, 1.04]], 12, cols[(k + y | 0) % 4]), x, y - 1.2, z, 0, rnd(6), 0)); if (k % 2) st.push(at(bb(1.7, .4, 1.7, .08, '#9a917c'), x, h - .8, z, rnd(-.06, .06), rnd(1), rnd(-.06, .06))); }
  for (let k = 0; k < 16; k++) { const a = rnd(6.28), r = R + rnd(.2, 3); st.push(at(rock(rnd(.3, .9), cols[k % 4]), Math.sin(a) * r, -.9, Math.cos(a) * r)); }
  for (const [x, z, s] of [[-14, -13, 1.7], [14, -13, 1.7], [0, -19, 2.6]]) { const y = -2; st.push(at(bb(3 * s, 4 * s, 2.4 * s, .3, '#6f6858'), x, y + 2 * s, z), at(bb(3.3 * s, .7 * s, 2.7 * s, .2, '#5f594b'), x, y + 3.3 * s, z), at(bb(.7 * s, 1.5 * s, .6 * s, .12, '#7d7562'), x, y + 2.2 * s, z + 1.35 * s), at(bb(1.9 * s, .4 * s, .3 * s, .06, '#2a2620'), x, y + .95 * s, z + 1.2 * s)); for (const e of [-1, 1]) { gr.push([x + e * .82 * s, y + 2.55 * s, z + 1.35 * s, '#ff7a2a']); st.push(at(bb(.7 * s, .45 * s, .3 * s, .08, '#1a1714'), x + e * .82 * s, y + 2.55 * s, z + 1.12 * s)); } }
  for (let k = 0; k < 20; k++) { const a = k * .314, r = 24 + rnd(6); st.push(at(rock(rnd(4, 7), '#232a35', { flat: .9 }), Math.sin(a) * r, -5, Math.cos(a) * r)); } S.add(mesh(st, stone));
  S.add(water('#0c2233', '#27586e', 110, 22, -2.2)); const pl = []; for (let k = 0; k < (q ? 26 : 14); k++) { const a = rnd(6.28), r = R + rnd(.6, 3.4); if (Math.cos(a) > .75) continue; for (const l of bush(7, rnd(.8, 1.5), '#1f3d2f', '#33543a')) pl.push(at(l, Math.sin(a) * r, -1, Math.cos(a) * r)); } S.add(mesh(pl, LF, { recv: false }));
  for (const [x, z, h] of [[-13, -5, 6], [13.5, -6, 6.6], [-11.5, 5, 5], [12, 4.5, 5.2]]) { const p = palm(h, 1.2); p.position.set(x, -1.3, z); wind(p, .025, 1.1); S.group.add(p); }
  // antorchas
  S.fire = []; const tr = []; for (const a of [-2.42, -1.28, 1.28, 2.42, -.72, .72]) { const x = Math.sin(a) * (R - .15), z = Math.cos(a) * (R - .15); tr.push(at(K.paint(new T.CylinderGeometry(.09, .13, 1.7, 7), '#3a3d44'), x, .8, z), at(K.paint(new T.CylinderGeometry(.3, .16, .34, 8), '#b8801e'), x, 1.75, z)); S.fire.push([x, 2, z]); gr.push([x, 2.2, z, '#ff9a3a']); } S.add(mesh(tr, metal)); const G = K.glow(gr, 2.6); S.group.add(G); S.ups.push((d, t) => { G.material.size = 2.6 + Math.sin(t * 9) * .2; });
  return S;
}
