/* TRIPLE FRONTERA · mafias: varias por ciudad, con nivel, plata y memoria. Eligen a quién atacar, pelean mejor cuanto más crecen y se puede negociar.
   Nombres, jefes y territorios son inventados. */
'use strict';
Object.assign(ORGS, { 4: 'Los Yacarés', 5: 'La Hermandad del Monte', 6: 'Bonde do Trovão', 7: 'Os Tucanos', 8: 'Los Kururú', 9: 'Clan Mborevi' });
Object.assign(DE_ORG, { 4: 'de Los Yacarés', 5: 'de la Hermandad', 6: 'del Bonde do Trovão', 7: 'de Os Tucanos', 8: 'de Los Kururú', 9: 'del Clan Mborevi' });
ESTILO[3] = null; Object.assign(ESTILO, {
  4: { c: '#3f9a4b', cu: 3, caras: [3, 1, 2], tono: { top: '#2f7a3c', pant: '#23282e' }, acc: { gorra: '#1f5229' }, arma: 'micro', d: 'Buzo verde y gorra' },
  5: { c: '#8b6b3e', cu: 4, caras: [16, 14, 4], tono: { top: '#5d4a2c', pant: '#3b3a2c' }, acc: { gorra: '#3b3a2c' }, arma: 'escopeta', d: 'Chaleco y pantalón de monte' },
  6: { c: '#2aa7b8', cu: 0, caras: [15, 3, 2], tono: { top: '#1d8796', pant: '#e6e3da' }, acc: { gorra: '#f0ead8' }, arma: 'micro', d: 'Conjunto celeste y blanco' },
  7: { c: '#e8743a', cu: 2, caras: [4, 15, 1], tono: { top: '#1c1d22', pant: '#c9551f' }, acc: { lentes: 1 }, arma: 'subfusil', d: 'Campera negra y pantalón naranja' },
  8: { c: '#b6c437', cu: 14, caras: [14, 2, 3], tono: { top: '#8c9a22', pant: '#2c2f22' }, acc: { gorra: '#4c5414' }, arma: 'subfusil', d: 'Camisa verde lima y gorra' },
  9: { c: '#7d8a99', cu: 5, caras: [16, 4, 14], tono: { top: '#5a6674', pant: '#3c4550' }, acc: { lentes: 1, cadena: 1 }, arma: 'carabina', d: 'Traje gris, lentes y cadena' }
});
const JEFE = ['Carayá Viejo', 'Don Evaristo', 'Ricardo Andrade', '', 'La Yaca', 'Padrino Selva', 'Trovão', 'Dona Bica', 'Kururú’i', 'Karai Mborevi'], CASA = { 4: 0, 5: 0, 6: 1, 7: 1, 8: 2, 9: 2 };
const MAFIAS = Object.keys(JEFE).map(Number).filter(o => o !== 3), enCiu = (o, p) => CASA[o] === undefined || CASA[o] === p, deCiu = p => MAFIAS.filter(o => enCiu(o, p) && !(o === 0 && G.riv.fin && !cuantos(0, p)));
/* n: nivel (1 a 5) · p: plata · r: bronca con vos (0 a 10) · t: tregua hasta · al: alianza hasta */
const MF = o => G.maf.g[o], nivelM = o => MF(o)?.n || 1, enPaz = o => !!MF(o) && Math.max(MF(o).t, MF(o).al) > G.jug, aliadaM = () => MAFIAS.filter(o => MF(o)?.al > G.jug), topeM = () => lim(2 + cuantos(3) / 6 + G.rango / 2 | 0, 2, 5), puntosM = o => '●'.repeat(nivelM(o)) + '○'.repeat(5 - nivelM(o));
const INI_VIEJO = [...inicioB]; Object.assign(inicioB, { 3: 4, 6: 5, 10: 5, 12: 4, 17: 6, 19: 7, 22: 8, 25: 9 });
/* queda antes que el arranque de bandas.js para que una partida nueva ya empiece con el reparto nuevo */
GANCHOS.inicio.push(() => {
  const nuevo = !G.maf; if (nuevo) { if (G.bar.every((v, i) => v === inicioB[i]) === false) G.bar = G.bar.map((v, i) => v === INI_VIEJO[i] ? inicioB[i] : v); G.maf = { g: {} }; }
  const base = 1 + (cuantos(3) / 12 | 0); for (const o of MAFIAS) G.maf.g[o] ??= { n: lim(base + (CASA[o] === undefined ? 1 : 0), 1, 5), p: 0, r: 0, t: 0, al: 0 }; G.org.i = G.org.i.map(l => ORGS.map((_, o) => l[o] || 0)); if (nuevo) { [0, 1, 2].forEach(p => asentar(p, 1, 1)); pintarBarrios(); }
});

