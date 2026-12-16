-- Versión anterior (23n) de v_corte_bobina_sensor, para volver atrás si hace falta.
CREATE OR REPLACE VIEW public.v_corte_bobina_sensor AS
 WITH b AS (
   SELECT o.id AS ocb_id, o.orden_corte_id, o.maquina_id AS maquina, o.pista, o.pista_en AS carga_en,
     o.pista_contador AS golpes_carga, o.metros_usados,
     lead(o.pista_en) OVER (PARTITION BY o.maquina_id, o.pista ORDER BY o.pista_en, o.id) AS prox_carga_en,
     p.metros_por_bolsa
   FROM orden_corte_bobinas o JOIN ordenes_corte oc ON oc.id = o.orden_corte_id LEFT JOIN productos p ON p.id = oc.producto_id
   WHERE o.pista >= 1 AND o.pista <= 4 AND o.pista_en IS NOT NULL AND o.pista_contador IS NOT NULL
 )
 SELECT b.ocb_id, b.orden_corte_id, b.maquina, b.pista, b.carga_en, b.prox_carga_en, b.golpes_carga,
    f.golpes_ult_mov AS golpes_fin, f.ult_mov AS fin_en,
    COALESCE(GREATEST(f.golpes_ult_mov - b.golpes_carga, 0::bigint), 0::bigint) AS bolsas_sensor,
    round(b.metros_usados / NULLIF(b.metros_por_bolsa, 0::numeric)) AS bolsas_esperadas,
    round(100.0 * COALESCE(GREATEST(f.golpes_ult_mov - b.golpes_carga, 0::bigint), 0::bigint)::numeric / NULLIF(b.metros_usados / NULLIF(b.metros_por_bolsa, 0::numeric), 0::numeric), 1) AS pct,
    CASE
      WHEN u.ts IS NULL THEN 'sin_sensor'::text
      WHEN b.prox_carga_en IS NULL THEN 'en_curso'::text
      WHEN f.ult_mov IS NULL THEN 'pista_sin_movimiento'::text
      WHEN b.metros_usados IS NULL OR b.metros_por_bolsa IS NULL OR b.metros_por_bolsa = 0::numeric OR b.metros_usados = 0::numeric THEN 'sin_metros'::text
      WHEN 100.0 * (f.golpes_ult_mov - b.golpes_carga)::numeric / (b.metros_usados / b.metros_por_bolsa) > 105::numeric THEN 'alto'::text
      WHEN 100.0 * (f.golpes_ult_mov - b.golpes_carga)::numeric / (b.metros_usados / b.metros_por_bolsa) < 95::numeric THEN 'bajo'::text
      ELSE 'ok'::text
    END AS estado,
    u.cortina AS cortina_ahora, u.ts AS dato_en
   FROM b
     LEFT JOIN LATERAL ( SELECT m.ts, m.cortina FROM corte_pistas_minutos m
          WHERE m.maquina = b.maquina AND m.pista = b.pista AND m.ts >= (b.carga_en - '00:02:00'::interval) AND m.ts <= COALESCE(b.prox_carga_en, now())
          ORDER BY m.ts DESC LIMIT 1) u ON true
     LEFT JOIN LATERAL ( SELECT m.golpes_ult_mov, m.ult_mov FROM corte_pistas_minutos m
          WHERE m.maquina = b.maquina AND m.pista = b.pista AND m.ts >= (b.carga_en - '00:02:00'::interval) AND m.ts <= COALESCE(b.prox_carga_en, now()) AND m.golpes_ult_mov IS NOT NULL AND m.ult_mov >= b.carga_en
          ORDER BY m.ts DESC LIMIT 1) f ON true;
