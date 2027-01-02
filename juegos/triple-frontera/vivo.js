/* TRIPLE FRONTERA · vivo: los camiones de tu organización andan de verdad por la calle, tu gente trabaja en el galpón y la ciudad te comenta lo que hacés */
'use strict';
/* ---------- carteles de lo que dice la gente: cuatro lienzos que se reciclan ---------- */
const BURBUJAS = []; function decir(p, t, s = 3.4) {
  if (!p?.g || p.caido || p.oculto) return; let d = BURBUJAS.find(q => q.p === p) || BURBUJAS.find(q => !q.p); if (!d) { if (BURBUJAS.length >= 4) return; const c = document.createElement('canvas'); c.width = 512; c.height = 72; const m = new T.CanvasTexture(c); m.colorSpace = T.SRGBColorSpace; d = { c, m, s: new T.Sprite(new T.SpriteMaterial({ map: m, depthTest: false, transparent: true })) }; d.s.scale.set(2.9, .41, 1); d.s.renderOrder = 9; esc.add(d.s); BURBUJAS.push(d); }
  const g = d.c.getContext('2d'); g.clearRect(0, 0, 512, 72); g.font = '700 34px "Barlow Condensed",sans-serif'; g.textAlign = 'center'; const w = Math.min(508, g.measureText(t).width + 34); g.fillStyle = 'rgba(244,236,216,.94)'; g.beginPath(); g.roundRect ? g.roundRect(256 - w / 2, 5, w, 60, 14) : g.rect(256 - w / 2, 5, w, 60); g.fill(); g.fillStyle = '#1c1512'; g.fillText(t, 256, 46, 480); d.m.needsUpdate = true; d.p = p; d.t = s; d.s.visible = true;
}
GANCHOS.pinta.push(dt => { for (const d of BURBUJAS) if (d.p) { if (!pausa) d.t -= dt; if (d.t <= 0 || d.p.caido || !PERSONAS.has(d.p)) { d.p = null; d.s.visible = false; } else { d.s.position.set(d.p.p.x, d.p.p.y + (d.p.agacha ? 1.5 : 2.08), d.p.p.z); /* pegado a la cámara taparía todo */ d.s.visible = d.s.position.distanceTo(cam.position) > 2.6; } } });

