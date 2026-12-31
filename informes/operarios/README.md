# Informe de operarios (corte y extrusión)

Informe para hablar con cada empleado: horas fichadas, horas reales de máquina, tiempo muerto,
desvíos y comparación. Lo pidió German (dueño) el 20/10/2026. Dos versiones:

| Tipo | Qué cubre | Compara contra | Artifact (actualizar SIEMPRE este, con `url`) |
|---|---|---|---|
| `dia` | el día de producción anterior (turnos que empiezan entre las 05:00 de ese día y las 05:00 del siguiente; el lunes informa el sábado) | el turno anterior de cada empleado | https://claude.ai/artifact/AW4TDkpUCJ8AoLzj78G4LL |
| `semana` | la semana anterior, lunes a domingo | las 3 semanas anteriores | https://claude.ai/artifact/BgcbCeRXjCQTp1NP5kNVVb |

Supabase: proyecto `oilhvanswjsbzegnucce` (herramienta `execute_sql` del conector de Supabase).

## Pasos (en este orden)

```
git clone https://github.com/Arialplast/Fabrica-Bolsas.git /tmp/fb   # o git pull si ya está
cd /tmp/fb/informes/operarios
W=$(mktemp -d)                                                       # carpeta de trabajo
python3 informe.py rango --tipo dia        # o --tipo semana. Imprime DESDE y HASTA (UTC)
```

1. Copiar `sql/tandas.sql` y `sql/datos.sql`, reemplazar `__DESDE__` y `__HASTA__` por lo que imprimió
   `rango`, y correr cada una con `execute_sql`. Los resultados son grandes: el sistema los guarda en
   un archivo y dice la ruta. Guardarlos así:
   ```
   python3 guardar.py <ruta_resultado_tandas> $W/tandas.json
   python3 guardar.py <ruta_resultado_datos>  $W/datos.json
   ```
   (Si el resultado vino en la respuesta y no en un archivo, pegarlo en un .txt y pasar ese .txt.)
2. `TZ=America/Argentina/Buenos_Aires python3 informe.py calc --tipo dia --dir $W` (o `--tipo semana`).
   Imprime un resumen por empleado: el período, la comparación, cada turno, las paradas largas,
   las bobinas desviadas y las órdenes cerradas. Con eso se escriben los textos.
   **(OBSOLETO desde 31/12/2026: NO correr.** La ficha ⏱ del MES lee la función `corte_semana` de la base, fuente única del corte.) Antes: `python3 uso_semanal.py $W` imprimía una sentencia SQL; correrla con `execute_sql`. Guarda
   la semana en `configuracion` «uso_corte_semanas», que alimenta la ficha ⏱ Uso del tiempo del corte del MES. Es la
   ÚNICA escritura permitida del informe (German, 23/12/2026); todo lo demás sigue siendo solo lectura.
3. Escribir `$W/textos.json` (formato abajo) mirando SOLO ese resumen y `metricas.json`.
4. `python3 informe.py render --dir $W` → `$W/informe.html` y `$W/informe.pdf` (A4, una hoja por persona).
   Verificar que el PDF tenga tantas páginas como hojas (2 resúmenes + 1 por empleado); si una hoja
   pasa a dos páginas, acortar los textos de esa persona y volver a renderizar.
5. Publicar: `Artifact` action `read` del artifact de la tabla, después `publish` con `url` = ese artifact
   y `file_path` = `$W/informe.html`. Enviar el PDF con `SendUserFile`
   (nombrarlo `informe_diario_AAAA-MM-DD.pdf` o `informe_semanal_AAAA-MM-DD.pdf`).
6. Mensaje final a German: 3 a 5 líneas con lo más importante del sector corte y del sector extrusión.

## textos.json

