-- Agrega el ranking de Experto y deja lista la tabla para canciones nuevas. No borra ninguna puntuación.
-- Pega todo en Supabase > SQL Editor y pulsa Run.
alter table public.ritmo_records drop constraint if exists puntos_creibles;
alter table public.ritmo_records add constraint puntos_creibles check (sc > 0 and (
    (map = 'parque-1'    and sc <= 45000) or
    (map = 'azotea-1'    and sc <= 130000) or
    (map = 'concierto-1' and sc <= 270000) or
    (map ~ '^[a-z]{2,20}-facil$'   and sc <= 60000) or
    (map ~ '^[a-z]{2,20}-normal$'  and sc <= 120000) or
    (map ~ '^[a-z]{2,20}-dificil$' and sc <= 230000) or
    (map ~ '^[a-z]{2,20}-experto$' and sc <= 420000)));
