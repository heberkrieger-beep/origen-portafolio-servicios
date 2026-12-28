/* TRES ORILLAS · mundo: terreno, ríos, ciudades, puentes, vegetación, cielo */
'use strict';
const T = THREE, V3 = T.Vector3;
const MOVIL = matchMedia('(pointer:coarse)').matches;
const PAIS = [
  { n: 'Puerto Iguazú', pais: 'Argentina', c: '#7cc4ee' },
  { n: 'Foz do Iguaçu', pais: 'Brasil', c: '#4ec46a' },
  { n: 'Ciudad del Este', pais: 'Paraguay', c: '#ff6a5a' }];
/* Azar con semilla: la ciudad sale siempre igual */
let _s = 7; const az = () => { _s = (_s * 16807) % 2147483647; return (_s & 0xffffff) / 0x1000000; };
const R = (a, b) => a + Math.random() * (b - a), de = a => a[Math.random() * a.length | 0];
const lim = (v, a, b) => v < a ? a : v > b ? b : v, mez = (a, b, t) => a + (b - a) * t;
const suave = (a, b, x) => { x = lim((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const angDif = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

/* ---------- geografía ---------- */
const PX = z => -100 + 14 * Math.sin(z / 95), IZ = x => 10 * Math.sin(x / 80);
const anchoIZ = x => 24 + 26 * suave(345, 388, x), SALTO = 394, ALTO = 15;
/* islas del Paraná: centro, medio ancho y medio largo */
const ISLAS = [[PX(262), 262, 8.5, 27], [PX(-318), -318, 7.5, 22]];
const isla = (x, z) => { let m = -99; for (const [a, b, c, d] of ISLAS) if (Math.abs(z - b) < d + 40) m = Math.max(m, (1 - Math.hypot((x - a) / c, (z - b) / d)) * c); return m; };
const orilla = (x, z) => Math.max(orilla0(x, z), isla(x, z)), orilla0 = (x, z) => { const p = Math.abs(x - PX(z)) - 34; return x > PX(z) ? Math.min(p, Math.abs(z - IZ(x)) - anchoIZ(x)) : p; };
const agua = x => x > SALTO ? ALTO : 0;
const paisDe = (x, z) => x < PX(z) ? 2 : z < IZ(x) ? 1 : 0;
const ZONAS = [[-26, 345, 78, 478], [14, 310, -452, -66], [-512, -180, -296, 14], [300, 385, 66, 118], [-60, 30, -236, -188], [-28, 34, -474, -296]], LIMX = [-552, 515], LIMZ = [-492, 492];
const lejosCiudad = (x, z) => { let m = 1e9; for (const [a, b, c, d] of ZONAS) m = Math.min(m, Math.hypot(Math.max(a - x, 0, x - b), Math.max(c - z, 0, z - d))); return m; };
const ruido = (x, z) => Math.sin(x * .045 + 1.3) * Math.cos(z * .038) + .5 * Math.sin(x * .11 - z * .09);
function terreno(x, z) {
  const d = orilla(x, z), a = agua(x);
  if (d < 0) return a - .6 - 3.4 * Math.min(1, -d / 10);
  const meseta = 6 + 13 * suave(346, 386, x) + (1.2 + ruido(x, z)) * 2.2 * suave(0, 50, lejosCiudad(x, z));
  return a - .6 + (meseta - a + .6) * suave(0, 26, d);
}
/* Plataformas transitables por encima del terreno (puentes y muelles) */
const PLAT = [
  { x0: 153.5, x1: 166.5, z0: -56, z1: 74, y: 6.12 }, { x0: -178, x1: -46, z0: -206.5, z1: -193.5, y: 6.12 }];
const MUELLES = [
  { n: 'Puerto Viejo', p: 0, x: -52, z: 150, dx: -1, dz: 0 }, { n: 'Muelle del Iguazú', p: 0, x: 90, z: 33, dx: 0, dz: -1 },
  { n: 'Porto Meira', p: 1, x: 90, z: -15, dx: 0, dz: 1 }, { n: 'Embarcadero 3', p: 2, x: -144, z: -80, dx: 1, dz: 0 },
  { n: 'Puerto Trueque', p: 2, x: -129, z: 34, dx: 1, dz: 0 }];
for (const m of MUELLES) {
  const a = [m.x - m.dx * 9, m.z - m.dz * 9], b = [m.x + m.dx * 13, m.z + m.dz * 13];
  m.punta = b; m.base = a;
  PLAT.push({ x0: Math.min(a[0], b[0]) - 2 * Math.abs(m.dz), x1: Math.max(a[0], b[0]) + 2 * Math.abs(m.dz), z0: Math.min(a[1], b[1]) - 2 * Math.abs(m.dx), z1: Math.max(a[1], b[1]) + 2 * Math.abs(m.dx), y: 1.15, m });
}
/* vereda: cuadrícula de medio metro que dice dónde el piso está un escalón más alto */
const VX = -560, VZ = -500, VN = 2200, VM = 2000, VEREDA = new Uint8Array(VN * VM), ALTO_V = .13;
const enVereda = (x, z) => VEREDA[Math.floor((z - VZ) * 2) * VN + Math.floor((x - VX) * 2)] === 1;
function suelo(x, z, y = 99) {
  let h = terreno(x, z); if (enVereda(x, z)) h += ALTO_V;
  for (const p of PLAT) if (x > p.x0 && x < p.x1 && z > p.z0 && z < p.z1 && y > p.y - 1.4 && p.y > h) h = p.y;
  return h;
}
/* ---------- calles (grafo) ---------- */
const CIUDAD = [{ plaza: { x: 150, z: 243 } }, { plaza: { x: 158, z: -199 } }, { plaza: { x: -372, z: -241 } }];
const NODOS = [], ARISTAS = [], IDN = {}, HW = 6;
for (const k in CRUCES) IDN[k] = NODOS.push({ x: CRUCES[k][0], z: CRUCES[k][1], v: [], k }) - 1;
for (const [a, b, n, tipo] of TRAMOS) { const i = IDN[a], j = IDN[b], A = NODOS[i], C = NODOS[j], L = Math.hypot(C.x - A.x, C.z - A.z); A.v.push(j); C.v.push(i); ARISTAS.push({ a: i, b: j, n, tipo, L, dx: (C.x - A.x) / L, dz: (C.z - A.z) / L }); }
const tramo = (a, b) => ARISTAS.find(e => (e.a === IDN[a] && e.b === IDN[b]) || (e.a === IDN[b] && e.b === IDN[a]));
/* punto sobre la calle a→b: t de 0 a 1, lado en metros (positivo = derecha de quien avanza) */
const enTramo = (a, b, t, lado = 0) => { const p = NODOS[IDN[a]], q = NODOS[IDN[b]], L = Math.hypot(q.x - p.x, q.z - p.z), dx = (q.x - p.x) / L, dz = (q.z - p.z) / L; return { x: p.x + dx * L * t - dz * lado, z: p.z + dz * L * t + dx * lado, r: Math.atan2(dx, dz) }; };
const aTramo = (e, x, z) => { const p = NODOS[e.a], t = lim((x - p.x) * e.dx + (z - p.z) * e.dz, 0, e.L); return Math.hypot(p.x + e.dx * t - x, p.z + e.dz * t - z); };
const calleDe = (x, z) => { let m = 11, r = ''; for (const e of ARISTAS) { const d = aTramo(e, x, z); if (d < m) { m = d; r = e.n; } } return r; };
const nodoCerca = (x, z) => { let m = 1e9, r = 0; const p = paisDe(x, z); NODOS.forEach((n, i) => { const d = Math.hypot(n.x - x, n.z - z) + (paisDe(n.x, n.z) === p ? 0 : 300); if (d < m) { m = d; r = i; } }); return r; };
function ruta(a, b) {
  const D = NODOS.map(() => 1e9), P = [], Q = new Set(NODOS.keys()); D[a] = 0;
  while (Q.size) { let u = -1; for (const q of Q) if (u < 0 || D[q] < D[u]) u = q; if (u === b) break; Q.delete(u); for (const v of NODOS[u].v) { const d = D[u] + Math.hypot(NODOS[u].x - NODOS[v].x, NODOS[u].z - NODOS[v].z); if (d < D[v]) { D[v] = d; P[v] = u; } } }
  const r = [b]; while (r[0] !== a && P[r[0]] !== undefined) r.unshift(P[r[0]]); return r;
}
const enCalle = (x, z) => ARISTAS.some(e => aTramo(e, x, z) < HW + .4);

/* ---------- colisiones ---------- */
const CAJAS = [], REJA = new Map(), CEL = 24;
/* caja centrada en (cx,cz), girada r; hw y hd son medio ancho y medio fondo */
function cajaG(cx, cz, hw, hd, r, h, y = 0) {
  const s = Math.sin(r), c = Math.cos(r), ex = Math.abs(c) * hw + Math.abs(s) * hd, ez = Math.abs(s) * hw + Math.abs(c) * hd, o = { cx, cz, hw, hd, s, c, h, y, r }; CAJAS.push(o);
  for (let i = Math.floor((cx - ex) / CEL); i <= Math.floor((cx + ex) / CEL); i++) for (let j = Math.floor((cz - ez) / CEL); j <= Math.floor((cz + ez) / CEL); j++) { const k = i + ',' + j; REJA.has(k) || REJA.set(k, []); REJA.get(k).push(o); } return o;
}
const caja = (x0, x1, z0, z1, h, y = 0) => cajaG((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, 0, h, y);
function* cerca(x, z, r) { for (let i = Math.floor((x - r) / CEL); i <= Math.floor((x + r) / CEL); i++) for (let j = Math.floor((z - r) / CEL); j <= Math.floor((z + r) / CEL); j++) { const l = REJA.get(i + ',' + j); if (l) yield* l; } }
/* empuja un círculo fuera de las cajas; devuelve cuánto chocó */
function chocar(o, r) {
  let g = 0;
  for (const c of cerca(o.x, o.z, r)) {
    if ((o.y || 0) > c.h || (o.y || 0) + 1.5 < c.y) continue;
    const ax = o.x - c.cx, az_ = o.z - c.cz, lx = ax * c.c - az_ * c.s, lz = ax * c.s + az_ * c.c, px = lim(lx, -c.hw, c.hw), pz = lim(lz, -c.hd, c.hd); let dx = lx - px, dz = lz - pz, d = Math.hypot(dx, dz);
    if (d >= r) continue; let nx, nz;
    if (d < 1e-4) { const a = [lx + c.hw, c.hw - lx, lz + c.hd, c.hd - lz], k = a.indexOf(Math.min(...a)); nx = k === 0 ? -c.hw - r : k === 1 ? c.hw + r : lx; nz = k === 2 ? -c.hd - r : k === 3 ? c.hd + r : lz; g = r; }
    else { nx = px + dx / d * r; nz = pz + dz / d * r; g = Math.max(g, r - d); }
    o.x = c.cx + nx * c.c + nz * c.s; o.z = c.cz - nx * c.s + nz * c.c;
  }
  return g;
}
const tapado = (x, y, z) => { for (const c of cerca(x, z, .2)) { if (y >= c.h || y <= c.y) continue; const a = x - c.cx, b = z - c.cz; if (Math.abs(a * c.c - b * c.s) < c.hw && Math.abs(a * c.s + b * c.c) < c.hd) return true; } return y < terreno(x, z); };
const seVen = (a, b) => { const d = Math.hypot(a.x - b.x, a.z - b.z), n = Math.ceil(d / 2); for (let i = 1; i < n; i++) { const t = i / n; if (tapado(mez(a.x, b.x, t), mez(a.y, b.y, t) + 1.4, mez(a.z, b.z, t))) return false; } return true; };

/* ---------- texturas dibujadas ---------- */
function lienzo(w, h, f, rep = true, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); if (rep) t.wrapS = t.wrapT = T.RepeatWrapping; if (srgb) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}
const mota = (g, w, h, n, cols, r = 2) => { for (let i = 0; i < n; i++) { g.fillStyle = cols[az() * cols.length | 0]; g.globalAlpha = .1 + az() * .3; const s = 1 + az() * r; g.fillRect(az() * w, az() * h, s, s); } g.globalAlpha = 1; };
const manchas = (g, w, h, n, col, r) => { for (let i = 0; i < n; i++) { const x = az() * w, y = az() * h, q = r * (.4 + az()); const k = g.createRadialGradient(x, y, 0, x, y, q); k.addColorStop(0, col); k.addColorStop(1, 'transparent'); g.fillStyle = k; g.fillRect(x - q, y - q, 2 * q, 2 * q); } };
const TX = {};
function texturas() {
  TX.asfalto = lienzo(256, 256, (g, w, h) => {
    g.fillStyle = '#4b4a4c'; g.fillRect(0, 0, w, h); mota(g, w, h, 5000, ['#2c2b2d', '#77757a', '#5e5b5c', '#1f1f20']);
    manchas(g, w, h, 9, 'rgba(25,24,26,.35)', 50); manchas(g, w, h, 5, 'rgba(150,80,50,.25)', 60);
    g.fillStyle = 'rgba(160,82,48,.32)'; g.fillRect(0, 0, 9, h); g.fillRect(w - 9, 0, 9, h);
    g.fillStyle = '#d8b13c'; g.globalAlpha = .85; g.fillRect(w / 2 - 3, 0, 6, h * .55); g.fillStyle = '#ddd'; g.fillRect(14, 0, 4, h); g.fillRect(w - 18, 0, 4, h); g.globalAlpha = 1;
    g.strokeStyle = 'rgba(20,20,20,.6)'; g.lineWidth = 1.3; for (let i = 0; i < 6; i++) { g.beginPath(); let x = az() * w, y = az() * h; g.moveTo(x, y); for (let k = 0; k < 7; k++) g.lineTo(x += az() * 24 - 12, y += az() * 22 - 6); g.stroke(); }
  });
  TX.cruce = lienzo(256, 256, (g, w, h) => { g.fillStyle = '#4b4a4c'; g.fillRect(0, 0, w, h); mota(g, w, h, 5000, ['#2c2b2d', '#77757a', '#5e5b5c', '#1f1f20']); manchas(g, w, h, 8, 'rgba(25,24,26,.4)', 60); });
  TX.cebra = lienzo(256, 32, (g) => { g.fillStyle = 'rgba(228,228,222,.8)'; for (let i = 0; i < 9; i++) g.fillRect(12 + i * 27, 0, 15, 32); }, false);
  TX.vereda = lienzo(256, 256, (g, w, h) => { g.fillStyle = '#c4beb4'; g.fillRect(0, 0, w, h); mota(g, w, h, 3500, ['#8b857c', '#e6e0d6', '#a35f42']); manchas(g, w, h, 8, 'rgba(150,75,45,.3)', 60); g.strokeStyle = 'rgba(80,74,68,.55)'; g.lineWidth = 2; for (let i = 0; i < 8; i++) { g.strokeRect(0, i * 32, w, 32); g.strokeRect(i * 32, 0, 32, h); } });
  TX.suelo = lienzo(512, 512, (g, w, h) => { g.fillStyle = '#c9c9c9'; g.fillRect(0, 0, w, h); mota(g, w, h, 16000, ['#6c6c6c', '#fff', '#8e8e8e', '#dedede'], 3); manchas(g, w, h, 26, 'rgba(90,90,90,.25)', 70); });
  /* fachadas: 4×4 módulos por imagen; la segunda imagen es qué ventanas quedan prendidas de noche */
  const fach = (base, vent) => {
    const luz = []; for (let i = 0; i < 16; i++) luz.push(az() < .42);
    const N_ = MOVIL ? 512 : 1024, a = [lienzo(N_, N_, (g, w, h) => { g.scale(N_ / 512, N_ / 512); w = h = 512; g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); mota(g, w, h, 9000, ['#d8d8d8', '#eee', '#dedede'], .8); base(g, w, h); for (let i = 0; i < 16; i++) vent(g, (i % 4) * 128, (i >> 2) * 128, 0, i); for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(70,55,45,${.05 + az() * .08})`; g.fillRect(az() * w, az() * h, 3 + az() * 8, 60 + az() * 160); } }),
    lienzo(512, 512, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); for (let i = 0; i < 16; i++) if (luz[i]) vent(g, (i % 4) * 128, (i >> 2) * 128, 1, i); })]; a.push(relieve(a[0].image)); return a;
  };
  /* relieve: se deduce del dibujo; lo oscuro y azulado es vidrio y brilla */
  const zm = a => Math.sign(a) * Math.max(0, Math.abs(a) - .09), relieve = c => { const w = c.width, h = c.height, d = c.getContext('2d').getImageData(0, 0, w, h).data, L = new Float32Array(w * h), o = document.createElement('canvas'); o.width = w; o.height = h; const g = o.getContext('2d'), I = g.createImageData(w, h); for (let i = 0; i < w * h; i++) L[i] = (d[i * 4] + d[i * 4 + 1] + d[i * 4 + 2]) / 765; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, a = L[y * w + (x + 1) % w] - L[y * w + (x + w - 1) % w], b = L[((y + 1) % h) * w + x] - L[((y + h - 1) % h) * w + x], v = d[i * 4 + 2] > d[i * 4] + 7 && L[i] < .66; I.data[i * 4] = 128 - lim(zm(a) * (v ? .15 : 1.1), -.75, .75) * 127; I.data[i * 4 + 1] = 128 + lim(zm(b) * (v ? .15 : 1.1), -.75, .75) * 127; I.data[i * 4 + 2] = v ? 18 : 225; I.data[i * 4 + 3] = 255; } g.putImageData(I, 0, 0); const t = new T.CanvasTexture(o); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; return t; };
  const vidrio = (g, x, y, w, h, l) => { if (l) { const c = ['#ffcf87', '#ffe2b0', '#bfd8ff'][az() * 3 | 0]; g.fillStyle = c; g.globalAlpha = .55 + az() * .45; g.fillRect(x, y, w, h); g.globalAlpha = 1; } else { const k = g.createLinearGradient(x, y, x + w * .4, y + h); k.addColorStop(0, '#8fa9b8'); k.addColorStop(.45, '#46596a'); k.addColorStop(1, '#222d38'); g.fillStyle = k; g.fillRect(x, y, w, h); } };
  TX.depto = fach((g, w, h) => { g.fillStyle = 'rgba(0,0,0,.16)'; for (let i = 0; i < 4; i++) g.fillRect(0, i * 128 + 120, w, 5); }, (g, x, y, l, i) => {
    if (!l) { g.fillStyle = '#e9e4da'; g.fillRect(x + 26, y + 26, 76, 74); } vidrio(g, x + 31, y + 31, 31, 64, l); vidrio(g, x + 66, y + 31, 31, 64, l);
    if (!l) { g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x + 26, y + 100, 76, 5); if (i % 3 === 1) { g.fillStyle = '#d7d7d2'; g.fillRect(x + 104, y + 66, 22, 18); g.fillStyle = '#777'; g.fillRect(x + 107, y + 69, 13, 12); } if (i % 4 === 2) { g.strokeStyle = '#333'; g.lineWidth = 2; for (let k = 0; k < 8; k++) g.strokeRect(x + 26 + k * 9.5, y + 74, 9.5, 28); } }
  });
  TX.torre = fach(() => { }, (g, x, y, l) => { vidrio(g, x + 3, y + 26, 59, 88, l); vidrio(g, x + 66, y + 26, 59, 88, l); if (!l) { g.fillStyle = 'rgba(40,50,60,.8)'; g.fillRect(x, y + 116, 128, 4); } });
  TX.casa = fach((g, w, h) => { for (let i = 0; i < 4; i++) { g.fillStyle = 'rgba(120,60,35,.55)'; g.fillRect(0, i * 128 + 112, w, 16); } }, (g, x, y, l, i) => {
    if (i % 4 === 1) { if (!l) { g.fillStyle = '#5b3a22'; g.fillRect(x + 40, y + 28, 46, 98); g.strokeStyle = '#33200f'; g.lineWidth = 3; g.strokeRect(x + 46, y + 36, 34, 36); g.strokeRect(x + 46, y + 80, 34, 38); } }
    else { if (!l) { g.fillStyle = '#6b4a30'; g.fillRect(x + 28, y + 38, 74, 56); } vidrio(g, x + 34, y + 44, 29, 44, l); vidrio(g, x + 67, y + 44, 29, 44, l); if (!l) { g.strokeStyle = '#ddd'; g.lineWidth = 1.5; for (let k = 1; k < 8; k++) { g.beginPath(); g.moveTo(x + 30 + k * 9, y + 40); g.lineTo(x + 30 + k * 9, y + 92); g.stroke(); } } }
  });
  TX.local = fach((g, w, h) => { }, (g, x, y, l, i) => {
    if (i % 4 === 3) { if (!l) { g.fillStyle = '#8d9195'; g.fillRect(x + 8, y + 24, 112, 104); for (let k = 0; k < 17; k++) { g.fillStyle = k % 2 ? '#777b80' : '#a3a7ab'; g.fillRect(x + 8, y + 24 + k * 6, 112, 3); } g.fillStyle = 'rgba(60,50,42,.35)'; g.fillRect(x + 8, y + 112, 112, 16); g.fillStyle = '#5c6064'; g.fillRect(x + 54, y + 118, 20, 5); } }
    else { vidrio(g, x + 8, y + 26, 70, 84, l); vidrio(g, x + 84, y + 26, 36, 100, l); if (!l) for (let k = 0; k < 14; k++) { g.fillStyle = `hsl(${az() * 360},${20 + az() * 30}%,${38 + az() * 30}%)`; g.globalAlpha = .6; const hh = 5 + az() * 9; g.fillRect(x + 12 + (k % 7) * 9, y + 86 + (k / 7 | 0) * 17 - hh, 4 + az() * 5, hh); } g.globalAlpha = 1; }
  });
  TX.chapa = lienzo(128, 128, (g, w, h) => { for (let i = 0; i < 16; i++) { const k = g.createLinearGradient(i * 8, 0, i * 8 + 8, 0); k.addColorStop(0, '#8f8f8f'); k.addColorStop(.5, '#f2f2f2'); k.addColorStop(1, '#8f8f8f'); g.fillStyle = k; g.fillRect(i * 8, 0, 8, h); } manchas(g, w, h, 9, 'rgba(140,62,28,.5)', 26); });
  TX.madera = lienzo(256, 256, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = ['#8a6a4a', '#7a5b3e', '#94744f', '#6e5138'][az() * 4 | 0]; g.fillRect(0, i * 32, w, 32); g.fillStyle = '#2d1f14'; g.fillRect(0, i * 32, w, 2); for (let k = 0; k < 22; k++) { g.fillStyle = `rgba(40,25,12,${az() * .3})`; g.fillRect(az() * w, i * 32 + az() * 30, 20 + az() * 90, 1); } } });
  const S = ['MEGA ELECTRO', 'PERFUMES PARISITO', 'REMATE TOTAL', 'DON CAMBIO', 'CUBIERTAS YA', 'CHIPA PALACE', 'TERERÉ & CÍA', 'YERBA LA COMADRE', 'LANCHONETE DO ZÉ', 'FARMÁCIA BOA', 'PADARIA IPÊ', 'HOTEL TUCÁN', 'KIOSCO 24', 'PARRILLA EL MONTE', 'ELECTRÓNICA SOL', 'CÂMBIO · CAMBIO'];
  const C = [['#d11f2d', '#fff'], ['#f3c319', '#1a1a1a'], ['#0d57a8', '#fff'], ['#0b7d46', '#fff'], ['#f4f1ea', '#c2202c'], ['#1b1b1f', '#ffd23f'], ['#e85d1a', '#fff'], ['#6a1b8a', '#fff']];
  TX.carteles = lienzo(1024, 1024, (g) => S.forEach((s, i) => { const [f, t] = C[(i * 5 + 3) % 8], x = (i % 2) * 512, y = (i >> 1) * 128; g.fillStyle = f; g.fillRect(x, y, 512, 128); g.strokeStyle = t; g.lineWidth = 5; g.strokeRect(x + 9, y + 9, 494, 110); g.fillStyle = t; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 60px "Arial Narrow",Impact,sans-serif'; g.fillText(s, x + 256, y + 66, 460); }), false);
  TX.hojas = lienzo(256, 256, (g) => { g.fillStyle = '#8d7156'; g.fillRect(0, 0, 26, 26); g.translate(128, 128); for (let i = 0; i < 330; i++) { const a = az() * 6.283, r = Math.pow(az(), .6) * 112; g.save(); g.translate(Math.cos(a) * r, Math.sin(a) * r * .86); g.rotate(az() * 6.283); const l = 20 + az() * 34; g.fillStyle = `hsl(${76 + az() * 28},${28 + az() * 20}%,${l * .92}%)`; g.beginPath(); g.ellipse(0, 0, 5 + az() * 5, 13 + az() * 9, 0, 0, 6.3); g.fill(); g.restore(); } }, false);
  TX.palma = lienzo(256, 128, (g) => { g.fillStyle = '#8d7156'; g.fillRect(0, 0, 12, 20); g.strokeStyle = '#5b6b2a'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, 64); g.quadraticCurveTo(130, 54, 252, 64); g.stroke(); for (let i = 0; i < 74; i++) { const x = 8 + i * 3.3, l = 58 * Math.sin(Math.min(1, (260 - x) / 150) * 1.57) * (x < 30 ? .5 : 1); g.strokeStyle = `hsl(${74 + az() * 22},36%,${24 + az() * 22}%)`; g.lineWidth = 3; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x, 62); g.lineTo(x + 18, 62 + s * l); g.stroke(); } } }, false);
  /* relieve del agua: suma de ondas que se repite sin costura */
  TX.olas = lienzo(256, 256, (g, w, h) => { const im = g.createImageData(w, h), O = []; for (let i = 0; i < 46; i++) { const f = 3 + az() * 17, a = az() * 6.28; O.push([Math.round(Math.cos(a) * f) || 1, Math.round(Math.sin(a) * f) || 2, az() * 6.28, 1.5 / f]); } for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let dx = 0, dy = 0; for (const [a, b, f, m] of O) { const c = Math.cos((a * x / w + b * y / h) * 6.2832 + f) * m; dx += a * c; dy += b * c; } const k = (y * w + x) * 4; im.data[k] = 128 + lim(dx * 9, -120, 120); im.data[k + 1] = 128 + lim(dy * 9, -120, 120); im.data[k + 2] = 235; im.data[k + 3] = 255; } g.putImageData(im, 0, 0); }, true, false);
  TX.caida = lienzo(256, 256, (g, w, h) => { g.clearRect(0, 0, w, h); for (let i = 0; i < 260; i++) { const x = az() * w, l = 60 + az() * 200, y = az() * h; g.fillStyle = `rgba(${225 + az() * 30 | 0},${232 + az() * 20 | 0},${230 + az() * 25 | 0},${.12 + az() * .4})`; const a = 2 + az() * 9; g.fillRect(x, y, a, l); g.fillRect(x, y - h, a, l); } });
  TX.brillo = lienzo(64, 64, (g) => { const k = g.createRadialGradient(32, 32, 0, 32, 32, 32); k.addColorStop(0, '#fff'); k.addColorStop(.3, 'rgba(255,255,255,.45)'); k.addColorStop(1, 'transparent'); g.fillStyle = k; g.fillRect(0, 0, 64, 64); }, false);
}

/* ---------- armado de geometría por material ---------- */
let TR = null; /* giro y traslado que se aplica a lo que se dibuja (null = nada) */
class Masa {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
  cuad(a, b, c, d, uv, col = [1, 1, 1]) {
    if (TR) [a, b, c, d] = [a, b, c, d].map(([x, y, z]) => [TR.x + x * TR.c + z * TR.s, y, TR.z - x * TR.s + z * TR.c]);
    const k = this.p.length / 3, e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    let n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; const l = Math.hypot(...n) || 1; n = n.map(x => x / l);
    this.p.push(...a, ...b, ...c, ...d); for (let q = 0; q < 4; q++) { this.n.push(...n); this.c.push(...col); }
    this.u.push(uv[0], uv[1], uv[2], uv[1], uv[2], uv[3], uv[0], uv[3]); this.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  paredes(x0, x1, z0, z1, y0, y1, eu, ev, col, u0 = 0) {
    const w = (x1 - x0) / eu, d = (z1 - z0) / eu, h = (y1 - y0) / ev;
    this.cuad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [u0, 0, u0 + w, h], col); this.cuad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [u0, 0, u0 + w, h], col);
    this.cuad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [u0, 0, u0 + d, h], col); this.cuad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [u0, 0, u0 + d, h], col);
  }
  tapa(x0, x1, z0, z1, y, e, col) { this.cuad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], [x0 / e, -z1 / e, x1 / e, -z0 / e], col); }
  cubo(x0, x1, y0, y1, z0, z1, col, e = 4) { this.paredes(x0, x1, z0, z1, y0, y1, e, e, col); this.tapa(x0, x1, z0, z1, y1, e, col); }
  geo() { const g = new T.BufferGeometry; g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); return g; }
}
const col = h => { const c = new T.Color(h); return [c.r, c.g, c.b]; };
const PALETA = [
  ['#f2e6cf', '#e9c9a0', '#d9e4e6', '#e7b7a0', '#cfe0c2', '#f4f0e6', '#d7a35c'],
  ['#f3efe6', '#e6d3bd', '#c9d6dd', '#efe0b8', '#d3c3bd', '#f7f7f4', '#b9c9b0'],
  ['#f5d77a', '#e8876b', '#8fb9cc', '#f0ece2', '#c9d38b', '#d9a6b8', '#e6e0d0']].map(l => l.map(col));
const AMB = { noche: 0, luces: [], nocturnos: [], faros: null };
const RECORTE = [], ESTACIONADOS = [], PUESTOS = [];

/* material con relieve y brillo propios (canal azul del relieve = aspereza). det = cuántas veces se repite el grano fino. Con lluvia se moja y junta charcos */
const MOJADO = { value: 0 };
function matPiso({ ns = 1, det = 0, brillo = 1, pared = 0, ...o }) {
  const m = new T.MeshStandardMaterial({ roughness: 1, ...o }); m.normalScale.set(ns, ns); m.envMapIntensity = pared ? 1.3 : 1;
  m.onBeforeCompile = s => { s.uniforms.mojado = MOJADO; if (det) s.uniforms.grano = { value: TX.asf_d }; const D = det ? det.toFixed(1) : '1.0';
    s.fragmentShader = s.fragmentShader.replace('void main() {', `uniform float mojado; ${det ? 'uniform sampler2D grano;' : ''}\nvoid main() {\nvec4 rel = texture2D(normalMap, vNormalMapUv * ${D}); ${pared || !det ? 'float charco = 0.;' : 'vec2 q = vMapUv; float charco = mojado * smoothstep(.5, .72, sin(q.x * 6.3 + sin(q.y * 19.) * 1.3) * sin(q.y * 27. + q.x * 4.) + .45 * sin(q.x * 23. + q.y * 41.) + .25 * texture2D(grano, q * 2.).r);'} float hum = mojado * ${pared ? '.25' : '1.'};`)
      .replace('#include <map_fragment>', `#include <map_fragment>\n${det ? `diffuseColor.rgb *= texture2D(grano, vMapUv * ${D}).rgb * ${(2.1 * brillo).toFixed(2)};` : ''} diffuseColor.rgb *= 1. - .42 * hum - .2 * charco;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(mix(rel.b, rel.b * .5, hum), .04, charco);')
      .replace('#include <normal_fragment_maps>', `vec3 mapN = rel.xyz * 2. - 1.; mapN.xy *= normalScale * (1. - charco); mapN.z = sqrt(max(.05, 1. - dot(mapN.xy, mapN.xy))); normal = normalize(tbn * mapN);`); };
  m.customProgramCacheKey = () => `piso${det}/${brillo}/${pared}`; return m;
}
/* las texturas de calle vienen como archivos; si alguna falla, queda la dibujada */
async function cargarTexturas() {
  const c = new T.TextureLoader; await Promise.all([['asfalto', 'calle', 1], ['cruce', 'cruce', 1], ['asf_d', 'asfalto_d', 0], ['asf_n', 'asfalto_n', 0], ['vereda', 'vereda', 1], ['vereda_n', 'vereda_n', 0], ['pasto', 'suelo', 1], ['pasto_n', 'suelo_n', 0]].map(async ([k, f, s]) => { let t; try { t = await c.loadAsync(`tex/${f}.webp`); } catch { if (k === 'asfalto' || k === 'cruce' || k === 'vereda') return; const n = /_n$/.test(k); t = new T.DataTexture(new Uint8Array(n ? [128, 128, 230, 255] : [122, 122, 122, 255]), 1, 1); t.needsUpdate = true; } t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = MOVIL ? 4 : 12; if (s) t.colorSpace = T.SRGBColorSpace; FOTO[k] = t; }));
}
const FOTO = {};
function construirMundo(esc) {
  texturas(); _s = 551482803; Object.assign(TX, FOTO);
  const M = {}, par = (m) => (M[m] ??= {});
  const masa = (mat, x, z) => (par(mat)[Math.floor(x / 190) + ',' + Math.floor(z / 190)] ??= new Masa);
  /* terreno */
  const NX = 208, NZ = 192, X0 = -560, Z0 = -500, PASO = 5.25, g = new T.BufferGeometry, P = [], C = [], U = [], I = [];
  const cTierra = col('#a4553a'), cPasto = col('#63803a'), cSelva = col('#3d5a2a'), cBarro = col('#7c4630'), cRoca = col('#4c423b'), cCiudad = col('#8f7d6c');
  for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) {
    const x = X0 + i * PASO, z = Z0 + j * PASO, y = terreno(x, z), d = orilla(x, z), l = lejosCiudad(x, z); P.push(x, y, z); U.push(x / 5, z / 5);
    const n = .5 + .5 * Math.sin(x * .09 + 2 * Math.sin(z * .07)) * Math.cos(z * .083 - x * .02); let c = cPasto.map((v, k) => mez(v, cTierra[k], n > .62 ? .75 : n * .35));
    c = c.map((v, k) => mez(v, cSelva[k], suave(4, 30, l) * .85)); if (l < 1) c = c.map((v, k) => mez(v, (x < PX(z) ? cCiudad : cTierra)[k], .5)); c = c.map((v, k) => mez(v, cBarro[k], 1 - suave(1, 14, d))); if (x > 372 && d < 16) c = cRoca.map(v => v * (.8 + n * .5)); C.push(...c);
  }
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const a = j * (NX + 1) + i, b = a + 1, c = a + NX + 1; I.push(a, c, b, b, c, c + 1); }
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
  const ter = new T.Mesh(g, matPiso({ map: TX.pasto, normalMap: TX.pasto_n, vertexColors: true, ns: .8 })); ter.receiveShadow = true; esc.add(ter);

  /* calles */
  const tira = (x0, z0, x1, z1, hw, mat, y0 = .07) => {
    const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 5)), dx = (x1 - x0) / L, dz = (z1 - z0) / L, rx = -dz * hw, rz = dx * hw;
    for (let i = 0; i < n; i++) { const a = i / n * L, b = (i + 1) / n * L, q = (d, s) => { const x = x0 + dx * d + rx * s, z = z0 + dz * d + rz * s; return [x, suelo(x0 + dx * d, z0 + dz * d) + y0, z]; }; masa(mat, x0, z0).cuad(q(a, -1), q(a, 1), q(b, 1), q(b, -1), mat === 'vereda' ? [0, a / 4, hw / 2, b / 4] : [0, a / 24, 1, b / 24], mat === 'vereda' ? [.62, .57, .51] : undefined); }
  };
  /* vereda con cordón: tramos cortos que se cortan donde pasa otra calle */
  const CEM = [.62, .6, .57], AMA = [.72, .5, .1], TINTE = [[1, .95, .84], [.86, .87, .88], [1, .84, .72]];
  const vereda = (e, s) => { const A = NODOS[e.a], q = (d, l) => [A.x + e.dx * d - e.dz * l * s, A.z + e.dz * d + e.dx * l * s], H = ALTO_V + .012, pais = TINTE[paisDe(A.x, A.z)], n = Math.ceil((e.L + 12) / 1.5), libre_ = [];
    for (let i = 0; i < n; i++) { const d = -6 + (i + .5) * 1.5; if (d < -4.5 || d > e.L + 4.5) { libre_.push(0); continue; } let ok = 1; for (const o of ARISTAS) { if (o === e) continue; for (const l of [HW + .1, HW + 1.5, HW + 2.9]) for (const k of [-.7, .7]) { const p = q(d + k, l); if (aTramo(o, ...p) < HW + .12) ok = 0; } if (!ok) break; } libre_.push(ok); }
    for (let i = 0; i < n;) { if (!libre_[i]) { i++; continue; } let j = i; while (j < n && libre_[j] && j - i < 4) j++; const d0 = -6 + i * 1.5, d1 = -6 + j * 1.5, y = d => { const [x, z] = q(lim(d, 0, e.L), 0); return terreno(x, z); }, y0 = y(d0), y1 = y(d1), P = (d, l, h) => { const [x, z] = q(d, l); return [x, (d === d0 ? y0 : y1) + h, z]; }, o = (m, a, b, c, d_, uv, k) => s < 0 ? masa(m, A.x, A.z).cuad(b, a, d_, c, [uv[2], uv[1], uv[0], uv[3]], k) : masa(m, A.x, A.z).cuad(a, b, c, d_, uv, k);
      o('vereda', P(d0, HW + .17, H), P(d0, HW + 3, H), P(d1, HW + 3, H), P(d1, HW + .17, H), [.08, d0 / 2, 1.5, d1 / 2], pais);
      const k = Math.min(d0, e.L - d1) < 7 ? AMA : CEM; o('cordon', P(d0, HW - .01, .0), P(d0, HW + .015, H + .012), P(d1, HW + .015, H + .012), P(d1, HW - .01, .0), [0, d0 / 2, .1, d1 / 2], k); o('cordon', P(d0, HW + .015, H + .012), P(d0, HW + .17, H + .012), P(d1, HW + .17, H + .012), P(d1, HW + .015, H + .012), [0, d0 / 2, .1, d1 / 2], k); o('cordon', P(d0, HW + 3, H), P(d0, HW + 3.02, -.3), P(d1, HW + 3.02, -.3), P(d1, HW + 3, H), [0, d0 / 2, .2, d1 / 2], CEM);
      for (const [d, z] of [[d0, 1], [d1, 0]]) if (!libre_[z ? i - 1 : j]) { const a = P(d, HW + .01, H), b = P(d, HW + 3, H), c = P(d, HW + 3, -.02), f = P(d, HW + .01, -.02); (z ? s < 0 : s > 0) ? masa('cordon', A.x, A.z).cuad(a, b, c, f, [0, 0, 1.5, .1], CEM) : masa('cordon', A.x, A.z).cuad(b, a, f, c, [0, 0, 1.5, .1], CEM); }
      for (let d = d0 + .2; d < d1; d += .35) for (let l = HW + .15; l < HW + 3; l += .35) { const [x, z] = q(d, l); VEREDA[Math.floor((z - VZ) * 2) * VN + Math.floor((x - VX) * 2)] = 1; } i = j; } };
  for (const e of ARISTAS) { const a = NODOS[e.a], b = NODOS[e.b], ciu = !e.tipo && lejosCiudad((a.x + b.x) / 2, (a.z + b.z) / 2) < 1; tira(a.x, a.z, b.x, b.z, HW, 'asfalto', ciu ? .035 : .12); if (e.tipo) continue; if (e.n.startsWith('Ruta 101') || e.n === 'BR-277' || e.n.startsWith('Rodovia')) continue; vereda(e, 1); vereda(e, -1);
    for (const [n, s] of [[a, 1], [b, -1]]) if (n.v.length > 2 && e.L > 34) { const x = n.x + e.dx * 9.5 * s, z = n.z + e.dz * 9.5 * s, y = terreno(x, z) + (ciu ? .05 : .14); TR = { x, z, s: e.dx, c: e.dz }; masa('cebra', x, z).cuad([-5.6, y, 1.3], [5.6, y, 1.3], [5.6, y, -1.3], [-5.6, y, -1.3], [0, 0, 1, 1]); TR = null; } }
  for (const n of NODOS) { const y = terreno(n.x, n.z) + (lejosCiudad(n.x, n.z) < 1 ? .042 : .125), m = masa('cruce', n.x, n.z), r = HW + .05; for (let i = 0; i < 24; i += 2) { const q = k => { const a = k / 24 * 6.2832; return [n.x + Math.sin(a) * r, y, n.z + Math.cos(a) * r]; }; m.cuad([n.x, y, n.z], q(i), q(i + 1), q(i + 2), [0, 0, .5, .5]); const u = m.u, p = m.p, N = u.length / 2; for (let v = N - 4; v < N; v++) { u[v * 2] = p[v * 3] / 12; u[v * 2 + 1] = p[v * 3 + 2] / 12; } } }

  /* manzanas y edificios */
  const cartel = (x0, z0, x1, z1, y, h, k) => { const v = 1 - (k >> 1) / 8 - .125, u = (k % 2) * .5; masa('carteles', x0, z0).cuad([x0, y, z0], [x1, y, z1], [x1, y + h, z1], [x0, y + h, z0], [u, v, u + .5, v + .125]); };
  const arbolCalle = [];
  function lote(p, w, f, X, Z, giro) {
    const x0 = -w / 2, x1 = w / 2, z0 = -f / 2, z1 = f / 2, cara = 1; TR = { x: X, z: Z, s: Math.sin(giro), c: Math.cos(giro) }; cajaG(X, Z, w / 2, f / 2, giro, 6.15 + 3.6, 0); const cj_ = CAJAS.at(-1);
    const Y = 6.15, c = PALETA[p][az() * 7 | 0], cx = 0, cz = 0, r = az();
    const alto = p === 1 ? (r < .2 ? 30 + az() * 26 : r < .65 ? 10.8 + (az() * 4 | 0) * 3.2 : 4) : p === 2 ? (r < .75 ? 7.2 + (az() * 5 | 0) * 3.2 : 4) : (r < .3 ? 7.2 + (az() * 2 | 0) * 3.2 : 3.6);
    const comercio = p === 2 ? az() < .92 : az() < .45, off = az() * 4 | 0;
    if (alto <= 4 && !comercio) { /* casa con techo de chapa a dos aguas */
      masa('casa', X, Z).paredes(x0, x1, z0, z1, 5.6, Y + 3.2, 16, 12.8, c, off / 4); const h = Y + 3.2, k = h + 1.9, t = col(['#a8432f', '#8c9499', '#5e7f5c', '#b9b4a8'][az() * 4 | 0]), m = masa('chapa', X, Z), a = .7, L = (z1 - z0) / 2 / 3, W = (x1 - x0) / 3;
      m.cuad([x0 - a, h - .25, z1 + a], [x1 + a, h - .25, z1 + a], [x1 + a, k, cz], [x0 - a, k, cz], [0, 0, W, L], t); m.cuad([x1 + a, h - .25, z0 - a], [x0 - a, h - .25, z0 - a], [x0 - a, k, cz], [x1 + a, k, cz], [0, 0, W, L], t);
      for (const [x, s] of [[x0, 1], [x1, -1]]) { const w = masa('liso', X, Z); s > 0 ? w.cuad([x, h, z0], [x, h, z1], [x, k - .1, cz], [x, k - .1, cz], [0, 0, 1, 1], c) : w.cuad([x, h, z1], [x, h, z0], [x, k - .1, cz], [x, k - .1, cz], [0, 0, 1, 1], c); }
      cj_.h = h + 1; TR = null; return;
    }
    const pb = 3.6; masa(comercio ? 'local' : 'casa', X, Z).paredes(x0, x1, z0, z1, 5.6, Y + pb, 16, 14.4, c, off / 4);
    if (alto > 5) masa(alto > 28 ? 'torre' : 'depto', X, Z).paredes(x0, x1, z0, z1, Y + pb, Y + alto, 16, 12.8, c, off / 4);
    const h = Y + alto, l = masa('liso', X, Z); l.tapa(x0, x1, z0, z1, h, 4, [.42, .39, .37]);
    for (const [a, b, d, e] of [[x0, x1, z0, z0 + .25], [x0, x1, z1 - .25, z1], [x0, x0 + .25, z0, z1], [x1 - .25, x1, z0, z1]]) l.cubo(a, b, h, h + .7, d, e, c.map(v => v * .9));
    if (az() < .8) { const tx = mez(x0 + 2, x1 - 2, az()), tz = mez(z0 + 2, z1 - 2, az()); l.cubo(tx - .8, tx + .8, h, h + 2.4, tz - .8, tz + .8, col(az() < .5 ? '#2d5f9b' : '#d8d5cc')); }
    if (comercio) { const zc = cara > 0 ? z1 + .16 : z0 - .16, w = Math.min(x1 - x0 - 1, 9), k = p === 0 ? [3, 7, 12, 13, 11][az() * 5 | 0] : p === 1 ? [8, 9, 10, 15, 11][az() * 5 | 0] : [0, 1, 2, 3, 4, 5, 6, 14][az() * 8 | 0]; cara > 0 ? cartel(cx - w / 2, zc, cx + w / 2, zc, Y + 3.1, w / 4.6, k) : cartel(cx + w / 2, zc, cx - w / 2, zc, Y + 3.1, w / 4.6, k);
      if (p === 2 && alto > 8) { const v = az() * 15 | 0, y = Y + 5.6 + az() * 2; cara > 0 ? cartel(x0 + 1, zc, x0 + 9, zc, y, 2, v) : cartel(x0 + 9, zc, x0 + 1, zc, y, 2, v); }
      const t = col(['#c8303a', '#2f6fb3', '#e6b325', '#3a8f58', '#e8e2d4'][az() * 5 | 0]), s = cara > 0 ? 1 : -1, zz = cara > 0 ? z1 : z0, m = masa('liso', X, Z); const A = [x0 + .4, Y + 3, zz], B = [x1 - .4, Y + 3, zz], D = [x1 - .4, Y + 2.45, zz + s * 1.7], E = [x0 + .4, Y + 2.45, zz + s * 1.7]; s > 0 ? m.cuad(E, D, B, A, [0, 0, 1, 1], t) : m.cuad(A, B, D, E, [0, 0, 1, 1], t); if (s < 0) m.cuad(D, E, A, B, [0, 0, 1, 1], t); }
    cj_.h = h; TR = null;
  }
  /* edificios a los dos lados de cada calle: se prueba el lugar y se descarta si pisa otra calle, otro edificio o la plaza */
  const libre = (x, z, hw, hd, g) => { const S = Math.sin(g), C = Math.cos(g), R_ = Math.hypot(hw, hd), pts = [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 1], [0, -1], [1, 0], [-1, 0], [0, 0]].map(([a, b]) => [x + a * hw * C + b * hd * S, z - a * hw * S + b * hd * C]); if (pts.some(([a, b]) => orilla(a, b) < 27 || a > 344)) return false;
    for (const c of CIUDAD) if (pts.some(([a, b]) => Math.hypot((a - c.plaza.x) / 1.25, b - c.plaza.z) < 17)) return false; for (const e of ARISTAS) { const p = NODOS[e.a]; if (aTramo(e, x, z) > R_ + 9.2) continue; if (pts.some(([a, b]) => aTramo(e, a, b) < 9.15)) return false; for (let t = 0; t <= e.L; t += 3) { const a = p.x + e.dx * t - x, b = p.z + e.dz * t - z; if (Math.abs(a * C - b * S) < hw + 8 && Math.abs(a * S + b * C) < hd + 8) return false; } }
    for (const o of cerca(x, z, R_ + 2)) { const gir = [[C, -S], [S, C], [o.c, -o.s], [o.s, o.c]]; let sep = false; for (const [ux, uz] of gir) { const pr = (h, d, s, c) => h * Math.abs(c * ux - s * uz) + d * Math.abs(s * ux + c * uz); if (Math.abs((o.cx - x) * ux + (o.cz - z) * uz) > pr(hw, hd, S, C) + pr(o.hw, o.hd, o.s, o.c) + .25) { sep = true; break; } } if (!sep) return false; } return true; };
  { /* terminal de ómnibus con encomiendas, en Córdoba y Misiones */
    const q = enTramo('a11', 'a13', .45, -17.5), g = q.r - Math.PI / 2; TR = { x: q.x, z: q.z, s: Math.sin(g), c: Math.cos(g) }; const l = masa('liso', q.x, q.z), az_ = [.16, .33, .5]; masa('local', q.x, q.z).paredes(-14, 14, -7, 1, 5.6, 10, 16, 17.6, [.9, .88, .82]); l.tapa(-14, 14, -7, 1, 10, 4, [.5, .48, .45]); l.cubo(-15, 15, 10, 10.7, -8, 8, az_); l.cuad([-15, 10, -8], [15, 10, -8], [15, 10, 8], [-15, 10, 8], [0, 0, 1, 1], [.7, .7, .7]);
    for (const x of [-14, -5, 5, 14]) l.cubo(x - .2, x + .2, 6, 10, 7.2, 7.6, [.75, .75, .75]); for (let k = 0; k < 9; k++) l.cubo(-11 + (k % 5) * .9, -10.2 + (k % 5) * .9, 6 + (k / 5 | 0) * .7, 6.65 + (k / 5 | 0) * .7, 1.3, 2.1, [.55, .36, .2]);
    const tx = lienzo(1024, 64, (c) => { c.fillStyle = '#1d4e7c'; c.fillRect(0, 0, 1024, 64); c.fillStyle = '#fff'; c.font = '400 44px Anton,Impact,sans-serif'; c.textAlign = 'center'; c.fillText('TERMINAL DE ÓMNIBUS  ·  ENCOMIENDAS', 512, 49, 1000); }, false), ca = new Masa; ca.cuad([-10, 10.75, 8.02], [10, 10.75, 8.02], [10, 12, 8.02], [-10, 12, 8.02], [0, 0, 1, 1]); esc.add(new T.Mesh(ca.geo(), new T.MeshStandardMaterial({ map: tx, emissiveMap: tx, emissive: 0xffffff, emissiveIntensity: .35 }))); TR = null;
    cajaG(q.x - Math.sin(g) * 3, q.z - Math.cos(g) * 3, 14, 4, g, 10); cajaG(q.x, q.z, 15, 8, g, 10.7, 10); AMB.luces.push([q.x + Math.sin(g) * 5, 9.8, q.z + Math.cos(g) * 5]); }
  { /* mezquita de Foz: cúpula y dos minaretes (estilizada) */
    const q = enTramo('x4', 'x5', .5, 23), g = q.r - Math.PI / 2; TR = { x: q.x, z: q.z, s: Math.sin(g), c: Math.cos(g) }; const l = masa('liso', q.x, q.z), b = [.86, .85, .8], a = [.12, .42, .5]; l.cubo(-9, 9, 5.8, 13, -8, 7, b); l.cubo(-9.4, 9.4, 13, 13.7, -8.4, 7.4, a); l.cubo(-2.2, 2.2, 6, 11, 7, 7.5, [.3, .22, .14]); for (const x of [-7, -4.6, 4.6, 7]) l.cubo(x - .5, x + .5, 7.4, 11, 7, 7.12, a); for (const x of [-10.6, 10.6]) { l.cubo(x - 1, x + 1, 5.8, 25, 5, 7, b); l.cubo(x - 1.5, x + 1.5, 20, 20.7, 4.5, 7.5, a); l.cubo(x - .7, x + .7, 25, 28, 5.3, 6.7, b); } TR = null;
    const ma = new T.MeshStandardMaterial({ color: '#d9d6c8', roughness: .45, metalness: .2 }), cu = new T.Mesh(new T.SphereGeometry(6, 28, 14, 0, 6.2832, 0, Math.PI / 2).scale(1, 1.05, 1), ma); cu.position.set(q.x, 13.6, q.z); cu.castShadow = true; esc.add(cu); for (const x of [-10.6, 10.6]) { const c = new T.Mesh(new T.ConeGeometry(1.1, 3, 14), ma); c.position.set(q.x + x * Math.cos(g) + 6 * Math.sin(g), 29.4, q.z - x * Math.sin(g) + 6 * Math.cos(g)); esc.add(c); } cajaG(q.x, q.z, 12, 8.2, g, 14); }
  { /* vuelta al mundo junto al hito brasileño */
    const x = 2, z = -86, y = suelo(x, z), G_ = new T.Group, r = 17, pie = masa('liso', x, z), h = [.85, .87, .9]; for (const s of [-2.6, 2.6]) for (const d of [-7, 7]) for (let k = 0; k < 9; k++) { const t = k / 9, X = x + d * (1 - t), w = .32; pie.cubo(X - w, X + w, y + t * 20 - .4, y + (t + .14) * 20, z + s - .25, z + s + .25, h); } const aro = new T.TorusGeometry(r, .22, 6, 48), P = [aro.clone().translate(0, 0, -1.4), aro.translate(0, 0, 1.4)]; for (let i = 0; i < 16; i++) P.push(new T.CylinderGeometry(.07, .07, r, 5).translate(0, r / 2, 0).rotateZ(i / 16 * 6.2832)); const mh = new T.MeshStandardMaterial({ color: '#e8ebee', roughness: .5, metalness: .4, emissive: 0x7fb6ff, emissiveIntensity: 0 }); AMB.nocturnos.push([mh, .7]); G_.add(new T.Mesh(T.mergeGeometries(P.map(g => g.index ? g.toNonIndexed() : g)), mh)); const cab = new T.InstancedMesh(new T.BoxGeometry(1.7, 1.8, 2.2), new T.MeshStandardMaterial({ color: '#ffffff', roughness: .4 }), 16), o = new T.Object3D, c = new T.Color; for (let i = 0; i < 16; i++) cab.setColorAt(i, c.set(['#d83a3a', '#f0b92d', '#2c78c4', '#2f9a5b'][i % 4])); G_.position.set(x, y + 20, z); esc.add(G_, cab); cab.frustumCulled = false; AMB.rueda = t => { G_.rotation.z = t; for (let i = 0; i < 16; i++) { const a = i / 16 * 6.2832 + t; o.position.set(x + Math.sin(-a) * r, y + 19 + Math.cos(a) * r, z); o.updateMatrix(); cab.setMatrixAt(i, o.matrix); } cab.instanceMatrix.needsUpdate = true; }; AMB.rueda(0); cajaG(x, z, 8, 3.4, 0, y + 5); }
  /* obra: edificio propio con cartel, mirando a la calle; q sale de enTramo */
  const obra = (q, lado, w, d, h, mat, nombre, fondo, c = [.86, .84, .78]) => { const g = q.r + (lado > 0 ? Math.PI / 2 : -Math.PI / 2); TR = { x: q.x, z: q.z, s: Math.sin(g), c: Math.cos(g) }; masa('local', q.x, q.z).paredes(-w / 2, w / 2, -d / 2, d / 2, 5.6, 9.8, 16, 16.8, c); if (h > 5) masa(mat, q.x, q.z).paredes(-w / 2, w / 2, -d / 2, d / 2, 9.8, 6 + h, 16, 12.8, c); const l = masa('liso', q.x, q.z); l.tapa(-w / 2, w / 2, -d / 2, d / 2, 6 + h, 4, [.4, .38, .36]); l.cubo(-w / 2 - .3, w / 2 + .3, 6 + h - .5, 6 + h + .4, -d / 2 - .3, d / 2 + .3, c.map(v => v * .8)); l.cubo(-w / 2, w / 2, 9.5, 9.8, d / 2, d / 2 + 2.2, [.25, .27, .3]);
    const tx = lienzo(1024, 96, (k) => { k.fillStyle = fondo; k.fillRect(0, 0, 1024, 96); k.fillStyle = '#fff'; k.font = '400 66px Anton,Impact,sans-serif'; k.textAlign = 'center'; k.fillText(nombre, 512, 73, 980); }, false), m = new Masa, W = Math.min(w * .9, 17); m.cuad([-W / 2, 10, d / 2 + .34], [W / 2, 10, d / 2 + .34], [W / 2, 10 + W * .094, d / 2 + .34], [-W / 2, 10 + W * .094, d / 2 + .34], [0, 0, 1, 1]); const mt = new T.MeshStandardMaterial({ map: tx, emissiveMap: tx, emissive: 0xffffff, emissiveIntensity: .25 }); AMB.nocturnos.push([mt, .8, .2]); esc.add(new T.Mesh(m.geo(), mt)); TR = null; cajaG(q.x, q.z, w / 2, d / 2, g, 6 + h); };
  obra(enTramo('a14', 'a12', .5, -17), -1, 20, 13, 19, 'depto', 'HOTEL CATARATAS', '#7a2d4a'); obra(enTramo('p4', 'p5', .55, -18), -1, 22, 15, 15, 'torre', 'SHOPPING DEL ESTE', '#a3201f', [.8, .82, .86]);
  for (const [a, b, t, s, f] of [['n1', 'n2', .5, 17, '#1f6f3a'], ['c3', 'c4', .5, 16, '#d8a21c'], ['t0', 'p0', .5, 17, '#b3262e']]) { const q = enTramo(a, b, t, s), g = q.r + Math.PI / 2; TR = { x: q.x, z: q.z, s: Math.sin(g), c: Math.cos(g) }; const l = masa('liso', q.x, q.z), cf = col(f); masa('vereda', q.x, q.z).tapa(-9, 9, -6, 8, 6.14, 4, [.5, .5, .5]); l.cubo(-8, 8, 10.6, 11.5, -2, 7, cf); l.cuad([-8, 10.6, -2], [8, 10.6, -2], [8, 10.6, 7], [-8, 10.6, 7], [0, 0, 1, 1], [.9, .9, .88]); for (const x of [-6.5, 6.5]) for (const z of [-1, 6]) l.cubo(x - .2, x + .2, 6, 10.6, z - .2, z + .2, [.85, .85, .85]); for (const x of [-3.4, 3.4]) { l.cubo(x - .9, x + .9, 6.1, 6.35, 1, 4, [.7, .7, .68]); l.cubo(x - .4, x + .4, 6.35, 8.1, 1.8, 3.2, cf); l.cubo(x - .42, x + .42, 7.3, 7.8, 1.78, 3.22, [.1, .12, .14]); } masa('local', q.x, q.z).paredes(-6, 6, -6, -2.6, 5.6, 9.6, 16, 16, [.9, .9, .88]); l.tapa(-6, 6, -6, -2.6, 9.6, 4, [.5, .5, .5]); TR = null; cajaG(q.x - Math.sin(g) * 4.3, q.z - Math.cos(g) * 4.3, 6, 1.7, g, 9.6); for (const x of [-3.4, 3.4]) cajaG(q.x + x * Math.cos(g) + 2.5 * Math.sin(g), q.z - x * Math.sin(g) + 2.5 * Math.cos(g), .9, 1.5, g, 8); cajaG(q.x, q.z, 8, 6, g, 11.5, 10.6); AMB.luces.push([q.x, 10.4, q.z]); }
  { /* aeropuerto */
    const m = masa('cruce', -14, -385), l = masa('liso', -14, -385); m.tapa(-23, -5, -468, -300, 6.13, 9, undefined); for (let z = -462; z < -304; z += 12) l.tapa(-14.4, -13.6, z, z + 6, 6.16, 4, [.9, .9, .88]); for (let x = -21; x < -6; x += 2) { l.tapa(x, x + 1, -466, -461, 6.16, 4, [.9, .9, .88]); l.tapa(x, x + 1, -307, -302, 6.16, 4, [.9, .9, .88]); } m.tapa(-5, 3, -425, -385, 6.12, 9, undefined);
    obra({ x: 7, z: -404, r: 0 }, 1, 34, 8, 6, 'torre', 'AEROPORTO DE FOZ', '#23415f', [.82, .85, .88]); l.cubo(4, 8, 6, 22, -431, -427, [.8, .8, .78]); l.cubo(2.6, 9.4, 22, 25, -432.4, -425.6, [.2, .3, .36]); cajaG(6, -429, 2, 2, 0, 22);
    const bl = '#eef0f2', P = [pinta(new T.CapsuleGeometry(1.5, 17, 6, 16).rotateX(Math.PI / 2), bl), pinta(new T.BoxGeometry(23, .22, 3).translate(0, -.5, .5), '#c9ced3'), pinta(new T.BoxGeometry(8, .16, 1.6).translate(0, .7, -9), '#c9ced3'), pinta(new T.BoxGeometry(.2, 3.6, 2.4).translate(0, 2.6, -9), '#c23a2e'), pinta(new T.CylinderGeometry(.62, .62, 2.4, 12).rotateX(Math.PI / 2).translate(-4.6, -1.1, 1.4), '#8d9298'), pinta(new T.CylinderGeometry(.62, .62, 2.4, 12).rotateX(Math.PI / 2).translate(4.6, -1.1, 1.4), '#8d9298'), pinta(new T.BoxGeometry(3.04, .5, 13).translate(0, .45, 0), '#27333d'), pinta(new T.BoxGeometry(1.8, .55, .5).translate(0, .75, 8.9), '#1a2026'), ...[[-1.6, 0], [1.6, 0], [0, 7]].map(([x, z]) => pinta(new T.CylinderGeometry(.12, .12, 1.4, 6).translate(x, -1.7, z), '#444'))]; const av = AMB.avion = new T.Mesh(T.mergeGeometries(P.map(g => g.index ? g.toNonIndexed() : g)), new T.MeshStandardMaterial({ vertexColors: true, roughness: .35, metalness: .3 })); av.position.set(-14, 8.6, -330); av.rotation.y = Math.PI; av.castShadow = true; esc.add(av); AMB.luces.push([0, 9, -404]); }
  const urbana = ARISTAS.filter(e => !e.tipo && !/Ruta 101|BR-277|Rodovia/.test(e.n)); const orden = [...urbana].sort((a, b) => /^Av/.test(b.n) - /^Av/.test(a.n));
  for (const e of orden) { const A = NODOS[e.a], p = paisDe(A.x + e.dx * e.L / 2, A.z + e.dz * e.L / 2); for (const s of [1, -1]) { let t = 8; const giro = Math.atan2(e.dz * s, -e.dx * s); while (t < e.L - 6) { const w = 8.5 + az() * 9.5; let ok = 0; for (const f of [15 + az() * 5, 11.5, 8.5]) { const k = t + w / 2, dd = 9.3 + f / 2, X = A.x + e.dx * k - e.dz * s * dd, Z = A.z + e.dz * k + e.dx * s * dd; if (t + w < e.L - 6 && libre(X, Z, w / 2, f / 2, giro)) { if (az() < (p === 0 ? .9 : .97)) lote(p, w - .3, f, X, Z, giro); else arbolCalle.push([X, Z, p]); ok = 1; break; } } t += ok ? w : 3; }
      const q = (d, l) => [A.x + e.dx * d - e.dz * s * l, A.z + e.dz * d + e.dx * s * l], suelto = (x, z, r) => !ARISTAS.some(o => o !== e && aTramo(o, x, z) < r);
      for (let d = 13 + az() * 8; d < e.L - 11; d += 17) { const [x, z] = q(d, 8.2); if (az() < (p === 2 ? .25 : .6) && suelto(x, z, 9)) arbolCalle.push([x, z, p]); }
      for (let d = s > 0 ? 16 : 33; d < e.L - 9; d += 36) { const [fx, fz] = q(d, 6.7), [lx, lz] = q(d, 4.5); if (!suelto(fx, fz, 7)) continue; TR = { x: fx, z: fz, s: Math.sin(giro), c: Math.cos(giro) }; const l = masa('liso', fx, fz); l.cubo(-.08, .08, 6, 12, -.08, .08, [.35, .36, .38]); l.cubo(-.06, .06, 11.9, 12.05, 0, 2.2, [.35, .36, .38]); TR = null; AMB.luces.push([lx, 11.8, lz]); }
      if (e.L > 40 && az() < .5) { const [x, z] = q(mez(16, e.L - 16, az()), 4.7); ESTACIONADOS.push([x, z, Math.atan2(e.dx * s, e.dz * s), p]); } } }
  /* plazas */
  { const { x, z } = CIUDAD[0].plaza, tx = lienzo(512, 80, (g) => { g.fillStyle = '#b5482a'; g.fillRect(0, 0, 512, 80); g.fillStyle = '#f6ead2'; g.font = '400 56px Anton,Impact,sans-serif'; g.textAlign = 'center'; g.fillText('LA FEIRINHA', 256, 61); }, false), k = new T.Mesh(new T.PlaneGeometry(8, 1.25), new T.MeshStandardMaterial({ map: tx, emissiveMap: tx, emissive: 0xffffff, emissiveIntensity: .3, side: T.DoubleSide })); k.position.set(x, 11.2, z + 14.5); esc.add(k); const l = masa('liso', x, z); for (const s of [-3.8, 3.8]) l.cubo(x + s - .1, x + s + .1, 6, 11.8, z + 14.4, z + 14.6, [.3, .25, .2]); }
  CIUDAD.forEach((c, p) => { const { x, z } = c.plaza, m = masa('pasto', x, z), v = masa('vereda', x, z), a = k => k / 16 * 6.2832; for (let k = 0; k < 16; k += 2) { const q = (i, r, y) => [x + Math.sin(a(i)) * r * 1.25, y, z + Math.cos(a(i)) * r]; m.cuad([x, 6.1, z], q(k, 16.5, 6.1), q(k + 1, 16.5, 6.1), q(k + 2, 16.5, 6.1), [0, 0, 4, 4], col('#6f8f45')); v.cuad([x, 6.18, z], q(k, 11.5, 6.18), q(k + 1, 11.5, 6.18), q(k + 2, 11.5, 6.18), [0, 0, 3, 3], [.7, .67, .62]); } for (let k = 0; k < 9; k++) { const t = k / 9 * 6.28; arbolCalle.push([x + Math.sin(t) * 18, z + Math.cos(t) * 14.2, p]); } });
  /* carteles con el nombre de cada calle en las esquinas */
  { const N = [...new Set(ARISTAS.map(e => e.n))], filas = 32, tx = lienzo(1024, 1024, (g) => N.forEach((n, i) => { const x = (i / filas | 0) * 512, y = (i % filas) * 32; g.fillStyle = '#12508f'; g.fillRect(x, y, 512, 32); g.fillStyle = '#fff'; g.fillRect(x, y, 512, 1.5); g.fillRect(x, y + 30.5, 512, 1.5); g.font = '700 25px "Barlow Condensed","Arial Narrow",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, x + 256, y + 17, 490); }), false), M_ = new Masa, poste = [.6, .62, .64];
    for (const n of NODOS) if (n.v.length > 2) { const es = ARISTAS.filter(e => !e.tipo && (NODOS[e.a] === n || NODOS[e.b] === n)); let mejor = null, md = 0; for (let k = 0; k < 16; k++) { const a = k / 16 * 6.283, x = n.x + Math.sin(a) * 10.5, z = n.z + Math.cos(a) * 10.5, d = Math.min(...ARISTAS.map(e => aTramo(e, x, z))); if (d > md) { md = d; mejor = [x, z]; } } if (!mejor || md < 5.5) continue; const [x, z] = mejor; masa('liso', x, z).cubo(x - .05, x + .05, 6, 9.35, z - .05, z + .05, poste);
      [...new Map(es.map(e => [e.n, e])).values()].slice(0, 3).forEach((e, k) => { const i = N.indexOf(e.n), u = (i / filas | 0) * .5, v = 1 - (i % filas + 1) / filas, y = 9 - k * .42; for (const s of [1, -1]) { TR = { x, z, s: -e.dz * s, c: e.dx * s }; const c = TR.c, S = TR.s; TR = { x, z, s: S, c }; M_.cuad([-1.5, y, .06], [1.5, y, .06], [1.5, y + .38, .06], [-1.5, y + .38, .06], [u, v, u + .5, v + 1 / filas]); } TR = null; }); }
    const mt = new T.MeshStandardMaterial({ map: tx, emissiveMap: tx, emissive: 0xffffff, emissiveIntensity: .15, roughness: .5 }); AMB.nocturnos.push([mt, .5, .12]); esc.add(new T.Mesh(M_.geo(), mt)); }
  /* ferias: puestos con toldo en cada plaza */
  CIUDAD.forEach((c, p) => { const { x, z } = c.plaza; for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283, px = x + Math.cos(a) * 11, pz = z + Math.sin(a) * 7.5; const l = masa('liso', px, pz), t = col(['#d83a3a', '#2c78c4', '#f0b92d', '#2f9a5b'][(i + p) % 4]);
    l.cubo(px - 1.6, px + 1.6, 6.2, 7.1, pz - .7, pz + .7, [.5, .36, .24]); for (const s of [-1.6, 1.6]) l.cubo(px + s - .05, px + s + .05, 6.2, 8.9, pz - .9, pz - .8, [.7, .7, .7]); l.cuad([px - 2, 8.4, pz + 1.7], [px + 2, 8.4, pz + 1.7], [px + 2, 9, pz - 1.2], [px - 2, 9, pz - 1.2], [0, 0, 1, 1], t); l.cuad([px + 2, 8.38, pz + 1.7], [px - 2, 8.38, pz + 1.7], [px - 2, 8.98, pz - 1.2], [px + 2, 8.98, pz - 1.2], [0, 0, 1, 1], t.map(v => v * .7));
    for (let k = 0; k < 9; k++) l.cubo(px - 1.4 + k * .32, px - 1.2 + k * .32, 7.1, 7.2 + az() * .22, pz - .4, pz + .3, col(`hsl(${[8, 28, 45, 200, 215, 120, 0][az() * 7 | 0]},${25 + az() * 35 | 0}%,${45 + az() * 25 | 0}%)`)); caja(px - 1.6, px + 1.6, pz - .8, pz + .8, 7.2, 0); PUESTOS.push([px, pz + 1.9, p]); } });

  /* puentes */
  const gris = [.72, .71, .68], hier = [.42, .5, .56];
  const puente = (x0, x1, z0, z1, ejeX) => { const l = masa('liso', x0, z0), y = 6.12; l.cubo(x0, x1, y - 1.1, y - .02, z0, z1, gris); l.cuad([x0, y - 1.1, z0], [x1, y - 1.1, z0], [x1, y - 1.1, z1], [x0, y - 1.1, z1], [0, 0, 1, 1], [.4, .4, .4]);
    const L = ejeX ? x1 - x0 : z1 - z0, q = (t, s, w, h0, h1, c) => ejeX ? l.cubo(x0 + t - w, x0 + t + w, h0, h1, s > 0 ? z1 - .35 : z0, s > 0 ? z1 : z0 + .35, c) : l.cubo(s > 0 ? x1 - .35 : x0, s > 0 ? x1 : x0 + .35, h0, h1, z0 + t - w, z0 + t + w, c);
    for (const s of [-1, 1]) { q(L / 2, s, L / 2, y, y + .5, gris); q(L / 2, s, L / 2, y + .95, y + 1.05, hier); for (let t = 2; t < L; t += 4) q(t, s, .07, y, y + 1, hier); if (ejeX) for (let t = 0; t < L; t += 3) { const u = t / L * 2 - 1, h = 15 * (1 - u * u); const t2 = t + 3, u2 = t2 / L * 2 - 1, h2 = 15 * (1 - u2 * u2), Za = s > 0 ? z1 - .5 : z0 - .1, Zb = Za + .6, A = x0 + t, D = x0 + t2, cr = [.8, .78, .72]; l.cuad([A, y + h, Zb], [D, y + h2, Zb], [D, y + h2, Za], [A, y + h, Za], [0, 0, 1, 1], cr); l.cuad([A, y + h - .9, Za], [D, y + h2 - .9, Za], [D, y + h2 - .9, Zb], [A, y + h - .9, Zb], [0, 0, 1, 1], cr); l.cuad([A, y + h - .9, Zb], [D, y + h2 - .9, Zb], [D, y + h2, Zb], [A, y + h, Zb], [0, 0, 1, 1], cr); l.cuad([D, y + h2 - .9, Za], [A, y + h - .9, Za], [A, y + h, Za], [D, y + h2, Za], [0, 0, 1, 1], cr); if (h > 2) q(t + 1.5, s, .08, y, y + h, hier); } ejeX ? caja(x0, x1, s > 0 ? z1 - .3 : z0, s > 0 ? z1 : z0 + .3, y + 1, y - 1) : caja(s > 0 ? x1 - .3 : x0, s > 0 ? x1 : x0 + .3, z0, z1, y + 1, y - 1); }
    for (let t = 18; t < L - 10; t += 24) { const X = ejeX ? x0 + t : (x0 + x1) / 2, Z = ejeX ? (z0 + z1) / 2 : z0 + t; if (orilla(X, Z) > 14) continue; const a = ejeX ? [1.1, 5] : [5, 1.1]; l.cubo(X - a[0], X + a[0], -5, y - 1.1, Z - a[1], Z + a[1], [.6, .58, .54]); caja(X - a[0], X + a[0], Z - a[1], Z + a[1], y - 1.2, -5); }
  };
  puente(153.5, 166.5, -56, 74, false); puente(-178, -46, -206.5, -193.5, true);
  /* aduanas */
  for (const a of ADUANAS) { const l = masa('liso', a.x, a.z), y = 6.1, w = a.ejeX ? [3, 7.4] : [7.4, 3]; l.cubo(a.x - w[0], a.x + w[0], y + 5, y + 5.7, a.z - w[1], a.z + w[1], [.93, .93, .9]); l.cuad([a.x - w[0], y + 5, a.z - w[1]], [a.x + w[0], y + 5, a.z - w[1]], [a.x + w[0], y + 5, a.z + w[1]], [a.x - w[0], y + 5, a.z + w[1]], [0, 0, 1, 1], [.7, .7, .7]);
    for (const s of [-1, 1]) { const X = a.ejeX ? a.x : a.x + s * 7.1, Z = a.ejeX ? a.z + s * 7.1 : a.z; l.cubo(X - .25, X + .25, 4, y + 5, Z - .25, Z + .25, [.3, .4, .5]); }
    const tt = lienzo(512, 64, (g) => { g.fillStyle = ['#2d6fa8', '#1d7a43', '#b3262e'][a.p]; g.fillRect(0, 0, 512, 64); g.fillStyle = '#fff'; g.font = '800 40px sans-serif'; g.textAlign = 'center'; g.fillText(['ADUANA ARGENTINA', 'ALFÂNDEGA BRASIL', 'ADUANA PARAGUAY'][a.p], 256, 47, 490); }, false); const m = new T.Mesh(new T.PlaneGeometry(13, 1.4), new T.MeshStandardMaterial({ map: tt, emissiveMap: tt, emissive: 0xffffff, emissiveIntensity: .25, side: T.DoubleSide }));
    for (const s of [-1, 1]) { const k = m.clone(); k.position.set(a.x + (a.ejeX ? s * 3.1 : 0), y + 6, a.z + (a.ejeX ? 0 : s * 3.1)); k.rotation.y = a.ejeX ? s * Math.PI / 2 : s > 0 ? 0 : Math.PI; esc.add(k); } AMB.luces.push([a.x, y + 4.9, a.z]); }
  /* muelles */
  for (const p of PLAT) if (p.m) { const l = masa('madera', p.x0, p.z0); l.cubo(p.x0, p.x1, p.y - .25, p.y, p.z0, p.z1, [1, 1, 1], 3); for (const x of [p.x0 + .2, (p.x0 + p.x1) / 2, p.x1 - .2]) for (const z of [p.z0 + .2, (p.z0 + p.z1) / 2, p.z1 - .2]) l.cubo(x - .14, x + .14, -4, p.y + .5, z - .14, z + .14, [.6, .55, .5]); AMB.luces.push([p.m.base[0], 5.4, p.m.base[1]]); const [a, b] = p.m.base; l.cubo(a - .08, a + .08, 0, 5.5, b - .08, b + .08, [.6, .55, .5]); }
  /* hitos de las tres fronteras */
  for (const [x, z, a, b] of [[-26, 58, '#6fb7e4', '#f5f5f2'], [-28, -52, '#1e8a45', '#f0ce2c'], [-168, 0, '#c8323a', '#f2f2ef']]) { const l = masa('liso', x, z), y = terreno(x, z); l.cubo(x - 4, x + 4, y - 2, y + .4, z - 4, z + 4, [.7, .68, .64]); for (let k = 0; k < 6; k++) { const w = 1.15 - k * .13; l.cubo(x - w, x + w, y + .4 + k * 1.7, y + 2.1 + k * 1.7, z - w, z + w, col(k % 2 ? a : b)); } caja(x - 1.2, x + 1.2, z - 1.2, z + 1.2, y + 10, 0); }
  /* mirador de las cataratas */
  { const l = masa('madera', 372, 80), y = suelo(372, 80); l.cubo(376, 384, y - .4, y + .35, 66, 80, [1, 1, 1], 3); PLAT.push({ x0: 376, x1: 384, z0: 66, z1: 80, y: y + .35 }); }

  const luzF = (a, k = 1) => { const m = matPiso({ map: a[0], normalMap: a[2], emissiveMap: a[1], emissive: 0xffffff, emissiveIntensity: 0, vertexColors: true, ns: 1, pared: 1 }); AMB.nocturnos.push([m, k]); return m; };
  const MAT = {
    asfalto: matPiso({ map: TX.asfalto, normalMap: TX.asf_n, det: 5 }), cruce: matPiso({ map: TX.cruce, normalMap: TX.asf_n, det: 5 }), cordon: matPiso({ map: TX.cruce, normalMap: TX.asf_n, vertexColors: true, det: 1, brillo: 2.6 }), cebra: new T.MeshStandardMaterial({ map: TX.cebra, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, roughness: .9 }), vereda: matPiso({ map: TX.vereda, normalMap: TX.vereda_n, vertexColors: true, ns: .9 }), pasto: matPiso({ map: TX.pasto, normalMap: TX.pasto_n, vertexColors: true, ns: .8 }),
    liso: new T.MeshStandardMaterial({ map: TX.suelo, vertexColors: true, roughness: .85 }), casa: luzF(TX.casa), local: luzF(TX.local, 1.2), depto: luzF(TX.depto), torre: luzF(TX.torre), chapa: new T.MeshStandardMaterial({ map: TX.chapa, vertexColors: true, roughness: .55, metalness: .35 }), madera: new T.MeshStandardMaterial({ map: TX.madera, vertexColors: true, roughness: .9 }),
    carteles: new T.MeshStandardMaterial({ map: TX.carteles, emissiveMap: TX.carteles, emissive: 0xffffff, emissiveIntensity: .1, roughness: .6 })
  }; AMB.nocturnos.push([MAT.carteles, 1.1, .08]); MAT.pasto.polygonOffset = true; MAT.pasto.polygonOffsetFactor = -1;
  AMB.suelos = [MAT.cebra]; MAT.asfalto.polygonOffset = MAT.cruce.polygonOffset = true; MAT.asfalto.polygonOffsetFactor = -2; MAT.cruce.polygonOffsetFactor = -3; for (const k in M) for (const c in M[k]) { const m = new T.Mesh(M[k][c].geo(), MAT[k]); m.receiveShadow = true; m.castShadow = !['asfalto', 'cruce', 'cebra', 'vereda', 'cordon', 'pasto'].includes(k); m.matrixAutoUpdate = false; esc.add(m); m.geometry.computeBoundingSphere(); const b = m.geometry.boundingSphere; RECORTE.push([m, b.center.x, b.center.z, b.radius]); }

  /* agua */
  TX.olas.repeat.set(1, 1); const uv = (g, e) => { const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / e, p.getY(i) / e); return g; };
  const mA = new T.MeshStandardMaterial({ color: '#6d4630', roughness: .24, metalness: .05, normalMap: TX.olas, normalScale: new T.Vector2(.34, .34), envMapIntensity: .95 }); AMB.agua = mA;
  const a1 = new T.Mesh(uv(new T.PlaneGeometry(620, 1040), 19), mA); a1.rotation.x = -Math.PI / 2; a1.position.set(SALTO + .5 - 310, 0, 0); const a2 = new T.Mesh(uv(new T.PlaneGeometry(150, 170), 15), mA); a2.rotation.x = -Math.PI / 2; a2.position.set(SALTO + 75, ALTO, 0); a1.receiveShadow = true; esc.add(a1, a2);
  /* cataratas */
  const zc = IZ(SALTO); TX.caida.repeat.set(1, 1); const mC = new T.MeshStandardMaterial({ map: TX.caida, transparent: true, side: T.DoubleSide, roughness: .7, color: 0xf6f2ea, emissive: 0x5a5a56, emissiveIntensity: .5, depthWrite: false }); AMB.caida = mC;
  { const GC = [], roca = masaRoca(zc); esc.add(roca); let z = zc - 51; while (z < zc + 50) { const w = 7 + az() * 13, av = az() * 5, esc2 = az() < .45; for (let k = 0; k < 2; k++) { const cu = new T.PlaneGeometry(w, ALTO + .3, 10, 7), p = cu.attributes.position, u = cu.attributes.uv; for (let i = 0; i < p.count; i++) { const v = (p.getY(i) + (ALTO + .3) / 2) / (ALTO + .3); p.setZ(i, av + k * .7 + Math.max(0, 1 - v) ** 1.6 * 2.6 + (esc2 && v < .55 ? 2.2 : 0) + Math.sin(p.getX(i) * 1.3 + z) * .3); u.setXY(i, p.getX(i) / 14 + z * .13 + k * .4, u.getY(i)); } cu.computeVertexNormals(); cu.rotateY(-Math.PI / 2); cu.translate(SALTO - .8, ALTO / 2 + .1, z + w / 2); GC.push(cu); } z += w + 1.2 + az() * 3.2; } esc.add(new T.Mesh(T.mergeGeometries(GC), mC)); }
  const nb = MOVIL ? 70 : 140, bp = new Float32Array(nb * 3); for (let i = 0; i < nb; i++) bp.set([SALTO - 3 - az() * 20, az() * 13, zc - 50 + az() * 100], i * 3); const bg = new T.BufferGeometry; bg.setAttribute('position', new T.BufferAttribute(bp, 3)); AMB.bruma = new T.Points(bg, new T.PointsMaterial({ map: TX.brillo, size: 19, transparent: true, opacity: .16, depthWrite: false, color: 0xf4efe6 })); esc.add(AMB.bruma);

  /* vegetación en tandas para que el recorte por cámara sirva */
  const hoja = new T.MeshStandardMaterial({ map: TX.hojas, alphaTest: .45, side: T.DoubleSide, roughness: .9 }), palm = new T.MeshStandardMaterial({ map: TX.palma, alphaTest: .4, side: T.DoubleSide, roughness: .85 }), tronco = new T.MeshStandardMaterial({ color: '#6e5742', roughness: 1 });
  const carta = (w, h, x, y, z, rx, ry) => { const q = new T.PlaneGeometry(w, h), uv_ = q.attributes.uv; for (let i = 0; i < 4; i++) uv_.setX(i, .11 + uv_.getX(i) * .89); q.rotateX(rx); q.rotateY(ry); q.translate(x, y, z); const n = q.attributes.normal, p = q.attributes.position; for (let i = 0; i < 4; i++) { const v = new V3(p.getX(i), p.getY(i) - 3, p.getZ(i)).normalize(); n.setXYZ(i, v.x, Math.abs(v.y) * .7 + .4, v.z); } return q; };
  const copa = n => { const l = []; for (let i = 0; i < n; i++) { const a = i * 2.4, r = 1.7 * Math.sqrt(i / n), y = 4.6 + 2.5 * (1 - i / n) + az() * .6; l.push(carta(3.9, 3.3, Math.cos(a) * r, y, Math.sin(a) * r, (az() - .5) * 1.1, a)); } return T.mergeGeometries(l); };
  const GA = copa(MOVIL ? 9 : 14), GT = new T.CylinderGeometry(.13, .27, 5.2, 6).translate(0, 2.6, 0), GM = T.mergeGeometries([carta(2.6, 2, 0, .7, 0, 0, 0), carta(2.6, 2, 0, .7, 0, 0, 1.05), carta(2.6, 2, 0, .7, 0, 0, 2.1)]);
  const GP = T.mergeGeometries([...Array(11)].map((_, i) => { const q = new T.PlaneGeometry(3.6, 1.5, 4, 1), uv_ = q.attributes.uv; for (let i = 0; i < uv_.count; i++) uv_.setX(i, .06 + uv_.getX(i) * .94); q.rotateX(-Math.PI / 2); q.translate(1.8, 0, 0); const p = q.attributes.position; for (let k = 0; k < p.count; k++) { const x = p.getX(k); p.setY(k, .55 * x - .27 * x * x + (i % 2) * .15 * x); } q.computeVertexNormals(); q.rotateY(i / 11 * 6.283); q.translate(0, 7.4, 0); return q; })), GPT = new T.CylinderGeometry(.14, .22, 7.4, 6).translate(0, 3.7, 0);
  const enParche = (g, u, v) => { g = g.toNonIndexed(); const q = g.attributes.uv; for (let i = 0; i < q.count; i++) q.setXY(i, u, v); return g; }, junta = (a, b) => T.mergeGeometries([a.index ? a.toNonIndexed() : a, b]), GAT = junta(GA, enParche(GT, .04, .96)), GPP = junta(GP, enParche(GPT, .02, .94));
  const tandas = {}, plantar = (t, x, z, e, y = suelo(x, z) - .1) => (tandas[t + Math.floor(x / 210) + ',' + Math.floor(z / 210)] ??= []).push([t, x, y, z, e, az() * 6.28]);
  let n = MOVIL ? 1150 : 2600, v = 0; while (n && v++ < 60000) { const x = mez(-556, 520, az()), z = mez(-494, 494, az()), l = lejosCiudad(x, z), d = orilla(x, z); if (d < 5 || (x > -30 && x < 32 && z > -480 && z < -292) || (l < 6 && (az() < .5 || ARISTAS.some(e => aTramo(e, x, z) < 13) || tapado(x, 7, z) || tapado(x + 3, 7, z) || tapado(x - 3, 7, z) || tapado(x, 7, z + 3) || tapado(x, 7, z - 3) || CIUDAD.some(c => Math.hypot(x - c.plaza.x, z - c.plaza.z) < 24))) || ARISTAS.some(e => aTramo(e, x, z) < 11) || (l < 40 && az() < .55) || Math.hypot(x + 26, z) < 0) continue; if (PLAT.some(p => x > p.x0 - 5 && x < p.x1 + 5 && z > p.z0 - 5 && z < p.z1 + 5) || [[-26, 58], [-28, -52], [-168, 0]].some(([a, b]) => Math.hypot(x - a, z - b) < 13)) continue; const e = 1 + az() * .9; az() < .16 ? plantar('p', x, z, e) : plantar('a', x, z, e); caja(x - .3, x + .3, z - .3, z + .3, 30, 0); n--; }
  n = MOVIL ? 500 : 1300; while (n && v++ < 90000) { const x = mez(-556, 440, az()), z = mez(-494, 494, az()), d = orilla(x, z); if (d < 1.5 || (x > -30 && x < 32 && z > -480 && z < -292) || ARISTAS.some(e => aTramo(e, x, z) < 10) || tapado(x, 7, z) || (d > 40 && az() < .5)) continue; plantar('m', x, z, .8 + az() * 1.1); n--; }
  for (const [x, z, p] of arbolCalle) plantar(p === 1 || az() < .3 ? 'p' : 'a', x, z, p === 1 ? .9 : .75, 6.1);
  const o = new T.Object3D, cc = new T.Color; for (const k in tandas) { const L = tandas[k], t = L[0][0]; for (const [geo, mat, tinte] of t === 'a' ? [[GAT, hoja, 1]] : t === 'p' ? [[GPP, palm, 1]] : [[GM, hoja, 1]]) { const m = new T.InstancedMesh(geo, mat, L.length); L.forEach(([, x, y, z, e, a], i) => { o.position.set(x, y, z); o.rotation.set(0, a, 0); o.scale.setScalar(e); o.updateMatrix(); m.setMatrixAt(i, o.matrix); if (tinte) m.setColorAt(i, cc.setHSL(.2 + Math.sin(a * 3) * .05, .22, .66 + Math.sin(a * 7) * .14)); }); m.castShadow = t !== 'm' && !MOVIL; m.receiveShadow = true; m.computeBoundingSphere(); esc.add(m); const b = m.boundingSphere; RECORTE.push([m, b.center.x, b.center.z, b.radius]); } }

  /* halo de los faroles: puntos y charcos de luz (sin luces reales, para que ande en el celular) */
  const lg = new T.BufferGeometry; lg.setAttribute('position', new T.Float32BufferAttribute(AMB.luces.flat(), 3)); AMB.halos = new T.Points(lg, new T.PointsMaterial({ map: TX.brillo, size: 5, transparent: true, depthWrite: false, blending: T.AdditiveBlending, color: 0xffc27a, opacity: 0 })); esc.add(AMB.halos);
  const ch = new Masa; for (const [x, , z] of AMB.luces) { const y = suelo(x, z) + .22; ch.cuad([x - 8, y, z + 8], [x + 8, y, z + 8], [x + 8, y, z - 8], [x - 8, y, z - 8], [0, 0, 1, 1]); } AMB.charcos = new T.Mesh(ch.geo(), new T.MeshBasicMaterial({ map: TX.brillo, transparent: true, depthWrite: false, blending: T.AdditiveBlending, color: 0xffa95a, opacity: 0, polygonOffset: true, polygonOffsetFactor: -4 })); esc.add(AMB.charcos);
}
/* pared de basalto detrás del agua */
function masaRoca(zc) { const g = new T.PlaneGeometry(112, ALTO + 5, 70, 12), p = g.attributes.position, c = []; for (let i = 0; i < p.count; i++) { const n = az(); p.setZ(i, n * 1.6 - .4 + (p.getY(i) < -1 ? 1.4 : 0)); const v = .05 + n * .09; c.push(v * 1.15, v, v * .8); } g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); const m = new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: .8, flatShading: true })); m.rotation.y = -Math.PI / 2; m.position.set(SALTO + .2, ALTO / 2 - 2.6, zc); return m; }
const SALA = { x: 462, z: -462, y: 60, w: 13, d: 9 }; PLAT.push({ x0: SALA.x - 14, x1: SALA.x + 14, z0: SALA.z - 10, z1: SALA.z + 10, y: SALA.y });
/* lugares fijos, siempre sobre la vereda de una calle con nombre */
const SITIO = { dep: [enTramo('a9', 'a10', .5, 7.8), enTramo('x1', 'x2', .5, 7.8), enTramo('q2', 'q4', .5, -7.8)], chola: enTramo('a2', 'a1', .5, 7.8), cueva: enTramo('q4', 'q5', .5, -7.8), hotel: enTramo('a14', 'a12', .5, -8), aero: { x: 14.5, z: -404, r: Math.PI / 2 }, nafta: [enTramo('n1', 'n2', .5, 12), enTramo('c3', 'c4', .5, 11), enTramo('t0', 'p0', .5, 12)], shop: enTramo('p4', 'p5', .55, -8), banco: [enTramo('a5', 'a6', .3, 7.8), enTramo('s1', 's2', .5, 7.8), enTramo('q5', 'q7', .5, -7.8)], oficina: enTramo('a8', 'a14', .5, 7.8), federal: enTramo('a16', 'a6', .5, -7.8), polPY: enTramo('p2', 'p4', .5, 7.8), polBR: enTramo('u2', 'u3', .5, 7.8), terminal: enTramo('a11', 'a13', .45, -7.8), ropa: enTramo('g1', 's1', .5, 7.8), autos: enTramo('g4', 'g5', .5, -7.8), tallerAR: enTramo('a12', 'a13', .5, 7.8), tallerPY: enTramo('k2', 'k4', .5, 7.8), tallerBR: enTramo('s3', 's4', .5, 7.8), comisaria: enTramo('a3', 'a4', .5, 7.8), casa: enTramo('u1', 'g1', .5, 7.8), rio: { x: -36, z: 143, r: 0 }, frontera: { x: 149, z: 71, r: 0 }, hosp: [enTramo('a16', 'a6', .5, 7.8), enTramo('x2', 'x3', .5, 7.8), enTramo('q5', 'q7', .5, 7.8)] };
const ADUANAS = [{ x: 160, z: 64, p: 0, ejeX: false }, { x: 160, z: -48, p: 1, ejeX: false }, { x: -52, z: -200, p: 1, ejeX: true }, { x: -170, z: -200, p: 2, ejeX: true }];

