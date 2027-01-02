/* TRIPLE FRONTERA · armas: selector, botones de combate en el celular, mira telescópica, granadas y calma para los mensajes */
'use strict';
/* ---------- dibujo de cada arma, sacado de su propio modelo ---------- */
const ICONO = {}; function iconoArma(k, color) {
  const id = k + (color || ''); if (ICONO[id]) return ICONO[id]; modeloArma(k); const g = _arm[k], b = g.boundingBox, P = g.attributes.position, C = g.attributes.color, c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 264; c.height = 104; const e = Math.min(250 / (b.max.x - b.min.x), 92 / (b.max.z - b.min.z), 420), ox = 132 - (b.max.x + b.min.x) / 2 * e, oy = 52 + (b.max.z + b.min.z) / 2 * e, N = g.attributes.normal;
  for (let i = 0; i < P.count; i += 3) { if (N.getY(i) > .2) continue; const l = [C.getX(i), C.getY(i), C.getZ(i)].map(v => Math.min(255, (Math.pow(v, 1 / 2.2) * 1.25 + .1) * 255 | 0)); x.fillStyle = x.strokeStyle = color || `rgb(${l})`; x.beginPath(); for (let q = 0; q < 3; q++) x[q ? 'lineTo' : 'moveTo'](ox + P.getX(i + q) * e, oy - P.getZ(i + q) * e); x.closePath(); x.fill(); x.stroke(); }
  return ICONO[id] = c.toDataURL();
}
/* ---------- selector: una ficha con lo que llevás en la mano; al tocarla se abre todo lo que tenés ---------- */
const misArmas = () => Object.keys(ARMAS).filter(k => k in G.armas), balasDe = k => !esTiro(k) ? '' : k === 'granada' ? `${G.armas[k]}` : `${CARG[k] ?? Math.min(CARGADOR[k], G.armas[k])} / ${G.armas[k] - (CARG[k] ?? Math.min(CARGADOR[k], G.armas[k]))}`;
function elegirArma(k) { if (J.arm === k || J.arrestando || J.caido) return; J.arm = k; if (k) son.toca(LARGAS.has(k) ? 'correL' : 'corre', { v: .45 }); }
{ const s = $('#sel'), l = $('#sell'), f = $('#selb'); const abre = si => { l.hidden = !si; f.ariaExpanded = si; if (si) { l.innerHTML = [null, ...misArmas()].map((k, i) => `<button data-k="${k || ''}" aria-pressed="${J.arm === k || !k && !J.arm}">${k ? `<img alt="" src="${iconoArma(k, '#f6ead2')}">` : '<b>✋</b>'}<span>${k ? ARMAS[k][0] : 'Sin arma'}</span><small>${k ? balasDe(k) : ''}</small></button>`).join(''); } };
  f.addEventListener('pointerdown', e => { e.preventDefault(); if (!pausa) abre(l.hidden); }); l.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; elegirArma(b.dataset.k || null); abre(false); });
  cv.addEventListener('pointerdown', () => { if (!l.hidden) abre(false); });
  let t = 0; GANCHOS.pinta.push(dt => { if ((t -= dt) > 0) return; t = .1; const ok = !J.veh && !J.nada && !J.foto && !J.arrestando && misArmas().length > 0; if (s.hidden === ok) { s.hidden = !ok; if (!ok) abre(false); } const a = J.arm, h = ok ? `${a}|${a && balasDe(a)}|${J.recarga > 0}` : ''; if (s._h !== h) { s._h = h; f.innerHTML = a ? `<img alt="" src="${iconoArma(a, '#f6ead2')}"><span>${J.recarga > 0 ? 'Recargando…' : balasDe(a) || ARMAS[a][0]}</span>` : `<span>Armas${TACTIL ? '' : ' (Q)'}</span>`; f.ariaLabel = a ? `${ARMAS[a][0]}. Cambiar de arma` : 'Elegir arma'; f.classList.toggle('poca', !!a && esTiro(a) && a !== 'granada' && (CARG[a] ?? 9) < CARGADOR[a] * .25); }
    document.body.classList.toggle('armado', TACTIL && ok && esTiro(a)); document.body.classList.toggle('lio', LIO); $('#bZ').classList.toggle('on', !!TEC.apunta); });
  /* apuntar: en el celular queda puesto hasta que lo sacás */
  $('#bZ').addEventListener('pointerdown', e => { e.preventDefault(); if (!pausa) TEC.apunta = !TEC.apunta; }); }
