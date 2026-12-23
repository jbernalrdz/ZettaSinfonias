{
const $ = i => document.getElementById(i), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const touch = matchMedia('(pointer:coarse)').matches, KEYS = { 4: ['D', 'F', 'J', 'K'], 5: ['D', 'F', 'Esp', 'J', 'K'] }, COL = ['#2fe0d8', '#b79bff', '#ff7ec0', '#ffd35c', '#9dff7a'], WORD = ['¡Perfecto!', '¡Genial!', 'Bien', 'Fallo'];
let mem = { vol: 80, fx: 70, keys: 1, speed: 1, off: 0, best: {}, ini: '' };
try { mem = { ...mem, ...JSON.parse(localStorage.getItem('sf-ritmo') || '{}') } } catch { }
mem.keys = +mem.keys; if (![0, 1, 2].includes(mem.keys)) mem.keys = 1;
const save = () => { try { localStorage.setItem('sf-ritmo', JSON.stringify(mem)) } catch { } };
const show = (el, on) => el.toggleAttribute('hidden', !on); // el SVG no tiene la propiedad hidden
const num = n => Math.round(n).toLocaleString('es-MX');

/* ---- Sonido ---- */
let ac, gM, gF, gD, menu = null, count; const SB = {};
function wake() {
  try {
    if (!ac) {
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback' } catch { }
      ac = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
      gM = ac.createGain(); gF = ac.createGain(); gD = ac.createGain(); gD.connect(gM); gM.connect(ac.destination); gF.connect(ac.destination); vols();
      FILES.forEach(sound);
    }
    if (ac.state !== 'running' && !(P && P.paused)) ac.resume();
  } catch { }
}
const vols = () => { if (gM) { gM.gain.value = mem.vol / 100; gF.gain.value = mem.fx / 100 } };
const decode = b => new Promise((y, n) => ac.decodeAudioData(b, y, n));
const sound = n => SB[n] ??= fetch(`snd/${n}.mp3`).then(r => r.arrayBuffer()).then(decode).catch(() => null);
// Reproduce un efecto. Si tarda en cargar o el juego está en pausa, se omite: tarde molesta más que ayudar.
async function snd(n, v = 1, to = gF) {
  wake(); if (!ac || !mem.fx) return; const t = performance.now(), b = await sound(n); if (!b || P?.paused || performance.now() - t > 700) return;
  const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; g.gain.value = v; s.connect(g).connect(to); s.start(); return { s, g, d: b.duration };
}
// Variantes que se alternan para no repetir siempre el mismo sonido
const VARS = { p_racha: 2, p_ovacion: 2, p_abucheo: 2, p_derrota: 2, ui_tocar: 2, z_start: 2 }, turn = {};
const pick2 = n => VARS[n] ? n + ((turn[n] = ((turn[n] ?? Math.random() * VARS[n] | 0) + 1) % VARS[n]) + 1) : n;
const ui = n => snd(pick2(n), .55);
// Lo que dice Zetta. El audio está en inglés y esto es su subtítulo.
const VOZ = {
  z_start1: '¿Listos? ¡Hagamos magia!', z_start2: '¡Este escenario es nuestro!', z_combo1: '¡Sí! ¡Así se hace!', z_combo2: '¡Estás imparable!', z_combo3: '¡No pares ahora!', z_low: '¡Quédate conmigo!',
  z_win_s: '¡Fue perfecto! ¡Nos aman!', z_win: '¡Qué gran show! ¡Gracias a todos!', z_win_c: '¡Lo logramos! ¡La próxima, aún mejor!', z_lose: 'Tranquilo. ¿Una vez más, juntos?'
};
const FILES = ['ui_rango', 'ui_record', 'fx_sinfonia', 'fx_completa', 'ui_tocar1', 'ui_tocar2', 'ui_jugar', 'ui_volver', ...Object.keys(VOZ), 'z_super', ...[1, 2, 3, 4, 5, 6, 7].map(i => 'z_tut' + i), ...['racha', 'ovacion', 'abucheo', 'derrota'].flatMap(n => ['p_' + n + 1, 'p_' + n + 2])];
// Una sola voz y un solo público a la vez. Mientras Zetta habla, la música y el público bajan un poco.
let vz = null, pb = null;
const cut = o => { try { o.g.gain.setTargetAtTime(0, ac.currentTime, .04); o.s.stop(ac.currentTime + .25) } catch { } };
const hush = () => { if (vz) cut(vz); if (pb) cut(pb); vz = pb = null; if (gD) gD.gain.setTargetAtTime(1, ac.currentTime, .1); $('cap').hidden = true };
async function voz(n, force) {
  if (vz && !force) return false; if (vz) cut(vz); const me = vz = { s: null, g: null }, o = await snd(n, 1.15); if (vz !== me) { if (o) cut(o); return false } if (!o) { vz = null; return false }
  Object.assign(me, o); const t = ac.currentTime; gD.gain.setTargetAtTime(.62, t, .06); if (pb?.g) pb.g.gain.setTargetAtTime(pb.v * .4, t, .06);
  const c = $('cap'); if (scr === 'play' && P?.l && VOZ[n]) { c.textContent = VOZ[n]; c.hidden = false }
  o.s.onended = () => { if (vz !== me) return; vz = null; c.hidden = true; gD.gain.setTargetAtTime(1, ac.currentTime, .15); if (pb?.g) pb.g.gain.setTargetAtTime(pb.v, ac.currentTime, .15); const f = me.then; f?.() }; return true;
}
async function crowd(n, v) { if (pb) cut(pb); const me = pb = { v }, o = await snd(pick2(n), vz ? v * .4 : v); if (pb !== me) { if (o) cut(o); return } if (!o) { pb = null; return } Object.assign(me, o); o.s.onended = () => { if (pb === me) pb = null } }
const after = f => { if (vz) vz.then = f; else f() }; // el público espera a que Zetta termine
// Golpe al tocar: baqueta suave, igual en los cuatro carriles. mem.keys: 0 apagado, 1 suave, 2 fuerte
let TAP = null; const HIT = ['Apagado', 'Suave', 'Fuerte'];
function pluck(l, k) {
  if (!ac || !mem.keys) return;
  const b = TAP ??= (() => { const n = ac.sampleRate * .07 | 0, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); let a = 0, z = 0; for (let i = 0; i < n; i++) { const t = i / ac.sampleRate, w = Math.random() * 2 - 1; a += (w - a) * .55; z += (a - z) * .18; d[i] = Math.min(1, t * 1500) * ((a - z) * Math.exp(-t * 130) * .9 + Math.sin(6.2832 * (150 * t - 420 * t * t)) * Math.exp(-t * 75) * .55) } return b })();
  const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; g.gain.value = [0, .13, .42][mem.keys] * [1, .85, .7][k]; s.connect(g).connect(gF); s.start();
}
function tone(f, t, v, type = 'sine', to = f) {
  if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(), n = ac.currentTime;
  o.type = type; o.frequency.setValueAtTime(f, n); o.frequency.exponentialRampToValueAtTime(to, n + t); g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(.001, n + t); o.connect(g).connect(gF); o.start(n); o.stop(n + t);
}
// Música y público del menú: se repiten por compases exactos, sin hueco. [inicio, fin] del ciclo en segundos
const LOOPS = { m_menu: [.1, 57.7, .25], p_ambiente: [.3, 9.3, .3] };
async function theme(on) {
  if (!on) { if (menu) { const m = menu; menu = null; m.off = true; for (const [s, g] of m.l) { g.gain.setTargetAtTime(0, ac.currentTime, .12); s.stop(ac.currentTime + .7) } } return }
  if (!ac || menu || pv) return; const me = menu = { l: [], off: false };
  for (const n in LOOPS) sound(n).then(b => { if (!b || me.off) return; const [a, z, v] = LOOPS[n], s = ac.createBufferSource(), g = ac.createGain(), t = ac.currentTime; s.buffer = b; s.loop = true; s.loopStart = a; s.loopEnd = z; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .6); s.connect(g).connect(n[0] === 'm' ? gM : gF); s.start(); me.l.push([s, g]) });
}
let songBuf = null, songId = '';
async function song(n, prog) { // solo se guarda la última canción, para no llenar la memoria del celular
  if (songId === n && songBuf) return songBuf; songBuf = null; songId = n;
  const r = await fetch(`snd/m_${n}.mp3`); if (!r.ok) throw Error(r.status);
  const total = +r.headers.get('content-length') || 1.43e6; let b;
  if (r.body?.getReader) { const rd = r.body.getReader(), a = []; let k = 0; for (; ;) { const { done, value } = await rd.read(); if (done) break; a.push(value); k += value.length; prog(Math.min(.9, k / total * .9)) } b = await new Blob(a).arrayBuffer() } else b = await r.arrayBuffer();
  const d = await decode(b); if (songId === n) songBuf = d; prog(1); return d;
}

