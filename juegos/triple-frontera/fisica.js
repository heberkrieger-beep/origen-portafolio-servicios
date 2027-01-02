/* TRIPLE FRONTERA · física: agarre de gomas, suspensión, choques con giro y abolladuras, cuerpos que caen, partículas */
'use strict';
const MASA = { moto: .24, hatch: 1.1, sedan: 1.35, cupe: 1.25, suv: 2, pickup: 2.1, furgon: 2.5, camion: 7.5, colectivo: 9, patrulla: 1.6 };
const AGARRE = { moto: 16, hatch: 14, sedan: 14, cupe: 17.5, suv: 12.5, pickup: 12, furgon: 11, camion: 9, colectivo: 9, patrulla: 16 };

/* ---------- partículas: un solo dibujo para polvo, chispas, vidrio, humo y fuego ---------- */
const NPA = 420, PA = { i: 0, v: new Float32Array(NPA * 3), t: new Float32Array(NPA), d: new Float32Array(NPA), g: new Float32Array(NPA), s: new Float32Array(NPA), c: new Float32Array(NPA) };
function parti(x, y, z, n, o = {}) {
  if (!PA.m || Math.hypot(x - cam.position.x, z - cam.position.z) > 90) return; const { vx = 0, vy = 1, vz = 0, ab = 1, col = '#a89a86', tam = .12, vida = .6, g = 6, crece = 0, a = .8, en = .04 } = o, c = _colP.set(col); if (MOVIL) n = Math.ceil(n * .6);
  for (let k = 0; k < n; k++) { const i = PA.i = (PA.i + 1) % NPA, j = i * 3; PA.p[j] = x + R(-en, en); PA.p[j + 1] = y + R(-en, en) * .6; PA.p[j + 2] = z + R(-en, en); PA.v[j] = vx + R(-ab, ab); PA.v[j + 1] = vy + R(-ab, ab) * .8; PA.v[j + 2] = vz + R(-ab, ab); PA.t[i] = PA.d[i] = vida * R(.6, 1.2); PA.g[i] = g; PA.s[i] = tam * R(.7, 1.4); PA.c[i] = crece; const f = R(.8, 1.15); PA.k[i * 4] = c.r * f; PA.k[i * 4 + 1] = c.g * f; PA.k[i * 4 + 2] = c.b * f; PA.k[i * 4 + 3] = a; PA.a0[i] = a; }
}
const _colP = new T.Color;
function iniParti() {
  PA.p = new Float32Array(NPA * 3).fill(-99); PA.k = new Float32Array(NPA * 4); PA.z = new Float32Array(NPA); PA.a0 = new Float32Array(NPA); const g = new T.BufferGeometry; g.setAttribute('position', new T.BufferAttribute(PA.p, 3)); g.setAttribute('tinta', new T.BufferAttribute(PA.k, 4)); g.setAttribute('tam', new T.BufferAttribute(PA.z, 1));
  PA.m = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { alto: { value: 700 } }, vertexShader: 'attribute vec4 tinta; attribute float tam; uniform float alto; varying vec4 c; void main() { c = tinta; vec4 p = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p; gl_PointSize = tam * alto / max(.1, -p.z); }', fragmentShader: 'varying vec4 c; void main() { float d = length(gl_PointCoord - .5) * 2.; if (d > 1.) discard; gl_FragColor = vec4(c.rgb, c.a * (1. - d * d)); }' })); PA.m.frustumCulled = false; PA.m.renderOrder = 3; esc.add(PA.m);
}
function pasoParti(dt) {
  for (let i = 0; i < NPA; i++) { if (PA.t[i] <= 0) { PA.z[i] = 0; continue; } PA.t[i] -= dt; const j = i * 3, f = PA.t[i] / PA.d[i]; PA.v[j + 1] -= PA.g[i] * dt; const r = Math.exp(-dt * (PA.g[i] < 1 ? 1.8 : .6)); PA.v[j] *= r; PA.v[j + 2] *= r; for (let k = 0; k < 3; k++) PA.p[j + k] += PA.v[j + k] * dt; if (PA.g[i] > 3 && PA.p[j + 1] < 6.03 && PA.v[j + 1] < 0 && PA.p[j + 1] > 5.6) { PA.v[j + 1] *= -.35; PA.v[j] *= .6; PA.v[j + 2] *= .6; } PA.s[i] += PA.c[i] * dt; PA.z[i] = PA.s[i]; PA.k[i * 4 + 3] = PA.a0[i] * Math.min(1, f * 1.6); }
  const a = PA.m.geometry.attributes; a.position.needsUpdate = a.tinta.needsUpdate = a.tam.needsUpdate = true; PA.m.material.uniforms.alto.value = ren.domElement.height / 2 / Math.tan(cam.fov * Math.PI / 360);
}
const chispas = (x, y, z, n, vx = 0, vz = 0) => parti(x, y, z, n, { vx, vz, vy: 1.6, ab: 2.6, col: '#ffd27a', tam: .045, vida: .4, g: 11, a: 1 }), vidrios = (x, y, z, n) => parti(x, y, z, n, { vy: 1.4, ab: 2, col: '#cfe2e6', tam: .05, vida: .9, g: 10, a: .95 });