/* ---------- viajes en la calle ---------- */
const CAMINO = new WeakMap, DURA = 3; let alarT = 0, sigo = null;
const tipoViaje = v => v.o ? ['hatch', 'furgon', 'camion'][EQ(v.de).n] : 'pickup', posta = (c, P, desde) => { c.P = P; c.cum = [0]; for (let i = 1; i < P.length; i++) c.cum.push(c.cum[i - 1] + dist(NODOS[P[i - 1]], NODOS[P[i]])); c.L = c.cum.at(-1) || 1; c.L0 ??= c.L; };
function caminoDe(v) { let c = CAMINO.get(v); if (!c) { const a = SITIO.dep[v.de], b = SITIO.dep[v.a], P = ruta(nodoCerca(a.x, a.z), nodoCerca(b.x, b.z)); if (!P || P.length < 2) return null; c = { v: null, es: 0, q: 0, no: 0 }; posta(c, P); CAMINO.set(v, c); } return c; }
function enRuta(c, s) { let i = 1; while (i < c.P.length - 1 && c.cum[i] < s) i++; const A = NODOS[c.P[i - 1]], B_ = NODOS[c.P[i]], k = lim((s - c.cum[i - 1]) / (c.cum[i] - c.cum[i - 1] || 1), 0, 1), r = Math.atan2(B_.x - A.x, B_.z - A.z); return { i, r, x: A.x + (B_.x - A.x) * k - Math.cos(r) * 2.9, z: A.z + (B_.z - A.z) * k + Math.sin(r) * 2.9 }; }
const faltaV = v => Math.max(0, v.t - G.jug), dondeV = v => { const c = caminoDe(v); return c ? c.v ? c.v.p : enRuta(c, c.L - lim(faltaV(v) / DURA * c.L0, 0, c.L)) : SITIO.dep[v.a]; }, valorV = v => Object.entries(v.c).reduce((s, [k, n]) => s + BIENES[k][2][v.a] * n, 0);
function sacaCamion(c) { const q = c.v; c.v = null; if (q && VEH.has(q) && q !== J.veh) q.quitar(); }
/* se perdió la carga: la misma cuenta que hace viajesPaso cuando los agarran */
function cayoViaje(v, por) { const c = CAMINO.get(v), i = G.viajes.indexOf(v); if (i < 0) return; G.viajes.splice(i, 1); if (c) sacaCamion(c); if (v.o) { ORG().g -= Object.entries(v.c).reduce((s, [k, n]) => s + precio(k, BIENES[k][3]) * n, 0); diario(`${por} camino a ${PAIS[v.a].n}: se perdió la carga`); if (Object.keys(v.c).some(k => BIENES[k][4])) evidencia(3, 'Cayó una carga de tu organización'); } aviso(`${por}: se perdió la carga que iba a ${PAIS[v.a].n}`, 7); son.mal(); if (sigo === v) sigo = null; }
function salvado(v, c) { v.al = 0; c.g = null; const n = Math.round(150 + valorV(v) * .1); cobrar(n, 'salvaste la carga'); if (enL()) sumaXP(40); if (v.o) diario(`Frenaste un asalto camino a ${PAIS[v.a].n}`); flash('Hubo tiros en la ruta: quisieron robar un camión y no pudieron'); }
function viajeVivo(v, dt) {
  const c = caminoDe(v); if (!c) return; /* la suerte se tira una vez, al salir */ if (v.as === undefined) { v.as = Math.random() < v.r ? R(.25, .75) : 0; v.r = 0; }
  const mio = c.v && J.veh === c.v; if (c.v && !VEH.has(c.v)) c.v = null; if (c.v && c.v.hp <= 0) return cayoViaje(v, 'Destruyeron el camión');
  if (v.al > 0) { v.t += dt * .025; if (!MI) v.al -= dt; if (v.al <= 0) return cayoViaje(v, 'Asaltaron el camión'); }
  else if (v.as && 1 - faltaV(v) / DURA >= v.as) { v.as = 0; const puede = tiempo > alarT && !MI && !LIO && J.dentro == null && civ() && !window.SALA_RED && !J.arrestando && !G.viajes.some(q => q.al > 0); if (!puede) return cayoViaje(v, 'Agarraron a tu gente'); v.al = 170; alarT = tiempo + 260; const m = Math.round(dist(dondeV(v), J.p)); aviso(`🚨 Están asaltando tu camión a ${m > 950 ? (m / 1000).toFixed(1).replace('.', ',') + ' km' : m + ' m'}. Está en rojo en el mapa: tenés casi tres minutos`, 9); son.toca?.('bocina', { v: .6 }); sigo = v; }
  const o = dondeV(v), d = dist(o, J.p);
  if (mio) { /* lo manejás vos */ c.man = 1; v.t = G.jug + Math.max(.05, faltaV(v)); const s = SITIO.dep[v.a]; if (sigo !== v) { sigo = v; aviso(`Llevalo vos al galpón de ${PAIS[v.a].n}`, 5); } if (dist(J.p, s) < 24 && Math.abs(c.v.vel) < 9) { c.v.vx = c.v.vz = c.v.vel = 0; bajar(true); sacaCamion(c); v.t = G.jug; v.al = 0; const n = Math.round(80 + valorV(v) * .06); cobrar(n, 'entregaste vos la carga'); if (sigo === v) { sigo = null; destino = null; } } return; }
  if (!c.v) { if (d < (MOVIL ? 115 : 140) && tiempo > c.no && J.dentro == null && G.viajes.filter(q => CAMINO.get(q)?.v).length < 2) { const q = enRuta(c, c.L - lim(faltaV(v) / DURA * c.L0, 0, c.L)); c.v = new Vehiculo(esc, tipoViaje(v), q.x, q.z, q.r, G.mb?.c || '#c9a227'); c.v.org = 1; ponerIA(c.v, c.P[q.i - 1], c.P[q.i], c.P.slice(q.i + 1)); c.v.ia.vm = lim(c.L0 / (DURA * 40), 10, 16); c.q = 0; } else return; }
  const q = c.v; if (d > 190) { sacaCamion(c); return; }
  if (c.man || !q.ia) { /* te bajaste a mitad de camino: sigue el chofer desde ahí */ c.man = 0; const a = nodoCerca(q.p.x, q.p.z), b = SITIO.dep[v.a], P = ruta(a, nodoCerca(b.x, b.z)); if (!P || P.length < 2) { v.t = G.jug; return sacaCamion(c); } posta(c, P); q.mio = 0; ponerIA(q, P[0], P[1], P.slice(2)); q.ia.vm = 11; }
  if (v.al > 0) { q.vel = Math.max(0, q.vel - 14 * dt); q.fisica(dt, 0, 0, 1); if (c.g && c.g.every(p => !PERSONAS.has(p)) && !c.g.every(p => p.caido)) c.g = null; if (!c.g && d < 52) { const n = 3 + Math.min(2, G.riv.g); c.g = [...Array(n)].map((_, i) => { const a = q.r + 1 + i * 6.28 / n, p = new Persona(esc, de([1, 2, 3, 14]), q.p.x + Math.sin(a) * 4.6, q.p.z + Math.cos(a) * 4.6, { malo: 1, enojo: 1, hp: 55, tira: i % 2 }); BRAVOS.push(p); return p; }); decir(c.g[0], '¡Bajate del camión!'); } if (c.g?.every(p => p.caido)) salvado(v, c); return; }
  conducirIA(q, dt); const i = c.P.length - 1 - (q.ia.ruta?.length || 0), B_ = NODOS[c.P[i]], s = Math.max(0, c.cum[i] - dist(q.p, B_)); v.t = G.jug + Math.max(.02, (c.L - s) / c.L0 * DURA); if (d < 48) c.es += dt;
  c.q = Math.abs(q.vel) < .8 ? c.q + dt : 0; if (c.q > 16 && d > 22) { /* trabado: sigue sin dibujarse un rato */ sacaCamion(c); v.t = Math.max(G.jug + .02, v.t - 24 / c.L0 * DURA); c.no = tiempo + 9; return; }
  if (q.ia.fin || dist(q.p, SITIO.dep[v.a]) < 14) { v.t = G.jug; sacaCamion(c); if (c.es > 25) { cobrar(Math.round(40 + valorV(v) * .05), 'escoltaste la carga'); if (enL()) sumaXP(20); } }
}
{ const t0 = toma; toma = function (v) { if (v.org) { v.ia = null; v.mio = 1; } return t0.apply(this, arguments); }; }
GANCHOS.paso.push(dt => { for (const v of [...G.viajes]) viajeVivo(v, dt); if (sigo) { if (!G.viajes.includes(sigo)) { sigo = null; destino = null; } else if (!MI) { const o = J.veh && CAMINO.get(sigo)?.v === J.veh ? SITIO.dep[sigo.a] : dondeV(sigo); if (!destino || dist(destino, o) > 4) destino = { x: o.x, z: o.z }; } } });
{ const m0 = marcas; marcas = () => { const l = m0(); if (civ()) for (const v of G.viajes.slice(0, 10)) { const o = dondeV(v); l.push({ x: o.x, z: o.z, c: v.al > 0 ? '#ff4030' : '#ffd23f', s: v.al > 0 ? '!' : '', obj: v.al > 0 || v === sigo ? 1 : 0, cam: 1 }); } return l; }; }
/* para la pantalla de la organización */
const listaViajes = () => G.viajes.length ? `<h3>En la calle ahora</h3><div class="ops dos">${G.viajes.slice(0, 8).map((v, i) => `<button data-s="${i}">${MOD[tipoViaje(v)].n} a ${PAIS[v.a].n}<small>${v.al > 0 ? '¡Lo están asaltando!' : `${Math.round(lim(1 - faltaV(v) / DURA, 0, 1) * 100)} % del camino`} · lleva ${plata(valorV(v))}. Tocá para ir a cuidarlo</small></button>`).join('')}</div>` : '';
const seguirViaje = i => { const v = G.viajes[i]; if (!v) return; sigo = v; gpsT = 0; aviso('Te marqué el camión en el mapa. Si lo acompañás cerca, te llevás un extra', 6); };

