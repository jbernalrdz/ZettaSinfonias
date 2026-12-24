// Zetta en 3D: modelo ligero con esqueleto, bailes al ritmo de la canción, caras y física en pelo y listones.
// Archivos en z3/ (los hace herramientas-3d/exporta.py). Si algo falla, el juego sigue con la Zetta dibujada.
const Z3 = (() => {
  const api = { ok: false, on: true }, CARA = { normal: 0, sonrisa: 1, feliz: 2, guino: 3, canta: 4, canta_o: 5, parpadeo: 6, triste: 7, llora: 8, llora2: 9 };
  /* Tres modos: 1 en 3D (la detallada, 40 mil triángulos; en equipos modestos usa sola la ligera), 2 siempre la ligera (10 mil), 0 dibujada */
  api.modo = 1; try { const v = localStorage.getItem('sf-ritmo-z3'); api.modo = v === '0' ? 0 : v === '2' ? 2 : 1 } catch { } api.on = api.modo > 0;
  const modesto = () => { try { return !!navigator.connection?.saveData || (navigator.deviceMemory || 8) < 4 || localStorage.getItem('sf-ritmo-grafn') === '4' } catch { return false } };
  // Coreografías: c = baile, n = pulsos que dura, t = segundo del baile donde empieza, bpm = ritmo original del baile, per = pulsos que tarda en repetirse
  const PASOS = { weareone: [{ c: 'sl', n: 12, t: .05, bpm: 98.5 }, { c: 'si', n: 16, t: 1.55, bpm: 132 }], rehearsal: [{ c: 'te', n: 16, t: .15, bpm: 100 }], bloom: [{ c: 'si', n: 16, t: 1.55, bpm: 132 }], rondo: [{ c: 'jz', n: 16, t: 0, bpm: 175.6, per: 8 }, { c: 'ch', n: 16, t: 0, bpm: 123 }, { c: 'jz', n: 16, t: 0, bpm: 175.6, per: 8 }, { c: 'ch', n: 16, t: 7.8, bpm: 123 }], menu: [{ c: 'sl', n: 12, t: .05, bpm: 98.5 }] }, JUEGA = ['weareone', 'rehearsal', 'bloom', 'rondo'], SUPER = { weareone: { c: 'te', n: 16, t: .15, bpm: 100 }, rehearsal: { c: 'sl', n: 12, t: .05, bpm: 98.5 }, bloom: { c: 'te', n: 20, t: .15, bpm: 125 }, rondo: { c: 'de', n: 16, t: .06, bpm: 118 } };
  const SOLO = { rondo: { a: 176, b: 208, c: 'gu', n: 16, t: 0, bpm: 120 }, weareone: { a: 96, b: 112, c: 'tc', n: 16, t: 0, bpm: 120 }, rehearsal: { a: 64, b: 96, c: 'mi', n: 16, t: 0, bpm: 120 }, bloom: { a: 96, b: 128, c: 'ci', n: 16, t: 0, bpm: 120 } }; // momento pico con objeto de neón (neon.js): del pulso a al b, también durante la Súper
  // Boca: una letra cada 0.08 s de canción. A = abierta, O = redonda, - = no canta
  const VOZ = {
    weareone: '--------------------------------------------------------------------------------------------------------------------------------AAAOO--OAAAAOOOOOO-OAAAAAOOAAO-OAAAAAAOOOO---OAAA-OOOOAAAAAAAAAOOOAAAAOOAAAOOOOOOOAAAAAOO--OAAAAAAAAAOOOAOOOOOAAAOOAAOOAAAAOOOOOOAAOAAAAAAAOOAO-OAAAOOOOAAAAAAAAAO----A-----OA-OAAAO-OOOOOAAAOOAAAAAAAAOOOAAOOAAOOAAAAAAAOOOOOOAAAOOOAAOOOOAAAAAOOOOOAAAOOAAOOOAAAOOAAAAAAO------------------AAAAOAAAAOOOAAOOOOAAOOOOAOOOOAAOOOOAAOAAAAAAOOOAAOAAAO-OOAAO-OAAAOAAAAAAAAO---AAAOOOAAAAAAOOOAAAAOOOAAAO--OAAOOOAAOOOOAOOOOOAAOOAAAAOOAAAAOOOAAAAAAAOOOOOO--OOOAAAAAOOAAAOOOOOOAAAOAAAAAAA------------------------------------------------------------------------------------------------------------------AAAAAAAAAAOOAAAOOOAAOOOOOOOOOAAAAAAAOAAAAAAOOOOOOOAAAAOOOAAAOAAOOOOOOAOOOOAA--OOAAAAAAAOAAAAOAAAAO--OAA---AAAOOOAAAAOAAAOOOOOAOOOAAAOOOAAAOOOAAAAAAOOOOOOOOOAAAAAAAAAOOOOAOOOOOOOOOAAOOOAAAAAOAA----------OAAAAAOOAAAAAAAAOO-------OAAAAAOOOOOOOOOAAAAAOOOAOOOOOOAOOAAAAAAOAAAOOO',
    rehearsal: '-------------------------------------------------------------------------------------------------------O--AAAOAAAAOOAAAA---OOAAAAOOAAAOAAAOOOOOAOO-OOOOAAOOAAAAAO--AAAAOAO--OAAAAAAAAOOOOAAAO---OAA---OOOAAAOOAAAAOOOOAAAAAOO-OOOAAAAAAAOOOAAOOAOOAAOO-OOOOAAAOAAAOOAAAOOOAAAOOOOAAAAOOOOOOOOOAAOAAAAAO-----OAAAAAAAAAO-OAAOOOAAOOOOAAAOAAAAAOOAAAOOOOAAAOO---OOAAOOAAOOAAAAAOOOOAAAAOOOAOAAAAAAAAAOOOOAAAO------AAOOAOOOOAAAAOOOAAAA-OAAOOOOAAAAOO--OAAAAAAAAOOAAAAAOOOOO-OOAAAAAOOAOO-OAAAAAOOOOAAOOAOAAAAAAO--OOOO-OOOOAOOOAAOOOOAAAAAAAOOAOOOAAAO-OO-OAAOOAAAAOOAAAAAAOOO--OAAAAOOOOOAAOOAAAOOAAAAO--OOOAAAOOAAAOOAOOAOAAOOAOOAOOAA--AAAO-OOAA--AAOAAO-O-OAO--AAAO-AAAAOOOAOAA-OA--AO--AAAO--OAO--AAOAA--O--AAO-AAA--AAAOO-OAOOOOOAAAAO-OAAAAOOOOOOOOAAAAOO--OAAAOOAAAAOOAAOAAOOOOO--OAAAAOOAOO-OAAAAAAO-OAAOOOOAAAOAAO--OAAOOAAAOAAOOOOOAAOOAAAOAAOOAAOOAAAAOOOOOAAOAAAO--OAAAOOAOOAO-OAAAAO-OAAAAOOAAOOOAAAAAOOOOOOOOOAAAOOOOOAAAAAOOOOAAOOAAOOAAAAAAAAOOOOOOOOOOAOOAAOOAAAAAAAAOOOOO-OO-OAAAAO-OAAAAOOOOOOOAAAAAOO---AAOOAAAOOOAAAAA',
    bloom: '-----------------------------------------------------------------------------------AAAAOAAAAAAAO----AAAAAOOOAAAAAO-A---------AAOAAAAAAAAO---AAOOAA--AAAAAO-OO-----OAAAAAAAAAOOOO--OOAAAAAO--AAAAAAOAO------OOAAAOOOAAAAO--OAAAAAAAOOAAAAAAOOO--OOOOAAAO---OAAAOO--AAAO-OAOOAAAAAAAOO-----OOAAAAAAAAAOOOAAOAAOO-OOOO-AAAAOAAAAOOOOOOAAAAOOOO--AAAOOAAAAAAAAAOOOOOOOAAAAOOOAOOAAAOAAO--AAAOOAAAOOAAAOOAAOOOOOAAAOAOOOAOAAOOOOOOAAAOOOAOOOOOAAAAAAAOOOOO---OAAAAAOOAAOOOAAAAOAAAAAOOOOOAAAAAOOO---------------------------------------------------------------------------------------OOAAAAAAAAO-OAAAAAOOOAAOOOOAAAAAOO---OAAAAAOOAAA-OAAAOOOOOAAAAAAOAAO-OAAAAAOAO--OAAAAOOOOOAAAOOAAAAOOOAAOOAOOOOAAAAOOOOOOAAAAAOOOOAAAOOAAAAOAAAOOOOOOOOAAAOOOOOOOOAAOOAAAOAAAAOOOOOOOOAOOAAAAAAOOOOO-OAAAAOOOOAOOOAAAOOOAOOAAAOOOAAAAAAAAAOOOOAOOOOOOAOOAOOOAAAAAAOOOOOO-OAAAAAAAAOAOAAOOOOOOOOOOOOAAAAOAAAAAOOOOOOAAAAAAAAO-OAAOOOOOAOOOOAAAOOOAAOOOOAAOO-OAAAAAAOOAOOOAAA-------------------OAOAOAAAAOAAAAOOAOAOOOOAO--OAOOAOAAAAA',
    rondo: '---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------AAAAOOOOAAAAOOAAAOOOAOOOOOAAAAOAAAAAAAAOOOAOOOOOOOOAAAAAAAAAAOOOOAOOO-OAAOOOAAAOOOOOAAOAOOOOOAAO--OAAO--OAAAAOOAOOOOAAAAAAOOAAAAAAAOOOOOOOOOOAAAAOOAO-OOOAAOAAOAOAAAAOOOAAAOAAAAO-OAOOOOAAAAAAO----AAAAAOAAAAAOAAA--OAAOOOAAAAOOOOOOOAAAAO-OOOOAAAAAAAOO-OOOAAAAAAAAOOOOAAOOOAAAAAAAAO--OAAAAAAAOOOOOOOOOOAAAAAAOOAAOOOOOOOAAOOOAAAOOOAAAAOAAAOOOAAOOAAOOOAOOAAAAAOOOOO-OAAAAOOAOO-OAAAOOAAAAOOOAOAAAAOOOOAAOO--OAAAAAAOOOAAAOAOAAOOOOAAAOOOAAAOOOOOOAAAOOOOOOAAAAOOOOOOOOAOOAAAOOOOAAAOOOAAAOOOAAAAOOAOAAAAAAOOOOOOOOOOOOOOAAAAAOOOOAAAAOOOAAOAOOOAAOOAAAAOOOOOOOOOAAAAAOO---OAAAAAAAAOAAOAAO-OOAAOOAAAOOOOOOOOOAAAOOOAAAOAAAAAAAOOOOOOAAAOAAAAOOOOAOO-OAAAAAAAO---AAAAAAAAOOOAOAAOOAAOOAAOOOAAOOOOOOAAAAAOAAOOOAAOAAAAAAOOOAOOAOOOOOOOOAAAOOAAOOOOAAAAAOAOOO-OAAAAOOOOAOOAAAOOAAAOAAAOOO-OAAAOOAOOOOOOAAOOAAOOAAAAAOOOOAAO-OOOAAAAOOOOOOAO---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------AAAAAO-OO--AAAOAOAA----OAAAOOO-OOOAAAOOO-----OAAAAOOOOO-OAAAAAAAOOO--AAAAOOOOO--AAAAAOOOO--OAAAAAAOO--OAAAAOOAOO--AAAAOOOOO-OAAAAOOOOOOOAAAOOOOOOOOAAAOOOOOAAOOOOOOAAAAAOAAAOO--OAOAAAAAAOOOOOOOAOOOOAAAOOAAOOOOOOOOOAAAAOOOOOOAOAAOAAOOAAOOAAOOOOOOOAAAAOAOOOOOOAAAAAAAO--OAAAOOAAOOOOAAAAAOOOOOOAAOOOOAAAOAAAOOAAAOOOAAAOOOOAAAAAAAAAAO-OOOAAOAOAOOOAAOAAAAAOOOOOAAAAAO--OOOOAAAAOOOOOAAAO-OAAAOOAAAOOOOOOOOAAAAAAOOOOOOAO'
  };
  api.tiene = id => JUEGA.includes(id); // canciones que ya se juegan con la Zetta 3D
  let TODO = new WeakMap(), D = null, pide = null, IMGS = null, gl2 = null, lienzo = null;
  const foto = n => new Promise((y, x) => { const i = new Image(); i.onload = () => i.decode().then(() => y(i), () => y(i)); i.onerror = x; i.src = `z3/${n}.webp` });
  api.carga = () => pide ??= (async () => {
    const baja = u => fetch(u).then(r => { if (!r.ok) throw Error(u); return r.arrayBuffer() }), gr = api.modo === 1 && !modesto() ? Promise.all([baja('z3/malla.bin'), foto('zetta_g'), foto('relieve_g')]).catch(() => null) : null, [mb, zg, rg] = await gr || [], [b, z, c, re] = await Promise.all([fetch('z3/zetta.bin').then(r => { if (!r.ok) throw Error('bin'); return r.arrayBuffer() }), zg || foto('zetta'), foto('caras'), rg || foto('relieve')]);
    const n = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), T = { '<i2': Int16Array, '<u2': Uint16Array, '|i1': Int8Array, '|u1': Uint8Array, '<f4': Float32Array }, d = {};
    for (const [k, t, o, s] of h.cab) d[k] = new T[t](b, 4 + n + o, s); if (mb) { const n2 = new DataView(mb).getUint32(0, true), h2 = JSON.parse(new TextDecoder().decode(new Uint8Array(mb, 4, n2))); for (const [k, t, o, s] of h2.cab) d[k] = new T[t](mb, 4 + n2 + o, s); h.ni = h2.ni; h.esc = h2.esc } api.detalle = !!mb; IMGS = [z, c, re]; D = { h, d }; TODO = new WeakMap(); inicia(); return api.ok = true;
  })().catch(e => { console.warn('Zetta 3D:', e); pide = null; return api.ok = false });

  /* ---- Matemáticas: cada hueso es [9 de giro por filas, 3 de lugar] ---- */
  const mul = (a, b) => { const r = new Float64Array(12); for (let i = 0; i < 3; i++) { for (let j = 0; j < 3; j++) r[i * 3 + j] = a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j]; r[9 + i] = a[i * 3] * b[9] + a[i * 3 + 1] * b[10] + a[i * 3 + 2] * b[11] + a[9 + i] } return r };
  const punto = (a, x, y, z) => [a[0] * x + a[1] * y + a[2] * z + a[9], a[3] * x + a[4] * y + a[5] * z + a[10], a[6] * x + a[7] * y + a[8] * z + a[11]];
  const fila = l => Float64Array.from([l[0], l[1], l[2], l[4], l[5], l[6], l[8], l[9], l[10], l[3], l[7], l[11]]);
  const giroX = (a, c) => { const s = Math.sin(a), k = Math.cos(a), R = Float64Array.from([1, 0, 0, 0, k, -s, 0, s, k, 0, 0, 0]); const p = punto(R, -c[0], -c[1], -c[2]); R[9] = p[0] + c[0]; R[10] = p[1] + c[1]; R[11] = p[2] + c[2]; return R };
  let G, cad, piel, vis;
  function inicia() {
    const { h, d } = D; G = Array.from({ length: h.nh }, () => new Float64Array(12)); piel = new Float32Array(h.nh * 12); vis = new Float64Array(h.fij.length * 7);
    cad = h.cad.map((c, i) => ({ p: c.p, b: c.b, l: c.l.map(fila), t: c.t, P: null, O: null, arete: i === 5 || i === 6, k: i < 5 ? 260 : i > 6 ? 200 : 120, am: i < 5 ? .975 : .968 })); est.cap = null;
  }
  const est = { act: null, ant: null, fade: 1, cara: 'normal', cap: null, guino: 0, parp: 2, t: 0 };
  function lee(c, t, w) { // suma el cuadro t (segundos) del baile c con peso w
    const A = D.d['A' + c], N = D.h.an[c], n = D.h.fij.length, x = Math.max(0, Math.min(N - 1.001, t * 30)), i = x | 0, f = x - i, a = i * n * 7, b = a + n * 7;
    for (let j = 0; j < n * 7; j += 7) {
      let s = 0; for (let k = 0; k < 4; k++) s += vis[j + k] * A[a + j + k]; const g = s < 0 ? -w : w;
      for (let k = 0; k < 7; k++) vis[j + k] += (A[a + j + k] * (1 - f) + A[b + j + k] * f) * (k < 4 ? g : w);
    }
  }
  const quieta = t => 7.1 + 1.05 * (1 - Math.cos(t * .9)); // de pie, respirando
  /* Entradas al escenario, al azar y sin repetir hasta que salen todas. Terminan en el pulso EN y ahí empieza a bailar.
     I = desde la izquierda, D = desde la derecha */
  const EN = 2, ENTRADAS = ['caminaI', 'caminaD', 'correI', 'correD', 'cielo'], VEL = 3.6, FRENA = .5, CAE = 2.6; let bolsa = [], ultima = '';
  function sortea() { if (!bolsa.length) { do { bolsa = ENTRADAS.map(e => [Math.random(), e]).sort((a, b) => a[0] - b[0]).map(e => e[1]) } while (bolsa.at(-1) === ultima) } return ultima = bolsa.pop() }
  const lim = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), suav = x => { x = lim(x); return x * x * (3 - 2 * x) };
  api.entra = false;
  function entrada(s) {
    const T = (s.beat - EN) / s.bps, e = est.ent, v = s.toca && !s.lost && !s.calm && !s.menu && T < 1.2 && e; est.x = est.y = est.vx = est.vy = est.gira = est.incl = 0; est.ve = 1; est.T = v ? T : 9; api.entra = v && T < 0; if (!v) return;
    const d = e.endsWith('D') ? 1 : -1; est.d = d;
    if (e.startsWith('camina')) { const W = d < 0 ? 2.45 : 4.65, W0 = W - 2.45, t = T + W, A = D.h.avance, en = x => { const i = lim(x * 30, 0, A.length - 1.001), k = i | 0; return A[k] + (A[k + 1] - A[k]) * (i - k) }; est.tc = Math.max(W0, t); est.x = d * Math.max(0, en(W) - en(lim(t, W0, W))); est.gira = -d * (1 - suav((T + .45) / .9)) * 1.35; est.ve = lim((t - W0 + .1) / .45); est.vx = T < 0 ? d * 3 : 0 }
    else if (e.startsWith('corre')) { est.x = d * (T >= 0 ? 0 : T > -FRENA ? VEL * FRENA / 2 * (T / FRENA) ** 2 : VEL * (FRENA / 2 - FRENA - T)); est.gira = -d * (1 - suav((T + .4) / .75)) * 1.38; est.ve = lim((T + 1.9) / .3); const f = lim((T + FRENA) / .16) * (1 - suav((T + .1) / .5)); est.incl = d * (T < 0 ? .13 * (1 - lim((T + FRENA) / .16)) : 0) - d * .2 * f; est.vx = T < -FRENA ? d * 24 : T < 0 ? -d * 30 : 0 }
    else { const q = lim(-T / CAE); est.y = 3.4 * q ** 1.7; est.gira = Math.PI * 2 * q ** 1.6; est.ve = lim((T + CAE) / .3); est.vy = T < 0 ? 46 * q ** .7 : T < .3 ? -14 : 0 }
  }
  function clip(s) { // qué baile toca ahora: { id, c, t }
    const b = s.beat;
    if (s.lost) return { id: 'fin', c: 'll', t: 0, llora: 1, libre: 1 }; if (s.over) return { id: 'gana', c: 'vi', t: Math.min(6.5, (s.now - s.fin) / 1000 * 1.15 + .35), libre: 1 };
    const T = est.T, e = est.ent || ''; if (T < 1.2) {
      if (e.startsWith('camina') && T < 0) return { id: 'entra', c: 'ca', t: est.tc, v: 1, libre: 1 }; if (e.startsWith('corre') && T < -.3) return { id: 'entra', c: 'co', t: ((T + 12) * .62) % (19 / 30), v: .62 };
      if (e === 'cielo' && T < .5) return T < -.05 ? { id: 'entra', c: 'ci', t: (T + 12) % 2, v: 1 } : { id: 'pisa', c: 'll', t: .38 * Math.sin(Math.PI * (T + .05) / .55), v: 0, ya: 1 };
    } if (b < 0 || !s.toca) return { id: 'quieta', c: 'vi', t: quieta(est.t), libre: 1 };
    const so = SOLO[s.song]; if (so && b >= so.a && b < so.b) return { id: 'solo', c: so.c, t: ((b - so.a) % so.n) * 60 / so.bpm, q: b - so.a, v: s.bps * 60 / so.bpm };
    const L = s.hot ? [SUPER[s.song]] : PASOS[s.song], tot = L.reduce((a, p) => a + p.n, 0), v = s.hot ? b - s.hot0 : b; let u = ((v % tot) + tot) % tot, i = 0; while (u >= L[i].n) u -= L[i++].n; const p = L[i];
    return { id: s.song + (s.hot ? 'S' : 'N') + Math.floor(v / tot) + '_' + i, c: p.c, t: p.t + (u % (p.per || 999)) * 60 / p.bpm, v: s.bps * 60 / p.bpm };
  }
  api.paso = (s, dt) => { // s: { song, beat, bps, clk, hot, hot0, vida, lost, over, fin, now, calm, z, toca }
    const h = D.h; est.t += dt; est.song = s.song; entrada(s); const c = clip(s); if (c.llora) { est.ll = est.act?.id === 'fin' ? est.ll + dt : 0; c.t = est.ll < .8 ? est.ll : .8 + (est.ll - .8) % 4 }
    if (!est.act || est.act.id !== c.id) { if (est.act) { est.ant = est.act; est.fade = 0 } } est.act = c; est.fade = Math.min(1, est.fade + dt / (c.libre ? .45 : c.ya ? .16 : .28));
    vis.fill(0); const e = est.fade, w = e * e * (3 - 2 * e); if (w < 1 && est.ant) { est.ant.t += dt * (est.ant.v || .4); lee(est.ant.c, est.ant.t, 1 - w) } lee(c.c, c.t, w);
    h.fij.forEach((b, i) => { const j = i * 7; let [x, y, z, q] = [vis[j], vis[j + 1], vis[j + 2], vis[j + 3]]; const m = 1 / Math.hypot(x, y, z, q); x *= m; y *= m; z *= m; q *= m; const g = G[b], k = 2.5 / 32767; g[0] = 1 - 2 * (y * y + z * z); g[1] = 2 * (x * y - z * q); g[2] = 2 * (x * z + y * q); g[3] = 2 * (x * y + z * q); g[4] = 1 - 2 * (x * x + z * z); g[5] = 2 * (y * z - x * q); g[6] = 2 * (x * z - y * q); g[7] = 2 * (y * z + x * q); g[8] = 1 - 2 * (x * x + y * y); g[9] = vis[j + 4] * k; g[10] = vis[j + 5] * k; g[11] = vis[j + 6] * k });
    est.voltea = (est.voltea || 0) + ((s.lost ? .45 : 0) - (est.voltea || 0)) * Math.min(1, dt * 4); const vu = est.gira + est.voltea; if (Math.abs(vu) > .001) { const s_ = Math.sin(vu), c_ = Math.cos(vu), R = Float64Array.from([c_, 0, s_, 0, 1, 0, -s_, 0, c_, 0, 0, 0]); for (const i of h.fij) G[i] = mul(R, G[i]) }
    // Fallo: se va de lado un momento
    const tro = s.z && s.z.a === 'tropiezo' ? 1 - Math.min(1, (s.now - s.z.t) / 700) : 0; est.lado = tro > 0 && !s.calm ? Math.sin(tro * Math.PI) * .14 : 0; est.lado += est.incl;
    fisica(Math.min(.12, dt)); caras(s, dt);
    const { L } = D.d; for (let b = 0; b < h.nh; b++) { const g = G[b], l = b * 12; for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) piel[l + i * 4 + j] = g[i * 3] * L[l + j] + g[i * 3 + 1] * L[l + 4 + j] + g[i * 3 + 2] * L[l + 8 + j] + (j === 3 ? g[9 + i] : 0) }
  };
  function fisica(dt) {
    const h = D.h, cap = h.cap.map(([a, b, r]) => [G[a][9], G[a][10], G[a][11], G[b][9], G[b][10], G[b][11], r]), n = dt > 0 ? Math.max(1, Math.ceil(dt / .0085)) : 0, C0 = est.cap || cap, H = dt / (n || 1), am = H / (1 / 180);
    for (const c of cad) {
      const R = c.l.map(l => mul(G[c.p], l)), o1 = R.map(r => [r[9], r[10], r[11]]); o1.push(punto(G[c.p], ...c.t)); const N = o1.length, len = o1.slice(1).map((p, i) => Math.hypot(p[0] - o1[i][0], p[1] - o1[i][1], p[2] - o1[i][2]));
      if (!c.P || Math.hypot(c.P[0][0] - o1[0][0], c.P[0][1] - o1[0][1]) > .6) { c.P = o1.map(p => [...p]); c.O = o1.map(p => [...p]); c.o = o1 }
      const P = c.P, O = c.O, roce = Math.pow(c.am, am);
      for (let k = 1; k <= n; k++) {
        const f = k / n;
        for (let i = 0; i < N; i++) { const p = P[i], q = O[i], r = c.k * (1 - .88 * i / (N - 1)) * H * H; for (let j = 0; j < 3; j++) { const ob = c.o[i][j] + (o1[i][j] - c.o[i][j]) * f, v = (p[j] - q[j]) * roce; q[j] = p[j]; p[j] = i ? p[j] + v + (ob - p[j]) * Math.min(1, r) + (j === 1 ? -1.2 + (c.arete ? 0 : est.vy || 0) : j === 2 ? (c.arete ? 0 : -1.1) : c.arete ? 0 : est.vx || 0) * H * H : ob } }
        for (let i = 1; i < N; i++) { const p = P[i], q = O[i], tope = (c.arete ? .03 : .34) * i / (N - 1); let x = p[0] - c.o[i][0] - (o1[i][0] - c.o[i][0]) * f, y = p[1] - c.o[i][1] - (o1[i][1] - c.o[i][1]) * f, z = p[2] - c.o[i][2] - (o1[i][2] - c.o[i][2]) * f; const l = Math.sqrt(x * x + y * y + z * z); if (l > tope) { const m = tope / l - 1; p[0] += x * m; p[1] += y * m; p[2] += z * m; for (let j = 0; j < 3; j++) q[j] += (p[j] - q[j]) * .5 } } // nunca se aleja demasiado: si el equipo se traba, no sale volando
        if (!c.arete) for (let i = 2; i < N; i++) { const p = P[i]; for (let q = 0; q < cap.length; q++) {
          const A = C0[q], B = cap[q], a0 = A[0] + (B[0] - A[0]) * f, a1 = A[1] + (B[1] - A[1]) * f, a2 = A[2] + (B[2] - A[2]) * f, b0 = A[3] + (B[3] - A[3]) * f - a0, b1 = A[4] + (B[4] - A[4]) * f - a1, b2 = A[5] + (B[5] - A[5]) * f - a2, bb = b0 * b0 + b1 * b1 + b2 * b2;
          let u = Math.max(0, Math.min(1, ((p[0] - a0) * b0 + (p[1] - a1) * b1 + (p[2] - a2) * b2) / bb)), x = p[0] - a0 - u * b0, y = p[1] - a1 - u * b1, z = p[2] - a2 - u * b2, l = Math.sqrt(x * x + y * y + z * z); if (l > B[6] + .02) continue;
          const o = o1[i]; u = Math.max(0, Math.min(1, ((o[0] - a0) * b0 + (o[1] - a1) * b1 + (o[2] - a2) * b2) / bb)); const lo = Math.min(B[6] + .02, Math.hypot(o[0] - a0 - u * b0, o[1] - a1 - u * b1, o[2] - a2 - u * b2)); if (l >= lo) continue; const m = (lo - l) / (l + 1e-6); p[0] += x * m; p[1] += y * m; p[2] += z * m } }
        if (!c.arete) for (let i = 1; i < N; i++) if (P[i][1] < .03) { P[i][1] = .03; O[i][0] += (P[i][0] - O[i][0]) * .4; O[i][2] += (P[i][2] - O[i][2]) * .4 } // se arrastran en el piso
        for (let i = 1; i < N; i++) { const a = P[i - 1], b = P[i], x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2], m = len[i - 1] / (Math.sqrt(x * x + y * y + z * z) + 1e-9); b[0] = a[0] + x * m; b[1] = a[1] + y * m; b[2] = a[2] + z * m }
      }
      c.o = o1;
      c.b.forEach((b, i) => { // orienta cada hueso hacia el siguiente punto
        const l = len[i], ax = (o1[i + 1][0] - o1[i][0]) / l, ay = (o1[i + 1][1] - o1[i][1]) / l, az = (o1[i + 1][2] - o1[i][2]) / l, bx = (P[i + 1][0] - P[i][0]) / l, by = (P[i + 1][1] - P[i][1]) / l, bz = (P[i + 1][2] - P[i][2]) / l, vx = ay * bz - az * by, vy = az * bx - ax * bz, vz = ax * by - ay * bx, k = 1 / Math.max(.02, 1 + ax * bx + ay * by + az * bz);
        const Q = Float64Array.from([1 - k * (vy * vy + vz * vz), -vz + k * vx * vy, vy + k * vx * vz, vz + k * vx * vy, 1 - k * (vx * vx + vz * vz), -vx + k * vy * vz, -vy + k * vx * vz, vx + k * vy * vz, 1 - k * (vx * vx + vy * vy), 0, 0, 0]), g = mul(Q, R[i]); g[9] = P[i][0]; g[10] = P[i][1]; g[11] = P[i][2]; G[b] = g;
      });
    }
    est.cap = cap;
  }
  function caras(s, dt) {
    est.parp -= dt; if (est.parp < -.12) est.parp = 1.8 + Math.random() * 2.6; const z = s.z, a = z && s.now - z.t < z.dur ? z.a : '', v = (VOZ[s.song] || '')[Math.floor(s.clk / .08)];
    if (s.lost) est.cara = est.ll < .35 ? 'triste' : est.t % .28 < .14 ? 'llora' : 'llora2'; else if (est.T < .5) { const e = est.ent, T = est.T, p = est.parp < 0 ? 'parpadeo' : ''; est.cara = e === 'cielo' ? (T < -1.1 ? 'sonrisa' : T < 0 ? 'feliz' : 'guino') : e.startsWith('corre') ? (T < -FRENA ? 'feliz' : T < .15 ? 'canta_o' : 'guino') : (t => t > .95 && t < 2.4)(T + 2.45) ? 'feliz' : p || 'sonrisa' } else if (s.over) est.cara = (s.now - s.fin) % 2600 < 1900 ? 'feliz' : 'guino'; else if (a === 'tropiezo') est.cara = 'triste'; else if (a === 'salto' && s.toca) est.cara = 'guino';
    else if (s.clk >= 0 && v === 'A') est.cara = 'canta'; else if (s.clk >= 0 && v === 'O') est.cara = 'canta_o'; else est.cara = est.parp < 0 ? 'parpadeo' : s.hot && s.beat % 8 < 5 ? 'feliz' : s.vida < 25 ? 'triste' : 'sonrisa';
  }

  /* ---- Dibujo ---- */
  // Luz principal: arriba, a su derecha y al frente. De ahí salen el sombreado y las sombras que ella se proyecta
  const KEY = (v => v.map(x => x / Math.hypot(...v)))([-.46, .74, .62]), DER = (v => v.map(x => x / Math.hypot(...v)))([KEY[2], 0, -KEY[0]]), ARR = [KEY[1] * DER[2] - KEY[2] * DER[1], KEY[2] * DER[0] - KEY[0] * DER[2], KEY[0] * DER[1] - KEY[1] * DER[0]], v3 = a => `vec3(${a.map(x => x.toFixed(5)).join()})`;
  const VS = sombra => `#version 300 es
precision highp float;precision highp int;layout(location=0)in vec4 p;layout(location=1)in vec4 n;layout(location=2)in vec2 u;layout(location=3)in uvec4 b;layout(location=4)in vec4 w;layout(location=5)in vec3 f;layout(location=6)in vec2 a;
uniform highp sampler2D H;uniform vec3 k;uniform vec4 caja;uniform float lado;out vec2 v,ao;out vec3 N,c,Q,so;
vec3 luz(vec3 P){vec3 d=P-vec3(0.,1.12,0.);return vec3(dot(d,${v3(DER)}),dot(d,${v3(ARR)}),-dot(d,${v3(KEY)}))/1.55;}
void main(){vec4 A=vec4(0),B=A,C=A;for(int i=0;i<4;i++){int j=int(b[i])*3;A+=w[i]*texelFetch(H,ivec2(j,0),0);B+=w[i]*texelFetch(H,ivec2(j+1,0),0);C+=w[i]*texelFetch(H,ivec2(j+2,0),0);}
 vec4 q=vec4(p.xyz*k.x,1);vec3 P=vec3(dot(A,q),dot(B,q),dot(C,q));N=normalize(vec3(dot(A.xyz,n.xyz),dot(B.xyz,n.xyz),dot(C.xyz,n.xyz)));
 float s=sin(lado),o=cos(lado);P.xy=mat2(o,s,-s,o)*P.xy;N.xy=mat2(o,s,-s,o)*N.xy;
 ${sombra ? 'gl_Position=vec4(luz(P),1);' : 'float e=6./(6.-P.z);vec2 S=vec2(P.x*e,(P.y-.5)*e+.5);S=(S-caja.xy)*caja.zw*2.-1.;S+=normalize(N.xy+1e-5)*k.yz;gl_Position=vec4(S.x,-S.y,-P.z*.4,1);so=luz(P+N*.016)*.5+.5;'}v=u;c=f;Q=P;ao=a;}`;
  const FN = `#version 300 es
precision mediump float;void main(){}`;
  /* Salen dos imágenes: color, y datos para las luces del escenario (dirección de la superficie, sombra y brillo).
     sol=1: color limpio, lo ilumina luces.js. sol=0: ya iluminada, para menús y escenario sin luces */
  const FS = `#version 300 es
precision highp float;precision highp sampler2DShadow;in vec2 v,ao;in vec3 N,c,Q,so;layout(location=0)out vec4 o;layout(location=1)out vec4 g;uniform sampler2D T,C,R;uniform sampler2DShadow M;uniform float cel,borde,sol,ve;uniform vec3 fr,tono,nc;uniform vec4 ne;
void main(){vec3 t=texture(T,v).rgb,m=texture(R,v).xyz*2.-1.,dx=dFdx(Q),dy=dFdy(Q);vec2 a=dFdx(v),b=dFdy(v);a.y=-a.y;b.y=-b.y;float ca=0.;
 if(c.z>.97&&c.x>0.&&c.x<1.&&c.y>0.&&c.y<1.){vec4 e=texture(C,vec2((mod(cel,4.)+c.x)*.25,(floor(cel/4.)+c.y)/3.));t=t*(1.-e.a)+e.rgb;vec2 q=smoothstep(vec2(0),vec2(.12),c.xy)*smoothstep(vec2(1),vec2(.88),c.xy);ca=q.x*q.y;}
 vec3 n0=normalize(N);if(borde>.5){if(c.z>.4&&c.x>.05&&c.x<.95&&c.y>.05&&c.y<.95)discard;o=vec4(t*.28+vec3(.18,.115,.26)*(1.-sol*.55),1)*ve;g=vec4(n0.xy*.5+.5,.3,0)*ve;return;}
 if(n0.z<-.12)n0=-n0;vec3 p2=cross(dy,n0),p1=cross(n0,dx),X=p2*a.x+p1*b.x,Y=p2*a.y+p1*b.y;float q=1./sqrt(max(max(dot(X,X),dot(Y,Y)),1e-20)),fu=(1.-ca)*.85;vec3 n=normalize((X*m.x+Y*m.y)*q*fu+n0*max(m.z,.25));n=normalize(mix(n,fr,ca*.6));
 float s=0.;for(int i=0;i<4;i++)s+=texture(M,so+vec3(vec2(i&1,i>>1)*2.-1.,0.)*vec3(.0011,.0011,0.));s*=.25;s=mix(s,1.,ca*.35);
 float l=dot(n,${v3(KEY)}),li=smoothstep(.0,.26,l)*s,A=mix(smoothstep(.02,.62,ao.x),1.,ca);
 float oro=smoothstep(.27,.4,t.r-t.b)*smoothstep(.3,.5,t.r),tela=smoothstep(.1,.25,t.g-t.r),pe=ao.y,h=max(dot(n,normalize(${v3(KEY)}+vec3(0,0,1))),0.),y=mix(n0.y,n.y,.45);
 float br=pe*(exp(-pow((y-.42)/.1,2.))+.4*exp(-pow((y-.12)/.06,2.)))*smoothstep(.15,.7,n.z)*.85;br=max(br,oro*(pow(h,14.)*1.2+.12));br=max(br,tela*pow(h,22.)*.6);br=max(br,(1.-pe)*(1.-ca)*(1.-tela)*pow(h,46.)*.4);br*=(.25+.75*li)*A;
 if(sol>.5){o=vec4(t,1)*ve;g=vec4(n.xy*.5+.5,li*(.55+.45*A)*.62+A*.38,min(br,1.))*ve;return;}
 float pi=smoothstep(.1,.2,t.r-t.b)*(1.-oro);vec3 z=pow(t,vec3(1.28))*mix(vec3(.62,.58,.90),vec3(.86,.64,.74),pi);z=mix(z,t*1.01,li);z*=mix(mix(vec3(.52,.46,.74),vec3(.8,.56,.66),pi),vec3(1),A);
 float f=smoothstep(.5,.95,1.-max(n.z,0.));z+=tono*.5*f*clamp(n.y*.6+.55,0.,1.)*(.35+.65*A);z+=br*vec3(1.,.97,.93)*.26;
 {vec3 d=ne.xyz-Q;float r=dot(d,d);z+=(t*.75+.06)*nc*ne.w*max(dot(n,normalize(d))*.8+.2,0.)*.72/(1.+r*7.);}
 {float m=max(z.r,max(z.g,z.b));if(m>.86)z*=(.86+.14*(1.-exp((.86-m)*4.)))/m;}z=min(z,1.);o=vec4(z,1)*ve;g=vec4(0);}`;
  const SM = 1024, CAJA = { x: 1.2, y0: -.045, y1: 2.5 };
  function monta(g) { // recursos de un contexto WebGL2
    const { h, d } = D, hace = (vs, fs) => { const p = g.createProgram(); for (const [t, s] of [[g.VERTEX_SHADER, vs], [g.FRAGMENT_SHADER, fs]]) { const x = g.createShader(t); g.shaderSource(x, s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS) && !g.isContextLost()) throw Error(g.getShaderInfoLog(x)); g.attachShader(p, x) } g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) throw Error(g.getProgramInfoLog(p));
      const u = {}; for (const k of ['H', 'T', 'C', 'R', 'M', 'k', 'caja', 'lado', 'cel', 'borde', 'sol', 've', 'fr', 'tono', 'nc', 'ne']) u[k] = g.getUniformLocation(p, k); return { p, u } }, { p, u } = hace(VS(0), FS), som = hace(VS(1), FN);
    const va = g.createVertexArray(); g.bindVertexArray(va);
    const at = (i, a, n, t, norm, ent) => { g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, a, g.STATIC_DRAW); g.enableVertexAttribArray(i); ent ? g.vertexAttribIPointer(i, n, t, 0, 0) : g.vertexAttribPointer(i, n, t, norm, 0, 0) };
    const N = d.p.length / 3, p4 = new Int16Array(N * 4), f4 = new Float32Array(N * 3); for (let i = 0; i < N; i++) { for (let j = 0; j < 3; j++) { p4[i * 4 + j] = d.p[i * 3 + j]; f4[i * 3 + j] = d.f[i * 3 + j] / 16000 } }
    at(0, p4, 4, g.SHORT, true); at(1, d.n, 4, g.BYTE, true); at(2, d.u, 2, g.UNSIGNED_SHORT, true); at(3, d.b, 4, g.UNSIGNED_BYTE, false, true); at(4, d.w, 4, g.UNSIGNED_BYTE, true); at(5, f4, 3, g.FLOAT, false); at(6, d.a, 2, g.UNSIGNED_BYTE, true); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ELEMENT_ARRAY_BUFFER, d.i, g.STATIC_DRAW); g.bindVertexArray(null);
    const par = (a, b) => { for (const [k, v] of [[g.TEXTURE_MIN_FILTER, a], [g.TEXTURE_MAG_FILTER, b], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, k, v) };
    const im = i => { const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL, g.NONE); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, i); g.generateMipmap(g.TEXTURE_2D); par(g.LINEAR_MIPMAP_LINEAR, g.LINEAR); return t }; g.activeTexture(g.TEXTURE0);
    const T = im(IMGS[0]); { const x = g.getExtension('EXT_texture_filter_anisotropic'); if (x) g.texParameterf(g.TEXTURE_2D, x.TEXTURE_MAX_ANISOTROPY_EXT, 4) } const C = im(IMGS[1]); g.texParameterf(g.TEXTURE_2D, g.TEXTURE_MAX_LOD, 2); const R = im(IMGS[2]);
    const sm = g.createTexture(), sf = g.createFramebuffer(); g.bindTexture(g.TEXTURE_2D, sm); g.texStorage2D(g.TEXTURE_2D, 1, g.DEPTH_COMPONENT24, SM, SM); par(g.LINEAR, g.LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_COMPARE_MODE, g.COMPARE_REF_TO_TEXTURE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_COMPARE_FUNC, g.LEQUAL); g.bindFramebuffer(g.FRAMEBUFFER, sf); g.framebufferTexture2D(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.TEXTURE_2D, sm, 0); g.drawBuffers([g.NONE]); g.readBuffer(g.NONE);
    const H = g.createTexture(); g.bindTexture(g.TEXTURE_2D, H); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA32F, h.nh * 3, 1, 0, g.RGBA, g.FLOAT, null); par(g.NEAREST, g.NEAREST); return { p, u, som, sm, sf, va, T, C, R, H, par, w: 0, h: 0, muestras: Math.min(4, g.getParameter(g.MAX_SAMPLES)) };
  }
  function tamano(g, o, w, h) {
    if (o.w === w && o.h === h) return; if (o.w) { for (const k of ['f', 'r', 'rn']) g.deleteFramebuffer(o[k]); for (const k of ['c', 'd', 'z']) g.deleteRenderbuffer(o[k]); g.deleteTexture(o.t); g.deleteTexture(o.n) } o.w = w; o.h = h;
    o.t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, o.t); g.texStorage2D(g.TEXTURE_2D, 5, g.RGBA8, w, h); o.par(g.LINEAR_MIPMAP_LINEAR, g.LINEAR); o.r = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, o.r); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, o.t, 0);
    o.n = g.createTexture(); g.bindTexture(g.TEXTURE_2D, o.n); g.texStorage2D(g.TEXTURE_2D, 1, g.RGBA8, w, h); o.par(g.LINEAR, g.LINEAR); o.rn = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, o.rn); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, o.n, 0);
    o.f = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, o.f); for (const [k, f, a] of [['c', g.RGBA8, g.COLOR_ATTACHMENT0], ['d', g.RGBA8, g.COLOR_ATTACHMENT1], ['z', g.DEPTH_COMPONENT24, g.DEPTH_ATTACHMENT]]) { o[k] = g.createRenderbuffer(); g.bindRenderbuffer(g.RENDERBUFFER, o[k]); g.renderbufferStorageMultisample(g.RENDERBUFFER, o.muestras, f, w, h); g.framebufferRenderbuffer(g.FRAMEBUFFER, a, g.RENDERBUFFER, o[k]) }
    g.drawBuffers([g.COLOR_ATTACHMENT0, g.COLOR_ATTACHMENT1]); if (g.checkFramebufferStatus(g.FRAMEBUFFER) !== g.FRAMEBUFFER_COMPLETE && !g.isContextLost()) throw Error('fbo');
  }
  api.olvida = g => TODO.delete(g);
  api.dibuja = (g, alto, sol = 0) => { // deja a Zetta en una textura con transparencia
    let o = TODO.get(g); if (!o) TODO.set(g, o = monta(g)); const h = Math.max(160, Math.min(1100, Math.round(alto / 16) * 16)), w = Math.round(h * 2 * CAJA.x / (CAJA.y1 - CAJA.y0) / 4) * 4; g.activeTexture(g.TEXTURE0); tamano(g, o, w, h);
    g.disable(g.BLEND); g.enable(g.DEPTH_TEST); g.depthMask(true); g.depthFunc(g.LEQUAL); g.bindVertexArray(o.va); const tri = g.TRIANGLES, n = D.h.ni, S = g.UNSIGNED_SHORT;
    g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, o.H); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, D.h.nh * 3, 1, g.RGBA, g.FLOAT, piel);
    // 1. sombras: lo que ve la luz principal. En equipos lentos se renuevan un cuadro sí y otro no
    if (!api.lite || !(o.vez = !o.vez)) { g.activeTexture(g.TEXTURE4); g.bindTexture(g.TEXTURE_2D, null); g.activeTexture(g.TEXTURE0); g.bindFramebuffer(g.FRAMEBUFFER, o.sf); g.viewport(0, 0, SM, SM); g.clear(g.DEPTH_BUFFER_BIT); g.useProgram(o.som.p); g.uniform1i(o.som.u.H, 0); g.uniform3f(o.som.u.k, D.h.esc, 0, 0); g.uniform1f(o.som.u.lado, est.lado); g.enable(g.POLYGON_OFFSET_FILL); g.polygonOffset(2, 4); g.drawElements(tri, n, S, 0); g.disable(g.POLYGON_OFFSET_FILL) }
    // 2. Zetta
    g.bindFramebuffer(g.FRAMEBUFFER, o.f); g.viewport(0, 0, w, h); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT); g.useProgram(o.p); const u = o.u; [o.H, o.T, o.C, o.R, o.sm].forEach((t, i) => { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, t) }); ['H', 'T', 'C', 'R', 'M'].forEach((k, i) => g.uniform1i(u[k], i));
    g.uniform4f(u.caja, -CAJA.x, CAJA.y0, 1 / (2 * CAJA.x), 1 / (CAJA.y1 - CAJA.y0)); g.uniform1f(u.lado, est.lado); g.uniform1f(u.sol, sol); g.uniform1f(u.ve, est.ve ?? 1); g.uniform1f(u.cel, CARA[est.cara] || 0); const hc = G[D.h.cabeza], b = brillo(); g.uniform3f(u.fr, hc[2], hc[5], hc[8]); g.uniform3fv(u.tono, TONO[est.song] || TONO.menu); g.uniform3fv(u.nc, b ? b.c : [0, 0, 0]); g.uniform4f(u.ne, ...(b ? b.p : [0, 0, 0]), b ? b.w : 0);
    g.uniform3f(u.k, D.h.esc, 0, 0); g.uniform1f(u.borde, 0); g.drawElements(tri, n, S, 0); const e = Math.max(1, h / 520) * (api.detalle ? 1.5 : 1.9); g.uniform3f(u.k, D.h.esc, e / w, e / h); g.uniform1f(u.borde, 1); g.enable(g.CULL_FACE); g.cullFace(g.FRONT); g.frontFace(g.CW); g.drawElements(tri, n, S, 0); g.frontFace(g.CCW); g.cullFace(g.BACK); g.disable(g.CULL_FACE); g.disable(g.DEPTH_TEST); g.bindVertexArray(null);
    for (let i = 4; i > 0; i--) { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, null) } g.activeTexture(g.TEXTURE0);
    g.bindFramebuffer(g.READ_FRAMEBUFFER, o.f); for (const [a, r] of sol ? [[g.COLOR_ATTACHMENT0, o.r], [g.COLOR_ATTACHMENT1, o.rn]] : [[g.COLOR_ATTACHMENT0, o.r]]) { g.readBuffer(a); g.bindFramebuffer(g.DRAW_FRAMEBUFFER, r); g.blitFramebuffer(0, 0, w, h, 0, 0, w, h, g.COLOR_BUFFER_BIT, g.NEAREST) } g.readBuffer(g.COLOR_ATTACHMENT0); g.bindFramebuffer(g.FRAMEBUFFER, null); g.bindTexture(g.TEXTURE_2D, o.t); g.generateMipmap(g.TEXTURE_2D); return o;
  };
  // color del borde de luz en menús y escenario sin luces
  const TONO = { menu: [.22, .5, .52], weareone: [.34, .4, .85], rehearsal: [.95, .45, .2], bloom: [.42, .46, .4], rondo: [.75, .28, .6] };
  // el objeto de neón también alumbra a Zetta: dónde está, su color y su fuerza
  function brillo() {
    const e_ = { gu: [.1, .95, .9], tc: [.35, .75, 1], mi: [1, .42, .62], ci: [1, .32, .78] }, si = est.act && e_[est.act.c], a = si ? est.act : est.ant && e_[est.ant.c] && est.fade < 1 ? est.ant : null; if (!a) return null; const w = si ? est.fade : 1 - est.fade; let p;
    if (a.c === 'gu') { const [q, r] = D.h.guit; p = punto(G[D.h.pecho], ...q.map((x, i) => x * .7 + r[i] * .3)); p[2] += .16 } else if (a.c === 'tc') p = [0, D.h.tecl[1] - .02, D.h.tecl[2] + D.h.tecl[0] + .08]; else { const g = D.d['G' + a.c], i = Math.min(g.length / 6 - 1, Math.max(0, Math.round((((a.t % 8) + 8) % 8) * 30))) * 6 + 3; p = [g[i] / 1e4, g[i + 1] / 1e4, g[i + 2] / 1e4 + .1] }
    return { p, c: e_[a.c], w: w * (.8 + .2 * Math.cos((a.q ?? a.t * 2) * Math.PI * 2)) };
  }
  api.alumbra = z => { const b = brillo(); if (!b) return null; const [x, y, l] = b.p, e = 6 / (6 - l); return { x: z.x + z.w * (x * e + CAJA.x) / (2 * CAJA.x), y: z.y + z.h * (1 - ((y - .5) * e + .5 - CAJA.y0) / (CAJA.y1 - CAJA.y0)), c: b.c, w: b.w } }; // lo mismo en pantalla, para luces.js
  api.lienzo = alto => { // para el escenario sin luces: la misma Zetta en un lienzo aparte
    if (!gl2) { lienzo = document.createElement('canvas'); gl2 = lienzo.getContext('webgl2', { alpha: true, antialias: false, premultipliedAlpha: true, preserveDrawingBuffer: true }); if (!gl2) throw Error('sin WebGL2'); lienzo.addEventListener('webglcontextlost', () => { gl2 = null }) }
    const g = gl2, o = api.dibuja(g, alto); if (lienzo.width !== o.w || lienzo.height !== o.h) { lienzo.width = o.w; lienzo.height = o.h } g.bindFramebuffer(g.READ_FRAMEBUFFER, o.r); g.bindFramebuffer(g.DRAW_FRAMEBUFFER, null); g.blitFramebuffer(0, 0, o.w, o.h, 0, o.h, o.w, 0, g.COLOR_BUFFER_BIT, g.NEAREST); g.bindFramebuffer(g.FRAMEBUFFER, null); return lienzo;
  };
  api.caja = (cx, y, k) => { const u = 106 * k; return { x: cx - CAJA.x * u + (est.x || 0) * u, y: y - CAJA.y1 * u - (est.y || 0) * u, alto: (est.y || 0) * u, w: 2 * CAJA.x * u, h: (CAJA.y1 - CAJA.y0) * u } };
  api.cara = c => { const h = G[D.h.cabeza], e = 6 / (6 - h[11]), f = [h[2], h[5], h[8]], m = Math.hypot(f[0], f[2]) || 1; return { x: c.x + c.w * ((h[9] * e + CAJA.x) / (2 * CAJA.x)), y: c.y + c.h * (1 - (((h[10] - .5) * e + .5) - CAJA.y0) / (CAJA.y1 - CAJA.y0)), u: c.h / (CAJA.y1 - CAJA.y0) } }; // dónde está la cabeza en pantalla
  api.neon = c => { // lo que neon.js necesita para dibujar el objeto de luz: w = qué tan visible, p = de 3D a pantalla
    const E = D.h.guit, e_ = 'gu tc mi ci'.split(' '), si = e_.includes(est.act?.c), a = si ? est.act : e_.includes(est.ant?.c) && est.fade < 1 ? est.ant : null; if (!a) return null; const w = si ? est.fade : 1 - est.fade;
    const s = Math.sin(est.lado), o = Math.cos(est.lado), p = (X, Y, z) => { const x = o * X - s * Y, y = s * X + o * Y, e = 6 / (6 - z); return [c.x + c.w * (x * e + CAJA.x) / (2 * CAJA.x), c.y + c.h * (1 - ((y - .5) * e + .5 - CAJA.y0) / (CAJA.y1 - CAJA.y0))] };
    const N = { k: a.c, w, p, u: c.h / (CAJA.y1 - CAJA.y0), q: a.q ?? a.t * 2, o: p(0, 1, 0), dura: a.q === undefined ? 9 : a.q / (a.v * 2), canta: est.cara.startsWith('canta') };
    if (a.c === 'gu') [N.a, N.b] = E.map(q => p(...punto(G[D.h.pecho], ...q))); if (a.c === 'tc') { N.tecl = D.h.tecl; N.manos = D.h.manos.map(b => [G[b][9], G[b][10], G[b][11]]) }
    const g = D.d['G' + a.c]; if (g) { const m = g.length / 6 - 1, en = (t, j) => { t = ((t % 8) + 8) % 8 * 30; const i = Math.min(m - 1, t | 0), f = t - i, r = i * 6 + j * 3; return [0, 1, 2].map(k => (g[r + k] * (1 - f) + g[r + 6 + k] * f) / 1e4) }; N.g = [en(a.t, 0), en(a.t, 1)]; N.antes = d => en(a.t - d * (a.v || 1), 1) }
    return N;
  };
  api.nueva = menu => { est.ent = menu ? '' : api.fija || sortea(); est.act = est.ant = null; est.fade = 1; est.voltea = 0; est.t = 0; est.ll = 0; if (D) inicia() };
  api.cambia = () => { api.modo = (api.modo + 1) % 3; api.on = api.modo > 0; api.ok = false; pide = null; try { localStorage.setItem('sf-ritmo-z3', api.modo) } catch { } }; api.est = est;
  return api;
})();
