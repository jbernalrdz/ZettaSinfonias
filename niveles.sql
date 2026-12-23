-- Agrega los rankings de Fácil, Normal y Difícil. No borra ninguna puntuación.
-- Pega todo en Supabase > SQL Editor y pulsa Run.
alter table public.ritmo_records drop constraint if exists puntos_creibles;
alter table public.ritmo_records add constraint puntos_creibles check (sc > 0 and (
    (map = 'parque-1'    and sc <= 45000) or
    (map = 'azotea-1'    and sc <= 130000) or
    (map = 'concierto-1' and sc <= 270000) or
    (map = 'weareone-facil'   and sc <= 55000) or
    (map = 'weareone-normal'  and sc <= 105000) or
    (map = 'weareone-dificil' and sc <= 205000) or
    (map = 'rehearsal-facil'   and sc <= 55000) or
    (map = 'rehearsal-normal'  and sc <= 105000) or
    (map = 'rehearsal-dificil' and sc <= 205000) or
    (map = 'bloom-facil'   and sc <= 55000) or
    (map = 'bloom-normal'  and sc <= 105000) or
    (map = 'bloom-dificil' and sc <= 205000)));
