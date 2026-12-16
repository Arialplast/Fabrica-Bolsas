-- 16g — VELOCIDAD DE CORTE CON RESUMEN DIARIO (German 16/12: las 3 funciones vel_corte_* se cortaban por tiempo;
-- vel_corte_pistas_dias tardaba 7,3 s como admin recorriendo 28 días de corte_pistas_minutos).
-- Como los historiadores de planta: dato crudo por minuto + resumen por día ya calculado.
--   * corte_vel_dia      = lo que devuelve vel_corte_pistas_dias por máquina y día (+ kg cortados)
--   * corte_vacias_min   = las filas de vel_corte_pistas_vacias (minutos con golpes y pista sin film)
--   * corte_tandas_dia   = lo que devuelve vel_corte_dias por máquina y día
--   * corte_vel_dias_hechos = días cerrados ya resumidos (los que faltan se calculan en vivo: nunca hay hueco)
-- Las funciones públicas mantienen nombre, parámetro y columnas (vel_corte_pistas_dias suma la columna kg al final).
-- Días cerrados → del resumen; el primer día parcial (desde p_desde) y HOY → en vivo, buscando por (máquina, pista, ts).
-- El resumen lo completa vel_corte_resumen_refrescar() (pg_cron todas las noches 00:20, recalcula los 2 últimos días).

create table if not exists public.corte_vel_dia (
  maquina integer not null, dia date not null,
  minutos bigint, golpes bigint, bolsas bigint, g1 bigint, g2 bigint, g3 bigint, g4 bigint, kg numeric,
  actualizado_en timestamptz not null default now(),
  primary key (maquina, dia));
create table if not exists public.corte_vacias_min (
  maquina integer not null, pista integer not null, ts timestamptz not null, golpes bigint, gap bigint,
  primary key (maquina, pista, ts));
create table if not exists public.corte_tandas_dia (
  maquina integer not null, dia date not null,
  golpes bigint, golpes_con_hora bigint, seg_marcha numeric, tandas bigint,
  actualizado_en timestamptz not null default now(),
  primary key (maquina, dia));
create table if not exists public.corte_vel_dias_hechos (
  dia date primary key, hecho_en timestamptz not null default now());

alter table public.corte_vel_dia enable row level security;
alter table public.corte_vacias_min enable row level security;
alter table public.corte_tandas_dia enable row level security;
alter table public.corte_vel_dias_hechos enable row level security;
create policy corte_vel_dia_lee on public.corte_vel_dia for select using (true);
create policy corte_vacias_min_lee on public.corte_vacias_min for select using (true);
create policy corte_tandas_dia_lee on public.corte_tandas_dia for select using (true);
create policy corte_vel_dias_hechos_lee on public.corte_vel_dias_hechos for select using (true);

