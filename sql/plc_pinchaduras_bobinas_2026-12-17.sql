-- 17h: 🎈 pinchaduras por bobina, contadas por el sensor del rodillo (PLC1).
-- Una pinchadura = una racha de minutos seguidos con el rodillo girando (bruto > 0) y al menos un 5 %
-- del minuto sin film (≥ 3 s; mínimo 2 pulsos): el sensor está en los rodillos de recolección, al final,
-- y cuando se pincha el globo el film deja de llegar 5-10 s o más (German 17/12: «el sensor lee siempre»).
-- A diferencia de 14b (_plcGloboBloques, film < 1 % del minuto) acá cuentan también los minutos
-- parciales: una pinchadura de 10 s deja el minuto con ~85 % de film.
-- Cada racha se le asigna a la bobina cuyo cierre es el primero después del arranque de la racha.
-- La respuesta del operario a «¿Se pinchó el globo?» (14b) se devuelve aparte (respuesta) pero no resta:
-- el sensor lee siempre, así que todo lo que falta de film es pinchadura.
-- Aditivo e idempotente: sólo crea/reemplaza una función de lectura.
create or replace function public.plc_pinchaduras_bobinas(p_desde date)
returns table(
  bobina_producida_id bigint, numero_bobina text, fecha date,
  extrusora_id bigint, extrusora text, bobina_tipo_id bigint, bobina_tipo text, espesor numeric,
  kg numeric, estado_calidad text, pinchaduras int, minutos_sin_film int, respuesta boolean, clientes text)
language sql stable as $$
with m as (
  select grupo, ts,
         odo_bruto - lag(odo_bruto) over w as db,
         odo_film  - lag(odo_film)  over w as df,
         extract(epoch from ts - lag(ts) over w) as dt
  from plc_minutos
  where ts >= p_desde - interval '3 days'
  window w as (partition by grupo order by ts)
), g as (
  select grupo, ts, dt, (db > 0 and db - df >= greatest(2, 0.05 * db)) as es_g
  from m where db >= 0 and df >= 0 and dt > 0
), e as (
  select grupo, ts, es_g,
         case when es_g and (not coalesce(lag(es_g) over (partition by grupo order by ts), false) or dt > 90)
              then 1 else 0 end as ini
  from g
), ev as (            -- cada minuto sin film, con el cierre (bobina) al que pertenece
  select e.ini, c.id as cierre_id
  from e
  join lateral (select pc.id from plc_cierres pc
                where pc.grupo = e.grupo and pc.cerrado_en >= e.ts
                order by pc.cerrado_en limit 1) c on true
  where e.es_g
), pc as (
  select cierre_id, sum(ini)::int as pinch, count(*)::int as mins from ev group by cierre_id
), oc as (
  select ocb.bobina_producida_id, string_agg(distinct o.cliente, ' · ') as clientes
  from orden_corte_bobinas ocb join ordenes_corte o on o.id = ocb.orden_corte_id
  group by 1
)
select bp.id as bobina_producida_id, bp.numero_bobina, bp.fecha_produccion as fecha,
       bp.extrusora_id, ex.nombre as extrusora, bp.bobina_tipo_id, b.nombre as bobina_tipo, b.espesor,
       bp.kg_reales as kg, bp.estado_calidad,
       coalesce(pc.pinch, 0) as pinchaduras,
       coalesce(pc.mins, 0) as minutos_sin_film,
       c.globo_pinchado as respuesta, oc.clientes
from bobinas_producidas bp
join plc_cierres c on c.id = bp.plc_cierre_id and not coalesce(c.descartado, false)
left join pc on pc.cierre_id = c.id
left join extrusoras ex on ex.id = bp.extrusora_id
left join bobinas b on b.id = bp.bobina_tipo_id
left join oc on oc.bobina_producida_id = bp.id
where bp.fecha_produccion >= p_desde and not coalesce(bp.anulada, false);
$$;
grant execute on function public.plc_pinchaduras_bobinas(date) to anon, authenticated;
