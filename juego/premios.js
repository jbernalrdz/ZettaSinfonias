// Estrellas, medallas y premios. No toca la pantalla: así se puede probar. Todo se guarda en este dispositivo.
// Estrellas de cada nivel, en bits: 1 pasar, 2 rango A o mejor, 4 combo completo.
const PREMIOS = [
  { id: 'cristal', tipo: 'flor', n: 5, name: 'Flores de cristal', desc: 'Pétalos tallados que brillan al bajar.' },
  { id: 'arcoiris', tipo: 'barra', n: 12, name: 'Barras arcoíris', desc: 'El público agita todos los colores.' },
  { id: 'fuego', tipo: 'magia', n: 20, name: 'Magia de fuego', desc: 'Las notas largas arden mientras las sostienes.' },
  { id: 'estrella', tipo: 'flor', n: 30, name: 'Flores de estrella', desc: 'Estrellas doradas en lugar de flores.' },
  { id: 'marco', tipo: 'marco', n: 40, name: 'Marco dorado', desc: 'Para presumir en tu tarjeta de compartir.' },
  { id: 'alas', tipo: 'alas', n: 60, name: 'Alas doradas', desc: 'Zetta baila con alas de luz. Solo con las 60 estrellas.' }
];
// ok recibe la partida { v, S, won, sup } y pasa(dificultad, canciones): cuántas canciones superó en esa dificultad
const MEDALLAS = [
  { id: 'primera', name: 'Primera Sinfonía', desc: 'Enciende la Súper Sinfonía por primera vez.', ico: 'M12 2v5M12 17v5M2 12h5M17 12h5M5 5l3.5 3.5M15.5 15.5L19 19M19 5l-3.5 3.5M8.5 15.5L5 19', ok: p => p.sup },
  { id: 'imparable', name: 'Imparable', desc: 'Llega a un combo de 200.', ico: 'M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 2 3 4 1-2 2-5 1-9z', ok: p => p.S.max >= 200 },
  { id: 'pelito', name: 'Por un pelito', desc: 'Baja de 10% de energía y aun así gana.', ico: 'M12 21C5 15 3 12 3 8.500a4.500 4.500 0 0 1 9-1 4.500 4.500 0 0 1 9 1c0 3.500-2 6.500-9 12.500zM12 8l-2 4h4l-2 4', ok: p => p.won && p.S.min < 10 },
  { id: 'gira', name: 'Gira completa', desc: 'Pasa las cuatro canciones en la misma dificultad.', ico: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c-5 5-5 13 0 18M12 3c5 5 5 13 0 18', ok: (p, pasa, tot) => DIFS.some((_, i) => pasa(i) >= tot) },
  { id: 'virtuosa', name: 'Virtuosa', desc: 'Todo «Perfecto» en Difícil o más.', ico: 'M7 4h10l4 6-9 11L3 10zM3 10h18M9 10l3 11 3-11-3-6z', ok: p => p.won && p.v.i > 1 && p.S.lleno && !p.S.q[1] && !p.S.q[2] },
  { id: 'maestra', name: 'Maestra', desc: 'Pasa una canción en Maestro.', ico: 'M3 8l4.500 4L12 5l4.500 7L21 8l-2 11H5z', ok: (p, pasa) => pasa(4) > 0 },
  { id: 'leyenda', name: 'Leyenda', desc: 'Pasa las cuatro canciones en Maestro.', ico: 'M7 4h10v5a5 5 0 0 1-10 0zM7 6H3c0 4 2 5 4 5M17 6h4c0 4-2 5-4 5M12 14v4M8 21h8M9 18h6', ok: (p, pasa, tot) => pasa(4) >= tot }
];
const Logros = {
  niveles: LV.slice(1),
  prepara(m) { // primera vez: reconoce lo que ya se había logrado
    m.st ??= {}; m.md ??= {}; m.eq ??= {}; m.nv ??= [];
    for (const v of this.niveles) { const b = m.best[v.map]; if (b) m.st[v.map] |= 1 | (b.rk === 'S' || b.rk === 'A' ? 2 : 0) }
    this.revisa(m, null);
  },
  cuenta: b => (b & 1) + (b >> 1 & 1) + (b >> 2 & 1),
  total(m) { return this.niveles.reduce((a, v) => a + this.cuenta(m.st[v.map] || 0), 0) },
  revisa(m, p) { // medallas y premios que faltaban por entregar
    const tot = this.niveles.filter(v => !v.i).length, pasa = i => this.niveles.filter(v => v.i === i && m.st[v.map] & 1).length, q = p || { v: { i: -1 }, S: { max: 0, min: 100, q: [] }, won: false, sup: false };
    const med = MEDALLAS.filter(x => !m.md[x.id] && x.ok(q, pasa, tot)); for (const x of med) m.md[x.id] = Date.now();
    const n = this.total(m), pre = PREMIOS.filter(x => n >= x.n && !m.md['p_' + x.id]); for (const x of pre) { m.md['p_' + x.id] = Date.now(); m.eq[x.tipo] ??= x.id } // el primero de cada tipo se pone solo
    m.nv.push(...med.map(x => x.id), ...pre.map(x => x.id)); return { med, pre };
  },
  gana(m, p) { // al terminar una partida, ganada o no. Devuelve qué hay de nuevo
    const a = m.st[p.v.map] || 0, b = p.won ? a | 1 | (p.S.acc >= .88 ? 2 : 0) | (p.S.lleno ? 4 : 0) : a; if (b) m.st[p.v.map] = b; return { antes: a, ahora: b, ...this.revisa(m, p) };
  }
};