-- ===== cálculo en vivo de un rango [t0, t1) (misma lógica que las funciones originales) =====
create or replace function public._vel_corte_pistas_calc(t0 timestamptz, t1 timestamptz)
returns table(maquina integer, dia date, minutos bigint, golpes bigint, bolsas bigint, g1 bigint, g2 bigint, g3 bigint, g4 bigint, kg numeric)
language sql stable set search_path to 'public' as $$
  with pares as (select distinct e.maquina::int as maquina, e.pista::int as pista from corte_pistas_estado e),
  d as materialized (
    select p.maquina, p.pista, x.ts, x.dg, x.dm
    from pares p cross join lateral (
      select m.ts, m.golpes - lag(m.golpes) over (order by m.ts) as dg, m.mov - lag(m.mov) over (order by m.ts) as dm
      from corte_pistas_minutos m
      where m.maquina = p.maquina and m.pista = p.pista and m.ts < t1
        and m.ts >= coalesce((select max(m2.ts) from corte_pistas_minutos m2 where m2.maquina = p.maquina and m2.pista = p.pista and m2.ts < t0), t0)
    ) x
    where x.ts >= t0 and x.dg between 1 and 200
  ),
  seg as materialized (   -- bobina puesta en cada pista → kg por bolsa (kg netos ÷ metros × largo de la bolsa)
    select o.maquina_id::int as maquina, o.pista::int as pista, o.pista_en as s0,
           coalesce(lead(o.pista_en) over (partition by o.maquina_id, o.pista order by o.pista_en, o.id), 'infinity'::timestamptz) as s1,
           case when bp.metros_reales > 0 and pr.metros_por_bolsa > 0 and bp.kg_reales > 0 then
             (case when bp.peso_origen is not null and bp.tara_tubo_kg > 0 then bp.kg_reales - bp.tara_tubo_kg else bp.kg_reales end)
             / bp.metros_reales * pr.metros_por_bolsa end as kgpb
    from orden_corte_bobinas o
    join bobinas_producidas bp on bp.id = o.bobina_producida_id
    join ordenes_corte oc on oc.id = o.orden_corte_id
    left join productos pr on pr.id = oc.producto_id
    where o.pista between 1 and 4 and o.pista_en is not null and o.pista_en < t1 and o.pista_en > t0 - interval '10 days'
  ),
  dk as (
    select d.maquina, d.pista, d.ts, d.dg, d.dm, s.kgpb
    from d left join seg s on d.dm > 0 and s.maquina = d.maquina and s.pista = d.pista and d.ts >= s.s0 and d.ts < s.s1
  ),
  m as (
    select maquina, ts, max(dg) as dg,
           count(*) filter (where dm > 0) as pact,
           max(case when pista = 1 and dm > 0 then dg else 0 end) as g1,
           max(case when pista = 2 and dm > 0 then dg else 0 end) as g2,
           max(case when pista = 3 and dm > 0 then dg else 0 end) as g3,
           max(case when pista = 4 and dm > 0 then dg else 0 end) as g4,
           sum(case when dm > 0 then dg * coalesce(kgpb, 0) else 0 end) as kg
    from dk group by maquina, ts
  )
  select maquina, (ts at time zone 'America/Argentina/Buenos_Aires')::date,
         count(*), sum(dg)::bigint, sum(dg * pact)::bigint,
         sum(g1)::bigint, sum(g2)::bigint, sum(g3)::bigint, sum(g4)::bigint, round(sum(kg), 2)
  from m group by 1, 2
$$;

create or replace function public._vel_corte_vacias_calc(t0 timestamptz, t1 timestamptz)
returns table(maquina integer, pista integer, ts timestamptz, golpes bigint, gap bigint)
language sql stable set search_path to 'public' as $$
  with pares as (select distinct e.maquina::int as maquina, e.pista::int as pista from corte_pistas_estado e)
  select p.maquina, p.pista, x.ts, x.dg::bigint, (x.golpes - x.golpes_ult_mov)::bigint
  from pares p cross join lateral (
    select m.ts, m.golpes, m.golpes_ult_mov,
           m.golpes - lag(m.golpes) over (order by m.ts) as dg, m.mov - lag(m.mov) over (order by m.ts) as dm
    from corte_pistas_minutos m
    where m.maquina = p.maquina and m.pista = p.pista and m.ts < t1
        and m.ts >= coalesce((select max(m2.ts) from corte_pistas_minutos m2 where m2.maquina = p.maquina and m2.pista = p.pista and m2.ts < t0), t0)
  ) x
  where x.ts >= t0 and x.dg between 1 and 200 and x.dm = 0
    and x.golpes_ult_mov is not null and (x.golpes - x.golpes_ult_mov) between 16 and 1500
$$;

create or replace function public._vel_corte_tandas_calc(t0 timestamptz, t1 timestamptz)
returns table(maquina integer, dia date, golpes bigint, golpes_con_hora bigint, seg_marcha numeric, tandas bigint)
language sql stable set search_path to 'public' as $$
  select t.maquina, (t.inicio at time zone 'America/Argentina/Buenos_Aires')::date,
         sum(t.golpes)::bigint,
         sum(t.golpes) filter (where not coalesce(t.sin_hora,false))::bigint,
         round(sum(extract(epoch from (t.fin - t.inicio))) filter (where not coalesce(t.sin_hora,false) and t.fin > t.inicio)::numeric, 1),
         count(*)
  from corte_tandas t
  where t.inicio >= t0 and t.inicio < t1
    and t.fin >= t0 - interval '2 days'   -- usa el índice por fin (una tanda dura minutos)
  group by 1, 2
