"""Hoja «Producción de corte» del informe semanal (A4, aparte del informe de operarios). Pedido de German, 14/12/2026.
Bolsas y kg cortados por día, por hora y por semana (S0 contra S1–S3), con las pistas medidas (PLC 2).
Regla del MES (Control de corte · pistas): bolsas = golpes de cada pista mientras corta (C)
+ tramos quietos (Q) de hasta 5 min entre dos tramos cortando (enganche).
kg = bolsas × metros por bolsa × g/m neto de la bobina cargada en esa pista ((kg_reales − tubo) ÷ metros);
si la bobina no da un g/m razonable (±30 % del teórico), se usa el peso teórico de la bolsa.
Uso (después de `informe.py calc --tipo semana`): python3 produccion.py --dir $W
Lee $W/produccion.json (sql/produccion.sql), tandas.json, datos.json y metricas.json.
Escribe $W/prod.json, $W/produccion_corte.html y $W/produccion_corte.pdf."""
import json, sys, bisect, collections, os, subprocess, argparse
from datetime import date
ap = argparse.ArgumentParser(); ap.add_argument('--dir', required=True)
D = ap.parse_args().dir

from datetime import datetime, timedelta, timezone

AR = timezone(timedelta(hours=-3))
ENG = 300
PR = json.load(open(f'{D}/produccion.json'))
ev, cargas = PR['ev'] or [], PR['car'] or []
tandas = json.load(open(f'{D}/tandas.json'))
M = json.load(open(f'{D}/metricas.json'))
if M.get('tipo') != 'semana': sys.exit('produccion.py es solo para el informe semanal (--tipo semana)')
SEM = [(k, datetime.fromisoformat(a), datetime.fromisoformat(z)) for k, e, a, z in M['periodos']]
S0 = SEM[0][1]
T0, T1 = SEM[-1][1].timestamp(), SEM[0][2].timestamp()

# bobina cargada por máquina/pista: lista ordenada de (t, kg_por_bolsa, oc, producto)
lanes_c = collections.defaultdict(list)
fuente = collections.Counter()
for maq, pista, t, oc, cod, desc, ppb, mpb, kg, m, tara, nro in cargas:
    if pista is None: continue
    kpb, src = ppb, 'teo'
    if kg and m and mpb and float(m) > 0:
        real = (float(kg) - float(tara or 0)) / float(m) * float(mpb)
        if ppb and abs(real / float(ppb) - 1) <= 0.30: kpb, src = real, 'real'
    lanes_c[(maq, pista)].append((t, float(kpb or 0), oc, desc, src))
for k in lanes_c: lanes_c[k].sort()

def bobina(maq, pista, t):
    L = lanes_c.get((maq, pista), [])
    i = bisect.bisect_right([x[0] for x in L], t) - 1
    return L[i] if i >= 0 else None

# tramos por carril
car = collections.defaultdict(list)
for maq, pista, e, a, z, g in ev:
    if z <= T0 or a >= T1 or z <= a: continue
    car[(maq, pista)].append([e, a, z, g or 0])

def hora_key(ts): return datetime.fromtimestamp(ts, AR).strftime('%Y-%m-%dT%H')

bol_h = collections.defaultdict(float)          # (maq, 'AAAA-MM-DDTHH') -> bolsas
kg_h = collections.defaultdict(float)
cort = collections.defaultdict(list)             # maq -> intervalos C (para horas cortando)
act = collections.defaultdict(float)             # (maq, dia) -> segundos-pista cortando
prod_oc = collections.defaultdict(lambda: [0.0, 0.0, '', set()])
sin_bob = 0.0; src_cnt = collections.Counter()

def repartir(maq, a, z, n, kpb):
    """reparte n bolsas del tramo [a,z) en las horas, proporcional al tiempo"""
    t = a
    while t < z:
        h = datetime.fromtimestamp(t, AR).replace(minute=0, second=0, microsecond=0)
        fin = min(z, (h + timedelta(hours=1)).timestamp())
        f = (fin - t) / (z - a)
        bol_h[(maq, h.strftime('%Y-%m-%dT%H'))] += n * f
        kg_h[(maq, h.strftime('%Y-%m-%dT%H'))] += n * f * kpb
        t = fin