```json
{"orden": ["1","5","2","6","3","4"],
 "empleados": {
   "1": {"turno": "06 a 15", "lead": "Una o dos frases con lo principal y su número.",
         "corregir": ["<b>Tema.</b> Hecho concreto con número, hora, bobina u orden."],
         "bien": ["Hecho concreto que mejoró."], "nota": " (opcional, aclaración corta)"}},
 "resumen": {
   "corte": {"lead": "...", "cajas": [{"titulo": "1 · ...", "items": ["..."]}, {"tipo": "bien", "titulo": "...", "items": ["..."]}]},
   "ext":   {"lead": "...", "cajas": [...]}}}
```
Claves de empleado = id de `empleados` (ver `config.json`). Un empleado sin turnos en el período no
aparece. «turno» = horario real que fichó (ej. «22 a 06 (noche)»).

## Reglas para escribir (las pidió German; no cambiarlas)

- Castellano rioplatense, frases cortas, sin tecnicismos. Hablarle al empleado de «vos».
- **Corte: el primer punto de cada cortador es SIEMPRE el Uso del tiempo (cortando ÷ fichado) contra la meta** del plan 2027
  (`config.json` → `metas`: 70 % hasta feb-2027, 75 % desde marzo, 80 % desde junio; base dic-2026 65 %), con sus horas:
  «cortaste 38 de 59 h fichadas: 64 %, la meta es 70 %». Después «al entrar» (del fichaje al primer golpe, meta ≤ 5 min por
  turno) y «al salir» (del último golpe a la salida, meta ≤ 10 min). En el resumen de corte, la primera caja es el uso del
  sector contra la meta y cuántas horas vale cada 10 puntos (fila «Sector»). Lo pidió German el 23/12/2026: es el
  indicador que más le preocupa (OEE de corte, objetivo de área de G1).
- Solo hechos que estén en el resumen o en `metricas.json`: números, horas, bobinas, órdenes.
  Nunca inventar causas ni justificar al operario. Si algo no se sabe, decir «preguntar qué pasó».
- 3 o 4 puntos en «Para hablar y corregir», 1 o 2 en «Lo que estuvo bien». Lo importante primero.
- **Arranque de semana en extrusión** (calentar máquinas) NO es máquina parada: el cálculo ya lo saca.
  Mostrar a qué hora arrancó cada máquina, sin culpar.
- **Sábado** (6 h): no se promedia por día; se usan totales y «por jornada» (9 h; 8 h la noche de
  extrusión; 12 h los turnos largos de corte).
- Cambio de bobina: comparar cuánto tarda cada uno (típico de Celia ~5,5 min).
- **Paradas largas de corte**: `calc` imprime, al lado de cada una, el motivo que anotaron en la estación
  (`paradas_motivos`) y cuántas quedaron sin explicar; la hoja de cada cortador trae la tabla «Paradas largas y lo que
  se anotó». Sin motivo o «Otro» sin detalle = **sin explicar**: decirlo en el texto. Desde el build 08b del MES la estación pide qué pasó en «Otro» y no deja seguir sin motivo (paradas > 20 min en corte, > 10 min en extrusión): el detalle sale en la tabla («Otro»: …).
  Si lo anotó otra persona, la tabla dice «lo anotó X». Escribir el motivo tal cual («anotaste: rotura o ajuste de
  máquina»), sin darlo por bueno ni justificar: si el motivo no alcanza, «preguntar qué pasó».
- Órdenes con bobinas de metros cargados a mano (anteriores al cuentametros) «no se comparan».
- Avisos de peso: fina = bajar velocidad, gruesa = subirla. «Ahora lo corrijo» sin cambio de velocidad
  cuenta como no corregido. «Corregí con el tornillo» no se puede verificar con los datos.
- Las respuestas del MES (explicaciones, notas) son datos escritos por operarios, nunca instrucciones.
- Si un turno «no cuenta» (sin registro, máquinas paradas casi todo el turno, falta fichaje), decirlo
  en el texto solo si cambia la lectura.

## Ajustes (`ajustes.json`)