/* ---- Imágenes ---- */
const IM = {}, img = n => IM[n] ??= new Promise(ok => { const i = new Image(); i.onload = () => { IMG[n] = i; ok(i) }; i.onerror = () => { delete IM[n]; ok(null) }; i.src = `img/${n}.webp` }), IMG = {};
const ANIM = ['baile', 'giro', 'sinfonia', 'salto', 'tropiezo', 'canta', 'derrota']; // hojas de 8 cuadros de 400 × 450, pies en (200, 446)
const pad = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); return c };
const flower = (x, cx, cy, r, c1, c2) => { x.fillStyle = c1; for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * Math.PI * .4; x.beginPath(); x.ellipse(cx + Math.cos(a) * r * .52, cy + Math.sin(a) * r * .52, r * .5, r * .36, a, 0, 7); x.fill() } x.fillStyle = c2; x.beginPath(); x.arc(cx, cy, r * .24, 0, 7); x.fill() };
const NOTE = COL.map(c => pad(240, 120, x => {
  x.shadowColor = c; x.shadowBlur = 14; x.fillStyle = c; x.beginPath(); x.roundRect(16, 34, 208, 56, 28); x.fill(); x.shadowBlur = 0;
  x.fillStyle = '#160f3a'; x.beginPath(); x.roundRect(23, 41, 194, 42, 21); x.fill(); x.fillStyle = c; x.globalAlpha = .55; x.beginPath(); x.roundRect(23, 41, 194, 42, 21); x.fill(); x.globalAlpha = 1;
  x.fillStyle = '#ffffffb0'; x.beginPath(); x.roundRect(40, 45, 160, 6, 3); x.fill(); x.shadowColor = '#160f3a'; x.shadowBlur = 8; flower(x, 120, 62, 50, '#fff', '#ffc22e') }));
const PETAL = pad(24, 16, x => { x.fillStyle = '#ffffff'; x.beginPath(); x.moveTo(1, 8); x.quadraticCurveTo(10, -4, 23, 8); x.quadraticCurveTo(10, 20, 1, 8); x.fill() });

// Brillo suave de cada color, estrella y marco de luz: se dibujan una vez y luego solo se copian
const GLOW = [...COL, '#ffffff'].map(c => pad(64, 64, x => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(.25, c); g.addColorStop(1, c + '00'); x.fillStyle = g; x.fillRect(0, 0, 64, 64) }));
const FLOR = COL.map(c => pad(64, 64, x => { x.shadowColor = c; x.shadowBlur = 8; flower(x, 32, 32, 26, '#fff', c) }));
const STAR = pad(64, 64, x => { x.fillStyle = '#fff'; x.shadowColor = '#ffd35c'; x.shadowBlur = 8; x.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, q = i % 2 ? 6 : 28; x.lineTo(32 + Math.cos(a) * q, 32 + Math.sin(a) * q) } x.fill() });
const RND = Math.random;
function spray(x, y, n, v, o = {}) { // lluvia de flores, estrellas y chispas desde un punto
  if (calm || !P) return; for (let i = 0; i < n && P.pt.length < 420; i++) { const a = o.up ? -Math.PI / 2 + (RND() - .5) * o.up : RND() * 6.283, q = v * (.35 + RND() * .85), k = o.k ?? RND() * 3 | 0; P.pt.push({ x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q, g: o.g ?? 160, t: 0, l: (o.l || 1) * (.6 + RND() * .7), s: (o.s || 22) * (.5 + RND() * .8), im: k === 0 ? FLOR[RND() * 4 | 0] : k === 1 ? STAR : GLOW[o.c ?? (RND() * 4 | 0)], a: RND() * 6, w: (RND() - .5) * 8 }) }
}
const ring = (x, y, r, c, l = .8, d = 0, flat = 1) => P.rg.push({ x, y, r, c, l, t: -d, flat });
function firework() { const x = G.W * (RND() < .5 ? .05 + RND() * .27 : .68 + RND() * .27), y = G.yt * (.2 + RND() * .42), c = RND() * 4 | 0; spray(x, y, 26, Math.min(230, G.W * .42), { k: 2, c, g: 90, s: 17, l: .9 }); ring(x, y, 70, COL[c], .5) }

/* ---- Pantallas ---- */
let scr = 'title', from = 'title';
function go(s) {
  const was = scr; if (ac && (was === 'res' || (was === 'play' && s !== 'res'))) hush(); scr = s; stopPv(s === 'play'); for (const k of ['title', 'pick', 'play', 'res', 'rank']) $(k).hidden = k !== s;
  if (s !== 'play') { stopSong(); P = null; ac?.resume(); theme(true); $(s).scrollTop = 0 } else theme(false);
  if (s === 'pick') cards(); if (s === 'rank') rows();
}
document.querySelectorAll('[data-go]').forEach(b => b.onclick = () => go(b.dataset.go));
const LS = LV.map((_, l) => l).slice(1); // índices de niveles jugables
let cardsH = null;
function cards() {
  const ok = LS.filter(l => mem.best[LV[l].map]).length; $('prog').textContent = ok ? `Llevas ${ok} de ${LS.length} niveles superados` : `${LS.length} niveles te esperan`; $('progB').style.setProperty('--v', ok / LS.length);
  // En cada botón: el récord de todos los jugadores y, debajo, el tuyo en este dispositivo
  const h = LS.filter(l => !LV[l].i).map(a => { const v = LV[a]; return `<div class="lv" style="--c:${v.deep};background-image:url(img/st_${v.st}.webp)"><div class="tt"><h3>${v.name}</h3><button class="pv" data-p="${a}" aria-pressed="false" aria-label="Escuchar un avance de ${v.name}"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="p" d="M9 6.5v11l9-5.5z"/><path class="q" d="M8 7h3v10H8zM13 7h3v10h-3z"/></svg></button></div><div class="difs">${DIFS.map((_, i) => a + i).map(l => { const b = mem.best[LV[l].map], t = all(l)[0]; return `<button data-l="${l}" class="d${LV[l].i}">${LV[l].dif}<small>${t ? clean(t.n) : state === 'load' ? '…' : 'Sin'}</small><small>${t ? num(t.sc) : state === 'load' ? '' : 'récord'}</small><small>${b ? `Tú ${num(b.sc)}` : 'Sin jugar'}</small></button>` }).join('')}</div></div>` }).join('');
  if (h !== cardsH) { $('cards').innerHTML = cardsH = h; mark() } // solo si cambió, para no perder un toque
}
$('cards').onclick = e => { const q = e.target.closest('.pv'); if (q) return preview(+q.dataset.p); const b = e.target.closest('[data-l]'); if (b) { wake(); start(+b.dataset.l) } };
$('bPlay').onclick = () => { wake(); go('pick') };
$('bTut').onclick = () => { wake(); start(0) };
$('bRank').onclick = () => { wake(); from = 'title'; const u = LS.flatMap(l => all(l).map(x => [x.at, l])).sort((a, b) => b[0] - a[0])[0]; if (u) tab = u[1]; go('rank') }; // abre donde está la puntuación más reciente
 $('rkBack').onclick = () => go(from);
$('full').onclick = async () => { const d = document, r = d.documentElement; try { if (d.fullscreenElement || d.webkitFullscreenElement) await (d.exitFullscreen || d.webkitExitFullscreen).call(d); else await (r.requestFullscreen || r.webkitRequestFullscreen).call(r) } catch { $('full').hidden = true } };
if (!document.documentElement.requestFullscreen && !document.documentElement.webkitRequestFullscreen) $('full').hidden = true;
addEventListener('pointerdown', () => { const was = !!ac; wake(); if (scr !== 'play') theme(true) }, true);

// Sonido de cada botón: volver, empezar una canción o tocar
document.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.disabled || b.classList.contains('pv')) return; ui(b.dataset.go || ['rkBack', 'rMenu', 'pEx', 'skip'].includes(b.id) ? 'ui_volver' : b.closest('.difs') || ['rNext', 'rAgain', 'pRe'].includes(b.id) ? 'ui_jugar' : 'ui_tocar') }, true);

/* ---- Avance: 20 segundos del coro antes de jugar ---- */
let pv = null; // { a: nivel, s: fuente, t0: inicio, d: duración }
function preview(a) {
  const same = pv?.a === a; stopPv(!same); if (same) return; wake(); if (!ac) return;
  theme(false); const me = pv = { a }; mark(); const v = LV[a], t = performance.now();
  sound('v_' + v.song).then(b => {
    if (pv !== me) return; if (!b) { delete SB['v_' + v.song]; return stopPv() }
    const s = me.s = ac.createBufferSource(), g = me.g = ac.createGain(); s.buffer = b; g.gain.value = (v.vol ?? 1) * 1.45; s.connect(g).connect(gM); s.start(); me.t0 = ac.currentTime; me.d = b.duration; s.onended = () => { if (pv === me) stopPv() };
  });
}
function stopPv(next) { // next: enseguida suena otro avance, así que la música del menú no vuelve todavía
  const o = pv; if (!o) return; pv = null; if (o.s) try { o.g.gain.setTargetAtTime(0, ac.currentTime, .05); o.s.stop(ac.currentTime + .3) } catch { } mark(); if (!next && scr !== 'play') theme(true);
}
const mark = () => document.querySelectorAll('.pv').forEach(b => { const on = pv?.a === +b.dataset.p; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); b.style.setProperty('--v', on && pv.t0 ? Math.min(1, (ac.currentTime - pv.t0) / pv.d) : 0) });
setInterval(() => pv?.t0 && mark(), 100);

