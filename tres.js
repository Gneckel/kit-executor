/* Peças 3D da página (three r147). Um renderizador só: desenha cada peça e copia pro <canvas data-p="..."> dela.
   Peças: chave, moeda, cartucho, cartas, livro, balao, presente. Só desenha o que está na tela. */
window.PECAS3D = function () {
  THREE.ColorManagement.legacyMode = false;
  const PI = Math.PI, LJ = "#ff6215", ESC = "#141210", CRM = "#f6ead8", OURO = "#ffb038";
  const R = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true, powerPreference: "low-power" });
  R.outputEncoding = THREE.sRGBEncoding; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.12;
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.setClearColor(0, 0);
  // estúdio: caixa escura com painéis de luz (é o que aparece refletido no metal)
  const est = new THREE.Scene(); est.background = new THREE.Color("#3a2a1c");
  const pn = (w, h, x, y, z, c, f) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(f), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); est.add(m) };
  pn(9, 3, 0, 8, 2, "#fff4e6", 7); pn(2.2, 9, -8, 1, 4, "#ffffff", 6); pn(1.6, 8, 8, 2, 3, "#ffd2a8", 7); pn(8, 1.2, 0, -5, 6, "#ff7a2b", 3.4); pn(5, 4, 3, 3, 9, "#fff8ef", 1.6); pn(3, 6, -5, 0, -8, "#ff8a3c", 5);
  const env = new THREE.PMREMGenerator(R).fromScene(est, .035).texture;
  const M = (c, r, m, o) => new THREE.MeshPhysicalMaterial(Object.assign({ color: new THREE.Color(c), roughness: r, metalness: m || 0, envMapIntensity: m > .5 ? 1 : .5 }, o));
  const plast = c => M(c, .34, 0, { clearcoat: .7, clearcoatRoughness: .22 });
  const malha = (g, m, x, y, z) => { const k = new THREE.Mesh(g, m); k.position.set(x || 0, y || 0, z || 0); k.castShadow = k.receiveShadow = true; return k };
  const pts = (w, h, r) => { const p = [], add = (x, y) => { const u = p[p.length - 1]; if (!u || Math.hypot(u.x - x, u.y - y) > .002) p.push(new THREE.Vector2(x, y)) }; [[1, -1, -90], [1, 1, 0], [-1, 1, 90], [-1, -1, 180]].forEach(([a, b, g]) => { for (let i = 0; i <= 18; i++) { const k = (g + i * 5) * PI / 180; add(a * (w / 2 - r) + Math.cos(k) * r, b * (h / 2 - r) + Math.sin(k) * r) } }); const f = p[0], u = p[p.length - 1]; if (Math.hypot(f.x - u.x, f.y - u.y) < .002) p.pop(); return p };
  const rr = (w, h, r) => new THREE.Shape(pts(w, h, r));
  const ext = (s, d, b, n) => { const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: n || 6, curveSegments: 28 }); g.translate(0, 0, -(d - 2 * b) / 2); return g };
  const tela = (w, h, f) => { const c = document.createElement("canvas"); c.width = w; c.height = h; f(c.getContext("2d"), w, h); return c };
  const tex = c => { const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; return t };
  const F = (p, t) => `${p} ${t}px Geist, Montserrat, sans-serif`;
  const plano = (c, w, h, o) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), M("#ffffff", .5, 0, Object.assign({ map: tex(c), transparent: true }, o))); m.receiveShadow = true; return m };
  function cena(fov, z) { const s = new THREE.Scene(); s.environment = env; const c = new THREE.PerspectiveCamera(fov, 1, .1, 50); c.position.z = z; const l = new THREE.DirectionalLight("#fff3e2", 1.5); l.position.set(-2.5, 4.5, 5); l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.radius = 5; l.shadow.bias = -.0008; const k = l.shadow.camera; k.left = k.bottom = -3; k.right = k.top = 3; s.add(l); const g = new THREE.Group(); s.add(g); return { s, c, g, l, tm: 1, ex: .82 } }
  const olhos = (w, luz) => { const g = new THREE.Group(), a = new THREE.Shape(); a.moveTo(-.5, .3); a.lineTo(.5, .1); a.lineTo(.42, -.3); a.lineTo(-.42, -.3); const m = new THREE.MeshBasicMaterial({ color: "#ffe9d2", toneMapped: false, side: 2 }); [-1, 1].forEach(i => { const e = new THREE.Mesh(new THREE.ShapeGeometry(a), m); e.scale.set(-i * w * .3, w * .3, 1); e.position.x = i * w * .27; g.add(e) }); g.mat = m; return g };
  const mola = (o, k, a, dt) => { o.v += ((o.al - o.x) * k - o.v * a) * dt; o.x += o.v * dt };
  // relevo de verdade: a altura do desenho vira geometria
  function relevo(raio, f, alt) { const n = 300, c = tela(n, n, f), d = c.getContext("2d").getImageData(0, 0, n, n).data, g = new THREE.PlaneGeometry(raio * 2, raio * 2, n - 1, n - 1), p = g.attributes.position, ix = []; for (let i = 0; i < p.count; i++)p.setZ(i, d[i * 4] / 255 * alt); const a = g.index.array; for (let i = 0; i < a.length; i += 3) { const v = a[i], x = p.getX(v), y = p.getY(v); if (x * x + y * y < raio * raio * .97) ix.push(a[i], a[i + 1], a[i + 2]) } g.setIndex(ix); g.computeVertexNormals(); return g }
  const roda = (x, t, r, ini) => { x.save(); x.translate(150, 150); const w = [...t].map(l => x.measureText(l).width + 2.4), tot = w.reduce((a, b) => a + b, 0); let a = ini - tot / r / 2; [...t].forEach((l, i) => { a += w[i] / r / 2; x.save(); x.rotate(a); x.fillText(l, 0, -r); x.restore(); a += w[i] / r / 2 }); x.restore() };
  const cunho = f => (x, n) => { x.fillStyle = "#000"; x.fillRect(0, 0, n, n); x.filter = "blur(.9px)"; x.strokeStyle = x.fillStyle = "#fff"; x.textAlign = "center"; x.textBaseline = "middle"; x.lineWidth = 3; x.beginPath(); x.arc(150, 150, 93, 0, 7); x.stroke(); f(x) };

  const P = {
    moeda() {
      const o = Object.assign(cena(27, 5.6), { tm: 4, ex: 1.2 }), ouro = M(OURO, .24, 1, { clearcoat: .35, clearcoatRoughness: .2 }), fosco = M("#f08a1f", .42, 1);
      const s = new THREE.Shape(), N = 96; for (let i = 0; i < N * 4; i++) { const a = i / (N * 4) * 2 * PI, r = 1.1 + (i % 4 < 2 ? .018 : 0); i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(r, 0) }
      const h = new THREE.Path(); h.absarc(0, 0, .97, 0, 2 * PI, true); s.holes.push(h); o.g.add(malha(ext(s, .26, .035, 4), ouro));
      const lado = (f, v) => { const l = new THREE.Group(); l.add(malha(relevo(1.03, cunho(f), .062), fosco, 0, 0, .055)); l.rotation.y = v ? PI : 0; o.g.add(l) };
      lado(x => { x.font = F(900, 128); x.fillText("7", 150, 138); x.font = F(900, 27); x.fillText("DIAS", 150, 208); x.font = F(800, 21); roda(x, "GARANTIA", 117, 0); x.save(); x.translate(150, 150); x.rotate(PI); x.translate(-150, -150); roda(x, "DINHEIRO DE VOLTA", 117, 0); x.restore() });
      lado(x => { x.beginPath(); x.roundRect(94, 96, 112, 92, 16); x.fill(); x.fillStyle = "#000"; x.beginPath(); x.roundRect(103, 110, 94, 46, 9); x.fill(); x.fillStyle = "#fff"; x.beginPath(); x.moveTo(112, 122); x.lineTo(143, 131); x.lineTo(141, 146); x.lineTo(114, 146); x.fill(); x.beginPath(); x.moveTo(188, 122); x.lineTo(157, 131); x.lineTo(159, 146); x.lineTo(186, 146); x.fill(); x.fillStyle = "#000"; x.beginPath(); x.moveTo(143, 164); x.lineTo(157, 164); x.lineTo(162, 182); x.lineTo(150, 188); x.lineTo(138, 182); x.fill(); x.fillStyle = "#fff"; x.font = F(800, 21); roda(x, "EQUIPE EXECUTOR", 117, 0); x.fillText("★  ★  ★", 150, 212) }, 1);
      let a = -.5, v = 0, pulo = { x: 0, v: 0, al: 0 };
      o.toque = () => { v = 15; pulo.v = 4.2 }; o.arrasta = d => { v = d * .9 };
      o.anda = (dt, t) => { v *= Math.exp(-1.5 * dt); a += (1.05 + v) * dt; mola(pulo, 60, 7, dt); o.g.rotation.set(.13 + Math.sin(t * .9) * .05, a, .05); o.g.position.y = Math.sin(t * 1.5) * .035 + pulo.x };
      o.parada = () => { o.g.rotation.set(.12, -.42, .05) }; return o
    },
    chave() {
      const o = cena(24, 7), W = 3.05, H = 1.62, q = { x: 0, v: 0, al: 0 }, ap = { x: 0, v: 0, al: 0 };
      const base = plast("#2a2521"), mFundo = M("#0d0b0a", .5, 0, { emissive: new THREE.Color("#ff5a08"), emissiveIntensity: 0 });
      const aro = new THREE.CatmullRomCurve3(pts(W - .34, H - .34, (H - .34) / 2).map(p => new THREE.Vector3(p.x, p.y, 0)), true, "centripetal"), tubo = malha(new THREE.TubeGeometry(aro, 180, .17, 24, true), base); tubo.scale.z = 1.5; o.g.add(tubo);
      o.g.add(malha(ext(rr(W - .3, H - .3, (H - .3) / 2), .2, .03), mFundo, 0, 0, -.14));
      const bot = new THREE.Group(), pf = [[0, .3], [.4, .3], [.47, .285], [.52, .24], [.54, .17], [.54, -.2], [0, -.2]].map(p => new THREE.Vector2(...p)), cab = malha(new THREE.LatheGeometry(pf, 64), plast(CRM)); cab.rotation.x = PI / 2; bot.add(cab);
      bot.add(malha(ext(rr(.74, .44, .13), .06, .02), M("#15110e", .18, 0, { clearcoat: 1 }), 0, .02, .3)); const e = olhos(.56); e.position.set(0, .01, .337); bot.add(e); o.g.add(bot);
      const brilho = new THREE.PointLight("#ff6a14", 0, 5, 2); brilho.position.set(0, 0, .9); o.g.add(brilho);
      const c0 = new THREE.Color("#57493c"), c1 = new THREE.Color("#fff0dc"), b0 = new THREE.Color("#2a2521"), b1 = new THREE.Color(LJ);
      o.liga = l => { q.al = l ? 1 : 0; ap.v = -2.6 }; o.g.rotation.set(-.42, .3, .08);
      o.anda = (dt, t, m) => { mola(q, 150, 15, dt); mola(ap, 190, 13, dt); const k = Math.min(1, Math.max(0, q.x)); bot.position.set(-.72 + q.x * 1.44, 0, .2 + Math.sin(k * PI) * .14 + ap.x * .5); bot.rotation.z = (1 - q.x) * .0; e.mat.color.copy(c0).lerp(c1, k); base.color.copy(b0).lerp(b1, k); mFundo.emissiveIntensity = k * .85; brilho.intensity = k * 1.5; o.g.rotation.set(-.42 + m.y * .16 + ap.x * .3, .3 + m.x * .22, .08); o.g.position.y = Math.sin(t * 1.3) * .04 };
      o.parada = () => { }; return o
    },
    cartucho() {
      const o = cena(25, 7.2), corpo = rr(2, 2.3, .16), g = o.g; g.add(malha(ext(corpo, .42, .07), plast(LJ)));
      g.add(malha(ext(rr(1.45, .34, .05), .3, .02), M("#1a1613", .4), 0, -1.22, 0)); for (let i = 0; i < 9; i++)g.add(malha(new THREE.BoxGeometry(.09, .24, .03), M(OURO, .2, 1), -.56 + i * .14, -1.25, .15));
      for (let i = 0; i < 3; i++)[-1, 1].forEach(l => g.add(malha(ext(rr(.24, .05, .024), .05, .015, 2), M("#b8430a", .5), l * .72, 1 - i * .1, .21)));
      const et = tela(640, 560, (x, w, h) => { x.fillStyle = "#fbf3e6"; x.beginPath(); x.roundRect(0, 0, w, h, 34); x.fill(); x.fillStyle = "#17130f"; x.beginPath(); x.roundRect(0, 0, w, 128, [34, 34, 0, 0]); x.fill(); x.fillStyle = "#ff9a5c"; x.font = F(700, 44); x.fillText("MEU NEGÓCIO", 40, 80); x.fillStyle = "#17130f"; x.font = F(600, 41);["O que eu vendo", "Quanto custa", "Quem compra", "Meu jeito de falar", "O que nunca prometer"].forEach((l, i) => { const y = 200 + i * 74; x.fillStyle = LJ; x.beginPath(); x.arc(54, y - 13, 15, 0, 7); x.fill(); x.fillStyle = "#17130f"; x.fillText(l, 92, y) }) });
      const p = plano(et, 1.52, 1.33); p.position.set(0, -.06, .212); g.add(p); const vs = plano(tela(400, 160, (x) => { x.fillStyle = "#17130f"; x.font = F(700, 40); x.textAlign = "center"; x.fillText("EQUIPE EXECUTOR", 200, 90) }), 1.4, .56); vs.rotation.y = PI; vs.position.z = -.212; g.add(vs);
      let giro = { x: 0, v: 0, al: 0 }; o.toque = () => { giro.al += 2 * PI }; o.anda = (dt, t, m) => { mola(giro, 22, 6, dt); g.rotation.set(.1 + m.y * .3, Math.sin(t * .7) * .55 + m.x * .4 + giro.x, .06); g.position.y = .06 + Math.sin(t * 1.2) * .06 }; o.parada = () => g.rotation.set(.1, -.45, .06); return o
    },
    cartas() {
      const o = cena(25, 9.4), ct = [["Vender", "8", "#ff6a1a"], ["Responder", "8", "#1d2a4d"], ["Postar", "10", "#f6ead8"], ["Anunciar", "8", "#ff9a3c"], ["Organizar", "8", "#1a1613"], ["Consertar", "8", "#ff6a1a"]], cs = [];
      ct.forEach(([n, q, c], i) => { const k = new THREE.Group(), cl = c === "#f6ead8" || c === "#ff9a3c"; k.add(malha(ext(rr(1.2, 1.72, .15), .09, .025), plast(c))); const f = plano(tela(480, 688, (x, w, h) => { x.fillStyle = cl ? "#17130f" : "#fff"; x.font = F(700, 190); x.fillText(q, 34, 192); x.font = F(600, 58); x.fillText(n, 40, 276); x.globalAlpha = .55; x.font = F(500, 40); x.fillText("pedidos", 40, h - 56) }), 1.2, 1.72); f.position.z = .047; k.add(f); o.g.add(k); cs.push(k) });
      const ab = { x: .15, v: 0, al: 1 }; o.toque = () => { ab.x = 0; ab.v = 0 };
      o.anda = (dt, t, m) => { mola(ab, 28, 6, dt); cs.forEach((k, i) => { const a = (i - 2.5) * .27 * ab.x; k.position.set(Math.sin(a) * 2.5, Math.cos(a) * 2.5 - 2.2 + Math.sin(t * 1.4 + i * .7) * .03, i * .13); k.rotation.set(0, .12, -a) }); o.g.rotation.set(-.12 + m.y * .25, -.2 + Math.sin(t * .6) * .16 + m.x * .35, 0) }; o.parada = () => { ab.x = 1; o.anda(0, 0, { x: 0, y: 0 }) }; return o
    },
    livro() {
      const o = cena(25, 6.4), g = o.g, cp = plast("#1d2a4d"), pg = M("#f8efe0", .8);
      g.add(malha(ext(rr(1.62, 2.1, .09), .08, .025), cp, 0, 0, .24)); g.add(malha(ext(rr(1.62, 2.1, .09), .08, .025), cp, 0, 0, -.24)); g.add(malha(new THREE.BoxGeometry(1.5, 1.98, .42), pg, .02, 0, 0)); const lo = malha(new THREE.CylinderGeometry(.28, .28, 2.1, 32, 1, false, PI, PI), cp, -.72, 0, 0); g.add(lo); g.add(malha(ext(rr(.16, .62, .02), .03, .008), plast(LJ), .45, -1.12, .05));
      const f = plano(tela(520, 672, (x, w, h) => { x.fillStyle = "#ff8a42"; x.font = F(800, 250); x.fillText("12", 40, 250); x.fillStyle = "#fff"; x.font = F(700, 74); x.fillText("Guia", 46, 352); x.fillText("dos 12", 46, 432); x.fillStyle = "#b8c1dc"; x.font = F(500, 34); x.fillText("O que pedir pra cada um", 48, h - 60) }), 1.6, 2.07); f.position.z = .283; g.add(f);
      const gi = { x: 0, v: 0, al: 0 }; o.toque = () => { gi.al += 2 * PI }; o.anda = (dt, t, m) => { mola(gi, 22, 6, dt); g.rotation.set(.12 + m.y * .25, .5 + Math.sin(t * .8) * .22 + m.x * .4 + gi.x, .05); g.position.y = Math.sin(t * 1.2) * .05 }; o.parada = () => g.rotation.set(.12, .5, .05); return o
    },
    balao() {
      const o = cena(25, 6.4), g = o.g, s = rr(2.2, 1.6, .5); g.add(malha(ext(s, .5, .16, 10), plast(LJ))); const r = new THREE.Shape(); r.moveTo(-.75, -.6); r.lineTo(-.15, -.6); r.quadraticCurveTo(-.5, -.8, -.86, -1.16); r.closePath(); g.add(malha(ext(r, .4, .08, 6), plast(LJ)));
      const b = []; for (let i = 0; i < 3; i++) { const k = malha(new THREE.SphereGeometry(.17, 32, 24), plast(CRM), (i - 1) * .52, 0, .27); g.add(k); b.push(k) } const gi = { x: 0, v: 0, al: 0 }; o.toque = () => { gi.al += 2 * PI };
      o.anda = (dt, t, m) => { mola(gi, 22, 6, dt); b.forEach((k, i) => { const p = Math.max(0, Math.sin(t * 4 - i * .7)); k.position.y = p * .16; k.position.z = .27 + p * .06 }); g.rotation.set(.12 + m.y * .25, -.42 + Math.sin(t * .8 + 1) * .2 + m.x * .4 + gi.x, .06); g.position.y = .12 + Math.sin(t * 1.3) * .05 }; o.parada = () => g.rotation.set(.12, -.42, .06); return o
    },
    presente() {
      const o = cena(25, 10.6), g = o.g, cx = plast(LJ), ft = M("#fff1dc", .3, .1, { clearcoat: .8 }); const cubo = (w, h, d, m, x, y, z) => { const k = malha(ext(rr(w, h, .08), d, .06), m, x, y, z); return k };
      g.add(cubo(1.9, 1.3, 1.9, cx, 0, -.62, 0)); g.add(malha(new THREE.BoxGeometry(.34, 1.32, 1.93), ft, 0, -.62, 0)); g.add(malha(new THREE.BoxGeometry(1.93, 1.32, .34), ft, 0, -.62, 0));
      const tp = new THREE.Group(); tp.add(cubo(2.08, .42, 2.08, cx, 0, 0, 0)); tp.add(malha(new THREE.BoxGeometry(.36, .44, 2.11), ft)); tp.add(malha(new THREE.BoxGeometry(2.11, .44, .36), ft));[-1, 1].forEach(l => { const a = malha(new THREE.TorusGeometry(.33, .1, 20, 40), ft, l * .32, .46, 0); a.scale.set(1.15, .82, 1.5); a.rotation.z = l * .5; tp.add(a) }); tp.add(malha(new THREE.SphereGeometry(.17, 24, 18), ft, 0, .32, 0)); g.add(tp);
      const luz = new THREE.PointLight("#ffb45e", 0, 6, 2); luz.position.y = .2; g.add(luz); const its = [["50", LJ], ["12", "#1d2a4d"], ["?", "#1a1613"]].map(([t, c], i) => { const k = new THREE.Group(); k.add(malha(ext(rr(.66, .66, .16), .13, .04), plast(c))); const f = plano(tela(200, 200, x => { x.fillStyle = "#fff"; x.font = F(800, 104); x.textAlign = "center"; x.fillText(t, 100, 138) }), .64, .64); f.position.z = .068; k.add(f); g.add(k); return k });
      const ab = { x: 0, v: 0, al: 1 }; let ult = 0; o.toque = () => { ab.al = ab.al ? 0 : 1; ult = 0 };
      o.anda = (dt, t, m) => { mola(ab, 26, 5.5, dt); const a = Math.max(0, ab.x); tp.position.set(-.95 * a, .22 + a * .85, -.45 * a); tp.rotation.set(-.3 * a, 0, .5 * a); luz.intensity = a * 3; its.forEach((k, i) => { k.position.set(((i - 1) * .74 + .42) * a, -.5 + a * (1.15 + i * .32) + Math.sin(t * 1.8 + i) * .05 * a, .35 * a); k.rotation.set(0, Math.sin(t + i) * .3, (1 - i) * .14 * a); k.scale.setScalar(.35 + .65 * Math.min(1, a)) }); g.rotation.set(.34 + m.y * .15, .62 + Math.sin(t * .5) * .14 + m.x * .25, 0); its.forEach(k => k.rotation.y -= g.rotation.y * .75); g.position.y = -.42 }; o.parada = () => { ab.x = 1; o.anda(0, 0, { x: 0, y: 0 }) }; return o
    }
  };
  const vivas = [], calmo = matchMedia("(prefers-reduced-motion:reduce)").matches, ponta = { x: 0, y: 0 }; let ant = 0, roda1 = 0;
  addEventListener("pointermove", e => { ponta.x = e.clientX / innerWidth * 2 - 1; ponta.y = e.clientY / innerHeight * 2 - 1 }, { passive: true });
  let RW = 0, RH = 0; const tira = (o, w, h) => { if (w > RW || h > RH) R.setSize(RW = Math.max(w, RW), RH = Math.max(h, RH), false); R.toneMapping = o.tm; R.toneMappingExposure = o.ex; R.setViewport(0, 0, w, h); R.setScissor(0, 0, w, h); R.setScissorTest(true); o.c.aspect = w / h; o.c.updateProjectionMatrix(); R.clear(); R.render(o.s, o.c) };
  function pinta(k) { const c = k.el, d = Math.min(2, devicePixelRatio || 1), w = Math.round(c.clientWidth * d), h = Math.round(c.clientHeight * d); if (!w || !h) return; if (c.width !== w || c.height !== h) { c.width = w; c.height = h } tira(k.o, w, h); const x = c.getContext("2d"); x.clearRect(0, 0, w, h); x.drawImage(R.domElement, 0, RH - h, w, h, 0, 0, w, h) }
  function passo(ms) { const t = ms / 1000, dt = Math.min(.033, t - ant || .016); ant = t; let tem = 0; vivas.forEach(k => { if (!k.ve) return; tem = 1; k.o.anda(dt, t, ponta); pinta(k) }); roda1 = tem ? requestAnimationFrame(passo) : 0 }
  const olha = new IntersectionObserver(l => { l.forEach(e => { vivas.find(k => k.el === e.target).ve = e.isIntersecting }); if (!calmo && !roda1 && vivas.some(k => k.ve)) roda1 = requestAnimationFrame(passo) }, { rootMargin: "60px" });
  return {
    P, R, poe(el) {
      const k = { el, o: P[el.dataset.p](), ve: false }; vivas.push(k);
      if (calmo) { k.o.parada(); pinta(k) }
      let px = null, mov = 0; el.addEventListener("pointerdown", e => { px = e.clientX; mov = 0 }); addEventListener("pointermove", e => { if (px === null) return; const d = e.clientX - px; mov += Math.abs(d); px = e.clientX; k.o.arrasta && k.o.arrasta(d) }, { passive: true }); addEventListener("pointerup", () => { if (px !== null && mov < 8 && k.o.toque && !calmo) k.o.toque(); px = null });
      olha.observe(el); el.classList.add("viva"); return { liga: l => { k.o.liga(l); if (calmo) { for (let i = 0; i < 90; i++)k.o.anda(.03, 0, { x: 0, y: 0 }); pinta(k) } } }
    },
    foto(nome, w, h, f) { const o = P[nome](); f ? f(o) : o.parada(); tira(o, w, h); const c = tela(w, h, x => x.drawImage(R.domElement, 0, RH - h, w, h, 0, 0, w, h)); return c.toDataURL("image/png") }
  }
};