/* ---------- el nivel se nota en la pelea ---------- */
const ARMA_N = [['pistola'], ['pistola', 0], [0, 'micro'], ['subfusil', 0, 'escopeta'], ['carabina', 'subfusil', 0], ['fusil', 'carabina', 'automatica']];
function nivelar(p, o) { const n = nivelM(o); p.nv = n; p.hp = Math.round(p.hp * (.8 + .13 * n)); p.hp0 = p.hp; if (p.armaB !== 'fusil') p.armaB = de(ARMA_N[n]) || ESTILO[o].arma; /* los de nivel bajo van de frente, sin cubrirse */ p.bruto = n === 1 ? Math.random() < .6 : n === 2 && Math.random() < .2; p.flk = n >= 3 && Math.random() < .25 + n * .07 ? (Math.random() < .5 ? 1 : -1) : 0; return p; }
{ const t0 = tiroA; tiroA = function (p, prob, dano) { return p.nv ? t0(p, prob * (.76 + .1 * p.nv), dano * (.88 + .06 * p.nv)) : t0(p, prob, dano); }; }
/* a dónde camina el que te busca: los más vivos te rodean en vez de venir de frente */
function metaDe(p, d) { if (!p.flk || d < 15 || p.falla || J.veh) return J.p; if (!p.aviF) { p.aviF = 1; grito_(p, de(['¡Por el costado!', '¡Rodealo!', '¡Yo voy por atrás!'])); } const a = Math.atan2(p.p.x - J.p.x, p.p.z - J.p.z) + 1.15 * p.flk; return { x: J.p.x + Math.sin(a) * 11, z: J.p.z + Math.cos(a) * 11 }; }
let gritoM = 0; const grito_ = (p, t) => { if (tiempo < gritoM || dist(p.p, J.p) > 45) return; gritoM = tiempo + 2.5; decir(p, t, 2.2); };
function granadaM(p, d) { const m = modeloArma('granada'), a = Math.atan2(J.p.x - p.p.x, J.p.z - p.p.z) + R(-.07, .07), T_ = 1.45, v = (d + R(-2, 1)) / T_; m.position.set(p.p.x + Math.sin(a) * .5, p.p.y + 1.6, p.p.z + Math.cos(a) * .5); esc.add(m); GRAN.push({ m, v: new V3(Math.sin(a) * v, 13 * T_ / 2 - 1.1, Math.cos(a) * v), t: 2.9 }); p.golpea('palo', () => { }); son.toca('saca', { v: .5, tono: 1.5, d }); }
let quietoM = 0, granT = 0, tacM = 0; GANCHOS.paso.push(dt => {
  quietoM = J.vel > 1.2 || J.veh ? 0 : quietoM + dt; if ((tacM -= dt) > 0) return; tacM = .4; if (J.dentro != null || J.caido) return;
  for (const p of PERSONAS) { if (!p.nv || !p.malo || !p.enojo || p.caido) continue; const d = dist(p.p, J.p);
    if (p.nv >= 2 && p.hp < p.hp0 * .42 && !p.rep) { p.rep = 1; p.bruto = false; if (!p.cub) p.cT = 0; grito_(p, de(['¡Me dieron, cubrime!', '¡Estoy tocado!', '¡Atrás, atrás!'])); }
    /* si te quedás clavado en el mismo lugar, los pesados te sacan con una granada */ if (p.nv >= 4 && quietoM > 7 && tiempo > granT && d > 11 && d < 25 && !p.pel && seVen(p.p, J.p)) { granT = tiempo + 16; quietoM = 2; gritoM = 0; grito_(p, '¡Granada!'); granadaM(p, d); } }
});