/* ---------- cielo, sol y hora ---------- */
function construirCielo(esc, ren) {
  const u = { arriba: { value: new T.Color }, abajo: { value: new T.Color }, sol: { value: new V3(0, 1, 0) }, csol: { value: new T.Color }, noche: { value: 0 } };
  const cielo = new T.Mesh(new T.SphereGeometry(900, 32, 16), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: u, vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 d;uniform vec3 arriba,abajo,sol,csol;uniform float noche;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float r(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(abajo,arriba,pow(y,.55));float s=max(dot(v,sol),0.);c+=csol*(pow(s,350.)*3.+pow(s,9.)*.35);
if(v.y>.02){vec2 p=v.xz/(v.y+.12)*1.6;float n=r(p)*.5+r(p*2.1)*.28+r(p*4.7)*.15+r(p*9.)*.07;float k=smoothstep(.5,.78,n)*smoothstep(.02,.2,v.y);c=mix(c,mix(abajo*1.12+csol*.18,vec3(.03,.035,.05),noche),k*.75);vec2 e=floor(v.xz/(v.y+.3)*170.);c+=noche*(1.-k)*step(.9965,h(e))*h(e+3.);}
gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })); cielo.frustumCulled = false; esc.add(cielo);
  const sol = new T.DirectionalLight(0xffffff, 3); sol.castShadow = true; const sm = sol.shadow; sm.mapSize.setScalar(MOVIL ? 1024 : 2048); const L = MOVIL ? 38 : 60; Object.assign(sm.camera, { left: -L, right: L, top: L, bottom: -L, near: 10, far: 260 }); sm.bias = -.0006; sm.normalBias = .05; esc.add(sol, sol.target);
  const hemi = new T.HemisphereLight(0xffffff, 0x8a5a40, 1); esc.add(hemi); esc.fog = new T.Fog(0xffffff, 60, MOVIL ? 290 : 470);
  const pm = new T.PMREMGenerator(ren), envs = {}; const mini = new T.Scene, piso_ = new T.Mesh(new T.CircleGeometry(700, 24).rotateX(-Math.PI / 2).translate(0, -2, 0), new T.MeshBasicMaterial({ color: '#4a4642', fog: false })), MA = new T.MeshBasicMaterial({ vertexColors: true, fog: false }), casas_ = new T.Mesh(T.mergeGeometries(Array.from({ length: 40 }, (_, i) => { const a = i / 40 * 6.2832, h = 3 + (i * 7919 % 11); return pinta(new T.BoxGeometry(6.5, h, 6).translate(0, h / 2 - 2, 38).rotateY(a), ['#b9ab96', '#cfc6b6', '#8d8577', '#5d6a48', '#a58d78'][i * 31 % 5]); })), MA); mini.add(piso_, casas_);
  const K = [ /* hora, arriba, abajo, color sol, fuerza sol, fuerza ambiente */
    [0, '#070b16', '#141b2b', '#8aa2d6', 1.2, 2.3], [5.2, '#0d1426', '#2b2a3c', '#8aa2d6', 1.1, 2.1], [6.4, '#4b6a94', '#f0a773', '#ffb27a', 1.6, .8], [8, '#4f8fcb', '#d9e2e0', '#fff0d8', 3, 1.15], [13, '#3d84c9', '#cfe0e6', '#fff6e8', 3.5, 1.3], [17.4, '#4a7fb5', '#f2d3a4', '#ffd9a0', 3, 1.1], [19, '#3c4a78', '#f0794a', '#ff9354', 1.7, .8], [20.2, '#111830', '#3f3047', '#8aa2d6', 1.1, 2.1], [24, '#070b16', '#141b2b', '#8aa2d6', 1.2, 2.3]];
  const A = new T.Color, B = new T.Color; let ult = -1;
  let cr = 0;
  let fcx = 1e9, fcz = 0; return (hora, foco) => { if (!(cr++ % 12) || Math.abs(foco.x - fcx) + Math.abs(foco.z - fcz) > 25) { fcx = foco.x; fcz = foco.z; const f = esc.fog.far; for (const [m, x, z, r] of RECORTE) m.visible = Math.hypot(x - foco.x, z - foco.z) < r + f + 15; }
    let i = 0; while (K[i + 1][0] <= hora && i < K.length - 2) i++; const a = K[i], b = K[i + 1], t = lim((hora - a[0]) / (b[0] - a[0]), 0, 1), c = (k, o) => o.copy(A.set(a[k])).lerp(B.set(b[k]), t);
    c(1, u.arriba.value); c(2, u.abajo.value); c(3, u.csol.value); sol.color.copy(u.csol.value); sol.intensity = mez(a[4], b[4], t); hemi.intensity = mez(a[5], b[5], t); hemi.color.copy(u.arriba.value).lerp(B.set('#fff'), .45);
    const ll = AMB.lluvia || 0; if (ll) { B.set('#7d868c').multiplyScalar(lim(u.abajo.value.r + u.abajo.value.g + u.abajo.value.b, .06, 1.4) / 1.4); u.abajo.value.lerp(B, ll * .85); u.arriba.value.lerp(B, ll * .8); u.csol.value.multiplyScalar(1 - ll * .9); sol.intensity *= 1 - ll * .8; } esc.fog.near = mez(60, 15, ll); esc.fog.far = (MOVIL ? 290 : 470) * (1 - ll * .35); MOJADO.value = ll; for (const m of AMB.suelos) m.roughness = mez(.93, .28, ll);
    const noche = AMB.noche = 1 - suave(5.4, 7, hora) + suave(18.4, 20, hora); u.noche.value = noche; esc.fog.color.copy(u.abajo.value);
    const dia = hora > 5.8 && hora < 19.5, an = dia ? (hora - 5.8) / 13.7 * Math.PI : ((hora + 4.5) % 24) / 10.3 * Math.PI; u.sol.value.set(Math.cos(an) * .8, Math.max(.12, Math.sin(an)), .45).normalize(); if (!dia) u.csol.value.multiplyScalar(.35);
    const g = 4, fx = Math.round(foco.x / g) * g, fz = Math.round(foco.z / g) * g; sol.target.position.set(fx, foco.y, fz); sol.position.copy(sol.target.position).addScaledVector(u.sol.value, 130); cielo.position.set(foco.x, 0, foco.z);
    for (const [m, k, min = 0] of AMB.nocturnos) m.emissiveIntensity = min + noche * k; AMB.halos.material.opacity = noche * .9; AMB.charcos.material.opacity = noche * .6; AMB.halos.visible = AMB.charcos.visible = noche > .02;
    AMB.bruma.material.opacity = mez(.17, .05, noche); AMB.caida.emissiveIntensity = mez(.5, .12, noche);
    const q = Math.floor(hora / 1.5) + (ll > .5 ? 100 : 0); if (q !== ult) { ult = q; if (!envs[q]) { mini.add(cielo); cielo.position.set(0, 0, 0); { const l = lim((sol.intensity * 2 + hemi.intensity) / 8, .1, .9) * (dia ? 1 : .16); piso_.material.color.set('#8a8279').multiplyScalar(l); MA.color.setScalar(l * 1.1); } envs[q] = pm.fromScene(mini, 0, 1, 1000).texture; esc.add(cielo); cielo.position.set(foco.x, 0, foco.z); } esc.environment = envs[q]; esc.environmentIntensity = .55; }
    return noche;
  };
}