for (maq, pista), L in car.items():
    L.sort(key=lambda s: s[1])
    for i, (e, a, z, g) in enumerate(L):
        cuenta = e == 'C' or (e == 'Q' and z - a <= ENG and i > 0 and L[i-1][0] == 'C' and i + 1 < len(L) and L[i+1][0] == 'C')
        if e == 'C': cort[maq].append((max(a, T0), min(z, T1)))
        if not cuenta or g <= 0: continue
        # recortar al período
        aa, zz = max(a, T0), min(z, T1); n = g * (zz - aa) / (z - a)
        b = bobina(maq, pista, a)
        kpb = b[1] if b else 0
        if b: src_cnt[b[4]] += n; po = prod_oc[b[2]]; po[0] += n; po[1] += n * kpb; po[2] = b[3]; po[3].add(maq)
        else: sin_bob += n
        repartir(maq, aa, zz, n, kpb)
        if e == 'C':
            t = aa
            while t < zz:
                d = datetime.fromtimestamp(t, AR).replace(hour=0, minute=0, second=0, microsecond=0)
                fin = min(zz, (d + timedelta(days=1)).timestamp())
                act[(maq, d.strftime('%Y-%m-%d'))] += fin - t; t = fin

def union(iv):
    iv = sorted(iv); out = []
    for a, z in iv:
        if out and a <= out[-1][1]: out[-1][1] = max(out[-1][1], z)
        else: out.append([a, z])
    return out

cort_h = collections.defaultdict(float)  # (maq, hora) -> segundos con alguna pista cortando
for maq, iv in cort.items():
    for a, z in union(iv):
        t = a
        while t < z:
            h = datetime.fromtimestamp(t, AR).replace(minute=0, second=0, microsecond=0)
            fin = min(z, (h + timedelta(hours=1)).timestamp())
            cort_h[(maq, h.strftime('%Y-%m-%dT%H'))] += fin - t; t = fin

golpes_d = collections.defaultdict(int)
for t in tandas:
    f = datetime.fromisoformat(t['fin'].replace('Z', '+00:00')).astimezone(AR)
    if T0 <= f.timestamp() < T1: golpes_d[(t['maquina'], f.strftime('%Y-%m-%d'))] += t['golpes'] or 0

def agg(pred):
    r = {'bolsas': 0.0, 'kg': 0.0, 'seg': 0.0, 'golpes': 0, 'pseg': 0.0}
    for (m, h), v in bol_h.items():
        if pred(m, h[:10]): r['bolsas'] += v; r['kg'] += kg_h[(m, h)]
    for (m, h), v in cort_h.items():
        if pred(m, h[:10]): r['seg'] += v
    for (m, d), v in golpes_d.items():
        if pred(m, d): r['golpes'] += v
    for (m, d), v in act.items():
        if pred(m, d): r['pseg'] += v
    return r

out = {'semanas': [], 'dias': [], 'horas': {}, 'oc': [], 'nota': {}}
for k, a, z in SEM:
    dz = [(a + timedelta(days=i)).strftime('%Y-%m-%d') for i in range(7)]
    w = {'k': k, 'desde': a.strftime('%d/%m'), 'hasta': (z - timedelta(days=2)).strftime('%d/%m'),
         'tot': agg(lambda m, d: d in dz), 'C1': agg(lambda m, d: m == 1 and d in dz), 'C2': agg(lambda m, d: m == 2 and d in dz)}
    out['semanas'].append(w)
for i in range(7):
    d = (S0 + timedelta(days=i)).strftime('%Y-%m-%d')
    out['dias'].append({'d': d, 'tot': agg(lambda m, dd: dd == d), 'C1': agg(lambda m, dd: m == 1 and dd == d), 'C2': agg(lambda m, dd: m == 2 and dd == d)})
for (m, h), v in bol_h.items():
    if h[:10] >= S0.strftime('%Y-%m-%d'):
        x = out['horas'].setdefault(h, {'b': 0, 'kg': 0, 'seg': 0}); x['b'] += v; x['kg'] += kg_h[(m, h)]
for (m, h), v in cort_h.items():
    if h[:10] >= S0.strftime('%Y-%m-%d') and h in out['horas']: out['horas'][h]['seg'] += v