/* ---------- cabeza: cada tanto una mafia decide qué le conviene ---------- */
const defensaM = b => { const o = G.bar[b.i]; return o < 0 ? .4 : o === 3 ? 1 + guardia(b) * 1.5 + aliadaM().length : nivelM(o) * .9 + .5; };
function elegirM(o) {
  const mios = BARRIOS.filter(b => G.bar[b.i] === o), paz = enPaz(o), aus = J.pais; let mj = null, mp = 0; for (const b of BARRIOS) { const d = G.bar[b.i]; if (d === o || b.i === aca() || !enCiu(o, b.p) || (d === 3 && (paz || !MB() || G.jug < G.mb.at || ATQ))) continue; const cerca_ = mios.length ? Math.min(...mios.map(q => dist(q, b))) : 300;
    const v = nivelM(o) * 1.1 + renta(b) / 70 + (cerca_ < 450 ? 1.2 : 0) + (d === 3 ? MF(o).r * .35 + (aus !== b.p ? 1 : 0) : 0) - defensaM(b) * 1.25 + R(-1.2, 1.2); if (v > mp) { mp = v; mj = b; } } return mj;
}
function turnoM() {
  for (const o of MAFIAS) { const m = MF(o); m.r = Math.max(0, m.r - .05); m.p += 25 + 30 * cuantos(o); const c = 260 * m.n * m.n; if (m.p >= c && m.n < topeM()) { m.p -= c; m.n++; if (MB()) noticia(`${ORGS[o]} ${/^(Los|Os)/.test(ORGS[o]) ? 'subieron' : 'subió'} a nivel ${m.n}${['', '', ': ya no van de frente, se cubren', ': ahora te rodean y andan mejor armados', ': tienen armas largas y granadas', ': son los más pesados de la frontera'][m.n]}`); } }
  const L = MAFIAS.filter(o => !(o === 0 && G.riv.fin)), o = L[Math.min(L.length - 1, Math.random() * L.length | 0)], b = elegirM(o), m = MF(o); if (!b) { m.p += 40; return; } const d = G.bar[b.i];
  if (d === 3) { G.mb.at = G.jug + R(11, 19); ATQ = { b, o, t: G.jug + 8.2 - m.n * .5 }; const mo = J.pais !== b.p ? 'Aprovechan que no estás' : guardia(b) === 0 ? 'Vieron que no hay guardia' : m.r > 4 ? 'Te la tienen jurada' : 'Lo quieren para ellos'; aviso(`Quieren sacarte ${b.n}: ${ORGS[o]}, nivel ${m.n}. ${mo}. Tenés cinco minutos para llegar`, 8); son.mal(); return; }
  if (Math.random() < lim(.5 + (d < 0 ? .3 : (m.n - nivelM(d)) * .14), .15, .9)) { duenio(b, o, true); if (Math.random() < .5) noticia(`${b.n} cambió de manos: ahora es ${DE_ORG[o]}`); } else if (d >= 0) MF(d).p += 60;
}
let turT = 55, ofT = 200; guerra = function (dt) {
  if (ATQ) { if (G.bar[ATQ.b.i] !== 3) ATQ = null; else if (!MI && !buscado() && dist(ATQ.b.q, J.p) < 45 && J.dentro == null) defender(); else if (G.jug > ATQ.t) { const d = deB(ATQ.b), al = aliadaM()[0]; if (Math.random() < d.g * (.34 - .045 * nivelM(ATQ.o)) + (al !== undefined ? .25 : 0)) { if (d.g) d.g--; noticia(al !== undefined ? `${ORGS[al]} cayó a darte una mano en ${ATQ.b.n}: sigue siendo tuyo` : `Tu guardia aguantó en ${ATQ.b.n}, pero perdiste a uno`); } else { delete MB().ba[ATQ.b.i]; duenio(ATQ.b, ATQ.o); } ATQ = null; } }
  if (!MI && (turT -= dt) < 0) { turT = R(50, 85); turnoM(); }
  /* el que va perdiendo prefiere negociar */
  if (!MI && !LIO && MB() && (ofT -= dt) < 0) { ofT = R(260, 420); const L = MAFIAS.filter(o => !enPaz(o) && MF(o).r < 7 && nivelM(o) <= 3 && cuantos(o) <= 2 && cuantos(3) >= 6 && !(o === 0 && G.riv.fin)); if (L.length) { const o = de(L); G.maf.of = { o, k: Math.random() < .6 ? 't' : 'a', h: G.jug + 20, v: 200 + 120 * nivelM(o) }; mensaje(`${JEFE[o]} (${ORGS[o]})`, G.maf.of.k === 't' ? `No queremos más guerra con vos. Te damos ${plata(G.maf.of.v)} y nos dejás tranquilos dos días. Contestame desde Organizaciones.` : 'Solos no vamos a ningún lado. ¿Peleamos juntos? Contestame desde Organizaciones.'); } }
  if (diaB !== G.dia) { if (diaB >= 0 && diaB < G.dia && MB()) { const t = BARRIOS.reduce((s, b) => s + (G.bar[b.i] === 3 ? renta(b) : 0), 0); if (t) cobrar(t, 'recaudación de tus barrios'); } diaB = G.dia; }
};
/* se acuerdan de lo que les hacés */
{ const d0 = danar; danar = function (p, n) { const v = p.caido; d0(p, n); if (!v && p.caido && p.banda >= 0 && p.banda !== 3 && G.maf) { const m = MF(p.banda); m.r = Math.min(10, m.r + .15); m.p = Math.max(0, m.p - 15); } }; }
{ const d0 = duenio; duenio = function (b, o, c) { const a = G.bar[b.i]; d0(b, o, c); if (o !== 3 || a < 0 || a === 3 || !G.maf) return; const m = MF(a); m.r = Math.min(10, m.r + 1.5); m.p = Math.max(0, m.p - 150); if (!cuantos(a)) { m.n = Math.max(1, m.n - 1); noticia(`${ORGS[a]} ${/^(Los|Os)/.test(ORGS[a]) ? 'se quedaron' : 'se quedó'} sin barrios. Van a querer volver`); } }; }
/* cuántos son: depende del nivel y de cuánto te temen */
const fuerzaM = (o, ataca) => Math.min(MOVIL ? 8 : 10, Math.round((ataca ? 2 : 2.6) + nivelM(o) * 1.1 + cuantos(3) / (ataca ? 9 : 7)));
{ const e0 = esquina; esquina = async function (b) { const o = G.bar[b.i]; if (o >= 0 && o !== 3 && MB() && !MI && enPaz(o)) { const r = await hablar(ESTILO[o].caras[0], ORGS[o], `Tenemos un arreglo con vos. Si tocás ${b.n}, <b>se termina la paz</b> y no nos vamos a olvidar.`, [['Romper el arreglo y pelear', 1, 'Te van a tener mucha bronca'], ['Respetarlo', 0]]); if (!r) return; const m = MF(o); m.t = m.al = 0; m.r = Math.min(10, m.r + 4); } return e0(b); }; }

