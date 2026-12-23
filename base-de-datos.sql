-- Ranking de Zetta's Symphonies. Pega todo en Supabase > SQL Editor y pulsa Run.
-- Usa el mismo proyecto de Buscaminas marino y no toca su tabla.
-- Se puede ejecutar más de una vez sin borrar puntuaciones.

create table if not exists public.ritmo_records (
  id  text primary key check (id ~ '^r[a-z0-9]{6,30}$'),
  n   text not null check (char_length(n) between 1 and 4 and n !~ '[[:space:][:digit:][:punct:]<>&]'),
  sc  integer not null,
  ac  integer not null check (ac between 0 and 1000),
  map text not null,
  at  timestamptz not null default now(),
  -- niveles válidos y puntuación máxima creíble de cada uno
  constraint puntos_creibles check (sc > 0 and (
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
    (map = 'bloom-dificil' and sc <= 205000)))
);
create index if not exists ritmo_records_map_sc on public.ritmo_records (map, sc desc);
create index if not exists ritmo_records_at on public.ritmo_records (at);

-- Freno contra abuso: máximo 30 puntuaciones nuevas por minuto entre todos
create or replace function public.ritmo_records_limit() returns trigger
language plpgsql set search_path = '' as $$
begin
  if (select count(*) from public.ritmo_records where at > now() - interval '1 minute') >= 30 then
    raise exception 'Demasiadas puntuaciones, intenta en un minuto';
  end if;
  return new;
end $$;
drop trigger if exists ritmo_records_limit on public.ritmo_records;
create trigger ritmo_records_limit before insert on public.ritmo_records
  for each row execute function public.ritmo_records_limit();

-- Permisos: cualquiera puede ver y agregar; nadie puede cambiar ni borrar desde el juego
alter table public.ritmo_records enable row level security;
revoke all on public.ritmo_records from anon, authenticated;
grant select on public.ritmo_records to anon;
grant insert (id, n, sc, ac, map) on public.ritmo_records to anon;
drop policy if exists "ver" on public.ritmo_records;
drop policy if exists "agregar" on public.ritmo_records;
create policy "ver" on public.ritmo_records for select to anon using (true);
create policy "agregar" on public.ritmo_records for insert to anon with check (true);