# órdenes de la semana S0 (recalculo solo S0)
out['nota'] = {'sin_bobina_bolsas': round(sin_bob), 'kg_fuente': {k: round(v) for k, v in src_cnt.items()}}
dat = json.load(open(f'{D}/datos.json'))
a0, z0 = S0.timestamp(), SEM[0][2].timestamp()
ctl = [0, 0]
for o in dat['oc']:
    f = o.get('fecha_completada')
    if o['estado'] != 'Completada' or not f or not o['unidades_reales']: continue
    if not (a0 <= datetime.fromisoformat(f.replace('Z', '+00:00')).timestamp() < z0): continue
    po = prod_oc.get(o['numero_orden'])
    if not po: continue
    ctl[1] += 1; ctl[0] += abs(po[0] / o['unidades_reales'] - 1) <= 0.03
out['control'] = ctl
json.dump(out, open(f'{D}/prod.json', 'w'), indent=1)
for w in out['semanas']:
    t = w['tot']; print('semana',w['k'], w['desde'], round(t['bolsas']), round(t['kg']), round(t['seg']/3600, 1), t['golpes'], round(t['bolsas']/t['golpes'], 2) if t['golpes'] else None)
for d in out['dias']:
    t = d['tot']; print(d['d'], round(d['C1']['bolsas']), round(d['C2']['bolsas']), round(t['kg']), round(d['C1']['seg']/3600, 1), round(d['C2']['seg']/3600, 1), t['golpes'])
print(out['nota'])

# ===== hoja =====
P = out

DIAS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']

def n(x, d=0):
    s = f'{x:,.{d}f}'.replace(',', 'X').replace('.', ',').replace('X', '.')
    return s
def rate(t): return t['bolsas'] / (t['seg'] / 3600) if t['seg'] else 0
def ppg(t): return t['bolsas'] / t['golpes'] if t['golpes'] else 0
def pct(a, b): return (a / b - 1) * 100 if b else 0

W = P['semanas']; s0, s1 = W[0]['tot'], W[1]['tot']
prev3 = [w['tot'] for w in W[1:]]
avg = lambda f: sum(f(t) for t in prev3) / 3

def delta(a, b, unit='%', good_up=True):
    d = pct(a, b); cls = 'up' if (d >= 0) == good_up else 'down'
    flecha = '▲' if d >= 0 else '▼'
    return f'<span class="dl {cls}">{flecha} {n(abs(d))} % contra la semana anterior</span>'

tiles = [
    ('Bolsas cortadas', n(s0['bolsas']), delta(s0['bolsas'], s1['bolsas']), f"promedio 3 semanas anteriores: {n(avg(lambda t: t['bolsas']))}"),
    ('Kilos cortados', n(s0['kg']) + ' kg', delta(s0['kg'], s1['kg']), f"promedio anterior: {n(avg(lambda t: t['kg']))} kg"),
    ('Bolsas por hora cortando', n(rate(s0)), delta(rate(s0), rate(s1)), f"{n(s0['seg']/3600, 1)} h de máquina cortando"),
    ('Bolsas por golpe', n(ppg(s0), 2), delta(ppg(s0), ppg(s1)), f"{n(s0['golpes'])} golpes · pistas activas en promedio"),
]
tiles_html = ''.join(f'<div class="tile"><div class="tl">{a}</div><div class="tv">{b}</div>{c}<div class="ts">{d}</div></div>' for a, b, c, d in tiles)

# por día
dias = [d for d in P['dias'] if d['tot']['bolsas'] > 0 or d['tot']['golpes'] > 0]
mx = max(d['tot']['bolsas'] for d in dias)
filas = []
for d in dias:
    dt = date.fromisoformat(d['d']); lab = f"{DIAS[dt.weekday()]} {dt.day}/{dt.month}"
    c1, c2, t = d['C1'], d['C2'], d['tot']
    w1, w2 = c1['bolsas'] / mx * 100, c2['bolsas'] / mx * 100
    filas.append(f'<tr><th>{lab}</th><td class="barc"><div class="bar"><span class="b1" style="width:{w1:.1f}%"></span><span class="b2" style="width:{w2:.1f}%"></span></div></td>'
                 f'<td>{n(c1["bolsas"])}</td><td>{n(c2["bolsas"])}</td><td class="strong">{n(t["bolsas"])}</td><td>{n(t["kg"])}</td>'
                 f'<td>{n(c1["seg"]/3600,1)} · {n(c2["seg"]/3600,1)}</td><td>{n(rate(t))}</td><td>{n(ppg(t),2)}</td></tr>')
