/* TRIPLE FRONTERA · vida de la calle: gente esperando el colectivo, hojas y papeles en el cordón */
'use strict';
{
  let hojas, papeles, ux = 1e9, uz = 0, tg = 0; const RADIO = 26, NH_ = MOVIL ? 230 : 480, NP_ = MOVIL ? 50 : 110, o = new T.Object3D, cc = new T.Color;
  GANCHOS.inicio.push(() => {
    /* a las partidas de antes les llega la ropa nueva, una sola vez */ if (!G.vR) { G.vR = 1; if ((G.carrera === 'mafia' || G.carrera === 'online') && !G.ropa.cuerpo && !TIPOS[G.tipo].mujer) { G.ropa.cuerpo = 'calle'; G.ropa.bolso = G.tiene.calle = G.tiene.bolso = 1; vestir(); } }
    const tx = lienzo(32, 32, g => { g.clearRect(0, 0, 32, 32); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(2, 16); g.quadraticCurveTo(12, 3, 30, 16); g.quadraticCurveTo(12, 29, 2, 16); g.fill(); g.strokeStyle = '#0005'; g.beginPath(); g.moveTo(2, 16); g.lineTo(30, 16); g.stroke(); }, false);
    const p = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), arma = (n, mat) => { const m = new T.InstancedMesh(p, mat, n); m.count = 0; m.receiveShadow = true; m.frustumCulled = false; esc.add(m); return m; };
    hojas = arma(NH_, new T.MeshStandardMaterial({ map: tx, alphaTest: .5, roughness: 1, side: T.DoubleSide })); papeles = arma(NP_, new T.MeshStandardMaterial({ roughness: 1, side: T.DoubleSide }));
  });
  /* mismo lugar, misma basura: sale de la posición, no se guarda nada */
  const azP = (a, b, n) => { const v = Math.sin(a * 127.1 + b * 311.7 + n * 74.7) * 43758.5453; return v - Math.floor(v); };
  function barrer() {
    let h = 0, q = 0; for (const e of cercaE(J.p.x, J.p.z, RADIO + 8)) { if (e.tipo) continue; const A = NODOS[e.a]; for (let d = 6; d < e.L - 6; d += .27) { const k = d / .27 | 0, u = azP(e.a + e.b * .37, k, 1), s = azP(e.a, k, 2) < .5 ? 1 : -1, l = 5.55 + Math.pow(azP(e.b, k, 3), 2.2) * 3.6, x = A.x + e.dx * d - e.dz * l * s, z = A.z + e.dz * d + e.dx * l * s; if (u > .8 || Math.hypot(x - J.p.x, z - J.p.z) > RADIO) continue; const pa = u > .67, m = pa ? papeles : hojas, i = pa ? q : h; if (i >= (pa ? NP_ : NH_)) continue; o.position.set(x, suelo(x, z) + .025, z); o.rotation.set((azP(k, e.a, 5) - .5) * .5, azP(k, e.b, 6) * 6.28, (azP(k, e.a, 7) - .5) * .5); const t = pa ? .16 + azP(k, e.b, 8) * .24 : .2 + azP(k, e.b, 8) * .16; o.scale.set(t * (pa ? 1.4 : 1), 1, t); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, pa ? cc.set(['#d9d2c0', '#b98f5e', '#c9c6bd', '#9db4c0', '#c26a4a'][azP(k, e.a, 9) * 5 | 0]) : cc.set(['#a9642a', '#c98d35', '#7d4a22', '#8f8a3a', '#b5512a'][azP(k, e.a, 9) * 5 | 0])); pa ? q++ : h++; } }
    hojas.count = h; papeles.count = q; for (const m of [hojas, papeles]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  }
  GANCHOS.paso.push(dt => {
    if (J.dentro != null) return; if (Math.hypot(J.p.x - ux, J.p.z - uz) > 7) { ux = J.p.x; uz = J.p.z; barrer(); }
    if ((tg -= dt) > 0) return; tg = 1.2; const q = PARADAS.find(q => { const d = dist(q, J.p); return d < 62 && (d > 24 || tiempo < 3 || !enCamara(q.x, q.z)); }); if (!q || PEAT.some(p => p.enParada === q)) return; const S = Math.sin(q.r), C = Math.cos(q.r);
    /* [a lo largo, hacia la calle, pose] */ [[-.8, -.2, 'sentado'], [.9, 1.15, 'quieto'], [-1.7, 1.3, 'quieto'], [.2, -.2, 'sentado'], [2.9, .9, 'quieto']].slice(0, MOVIL ? 3 : 5).forEach(([a, b, pose], i) => { const p = new Persona(esc, de(CIVILES), q.x + C * a + S * b, q.z - S * a + C * b, { v: R(1.15, 1.6), lado: 7.8, r: pose === 'sentado' ? q.r : q.r + R(-.9, .9), espera: pose, enParada: q }); if (pose === 'sentado') p.p.y += .08; PEAT.push(p); });
  });
}