$$;

-- ===== refresco del resumen (sólo el dueño de la base / pg_cron) =====
create or replace function public.vel_corte_resumen_refrescar(p_dias integer default 2, p_desde date default null)
returns integer language plpgsql security definer set search_path to 'public' as $$
declare
  hoy date := (now() at time zone 'America/Argentina/Buenos_Aires')::date;
  d date; d0 date; n integer := 0; a timestamptz; z timestamptz;
begin
  d0 := coalesce(p_desde, least((select max(dia) + 1 from corte_vel_dias_hechos), hoy - p_dias), hoy - p_dias);
  d := d0;
  while d < hoy loop
    a := d::timestamp at time zone 'America/Argentina/Buenos_Aires';
    z := (d + 1)::timestamp at time zone 'America/Argentina/Buenos_Aires';
    delete from corte_vel_dia where dia = d;
    insert into corte_vel_dia(maquina, dia, minutos, golpes, bolsas, g1, g2, g3, g4, kg)
      select c.maquina, c.dia, c.minutos, c.golpes, c.bolsas, c.g1, c.g2, c.g3, c.g4, c.kg from _vel_corte_pistas_calc(a, z) c where c.dia = d;
    delete from corte_vacias_min where ts >= a and ts < z;
    insert into corte_vacias_min(maquina, pista, ts, golpes, gap) select * from _vel_corte_vacias_calc(a, z);
    delete from corte_tandas_dia where dia = d;
    insert into corte_tandas_dia(maquina, dia, golpes, golpes_con_hora, seg_marcha, tandas)
      select * from _vel_corte_tandas_calc(a, z) c where c.dia = d;
    insert into corte_vel_dias_hechos(dia, hecho_en) values (d, now()) on conflict (dia) do update set hecho_en = now();
    n := n + 1; d := d + 1;
  end loop;
  return n;
end $$;
revoke all on function public.vel_corte_resumen_refrescar(integer, date) from public, anon, authenticated;

-- ===== funciones públicas (mismo nombre, parámetro y columnas) =====
drop function if exists public.vel_corte_pistas_dias(timestamptz);
create function public.vel_corte_pistas_dias(p_desde timestamptz)
returns table(maquina integer, dia date, minutos bigint, golpes bigint, bolsas bigint, g1 bigint, g2 bigint, g3 bigint, g4 bigint, kg numeric)
language sql stable set search_path to 'public' as $$
  with l as (
    select (now() at time zone 'America/Argentina/Buenos_Aires')::date as hoy,
           (p_desde at time zone 'America/Argentina/Buenos_Aires')::date as d0
  ), dias as (   -- días cerrados entre el primero (parcial) y hoy
    select g::date as dia, (select true from corte_vel_dias_hechos h where h.dia = g::date) as hecho
    from l, generate_series(l.d0 + 1, l.hoy - 1, interval '1 day') g
  )
  select * from (
    select c.* from l, lateral _vel_corte_pistas_calc(p_desde,
             least((l.d0 + 1)::timestamp at time zone 'America/Argentina/Buenos_Aires', now() + interval '1 minute')) c
    union all
    select v.maquina, v.dia, v.minutos, v.golpes, v.bolsas, v.g1, v.g2, v.g3, v.g4, v.kg
      from corte_vel_dia v join dias on dias.dia = v.dia and dias.hecho
    union all
    select c.* from dias, lateral _vel_corte_pistas_calc(dias.dia::timestamp at time zone 'America/Argentina/Buenos_Aires',
             (dias.dia + 1)::timestamp at time zone 'America/Argentina/Buenos_Aires') c where dias.hecho is null
    union all
    select c.* from l, lateral _vel_corte_pistas_calc(l.hoy::timestamp at time zone 'America/Argentina/Buenos_Aires', now() + interval '1 minute') c
     where l.d0 < l.hoy
  ) z order by 1, 2
$$;

