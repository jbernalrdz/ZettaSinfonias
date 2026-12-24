// Canciones, dificultades y puntos. No toca la pantalla: así se puede simular.
// Para esconder una canción, agrégale "oculta: true". Ninguna debe durar más de 90 segundos, salvo Rondo Riot.
// vol: volumen para que suene parejo con las demás. lead: segundos antes de que empiece. final: ya trae su propio cierre, no se desvanece.
const SONGS = [
  { id: 'weareone', st: 'concierto', name: 'We Are One Tonight', deep: '#1b0f4d', dance: { 4: 'giro', 10: 'salto', 12: 'giro' }, vol: .35, lead: 2.2, final: true },
  { id: 'rehearsal', st: 'azotea', name: 'Rehearsal Is Over', deep: '#3a1238', dance: { 2: 'giro', 8: 'salto', 14: 'giro' }, vol: .37, lead: 3, final: true },
  { id: 'bloom', st: 'parque', name: 'Still in Bloom', deep: '#0d2f5e', dance: { 6: 'giro', 10: 'salto', 14: 'giro' }, vol: .39, lead: 3, final: true },
  { id: 'rondo', st: 'opera', name: 'Rondo Riot', deep: '#36102c', dance: { 2: 'giro', 6: 'salto', 12: 'giro' }, vol: .39, lead: 2.8, final: true }
];
// win: margen en segundos para Perfecto, Genial y Bien. ap: segundos que tarda la flor en bajar.
// n: carriles, si no son cuatro.
// hurt: energía que quita un fallo. fev: aciertos perfectos para llenar la Sinfonía.
const DIFS = [
  { dk: 'facil', dif: 'Fácil', ap: 1.75, win: [.07, .13, .18], hurt: 4, fev: 28 },
  { dk: 'normal', dif: 'Normal', ap: 1.4, win: [.06, .11, .155], hurt: 5, fev: 45 },
  { dk: 'dificil', dif: 'Difícil', ap: 1.1, win: [.055, .1, .14], hurt: 5, fev: 70 },
  { dk: 'experto', dif: 'Experto', n: 5, ap: .95, win: [.045, .085, .12], hurt: 7, fev: 95 },
  { dk: 'maestro', dif: 'Maestro', n: 5, ap: .8, win: [.038, .072, .105], hurt: 8, fev: 130 }
];
// LV[0] es el ensayo; después, cada canción visible en todas sus dificultades. map identifica su ranking: no cambiarlo.
const LV = [{ name: 'Ensayo' }, ...SONGS.filter(s => !s.oculta).flatMap(s => DIFS.map((d, i) => ({ ...s, ...d, i, song: s.id, map: s.id + '-' + d.dk })))];
const PTS = [100, 70, 40], ACC = [1, .7, .4], FEVER = 32; // la Sinfonía dura 32 corcheas (4 compases)
class Score {
  constructor(lv) { this.lv = LV[lv]; this.sc = 0; this.combo = 0; this.max = 0; this.life = 100; this.q = [0, 0, 0, 0]; this.sum = 0; this.n = 0; this.fev = 0; this.until = -1e9; this.min = 100 } // min: la energía más baja
  get mult() { const c = this.combo; return 1 + (c >= 10) + (c >= 30) + (c >= 60) }
  hot(s) { return s < this.until }
  add(p, s) { this.sc += p * this.mult * (this.hot(s) ? 2 : 1) }
  // Devuelve true si este acierto enciende la Sinfonía
  hit(k, s) {
    this.combo++; this.max = Math.max(this.max, this.combo); this.add(PTS[k], s); this.q[k]++; this.sum += ACC[k]; this.n++;
    this.life = Math.min(100, this.life + [2, 1.5, .5][k]);
    if (this.hot(s)) return false;
    this.fev = Math.min(1, this.fev + ACC[k] / this.lv.fev);
    if (this.fev < 1 - 1e-9) return false;
    this.fev = 0; this.until = s + FEVER; return true;
  }
  tail(s) { this.add(50, s); this.life = Math.min(100, this.life + 1) }
  drop() { this.combo = 0; this.life = Math.max(0, this.life - this.lv.hurt / 2); this.min = Math.min(this.min, this.life) }
  miss() { this.combo = 0; this.q[3]++; this.n++; this.life = Math.max(0, this.life - this.lv.hurt); this.min = Math.min(this.min, this.life) }
  get lleno() { return this.n > 0 && !this.q[3] && this.max === this.n } // combo completo: ningún fallo ni nota larga soltada
  get acc() { return this.n ? this.sum / this.n : 0 }
  get rank() { const a = this.acc; return a >= .95 ? 'S' : a >= .88 ? 'A' : a >= .75 ? 'B' : 'C' }
}