/* ---------- tu gente en el galpón ---------- */
const NOMBRES_O = ['Tito', 'Mirta', 'Beto', 'Yamila', 'Pocho', 'Karina', 'Nacho', 'Lidia', 'Dante', 'Rosa', 'Maxi', 'Elva'], PLANTEL = []; let plantelDe = null, cajN = -1;
function armarPlantel(p) {
  vaciarPlantel(); plantelDe = p; if (!civ()) return; const e = EQ(p), S = SALA, L = []; for (const [k, tope] of [['seg', 2], ['comp', 2], ['pas', MOVIL ? 2 : 3], ['vend', 2]]) for (let i = 0; i < Math.min(tope, e[k]); i++) L.push([k, i]);
  L.forEach(([k, i], n) => { const x = k === 'seg' ? S.x + (i ? 2.6 : -2.6) : k === 'comp' ? S.x - 8.6 + i * 2 : k === 'vend' ? S.x + 6.2 : S.x - 3 + i * 1.6, z = k === 'seg' ? S.z + 7.7 : k === 'comp' ? S.z - 3.2 : k === 'vend' ? S.z - 1.6 + i * 2 : S.z + 1 + i, q = new Persona(esc, [3, 11, 2, 12, 14, 16, 4, 11][(n + p * 3) % 8], S.x, S.z, { aliado: 1 }); q.p.set(x, S.y, z); q.r = k === 'seg' ? Math.PI : k === 'vend' ? Math.PI / 2 : Math.PI; q.pu_ = k; q.nom = NOMBRES_O[(p * 4 + n) % 12]; q.et = i * 2.5; if (k === 'seg') q.arma('pistola'); if (k === 'pas') { const c = q.caja_ = new T.Mesh(new T.BoxGeometry(.5, .36, .4), new T.MeshStandardMaterial({ map: TX.madera, roughness: .9 })); c.position.set(0, 1.08, .42); c.visible = false; q.g.add(c); } else q.anim(k === 'seg' ? 'quieto' : 'hablar'); PLANTEL.push(q); });
}
function vaciarPlantel() { for (const q of PLANTEL) { q.caja_?.geometry.dispose(); q.caja_?.material.dispose(); q.quitar(); } PLANTEL.length = 0; plantelDe = null; }
GANCHOS.paso.push(dt => {
  const p = J.dentro != null && J.dentro < 3 && !J.puerta ? J.dentro : null; if (p !== plantelDe && (p != null || plantelDe != null)) { if (p == null) vaciarPlantel(); else armarPlantel(p); } if (p == null) return; const n_ = enDep(p); if (n_ !== cajN) { cajN = n_; acomodarCajones(); }
  for (const q of PLANTEL) { const S = SALA, d = dist(q.p, J.p); if (q.pu_ !== 'pas') { if (d < 3) q.r += lim(angDif(q.r, Math.atan2(J.p.x - q.p.x, J.p.z - q.p.z)), -3 * dt, 3 * dt); continue; }
    /* el pasero va y viene de la estantería a la puerta con los bultos */ if (q.et > 0) { q.et -= dt; q.anim('quieto'); continue; } const lleno_ = enDep(p) > 0, va = q.caja_.visible, x = va ? S.x + 1.2 : S.x - 6.5 + PLANTEL.indexOf(q) % 3 * 1.5, z = va ? S.z + 5.4 : S.z - 4.9; if (!lleno_ && !va) { q.anim('hablar'); continue; } q.maneja = va; if (q.irA(x, z, 1.35, dt) || q.trab > 2) { q.trab = 0; q.caja_.visible = !va; q.maneja = !va; q.et = R(.7, 1.6); son.toca?.('cae', { v: .16, d, x: q.p.x, z: q.p.z }); } }
});
HABLA.unshift(() => { if (plantelDe == null) return null; const q = PLANTEL.find(q => dist(q.p, J.p) < 1.9); return q ? { p: 1, t: `Hablar con ${q.nom}`, f: () => charlaPlantel(q) } : null; });
async function charlaPlantel(q) {
  const p = plantelDe, o = ORG(), n = totalOrg(), c = 15 * n, tr = traba(p), an = o.mo > G.jug, t = tr ? `${tr}. Con eso resuelto, arrancamos.` : { comp: `Hoy conviene ${BIENES[EQ(p).k]?.[0].toLowerCase() || 'esperar'}. Ya estoy en eso.`, pas: 'Salgo en cuanto se junta un bulto que valga la pena. Si ves que nos siguen, avisá.', vend: 'La mercadería vuela, jefe. Lo que llega, sale.', seg: 'Por esta puerta no pasa nadie que no conozca.' }[q.pu_];
  const r = await hablar(q.tipo, `${q.nom}, ${ROLES_O[q.pu_][0].toLowerCase()}`, `${t}${an ? ' <b>Y gracias por la ronda: el equipo anda con todo.</b>' : ''}`, [[`Pagar una ronda para todos · ${plata(c)}`, 1, 'Compran y venden 25 % más durante 12 horas', an || G.dinero < c], ['Ver la organización', 2], ['Seguí así', 0]]); if (r === 2) return organizacion(p); if (r === 1) { cobrar(-c); o.mo = G.jug + 12; diario('Pagaste una ronda: el equipo anda con todo'); PLANTEL.forEach((x, i) => i < 3 && decir(x, ['¡Salud, jefe!', '¡Grande!', '¡Así da gusto!'][i])); guardar(); }
}
/* y los custodios, en la vereda del galpón */
const PUERTA = [[], [], []]; let puT = 0; GANCHOS.paso.push(dt => { if ((puT -= dt) > 0) return; puT = .8; for (let p = 0; p < 3; p++) { const s = SITIO.dep[p], n = civ() && G.dep[p] && G.orga?.e[p] && J.dentro == null && dist(s, J.p) < 70 ? Math.min(2, G.orga.e[p].seg) : 0, L = PUERTA[p]; while (L.length > n) L.pop().quitar(); while (L.length < n) { const k = L.length ? 1 : -1, x = s.x + Math.cos(s.r) * 2.1 * k + Math.sin(s.r) * .3, z = s.z - Math.sin(s.r) * 2.1 * k + Math.cos(s.r) * .3, q = new Persona(esc, [14, 2, 4][p], x, z, { aliado: 1 }); q.r = s.r; q.arma('pistola'); L.push(q); } } });

