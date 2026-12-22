// Ranking compartido. En claude.ai usa la base de datos de la página; fuera de ahí, Supabase.
// Las dos versiones ofrecen lo mismo: add(récord) y watch(mapa, alCambiar, alFallar).
window.openRecords = async () => {
  if (window.claude?.use) {
    const db = await window.claude.use('db').catch(() => null);
    if (!db) return null;
    return {
      add: x => db.doc('ritmo/' + x.id).set({ n: x.n, sc: x.sc, ac: x.ac, map: x.map, at: x.at, o: -x.sc }), // o: ordena de mayor a menor
      watch: (map, next, fail) => db.collection('ritmo').where('map', '==', map).orderBy('o').limit(100)
        .onSnapshot(q => next(q.docs.map(d => ({ ...d.data(), id: d.id }))), fail)
    };
  }
  const c = window.RECORDS || {}, key = String(c.key || '').trim();
  const base = String(c.url || '').trim().replace(/\/(rest\/v1\/?)?$/, '');
  if (!/^https:\/\//.test(base) || !key || key.startsWith('sb_secret_')) return null;
  const table = base + '/rest/v1/ritmo_records', refresh = new Set();
  const call = (q, opt = {}) => fetch(table + q, { ...opt, cache: 'no-store', signal: AbortSignal.timeout?.(12000), headers: { apikey: key, ...opt.headers } });
  return {
    async add(x) {
      const r = await call('', {
        method: 'POST', headers: { 'Content-Type': 'application/json', Prefer: 'return=minimal' },
        body: JSON.stringify({ id: x.id, n: x.n, sc: x.sc, ac: x.ac, map: x.map })
      });
      if (!r.ok && r.status !== 409) throw new Error('Récord no guardado: ' + r.status); // 409: ya estaba guardado
      refresh.forEach(f => f());
    },
    // Mejores 100 de un nivel; se actualiza cada 30 s mientras la página está visible
    watch(map, next, fail) {
      const load = async () => {
        try {
          const r = await call(`?select=id,n,sc,ac,map,at&map=eq.${encodeURIComponent(map)}&order=sc.desc,at.asc&limit=100`);
          if (!r.ok) throw new Error(r.status);
          next((await r.json()).map(x => ({ ...x, at: Date.parse(x.at) })));
        } catch (e) { console.warn('Ranking:', e); fail(e) }
      };
      refresh.add(load); load();
      setInterval(() => document.hidden || load(), 30000);
      document.addEventListener('visibilitychange', () => document.hidden || load());
    }
  };
};