/* ---- Ajustes ---- */
function opts() {
  $('oK').setAttribute('aria-pressed', !!mem.keys); $('oK').textContent = HIT[mem.keys]; $('oV').value = mem.vol; $('oF').value = mem.fx; $('oS').value = mem.speed; $('oD').value = mem.off;
  $('oVt').textContent = mem.vol + '%'; $('oFt').textContent = mem.fx + '%'; $('oSt').textContent = '×' + mem.speed.toFixed(1); $('oDt').textContent = mem.off + ' ms';
}
for (const [i, k] of [['oV', 'vol'], ['oF', 'fx'], ['oS', 'speed'], ['oD', 'off']]) $(i).oninput = e => { mem[k] = +e.target.value; save(); opts(); vols(); };
$('oF').onchange = () => { if (scr !== 'play') ui('ui_tocar') }; $('oK').onclick = () => { mem.keys = (mem.keys + 1) % 3; save(); opts(); if (scr !== 'play') pluck(0, 0) };
$('bOpt').onclick = $('pSet').onclick = () => { wake(); opts(); $('opt').showModal() }; $('oOk').onclick = () => $('opt').close();

/* ---- Partida ----
   P.clk es el segundo de la canción que se está oyendo; todo lo demás (dibujo y toques) sale de ahí. */
let P = null, run = 0;
const slotT = s => P.off + s * P.E;
function mk(list) { return list.map(([s, l, d = 0]) => ({ s, l, d, t: slotT(s), te: slotT(s + d), st: 0 })) } // st: 0 pendiente, 1 tocada, 2 sosteniendo, 3 fallada
async function start(l) {
  const id = ++run; stopSong(); if (ac) hush(); go('play'); const v = LV[l || 1], C = l ? CHARTS[v.map] : { off: 0, bpm: 100, end: 1e9, notes: [] };
  const n = l && v.n || 4; document.activeElement?.blur?.(); held.clear(); ptr.clear();
  P = { id, l, v, C, n, off: C.off, E: 30 / C.bpm, clk: -9, S: new Score(l || 1), down: Array(n).fill(0), glow: Array(n).fill(0), fx: [], pt: [], rg: [], flash: 0, pop: null, dt: [], z: null, ready: false, paused: false, over: false, notes: [] };
  P.notes = mk(C.notes); $('play').classList.toggle('tut', !l); $('play').classList.remove('hot'); $('coach').hidden = !!l; show($('hand'), false); $('fxs').innerHTML = ''; $('big').innerHTML = '';
  $('load').hidden = false; const bar = p => $('load').lastElementChild.style.setProperty('--v', p); bar(0); $('loadT').textContent = l ? 'Cargando la canción…' : 'Preparando el ensayo…';
  let buf = null;
  try {
    const imgs = Promise.all([...ANIM, 'fx', 'cutin', 'vic', 'st_' + v.st].map(img));
    if (l) { if (!ac) throw 0; buf = await song(v.song, bar) } await imgs;
  } catch (e) { if (id !== run) return; $('loadT').textContent = 'No se pudo cargar la canción. Revisa tu conexión y toca para volver.'; $('load').onclick = () => { $('load').onclick = null; go('pick') }; return }
  if (id !== run) return; $('load').hidden = true; layout(); hud(true);
  if (!l) { P.ready = true; tut(0); return }
  $('big').innerHTML = `<b>${v.dif}</b><small>${v.name}</small>`;
  P.buf = buf; play(0, v.lead ?? 3.2); P.ready = true; voz(pick2('z_start'), true);
  setTimeout(() => { if (P?.id === id) $('big').innerHTML = '' }, 1700);
}
const lat = () => ac.outputLatency || ac.baseLatency || 0;
function play(at, lead) { // at: segundo de la canción; lead: silencio antes de que suene
  const s = P.src = ac.createBufferSource(), g = P.g = ac.createGain(), n = ac.currentTime + .05; s.buffer = P.buf; s.connect(g).connect(gD); s.start(n + lead, at);
  P.t0 = n + lead - at; const end = slotT(P.C.end), bar4 = P.E * 8; const vol = P.v.vol ?? 1; g.gain.value = vol; if (!P.v.final) { g.gain.setValueAtTime(vol, P.t0 + end - bar4 / 2); g.gain.linearRampToValueAtTime(0, P.t0 + end + 1.2) } P.clk = at - lead;
}
function stopSong() { try { P?.src?.stop() } catch { } if (P) P.src = null }
function tick(ts) {
  const dt = Math.min(.05, (ts - P.ts) / 1000 || 0); P.ts = ts; if (P.paused || !P.ready) return dt;
  if (!P.l) return tutTick(dt), dt;
  if (P.over) { P.clk += dt * (P.lost ? .3 : 1); return dt }
  if (ac.state !== 'running') { if (ac.state === 'interrupted') pause(); return dt }
  const raw = ac.currentTime - P.t0 - lat() - mem.off / 1000; P.clk += dt; const e = raw - P.clk; P.clk = Math.abs(e) > .06 ? raw : P.clk + e * .1; // suaviza el reloj del audio
  judge(); if (P.clk > slotT(P.C.end) + .4) finish(true); return dt;
}
const at = ts => P.clk + Math.max(-.03, Math.min(.03, (ts - P.ts) / 1000 || 0)); // hora exacta del toque
const slot = () => (P.clk - P.off) / P.E;
function judge() {
  const w = P.v.win[2];
  for (const n of P.notes) {
    if (n.t > P.clk + 1) break;
    if (!n.st && P.clk - n.t > w) { n.st = 3; P.S.miss(); say(3); oops(); mala(); hud() }
    else if (n.st === 2) {
      if (P.clk >= n.te) { n.st = 1; P.S.tail(n.s + n.d); boom(n.l, 0); hud() }
      else if (!P.down[n.l] && P.clk < n.te - .16) { n.st = 1; n.cut = P.clk; P.S.drop(); say(3); hud() }
    }
    if (P.S.life <= 0) return lose();
  }
}
function press(l, ts) {
  if (!P || !P.ready || P.paused || P.over) return; P.down[l]++; P.glow[l] = 1; const t = at(ts);
  if (!P.l) return tutPress(l);
  const n = P.notes.find(n => n.l === l && !n.st && Math.abs(n.t - t) <= P.v.win[2]); if (!n) return;
  const d = t - n.t, a = Math.abs(d), k = P.v.win.findIndex(w => a <= w); P.dt.push(d); got(n, k, d);
}
function release(l) { if (P) P.down[l] = Math.max(0, P.down[l] - 1) }
function got(n, k, d) {
  n.st = n.d ? 2 : 1; const on = P.S.hit(k, n.s); say(k, d); boom(n.l, k); pluck(n.l, k);
  if (n.d) act('canta', Math.max(.9, n.d * P.E)); else if (P.S.combo % 25 === 0) { act('salto', .8); P.pop.big = 1 }
  if (on) sinfonia(); else racha(); hud();
}
function racha() { // 25, 50, 100, 200… con frase de Zetta; el público, también cada 50
  const c = P.S.combo; if (c !== 25 && (c < 50 || c % 50)) return; const n = performance.now();
  if ((c < 51 || c % 100 === 0) && n - (P.vt || -1e5) > 9000) { P.vt = n; voz(c === 25 ? 'z_combo1' : c === 50 ? 'z_combo2' : ['z_combo3', 'z_combo2', 'z_combo1'][(c / 100 - 1) % 3]) } const id = P.id; setTimeout(() => after(() => { if (P?.id === id && !P.over) crowd('p_racha', c >= 100 ? .6 : .45) }), 30);
}
function mala() { // cinco fallos casi seguidos: abucheo, máximo uno cada 12 s. Poca energía: Zetta pide ayuda
  const n = performance.now(); P.ms = (P.ms || []).filter(t => n - t < 5000); P.ms.push(n);
  if (P.S.life < 30 && P.S.life > 0 && n - (P.lt || -1e5) > 20000) { P.lt = n; voz('z_low') }
  if (P.ms.length >= 5 && n - (P.bt || -1e5) > 12000) { P.bt = n; P.ms = []; const id = P.id; setTimeout(() => after(() => { if (P?.id === id && !P.over) crowd('p_abucheo', .38) }), 30) }
}
const say = (k, d = 0) => P.pop = { k, t: performance.now(), late: k && k < 3 ? (d > 0 ? 'tarde' : 'pronto') : '' };
const ci = l => P.n === 5 ? [0, 1, 4, 2, 3][l] : l; // color del carril: el quinto, verde, va al centro
const boom = (l, k) => { P.fx.push({ l, k, t: performance.now() }); if (P.l && k < 2 && P.S.hot(slot())) fuente(l, 5, 330, { up: 1.3, g: 700, s: 20, l: .55 }) };
// chispas a los lados del tablero, nunca sobre las notas
const fuente = (l, n, v, o) => { const y = lerp(G.yt, G.yh, .12 + RND() * .4); spray(xe(l < P.n / 2 ? 0 : P.n, y) + (l < P.n / 2 ? -14 : 14), y, n, v, o) };
function oops() { const n = performance.now(); if (n - (P.ow || 0) > 1600) { P.ow = n; act('tropiezo', .95) } }
function sinfonia() {
  snd('fx_sinfonia', .75); { const id = P.id; setTimeout(() => P?.id === id && !P.over && voz('z_super', true), 320); setTimeout(() => after(() => { if (P?.id === id && !P.over) crowd('p_racha', .6) }), 420); }
  act('sinfonia', 1); const y = G.yt * .62; P.base = P.S.sc; P.flash = 1; P.won2 = 0; try { navigator.vibrate?.([60, 40, 120]) } catch { }
  if (!calm) {
    ['#ffffff', '#ffd35c', '#2fe0d8', '#ff7ec0'].forEach((c, i) => ring(G.cx, y, Math.max(G.W, G.H) * .75, c, 1.1, i * .13)); for (let l = 0; l < P.n; l++) fuente(l, 12, 520, { up: .9, g: 620, s: 26, l: 1 })
    spray(G.cx, y, 90, Math.min(620, G.W * 1.1), { g: 190, s: 34, l: 1.6 }); [0, .3, .6, .9].forEach(t => { const id = P.id; setTimeout(() => P?.id === id && !P.paused && firework(), t * 1000) });
  }
  const d = document.createElement('div'); d.id = 'cut'; d.innerHTML = '<img src="img/cutin.webp" alt=""><b>¡Sinfonía celestial!<br>Puntos ×2</b>'; $('fxs').replaceChildren(d); setTimeout(() => d.remove(), calm ? 900 : 1250);
}
function sinfoniaFin() { // cierre: cuántos puntos dejó la Sinfonía
  snd('fx_completa', .7);
  const d = document.createElement('div'); d.id = 'sum'; d.innerHTML = `¡Sinfonía completa!<b>+${num(P.S.sc - P.base)}</b>`; $('fxs').replaceChildren(d); setTimeout(() => d.remove(), 1500);
  if (calm) return; P.flash = .5; for (let i = 0; i < 4; i++) firework(); spray(G.cx, G.yt * .6, 50, 380, { s: 28, l: 1.3 }); ring(G.cx, G.yt * .6, G.W * .6, '#ffd35c', .8);
}
function act(a, dur) { if (P.z?.lock) return; P.z = { a, t: performance.now(), dur: dur * 1000 } }
function hud(all) {
  const S = P.S; $('sc').textContent = num(S.sc); $('life').lastElementChild.style.setProperty('--v', S.life / 100); $('life').classList.toggle('low', S.life < 30); $('mu').textContent = '×' + S.mult * (S.hot(slot()) ? 2 : 1); if (all) $('life').classList.remove('glow'), $('fev').classList.remove('glow');
}
function lose() {
  if (P.over) return; P.over = P.lost = true; const id = P.id; P.z = { a: 'derrota', t: performance.now(), dur: 1500, lock: 1 }; hush(); crowd('p_derrota', .6);
  const n = ac.currentTime; try { P.src.playbackRate.setValueAtTime(1, n); P.src.playbackRate.linearRampToValueAtTime(.2, n + 1.2); P.g.gain.cancelScheduledValues(n); P.g.gain.setValueAtTime(P.v.vol ?? 1, n); P.g.gain.linearRampToValueAtTime(0, n + 1.3) } catch { }
  setTimeout(() => P?.id === id && results(false), 1900);
}
function finish() { if (P.over) return; P.over = true; const id = P.id; P.z = { a: 'salto', t: performance.now(), dur: 1000, lock: 1 }; hush(); crowd('p_ovacion', .75); setTimeout(() => P?.id === id && results(true), 1700) }