/* ---------- la calle habla: según la ciudad y según lo que hacés ---------- */
const CALLE_ = { /* [Iguazú, Foz, Ciudad del Este] */
  arma: [['¡Tiene un arma!', '¡No, por favor!', '¡Llevate todo!'], ['Ele tá armado!', 'Pelo amor de Deus!', 'Corre, gente!'], ['¡Está armado!', '¡Ejapyhy la cartera!', '¡Ndéra!']],
  auto: [['¡Animal!', '¡Fijate por dónde vas!', '¡Casi me matás!'], ['Tá maluco?', 'Olha por onde anda!', 'Quase me matou!'], ['¡Nde tarova!', '¡Despacio, kape!', '¡Casi me pisás!']],
  nave: [['¡Mirá esa nave!', '¿Cuánto saldrá eso?', 'Sacale una foto'], ['Que máquina!', 'Olha esse carro!', 'Nossa, que nave!'], ['¡Mirá un poco ese auto!', '¡Qué máquina, kape!', 'Ese tiene plata']],
  heli: [['¡Un helicóptero!', '¿Qué está pasando?'], ['Olha o helicóptero!', 'O que tá acontecendo?'], ['¡Mirá, un helicóptero!', '¿Mba’e oiko?']],
  cana: [['¡Ahí va! ¡Lo busca la policía!', '¡Corré que te agarran!'], ['A polícia tá atrás dele!', 'Foge, irmão!'], ['¡Le sigue la policía!', '¡Dispará, kape!']],
  lluvia: [['¡Se largó!', '¡Me empapo!', '¿Y el paraguas?'], ['Que chuva!', 'Vou me molhar todo!'], ['¡Qué lluvia, che!', '¡Oky hatã!']],
  caido: [['¡Llamen a una ambulancia!', '¡Ay, Dios!'], ['Chama uma ambulância!', 'Meu Deus!'], ['¡Llamen a la ambulancia!', '¡Ndéra, mirá eso!']],
  jefe: [['Buenas, jefe', 'Gracias por cuidar el barrio', 'Ese es el que manda acá'], ['E aí, chefe', 'Esse aí é o dono da área'], ['Mba’éichapa, patrón', 'Ese es el patrón']],
  nada: [['Qué calor, mamita', '¿Vamos a la costanera?', 'Está carísimo todo', 'El puente está hasta las manos', '¿Tenés cambio de mil?', 'Mañana juega Misiones', 'Me voy a tomar un tereré'], ['Que calor, hein?', 'Bora tomar um açaí?', 'A ponte tá parada', 'Tá tudo caro', 'Hoje tem jogo'], ['Oĩ hakuiterei', '¿Jaha tereré?', 'El dólar subió otra vez', 'Hoy hay mucha gente en la feria', 'Baratito, amigo, baratito']],
  si: [['Y sí…', '¿Viste?', 'Tal cual', 'Qué va a ser'], ['Pois é…', 'Verdade', 'É isso aí'], ['Upéicha', 'Y sí, kape', 'Así nomás es']] };
