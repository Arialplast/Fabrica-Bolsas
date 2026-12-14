-- Producción de corte (hoja aparte del informe semanal). Reemplazar __DESDE__ y __HASTA__ (timestamptz, los mismos de `rango`).
-- ev: tramos por pista del sensor de cortinas (PLC 2): [máquina, pista, estado C/Q/E/P, inicio, fin (epoch s), golpes].
-- car: bobinas cargadas en cada pista (desde 15 días antes, para saber qué bobina estaba puesta al arrancar):
--      [máquina, pista, cargada (epoch s), OC, código, producto, peso_por_bolsa kg, metros_por_bolsa, kg_reales (con tubo), metros_reales, tubo kg, bobina].
select json_build_object(
'ev',(select json_agg(json_build_array(maquina,pista,trim(estado),extract(epoch from inicio)::bigint,extract(epoch from fin)::bigint,golpes_fin-golpes_ini) order by maquina,pista,inicio,id)
  from corte_eventos where fin >= '__DESDE__' and inicio < '__HASTA__'),
'car',(select json_agg(json_build_array(x.maquina_id,x.pista,extract(epoch from coalesce(x.pista_en,x.fecha_asignacion))::bigint,oc.numero_orden,p.codigo,p.descripcion,p.peso_por_bolsa,p.metros_por_bolsa,bp.kg_reales,bp.metros_reales,bp.tara_tubo_kg,bp.numero_bobina) order by coalesce(x.pista_en,x.fecha_asignacion))
  from orden_corte_bobinas x join ordenes_corte oc on oc.id=x.orden_corte_id join productos p on p.id=oc.producto_id join bobinas_producidas bp on bp.id=x.bobina_producida_id
  where coalesce(x.pista_en,x.fecha_asignacion) >= timestamptz '__DESDE__' - interval '15 days' and coalesce(x.pista_en,x.fecha_asignacion) < '__HASTA__')
) d;