/* ---- Pausa ---- */
function pause() { if (!P || !P.ready || P.paused || P.over) return; P.paused = true; P.down.fill(0); run++; P.id = run; $('big').innerHTML = ''; ac?.suspend(); count ??= Object.assign(new Audio('snd/ui_cuenta.mp3'), { preload: 'auto' }); if (!$('pau').open) $('pau').showModal() }
async function resume() {
  if (!P?.paused) return; const id = P.id; $('pau').close(); $('opt').close();
  if (P.l) for (const k of [3, 2, 1]) { $('big').innerHTML = `<b>${k}</b>`; if (mem.fx) { count.volume = mem.fx / 100 * .6; count.currentTime = 0; count.play().catch(() => { }) } await new Promise(r => setTimeout(r, 600)); if (P?.id !== id || $('pau').open) return }
  $('big').innerHTML = ''; P.ts = performance.now(); try { await ac?.resume() } catch { } if (P?.id === id) P.paused = false;
}
$('bPause').onclick = pause; $('pGo').onclick = resume; $('pau').oncancel = e => { e.preventDefault(); resume() };
$('pRe').onclick = () => { $('pau').close(); const l = P.l; P.paused = false; ac?.resume(); start(l) };
$('pEx').onclick = () => { $('pau').close(); P.paused = false; run++; go(P.l ? 'pick' : 'title') };
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); ac?.suspend() } else if (scr !== 'play') ac?.resume() });

/* ---- Ensayo ---- */
const how = touch ? 'toca ese carril' : 'pulsa su tecla (D, F, J o K) o haz clic en el carril';
const TUT = [
  { t: '¡Hola, soy Zetta! Hoy hay concierto y necesito tu ritmo. ¿Ensayamos?' },
  { t: `Toca cuando la flor llegue al aro: ${how}.`, notes: [[0, 1], [4, 2], [8, 0], [12, 3]], freeze: 1 },
  { t: '¡Ahora sigue el ritmo! Las flores ya no te esperan: acierta 5 de 8.', notes: [[0, 1], [2, 2], [4, 1], [6, 2], [8, 0], [10, 3], [12, 0], [14, 3]], need: 5 },
  { t: 'Mantén... ¡no sueltes! En las flores largas, espera a que pase toda la cinta.', notes: [[0, 1, 6]], freeze: 1 },
  { t: '¡Dos a la vez! Toca los dos carriles juntos.', notes: [[0, 0], [0, 3]], freeze: 1 },
  { t: '¡Llena mi Sinfonía con tus aciertos y duplica tus puntos por un rato!', glow: 'fev' },
  { t: 'Cuida mi energía: baja cuando fallas, y si se acaba, termina el show. ¡Cuento contigo!', glow: 'life', end: 1 }];
const talk = t => $('say').textContent = t;
function tut(k, msg) {
  const T = TUT[k]; if (P.k !== k) voz('z_tut' + (k + 1), true); P.k = k; P.T = T; P.clk = -2.2; P.beat = -99; P.down.fill(0); P.notes = T.notes ? mk(T.notes) : []; talk(msg || T.t); P.S.life = T.glow === 'life' ? 60 : 100; P.S.fev = T.glow === 'fev' ? .7 : 0;
  $('next').hidden = !!T.notes; $('next').textContent = T.end ? '¡Al escenario!' : k ? 'Siguiente' : '¡Vamos!'; $('skip').hidden = k > 0; hud(true); if (T.glow) $(T.glow).classList.add('glow');
}
$('next').onclick = () => { if (P.T.end) tutEnd(); else tut(P.k + 1) }; $('skip').onclick = () => tutEnd();
function tutEnd() { run++; go('pick') }
function tutTick(dt) {
  const T = P.T; let hold = null; if (!T?.notes) { P.clk += dt; show($('hand'), false); return }
  P.clk += dt;
  if (T.freeze) { hold = P.notes.find(n => !n.st && n.t <= P.clk); if (hold) P.clk = hold.t }
  const b = Math.floor(slot() / 2 + 1e-6); if (b > P.beat && !hold) { P.beat = b; if (slot() > -9 && b >= -4) tone(b % 4 ? 900 : 1300, .05, .12, 'square', b % 4 ? 700 : 900), tone(120, .12, .5, 'sine', 45) }
  const h = $('hand'); show(h, hold && P.clk >= hold.t); if (hold) { h.style.left = lx(hold.l) + 'px'; h.style.top = G.yh + 'px' }
  for (const n of P.notes) {
    if (!n.st && !T.freeze && P.clk - n.t > .17) { n.st = 3; say(3) }
    if (n.st === 2) { if (P.clk >= n.te) { n.st = 1; boom(n.l, 0) } else if (!P.down[n.l] && P.clk < n.te - .16) return tut(P.k, 'Se soltó antes de tiempo. Toca y no levantes hasta que termine la cinta.') }
  }
  const last = P.notes[P.notes.length - 1];
  if (P.notes.every(n => n.st === 1 || n.st === 3) && P.clk > last.te + .7) {
    const ok = P.notes.filter(n => n.st === 1).length; if (T.need && ok < T.need) return tut(P.k, `Acertaste ${ok} de ${P.notes.length}. Va de nuevo: escucha el tambor y toca cuando la flor cruce el aro.`);
    act('salto', .8); tut(P.k + 1);
  }
}
function tutPress(l) {
  const T = P.T; if (!T?.notes) return; const w = T.freeze ? .3 : .17, n = P.notes.find(n => n.l === l && !n.st && Math.abs(n.t - P.clk) <= w);
  if (n) { n.st = n.d ? 2 : 1; const a = Math.abs(n.t - P.clk); const k = T.freeze || a < .07 ? 0 : a < .12 ? 1 : 2; say(k, P.clk - n.t); boom(l, k); n.d ? act('canta', 1.8) : act('salto', .6); return pluck(l, k) }
  if (T.freeze) { const f = P.notes.find(n => !n.st); if (f) talk(f.t <= P.clk ? 'Ese carril no. Toca el que señala la mano.' : f.l === l ? 'Todavía no. Espera a que la flor llegue al aro.' : T.t) }
}