/* ---------- marcas de goma y agujeros de bala: se reciclan las más viejas ---------- */
const HUELLA = { n: 0, max: 260 }, AGUJ = { n: 0, max: 70 };
function iniMarcas() {
  const nueva_ = (max, tx, o) => { const m = new T.InstancedMesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6, ...o }), max); m.count = 0; m.frustumCulled = false; m.renderOrder = 2; esc.add(m); return m; };
  HUELLA.m = nueva_(HUELLA.max, lienzo(32, 64, (g, w, h) => { g.clearRect(0, 0, w, h); for (let x = 0; x < w; x++) { g.fillStyle = `rgba(10,10,10,${.5 * Math.sin(x / w * Math.PI) ** .6 * (x % 8 < 6 ? 1 : .5)})`; g.fillRect(x, 0, 1, h); } }, false), {});
  AGUJ.m = nueva_(AGUJ.max, lienzo(64, 64, (g) => { g.clearRect(0, 0, 64, 64); const r = g.createRadialGradient(32, 32, 2, 32, 32, 30); r.addColorStop(0, 'rgba(0,0,0,1)'); r.addColorStop(.25, 'rgba(15,13,12,.95)'); r.addColorStop(.32, 'rgba(190,180,165,.75)'); r.addColorStop(1, 'rgba(190,180,165,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }, false), {});
}
const _z = new V3(0, 0, 1), _n = new V3; function calco(C, x, y, z, n, sx, sy, giro) { if (!C.m) return; _o.position.set(x, y, z); _o.quaternion.setFromUnitVectors(_z, _n.copy(n)); if (giro !== undefined) _o.rotateZ(giro); _o.scale.set(sx, sy, 1); _o.updateMatrix(); C.m.setMatrixAt(C.n % C.max, _o.matrix); C.n++; C.m.count = Math.min(C.n, C.max); C.m.instanceMatrix.needsUpdate = true; }
const ARR = new V3(0, 1, 0);

/* ---------- autos ---------- */
{
  const f0 = Vehiculo.prototype.fisica, a0 = Vehiculo.prototype.acomodar, q0 = Vehiculo.prototype.quitar;
  Vehiculo.prototype.quitar = function () { q0.call(this); this.geoA?.dispose(); };
  Vehiculo.prototype.fisica = function (dt, gas, giro, freno) {
    if (this.m.bote) return f0.call(this, dt, gas, giro, freno);
    const m = this.m, mio = this === J?.veh, S = Math.sin(this.r), C = Math.cos(this.r); let v = this.vx * S + this.vz * C, lat = this.vx * C - this.vz * S; if (this.hp <= 0) gas = 0; if (this.aire) { gas = 0; freno = 0; }
    const seco = 1 - .42 * (AMB.lluvia || 0), fuera = !enCalle(this.p.x, this.p.z) && !PLAT.some(p => this.p.x > p.x0 && this.p.x < p.x1 && this.p.z > p.z0 && this.p.z < p.z1), vm = m.v * (fuera ? .55 : 1) * (this.turbo || 1), v0 = v;
    if (mio) gas = this.gas = mez(this.gas || 0, gas, 1 - Math.exp(-dt * 8));
    if (gas > 0) v += m.ac * gas * dt * (v < 0 ? 2.2 : Math.max(0, 1 - v / vm)); else if (gas < 0) v += (v > .5 ? 16 * seco : m.ac * .6 * Math.max(0, 1 + v / (vm * .3))) * gas * dt; if (v > vm) v -= (v - vm) * 1.6 * dt; if (!this.aire) v *= Math.exp(-dt * (gas ? .06 : .5)); if (freno) v *= Math.exp(-dt * 1.5); const av = Math.abs(v);
    /* la goma aguanta hasta un límite: pasado ese límite, el auto se va de costado */
    const mu = (AGARRE[this.tipo] || 14) * (this.prop?.goma ? 1.25 : 1) * seco * (fuera ? .72 : 1) * (freno ? .34 : 1); let c = this.aire ? 0 : lat * (1 - Math.exp(-dt * (freno ? 3 : 11))); const tope = (mio ? mu : 60) * dt; if (Math.abs(c) > tope) { c = tope * Math.sign(c); v -= Math.sign(v) * Math.min(av, tope * .16); } lat -= c;
    this.gir = mez(this.gir, giro, 1 - Math.exp(-dt * (mio ? 9 - Math.min(4, av * .12) : 9))); let kin = Math.min(2.5, av / 3.1) * (m.moto ? 1.15 : 1) / (1 + av / 24) * (freno ? 1.45 : 1); if (mio) kin = Math.min(kin, mu * (freno ? 3.4 : 1.3) / Math.max(4, av));
    this.wy = mio ? mez(this.wy || 0, this.gir * kin * Math.sign(v || 1), 1 - Math.exp(-dt * (this.aire ? .5 : 9))) : this.gir * kin * Math.sign(v || 1); this.gy = (this.gy || 0) * Math.exp(-dt * (this.aire ? .4 : 2.4)); const dr = (this.wy + this.gy) * dt; this.r += dr;
    /* el auto gira, pero la inercia sigue para donde venía */
    const S2 = Math.sin(this.r), C2 = Math.cos(this.r), Si = mio || Math.abs(this.gy) > .2 ? S : S2, Ci = mio || Math.abs(this.gy) > .2 ? C : C2; this.vx = Si * v + Ci * lat; this.vz = Ci * v - Si * lat; this.p.x = lim(this.p.x + this.vx * dt, ...LIMX); this.p.z = lim(this.p.z + this.vz * dt, ...LIMZ); this.vel = v; this.derrape = Math.abs(lat); this.axl = mez(this.axl || 0, (v - v0) / Math.max(dt, .001), 1 - Math.exp(-dt * 12));
    let golpe = 0; const hl = m.L / 2 - m.W / 2 + .05, I = (m.L ** 2 + m.W ** 2) / 12;
    for (const k of m.moto ? [0] : [1, -1]) { const o = { x: this.p.x + S2 * hl * k, y: this.p.y, z: this.p.z + C2 * hl * k }, a = o.x, b = o.z, g = chocar(o, m.W / 2 + .08); if (g > 0) { this.p.x += o.x - a; this.p.z += o.z - b; const l = Math.hypot(o.x - a, o.z - b) || 1, nx = (o.x - a) / l, nz = (o.z - b) / l, w = this.wy + this.gy, vn = (this.vx + w * C2 * hl * k) * nx + (this.vz - w * S2 * hl * k) * nz, pal = k * hl * (nx * C2 - nz * S2);
        if (vn < 0) { const j = -vn * 1.18 / (1 + pal * pal / I); this.vx += j * nx; this.vz += j * nz; this.gy = lim(this.gy + pal * j / I * .8, -4, 4); const tx = -nz, tz = nx, vt = this.vx * tx + this.vz * tz, r = Math.min(.35, Math.max(0, j - 2.5) * .03) /* rozar despacio una baranda no frena */; this.vx -= vt * r * tx; this.vz -= vt * r * tz; if (-vn > golpe) { golpe = -vn; const px = o.x - nx * m.W / 2, pz = o.z - nz * m.W / 2; if (golpe > 3) { chispas(px, this.p.y + .6, pz, Math.min(18, golpe * 1.4), nx * 2, nz * 2); if (golpe > 5) this.abollar(px, pz, golpe); if (golpe > 9) vidrios(px, this.p.y + .9, pz, 12); } } } else if (Math.abs(v) > 6 && Math.random() < dt * 25) chispas(o.x - nx * m.W / 2, this.p.y + .5, o.z - nz * m.W / 2, 2); } }
    if (golpe > 5) this.hp -= (golpe - 4) * 1.5;
    if (!this.aire && Math.hypot(this.p.x - J.p.x, this.p.z - J.p.z) < 60) { const pat = this.derrape > 3.4 || (freno && av > 7) || (gas < -.5 && v > 9) || (mio && gas > .9 && av < 4 && av > .4 && m.ac > 7); if (pat) { this.dh = (this.dh || 0) + Math.hypot(this.vx, this.vz) * dt; if (this.dh > .55) { const lg = Math.min(1.8, this.dh * 1.3); this.dh = 0; const a = Math.atan2(this.vx, this.vz); for (const s of m.moto ? [0] : [-1, 1]) { const x = this.p.x - S2 * m.ej + C2 * s * (m.W / 2 - .15), z = this.p.z - C2 * m.ej - S2 * s * (m.W / 2 - .15); if (!fuera) { _n.copy(ARR); calco(HUELLA, x, suelo(x, z) + .045, z, ARR, .2, lg, a); } parti(x, this.p.y + .15, z, 1, { vx: this.vx * .15, vz: this.vz * .15, vy: .7, ab: .4, col: fuera ? '#8a5a3a' : '#c9c7c3', tam: .5, vida: 1, g: -.4, crece: 1.3, a: fuera ? .4 : .22 }); } } } }
    return golpe;
  };
  Vehiculo.prototype.acomodar = function (dt, t) {
    if (this.m.bote) return a0.call(this, dt, t); const m = this.m, S = Math.sin(this.r), C = Math.cos(this.r), { x, z } = this.p, h = m.ej, y = this.p.y, a = suelo(x + S * h, z + C * h, y + 1), b = suelo(x - S * h, z - C * h, y + 1), ty = (a + b) / 2 + .05, w = m.W / 2, l = suelo(x + C * w, z - S * w, y + 1), q = suelo(x - C * w, z + S * w, y + 1); let bache = 0;
    if (y > ty + .3) { this.aire = 1; this.vy = (this.vy || 0) - 15 * dt; this.p.y = Math.max(ty, y + this.vy * dt); if (this.p.y === ty) { bache = this.vy * .5; if (this.vy < -5) { this.hp -= (-this.vy - 5) * 3; if (this === J.veh) { son.choque(-this.vy); sacude = Math.max(sacude, .12); } parti(x, y, z, 8, { vy: .8, ab: 1.6, tam: .4, crece: 1, g: 0, a: .35 }); } this.vy = 0; } } else { this.aire = 0; const ny = mez(y, ty, 1 - Math.exp(-dt * 22)); bache = lim((y - ty) * 9, -2.2, 2.2) * dt * 14; if (!(this.vy > 0)) this.vy = (ny - y) / Math.max(dt, .001) > 3 && Math.abs(this.vel) > 11 ? 1.5 : 0; this.p.y = ny; }
    const f = 1 - Math.exp(-dt * 16); this.rx = mez(this.rx || 0, -Math.atan2(a - b, 2 * h), this.aire ? dt : f); this.rz = mez(this.rz || 0, m.moto ? 0 : Math.atan2(l - q, 2 * w), f); this.g.rotation.set(this.rx, this.r, m.moto ? -this.gir * Math.min(.62, Math.abs(this.vel) * .04) : this.rz); this.rod += (this.frenado ? 0 : this.vel) * dt / m.rr;
    /* suspensión: la caja cabecea al frenar, rola en la curva y rebota en los pozos */
    if (!m.moto && this.caja) { const s = this.sus ??= { p: 0, r: 0, h: 0, vp: 0, vr: 0, vh: 0 }, bl = m.L > 5 ? 1.15 : this.tipo === 'cupe' ? .6 : 1, tp = lim(-(this.axl || 0) * .0062 * bl, -.055, .085), tr = lim((this.wy || this.gir * .5) * this.vel * .0062 * bl, -.1, .1); s.vh += bache; for (let i = 0, d = Math.min(dt, .05) / 2; i < 2; i++) { s.vp += ((tp - s.p) * 95 - s.vp * 9) * d; s.p += s.vp * d; s.vr += ((tr - s.r) * 95 - s.vr * 9) * d; s.r += s.vr * d; s.vh += (-s.h * 150 - s.vh * 9) * d; s.h = lim(s.h + s.vh * d, -.09, .12); } this.caja.rotation.set(s.p, 0, s.r); this.caja.position.y = s.h; }
    if (this.hp > (this.hpA ?? 100) + 4 && this.geoA) this.enderezar(); this.hpA = this.hp;
    if (this.sir) { const on = this.sirena, k = (t * 5 | 0) % 2; this.sir[0].material.color.set(on && k ? '#ff2030' : '#401015'); this.sir[1].material.color.set(on && !k ? '#2a6bff' : '#101a40'); }
  };
  /* abolladura: hunde la chapa alrededor del golpe, cada vértice un poco distinto */
  Vehiculo.prototype.abollar = function (px, pz, f, alto) {
    const q = this.caja?.children[0]; if (!q || !CHAPA[this.tipo] || (this.ab = (this.ab || 0) + 1) > 9) return; if (!this.geoA) q.geometry = this.geoA = q.geometry.clone(); const S = Math.sin(this.r), C = Math.cos(this.r), dx = px - this.p.x, dz = pz - this.p.z, m = this.m, x = lim(dx * C - dz * S, -m.W / 2, m.W / 2), z = lim(dx * S + dz * C, -m.L / 2, m.L / 2), y = alto ?? .62, rad = Math.min(.9, .4 + f * .035), h = Math.min(.3, f * .017), lado = Math.abs(x) / m.W > Math.abs(z) / m.L, nx = lado ? -Math.sign(x) : -x * .25, nz = lado ? -z * .08 : -Math.sign(z), P = this.geoA.attributes.position, N = this.geoA.attributes.normal;
    for (let i = 0; i < P.count; i++) { const X = P.getX(i), Y = P.getY(i), Z = P.getZ(i), d = Math.hypot(X - x, (Y - y) * .8, Z - z); if (d > rad) continue; const az_ = Math.sin(X * 37.1 + Y * 91.7 + Z * 53.3) * .5 + .5, k = (1 - d / rad) ** .7 * h * (.55 + az_ * .8); P.setXYZ(i, X + nx * k, Y - k * .25 * az_, Z + nz * k); const e = 1 - d / rad; N.setXYZ(i, N.getX(i) + (az_ - .5) * .6 * e, N.getY(i) + (.5 - az_) * .4 * e, N.getZ(i) + Math.sin(X * 71 + Z * 33) * .3 * e); } P.needsUpdate = N.needsUpdate = true;
  };
  Vehiculo.prototype.enderezar = function () { this.caja.children[0].geometry = piezas(this.tipo).todo; this.geoA.dispose(); this.geoA = null; this.ab = 0; };
}
/* caja contra caja: devuelve cuánto se pisan, hacia dónde y en qué punto */
function pisa(a, b) {
  const S = [Math.sin(a.r), Math.sin(b.r)], C = [Math.cos(a.r), Math.cos(b.r)], dx = b.p.x - a.p.x, dz = b.p.z - a.p.z, H = [a.m.L / 2, b.m.L / 2], A = [a.m.W / 2, b.m.W / 2]; if (Math.abs(dx) + Math.abs(dz) > 14) return null; let m = 9, nx = 0, nz = 0;
  for (const i of [0, 1]) for (const [x, z] of [[S[i], C[i]], [C[i], -S[i]]]) { const e = [0, 1].reduce((s, k) => s + H[k] * Math.abs(S[k] * x + C[k] * z) + A[k] * Math.abs(C[k] * x - S[k] * z), 0), d = dx * x + dz * z, o = e - Math.abs(d); if (o <= 0) return null; if (o < m) { m = o; nx = x * Math.sign(d || 1); nz = z * Math.sign(d || 1); } }
  let px = 0, pz = 0, n = 0; const V_ = [a, b]; for (const i of [0, 1]) for (const f of [1, -1]) for (const l of [1, -1]) { const q = V_[i], o = V_[1 - i], x = q.p.x + S[i] * H[i] * f + C[i] * A[i] * l, z = q.p.z + C[i] * H[i] * f - S[i] * A[i] * l, ex = x - o.p.x, ez = z - o.p.z; if (Math.abs(ex * S[1 - i] + ez * C[1 - i]) < H[1 - i] + .02 && Math.abs(ex * C[1 - i] - ez * S[1 - i]) < A[1 - i] + .02) { px += x; pz += z; n++; } }
  if (!n) { px = a.p.x + nx * A[0]; pz = a.p.z + nz * A[0]; n = 1; } return { d: m, nx, nz, x: px / n, z: pz / n };
}
/* reparte el golpe según el peso de cada uno y hace girar al que recibe de costado */
function choqueVeh(a, b) {
  if (Math.abs(a.p.y - b.p.y) > 2) return 0; const k = pisa(a, b); if (!k) return 0; const Ma = MASA[a.tipo] || 1.3, Mb = b.fijo ? 40 : MASA[b.tipo] || 1.3, { nx, nz } = k, fa = Mb / (Ma + Mb), I = (v, M) => M * (v.m.L ** 2 + v.m.W ** 2) / 12, ax = k.x - a.p.x, az_ = k.z - a.p.z, bx = k.x - b.p.x, bz = k.z - b.p.z, wa = (a.wy || 0) + (a.gy || 0), wb = b.gy || 0;
  a.p.x -= nx * k.d * fa * .8; a.p.z -= nz * k.d * fa * .8; b.p.x += nx * k.d * (1 - fa) * .8; b.p.z += nz * k.d * (1 - fa) * .8; const rv = (a.vx + wa * az_ - b.vx - wb * bz) * nx + (a.vz - wa * ax - b.vz + wb * bx) * nz; if (rv <= 0) return 0;
  const ta = az_ * nx - ax * nz, tb = bz * nx - bx * nz, j = 1.16 * rv / (1 / Ma + 1 / Mb + ta * ta / I(a, Ma) + tb * tb / I(b, Mb)); a.vx -= j / Ma * nx; a.vz -= j / Ma * nz; b.vx += j / Mb * nx; b.vz += j / Mb * nz; a.gy = lim((a.gy || 0) - ta * j / I(a, Ma) * .75, -5, 5); b.gy = lim((b.gy || 0) + tb * j / I(b, Mb) * .75, -5, 5); b.vel = b.vx * Math.sin(b.r) + b.vz * Math.cos(b.r);
  if (rv > 3) { const y = a.p.y + .65; chispas(k.x, y, k.z, Math.min(16, rv * 1.5)); a.abollar(k.x, k.z, rv * fa * 1.5); b.abollar(k.x, k.z, rv * (1 - fa) * 1.5); if (rv > 7) vidrios(k.x, y + .3, k.z, 14); if (rv > 5) parti(k.x, y, k.z, 5, { vy: .6, ab: 1, tam: .5, crece: .9, g: 0, a: .3 }); } return rv;
}
/* el auto propio contra los demás */
function choques(v) {
  for (const o of VEH) { if (o === v || o.red || !!o.m.bote !== !!v.m.bote || Math.abs(o.p.x - v.p.x) > 9 || Math.abs(o.p.z - v.p.z) > 9) continue; const va = Math.abs(v.vel), vo = Math.abs(o.vel), rv = choqueVeh(v, o); if (rv > 0) o.golpeado = Math.max(o.golpeado || 0, .9 + Math.min(1.8, rv * .14));
    if (rv > 3.5) { son.choque(rv); sacude = Math.min(.4, rv * .025); const p = lim((MASA[v.tipo] || 1) / (MASA[o.tipo] || 1), .6, 1.5); o.hp -= rv * 2.7 * p; v.hp -= rv * .5 / p; o.choco = (o.choco || 0) + 1; if (o.poli && civ() && !buscado() && rv > 6 && va > vo + 2) delito(1, 'Chocaste un patrullero'); if (v.m.moto && rv > 9) { const d = { x: v.vx, z: v.vz }; bajar(true); J.vy = 4.5; J.aire = true; J.p.y += .3; J.kx = d.x; J.kz = d.z; herir(rv * 1.8); return; } if (rv > 13) herir((rv - 11) * 1.3); } }
}
/* los que quedaron sueltos también se chocan entre ellos */
function choquesSueltos() { for (const o of VEH) if ((o.golpeado > 0 || o.suelto > 0) && !o.m.bote && Math.hypot(o.vx, o.vz) > 1.5) for (const q of VEH) if (q !== o && q !== J.veh && !q.red && !q.m.bote && Math.abs(q.p.x - o.p.x) < 8 && Math.abs(q.p.z - o.p.z) < 8) { const rv = choqueVeh(o, q); if (rv > 1.5) { q.golpeado = Math.max(q.golpeado || 0, 1.2); if (rv > 4 && dist(q.p, J.p) < 60) son.choque(rv * .6); } } }
/* atropellar: el daño depende de la velocidad y el cuerpo sale para donde iba el auto */
function atropella(v) {
  const av = Math.hypot(v.vx, v.vz); if (av < 3.5 || v.m.bote) return; const S = Math.sin(v.r), C = Math.cos(v.r); for (const p of PERSONAS) { if (p === J || p.caido || p.remoto || p.oculto) continue; const dx = p.p.x - v.p.x, dz = p.p.z - v.p.z, f = dx * S + dz * C, l = dx * C - dz * S; if (Math.abs(f) > v.m.L / 2 + .3 || Math.abs(l) > v.m.W / 2 + .28 || Math.abs(p.p.y - v.p.y) > 1.5 || p.atr > tiempo) continue; p.atr = tiempo + .7; son.golpe(1.2); sacude = Math.max(sacude, .08);
    IMPACTO = { dx: v.vx / av, dz: v.vz / av, f: av * .95, sube: Math.min(4.5, av * .26), auto: 1, lado: l }; p.golpear?.(v.vx / av, v.vz / av, av * .4, .8); danar(p, av < 6 ? 20 : av * 13); v.vx *= .96; v.vz *= .96; if (av > 9 && !v.m.moto) v.abollar(p.p.x, p.p.z, 6, .9); }
}

/* ---------- cuerpos: cada articulación cae por su cuenta y los huesos las siguen ---------- */
let IMPACTO = null;
const ART = ['Pelvis', 'Neck', 'Head', 'L_UpperArm', 'L_Forearm', 'L_Hand', 'R_UpperArm', 'R_Forearm', 'R_Hand', 'L_Thigh', 'L_Calf', 'L_Foot', 'R_Thigh', 'R_Calf', 'R_Foot'], RADIO = [.12, .11, .1, .1, .06, .05, .1, .06, .05, .11, .08, .07, .11, .08, .07];
const VARAS = [[3, 4], [4, 5], [6, 7], [7, 8], [9, 10], [10, 11], [12, 13], [13, 14], [1, 2], [0, 1], [0, 3], [0, 6], [0, 9], [0, 12], [1, 3], [1, 6], [1, 9], [1, 12], [3, 6], [9, 12], [3, 9], [6, 12], [3, 12], [6, 9]], TOPE = [[2, 3, .95], [2, 6, .95], [2, 0, .9], [9, 11, .5], [12, 14, .5], [3, 5, .45], [6, 8, .45], [10, 13, .6], [11, 14, .35], [0, 10, .8], [0, 13, .8], [1, 10, .55], [1, 13, .55], [5, 0, .5], [8, 0, .5]];
const _m1 = new T.Matrix4, _m2 = new T.Matrix4, _e1 = new V3, _e2 = new V3, _e3 = new V3, _qr = new T.Quaternion;
class Muneco {
  constructor(p, i) {
    this.p = p; p.g.updateMatrixWorld(true); this.q0 = p.h.map(h => [h.position.clone(), h.quaternion.clone()]); this.x = ART.map((n, k) => { const v = p.h[B(n)].getWorldPosition(new V3); if (k === 2) v.y += .1; return v; }); this.a = this.x.map(v => v.clone()); this.L = VARAS.map(([a, b]) => this.x[a].distanceTo(this.x[b])); this.Lt = TOPE.map(([a, b, k]) => { const A_ = { '9,11': [4, 5], '12,14': [6, 7], '3,5': [0, 1], '6,8': [2, 3] }[a + ',' + b]; return (A_ ? this.L[A_[0]] + this.L[A_[1]] : this.x[a].distanceTo(this.x[b])) * k; });
    this.qp = p.h[B('Pelvis')].getWorldQuaternion(new T.Quaternion); this.base(this.m0 = new T.Matrix4); this.m0.invert(); this.t = 0; this.ac = 0; const S = Math.sin(p.r), C = Math.cos(p.r), v = p.vel || 0, d = 1 / 60;
    this.x.forEach((_, k) => { let vx = S * v + (p.kx || 0), vz = C * v + (p.kz || 0), vy = p.vy > 0 ? p.vy : 0; if (i) { const w = i.auto ? [1, .75, .6, .7, .6, .6, .7, .6, .6, 1.1, 1.25, 1.2, 1.1, 1.25, 1.2][k] : i.parte === 'cabeza' ? [.1, .7, 1.5, .5, .3, .2, .5, .3, .2, .05, 0, 0, .05, 0, 0][k] : i.parte === 'pierna' ? [.4, .1, 0, .1, .1, .1, .1, .1, .1, .9, 1.4, 1, .9, .3, 0][k] : [.5, 1, .8, 1, .6, .4, 1, .6, .4, .2, .05, 0, .2, .05, 0][k]; vx += i.dx * i.f * w; vz += i.dz * i.f * w; vy += (i.sube || 0) * w; } const r = .35; this.a[k].x -= (vx + R(-r, r)) * d; this.a[k].y -= (vy + R(-r, r) * .5) * d; this.a[k].z -= (vz + R(-r, r)) * d; }); IMPACTO = null;
  }
  base(m) { const x = this.x; _e1.copy(x[1]).sub(x[0]).normalize(); _e2.copy(x[12]).sub(x[9]).add(_e3.copy(x[6]).sub(x[3])); _e3.crossVectors(_e2, _e1).normalize(); _e2.crossVectors(_e1, _e3).normalize(); return m.makeBasis(_e2, _e1, _e3); }
  sim() {
    const x = this.x, a = this.a; let mueve = 0; for (let k = 0; k < x.length; k++) { const p = x[k], o = a[k], ag = agua(p.x), moj = p.y < ag && terreno(p.x, p.z) < ag - .3, f = moj ? .93 : .995; let vx = (p.x - o.x) * f, vy = (p.y - o.y) * f, vz = (p.z - o.z) * f; const vv = Math.hypot(vx, vy, vz); if (vv > .4) { vx *= .4 / vv; vy *= .4 / vv; vz *= .4 / vv; } mueve = Math.max(mueve, vv); o.copy(p); p.x += vx; p.y += vy + (moj ? .0009 : -.00272); p.z += vz; }
    for (let it = 0; it < 7; it++) { VARAS.forEach(([i, j], k) => { const p = x[i], q = x[j], dx = q.x - p.x, dy = q.y - p.y, dz = q.z - p.z, d = Math.hypot(dx, dy, dz) || .001, e = (d - this.L[k]) / d * .5; p.x += dx * e; p.y += dy * e; p.z += dz * e; q.x -= dx * e; q.y -= dy * e; q.z -= dz * e; }); TOPE.forEach(([i, j], k) => { const p = x[i], q = x[j], dx = q.x - p.x, dy = q.y - p.y, dz = q.z - p.z, d = Math.hypot(dx, dy, dz) || .001; if (d >= this.Lt[k]) return; const e = (d - this.Lt[k]) / d * .5; p.x += dx * e; p.y += dy * e; p.z += dz * e; q.x -= dx * e; q.y -= dy * e; q.z -= dz * e; });
      for (let k = 0; k < x.length; k++) { const p = x[k], o = a[k], s = this.piso[k] + RADIO[k]; if (p.y < s) { p.y = s; o.x = mez(o.x, p.x, .28); o.z = mez(o.z, p.z, .28); if (o.y > p.y) o.y = p.y - (o.y - p.y) * .2; } } }
    for (let k = 0; k < x.length; k++) { const p = x[k], o = a[k]; if (tapado(p.x, p.y, p.z) && p.y > terreno(p.x, p.z)) { p.x = o.x; p.z = o.z; o.y = mez(o.y, p.y, .3); } } return mueve;
  }
  paso(dt) {
    if (this.quieto) return; this.t += dt; this.ac = Math.min(.1, this.ac + dt); let mv = 1; this.piso = this.x.map(v => suelo(v.x, v.z, v.y + .6)); while (this.ac > 1 / 60) { this.ac -= 1 / 60; mv = this.sim(); } if ((this.t > 1.2 && mv < .0028) || this.t > 7) this.quieto = 1;
    const p = this.p, x = this.x, h = p.h; p.g.position.set(x[0].x, suelo(x[0].x, x[0].z, x[0].y + .5), x[0].z); p.g.rotation.set(0, p.r, 0); p.g.updateMatrixWorld(true); _qr.setFromRotationMatrix(_m1.multiplyMatrices(this.base(_m2), this.m0)).multiply(this.qp); const pe = h[B('Pelvis')]; _q.setFromRotationMatrix(_m2.extractRotation(pe.parent.matrixWorld)).invert(); pe.quaternion.copy(_q).multiply(_qr); pe.position.copy(pe.parent.worldToLocal(_e1.copy(x[0]))); pe.updateMatrixWorld(true);
    const ha = (n, i, j, k = 1) => p.hacia(B(n), _e1.copy(x[j]).sub(x[i]), k); ha('Neck', 1, 2, .7); ha('Head', 1, 2, .7); for (const [l, k] of [['L', 0], ['R', 3]]) { ha(l + '_UpperArm', 3 + k, 4 + k); ha(l + '_Forearm', 4 + k, 5 + k); ha(l + '_Thigh', 9 + k, 10 + k); ha(l + '_Calf', 10 + k, 11 + k); }
  }
  levanta() { this.p.h.forEach((h, i) => { h.position.copy(this.q0[i][0]); h.quaternion.copy(this.q0[i][1]); }); const p = this.p; p.mx.stopAllAction(); p.act = null; p.ac = {}; p.rag = null; p.anim('quieto', 0); }
}

/* ---------- movimientos de pelea: brazos, torso y piernas por fases ---------- */
const GOLPES = { jab: [.36, .13, 'L'], cruzado: [.42, .16, 'R'], gancho: [.46, .19, 'L'], patada: [.62, .25, 'P'], palo: [.56, .24, 'B'] }; /* duración, momento del impacto, con qué */
{
  const P0 = Persona.prototype, paso0 = P0.paso, _dv = new V3, _ej = new V3;
  P0.dir = function (f, s, u) { const S = Math.sin(this.r), C = Math.cos(this.r); return _dv.set(S * f - C * s, u, C * f + S * s); };
  /* gira un hueso alrededor de un eje del mundo */
  P0.gira = function (n, x, y, z, a) { const h = this.h[B(n)]; h.updateWorldMatrix(true, false); h.parent.getWorldQuaternion(_q); _q2.setFromAxisAngle(_ej.set(x, y, z).normalize(), a); const i = _qr.copy(_q).invert(); h.quaternion.premultiply(_q).premultiply(_q2).premultiply(i); };
  P0.golpea = function (k, alPegar) { this.pel = { k, t: 0, d: GOLPES[k][0], im: GOLPES[k][1], f: alPegar }; this.enG = 3; };
  /* recibe un golpe: el cuerpo acusa y retrocede */
  P0.golpear = function (dx, dz, f, alto = .5) { this.reac = { t: 0, dx, dz, f: Math.min(1.4, f), alto }; if (!this.remoto) { this.kx = (this.kx || 0) + dx * f * 2.6; this.kz = (this.kz || 0) + dz * f * 2.6; } this.at = Math.max(this.at || 0, .18 + f * .3); if (this.pel && this.pel.t < this.pel.im && f > .5) this.pel = null; };
  P0.cae = function () { if (this.caido) return; this.caido = .001; this.hp = 0; this.apunta = false; this.pel = this.reac = null; const c = cam.position; if (this.g.visible !== false || this === J) if (Math.hypot(this.p.x - c.x, this.p.z - c.z) < 85) this.rag = new Muneco(this, IMPACTO); IMPACTO = null; };
  P0.paso = function (dt, lejos) {
    if (this.rag) { if (!this.caido) this.rag.levanta(); else { this.caido += dt; this.rag.paso(dt); return; } }
    if (this.golpe > 0 && !this.pel) { this.zu = !this.zu; this.golpea(this.zu ? 'cruzado' : 'jab'); } this.golpe = 0;
    if ((this.kx || this.kz) && !this.caido) { const o = { x: this.p.x + this.kx * dt, y: this.p.y, z: this.p.z + this.kz * dt }; chocar(o, .36); if (!(terreno(o.x, o.z) < agua(o.x) - .9) || this.nada) { this.p.x = o.x; this.p.z = o.z; } const e = Math.exp(-dt * (this.aire ? .6 : 7)); this.kx *= e; this.kz *= e; if (Math.hypot(this.kx, this.kz) < .1) this.kx = this.kz = 0; }
    this.at = Math.max(0, (this.at || 0) - dt); this.enG = Math.max(0, (this.enG || 0) - dt); this.patada = Math.max(0, (this.patada || 0) - dt * 7); const pe = this.pel; if (pe) { const t0 = pe.t; pe.t += dt; if (t0 < pe.im && pe.t >= pe.im) pe.f?.(); if (pe.t >= pe.d) this.pel = null; }
    const ap = this.apunta; if (ap) this.apunta = false; paso0.call(this, dt, lejos); this.apunta = ap; if (lejos || this.caido) return; if (this.vel > 4 && !this.nada && !this.maneja) this.g.rotation.x = .07;
    const H = (n, f, s, u, k = 1) => this.hacia(B(n), this.dir(f, s, u), k);
    if (ap) { /* apuntar con las dos manos, siguiendo la altura de la mira y con la patada del arma */ const u = (this.miraY || 0) + this.patada * .22, la = LARGAS.has(this.arm_); this.gira('Spine1', 0, 1, 0, la ? -.32 : -.1); if (this.patada > 0) { const d = this.dir(0, 1, 0); this.gira('Spine2', d.x, 0, d.z, this.patada * .07); } if (this.recarga > 0) { const q = Math.sin(this.recarga * 9); H('R_UpperArm', .55, .3, -.75); H('R_Forearm', .9, -.25, .1); H('L_UpperArm', .5, -.25, -.8); H('L_Forearm', .75, .5, .05 + q * .22); } else { const e = la ? .72 : 1; H('R_UpperArm', la ? .5 : 1, la ? .28 : -.1, (la ? -.55 : -.04) + u * e); H('R_Forearm', 1, la ? -.12 : -.06, (la ? .12 : .03) + u); H('R_Hand', 1, 0, u); H('L_UpperArm', la ? .85 : .95, la ? -.12 : -.28, (la ? -.42 : -.16) + u * e); H('L_Forearm', 1, la ? .2 : .42, (la ? .12 : .06) + u); } }
    else if (this.cubre) { this.gira('Spine1', ...this.dir(0, 1, 0).toArray(), -.12); for (const [l, s] of [['R', 1], ['L', -1]]) { H(l + '_UpperArm', .62, .2 * s, -.42); H(l + '_Forearm', .3, -.22 * s, .95); } }
    else if ((this.enG > 0 || pe) && !this.maneja && !this.nada && !esTiro(this.arm_)) { const k = Math.min(1, this.enG * 2) * .85; for (const [l, s] of [['R', 1], ['L', -1]]) { if (this.arm_ && l === 'R' && !pe) continue; H(l + '_UpperArm', .42, .3 * s, -.85, k); H(l + '_Forearm', .72, -.14 * s, .62, k); } }
    else if (!pe && LARGAS.has(this.arm_) && !this.maneja && !this.nada && this.at <= 0) { /* arma larga cruzada adelante, con las dos manos */ H('R_UpperArm', .12, .34, -.9); H('R_Forearm', .8, -.3, -.18); H('R_Hand', .72, -.62, -.3); H('L_UpperArm', .5, -.12, -.84); H('L_Forearm', .84, .3, -.02); }
    if (pe) { const [d, im, c] = GOLPES[pe.k], t = pe.t, car = suave(0, im * .55, t) * (1 - suave(im * .55, im, t)), tir = suave(im * .5, im, t) * (1 - suave(im + .07, d, t)), s = c === 'L' ? -1 : 1, l = c === 'L' ? 'L' : 'R';
      if (c === 'P') { const e = this.dir(0, 1, 0).clone(); this.gira('Spine', e.x, 0, e.z, .1 * car + .32 * tir); H('R_Thigh', .75, .05, -.35, car); H('R_Calf', -.35, 0, -1, car); H('R_Thigh', 1, 0, .12, tir); H('R_Calf', 1, 0, .22, tir); H('R_Foot', .3, 0, 1, tir * .6); }
      else if (c === 'B') { const a = mez(2.2, -1.1, suave(im * .4, im + .1, t)), k = Math.max(car, tir, t < d * .8 ? .9 : 0); this.gira('Spine1', 0, 1, 0, (.75 * tir - .7 * car)); H('R_UpperArm', Math.cos(a) * .8 + .2, Math.sin(a) * .8, mez(.35, -.25, tir), k); H('R_Forearm', Math.cos(a), Math.sin(a), mez(.6, -.05, tir), k); H('R_Hand', Math.cos(a - .5), Math.sin(a - .5), mez(.9, 0, tir), k); H('L_UpperArm', Math.cos(a) * .7 + .4, Math.sin(a) * .5 - .1, -.3, k); H('L_Forearm', Math.cos(a), Math.sin(a) * .8 + .3, .1, k); }
      else { this.gira('Spine1', 0, 1, 0, s * (.62 * tir - .35 * car)); if (pe.k === 'gancho') { H(l + '_UpperArm', .2, s * .9, -.35, car); H(l + '_Forearm', .5, s * .3, -.4, car); H(l + '_UpperArm', .85, s * .35, -.05, tir); H(l + '_Forearm', .55, -s * .8, .35, tir); } else { H(l + '_UpperArm', -.25, s * .35, -.8, car); H(l + '_Forearm', .8, s * .05, .35, car); H(l + '_UpperArm', 1, -s * .06, .02, tir); H(l + '_Forearm', 1, -s * .1, .06, tir); H(l + '_Hand', 1, 0, 0, tir); } } }
    const q = this.reac; if (q) { q.t += dt; const k = Math.sin(Math.min(1, q.t / .1) * Math.PI / 2) * (1 - suave(.1, .42, q.t)) * q.f; this.gira('Spine', q.dz, 0, -q.dx, k * .14); this.gira('Spine2', q.dz, 0, -q.dx, k * .2 * (.5 + q.alto)); this.gira('Head', q.dz, 0, -q.dx, k * .5 * q.alto); if (q.t > .42) this.reac = null; }
  };
}

/* ---------- dedos: dos huesos por mano para poder cerrar el puño y agarrar las armas ---------- */
const DEDOS = [];
function dedos() {
  const n0 = HU.length, manos = [B('L_Hand'), B('R_Hand')], vb = new Set, vg = new Set, v = new V3; for (const m of manos) for (const k of [1, 2]) { HU.push(HU[m] + '_D' + k); GENTE.padres.push(k === 1 ? m : HU.length - 2); }
  for (const t of TIPOS) {
    if (vb.has(t.bind)) continue; vb.add(t.bind); const w = []; for (let i = 0; i < n0; i++) { const b = t.bind[i], l = new T.Matrix4().compose(new V3().fromArray(b), new T.Quaternion().fromArray(b, 3), new V3(1, 1, 1)); w[i] = GENTE.padres[i] < 0 ? l : w[GENTE.padres[i]].clone().multiply(l); }
    const g = t.geo.attributes, P = g.position, I = g.skinIndex, W = g.skinWeight; t.bind.curva = [];
    manos.forEach((m, h) => { const inv = w[m].clone().invert(), l = []; let L = 0; for (let i = 0; i < P.count; i++) if (I.getX(i) === m && W.getX(i) > .9) { v.fromBufferAttribute(P, i).applyMatrix4(inv); l.push([i, v.x, v.y, v.z]); L = Math.max(L, v.x); }
      const a = L * .5, b = L * .73, med = (f, c) => { const q = l.filter(f); return q.reduce((s, x) => s + x[c], 0) / (q.length || 1); }, an = c => { const q = l.filter(x => x[1] > a).map(x => x[c]); return Math.max(...q) - Math.min(...q); }, gr = an(2) < an(3) ? 2 : 3, sg = Math.sign(med(x => x[1] > L * .85, gr) - med(x => x[1] > a * .8 && x[1] < b, gr)) || 1;
      t.bind.curva[h] = gr === 2 ? [0, 0, sg] : [0, -sg, 0]; t.bind.push([a, 0, med(x => x[1] > a * .9 && x[1] < b, 3), 0, 0, 0, 1], [b - a, 0, 0, 0, 0, 0, 1]); if (gr === 2) { t.bind.at(-2)[1] = med(x => x[1] > a * .9 && x[1] < b, 2); t.bind.at(-2)[2] = 0; }
      for (const [i, x] of l) { const p = suave(a - .012, a + .012, x), q = suave(b - .009, b + .009, x); if (p <= 0) continue; I.setXYZW(i, m, n0 + h * 2, n0 + h * 2 + 1, 0); W.setXYZW(i, 1 - p, p - q, q, 0); } });
  }
  manos.forEach((_, h) => DEDOS.push(n0 + h * 2));
}
{
  const P0 = Persona.prototype, p0 = P0.paso, ej = new V3; P0.paso = function (dt, lejos) { p0.call(this, dt, lejos); if (lejos || this.caido) return; const pl = this.pel || this.cubre || this.enG > .3, me = [pl || (this.apunta && this.arm_) ? 1 : .16, pl || this.arm_ ? 1 : .16], c = this.puno ??= [0, 0]; for (const h of [0, 1]) { const o = c[h]; c[h] += (me[h] - o) * (1 - Math.exp(-dt * 18)); if (Math.abs(c[h] - o) < .001 && this.pListo) continue; const [x, y, z] = this.t.bind.curva[h], k = this.arm_ && !pl ? .8 : 1; this.h[DEDOS[h]].quaternion.setFromAxisAngle(ej.set(x, y, z), c[h] * 1.35 * k); this.h[DEDOS[h] + 1].quaternion.setFromAxisAngle(ej, c[h] * 1.75 * k); } this.pListo = 1; };
}
