// Momentos de neón: el objeto de luz que Zetta toca en el pico de cada canción.
// gu guitarra (Rondo Riot), tc teclado (We Are One Tonight), mi micrófono (Rehearsal Is Over), ci cinta (Still in Bloom)
const Neon = (() => {
  const TEAL = '#2fe0d8', ROSA = '#ff5cb8', LILA = '#a884ff', ORO = '#ffd35c', PAL = [TEAL, LILA, ROSA, ORO], TAU = Math.PI * 2;
  const azar = n => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x) }, lim = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  // trazo de tubo: sombra (para que se lea en escenarios claros), halo ancho, halo medio y centro casi blanco. g = grosor del centro
  const HONDO = { [TEAL]: '#04565c', [ROSA]: '#8a0f58', [LILA]: '#40209a', [ORO]: '#8a4a00' };
  const tubo = (X, p, col, g, w, q = 0, claro = '#ffffff') => { const o = X.globalCompositeOperation; X.globalCompositeOperation = 'source-over'; X.lineWidth = g * 3; X.globalAlpha = w * .5; X.strokeStyle = HONDO[col]; X.stroke(p); X.globalCompositeOperation = o; for (const [m, a, c] of [[5.4, .15 + q * .15, col], [2.7, .32 + q * .2, col], [1, 1, claro]]) { X.lineWidth = g * m; X.globalAlpha = w * a; X.strokeStyle = c; X.stroke(p) } };
  const camino = (ps, cierra) => { const p = new Path2D(); ps.forEach(([x, y], i) => p[i ? 'lineTo' : 'moveTo'](x, y)); if (cierra) p.closePath(); return p };
  const FLOR = (() => { const p = new Path2D(); for (let i = 0; i <= 60; i++) { const a = i / 60 * TAU, r = 19 + 6.5 * Math.abs(Math.cos(a * 2.5)); p[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r) } return p })();
  const chispa = (X, x, y, r) => { X.beginPath(); X.moveTo(x, y - r); X.quadraticCurveTo(x, y, x + r, y); X.quadraticCurveTo(x, y, x, y + r); X.quadraticCurveTo(x, y, x - r, y); X.quadraticCurveTo(x, y, x, y - r); X.fill() };

  const D = {
    gu(X, N, now, q, calm) { // cuerpo de flor
      const [ax, ay] = N.a, [bx, by] = N.b, w = N.w, k = Math.hypot(bx - ax, by - ay) / 100; X.translate(ax, ay); X.rotate(Math.atan2(by - ay, bx - ax)); X.scale(k, k);
      const flor = new Path2D(); flor.addPath(FLOR, new DOMMatrix([1, 0, 0, .92, -6, 0])); const palo = new Path2D('M17 -2.6L88 -1.8L92 -5L104 -3.4L101 0L104 3.4L92 5L88 1.8L17 2.6Z');
      X.globalAlpha = w * .3; X.fillStyle = '#123a5c'; X.fill(flor); X.fill(palo); X.globalCompositeOperation = 'lighter'; tubo(X, flor, TEAL, 1.7, w, q, '#d8fffb'); tubo(X, palo, TEAL, 1.7, w, q, '#d8fffb');
      X.globalAlpha = w * (.75 + q * .25); X.fillStyle = ORO; X.beginPath(); X.arc(-6, 0, 6 + q * 1.5, 0, 7); X.fill();
      X.lineWidth = .8; X.strokeStyle = '#fff3c4'; for (let j = -1; j < 2; j++) { X.beginPath(); for (let i = 0; i <= 24; i++) { const x = -14 + i * 4.4, y = j * 1.5 + (calm ? 0 : Math.sin(i / 24 * Math.PI) * Math.sin(now * .09 + j * 2 + i * .5) * (.5 + q * 1.6)); X[i ? 'lineTo' : 'moveTo'](x, y) } X.stroke() }
      if (!calm) for (let i = 0; i < 6; i++) { const f = (now / 900 + i / 6) % 1; X.globalAlpha = w * (1 - f) * .9; X.fillStyle = i % 2 ? ORO : '#b58cff'; chispa(X, 10 + i * 15 + f * 10, -8 - f * 34 + Math.sin(f * 6 + i) * 4, 3.4) }
    },
    tc(X, N, now, q, calm) { // teclado en arco: se encienden las teclas bajo sus manos
      const [R, Y, Z] = N.tecl, n = 14, A = 1.2, w = N.w, u = N.u, pt = (a, v) => N.p(Math.sin(a) * (R + v * .07), Y + .025 - v * .15, Z + Math.cos(a) * (R + v * .07)), an = i => -A + 2 * A * i / n;
      const arco = (v, a = -A, b = A, m = 24) => Array.from({ length: m + 1 }, (_, i) => pt(a + (b - a) * i / m, v)), marco = camino([...arco(-.12, -A - .05, A + .05), ...arco(1.12, -A - .05, A + .05).reverse()], true);
      X.globalAlpha = w * .62; X.fillStyle = '#0f1440'; X.fill(marco); X.globalCompositeOperation = 'lighter';
      const luz = Array(n).fill(0); for (const [x, y, z] of N.manos) { const a = Math.atan2(x, z - Z + .02), f = lim(1 - (y - Y - .02) / .13), i = Math.floor((a + A) / (2 * A) * n); if (i >= 0 && i < n && f > 0) luz[i] = Math.max(luz[i], f) }
      if (!calm) for (let i = 0; i < n; i++) luz[i] = Math.max(luz[i], .5 * lim(1 - Math.abs(((N.q * 3.5) % n) - i) / 1.6) * (1 - q * .3));
      for (let i = 0; i < n; i++) {
        const a = an(i) + .012, b = an(i + 1) - .012, c = PAL[Math.floor(i / n * 4)], t = camino([pt(a, 0), pt(b, 0), pt(b, 1), pt(a, 1)], true); X.fillStyle = c; X.globalAlpha = w * (.16 + luz[i] * .75); X.fill(t); X.lineWidth = u * .006; X.strokeStyle = c; X.globalAlpha = w * .8; X.stroke(t);
        if (luz[i] > .35 && !calm) { const [x0, y0] = pt(a, 0), [x1, y1] = pt(b, 0), h = u * .34 * luz[i], g = X.createLinearGradient(0, y0, 0, y0 - h); g.addColorStop(0, c); g.addColorStop(1, c + '00'); X.fillStyle = g; X.globalAlpha = w * .42 * luz[i]; X.beginPath(); X.moveTo(x0, y0); X.lineTo(x1, y1); X.lineTo(x1 + (x1 - N.o[0]) * .12, y1 - h); X.lineTo(x0 + (x0 - N.o[0]) * .12, y0 - h); X.fill() }
      }
      X.globalCompositeOperation = 'source-over'; X.fillStyle = '#0b0b2e'; X.globalAlpha = w * .9; for (let i = 1; i < n; i++) if (![0, 3].includes(i % 7)) { const a = an(i); X.fill(camino([pt(a - .035, 0), pt(a + .035, 0), pt(a + .035, .56), pt(a - .035, .56)], true)) }
      X.globalCompositeOperation = 'lighter'; tubo(X, marco, TEAL, u * .015, w, q, '#d8fffb');
      if (!calm) for (let i = 0; i < 7; i++) { // notas que suben
        const v = now / 1500 + i / 7, f = v % 1, s = Math.floor(v) * 7 + i, a = (azar(s) * 2 - 1) * 1.1, [x, y] = pt(a, 0), r = u * .042, xx = x + Math.sin(f * 5 + s) * u * .05 + (x - N.o[0]) * f * .5, yy = y - f * u * .95; X.globalAlpha = w * Math.min(1, f * 6) * (1 - f) * .95; X.fillStyle = X.strokeStyle = PAL[s & 3]; X.lineWidth = u * .017; X.beginPath(); X.ellipse(xx, yy, r, r * .75, -.4, 0, TAU); X.fill(); X.beginPath(); X.moveTo(xx + r * .9, yy); X.lineTo(xx + r * .9, yy - r * 3.6); X.quadraticCurveTo(xx + r * 2.3, yy - r * 2.9, xx + r * 1.9, yy - r * 1.7); X.stroke() }
    },
    mi(X, N, now, q, calm) { // micrófono de pie
      const [b, t] = N.g.map(p => N.p(...p)), w = N.w, u = N.u, dx = t[0] - b[0], dy = t[1] - b[1], L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L; X.globalCompositeOperation = 'lighter';
      const pie = new Path2D(); pie.ellipse(b[0], b[1], u * .17, u * .045, 0, 0, TAU); tubo(X, pie, ROSA, u * .015, w, q, '#ffe3f3'); X.globalAlpha = w * (.16 + q * .2); X.fillStyle = ROSA; X.fill(pie);
      const e = u * .1, palo = camino([b, [t[0] - ux * e, t[1] - uy * e]]); tubo(X, palo, ROSA, u * .02, w, q, '#ffe3f3'); const m = [b[0] + dx * .56, b[1] + dy * .56]; tubo(X, camino([[m[0] - uy * u * .03, m[1] + ux * u * .03], [m[0] + uy * u * .03, m[1] - ux * u * .03]]), ORO, u * .02, w, q, '#fff6d8');
      X.save(); X.translate(t[0], t[1]); X.rotate(Math.atan2(ux, -uy)); X.scale(u, u); const cab = new Path2D(); cab.ellipse(0, 0, .058, .068, 0, 0, TAU); const man = new Path2D('M-.036 .062L-.02 .165L.02 .165L.036 .062Z');
      X.globalCompositeOperation = 'source-over'; X.globalAlpha = w * .6; X.fillStyle = '#3a1450'; X.fill(cab); X.fill(man); X.globalCompositeOperation = 'lighter'; X.save(); X.clip(cab); X.lineWidth = .007; X.strokeStyle = ORO; X.globalAlpha = w * .75; X.beginPath(); for (let i = -3; i < 4; i++) { X.moveTo(i * .03 - .07, -.07); X.lineTo(i * .03 + .07, .07); X.moveTo(i * .03 + .07, -.07); X.lineTo(i * .03 - .07, .07) } X.stroke(); X.restore(); tubo(X, cab, ORO, .013, w, q, '#fff6d8'); tubo(X, man, ROSA, .011, w, q, '#ffe3f3'); X.restore();
      if (!calm) { // ondas de voz a los dos lados, y corazones que suben
        const v = N.canta ? 1 : .35; for (let i = 0; i < 3; i++) { const f = (N.q / 2 + i / 3) % 1, r = u * (.14 + f * .62); X.lineCap = 'round'; for (const s of [0, Math.PI]) { const p = new Path2D(); p.arc(t[0], t[1], r, s - .42, s + .42); tubo(X, p, i % 2 ? LILA : TEAL, u * .012, w * v * (1 - f) * Math.min(1, f * 6)) } }
        for (let i = 0; i < 6; i++) { const z = now / 2100 + i / 6, f = z % 1, s = Math.floor(z) * 6 + i, d = i % 2 ? 1 : -1, r = u * (.035 + azar(s) * .03) * Math.min(1, f * 5), x = t[0] + d * u * (.3 + azar(s + 9) * .45) + Math.sin(f * 7 + s) * u * .04, y = t[1] + u * (.35 - f * .95), h = new Path2D(); h.moveTo(x, y + r); h.bezierCurveTo(x - r * 2, y - r * .3, x - r * .9, y - r * 1.5, x, y - r * .5); h.bezierCurveTo(x + r * .9, y - r * 1.5, x + r * 2, y - r * .3, x, y + r); tubo(X, h, s % 3 ? ROSA : ORO, u * .011, w * (1 - f) * Math.min(1, f * 5) * .9) }
      }
    },
    ci(X, N, now, q, calm) { // cinta que sigue a su mano y flores que se abren a su alrededor
      const w = N.w, u = N.u, [m, p] = N.g.map(a => N.p(...a)); X.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 5; i++) { // una flor nueva en cada pulso
        const n = Math.floor(N.q) - i, e = N.q - n; if (n < 0 || e > 4.6) continue; const d = n % 2 ? 1 : -1, [x, y] = N.p(d * (.58 + azar(n) * .42), .3 + azar(n + 40) * 1.55, -.2), ab = 1 - (1 - lim(e / .8)) ** 3, s = u * (.0042 + azar(n + 7) * .0034) * ab * (1 + q * .06), a = w * lim((4.6 - e) / 1.6), c = [ROSA, LILA, ORO, TEAL][n % 4];
        X.save(); X.translate(x, y); X.rotate(calm ? 0 : azar(n + 3) * 6 + ab * 1.2 + e * .12); X.scale(s, s); X.globalAlpha = a * .16; X.fillStyle = c; X.fill(FLOR); tubo(X, FLOR, c, 1.9, a, q); X.globalAlpha = a; X.fillStyle = '#ffe28a'; X.beginPath(); X.arc(0, 0, 5.5, 0, 7); X.fill(); X.restore();
      }
      const n = calm ? 16 : Math.min(54, Math.floor(N.dura * 30)), ps = [p]; for (let k = 1; k <= n; k++) { const a = N.antes(k / 30), f = k / 54; ps.push(N.p(a[0] + Math.sin(k * .42 - now * .009) * .05 * f, a[1] - .30 * f * f + Math.cos(k * .36 - now * .008) * .045 * f, a[2])) }
      const suave = ps.map((c, i) => { const a = ps[i - 1] || c, b = ps[i + 1] || c; return [(a[0] + 2 * c[0] + b[0]) / 4, (a[1] + 2 * c[1] + b[1]) / 4] }), linea = camino(suave); X.lineCap = 'round';
      X.globalCompositeOperation = 'source-over'; X.lineWidth = u * .07; X.globalAlpha = w * .34; X.strokeStyle = '#7a1060'; X.stroke(linea); X.globalCompositeOperation = 'lighter'; for (const [g, a] of [[.13, .13], [.075, .16]]) { X.lineWidth = u * g; X.globalAlpha = w * (a + q * .08); X.strokeStyle = ROSA; X.stroke(linea) }
      X.globalCompositeOperation = 'source-over'; X.lineCap = 'butt'; // la cinta: cada tramo se encima un poco con el siguiente
      for (let i = 1; i < suave.length; i++) { const f = i / suave.length, a = suave[i - 1], b = suave[i], z = suave[Math.min(suave.length - 1, i + 1)]; X.globalAlpha = w * lim((1 - f) * 2.2); X.strokeStyle = `hsl(${325 - f * 145} 100% ${80 - f * 14}%)`; X.lineWidth = u * (.052 * (1 - f) + .008); X.beginPath(); X.moveTo(...a); X.lineTo(...b); X.lineTo(b[0] + (z[0] - b[0]) * .15, b[1] + (z[1] - b[1]) * .15); X.stroke() }
      X.lineWidth = u * .012; X.globalAlpha = w * .85; X.strokeStyle = '#fff'; X.lineCap = 'round'; X.stroke(camino(suave.slice(0, 22))); X.globalCompositeOperation = 'lighter';
      tubo(X, camino([m, p]), ORO, u * .018, w, q, '#fff6d8'); X.globalAlpha = w; X.fillStyle = '#fff'; chispa(X, p[0], p[1], u * (.06 + q * .05));
    }
  };
  return (X, c, now, pulso, calm) => { const N = Z3.neon(c); if (!N) return; X.save(); X.lineJoin = 'round'; X.lineCap = 'round'; D[N.k](X, N, now, calm ? .5 : Math.max(0, 1 - (pulso % 1 + 1) % 1 * 1.6), calm); X.restore() };
})();
