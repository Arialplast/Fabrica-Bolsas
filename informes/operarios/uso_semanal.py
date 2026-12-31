"""OBSOLETO desde el 31/12/2026 (build 28e): la ficha ⏱ del MES ya no lee esta foto; lee la función corte_semana de la base
(fuente única, la misma de las tareas Corte diario y semanal). No hace falta correrlo. Se deja por historia.

Foto semanal del Uso del tiempo de corte para el MES (ficha Producción y costos → ⏱ Uso del tiempo del corte).
Uso (solo con --tipo semana, después de `informe.py calc`):  python3 uso_semanal.py <dir_trabajo>
Imprime UNA sentencia SQL: correrla con execute_sql. Es la ÚNICA escritura permitida del informe (German, 23/12/2026):
guarda en configuracion «uso_corte_semanas» → sem[<lunes>][<id empleado>] = {n, fich, cort, arr, cie} (minutos).
"""
import json, os, sys
W = sys.argv[1]
M = json.load(open(os.path.join(W, 'metricas.json')))
assert M['tipo'] == 'semana', 'solo para el informe semanal'
k0, _, a0, _ = M['periodos'][0]
lunes = a0[:10]
sem = {}
for e, x in M['emp'].items():
    if x['area'] != 'Corte': continue
    w = x['agg'].get(k0) or {}
    if not w.get('dias'): continue
    sem[e] = {'n': int(w['dias']), 'fich': round(w['fich']), 'cort': round(w['cort']), 'arr': round(w['arr']), 'cie': round(w['cie'])}
if not sem: sys.exit('sin cortadores con datos esta semana: no guardar nada')
js = json.dumps(sem, separators=(',', ':')).replace("'", "''")
hoy = __import__('datetime').date.today().isoformat()
print(f"""insert into configuracion (clave, valor) values ('uso_corte_semanas', '{{"v":1,"sem":{{}}}}') on conflict (clave) do nothing;
update configuracion set valor = jsonb_set(jsonb_set(valor::jsonb, '{{sem,{lunes}}}', '{js}'::jsonb, true), '{{act}}', '"{hoy}"'::jsonb, true)::text where clave = 'uso_corte_semanas' returning clave;""")