create or replace function public.vel_corte_pistas_vacias(p_desde timestamptz)
returns table(maquina integer, pista integer, ts timestamptz, golpes bigint, gap bigint)
language sql stable set search_path to 'public' as $$
  with l as (
    select (now() at time zone 'America/Argentina/Buenos_Aires')::date as hoy,
           (p_desde at time zone 'America/Argentina/Buenos_Aires')::date as d0
  ), dias as (
    select g::date as dia, (select true from corte_vel_dias_hechos h where h.dia = g::date) as hecho
    from l, generate_series(l.d0 + 1, l.hoy - 1, interval '1 day') g
  )
  select * from (
    select c.* from l, lateral _vel_corte_vacias_calc(p_desde,
             least((l.d0 + 1)::timestamp at time zone 'America/Argentina/Buenos_Aires', now() + interval '1 minute')) c
    union all
    select v.maquina, v.pista, v.ts, v.golpes, v.gap from corte_vacias_min v
      join dias on dias.hecho and v.ts >= dias.dia::timestamp at time zone 'America/Argentina/Buenos_Aires'
                 and v.ts < (dias.dia + 1)::timestamp at time zone 'America/Argentina/Buenos_Aires'
    union all
    select c.* from dias, lateral _vel_corte_vacias_calc(dias.dia::timestamp at time zone 'America/Argentina/Buenos_Aires',
             (dias.dia + 1)::timestamp at time zone 'America/Argentina/Buenos_Aires') c where dias.hecho is null
    union all
    select c.* from l, lateral _vel_corte_vacias_calc(l.hoy::timestamp at time zone 'America/Argentina/Buenos_Aires', now() + interval '1 minute') c
     where l.d0 < l.hoy
  ) z order by 1, 2, 3
$$;

create or replace function public.vel_corte_dias(p_desde timestamptz)
returns table(maquina integer, dia date, golpes bigint, golpes_con_hora bigint, seg_marcha numeric, tandas bigint)
language sql stable set search_path to 'public' as $$
  with l as (
    select (now() at time zone 'America/Argentina/Buenos_Aires')::date as hoy,
           (p_desde at time zone 'America/Argentina/Buenos_Aires')::date as d0
  ), dias as (
    select g::date as dia, (select true from corte_vel_dias_hechos h where h.dia = g::date) as hecho
    from l, generate_series(l.d0 + 1, l.hoy - 1, interval '1 day') g
  )
  select * from (
    select c.* from l, lateral _vel_corte_tandas_calc(p_desde,
             least((l.d0 + 1)::timestamp at time zone 'America/Argentina/Buenos_Aires', now() + interval '1 minute')) c
    union all
    select v.maquina, v.dia, v.golpes, v.golpes_con_hora, v.seg_marcha, v.tandas
      from corte_tandas_dia v join dias on dias.dia = v.dia and dias.hecho
    union all
    select c.* from dias, lateral _vel_corte_tandas_calc(dias.dia::timestamp at time zone 'America/Argentina/Buenos_Aires',
             (dias.dia + 1)::timestamp at time zone 'America/Argentina/Buenos_Aires') c where dias.hecho is null
    union all
    select c.* from l, lateral _vel_corte_tandas_calc(l.hoy::timestamp at time zone 'America/Argentina/Buenos_Aires', now() + interval '1 minute') c
     where l.d0 < l.hoy
  ) z order by 1, 2
$$;
grant execute on function public.vel_corte_pistas_dias(timestamptz) to anon, authenticated;

-- carga inicial (hecha el 16/12): select vel_corte_resumen_refrescar(2, '2026-11-02');  → 44 días, comparados contra las funciones viejas: 0 diferencias.
-- pg_cron (todas las noches 00:20 hora AR = 03:20 UTC) — APLICADO 16/12:
-- create extension if not exists pg_cron;
-- select cron.schedule('vel_corte_resumen', '20 3 * * *', $$select public.vel_corte_resumen_refrescar(2)$$);
-- Tiempos como anon (16/12): vel_corte_pistas_dias 28 d 0,10–0,24 s (antes 7,3 s) · vel_corte_pistas_vacias 7 d 0,14 s · vel_corte_dias 28 d 0,04 s.