let calleT = 2, gritoT = 0; const sale_ = (p, k, c = 4) => { decir(p, de(CALLE_[k][J.pais] || CALLE_[k][0])); calleT = c; }, cercaPe = r => PEAT.filter(p => !p.caido && !p.testigo && dist(p.p, J.p) < r).sort((a, b) => dist(a.p, J.p) - dist(b.p, J.p));
{ const s0 = susto; susto = function (r) { s0(r); if (tiempo < gritoT) return; const L = cercaPe(26); if (!L.length) return; gritoT = tiempo + R(5, 9); const p = L.find(p => p.t.mujer) || L[0]; son.toca?.(p.t.mujer ? 'grito' : 'jadeo', { v: p.t.mujer ? .5 : .8, tono: R(.92, 1.12), d: dist(p.p, J.p), x: p.p.x, z: p.p.z }); sale_(p, [...PERSONAS].some(q => q.caido && q !== J && dist(q.p, p.p) < 9) ? 'caido' : 'arma', 2); }; }
GANCHOS.paso.push(dt => {
  /* con lluvia se apuran */ const ll = AMB.lluvia > .35; for (const p of PEAT) if (!!p.apu !== ll) { p.apu = ll; if (ll) { p.v1 = p.v; p.v = R(2.5, 3.1); p.para = 0; } else p.v = p.v1 ?? p.v; }
  if ((calleT -= dt) > 0 || J.dentro != null || MI?.reloj) return; calleT = .35; const L = cercaPe(15); if (!L.length) return; const p = L[0], d = dist(p.p, J.p), v = J.veh, mira = () => { p.para = 2.6; p.r = Math.atan2(J.p.x - p.p.x, J.p.z - p.p.z); };
  if (!v && J.arm && esTiro(J.arm) && (TEC.apunta || J.apunta) && d < 9 && Math.abs(angDif(camY, Math.atan2(p.p.x - J.p.x, p.p.z - J.p.z))) < .7) { p.miedo = R(4, 7); son.toca?.('jadeo', { v: .6, d }); return sale_(p, 'arma', 3); }
  if (v && !v.m.bote && Math.abs(v.vel) > 9 && d < 4) { p.miedo = 2; return sale_(p, 'auto', 3); }
  if (p.miedo > 0) return; if (buscado() >= 1 && d < 13) return sale_(p, 'cana', 7);
  const ve = [...VEH].find(q => q.m.heli && q.mot > .3 && dist(q.p, p.p) < 40); if (ve && Math.random() < .2) { p.para = 3; return sale_(p, 'heli', 9); }
  if (v && (PRECIO[v.tipo] || 0) > 9000 && Math.abs(v.vel) < 9 && d < 11 && Math.random() < .3) { mira(); return sale_(p, 'nave', 8); }
  if (ll && Math.random() < .12) return sale_(p, 'lluvia', 7); if (!v && d < 4.5 && civ() && G.bar?.[aca()] === 3 && Math.random() < .25) { mira(); return sale_(p, 'jefe', 10); }
  if (!v && d < 9 && Math.random() < .07) { sale_(p, 'nada', 6); const o = L.find(q => q !== p && dist(q.p, p.p) < 6); if (o) { p.para = o.para = 4; p.r = Math.atan2(o.p.x - p.p.x, o.p.z - p.p.z); o.r = p.r + Math.PI; setTimeout(() => PERSONAS.has(o) && !pausa && decir(o, de(CALLE_.si[J.pais] || CALLE_.si[0])), 1700); } }
});

