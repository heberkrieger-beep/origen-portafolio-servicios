/* TRES ORILLAS · actores: personas con esqueleto, autos, motos y botes */
'use strict';
const HU = GENTE.huesos, B = n => HU.indexOf('Bip01' + (n ? '_' + n : ''));
const bin = (s, C) => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return new C(a.buffer); };
const TIPOS = [], CLIPS = {}, PERSONAS = new Set;
/* piel y tela: el relieve trae arrugas y poros; el canal azul dice cuánto brilla. corte = desde qué u de la textura es cabeza */
function matGente(map, nm, corte = .5) {
  const m = new T.MeshStandardMaterial({ map, normalMap: nm, roughness: 1, alphaTest: .4, envMapIntensity: .8 }); m.normalScale.set(1.15, 1.15); m.userData.corte = corte;
  m.onBeforeCompile = s => { s.uniforms.corte = { value: corte }; s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform float corte;\nvoid main() {\nfloat brilla = texture2D(normalMap, vNormalMapUv).b, esPiel = step(corte, vMapUv.x);')
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(mix(.95, .66, esPiel) - brilla * .5, .22, 1.);')
    .replace('#include <normal_fragment_maps>', T.ShaderChunk.normal_fragment_maps.replace('texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;', 'texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0; mapN.z = sqrt(max(.05, 1. - dot(mapN.xy, mapN.xy)));'))
    /* la luz que atraviesa la piel: sombras más rojas, no grises; y pelusa de la tela a contraluz */
    .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nfloat borde = pow(1. - saturate(dot(normal, normalize(vViewPosition))), 3.); reflectedLight.indirectDiffuse *= mix(vec3(1.), vec3(1.22, 1.0, .92), esPiel); reflectedLight.indirectDiffuse += diffuseColor.rgb * borde * mix(.22, .1, esPiel);'); };
  m.customProgramCacheKey = () => 'gente'; return m;
}
const achicar = im => { if (!MOVIL) return im; const c = document.createElement('canvas'); c.width = im.width / 2; c.height = im.height / 2; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); return c; };
const texDe = (im, color) => { const t = new T.Texture(im); if (color) t.colorSpace = T.SRGBColorSpace; t.anisotropy = MOVIL ? 2 : 8; t.needsUpdate = true; return t; };
async function cargarGente(prog) {
  for (const [i, g] of GENTE.gente.entries()) {
    const o = g.base !== undefined ? GENTE.gente[g.base] : g, t = { n: g.n, mujer: o.mujer, bind: o.bind };
    if (g.base !== undefined) { t.geo = TIPOS[g.base].geo; t.geoL = TIPOS[g.base].geoL; } else {
      const q = bin(g.p, Int16Array), p = new Float32Array(q.length); for (let k = 0; k < q.length; k++) p[k] = q[k] / 1e4;
      const G = t.geo = new T.BufferGeometry; G.setAttribute('position', new T.BufferAttribute(p, 3)); G.setAttribute('normal', new T.BufferAttribute(bin(g.nr, Int8Array), 3, true)); G.setAttribute('uv', new T.BufferAttribute(bin(g.u, Uint16Array), 2, true));
      G.setAttribute('skinIndex', new T.BufferAttribute(bin(g.si, Uint8Array), 4)); G.setAttribute('skinWeight', new T.BufferAttribute(bin(g.sw, Uint8Array), 4, true)); G.setIndex(new T.BufferAttribute(bin(g.i, Uint16Array), 1)); if (g.j) { const l = t.geoL = new T.BufferGeometry; for (const k in G.attributes) l.setAttribute(k, G.attributes[k]); l.setIndex(new T.BufferAttribute(bin(g.j, Uint16Array), 1)); g.j = 0; } g.p = g.nr = g.u = g.si = g.sw = g.i = 0;
    }
    const lee = async s => { const im = new Image; im.src = 'data:image/webp;base64,' + s; await im.decode(); return achicar(im); }; t.img = await lee(g.t); g.t = 0; if (g.m) { t.rel = await lee(g.m); t.nm = texDe(t.rel); g.m = 0; } else { t.rel = TIPOS[g.base].rel; t.nm = TIPOS[g.base].nm; } t.mat = matGente(texDe(t.img, true), t.nm); TIPOS.push(t); prog((i + 1) / GENTE.gente.length); await new Promise(r => setTimeout(r));
  }
  for (const k in GENTE.clips) {
    const c = GENTE.clips[k], q = bin(c.q, Int16Array), n = HU.length, ts = Float32Array.from({ length: c.f }, (_, i) => c.d * i / (c.f - 1)), tr = [new T.VectorKeyframeTrack(HU[0] + '.position', ts, c.r)];
    HU.forEach((h, i) => { const v = new Float32Array(c.f * 4); for (let f = 0; f < c.f; f++) for (let z = 0; z < 4; z++) v[f * 4 + z] = q[(f * n + i) * 4 + z] / 32767; tr.push(new T.QuaternionKeyframeTrack(h + '.quaternion', ts, v)); });
    CLIPS[k] = new T.AnimationClip(k, c.d, tr); CLIPS[k].vel = c.vel;
  }
  dedos();
}
const _q = new T.Quaternion, _q2 = new T.Quaternion, _a = new V3, _b = new V3, _c = new V3;
class Persona {
  constructor(esc, tipo, x, z, o = {}) {
    const t = TIPOS[tipo]; this.tipo = tipo; this.esc = esc; this.g = new T.Group; const hs = t.bind.map((b, i) => { const h = new T.Bone; h.name = HU[i]; h.position.fromArray(b); h.quaternion.fromArray(b, 3); return h; });
    hs.forEach((h, i) => GENTE.padres[i] < 0 ? this.g.add(h) : hs[GENTE.padres[i]].add(h)); this.h = hs; this.mx = new T.AnimationMixer(this.g); this.piel(t); this.p = this.g.position; this.p.set(x, suelo(x, z), z); this.r = o.r ?? R(0, 6.28); this.vy = 0; this.hp = o.hp ?? 100; this.vel = 0; this.caido = 0; Object.assign(this, o); this.anim('quieto'); this.mx.update(R(0, 3)); esc.add(this.g); PERSONAS.add(this);
  }
  anim(n, f = .22, ts = 1) { if (this.t.mujer) n = { quieto: 'quietaF', caminar: 'caminarF' }[n] || n; const a = this.ac[n] ??= this.mx.clipAction(CLIPS[n]); a.timeScale = ts; if (this.act === a) return; a.reset().play(); if (this.act) a.crossFadeFrom(this.act, f, false); this.act = a; }
  /* pone el cuerpo (y los accesorios) en la pose de base, para que queden pegados a los huesos */
  piel(t, acc = {}) {
    const p = this.g.position.clone(), r = this.g.rotation.clone(), pa = this.g.parent; if (pa) pa.remove(this.g); this.g.position.set(0, 0, 0); this.g.rotation.set(0, 0, 0); this.t = t; this.h.forEach((h, i) => { h.position.fromArray(t.bind[i]); h.quaternion.fromArray(t.bind[i], 3); }); this.g.updateMatrixWorld(true);
    if (this.m) { this.g.remove(this.m); this.m.skeleton.dispose(); } const m = this.m = new T.SkinnedMesh(t.geo, t.mat); m.castShadow = true; m.boundingSphere = new T.Sphere(new V3(0, 1, 0), 1.7); this.g.add(m); m.bind(new T.Skeleton(this.h), new T.Matrix4);
    for (const x of this.acc || []) x.removeFromParent(); this.acc = []; const P = t.geo.attributes.position; let top = 0; for (let i = 0; i < P.count; i++) top = Math.max(top, P.getY(i)); const ojo = top - .142, cab = this.h[B('Head')], pon = (g, mat, hueso) => { const q = new T.Mesh(g, mat); q.castShadow = true; this.g.add(q); q.updateMatrixWorld(true); hueso.attach(q); this.acc.push(q); };
    const franja = (y0, y1) => { let z0 = 9, z1 = -9, x = 0; for (let i = 0; i < P.count; i++) { const y = P.getY(i), X = Math.abs(P.getX(i)); if (y > y0 && y < y1 && X < .13) { z0 = Math.min(z0, P.getZ(i)); z1 = Math.max(z1, P.getZ(i)); x = Math.max(x, X); } } return { z0, z1, x }; };
    if (acc.lentes) { const f = franja(ojo - .02, ojo + .02), z = f.z1 - .008; pon(T.mergeGeometries([new T.CylinderGeometry(.028, .028, .008, 16).rotateX(Math.PI / 2).scale(1, .82, 1).translate(-.033, ojo, z), new T.CylinderGeometry(.028, .028, .008, 16).rotateX(Math.PI / 2).scale(1, .82, 1).translate(.033, ojo, z), new T.BoxGeometry(.03, .006, .008).translate(0, ojo + .01, z), new T.BoxGeometry(.005, .008, .1).translate(-f.x - .001, ojo + .01, z - .05), new T.BoxGeometry(.005, .008, .1).translate(f.x + .001, ojo + .01, z - .05)]), MATV.vidrio, cab); }
    if (acc.gorra) { const f = franja(top - .09, top - .05), cz = (f.z0 + f.z1) / 2, rx = f.x + .017, rz = (f.z1 - f.z0) / 2 + .02; pon(T.mergeGeometries([new T.SphereGeometry(1, 18, 8, 0, 6.2832, 0, Math.PI / 2).scale(rx, .112, rz).translate(0, top - .092, cz), new T.CylinderGeometry(rx * .95, rx * .95, .008, 18, 1, false, -Math.PI / 2, Math.PI).scale(.92, 1, .95).rotateX(.2).translate(0, top - .1, cz + rz * .72)]), new T.MeshStandardMaterial({ color: acc.gorra, roughness: .85, side: T.DoubleSide }), cab); }
    if (acc.cadena) { const y = this.h[B('Neck')].getWorldPosition(new V3).y - .045, f = franja(y - .02, y + .02); pon(new T.TorusGeometry(.082, .0065, 6, 26).scale(1, 1.35, 1).rotateX(-1.12).translate(0, y - .03, (f.z0 + f.z1) / 2 + .025), new T.MeshStandardMaterial({ color: '#e0b43a', metalness: .95, roughness: .25 }), this.h[B('Spine2')]); }
    this.g.position.copy(p); this.g.rotation.copy(r); if (pa) pa.add(this.g); this.act = null; this.mx.stopAllAction(); this.ac = {};
  }
  /* estira un hueso hacia una dirección del mundo (apuntar, remar, pegar) */
  hacia(i, dir, k = 1) { const h = this.h[i]; h.updateWorldMatrix(true, false); h.getWorldQuaternion(_q); _a.set(1, 0, 0).applyQuaternion(_q); _q2.setFromUnitVectors(_a, _b.copy(dir).normalize()); _q2.multiply(_q); h.parent.getWorldQuaternion(_q).invert(); _q.multiply(_q2); h.quaternion.slerp(_q, k); }
  paso(dt, lejos) {
    this.g.rotation.y = this.r;
    if (this.caido) { this.caido += dt; const k = Math.min(1, this.caido * 2.6); this.g.rotation.set(-1.5 * k * k, this.r, 0, 'YXZ'); this.g.position.y = suelo(this.p.x, this.p.z, this.p.y + 1) + .12 * k; if (this.caido < 1) this.mx.update(dt * (1 - k)); return; }
    this.g.rotation.x = this.nada ? 1.15 : this.agacha && this.vel > .3 ? .16 : 0; if (lejos) return; this.mx.update(dt);
    if (this.golpe > 0) { this.golpe -= dt; const k = Math.sin(Math.min(1, this.golpe / .32) * Math.PI); _c.set(Math.sin(this.r), .05, Math.cos(this.r)); this.hacia(B('R_UpperArm'), _c, k); this.hacia(B('R_Forearm'), _c, k); }
    if (this.apunta) { _c.set(Math.sin(this.r) * 1 - Math.cos(this.r) * .12, .06, Math.cos(this.r) + Math.sin(this.r) * .12); this.hacia(B('R_UpperArm'), _c); this.hacia(B('R_Forearm'), _c); this.hacia(B('L_UpperArm'), _c.set(Math.sin(this.r) - Math.cos(this.r) * .45, -.1, Math.cos(this.r) + Math.sin(this.r) * .45)); }
    if (this.rema !== undefined) { const s = Math.sin(this.rema), f = Math.cos(this.rema), S = Math.sin(this.r), C = Math.cos(this.r); for (const [l, k] of [['R', -1], ['L', 1]]) { _c.set(S * (.8 + f * .5) + C * .25 * k, -.55 + s * .3, C * (.8 + f * .5) - S * .25 * k); this.hacia(B(l + '_UpperArm'), _c); this.hacia(B(l + '_Forearm'), _c.setY(_c.y + .25)); } }
    if (this.rema !== undefined || this.remo) { const o = this.remo ??= this.g.add(new T.Mesh(T.mergeGeometries([new T.CylinderGeometry(.018, .018, 1.5, 6), new T.BoxGeometry(.17, .5, .025).translate(0, -.9, 0)]), MATV.madera)).children.at(-1); o.visible = this.rema !== undefined; if (o.visible) { o.position.set(-.36, .85 + Math.sin(this.rema) * .1, .5 + Math.cos(this.rema) * .22); o.rotation.set(-.35 - Math.cos(this.rema) * .5, 0, -.38); } }
    if (this.maneja) { const S = Math.sin(this.r), C = Math.cos(this.r); for (const [l, k] of [['R', -1], ['L', 1]]) { _c.set(S + C * .24 * k, -.72, C - S * .24 * k); this.hacia(B(l + '_UpperArm'), _c); this.hacia(B(l + '_Forearm'), _c.setY(-.5)); } }
  }
  arma(k) { if (k === true) k = 'pistola'; if (this.arm_ === k) return; this.arm_ = k; this.pist?.removeFromParent(); this.pist = null; if (k) { const g = this.pist = modeloArma(k); g.rotation.x = Math.PI / 2; this.h[B('R_Hand')].add(g); g.position.set(.05, 0, 0); } }
  irA(x, z, v, dt) { const dx = x - this.p.x, dz = z - this.p.z, d = Math.hypot(dx, dz); if (d < .3) { this.anim('quieto'); this.vel = 0; return true; } this.r += lim(angDif(this.r, Math.atan2(dx, dz)), -8 * dt, 8 * dt); this.vel = v; this.p.x += Math.sin(this.r) * v * dt; this.p.z += Math.cos(this.r) * v * dt; const o = { x: this.p.x, y: this.p.y, z: this.p.z }; const g = chocar(o, .35); this.p.x = o.x; this.p.z = o.z; this.p.y = suelo(o.x, o.z, this.p.y + 1); this.anim(v > 2.2 ? 'correr' : 'caminar', .2, v > 2.2 ? v / 3.6 : v / 1.4); this.trab = g > .02 ? (this.trab || 0) + dt : 0; return false; }
  cae() { if (!this.caido) { this.caido = .001; this.hp = 0; this.apunta = false; } }
  quitar() { this.esc.remove(this.g); this.m.skeleton.dispose(); PERSONAS.delete(this); }
}

/* ropa: cuerpo de un personaje con la cabeza de otro */
const LOOKS = {};
function look(cara, cuerpo) {
  if (cara === cuerpo || cuerpo == null) return TIPOS[cara]; const id = cara + '-' + cuerpo; if (LOOKS[id]) return LOOKS[id];
  const A = TIPOS[cara], C = TIPOS[cuerpo], O = { p: [], n: [], u: [], si: [], sw: [], i: [] }, N = B('Neck'), H = B('Head'); const mundo = t => { const m = []; t.bind.forEach((b, i) => { const l = new T.Matrix4().compose(new V3().fromArray(b), new T.Quaternion().fromArray(b, 3), new V3(1, 1, 1)); m[i] = GENTE.padres[i] < 0 ? l : m[GENTE.padres[i]].clone().multiply(l); }); return m; };
  const mv = mundo(C)[H].multiply(mundo(A)[H].invert()), v = new V3;
  const mete = (t, cabeza) => { const g = t.geo.attributes, ix = t.geo.index.array, alto = i => { let s = 0; for (let k = 0; k < 4; k++) { const b = g.skinIndex.getComponent(i, k); if (b === N || b === H) s += g.skinWeight.getComponent(i, k); } return s; }, W = Float32Array.from({ length: g.position.count }, (_, i) => alto(i)), mapa = new Map; for (let q = 0; q < ix.length; q += 3) { const s = (W[ix[q]] + W[ix[q + 1]] + W[ix[q + 2]]) / 3, u = (g.uv.getX(ix[q]) + g.uv.getX(ix[q + 1]) + g.uv.getX(ix[q + 2])) / 3, piel_ = u >= .5; if (cabeza ? !(piel_ && s > .35) : (piel_ && s > .6)) continue; for (let k = 0; k < 3; k++) { const i = ix[q + k]; if (!mapa.has(i)) { mapa.set(i, O.p.length / 3); v.fromBufferAttribute(g.position, i); if (cabeza) v.applyMatrix4(mv); O.p.push(v.x, v.y, v.z); O.n.push(g.normal.getX(i), g.normal.getY(i), g.normal.getZ(i)); const u = g.uv.getX(i); O.u.push(cabeza ? 2 / 3 + (u - .5) * 2 / 3 : u * 2 / 3, g.uv.getY(i)); for (let c = 0; c < 4; c++) { O.si.push(g.skinIndex.getComponent(i, c)); O.sw.push(g.skinWeight.getComponent(i, c)); } } O.i.push(mapa.get(i)); } } };
  mete(C, false); mete(A, true); const g = new T.BufferGeometry; g.setAttribute('position', new T.Float32BufferAttribute(O.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(O.n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(O.u, 2)); g.setAttribute('skinIndex', new T.Uint8BufferAttribute(O.si, 4)); g.setAttribute('skinWeight', new T.Float32BufferAttribute(O.sw, 4)); g.setIndex(O.i);
  const w = C.img.width, h = C.img.height, une = (p, q) => { const c = document.createElement('canvas'); c.width = w * 1.5; c.height = h; const x = c.getContext('2d'); x.drawImage(p, 0, 0); x.drawImage(q, w / 2, 0, w / 2, h, w, 0, w / 2, h); return c; }; return LOOKS[id] = { n: id, mujer: A.mujer, bind: C.bind, geo: g, mat: matGente(texDe(une(C.img, A.img), true), texDe(une(C.rel, A.rel)), 2 / 3), img: A.img };
}
/* colores: se busca en la textura qué parte es remera, pantalón, calzado o pelo según los huesos que la mueven */
const TENIDO = {};
function tenir(t, k) {
  if (!k || !(k.top || k.pant || k.zapa || k.pelo)) return t; const id = t.n + '|' + [k.top, k.pant, k.zapa, k.pelo].join(); if (TENIDO[id]) return TENIDO[id]; const im = t.mat.map.image, w = im.width, h = im.height, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); const D = g.getImageData(0, 0, w, h), d = D.data;
  const zona = {}; ['Pelvis', 'L_Thigh', 'L_Calf', 'R_Thigh', 'R_Calf'].forEach(b => zona[B(b)] = 'pant'); ['L_Foot', 'L_Toe0', 'R_Foot', 'R_Toe0'].forEach(b => zona[B(b)] = 'zapa'); ['Spine', 'Spine1', 'Spine2', 'L_Clavicle', 'R_Clavicle', 'L_UpperArm', 'R_UpperArm', 'L_Forearm', 'R_Forearm'].forEach(b => zona[B(b)] = 'top'); zona[B('Head')] = 'pelo'; const G_ = t.geo.attributes, ix = t.geo.index.array, m = document.createElement('canvas'); m.width = w; m.height = h; const q = m.getContext('2d', { willReadFrequently: true }); let top = 0; for (let i = 0; i < G_.position.count; i++) top = Math.max(top, G_.position.getY(i));
  /* tono de piel de esta cara, para no teñir manos ni cuello */ const ps = [0, 0, 0]; for (let y = h * .3 | 0; y < h * .62; y += 5) for (let x = w * (t.mat.userData.corte * 1.12 + .02) | 0; x < w * (t.mat.userData.corte * 1.12 + .1); x += 5) { const i = (y * w + x) * 4, s = d[i] + d[i + 1] + d[i + 2]; if (s > 90) { ps[0] += d[i] / s; ps[1] += d[i + 1] / s; ps[2]++; } } const pr = ps[0] / (ps[2] || 1), pg = ps[1] / (ps[2] || 1);
  for (const z of ['top', 'pant', 'zapa', 'pelo']) if (k[z]) { q.clearRect(0, 0, w, h); q.fillStyle = q.strokeStyle = '#fff'; q.lineWidth = h / 340; const cu = w * t.mat.userData.corte, rr_ = (x0, x1, y0, y1) => q.fillRect(x0 * cu, y0 * h, (x1 - x0) * cu, (y1 - y0) * h); /* las texturas reparten la ropa siempre igual */ if (z === 'pant') for (const x of [0, .69]) t.mujer ? rr_(x, x + .32, .515, 1) : rr_(x, x + .31, 0, .432); else if (z === 'top') { if (t.mujer) { rr_(.33, .67, 0, .86); rr_(0, 1, .285, .5); } else { rr_(.315, .685, 0, .7); rr_(.385, .615, .7, .86); for (const x of [0, .685]) rr_(x, x + .315, .432, .825); } q.globalCompositeOperation = 'destination-out'; for (let i = 0; i < ix.length; i += 3) if (zona[G_.skinIndex.getX(ix[i])] === 'zapa') { q.beginPath(); for (let j = 0; j < 3; j++) q[j ? 'lineTo' : 'moveTo'](G_.uv.getX(ix[i + j]) * w, (1 - G_.uv.getY(ix[i + j])) * h); q.closePath(); q.fill(); q.stroke(); } q.globalCompositeOperation = 'source-over'; } else for (let i = 0; i < ix.length; i += 3) { const pe = {}; for (let v = 0; v < 3; v++) for (let j = 0; j < 4; j++) { const zz = G_.skinIndex.getComponent(ix[i + v], j); pe[zz] = (pe[zz] || 0) + G_.skinWeight.getComponent(ix[i + v], j); } let b = 0, bw = -1; for (const zz in pe) if (pe[zz] > bw) { bw = pe[zz]; b = +zz; } if (zona[b] !== z) continue; if (z === 'pelo' && G_.position.getY(ix[i]) < top - .125 && G_.position.getZ(ix[i]) > .02) continue; q.beginPath(); for (let j = 0; j < 3; j++) q[j ? 'lineTo' : 'moveTo'](G_.uv.getX(ix[i + j]) * w, (1 - G_.uv.getY(ix[i + j])) * h); q.closePath(); q.fill(); q.stroke(); }
    const e = q.getImageData(0, 0, w, h).data, C = new T.Color(k[z]), rgb = [C.r, C.g, C.b].map(v => Math.pow(v, 1 / 2.2) * 255); let s = 0, n = 0; for (let i = 0; i < e.length; i += 16) if (e[i + 3] > 128) { s += (d[i] + d[i + 1] + d[i + 2]) / 3; n++; } const prom = Math.max(22, s / (n || 1)); for (let i = 0; i < e.length; i += 4) if (e[i + 3] > 128) { const R_ = d[i], V_ = d[i + 1], A_ = d[i + 2], l = (R_ + V_ + A_) / 3; if (z === 'pelo' ? l > 105 : l > 40 && R_ > V_ * 1.1 && Math.abs(R_ / l / 3 - pr) + Math.abs(V_ / l / 3 - pg) < (z === 'top' ? .034 : .05)) continue; const f = lim(l / prom, .25, 1.7); d[i] = Math.min(255, rgb[0] * f); d[i + 1] = Math.min(255, rgb[1] * f); d[i + 2] = Math.min(255, rgb[2] * f); } }
  g.putImageData(D, 0, 0); const mt = matGente(texDe(c, true), t.mat.normalMap, t.mat.userData.corte); const L = Object.keys(TENIDO); if (L.length > 10) delete TENIDO[L[0]]; return TENIDO[id] = { ...t, mat: mt };
}
/* armas: caño hacia +x; medidas en metros */
const ARMAS = { /* nombre, precio, daño, cadencia, alcance, apertura, balas por caja, precio de la caja */
  bate: ['Bate', 120, 60, .55, 2.3], pistola: ['Pistola', 650, 36, .3, 44, .2, 30, 90], escopeta: ['Escopeta', 1500, 95, .95, 17, .5, 12, 110], subfusil: ['Subfusil', 2400, 19, .1, 34, .24, 60, 150], fusil: ['Fusil', 4200, 50, .17, 72, .16, 60, 240] };
const _arm = {};
function modeloArma(k) {
  const b = (l, h, w, x, z, c = '#1b1c1f') => pinta(new T.BoxGeometry(l, w, h).translate(x, 0, z), c), ci = (r, l, x, z, c = '#2a2c30') => pinta(new T.CylinderGeometry(r, r, l, 10).rotateZ(Math.PI / 2).translate(x, 0, z), c), W = '#6b4327';
  _arm[k] ??= T.mergeGeometries(k === 'bate' ? [pinta(new T.CylinderGeometry(.034, .016, .8, 10).rotateZ(-Math.PI / 2).translate(.34, 0, 0), '#a77845')] : k === 'pistola' ? [b(.2, .05, .034, .13, .03), b(.05, .11, .032, .06, -.03)] : k === 'escopeta' ? [ci(.014, .62, .5, .045), ci(.013, .46, .42, .015), b(.22, .06, .04, .12, .03), b(.16, .045, .046, .4, .015, W), b(.28, .08, .036, -.13, -.005, W), b(.04, .09, .03, .05, -.03)] : k === 'subfusil' ? [b(.3, .07, .045, .16, .035), ci(.012, .12, .36, .04), b(.045, .19, .03, .17, -.08), b(.045, .1, .032, .04, -.03), b(.2, .02, .02, -.08, .05)] : [b(.42, .07, .045, .2, .035), ci(.011, .34, .56, .045), b(.24, .055, .05, .42, .03, W), b(.05, .17, .03, .2, -.07), b(.045, .1, .032, .06, -.03), b(.26, .08, .036, -.12, .015, W), b(.1, .025, .02, .2, .085)]);
  const m = new T.Mesh(_arm[k], MATV.resto); m.castShadow = true; return m;
}

/* ---------- vehículos ---------- */
const MATV = {}, VEH = new Set;
function materialesVeh() {
  MATV.resto = new T.MeshStandardMaterial({ vertexColors: true, roughness: .35, metalness: .3 }); MATV.vidrio = new T.MeshStandardMaterial({ color: '#0d1216', roughness: .06, metalness: .6 });
  MATV.negro = new T.MeshStandardMaterial({ color: '#17181a', roughness: .5, metalness: .4 }); MATV.goma = new T.MeshStandardMaterial({ vertexColors: true }); MATV.goma.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', 'float llanta = smoothstep(.1, .3, vColor.g); float roughnessFactor = mix(.86, .3, llanta);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = llanta * .75;'); }; MATV.luz = new T.MeshBasicMaterial({ vertexColors: true }); MATV.madera = new T.MeshStandardMaterial({ map: TX.madera, roughness: .8, side: T.DoubleSide });
  MATV.haz = new T.MeshBasicMaterial({ color: 0xffe9b8, transparent: true, opacity: .32, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending });
}
const pinta = (g, c) => { g = g.index ? g.toNonIndexed() : g; const k = new T.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) k.toArray(a, i * 3); g.setAttribute('color', new T.BufferAttribute(a, 3)); return g; };
const cj = (w, h, l, x, y, z, c) => pinta(new T.BoxGeometry(w, h, l).translate(x, y, z), c);
/* perfil lateral (z,y) estirado a lo ancho, con borde redondeado */
const perfil = (pts, w, b = .07) => { const s = new T.Shape; pts.forEach(([z, y, c], i) => i ? s.lineTo(z, y) : s.moveTo(z, y)); const g = new T.ExtrudeGeometry(s, { depth: w - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 2, curveSegments: 1 }); g.translate(0, 0, -(w - 2 * b) / 2); g.rotateY(-Math.PI / 2); return g; };
const MOD = {
  sedan: { n: 'Sedán', L: 4.3, W: 1.76, ej: 1.32, rr: .33, v: 38, ac: 8.5, c: [[-2.1, .35], [2.08, .35], [2.12, .62], [1.95, .78], [.95, .95], [-1.45, .99], [-2.08, .93]], t: [[1.0, .93], [.3, 1.4], [-.95, 1.42], [-1.6, .97]] },
  hatch: { n: 'Hatch', L: 3.8, W: 1.68, ej: 1.2, rr: .31, v: 35, ac: 8, c: [[-1.84, .35], [1.84, .35], [1.88, .64], [1.7, .82], [.9, .98], [-1.7, 1.02], [-1.86, .9]], t: [[.98, .95], [.35, 1.46], [-1.15, 1.48], [-1.74, 1.0]] },
  pickup: { n: 'Camioneta', L: 5.1, W: 1.9, ej: 1.6, rr: .4, v: 36, ac: 8.6, c: [[-2.5, .5], [2.5, .5], [2.54, .85], [2.4, 1.05], [1.35, 1.17], [-2.5, 1.17]], t: [[1.35, 1.15], [.7, 1.74], [-.6, 1.76], [-.72, 1.15]], caja: 1 },
  furgon: { n: 'Furgón', L: 5, W: 1.95, ej: 1.55, rr: .36, v: 30, ac: 6, c: [[-2.45, .45], [2.45, .45], [2.5, .85], [2.2, 1.2], [1.6, 2.15], [-2.3, 2.2], [-2.45, 2.1]], t: [[2.22, 1.24], [1.7, 1.98], [.75, 2.0], [.75, 1.24]] },
  cupe: { n: 'Cupé importada', L: 4.4, W: 1.86, ej: 1.34, rr: .34, v: 54, ac: 14, c: [[-2.12, .3], [2.14, .3], [2.2, .48], [1.95, .64], [.85, .8], [-1.4, .9], [-2.14, .88]], t: [[.9, .79], [.1, 1.17], [-.7, 1.18], [-1.75, .9]] },
  suv: { n: 'SUV', L: 4.7, W: 1.92, ej: 1.42, rr: .39, v: 39, ac: 9, c: [[-2.28, .45], [2.26, .45], [2.32, .85], [2.15, 1.05], [1.2, 1.16], [-2.1, 1.2], [-2.3, 1.05]], t: [[1.25, 1.14], [.6, 1.74], [-1.75, 1.77], [-2.18, 1.18]] },
  camion: { n: 'Camión', L: 7.4, W: 2.25, ej: 2.35, rr: .5, v: 26, ac: 4.6, cab: 1, c: [[-3.6, .6], [3.5, .6], [3.56, 1.2], [3.32, 1.6], [2.95, 2.62], [1.8, 2.66], [1.75, 1.1], [-3.6, 1.1]], t: [[3.36, 1.64], [3.02, 2.45], [2.05, 2.47], [2.05, 1.64]] },
  patrulla: { n: 'Patrullero', L: 4.3, W: 1.76, ej: 1.32, rr: .33, v: 41, ac: 10, base: 'sedan', poli: 1 }, moto: { n: 'Moto', L: 2, W: .5, ej: .68, rr: .3, v: 37, ac: 11, moto: 1 },
  rapida: { n: 'Lancha de carrera', bote: 1, L: 7.2, W: 2, v: 25, ac: 10, motor: 1 }, canoa: { n: 'Canoa', bote: 1, L: 5, W: .95, v: 6.6, ac: 3.8 }, lancha: { n: 'Lancha', bote: 1, L: 6, W: 2, v: 19, ac: 8, motor: 1 }, prefe: { n: 'Lancha patrulla', bote: 1, L: 7.4, W: 2.5, v: 20.5, ac: 8.5, motor: 1, poli: 1 }
};
for (const k in MOD) if (MOD[k].base) MOD[k] = { ...MOD[MOD[k].base], ...MOD[k] };
const CACHE = {};
function casco(L, W, H, bas) { /* casco de bote por secciones */
  const n = 16, m = 8, p = [], u = [], ix = []; for (let i = 0; i <= n; i++) { const t = i / n * 2 - 1, w = W / 2 * (t < 0 && bas ? 1 - .12 * t * t : Math.pow(1 - Math.abs(t) ** 2.6, .75)) + .02, y0 = H * .55 * Math.max(0, t) ** 3; for (let j = 0; j <= m; j++) { const a = j / m * Math.PI, y = y0 - Math.sin(a) ** .7 * H * (1 - .35 * Math.max(0, t) ** 2) + H * .62 + .12 * t * t; p.push(-Math.cos(a) * w, y, t * L / 2); u.push(i / n * 3, j / m); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); } const g = new T.BufferGeometry; g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
function piezas(k) {
  if (!CACHE[k] && CHAPA[k]) { const o = CACHE[k] = { todo: chapa(k) }, D = CHAPA[k]; if (D.poli) { const y = D.cab[1][1] + .1; o.sirena = [1, -1].map(s => new T.CapsuleGeometry(.07, .36, 3, 8).rotateZ(Math.PI / 2).translate(s * .3, y + .055, -.2)); } return o; }
  if (CACHE[k]) return CACHE[k]; const m = MOD[k], o = {}, blanco = '#ffffff';
  if (m.bote) {
    if (k === 'canoa') { o.madera = casco(m.L, m.W, .5); o.resto = T.mergeGeometries([-1.1, .4, 1.5].map(z => cj(.8, .05, .26, 0, .22, z, '#7a5a3c'))); }
    else { o.pint = casco(m.L, m.W, .95, 1); const r = [cj(m.W * .86, .06, m.L * .66, 0, .12, -m.L * .13, '#8f8a80'), cj(.5, .75, .42, 0, .45, -m.L / 2 - .12, '#20242a'), cj(.16, .8, .2, 0, -.25, -m.L / 2 - .15, '#33373d'), cj(m.W * .7, .4, .5, 0, .35, -1.7, '#d9d4c8'), cj(m.W * .7, .42, .4, 0, .6, .75, '#d9d4c8')]; if (m.poli) { r.push(cj(1.5, .1, 2, 0, 2.05, .2, '#f2f2f2'), cj(.08, 1.7, .08, .7, 1.2, 1.1, '#ddd'), cj(.08, 1.7, .08, -.7, 1.2, 1.1, '#ddd'), cj(.08, 1.7, .08, .7, 1.2, -.7, '#ddd'), cj(.08, 1.7, .08, -.7, 1.2, -.7, '#ddd'), cj(.3, .3, .3, 0, 2.3, 1, '#333')); o.sirena = [cj(.3, .16, .22, .3, 2.2, 0, blanco), cj(.3, .16, .22, -.3, 2.2, 0, blanco)]; } o.resto = T.mergeGeometries(r); o.vidrio = new T.BoxGeometry(m.W * .66, .5, .05).rotateX(-.45).translate(0, m.poli ? 1.25 : .98, .98); }
    return CACHE[k] = o;
  }
  if (m.moto) return CACHE[k] = motoNueva();
  if (0) { o.pint = T.mergeGeometries([new T.SphereGeometry(.2, 10, 8).scale(.8, .75, 1.5).translate(0, .78, .16), new T.BoxGeometry(.2, .16, .5).translate(0, .72, -.5)].map(g => pinta(g, blanco))); o.resto = T.mergeGeometries([cj(.24, .1, .72, 0, .82, -.3, '#1a1a1c'), cj(.26, .34, .42, 0, .46, .02, '#5a5d62'), cj(.05, .05, .8, .16, .35, -.4, '#b9bdc2'), pinta(new T.CylinderGeometry(.03, .03, .85, 6).rotateX(-.42).translate(.09, .68, .55), '#b9bdc2'), pinta(new T.CylinderGeometry(.03, .03, .85, 6).rotateX(-.42).translate(-.09, .68, .55), '#b9bdc2'), cj(.72, .035, .035, 0, 1.06, .36, '#222')]); o.luz = T.mergeGeometries([cj(.17, .15, .06, 0, .9, .56, '#fff3cf'), cj(.12, .07, .04, 0, .74, -.76, '#c01818')]); return CACHE[k] = o; }
  const P = [perfil(m.c, m.W)], W = m.W, hw = W / 2, fr = m.c[1][0], z0 = m.c[0][0], tp = m.t; /* cabina: vidrio trapezoidal + techo + parantes */
  if (m.cab) P.push(new T.BoxGeometry(W + .04, 2.35, 5.1).translate(0, 2.32, -1.05));
  if (m.caja) { P.push(new T.BoxGeometry(.08, .3, 1.7).translate(hw - .1, 1.28, z0 + .9), new T.BoxGeometry(.08, .3, 1.7).translate(-hw + .1, 1.28, z0 + .9), new T.BoxGeometry(W - .15, .3, .08).translate(0, 1.28, z0 + .06)); }
  const cab = perfil(tp, (k === 'furgon' || m.cab) ? W + .02 : W - .16, .05), ap = cab.attributes.position, yb = tp[0][1], yt = tp[1][1]; if (k !== 'furgon' && !m.cab) for (let i = 0; i < ap.count; i++) ap.setX(i, ap.getX(i) * (1 - .17 * lim((ap.getY(i) - yb) / (yt - yb), 0, 1))); cab.computeVertexNormals(); o.vidrio = cab;
  if (k !== 'furgon' && !m.cab) { const zt = (tp[1][0] + tp[2][0]) / 2, lt = tp[1][0] - tp[2][0]; P.push(new T.BoxGeometry(W * .74, .07, lt + .14).translate(0, yt + .035, zt)); for (const s of [-1, 1]) for (const [a, b] of [[tp[0], tp[1]], [tp[3], tp[2]], [[zt - .02, yb], [zt - .02, yt]]]) { const h = Math.hypot(a[0] - b[0], yt - yb); const g = new T.BoxGeometry(.07, h, .1); g.rotateX(Math.atan2(b[0] - a[0], yt - yb)); g.rotateZ(s * .16); g.translate(s * (hw - .16), (yb + yt) / 2, (a[0] + b[0]) / 2); P.push(g); } }
  o.pint = T.mergeGeometries(P.map(g => pinta(g, blanco).deleteAttribute('uv')));
  const y = m.c[2][1], r = [cj(W * .96, .2, .16, 0, .42, fr + .03, '#1d1e20'), cj(W * .96, .2, .16, 0, .45, z0 - .02, '#1d1e20'), cj(W * .5, .14, .05, 0, y + .02, fr + .05, '#111'), cj(.42, .12, .03, 0, .5, fr + .13, '#e8e8e8'), cj(.42, .12, .03, 0, .62, z0 - .1, '#e8e8e8')];
  for (const s of [-1, 1]) { r.push(cj(.16, .13, .1, s * (hw + .05), yb + .1, tp[0][0] - .3, '#1d1e20'), cj(.02, .035, .16, s * (hw + .005), yb - .12, .05, '#bbb'), cj(.02, .035, .16, s * (hw + .005), yb - .12, -.95, '#bbb')); for (const z of [m.ej, -m.ej]) r.push(pinta(new T.CylinderGeometry(m.rr + .07, m.rr + .07, .03, 18).rotateZ(Math.PI / 2).translate(s * (hw - .005), m.rr, z), '#0c0c0d')); }
  if (m.poli) { r.push(cj(W + .015, .2, 1.9, 0, .72, -.1, '#1f4fa0'), cj(1.1, .06, .3, 0, yt + .1, -.3, '#222')); o.sirena = [cj(.48, .13, .26, .28, yt + .18, -.3, blanco), cj(.48, .13, .26, -.28, yt + .18, -.3, blanco)]; }
  const l = []; for (const s of [-1, 1]) l.push(cj(.36, .15, .08, s * (hw - .27), y + .04, fr + .03, '#fff6dc'), cj(.3, .14, .06, s * (hw - .22), Math.min(.82, y + .14), z0 - .05, '#a51212')); r.push(...l, pinta(o.vidrio, '#0b0f13')); delete o.vidrio; o.resto = T.mergeGeometries(r.map(g => g.deleteAttribute('uv')));
  return CACHE[k] = o;
}
const rueda = () => CACHE.rueda ??= ruedaNueva();
const COLORES = ['#e9e9e6', '#e9e9e6', '#1c1d20', '#8d9297', '#b3252c', '#2a4d84', '#c8c9c4', '#3f5a48', '#d8a727', '#5a2330'];
let ruedas; const _o = new T.Object3D;
class Vehiculo {
  constructor(esc, tipo, x, z, r = 0, color) {
    const m = this.m = MOD[tipo], P = piezas(tipo); this.tipo = tipo; this.esc = esc; this.g = new T.Group; this.p = this.g.position; this.color = color || (m.poli ? '#f1f2f2' : de(COLORES)); this.mp = P.todo ? matAuto(tipo, this.color) : new T.MeshStandardMaterial({ color: this.color, roughness: .32, metalness: .35 });
    this.caja = new T.Group; this.g.add(this.caja); const add = (g, mat, s = true) => { const q = new T.Mesh(g, mat); q.castShadow = s; q.receiveShadow = s; this.caja.add(q); return q; };
    if (P.todo) add(P.todo, this.mp); if (P.pint) add(P.pint, this.mp); if (P.resto) add(P.resto, MATV.resto); if (P.vidrio) add(P.vidrio, MATV.vidrio); if (P.luz) add(P.luz, MATV.luz, false); if (P.madera) add(P.madera, MATV.madera);
    if (P.sirena) this.sir = P.sirena.map(g => add(g, new T.MeshBasicMaterial({ color: '#335' }), false));
    this.r = r; this.sombras = this.caja.children.filter(q => q.castShadow); this.vx = this.vz = 0; this.vel = 0; this.gir = 0; this.rod = 0; this.hp = 100; this.p.set(x, m.bote ? agua(x) : suelo(x, z), z); this.g.rotation.order = 'YXZ'; this.g.rotation.y = r; esc.add(this.g); VEH.add(this); this.fase = R(0, 6);
  }
  /* luz de abajo y alerón */
  extra(neon, aler) { this.nl?.removeFromParent(); this.al?.removeFromParent(); this.nl = this.al = null; this.neon = neon; this.aleron = aler; const m = this.m; if (neon) { const q = this.nl = new T.Mesh(new T.PlaneGeometry(m.W + 2.6, m.L + 2.2).rotateX(-Math.PI / 2).translate(0, .09, 0), new T.MeshBasicMaterial({ map: TX.brillo, color: neon, transparent: true, opacity: .85, depthWrite: false, blending: T.AdditiveBlending })); this.g.add(q); } if (aler) { const D = CHAPA[this.tipo], y = lineaDe(D.top, -m.L / 2 + .25) - .03, z = -m.L / 2; this.al = new T.Mesh(T.mergeGeometries([new T.BoxGeometry(m.W * .92, .05, .32).translate(0, y + .32, z + .22), new T.BoxGeometry(.05, .3, .16).translate(m.W * .32, y + .16, z + .24), new T.BoxGeometry(.05, .3, .16).translate(-m.W * .32, y + .16, z + .24)].map((g, i) => fijo(g, i ? 'plastico' : 'chapa'))), this.mp); this.caja.add(this.al); } return this; }
  pintar(c) { this.color = c; this.mp.color.set(c); }
  /* gas y giro van de -1 a 1 */
  fisica(dt, gas, giro, freno) {
    const m = this.m, S = Math.sin(this.r), C = Math.cos(this.r); let v = this.vx * S + this.vz * C, lat = this.vx * C - this.vz * S; const roto = this.hp <= 0; if (roto) gas = 0;
    const fuera = !m.bote && !enCalle(this.p.x, this.p.z) && !PLAT.some(p => this.p.x > p.x0 && this.p.x < p.x1 && this.p.z > p.z0 && this.p.z < p.z1), vm = m.v * (fuera ? .55 : 1) * (this.turbo || 1);
    if (gas > 0) v += m.ac * gas * dt * (v < 0 ? 2.2 : Math.max(0, 1 - v / vm)); else if (gas < 0) v += (v > .5 ? 17 : m.ac * .6 * Math.max(0, 1 + v / (vm * .3))) * gas * dt; if (v > vm) v -= (v - vm) * 1.6 * dt; v *= Math.exp(-dt * (m.bote ? (m.motor ? .32 : .5) : gas ? .06 : .5)); if (freno) v *= Math.exp(-dt * 1.7);
    lat *= Math.exp(-dt * (m.bote ? 1.6 : freno ? 1.5 : 8 * (1 - .5 * (AMB.lluvia || 0)))); this.gir = mez(this.gir, giro, 1 - Math.exp(-dt * 9)); const av = Math.abs(v);
    this.r += this.gir * dt * Math.sign(v || 1) * (m.bote ? (m.motor ? .35 + 1.05 * Math.min(1, av / 7) : .95) * (av < .3 && !gas ? .3 : 1) : Math.min(2.5, av / 3.1) * (m.moto ? 1.15 : 1) / (1 + av / 24) * (freno ? 1.45 : 1));
    const S2 = Math.sin(this.r), C2 = Math.cos(this.r); this.vx = S2 * v + C2 * lat; this.vz = C2 * v - S2 * lat; const ax = this.p.x, az_ = this.p.z; this.p.x = lim(this.p.x + this.vx * dt, ...LIMX); this.p.z = lim(this.p.z + this.vz * dt, ...LIMZ); this.vel = v; this.derrape = Math.abs(lat);
    let golpe = 0; const hl = m.L / 2 - .7; for (const k of m.moto ? [0] : [1, -1]) { const o = { x: this.p.x + S2 * hl * k, y: this.p.y, z: this.p.z + C2 * hl * k }, a = o.x, b = o.z; const g = chocar(o, m.W / 2 + .1); if (g > 0) { this.p.x += o.x - a; this.p.z += o.z - b; const nx = (o.x - a) / (g || 1), nz = (o.z - b) / (g || 1), vn = this.vx * nx + this.vz * nz; if (vn < 0) { this.vx -= vn * nx * 1.35; this.vz -= vn * nz * 1.35; golpe = Math.max(golpe, -vn); } this.r += lim(angDif(this.r, this.r + (nx * C2 - nz * S2) * k), -.6, .6) * dt * 3; } }
    if (m.bote) { const t = terreno(this.p.x + S2 * hl * Math.sign(v), this.p.z + C2 * hl * Math.sign(v)), a = agua(this.p.x); if (t > a - .75) { this.varado = true; if (terreno(this.p.x, this.p.z) > a - .7) { this.p.x = ax; this.p.z = az_; } golpe = Math.max(golpe, av > 9 ? av * .6 : 0); this.vx *= Math.exp(-dt * 9); this.vz *= Math.exp(-dt * 9); if (av < .6 && t > a - .5) { this.vx -= S2 * dt * Math.sign(v || 1) * 2; this.vz -= C2 * dt * Math.sign(v || 1) * 2; } } else this.varado = false; }
    if (golpe > 5) this.hp -= (golpe - 4) * 1.5; return golpe;
  }
  acomodar(dt, t) {
    const m = this.m, S = Math.sin(this.r), C = Math.cos(this.r), { x, z } = this.p;
    if (m.bote) { const a = agua(x); if (this.p.y > a + .3) { this.vy = (this.vy || 0) - 14 * dt; this.p.y = Math.max(a, this.p.y + this.vy * dt); } else { this.vy = 0; this.p.y = a + Math.sin(t * 1.3 + this.fase) * .05 * (1 + 5 * (AMB.lluvia || 0) ** 3) + .02; } this.g.rotation.set(-Math.min(.13, Math.max(0, this.vel) * (m.motor ? .008 : .002)) + Math.sin(t * (1 + (AMB.lluvia || 0) * .6) + this.fase) * .015 * (1 + 6 * (AMB.lluvia || 0) ** 3), this.r, this.gir * (m.motor ? .012 * this.vel : .02) + Math.sin(t * .9 + this.fase) * .03); }
    else {
      const h = m.ej, y = this.p.y, a = suelo(x + S * h, z + C * h, y + 1), b = suelo(x - S * h, z - C * h, y + 1), ty = (a + b) / 2 + .07, w = m.W / 2, l = suelo(x + C * w, z - S * w, y + 1), q = suelo(x - C * w, z + S * w, y + 1);
      if (y > ty + .35) { this.vy = (this.vy || 0) - 16 * dt; this.p.y = Math.max(ty, y + this.vy * dt); } else { this.vy = 0; this.p.y = mez(y, ty, 1 - Math.exp(-dt * 16)); }
      this.g.rotation.set(-Math.atan2(a - b, 2 * h), this.r, m.moto ? -this.gir * Math.min(.5, Math.abs(this.vel) * .035) : Math.atan2(l - q, 2 * w) + this.gir * this.vel * .0016); this.rod += this.vel * dt / m.rr;
    }
    if (this.sir) { const on = this.sirena, k = (t * 5 | 0) % 2; this.sir[0].material.color.set(on && k ? '#ff2030' : '#401015'); this.sir[1].material.color.set(on && !k ? '#2a6bff' : '#101a40'); }
  }
  poneRuedas(i) { const m = this.m; if (m.bote) return i; this.g.updateMatrixWorld(); for (const z of [m.ej, -m.ej]) for (const s of m.moto ? [0] : [-1, 1]) { _o.position.set(s * (m.W / 2 - .135), m.rr, z); _o.rotation.set(this.rod, z > 0 ? this.gir * .5 : 0, 0, 'YXZ'); _o.scale.set(m.moto ? .2 : .36, m.rr, m.rr); _o.updateMatrix(); _o.matrix.premultiply(this.g.matrixWorld); ruedas.setMatrixAt(i++, _o.matrix); } return i; }
  quitar() { this.esc.remove(this.g); this.mp.dispose(); VEH.delete(this); }
}