/* ---------- negociar ---------- */
const humorM = o => { const m = MF(o); return m.al > G.jug ? `Aliados por ${Math.ceil(m.al - G.jug)} h` : m.t > G.jug ? `Tregua por ${Math.ceil(m.t - G.jug)} h` : m.r > 6 ? 'Te la tienen jurada' : m.r > 2.5 ? 'Están calientes con vos' : 'Ni amigos ni enemigos'; };
async function tratarM(o) {
  if (!MB()) return aviso('Primero armá tu banda'); const m = MF(o), of = G.maf.of?.o === o && G.maf.of.h > G.jug ? G.maf.of : null, tre = Math.round((180 + 160 * m.n + m.r * 60) / 10) * 10, ali = 500 * m.n + 300, tri = 120 * m.n + 90 * cuantos(o), ven = cuantos(3) - cuantos(o), pt = lim(.3 + ven * .05 - m.n * .07, .08, .9);
  const r = await hablar(ESTILO[o].caras[0], `${JEFE[o]} · ${ORGS[o]}`, `${of ? of.k === 't' ? `«Te dije: <b>${plata(of.v)}</b> y dos días de paz.»` : '«¿Y? ¿Peleamos juntos?»' : m.r > 6 ? '«Con vos no tengo nada que hablar. Salvo que la plata hable por vos.»' : enPaz(o) ? '«Mientras cumplas, cumplimos.»' : '«Decime qué querés, rápido.»'}<br><small>Nivel ${m.n} de 5 · ${cuantos(o)} ${cuantos(o) === 1 ? 'barrio' : 'barrios'} · ${humorM(o)}</small>`, [
    ...(of ? [[of.k === 't' ? `Aceptar los ${plata(of.v)}` : 'Aceptar la alianza', 'of', of.k === 't' ? 'Dos días sin atacarse' : 'Tres días: te ayudan a defender tus barrios']] : []),
    [`Pagar una tregua · ${plata(tre)}`, 't', enPaz(o) ? 'Ya están en paz' : m.r > 8 ? 'Están demasiado calientes' : 'Dos días sin que te ataquen', enPaz(o) || m.r > 8 || G.dinero < tre], [`Proponer alianza · ${plata(ali)}`, 'a', m.al > G.jug ? 'Ya son aliados' : m.r > 2.5 ? 'Con esta bronca, ni locos' : 'Tres días: te ayudan a defender tus barrios', m.al > G.jug || m.r > 2.5 || G.dinero < ali],
    [`Exigir ${plata(tri)}`, 'x', ven < 3 ? 'Todavía no te respetan para eso' : pt > .6 ? 'Lo más probable es que paguen' : 'Puede salir mal', ven < 3 || enPaz(o) || (m.tr || 0) > G.jug], ['Irte', 0]]);
  if (r === 'of') { G.maf.of = null; m.r = Math.max(0, m.r - 2); if (of.k === 't') { m.t = G.jug + 48; cobrar(of.v, `paz con ${ORGS[o]}`); } else { m.al = G.jug + 72; aviso(`${ORGS[o]}: aliados por tres días`); } } if (r === 't') { cobrar(-tre, 'tregua'); m.t = G.jug + 48; m.r = Math.max(0, m.r - 1.5); aviso(`Tregua con ${ORGS[o]}: dos días sin ataques`); } if (r === 'a') { cobrar(-ali, 'alianza'); m.al = G.jug + 72; aviso(`${ORGS[o]}: aliados por tres días`); }
  if (r === 'x') { m.tr = G.jug + 24; if (Math.random() < pt) { cobrar(tri, `pagó ${ORGS[o]}`); m.r = Math.min(10, m.r + 1.2); m.p = Math.max(0, m.p - tri); } else { m.r = Math.min(10, m.r + 3); G.mb.at = Math.min(G.mb.at, G.jug + 1); aviso(`${JEFE[o]}: «¿A mí me vas a cobrar? Cuidá tus barrios.»`, 6); } } guardar();
}
APPS.organizaciones = ['Organizaciones', () => G.maf?.of?.h > G.jug ? '¡Te hicieron una oferta!' : aliadaM().length ? 'Tenés aliados' : 'Quién manda', () => `<h2>Organizaciones</h2><p>Mandan los que tienen <b>más barrios</b>. También suman tus negocios, la publicidad y las encomiendas. Si sos el primero en una ciudad, te compran 6 % mejor. Cada mafia junta plata y sube de nivel: más gente, mejores armas y más viva para pelear.</p>${[0, 1, 2].map(p => `<h3>${PAIS[p].n}</h3>${G.mb ? barra(txt(G.mb.n), G.org.i[p][3], 0, ` · ${cuantos(3, p)} de ${BARRIOS.filter(b => b.p === p).length} barrios`) : ''}${deCiu(p).sort((a, b) => G.org.i[p][b] - G.org.i[p][a]).map(o => `<div class="maf"><span><i class="punto" style="background:${ESTILO[o].c}"></i><b>${ORGS[o]}</b> <span aria-label="nivel ${nivelM(o)} de 5">${puntosM(o)}</span><br><small>${Math.round(G.org.i[p][o])} % · ${cuantos(o, p)} ${cuantos(o, p) === 1 ? 'barrio' : 'barrios'} · ${humorM(o)}${G.maf.of?.o === o && G.maf.of.h > G.jug ? ' · <b>te ofrece un trato</b>' : ''}</small></span>${civ() ? `<button data-a="maf" data-o="${o}">Hablar</button>` : ''}</div>`).join('')}`).join('')}`];
{ const c0 = celular; celular = function (app) { c0(app); const d = $('#pan').firstChild; if (!d || $('#pan').hidden) return; const f0 = d.onclick; d.onclick = e => { const b = e.target.closest('button'); if (b?.dataset.a !== 'maf') return f0?.call(d, e); cerrar(); tratarM(+b.dataset.o); }; }; }