/* ---------- radio: más música y un flash con lo que pasó de verdad ---------- */
radio.temas.push(['fronteras', 'Tres Fronteras 101.5 · Reggae'], ['urbana', 'La Urbana · Funk'], ['bossa', 'Rádio Foz · Bossa']);
const NOTI = []; let notiT = 50; function flash(t) { NOTI.push(t); if (NOTI.length > 3) NOTI.shift(); notiT = Math.min(notiT, 14); }
let busA = 0; GANCHOS.paso.push(dt => { const b = buscado(); if (b >= 3 && busA < 3) flash(`Operativo en ${PAIS[J.pais].n}: la policía corta calles`); if (b === 0 && busA >= 2) flash(`Se les escapó: la policía de ${PAIS[J.pais].n} sigue buscando`); busA = b; if (!radio.act || (notiT -= dt) > 0) return; notiT = R(80, 130); const t = NOTI.shift() || de([AMB.lluvia > .3 ? 'Llueve en la triple frontera: manejen despacio' : 'Sigue el calor en la triple frontera', G.evento, `Hay ${3 + (G.hist * 7 + J.pais * 5) % 9} cuadras de cola en el puente`].filter(Boolean)); aviso('📻 ' + t, 6); });

/* ---------- mientras no estabas: la organización sigue, hasta doce horas de juego (una cada diez minutos) ---------- */
let fuiste = 0; GANCHOS.inicio.push(() => { fuiste = Number(G.t) || 0; vaciarPlantel(); BURBUJAS.forEach(d => { d.p = null; d.s.visible = false; }); PUERTA.forEach(L => L.length = 0); sigo = null; alarT = 0; });
function ausencia(ms) {
  const h = Math.min(12, ms / 6e5); if (!(h >= 1) || !G.orga || !civ() || !totalOrg() || G.orga.hue) return 0; const o = G.orga, vale = c => Object.entries(c).reduce((s, [k, n]) => s + BIENES[k][2][BIENES[k][3]] * n, 0), t = () => o.c + G.banco.saldo + G.dep.reduce((s, d) => s + (d ? vale(d.carga) : 0), 0) + G.viajes.reduce((s, v) => s + vale(v.c), 0), a = t(), j = G.jug, av = aviso, ma = son.mal; aviso = () => { }; son.mal = () => { };
  try { for (let i = 0; i < h * 20; i++) { G.jug += .05; trabajaOrg(.05); for (const v of G.viajes) { if (v.as) { v.r = Math.random() < .35 ? 1 : 0; v.as = 0; } } viajesPaso(); } } finally { const d = G.jug - j; for (const v of G.viajes) v.t -= d; o.t -= d; if (o.mo) o.mo -= d; G.jug = j; aviso = av; son.mal = ma; }
  const n = Math.round(t() - a); diario(`Mientras no estabas: ${n < 0 ? '−' : '+'}${plata(Math.abs(n))}`); guardar(); return n;
}
GANCHOS.paso.push(() => { if (!fuiste || tiempo < 4 || $('#pan').innerHTML) return; const ms = Date.now() - fuiste; fuiste = 0; const n = ausencia(ms); if (n) aviso(`Mientras no estabas, tu organización ${n > 0 ? 'ganó' : 'perdió'} ${plata(Math.abs(n))}`, 9); });