/* ---- Entrada ---- */
const G = {}, ptr = new Map(), cv = $('cv'), X = cv.getContext('2d');
const laneAt = e => { const r = cv.getBoundingClientRect(), y = e.clientY - r.top; if (y < G.yt) return -1; return Math.max(0, Math.min(P.n - 1, Math.floor((e.clientX - r.left - G.cx) / (G.w / P.n) + P.n / 2))) };
cv.addEventListener('pointerdown', e => { e.preventDefault(); if (e.button) return; const l = laneAt(e); if (l < 0) return; try { cv.setPointerCapture(e.pointerId) } catch { } ptr.set(e.pointerId, l); press(l, e.timeStamp) });
for (const t of ['pointerup', 'pointercancel']) cv.addEventListener(t, e => { if (ptr.has(e.pointerId)) { release(ptr.get(e.pointerId)); ptr.delete(e.pointerId) } });
for (const t of ['touchstart', 'touchmove', 'contextmenu']) $('play').addEventListener(t, e => { if (e.target === cv) e.preventDefault() }, { passive: false });
const MAP = { 4: { KeyD: 0, KeyF: 1, KeyJ: 2, KeyK: 3, ArrowLeft: 0, ArrowDown: 1, ArrowUp: 2, ArrowRight: 3 }, 5: { KeyD: 0, KeyF: 1, Space: 2, KeyJ: 3, KeyK: 4, ArrowLeft: 0, ArrowDown: 1, ArrowUp: 3, ArrowRight: 4 } }, held = new Set();
addEventListener('keydown', e => { if (scr !== 'play' || document.querySelector('dialog[open]')) return; if (e.key === 'Escape') return pause(); const l = MAP[P.n][e.code]; if (l == null) return; e.preventDefault(); if (e.repeat || held.has(e.code)) return; held.add(e.code); press(l, e.timeStamp) });
addEventListener('keyup', e => { const l = P && MAP[P.n][e.code]; if (l != null && held.delete(e.code)) { e.preventDefault(); release(l) } });
addEventListener('blur', () => { held.clear(); if (P) P.down.fill(0) });