t = s0
filas.append(f'<tr class="tot"><th>Semana</th><td></td><td>{n(W[0]["C1"]["bolsas"])}</td><td>{n(W[0]["C2"]["bolsas"])}</td><td class="strong">{n(t["bolsas"])}</td><td>{n(t["kg"])}</td>'
             f'<td>{n(W[0]["C1"]["seg"]/3600,1)} · {n(W[0]["C2"]["seg"]/3600,1)}</td><td>{n(rate(t))}</td><td>{n(ppg(t),2)}</td></tr>')
dia_html = ''.join(filas)

# por hora: mapa de calor día × hora
H = P['horas']; hmx = max(v['b'] for v in H.values())
cab = '<tr><th></th>' + ''.join(f'<th>{h:02d}</th>' for h in range(24)) + '<th class="sum">Total</th></tr>'
rows = []
for d in dias:
    dt = date.fromisoformat(d['d']); celdas = ''
    for h in range(24):
        v = H.get(f"{d['d']}T{h:02d}", {'b': 0})['b']
        a = v / hmx
        tip = f"{n(v)} bolsas"
        celdas += f'<td style="--a:{a:.3f}" title="{DIAS[dt.weekday()]} {h:02d} h: {tip}"' + (' class="hi"' if a > .62 else '') + f'>{n(v/1000,1) if v >= 50 else ""}</td>'
    rows.append(f'<tr><th>{DIAS[dt.weekday()]} {dt.day}</th>{celdas}<td class="sum">{n(d["tot"]["bolsas"]/1000)}</td></tr>')
hora_html = cab + ''.join(rows)
# mejor hora
best_h, best_v = max(H.items(), key=lambda kv: kv[1]['b'])
bd = date.fromisoformat(best_h[:10])

# semanas
sem = []
for w in W:
    for m, lab in (('tot', f"S{w['k'][1]} · {w['desde']} al {w['hasta']}"), ('C1', 'C1'), ('C2', 'C2')):
        x = w[m]; cls = 'wk' if m == 'tot' else 'mq'
        sem.append(f'<tr class="{cls}"><th>{lab}</th><td>{n(x["bolsas"])}</td><td>{n(x["kg"])}</td><td>{n(x["seg"]/3600,1)}</td><td>{n(rate(x))}</td><td>{n(x["golpes"])}</td><td>{n(ppg(x),2)}</td></tr>')
sem_html = ''.join(sem)

fd = pct(s0['bolsas'], s1['bolsas']); fh = pct(s0['seg'], s1['seg'])
best_rate = all(rate(s0) > rate(t) for t in prev3)
titulo = (f"Se cortaron {n(s0['bolsas'])} bolsas, {n(abs(fd))} % {'menos' if fd < 0 else 'más'} que la semana anterior"
          + (f", con {n(abs(fh))} % {'menos' if fh < 0 else 'más'} horas de corte" if abs(fh) >= 5 else ''))
sub = (f"Por hora cortando fue el mejor ritmo de las cuatro semanas: {n(rate(s0))} bolsas, contra {n(rate(s1))} la semana anterior." if best_rate
       else f"Por hora cortando: {n(rate(s0))} bolsas (la semana anterior {n(rate(s1))}).")
c1, c2 = W[0]['C1'], W[0]['C2']
sub += f" La C2 hizo {n(rate(c2))} bolsas por hora con {n(ppg(c2),1)} pistas activas; la C1, {n(rate(c1))} con {n(ppg(c1),1)}."
per = f"Semana del {W[0]['desde']} al {W[0]['hasta']}/{S0.year}"