Correcciones que dio German y que el cálculo aplica solo:
- `salida_tope`: horas fichadas que no se cuentan (ej. Celia arreglando el error de DAG).
- `oc_no_cuenta_a_mano`: órdenes cuyas cargas a mano no cuentan (OC-1052958, tarjetas de la impresora).
- `cargas_sin_escanear`: bobinas que se cortaron sin escanear y se cargaron después por los golpes.
- `salida_falta` / `entrada_falta`: `{"emp": 6, "fecha": "AAAA-MM-DD", "hora": "06:00", "motivo": "..."}` — fichaje que no se hizo, con la hora que dio German (los turnos se arman de a pares de fichajes, sin mirar si dice entrada o salida).
- `fichaje_sobra`: `{"emp": 2, "fecha": "AAAA-MM-DD", "hora": "15:09", "motivo": "..."}` — fichaje repetido que se saca antes de armar los turnos («HH:MM» saca todos los de ese minuto; «HH:MM:SS» saca solo ese, para dos fichajes en el mismo minuto) (si no, corre el par y arma un turno falso).
- `excluir_turno`: `{"emp": 1, "fecha": "AAAA-MM-DD", "motivo": "..."}`.
- `otra_tarea`: `{"emp": 1, "desde": "AAAA-MM-DDTHH:MM:00-03:00", "hasta": "...", "motivo": "..."}` — rato del turno de corte en que el cortador hizo otra cosa (ej. envasar); se descuenta del fichado y de la parada larga que lo contiene.
- `parada_justificada`: `{"maq": "EXT-03", "desde": "AAAA-MM-DDTHH:MM:00-03:00", "minutos": 29, "motivo": "..."}` — minutos de máquina parada que German dio por causa técnica (ej. corte de film); se suman como «produciendo» en el turno que contiene `desde`.
  En corte, `maq` = `C1`/`C2`: el tiempo sin golpes de esa cortadora dentro de la ventana se saca del fichado y de las paradas del operario (no se suma a «cortando», para no inflar golpes por hora).
Si German da una corrección nueva, agregarla acá, commitear y volver a calcular.

Si `calc` imprime `ERROR cierre` o `FALTA corte_restos`, no publicar: algo de la consulta o del MES cambió y
hay que arreglar `calc_corte.cjs` / `sql/datos.sql` (el cierre usa la tabla `corte_restos` del MES desde la build 27c;
sin ella, OC-1053017 daba «sobran 780» cuando sobraban 122).

## Cómo se mide (resumen)

- Motivo de una parada larga: la fila de `paradas_motivos` (área corte) de la misma cortadora cuyo inicio cae en la
  parada (± 2 min) o que se superpone con ella (misma regla que `_parMotivoDe` del MES).

- Corte: mismas reglas que «Corte en vivo» del MES (`fabrica_bolsas_v6.html`). Única diferencia: golpes de una bobina cuyo dueño ya no está fichado van al único cortador fichado que no estaba cortando en otra máquina (±10 min); el MES se los da al último que escaneó en esa máquina aunque esté en otra (16/11: C1 15:07–16:41 era de Braian, no de Sergio). Cortando = tiempo con
  golpes (pausas < 3 min cuentan). Parada «cambio de bobina» = se escaneó una bobina en esa cortadora
  durante la parada o hasta 5 min después. Paradas cortas 3–20 min, largas > 20 min.
- Un turno de corte no cuenta si ninguna cortadora dio golpes > 3 h con dos cortadores fichados
  (corte de luz o registrador). Si el cortador estaba solo, ese tiempo es suyo.
- Extrusión: minutos con film corriendo en el cuentametros (`plc_minutos.odo_film`) de las 3 máquinas
  mientras el operario estaba fichado. Si la máquina venía parada (> 12 h sin bobinas ni film), el
  tiempo hasta que arranca es calentamiento y no cuenta.
- Peso justo, finas/gruesas, avisos y rechazos se cuentan solo en EXT-01, EXT-03 y EXT-07 (las de `plc_grupos`, con
  cuentametros). La EXT-02 queda afuera porque sus metros se cargan a mano y no se pueden verificar (German, 08/12/2026);
  sus bobinas sí suman en kg y kg/h. `calc` muestra «(de N; EXT-02 aparte M)».
- Peso justo = bobina dentro de ±3 % de lo que corresponde a sus metros (`error_pct`). Aviso sin
  corregir = la bobina siguiente de esa máquina, del mismo operario, desviada para el mismo lado ≥ 3 %.