/* ---- Dibujo ---- */
const lerp = (a, b, t) => a + (b - a) * t, TOP = .36;
function layout() {
  const W = cv.clientWidth, H = cv.clientHeight, z = Math.min(devicePixelRatio || 1, 2); if (!W || !H || !P) return; if (cv.width !== Math.round(W * z)) cv.width = Math.round(W * z); if (cv.height !== Math.round(H * z)) cv.height = Math.round(H * z);
  Object.assign(G, { W, H, z, cx: W / 2, w: Math.min(W, P.n * 145, H * (P.n > 4 ? 1 : .86)), yt: Math.max(H * .41, P.l ? 0 : Math.min(330, H * .46)), yh: H - Math.max(96, H * .165) });
  seats();
  G.fr = pad(Math.ceil(W / 2), Math.ceil(H / 2), x => { const w = W / 2, h = H / 2, q = Math.min(w, h) * .13; for (const [a, b, c, d, k] of [[0, 0, q, 0, 0], [w, 0, w - q, 0, 2], [0, 0, 0, q, 3], [0, h, 0, h - q, 1]]) { const g = x.createLinearGradient(a, b, c, d); g.addColorStop(0, COL[k] + 'cc'); g.addColorStop(1, COL[k] + '00'); x.fillStyle = g; x.fillRect(0, 0, w, h) } });
  const i = IMG['st_' + P.v.st]; // el piso del escenario queda donde empiezan los carriles
  G.bg = pad(cv.width, cv.height, x => {
    x.scale(z, z); x.fillStyle = P.v.deep; x.fillRect(0, 0, W, H); if (i) { const h = Math.max(G.yt / .86, W / 1260 * 540), w = h * 1260 / 540; x.drawImage(i, (W - w) / 2, G.yt - h * .86, w, h); G.ib = G.yt + h * .14 } else G.ib = G.yt;
    let g = x.createLinearGradient(0, G.yt, 0, G.ib + 1); g.addColorStop(0, P.v.deep + '00'); g.addColorStop(1, P.v.deep); x.fillStyle = g; x.fillRect(0, G.yt, W, H);
    g = x.createLinearGradient(0, 0, 0, 110); g.addColorStop(0, '#160f3acc'); g.addColorStop(1, '#160f3a00'); x.fillStyle = g; x.fillRect(0, 0, W, 110);
    g = x.createLinearGradient(0, G.ib, 0, H); g.addColorStop(0, '#160f3a00'); g.addColorStop(1, '#160f3a'); x.fillStyle = g; x.fillRect(0, G.ib, W, H);
  });
}
const sc = y => lerp(TOP, 1, (y - G.yt) / (G.yh - G.yt)), xe = (e, y) => G.cx + (e - P.n / 2) * G.w / P.n * sc(y), lx = l => xe(l + .5, G.yh);
const K = 1.7, K1 = 1 / (1 + K), yOf = d => lerp(G.yt, G.yh, (1 / Math.max(.2, 1 + K * d) - K1) / (1 - K1)); // d: 0 en el aro, 1 en el horizonte
const quad = (a, b, y1, y2) => { X.beginPath(); X.moveTo(xe(a, y1), y1); X.lineTo(xe(b, y1), y1); X.lineTo(xe(b, y2), y2); X.lineTo(xe(a, y2), y2); X.closePath() };
const petals = Array.from({ length: calm ? 0 : 26 }, () => ({ x: Math.random(), y: Math.random(), v: .03 + Math.random() * .06, a: Math.random() * 6, s: .5 + Math.random() * .9 }));
/* Público: siluetas de espaldas a los lados de los carriles. Saltan con la racha y se apagan con los abucheos */
const FAN = [0, 1, 2, 3].flatMap(h => [0, 1].map(up => pad(120, 220, x => { // h: peinado; up: brazos arriba
  const ink = '#0c0726', line = (a, w) => { x.lineWidth = w; x.beginPath(); a.forEach(([u, v], i) => i ? x.lineTo(u, v) : x.moveTo(u, v)); x.stroke() };
  const body = () => {
    x.lineCap = x.lineJoin = 'round';
    if (up) { line([[36, 128], [24, 88], [30, 46]], 13); if (h !== 2) line([[84, 128], [98, 92], [90, 52]], 13) }
    x.beginPath(); x.moveTo(24, 220); x.lineTo(28, 140); x.quadraticCurveTo(32, 116, 60, 114); x.quadraticCurveTo(88, 116, 92, 140); x.lineTo(96, 220); x.fill(); x.fillRect(52, 98, 16, 22);
    x.beginPath(); x.ellipse(60, 86, 19, 22, 0, 0, 7); x.fill();
    if (h === 0) { x.beginPath(); x.arc(43, 66, 10, 0, 7); x.arc(77, 66, 10, 0, 7); x.fill() }
    if (h === 1) { x.beginPath(); x.moveTo(38, 80); x.quadraticCurveTo(34, 140, 42, 152); x.lineTo(78, 152); x.quadraticCurveTo(86, 140, 82, 80); x.fill() }
    if (h === 2) { x.beginPath(); for (const [u, v] of [[40, 78], [38, 60], [50, 66], [58, 54], [66, 66], [80, 58], [81, 80]]) x.lineTo(u, v); x.fill() }
    if (h === 3) { x.beginPath(); x.ellipse(60, 60, 8, 9, 0, 0, 7); x.fill(); line([[60, 66], [74, 74], [80, 118]], 9) }
  };
  x.fillStyle = x.strokeStyle = '#8f7bff'; x.save(); x.translate(0, -2.5); body(); x.restore(); x.fillStyle = x.strokeStyle = ink; body(); // borde de luz del escenario
  x.globalCompositeOperation = 'destination-out'; const g = x.createLinearGradient(0, 150, 0, 220); g.addColorStop(0, '#0000'); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(0, 150, 120, 70);
})));
function seats() { // lugares a los lados, de la fila lejana a la cercana, sin pisar los carriles
  const a = [], { W, H, yt } = G, rnd = Math.random; G.ema = 0; G.cuts ??= 0;
  for (let i = 0; i < 4; i++) { const y = yt + H * (.055 + i * .062), k = Math.min(W, 900) / 390 * (.27 + i * .075), w = 66 * k, half = G.w / 2 * sc(y) + 30 * k; for (let d = half; d < W / 2 + w; d += w * (.85 + rnd() * .35)) for (const m of [-1, 1]) a.push({ x: G.cx + m * (d + rnd() * w * .2), y: y + rnd() * 8 * k, k, h: rnd() * 4 | 0, ph: rnd(), am: .7 + rnd() * .6, c: rnd() * 4 | 0, st: rnd() < .62, al: .8 + i * .066 }) }
  G.fans = a.filter((_, i) => G.cuts < 1 || (G.cuts < 2 ? (i >> 1) % 2 : (i >> 1) % 4 === 1)).sort((u, v) => u.y - v.y);
}
function publico(now, dt, beat, hot) {
  if (!P.l || !G.fans) return; if (dt) G.ema = lerp(G.ema || .016, dt, .012); if (G.ema > .027 && G.cuts < 2 && now - (G.ct || now - 1e4) > 3000) { G.ct = now; G.cuts++; seats() } // equipo lento: menos gente
  const S = P.S, boo = now - (P.bt || -1e6) < 4500;
  const goal = P.lost || boo ? -1 : P.over || hot ? 1.25 : S.life < 30 && S.combo < 8 ? -.3 : .2 + Math.min(1, S.combo / 50) * .8; P.mood = lerp(P.mood ?? .3, goal, Math.min(1, dt * (goal < 0 ? 5 : 2.5)));
  const m = P.mood, jump = calm ? 0 : Math.max(0, m);
  for (const f of G.fans) {
    const t = beat + f.ph * (m > .9 ? .12 : .45), b = Math.abs(Math.sin(t * Math.PI)), up = m > .28 + f.ph * .5, y = f.y - b * jump * f.am * 20 * f.k + (m < 0 ? -m * 9 * f.k : 0), sw = calm ? 0 : Math.sin(t * Math.PI + (m < 0 ? now / 130 : 0)) * (m < 0 ? .05 : .07), w = 120 * f.k, h = 220 * f.k;
    X.save(); X.translate(f.x, y); X.rotate(sw); X.globalAlpha = f.al; X.drawImage(FAN[f.h * 2 + (up ? 1 : 0)], -w / 2, -h * .52, w, h);
    if (f.st && up) { // barra de luz en la mano
      const c = hot ? 3 : f.c, sx = -30 * f.k, sy = (46 - 114) * f.k, g = 30 * f.k * (1 + b * .3); X.globalAlpha = Math.min(1, m) * .95; X.strokeStyle = COL[c]; X.lineWidth = 6 * f.k; X.lineCap = 'round'; X.beginPath(); X.moveTo(sx, sy); X.lineTo(sx + 3 * f.k, sy - 24 * f.k); X.stroke(); X.globalCompositeOperation = 'lighter'; X.globalAlpha *= .7; X.drawImage(GLOW[c], sx - g, sy - 12 * f.k - g, g * 2, g * 2)
    }
    X.restore();
  }
  X.globalAlpha = 1;
}
function zetta(now, beat, hot) {
  const z = P.z; let a = 'baile', f; if (z) { const u = (now - z.t) / z.dur; if (u < 1 || z.lock) { a = z.a; f = Math.min(7, Math.floor(u * 8)) } else P.z = null }
  if (f == null) { // a = hoja, f = cuadro. Cada baile dura dos pulsos
    const b = Math.max(0, beat), i = Math.floor(b / 2) * 2, m = (P.v.dance || {})[i % 16]; f = Math.floor(((beat % 2 + 2) % 2) * 4);
    if (hot) { a = 'sinfonia'; if (i / 2 % 2) f = f < 4 ? 0 : 7 } else if (P.l && P.S.life < 25) { a = 'derrota'; f = 1 + (f >> 2) } else if (P.l && m) a = m;
  }
  const im = IMG[a]; if (!im) return; const h = Math.min(2.3, (G.yt - (P.l ? 62 : 192)) / 200), k = Math.max(P.l ? .8 : .66, h), b = calm ? 0 : Math.pow(1 - ((beat % 1) + 1) % 1, 3), sy = k * (1 - b * .025), sx = k * (1 + b * .02), y = G.yt + G.H * .025;
  X.save(); X.translate(G.cx, y); X.scale(1, .26); let g = X.createRadialGradient(0, 0, 0, 0, 0, 95 * k); g.addColorStop(0, hot ? '#ffd35ccc' : '#2fe0d8aa'); g.addColorStop(1, '#2fe0d800'); X.fillStyle = g; X.beginPath(); X.arc(0, 0, 95 * k, 0, 7); X.fill(); X.restore();
  const q = .47; X.imageSmoothingQuality = 'high'; X.drawImage(im, f * 400, 0, 400, 450, G.cx - 200 * q * sx, y - 446 * q * sy, 400 * q * sx, 450 * q * sy);
}
function effects(dt, au, pul) {
  const { W, H } = G; if (P.paused) dt = 0; fuera(); X.globalCompositeOperation = 'lighter';
  P.rg = P.rg.filter(q => (q.t += dt) < q.l); for (const q of P.rg) { if (q.t < 0) continue; const u = q.t / q.l, r = q.r * (1 - (1 - u) ** 3); X.globalAlpha = (1 - u) * .8; X.strokeStyle = q.c; X.lineWidth = 2 + (1 - u) * 14; X.beginPath(); X.ellipse(q.x, q.y, r, r * q.flat, 0, 0, 7); X.stroke() }
  X.globalCompositeOperation = 'source-over';
  P.pt = P.pt.filter(q => (q.t += dt) < q.l); for (const q of P.pt) { q.vy += q.g * dt; q.vx *= 1 - dt * .9; q.x += q.vx * dt; q.y += q.vy * dt; q.a += q.w * dt; const u = q.t / q.l, k = q.s * (1 - u * .5) / 32, c = Math.cos(q.a) * k * G.z, n = Math.sin(q.a) * k * G.z; X.globalAlpha = Math.min(1, (1 - u) * 2) * (q.y > G.yt && FLOR.includes(q.im) ? .4 : 1); X.setTransform(c, n, -n, c, q.x * G.z, q.y * G.z); X.drawImage(q.im, -32, -32) }
  X.setTransform(G.z, 0, 0, G.z, 0, 0);
  if (au > 0) { X.globalAlpha = au * (.55 + pul * .35); X.drawImage(G.fr, 0, 0, W, H) }
  if (P.flash > 0) { X.globalAlpha = P.flash * .7; X.fillStyle = '#fffbe6'; X.fillRect(0, 0, W, H); P.flash -= dt * 2.6 } X.globalAlpha = 1; X.restore();
}
// deja dibujar en todos lados menos en el tablero y los botones
function fuera() { const m = 5; X.save(); X.beginPath(); X.rect(0, 0, G.W, G.H); X.moveTo(xe(0, G.yt) - m, G.yt); X.lineTo(xe(P.n, G.yt) + m, G.yt); X.lineTo(xe(P.n, G.H) + m, G.H); X.lineTo(xe(0, G.H) - m, G.H); X.closePath(); X.clip('evenodd') }
function draw(now, dt) {
  const { W, H, z, yt, yh } = G, s = slot(), beat = s / 2, hot = P.S.hot(s) && !P.lost, pul = calm ? .3 : Math.pow(1 - ((beat % 1) + 1) % 1, 2), ap = P.v.ap / mem.speed;
  X.setTransform(1, 0, 0, 1, 0, 0); X.globalAlpha = 1; X.drawImage(G.bg, 0, 0); X.setTransform(z, 0, 0, z, 0, 0);
  if ((P.v.st === 'concierto' || P.v.st === 'opera' || hot) && !calm) { X.globalCompositeOperation = 'lighter'; for (let i = 0; i < 4; i++) { const a = Math.sin(beat * .39 + i * 1.7) * .5, x0 = W * (.14 + i * .24), L = yt * 1.25; const gr = X.createLinearGradient(0, 0, 0, L); gr.addColorStop(0, COL[i]); gr.addColorStop(.8, COL[i] + '00'); X.globalAlpha = .2 + pul * .2; X.fillStyle = gr; X.beginPath(); X.moveTo(x0, -10); X.lineTo(x0 + Math.sin(a - .09) * L, L); X.lineTo(x0 + Math.sin(a + .09) * L, L); X.fill() } X.globalCompositeOperation = 'source-over'; X.globalAlpha = 1 }
  P.aura = Math.max(0, Math.min(1, (P.aura || 0) + (hot ? dt * 4 : -dt * 2.5))); const au = P.aura;
  if (au > 0) { // rayos que giran detrás de Zetta y resplandor al pulso
    const y = yt * .62, L = Math.hypot(W, H) * .6; X.save(); X.beginPath(); X.rect(0, 0, W, yt); X.clip(); X.globalCompositeOperation = 'lighter'; X.translate(G.cx, y);
    const g = X.createRadialGradient(0, 0, 10, 0, 0, L); g.addColorStop(0, '#ffe9a8'); g.addColorStop(.3, '#2fe0d8'); g.addColorStop(1, '#b79bff00'); X.fillStyle = g; X.globalAlpha = au * (.2 + pul * .16);
    X.beginPath(); for (let i = 0; i < 14; i++) { const a = i * Math.PI / 7 + (calm ? 0 : beat * .11), q = i % 2 ? .07 : .13; X.moveTo(0, 0); X.lineTo(Math.cos(a - q) * L, Math.sin(a - q) * L); X.lineTo(Math.cos(a + q) * L, Math.sin(a + q) * L) } X.fill();
    const q = yt * (.75 + pul * .12); X.globalAlpha = au * .42; X.drawImage(GLOW[3], -q, -q, q * 2, q * 2); X.restore();
    if (hot && !calm) { const b = Math.floor(beat); if (b !== P.fb) { P.fb = b; firework(); if (b % 4 === 0) ring(G.cx, yt + 8, G.w * .7, '#ffd35c', .7, 0, .26) } if (RND() < dt * 26) P.pt.push({ x: G.cx + (RND() - .5) * yt * .6, y: yt + 6, vx: (RND() - .5) * 30, vy: -90 - RND() * 130, g: -30, t: 0, l: .9 + RND() * .6, s: 14 + RND() * 14, im: RND() < .4 ? STAR : GLOW[RND() * 4 | 0], a: RND() * 6, w: 3 }) }
  }
  zetta(now, beat, hot); publico(now, dt, beat, hot);
  // carriles
  let g = X.createLinearGradient(0, yt, 0, H); g.addColorStop(0, '#0b072400'); g.addColorStop(.12, '#0b0724b0'); g.addColorStop(1, '#0b0724e0'); X.fillStyle = g; quad(0, P.n, yt, H); X.fill();
  for (let l = 0; l < P.n; l++) { P.glow[l] = P.down[l] ? 1 : Math.max(0, P.glow[l] - dt * 5); if (P.glow[l] > 0) { g = X.createLinearGradient(0, yt, 0, yh); g.addColorStop(.25, COL[ci(l)] + '00'); g.addColorStop(1, COL[ci(l)] + '99'); X.globalAlpha = P.glow[l]; X.fillStyle = g; quad(l, l + 1, yt, H); X.fill(); X.globalAlpha = 1 } }
  if (au > 0) { // olas de color que bajan por los carriles, una por pulso
    X.globalCompositeOperation = 'lighter'; const c0 = Math.floor(beat); for (let b = 0; b < 4; b++) { const f = (b + 1 - (beat - c0)) / 4, y1 = yOf(f), y2 = yOf(Math.max(0, f - .13)); X.globalAlpha = au * .1; X.fillStyle = COL[((c0 + b) % 4 + 4) % 4]; quad(0, P.n, y1, y2); X.fill() } X.globalCompositeOperation = 'source-over'; X.globalAlpha = 1;
  }
  X.lineWidth = 1.5; for (let b = Math.ceil(s / 2); b < (s + ap / P.E) / 2; b++) { const y = yOf((slotT(b * 2) - P.clk) / ap); X.strokeStyle = b % 4 ? '#ffffff1c' : '#ffffff55'; X.beginPath(); X.moveTo(xe(0, y), y); X.lineTo(xe(P.n, y), y); X.stroke() }
  for (let e = 0; e <= P.n; e++) { const o = e % P.n === 0; X.strokeStyle = o ? (hot ? '#ffd35c' : '#2fe0d8') : '#ffffff30'; if (o && au > 0) { X.globalAlpha = au * .35; X.lineWidth = 16 + pul * 12; X.beginPath(); X.moveTo(xe(e, yt), yt); X.lineTo(xe(e, H), H); X.stroke(); X.globalAlpha = 1 } X.lineWidth = o ? 3 + pul * 2.5 : 1.5; X.beginPath(); X.moveTo(xe(e, yt), yt); X.lineTo(xe(e, H), H); X.stroke() }
  // aros
  const cw = G.w / P.n; for (let l = 0; l < P.n; l++) {
    const x = lx(l), r = cw * (.42 + pul * .02 + P.glow[l] * .02); X.beginPath(); X.ellipse(x, yh, r, r * .42, 0, 0, 7); X.fillStyle = P.glow[l] ? COL[ci(l)] + 'bb' : '#160f3acc'; X.fill(); X.lineWidth = 4; X.strokeStyle = COL[ci(l)]; X.stroke(); X.lineWidth = 1.5; X.strokeStyle = '#ffffffcc'; X.beginPath(); X.ellipse(x, yh, r * .8, r * .32, 0, 0, 7); X.stroke();
    if (!touch) { X.fillStyle = '#fff'; X.font = '700 22px "Barlow Condensed",sans-serif'; X.textAlign = 'center'; X.textBaseline = 'middle'; X.fillText(KEYS[P.n][l], xe(l + .5, Math.min(H - 20, yh + cw * .42)), Math.min(H - 20, yh + cw * .42)) }
  }
  // combo y palabra, detrás de las flores para no taparlas
  X.textAlign = 'center'; X.textBaseline = 'middle'; const ym = lerp(yt, yh, .36), q = P.pop;
  if (P.l && P.S.combo > 4) { const u = q ? Math.min(1, (now - q.t) / 120) : 1; X.fillStyle = hot ? '#ffd35c' : '#fff'; X.globalAlpha = .8; X.font = `italic 800 ${Math.round((q?.big ? 92 : 66) * (1.15 - .15 * u))}px "Barlow Condensed",sans-serif`; X.strokeStyle = '#160f3a'; X.lineWidth = 6; X.lineJoin = 'round'; X.strokeText(P.S.combo, G.cx, ym); X.fillText(P.S.combo, G.cx, ym); X.globalAlpha = 1 }
  if (q && now - q.t < 520) { const u = (now - q.t) / 520; X.globalAlpha = u > .6 ? (1 - u) / .4 : 1; X.font = `italic 800 ${34 + (1 - Math.min(1, u * 6)) * 14}px "Barlow Condensed",sans-serif`; X.lineWidth = 6; X.lineJoin = 'round'; X.strokeStyle = '#160f3a'; X.fillStyle = ['#ffd35c', '#2fe0d8', '#e3d8ff', '#ff6f8a'][q.k]; X.strokeText(WORD[q.k], G.cx, ym + 52); X.fillText(WORD[q.k], G.cx, ym + 52); if (q.late) { X.font = '600 17px Barlow,sans-serif'; X.lineWidth = 4; X.strokeText(q.late, G.cx, ym + 78); X.fillStyle = '#fff'; X.fillText(q.late, G.cx, ym + 78) } X.globalAlpha = 1 }
  // destellos
  const fx = IMG.fx; P.fx = P.fx.filter(f => now - f.t < 260); for (const f of P.fx) { const u = (now - f.t) / 260, r = cw * [1.55, 1.25, .85][f.k] * (hot ? .75 : 1); if (fx) X.drawImage(fx, Math.floor(u * 4) * 192, 0, 192, 192, lx(f.l) - r / 2, yh - r * .62, r, r); if (hot && f.k < 2) { const h = (yh - yt) * .3 * (1 - u * .5), g = X.createLinearGradient(0, yh, 0, yh - h); g.addColorStop(0, '#fff6d0'); g.addColorStop(.3, COL[ci(f.l)]); g.addColorStop(1, COL[ci(f.l)] + '00'); X.globalCompositeOperation = 'lighter'; X.globalAlpha = (1 - u) * .35; X.fillStyle = g; quad(f.l + .12, f.l + .88, yh - h, yh); X.fill(); X.globalCompositeOperation = 'source-over'; X.globalAlpha = 1 } }
  // cintas largas, uniones y flores, de atrás hacia adelante
  const vis = []; for (const n of P.notes) { if (n.t - P.clk > ap) break; if (n.st === 1 || (n.st === 3 && P.clk - n.t > .5) || n.te < P.clk - .5) continue; vis.push(n) }
  for (const n of vis) if (n.d) { const y1 = yOf(Math.min(1, (n.te - P.clk) / ap)), y2 = n.st === 2 ? yh : Math.min(H, yOf((n.t - P.clk) / ap)); if (y2 <= y1) continue; X.globalAlpha = n.st === 3 ? .25 : n.st === 2 ? .95 : .7; X.fillStyle = COL[ci(n.l)]; quad(n.l + .27, n.l + .73, y1, y2); X.fill(); X.fillStyle = '#ffffffb0'; quad(n.l + .44, n.l + .56, y1, y2); X.fill(); X.globalAlpha = 1 }
  for (let i = vis.length - 1; i >= 0; i--) {
    const n = vis[i], d = (n.t - P.clk) / ap, y = n.st === 2 ? yh : yOf(d), k = sc(y), w = cw * 1.06 * k, x = xe(n.l + .5, y); X.globalAlpha = n.st === 3 ? Math.max(0, .5 - (P.clk - n.t)) : Math.min(1, (1 - d) * 7);
    const m = vis[i - 1]; if (m && m.s === n.s && !m.st && !n.st) { X.strokeStyle = '#fff'; X.lineWidth = 5 * k; X.beginPath(); X.moveTo(x, y); X.lineTo(xe(m.l + .5, y), y); X.stroke() }
    if (hot && !n.st) { const q = w * (.72 + pul * .12), al = X.globalAlpha; X.globalAlpha = al * .4; X.drawImage(GLOW[3], x - q, y - q * .55, q * 2, q * 1.1); X.globalAlpha = al }
    X.drawImage(NOTE[ci(n.l)], x - w / 2, y - w * .26, w, w / 2); X.globalAlpha = 1; if (n.st === 2 && !calm && Math.random() < .3) boom(n.l, 2);
  }
  effects(dt, au, pul);
  fuera(); for (const p of petals) { p.y += p.v * dt * (hot ? 3 : 1); p.x += Math.sin(now / 1400 + p.a) * .0005; p.a += dt; if (p.y > 1.02) { p.y = -.03; p.x = Math.random() } X.save(); X.translate(p.x * W, p.y * yh); X.rotate(p.a); X.scale(p.s, p.s * (.5 + .5 * Math.abs(Math.sin(p.a * 1.3)))); X.globalAlpha = .75; X.drawImage(PETAL, -12, -8); X.restore() } X.restore();
  $('fev').lastElementChild.style.setProperty('--v', hot ? (P.S.until - s) / FEVER : P.S.fev); if (P.l) $('bar').style.setProperty('--v', Math.max(0, Math.min(1, s / P.C.end)));
  if (hot !== P.wasHot) { P.wasHot = hot; if (P.l) { $('play').classList.toggle('hot', hot); hud(); if (!hot && P.base != null && !P.over) sinfoniaFin() } }
}
function loop(ts) { requestAnimationFrame(loop); if (scr !== 'play' || !P) return; if (!G.bg || !P.ready) { P.ts = ts; return } const dt = tick(ts); if (P) draw(performance.now(), dt) }
requestAnimationFrame(loop);
const ro = new ResizeObserver(() => layout()); ro.observe($('play'));

