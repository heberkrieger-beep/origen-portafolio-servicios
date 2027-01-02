/* TRIPLE FRONTERA · modelos: los autos de Fierros en la calle, las concesionarias y las mafias. Los datos están en flota.js */
'use strict';
/* clave: nombre, velocidad, aceleración, peso, agarre, baúl, países donde se ve (0, 1, 2; repetido = más común) */
const MODELOS = {
  perrito: ['Perrito', 27, 6, .8, 13, 4, [0, 0, 2]], cuis: ['Cuis', 31, 7, .95, 13.5, 7, [0, 0, 1, 2, 2]], coati: ['Coatí', 35, 8.2, 1.05, 14.5, 8, [0, 0, 1, 1, 2]], golazo: ['Golazo', 38, 9.4, 1.05, 15, 8, [0, 1, 1, 1, 2]], tatu: ['Tatú', 39, 9.2, 1.1, 15, 8, [0, 1, 1, 2]],
  rural: ['Rural', 34, 7.4, 1.5, 13, 18, [0, 0, 2]], yacare: ['Yacaré', 37, 8.2, 1.4, 13.5, 10, [0, 0, 1, 2]], zorro: ['Zorro', 41, 9.6, 1.25, 15, 9, [1, 1, 2]], halcon: ['Halcón', 43, 10.2, 1.55, 13.5, 10, [0]], torazo: ['Torazo', 44, 10.6, 1.5, 13.5, 9, [0, 1]],
  escolta: ['Escolta', 39, 10, 1, 15.5, 8, [0]], sierrita: ['Sierrita', 44, 10.8, 1.3, 15.5, 9, [1, 2]], kombina: ['Kombina', 27, 5.4, 1.7, 11, 34, [1, 1, 1, 0]], chata: ['Chata', 35, 8.2, 1.9, 12, 30, [0, 2, 2, 1]], defensor: ['Defensor', 34, 8.4, 2.2, 13, 20, [0, 2]],
  evoluta: ['Evoluta', 55, 15, 1.4, 19, 9, []], toro: ['Toro', 57, 15.5, 1.75, 16.5, 9, []], surubi: ['Surubí GT', 60, 16.5, 1.55, 18, 7, []], colibri: ['Colibrí', 62, 17.5, 1.3, 19.5, 4, []], tucan: ['Tucán', 69, 21, 1.3, 21, 3, []]
};
const enPais = p => enPais[p] ??= Object.entries(MODELOS).flatMap(([k, m]) => m[6].filter(q => q === p).map(() => 'f_' + k)), FINOS = ['f_evoluta', 'f_toro', 'f_surubi', 'f_colibri'];
for (const k in MODELOS) { const [n, v, ac, ma, ag, ba] = MODELOS[k], F = FLOTA[k], q = 'f_' + k; MOD[q] = { n, v, ac, L: +(Math.max(F.z1, -F.z0) * 2 - .1).toFixed(2), W: F.W, ej: F.ej, rr: F.rr, via: F.via, fl: k, c: [], t: [] }; MASA[q] = ma; AGARRE[q] = ag; BAUL[q] = ba; CHAPA[q] = { top: [[F.z1, .5], [F.ej, .8], [-F.ej, .85], [F.z0, .8]], pt: [0, 0] }; }

/* la geometría se arma recién la primera vez que aparece ese auto; i: 0 de cerca, 1 de lejos */
let flotaB = null; const GEO_F = {};
function geoFlota(k, i) {
  const id = k + i; if (GEO_F[id]) return GEO_F[id]; flotaB ??= Uint8Array.from(atob(FLOTA_B), c => c.charCodeAt(0)).buffer; const [n, ni, p, no, c, x] = FLOTA[k].e[i], g = new T.BufferGeometry;
  g.setAttribute('position', new T.BufferAttribute(Float32Array.from(new Int16Array(flotaB, p, n * 3), v => v / 8000), 3)); g.setAttribute('normal', new T.BufferAttribute(new Int8Array(flotaB, no, n * 3).slice(), 3, true)); g.setAttribute('color', new T.BufferAttribute(new Uint8Array(flotaB, c, n * 4).slice(), 4, true)); g.setIndex(new T.BufferAttribute(new Uint16Array(flotaB, x, ni).slice(), 1)); g.computeBoundingSphere(); return GEO_F[id] = g;
}
/* un solo material por auto: el color de cada punto dice si es pintura (lleva el color elegido), vidrio, cromado, luz o plástico */
function matFlota(color) {
  const M = MOVIL ? T.MeshStandardMaterial : T.MeshPhysicalMaterial, m = new M({ color, vertexColors: true, roughness: .3, metalness: .3, envMapIntensity: 1.4 }); if (!MOVIL) { m.clearcoat = .8; m.clearcoatRoughness = .06; }
  m.onBeforeCompile = s => { s.uniforms.luzA = LUZ_AUTO; s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform float luzA;\nvoid main() {\nfloat cd = vColor.a * 255., kP = step(224., cd), kL = step(160., cd) * (1. - kP), kC = step(96., cd) * (1. - step(160., cd)), kV = step(32., cd) * (1. - step(96., cd));').replace('#include <color_fragment>', 'vec3 cv = vColor.rgb * vColor.rgb; diffuseColor.rgb = mix(cv, cv * diffuseColor.rgb, kP);')
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = kP * .3 + kV * .05 + kC * .24 + kL * .2 + (1. - kP - kV - kC - kL) * .7;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = kP * .28 + kC * .8;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += cv * kL * (.12 + luzA);')
    .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularColor = mix(material.specularColor, vec3(.13, .15, .17), kV);' + (MOVIL ? '' : 'material.clearcoat *= max(kP, kV);')); }; m.customProgramCacheKey = () => 'flota'; m.userData.auto = 1; return m;
}
{ const p0 = piezas; piezas = function (k) { return CACHE[k] ?? (MOD[k].fl ? CACHE[k] = { todo: geoFlota(MOD[k].fl, 0) } : p0(k)); }; const m0 = matAuto; matAuto = function (k, c) { return MOD[k].fl ? matFlota(c) : m0(k, c); }; }
/* de lejos se dibuja la versión simple, salvo que esté abollado */
const detalle = (v, d) => { if (!v.m.fl || v.geoA) return; const i = d > (MOVIL ? 26 : 60) ? 1 : 0; if (v.det !== i) { v.det = i; v.caja.children[0].geometry = geoFlota(v.m.fl, i); } };

VENTA[0].push(['f_perrito', 480, 'El primero de todos. Chiquito y rendidor'], ['f_cuis', 620, 'Viejito, pero no te deja a pata'], ['f_coati', 850, 'El de todos los días'], ['f_golazo', 1150, 'Liviano y picante'], ['f_yacare', 1050, 'Sedán clásico, cómodo'], ['f_rural', 1400, 'Con madera y todo. Entra de todo atrás'], ['f_escolta', 1900, 'Coupé de los de antes'], ['f_chata', 1800, 'Carga 30 y no se queja'], ['f_kombina', 2200, 'Lleva 34 de carga y el mate adelante']);
VENTA[1].push(['f_tatu', 1700, 'Hatch moderno'], ['f_zorro', 2600, 'Bajito y estirado'], ['f_sierrita', 3600, 'Familiar con ganas de correr'], ['f_halcon', 4300, 'El clásico de las rutas argentinas'], ['f_torazo', 4700, 'Musculoso y con ronquido'], ['f_defensor', 5600, 'Todo terreno de verdad'], ['f_evoluta', 13500, 'De rally, pegado al piso']);
