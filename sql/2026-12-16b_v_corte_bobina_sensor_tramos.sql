-- 16b (German 16/12): bolsas por bobina = golpes de los minutos en que SU pista corta film (mov>0), no «desde el
-- escaneo hasta el último movimiento» (estiraba la cuenta con un pulso suelto al sacar la bobina o con el enhebrado
-- de la siguiente antes de escanearla: C2 p1 BOB-09475 daba 3.360, eran 2.233).
-- Corte de cuenta: primera quietud de 2 min seguidos con la máquina golpeando (cayó la cortina = se acabó o se pinchó).
-- Después de esa quietud, sin escaneo nuevo en la pista:
--   * si la bobina ya había dado ≥ 97 % de sus bolsas → lo que se corte es OTRA bobina sin escanear: no suma.
--   * si no (pinchada/rota y re-enhebrada, la misma bobina) → sigue sumando, con tope 105 % de sus bolsas.
-- Mismas columnas y tipos que la versión anterior (la usan v_corte_oc_sensor y v_corte_alarmas).
CREATE OR REPLACE VIEW public.v_corte_bobina_sensor AS
WITH b AS (
  SELECT o.id AS ocb_id, o.orden_corte_id, o.maquina_id AS maquina, o.pista, o.pista_en AS carga_en,
         o.pista_contador AS golpes_carga, o.metros_usados,
         lead(o.pista_en) OVER (PARTITION BY o.maquina_id, o.pista ORDER BY o.pista_en, o.id) AS prox_carga_en,
         p.metros_por_bolsa
  FROM orden_corte_bobinas o
  JOIN ordenes_corte oc ON oc.id = o.orden_corte_id
  LEFT JOIN productos p ON p.id = oc.producto_id
  WHERE o.pista >= 1 AND o.pista <= 4 AND o.pista_en IS NOT NULL AND o.pista_contador IS NOT NULL
), k AS (
  SELECT b.*, s.tc, s.a, s.bb, s.fin_en, s.golpes_fin,
         CASE WHEN b.metros_usados > 0 AND b.metros_por_bolsa > 0 THEN b.metros_usados / b.metros_por_bolsa END AS esp
  FROM b
  LEFT JOIN LATERAL (
    WITH mm AS (
      SELECT m.ts, m.golpes, m.golpes - lag(m.golpes) OVER w AS dg, m.mov - lag(m.mov) OVER w AS dm
      FROM corte_pistas_minutos m
      WHERE m.maquina = b.maquina AND m.pista = b.pista
        AND m.ts >= b.carga_en - interval '1 minute' AND m.ts <= COALESCE(b.prox_carga_en, now())
      WINDOW w AS (ORDER BY m.ts)
    ), x AS (
      SELECT ts, golpes, COALESCE(dg,0) AS dg, COALESCE(dm,0) AS dm, (COALESCE(dm,0) = 0 AND COALESCE(dg,0) > 0) AS q
      FROM mm WHERE ts > b.carga_en
    ), y AS (
      SELECT x.*, sum(CASE WHEN q THEN 0 ELSE 1 END) OVER (ORDER BY ts) AS grp FROM x
    ), z AS (
      SELECT y.*, CASE WHEN q THEN count(*) OVER (PARTITION BY grp ORDER BY ts) - 1 ELSE 0 END AS qrun FROM y
    ), c AS (SELECT min(ts) AS tc FROM z WHERE q AND qrun >= 2)
    SELECT c.tc,
           COALESCE(sum(z.dg) FILTER (WHERE z.dm > 0 AND (c.tc IS NULL OR z.ts < c.tc)), 0)::bigint AS a,
           COALESCE(sum(z.dg) FILTER (WHERE z.dm > 0 AND c.tc IS NOT NULL AND z.ts >= c.tc), 0)::bigint AS bb,
           max(z.ts) FILTER (WHERE z.dm > 0) AS fin_en,
           (array_agg(z.golpes ORDER BY z.ts DESC) FILTER (WHERE z.dm > 0))[1] AS golpes_fin
    FROM z CROSS JOIN c GROUP BY c.tc
  ) s ON true
), r AS (
  SELECT k.*,
    (COALESCE(k.a,0) + CASE WHEN k.tc IS NULL THEN 0
                            WHEN k.esp IS NULL THEN COALESCE(k.bb,0)
                            WHEN k.a >= 0.97 * k.esp THEN 0
                            ELSE LEAST(COALESCE(k.bb,0), GREATEST(round(1.05 * k.esp) - k.a, 0)) END)::bigint AS bolsas
  FROM k
)
SELECT r.ocb_id, r.orden_corte_id, r.maquina, r.pista, r.carga_en, r.prox_carga_en, r.golpes_carga,
       r.golpes_fin, r.fin_en,
       r.bolsas AS bolsas_sensor,
       round(r.metros_usados / NULLIF(r.metros_por_bolsa, 0::numeric)) AS bolsas_esperadas,
       round(100.0 * r.bolsas::numeric / NULLIF(r.metros_usados / NULLIF(r.metros_por_bolsa, 0::numeric), 0::numeric), 1) AS pct,
       CASE
         WHEN u.ts IS NULL THEN 'sin_sensor'
         WHEN r.prox_carga_en IS NULL THEN 'en_curso'
         WHEN r.fin_en IS NULL THEN 'pista_sin_movimiento'
         WHEN r.esp IS NULL THEN 'sin_metros'
         WHEN 100.0 * r.bolsas::numeric / r.esp > 105 THEN 'alto'
         WHEN 100.0 * r.bolsas::numeric / r.esp < 95 THEN 'bajo'
         ELSE 'ok'
       END AS estado,
       u.cortina AS cortina_ahora,
       u.ts AS dato_en
FROM r
LEFT JOIN LATERAL (
  SELECT m.ts, m.cortina FROM corte_pistas_minutos m
  WHERE m.maquina = r.maquina AND m.pista = r.pista
    AND m.ts >= r.carga_en - interval '00:02:00' AND m.ts <= COALESCE(r.prox_carga_en, now())
  ORDER BY m.ts DESC LIMIT 1
) u ON true;