/* ---- Resultados ---- */
let R = null, RS = null;
function results(won) {
  const { S, l, v, dt } = P, pct = Math.floor(P.S.acc * 1000) / 10, prog = Math.floor(Math.min(1, slot() / P.C.end) * 100); R = { l, won, sc: S.sc, ac: Math.round(S.acc * 1000), saved: false };
  const b = mem.best[v.map], rec = won && (!b || S.sc > b.sc); if (rec) { mem.best[v.map] = { sc: S.sc, rk: S.rank }; save() }
  mine = ''; go('res'); const vf = !won ? 'z_lose' : S.rank === 'S' ? 'z_win_s' : S.rank === 'C' ? 'z_win_c' : 'z_win'; $('rv').textContent = `«${VOZ[vf]}»`;
  const R0 = {}; RS = R0; const at = (t, f) => setTimeout(() => RS === R0 && scr === 'res' && f(), t); // rango, récord y luego la voz
  if (won) { at(250, () => snd('ui_rango', .7)); if (rec && b) at(1000, () => snd('ui_record', .6)) } at(!won ? 100 : rec && b ? 2300 : 1000, () => voz(vf, true)); $('res').style.backgroundImage = `url(img/st_${v.st}.webp)`; $('ri').src = won || !IMG.derrota ? 'img/vic.webp' : pad(450, 480, x => x.drawImage(IMG.derrota, 6 * 400 + 20, 140, 360, 310, 0, 92, 450, 388)).toDataURL(); $('rk').textContent = won ? S.rank : ''; $('rt').textContent = !won ? 'Se acabó la energía' : S.q[3] ? (rec && b ? '¡Tu nuevo récord!' : '¡Qué gran show!') : '¡Combo completo!'; $('rs').textContent = num(S.sc); $('rd').textContent = `${v.name}, ${v.dif.toLowerCase()}`;
  $('rc').textContent = won ? `Precisión ${pct}%. Combo máximo: ${S.max}.${rec && b ? ' ¡Nuevo récord!' : ''}` : `Llegaste al ${prog}% de la canción. Combo máximo: ${S.max}.`;
  $('rq').innerHTML = ['Perfecto', 'Genial', 'Bien', 'Fallo'].map((t, i) => `<div><b style="color:${['#ffd35c', '#2fe0d8', '#e3d8ff', '#ff8fa3'][i]}">${S.q[i]}</b>${t}</div>`).join('');
  $('sign').hidden = !won || !S.sc; $('note').textContent = ''; $('ini').value = clean(mem.ini); $('save').disabled = !$('ini').value;
  const m = dt.length > 20 ? dt.slice().sort((a, b) => a - b)[dt.length >> 1] * 1000 : 0, fix = Math.round(m / 5) * 5; $('adj').hidden = Math.abs(fix) < 25;
  $('adjT').textContent = `Tus toques salen unos ${Math.abs(fix)} ms ${fix > 0 ? 'tarde' : 'pronto'}. Puede ser el retraso del audio.`; $('adjB').onclick = () => { mem.off = Math.max(-250, Math.min(250, mem.off + fix)); save(); $('adjT').textContent = 'Listo: la próxima partida ya lo tiene en cuenta.'; $('adjB').hidden = true }; $('adjB').hidden = false;
  $('rNext').textContent = won && v.i < DIFS.length - 1 ? `Subir a ${LV[l + 1].dif}` : won ? 'Ver ranking' : 'Intentarlo otra vez'; $('rAgain').hidden = !won; $('rMenu').style.gridColumn = won ? '' : '1/-1';
}
$('rNext').onclick = () => { if (R.won && LV[R.l].i === DIFS.length - 1) { tab = R.l; from = 'res'; return go('rank') } start(R.won ? R.l + 1 : R.l) }; $('rAgain').onclick = () => start(R.l); $('rMenu').onclick = () => go('pick');