/* ---------- mira telescópica ---------- */
{ const c0 = camara; camara = function (dt) { if (!J.lupa || CINE) return c0(dt); const S = Math.sin(camY), C = Math.cos(camY), y = J.p.y + (J.agacha ? 1.05 : 1.62), v = J.vel > .5 ? .012 : .0035; sacude *= Math.exp(-dt * 7); cam.position.set(J.p.x + S * .25, y, J.p.z + C * .25); cam.lookAt(J.p.x + S * 4, y - Math.sin(camP) * 4 + Math.sin(tiempo * 1.3) * v + sacude * R(-.3, .3), J.p.z + C * 4); cam.fov = mez(cam.fov, 13, 1 - Math.exp(-dt * 14)); cam.updateProjectionMatrix(); J.g.visible = false; }; }
/* ---------- granadas ---------- */
const GRAN = []; function lanzar() {
  if (J.rec > 0) return; J.rec = ARMAS.granada[3]; if (--G.armas.granada <= 0) { delete G.armas.granada; setTimeout(() => { if (J.arm === 'granada') J.arm = null; }, 350); } CARG.granada = G.armas.granada; J.r = camY; J.apT = .5; J.golpea('palo', () => { }); son.toca('saca', { v: .5, tono: 1.5 }); const d = _fw.set(0, 0, -1).applyQuaternion(cam.quaternion), m = modeloArma('granada'), v = TEC.apunta ? 21 : 16; m.position.set(J.p.x + Math.sin(J.r) * .5, J.p.y + 1.6, J.p.z + Math.cos(J.r) * .5); esc.add(m); GRAN.push({ m, v: new V3(d.x * v, d.y * v + 4.2, d.z * v), t: 2.4 });
  if (!MI?.tiroteo && G.carrera !== 'policia') delito(1, 'Tiraste una granada');
}
/* ---------- calma: mientras te persiguen o te tiran, lo que no es urgente espera ---------- */
let lioT = 0, calma = 9; GANCHOS.paso.push(dt => {
  const lu = J.lupa; J.lupa = J.arm === 'precision' && TEC.apunta && !J.veh && !J.nada && !J.caido && !(J.recarga > 0); if (lu && !J.lupa) J.g.visible = true; $('#lupa').hidden = !J.lupa; if (TEC.apunta && TACTIL && (!esTiro(J.arm) || J.veh || TEC.fondo)) TEC.apunta = false;
  for (let i = GRAN.length; i--;) { const g = GRAN[i], p = g.m.position; g.t -= dt; g.v.y -= 13 * dt; const nx = p.x + g.v.x * dt, nz = p.z + g.v.z * dt; if (tapado(nx, p.y, nz) && p.y > suelo(p.x, p.z) + .1) { g.v.x *= -.35; g.v.z *= -.35; } else { p.x = nx; p.z = nz; } p.y += g.v.y * dt; const s = Math.max(suelo(p.x, p.z, p.y + .4), agua(p.x)) + .05; if (p.y < s) { p.y = s; if (g.v.y < -2) son.ruido(1800, .04, .2 / (1 + dist(p, J.p) * .1), 'highpass'); g.v.y *= -.32; g.v.x *= .6; g.v.z *= .6; } g.m.rotation.x += g.v.length() * dt * 2; if (g.t <= 0) { g.m.removeFromParent(); GRAN.splice(i, 1); /* la misma explosión que los autos, sin auto */ explota({ p: new V3(p.x, p.y - .5, p.z), mp: { color: { set() { } } } }); } }
  if ((lioT -= dt) > 0) return; lioT = .4; const ya = buscado() > 0 || [...PERSONAS].some(p => p.malo && p.enojo && !p.pasivo && !p.caido && dist(p.p, J.p) < 60); calma = ya ? 0 : calma + .4; LIO = calma < 3; if (!LIO && COLA.length && !pausa && (calma * 10 | 0) % 40 < 4) aviso(COLA.shift());
});
