-- 17m — 🧪 TANDAS DE MEZCLA PREPARADAS (German 17/12: «armalo»).
-- Una fila = una tanda de material preparada en la mezcladora (500-600 kg, en pastones de 100 kg) o un conteo
-- de lo que hay en los tachos. Se registra UNA vez por tanda, no por pastón ni por orden.
--   tipo 'tanda'  : se prepararon kg de la mezcla (M4/M6/M7…).
--   tipo 'conteo' : se contó lo que hay en los tachos de esa mezcla: kg pasa a ser el stock desde ese momento.
-- Lo que hay en tachos NO se guarda (P1): = último conteo (o 0 desde la primera tanda) + tandas − kg extruidos
-- con bobinas de esa mezcla, calculado en la estación.
create table if not exists public.mezclas_preparadas (
  id bigserial primary key,
  creado_en timestamptz not null default now(),
  fecha date not null default current_date,
  tipo text not null default 'tanda' check (tipo in ('tanda','conteo')),
  mezcla text not null check (mezcla ~ '^M[0-9]+$'),
  latas int,
  kg numeric not null check (kg >= 0),
  empleado_id bigint,
  operario text,
  nota text,
  anulada boolean not null default false,
  anulada_motivo text,
  anulada_en timestamptz
);
create index if not exists mezclas_preparadas_creado on public.mezclas_preparadas(creado_en desc);
alter table public.mezclas_preparadas enable row level security;
drop policy if exists mezprep_lee on public.mezclas_preparadas;
drop policy if exists mezprep_carga on public.mezclas_preparadas;
drop policy if exists mezprep_cambia on public.mezclas_preparadas;
create policy mezprep_lee on public.mezclas_preparadas for select using (true);
create policy mezprep_carga on public.mezclas_preparadas for insert with check (true);
create policy mezprep_cambia on public.mezclas_preparadas for update using (true) with check (true);
grant select, insert, update on public.mezclas_preparadas to anon, authenticated;
grant usage, select on sequence public.mezclas_preparadas_id_seq to anon, authenticated;