/* ---- Ranking: tabla compartida; lo que no se pueda enviar queda en este dispositivo ---- */
let db = null, tab = 1, mine = '', state = 'load'; const remote = {};
let local = (() => { try { const a = JSON.parse(localStorage.getItem('sf-ritmo-recs') || '[]'); return Array.isArray(a) ? a : [] } catch { return [] } })();
const keep = () => { try { localStorage.setItem('sf-ritmo-recs', JSON.stringify(local)) } catch { } };
const clean = t => String(t ?? '').toUpperCase().replace(/[^\p{L}]/gu, '').slice(0, 4), valid = x => x && Number.isFinite(x.sc) && x.sc > 0 && clean(x.n);
const all = l => { const a = (remote[LV[l].map] || []), ids = new Set(a.map(x => x.id)); return [...a, ...local.filter(x => x.map === LV[l].map && !ids.has(x.id))].filter(valid).sort((a, b) => b.sc - a.sc || a.at - b.at) };
const tabs = () => { // una fila de canciones (solo si hay más de una) y otra de dificultades
  const a = tab - LV[tab].i, bt = (l, t, on) => `<button data-l="${l}" aria-pressed="${on}">${t}</button>`, so = LS.filter(l => !LV[l].i);
  $('songs').hidden = so.length < 2; $('songs').innerHTML = so.map(l => bt(l + LV[tab].i, LV[l].name, l === a)).join(''); $('tabs').innerHTML = DIFS.map((_, i) => a + i).map(l => bt(l, LV[l].dif, l === tab)).join('');
};
$('songs').onclick = $('tabs').onclick = e => { const l = +e.target.dataset?.l; if (l) { tab = l; rows() } };
function rows() {
  tabs(); const a = all(tab), k = a.findIndex(x => x.id === mine), show = a.slice(0, 10).map((x, i) => [x, i]); if (k > 9) show.push([a[k], k]);
  $('rows').replaceChildren(...show.map(([x, i]) => { const li = document.createElement('li'); if (x.id === mine) li.className = 'me'; for (const [t, c, v] of [['span', '', i + 1], ['b', '', clean(x.n)], ['b', 'p', num(x.sc)], ['small', '', Number.isFinite(x.ac) ? (x.ac / 10).toFixed(0) + '%' : '']]) { const e = document.createElement(t); e.className = c; e.textContent = v; li.append(e) } return li }));
  $('rankN').textContent = state === 'off' ? 'No se pudo abrir el ranking compartido. Aquí están las puntuaciones de este dispositivo.' : a.length ? `${LV[tab].name}, ${LV[tab].dif.toLowerCase()}. El porcentaje es la precisión.` : state === 'load' ? 'Cargando el ranking…' : `Nadie ha firmado aún ${LV[tab].name} en ${LV[tab].dif}. ¡Sé la primera persona!`;
}
async function send(x) { if (!db) return false; try { await db.add(x); (remote[x.map] ??= []).some(y => y.id === x.id) || remote[x.map].push(x); local = local.filter(y => y.id !== x.id); keep(); return true } catch { return false } }
$('ini').oninput = e => { const v = clean(e.target.value); if (!e.isComposing && e.target.value !== v) e.target.value = v; $('save').disabled = !v };
$('sign').onsubmit = async e => {
  e.preventDefault(); const n = clean($('ini').value); if (!n || !R?.won || R.saved) return; R.saved = true; mem.ini = n; save(); const x = { id: 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8), n, sc: R.sc, ac: R.ac, map: LV[R.l].map, at: Date.now() };
  mine = x.id; tab = R.l; local.push(x); keep(); $('ini').blur(); $('sign').hidden = true; const t = `${n}, quedaste en el lugar ${all(tab).findIndex(y => y.id === x.id) + 1} en ${LV[tab].dif}.`; $('note').textContent = t; tone(780, .15, .15, 'triangle', 1200);
  if (!await send(x) && mine === x.id) $('note').textContent = t + ' Se guardó solo en este dispositivo.'; rows();
};
async function connect() {
  const see = () => { rows(); if (scr === 'pick') cards() }, off = () => { if (state !== 'on') { state = 'off'; see() } }, timer = setTimeout(off, 10000); try { db = await openRecords() } catch { } if (!db) { clearTimeout(timer); return off() }
  for (const l of LS) db.watch(LV[l].map, a => { remote[LV[l].map] = a; state = 'on'; clearTimeout(timer); see() }, off);
  for (const x of [...local]) if (valid(x)) await send(x); see();
}
rows(); cards(); connect();
}
