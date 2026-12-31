-- FUENTE ÚNICA del RITMO del corte — v2 (31/12/2026, aprobado por German): REFERENCIA FIJA POR DÍA = p90 de los 14 días que terminan
-- al cierre de esa jornada (por máquina y producto, ≥5 tandas; si no, de la máquina). Así un día da lo mismo pedido solo o dentro de
-- la semana (v1 tomaba los 14 días antes del FIN del período: el lunes 14/12 de Sergio daba 80,6 solo y 91,4 dentro de la semana).
-- La definición vigente está en la base: select pg_get_functiondef('corte_ritmo(date,date)'::regprocedure);
-- Texto de la v1: Es la CONSULTA 2 de las tareas de corte (aprobada por German 26/12) con grano fino:
-- una fila por operario × máquina × jornada (06-06) con golpes, golpes esperados al mejor ritmo (p90 de 14 días de esa máquina y
-- producto) y minutos. Ritmo de cualquier período = Σ golpes ÷ Σ esperados (suma exacta: la semana es la suma de los días).
create or replace function public.corte_ritmo(p_d1 date, p_d2 date)
returns table(op_id int, op text, m int, dia date, golpes numeric, esperado numeric, minutos numeric)
language sql stable security invoker set search_path = public as $fn$
with par as (select p_d1 d1, p_d2 d2),
lim as (select (d1+time '06:00') at time zone 'America/Argentina/Buenos_Aires' la, (d2+1+time '06:00') at time zone 'America/Argentina/Buenos_Aires' lz from par),
s as (select maquina_id m, empleado_id e, orden_corte_id oc, fecha_asignacion t from orden_corte_bobinas, lim where maquina_id in (1,2) and fecha_asignacion between lz-interval '16 days' and lz),
g as (select maquina m, inicio, fin+interval '2 seconds' fin, golpes, case when inicio-lag(fin) over w<=interval '178 seconds' then 0 else 1 end n from corte_tandas, lim where maquina in (1,2) and not coalesce(sin_hora,false) and fin>=inicio and inicio>=lz-interval '14 days' and inicio<lz window w as (partition by maquina order by inicio,id)),
c as (select m, min(inicio) a, extract(epoch from max(fin)-min(inicio))/60 mi, sum(golpes) go from (select g.*, sum(n) over (partition by m order by inicio rows unbounded preceding) k from g) y group by m,k),
r as (select c.*, u.e, o.producto_id p from c left join lateral (select e, oc from s where s.m=c.m and s.t<=c.a+interval '5 minutes' and s.t>c.a-interval '24 hours' order by s.t desc limit 1) u on true left join ordenes_corte o on o.id=u.oc),
rp as (select m,p,percentile_cont(0.9) within group (order by go/mi) v from r where mi>=5 and p is not null group by 1,2 having count(*)>=5),
rm as (select m,percentile_cont(0.9) within group (order by go/mi) v from r where mi>=5 group by 1),
f as (select r.*, coalesce(rp.v,rm.v) v from r left join rp using(m,p) join rm using(m), lim where r.a>=la)
select f.e::int, initcap(split_part(e.apellido_nombre,' ',2)), f.m::int, ((f.a at time zone 'America/Argentina/Buenos_Aires')-interval '6 hours')::date,
  sum(f.go)::numeric, sum(f.v*greatest(f.mi,0.5))::numeric, sum(f.mi)::numeric
from f join empleados e on e.id=f.e group by 1,2,3,4
$fn$;
comment on function public.corte_ritmo(date,date) is 'FUENTE ÚNICA del ritmo del corte (consulta 2 de las tareas, grano operario×máquina×jornada). Ritmo = Σgolpes/Σesperado.';
grant execute on function public.corte_ritmo(date,date) to anon, authenticated;