html = f'''<title>Producción de corte semanal</title>
<meta name="claude:search" content="Hoja A4 con la producción semanal de las cortadoras: bolsas cortadas y kilos por día, por hora y por semana, medidas con los sensores de pista. Tabla diaria con barras por máquina, mapa de calor de bolsas por hora y comparación con las tres semanas anteriores. Informe de producción, parte semanal de corte.">
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Barlow+Semi+Condensed:wght@500;600;700&family=Barlow:wght@400;500;600&display=swap">
<style>
/* VOICE work: parte de producción para el dueño, mismo lenguaje que el informe de operarios
   IDEA la hoja de producción que se imprime y se pega en el taller
   PICTURE barras por día (C1 / C2) y mapa de calor día × hora
   COLOUR blanco, tinta #1d2a30, verde petróleo #0f6f6a (C2) y #7fbcb6 (C1)
   TYPE Barlow Semi Condensed + Barlow, como el informe
   LAYOUT título y 4 cifras; tabla diaria con barras; mapa por hora; semanas. En teléfono se apila. */
:root{{color-scheme:light dark;--bg:light-dark(#eef1f2,#11181b);--paper:light-dark(#fff,#1a2428);--ink:light-dark(#1d2a30,#e3eaec);--muted:light-dark(#5d6b72,#9aa9af);--line:light-dark(#d5dcdf,#2e3c41);--c2:light-dark(#0f6f6a,#4fb8b0);--c1:light-dark(#7fbcb6,#2f7f78);--up:light-dark(#1d7a3f,#6fcf8f);--down:light-dark(#b3261e,#ff8a80);--heat:light-dark(#0f6f6a,#4fb8b0)}}
:root[data-theme=light]{{color-scheme:light}}:root[data-theme=dark]{{color-scheme:dark}}
*{{box-sizing:border-box;min-width:0}}
body{{background:var(--bg);color:var(--ink);font:15px/1.45 Barlow,Arial,sans-serif;padding-block:20px 40px;padding-left:max(16px,env(safe-area-inset-left,0px));padding-right:max(16px,env(safe-area-inset-right,0px));overflow-x:clip}}
.hoja{{max-width:820px;margin:0 auto;background:var(--paper);border:1px solid var(--line);padding:28px 32px;display:flex;flex-direction:column;gap:14px}}
.hh{{display:flex;justify-content:space-between;align-items:flex-end;gap:12px;flex-wrap:wrap;border-bottom:2px solid var(--ink);padding-bottom:8px}}
.kick{{font:600 13px "Barlow Semi Condensed",sans-serif;color:var(--c2)}}
h1{{font:700 clamp(24px,4vw,32px)/1.08 "Barlow Semi Condensed",sans-serif;letter-spacing:-.01em;margin:2px 0 0;max-width:30ch}}
.sem{{font-size:13px;color:var(--muted);text-align:right}}
.lead{{margin:0;font-size:15.5px;max-width:78ch}}
.tiles{{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}}
.tile{{border:1px solid var(--line);border-top:4px solid var(--c2);padding:8px 10px}}
.tl{{font:600 13px "Barlow Semi Condensed",sans-serif;color:var(--muted)}}
.tv{{font:700 26px/1.1 "Barlow Semi Condensed",sans-serif;font-variant-numeric:tabular-nums;white-space:nowrap}}
.dl{{display:block;font-size:12.5px;font-weight:600}}.up{{color:var(--up)}}.down{{color:var(--down)}}
.ts{{font-size:12.5px;color:var(--muted)}}
h2{{font:700 18px "Barlow Semi Condensed",sans-serif;margin:6px 0 4px}}
.ley{{display:flex;gap:14px;font-size:13px;color:var(--muted);margin-bottom:4px;flex-wrap:wrap}}
.ley i{{display:inline-block;width:12px;height:12px;margin-right:5px;vertical-align:-1px}}
.scroll{{overflow-x:auto}}
table{{border-collapse:collapse;width:100%;font-variant-numeric:tabular-nums;font-size:13.5px}}
th,td{{padding:5px 6px;border-bottom:1px solid var(--line);text-align:right;white-space:nowrap}}
th:first-child{{text-align:left}}
tr:first-child th{{font:600 12.5px "Barlow Semi Condensed",sans-serif;color:var(--muted);vertical-align:bottom;white-space:normal}}
.barc{{width:30%;min-width:120px}}
.bar{{display:flex;height:16px;background:color-mix(in srgb,var(--line) 40%,transparent)}}
.b1{{background:var(--c1)}}.b2{{background:var(--c2)}}
.strong{{font-weight:700}}
tr.tot th,tr.tot td{{border-top:2px solid var(--ink);font-weight:600}}
.heat td{{padding:0;height:26px;text-align:center;font-size:11px;border:1px solid var(--paper);background:color-mix(in srgb,var(--heat) calc(var(--a)*100%),transparent);color:var(--ink)}}
.heat td.hi{{color:#fff}}
.heat th{{padding:2px 3px;font-size:12px;text-align:center}}
.heat th:first-child{{text-align:left;padding-right:6px}}
.heat td.sum,.heat th.sum{{background:none;font-weight:600;text-align:right;padding-left:6px;font-size:12px}}
.wk th,.wk td{{font-weight:600;border-top:1px solid var(--ink)}}
.mq th,.mq td{{color:var(--muted);font-size:12.5px;padding-block:2px}}
.mq th{{padding-left:16px}}
.two{{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:18px;align-items:start}}
.nota{{font-size:12px;color:var(--muted);margin:0}}
.nota ul{{margin:4px 0 0;padding-left:16px}}
@media(max-width:700px){{.tiles{{grid-template-columns:repeat(2,minmax(0,1fr))}}.two{{grid-template-columns:1fr}}.hoja{{padding:18px 14px}}.barc{{min-width:80px}}}}
@page{{size:A4;margin:9mm}}
@media print{{
 :root{{color-scheme:light;--bg:#fff;--paper:#fff;--ink:#111;--muted:#555;--line:#ccc;--c2:#0f6f6a;--c1:#7fbcb6;--heat:#0f6f6a}}
 body{{padding:0;font-size:9pt;background:#fff}}
 .hoja{{border:0;padding:0;max-width:none;gap:8px;-webkit-print-color-adjust:exact;print-color-adjust:exact}}
 h1{{font-size:19pt}}.lead{{font-size:9.5pt}}.tv{{font-size:15pt}}
 table{{font-size:7.8pt}}th,td{{padding:2px 4px}}.heat td{{height:15px;font-size:6.5pt}}.heat th{{font-size:7pt}}
 h2{{font-size:11pt;margin:2px 0}}.tl,.ts,.dl,.ley{{font-size:7.5pt}}.nota{{font-size:7pt}}
}}
</style>
<section class="hoja">
<header class="hh"><div><div class="kick">Producción de corte · C1 y C2</div><h1>{titulo}</h1></div><div class="sem">{per}<br>ARIALPLAST · Berisso</div></header>
<p class="lead">{sub}</p>
<div class="tiles">{tiles_html}</div>
<div>
<h2>Por día</h2>
<div class="ley"><span><i style="background:var(--c1)"></i>C1</span><span><i style="background:var(--c2)"></i>C2</span><span>Horas: con alguna pista cortando, C1 · C2</span></div>
<div class="scroll"><table><tr><th>Día</th><th>Bolsas</th><th>C1</th><th>C2</th><th>Total</th><th>kg</th><th>Horas cortando</th><th>Bolsas por hora</th><th>Bolsas por golpe</th></tr>{dia_html}</table></div>
</div>
<div>
<h2>Por hora (miles de bolsas)</h2>
<p class="nota" style="margin-bottom:4px">La hora que más produjo fue {DIAS[bd.weekday()].lower()} {bd.day}/{bd.month} de {best_h[11:13]} a {int(best_h[11:13])+1:02d} h, con {n(best_v['b'])} bolsas entre las dos máquinas. Celda vacía: no se cortó.</p>
<div class="scroll"><table class="heat">{hora_html}</table></div>
</div>
<div class="two">
<div>
<h2>Contra las 3 semanas anteriores</h2>
<div class="scroll"><table><tr><th>Semana</th><th>Bolsas</th><th>kg</th><th>Horas cortando</th><th>Bolsas por hora</th><th>Golpes</th><th>Bolsas por golpe</th></tr>{sem_html}</table></div>
</div>
<div class="nota"><b>Cómo se mide</b><ul>
<li>Bolsas: golpes de cada pista mientras su sensor la marca cortando, más los enganches de hasta 5 min entre dos tramos cortando. Es la misma regla de Control de corte · pistas del MES.</li>
<li>Bolsas por golpe = pistas activas en promedio. La C1 tiene sensor en 2 pistas y la C2 en 4.</li>
<li>kg = bolsas × metros por bolsa × g/m neto de la bobina cargada en esa pista (balanza sin tubo ÷ metros). Si una bobina no da un dato razonable, se usa el peso teórico de la bolsa.</li>
<li>Días de 0 a 24 h: un turno de noche se reparte entre dos días.</li>
<li>Control: de las {P['control'][1]} órdenes cerradas esta semana, en {P['control'][0]} el sensor da dentro de ±3 % de lo declarado. Las bolsas por máquina salen de los golpes y no dependen del escaneo; los kg sí dependen de qué bobina estaba escaneada en cada pista.</li></ul></div>
</div>
</section>'''
html = html.replace(' %', '\u00a0%').replace(' kg<', '\u00a0kg<')
open(f'{D}/produccion_corte.html', 'w').write(html)
subprocess.run(['node', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'pdf.cjs'), f'{D}/produccion_corte.html', f'{D}/produccion_corte.pdf'], check=True)
print('listo:', f'{D}/produccion_corte.html', f'{D}/produccion_corte.pdf')
