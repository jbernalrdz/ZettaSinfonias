// Niveles y puntos. No toca la pantalla: así se puede simular.
// win: margen en segundos para Perfecto, Genial y Bien. ap: segundos que tarda la flor en bajar.
// hurt: energía que quita un fallo. fev: carga para la Sinfonía. map identifica su ranking: no cambiarlo.
const LV = [
  { name: 'Ensayo' },
  { map: 'parque-1', song: 'parque', st: 'parque', name: 'Parque del lago', dif: 'Fácil', ap: 1.75, win: [.07, .13, .18], hurt: 5, fev: 22, deep: '#0d2f5e', dance: { 6: 'ligero', 14: 'esp2' } },
  { map: 'azotea-1', song: 'azotea', st: 'azotea', name: 'La azotea', dif: 'Normal', ap: 1.4, win: [.06, .11, .155], hurt: 5, fev: 40, deep: '#3a1238', dance: { 4: 'esp1', 8: 'victoria', 12: 'esp2' } },
  { map: 'concierto-1', song: 'concierto', st: 'concierto', name: 'Concierto de hadas', dif: 'Difícil', ap: 1.1, win: [.055, .1, .14], hurt: 5, fev: 70, deep: '#1b0f4d', dance: { 2: 'fuerte', 4: 'esp2', 8: 'esp1', 10: 'victoria', 12: 'esp2' } }
];
const PTS = [100, 70, 40], ACC = [1, .7, .4], FEVER = 32; // la Sinfonía dura 32 corcheas (4 compases)
class Score {
  constructor(lv) { this.lv = LV[lv]; this.sc = 0; this.combo = 0; this.max = 0; this.life = 100; this.q = [0, 0, 0, 0]; this.sum = 0; this.n = 0; this.fev = 0; this.until = -1 }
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
  drop() { this.combo = 0; this.life = Math.max(0, this.life - this.lv.hurt / 2) }
  miss() { this.combo = 0; this.q[3]++; this.n++; this.life = Math.max(0, this.life - this.lv.hurt) }
  get acc() { return this.n ? this.sum / this.n : 0 }
  get rank() { const a = this.acc; return a >= .95 ? 'S' : a >= .88 ? 'A' : a >= .75 ? 'B' : 'C' }
}
