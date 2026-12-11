// 11c: ficha Entregas (G1) — capacidad por mes, pendientes contra remitos, regularidad · OEE: operario de cada parada
const fs=require('fs');const src=fs.readFileSync(process.argv[2],'utf8');let n=0;const A=(c,t)=>{if(!c){console.error('✗ '+t);process.exit(1);}n++;};
const one=nm=>{const m=src.match(new RegExp('function '+nm+'\\(.*\\}'));if(!m)throw new Error('no '+nm);return m[0];};
const fn=nm=>{const m=src.match(new RegExp('function '+nm+'\\([^)]*\\)\\{[\\s\\S]*?\\n\\}'));if(!m)throw new Error('no '+nm);return m[0];};
globalThis.localDate=d=>{d=d||new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};
globalThis.C={productos:[{id:1,peso_por_bolsa:0.01,empaque_id:9},{id:2,peso_por_bolsa:0.02,empaque_id:8}],emp:[{id:9,unidades:20},{id:8,unidades:1}]};
const pfe=src.match(/const PFE=\{[^}]*\};/)[0];
eval(pfe.replace('const PFE','globalThis.PFE')+[one('_pfeDia'),fn('_pfeKgLinea'),fn('_pfeCapMes'),fn('_pfePendientes'),one('_pfeCV'),one('_oeeNomCorto'),fn('_oeeOperarioDe')].join('\n').replace(/function (\w+)\(/g,'globalThis.$1=function('));
const fer=new Set(['2027-02-08','2027-02-09']);
A(_pfeDia('2027-02-07',fer)===0&&_pfeDia('2027-02-08',fer)===0&&_pfeDia('2027-02-13',fer)===0.5&&_pfeDia('2027-02-10',fer)===1,'día: domingo y feriado 0, sábado medio, hábil 1');
// febrero 2027: 18 hábiles, 4 sábados, arranques: lunes 1, 15, 22 + miércoles 10 (pos-feriado) = 4 → (18×2000+4×900−4×700)×0,92
A(_pfeCapMes(2027,2,fer)===Math.round((18*2000+4*900-4*700)*0.92),'capacidad de febrero con carnaval (33,9 t)');
A(_pfeKgLinea({producto_id:1,cantidad_paquetes:100})===20&&_pfeKgLinea({producto_id:2,cantidad_unidades:500})===10,'kg de una línea: paquetes × unidades × peso, o unidades × peso');
const peds=[{id:10,estado:'Entregado parcial',numero_pedido:'P10',fecha_entrega_est:'2026-12-01',pedido_lineas:[{id:100,producto_id:1,cantidad:1000,cantidad_cancelada:0},{id:101,producto_id:2,cantidad:5000}]},
  {id:11,estado:'Borrador',numero_pedido:'P11',fecha_entrega_est:'2026-12-31',pedido_lineas:[{id:110,producto_id:1,cantidad:500}]},
  {id:12,estado:'Entregado',numero_pedido:'P12',pedido_lineas:[{id:120,producto_id:1,cantidad:500}]},
  {id:13,estado:'Confirmado',numero_pedido:'P13',fecha_entrega_est:'2026-12-20',pedido_lineas:[{id:130,producto_id:1,cantidad:500,cantidad_cancelada:450}]}];
const rems=[{pedido_id:10,estado:'emitido',remito_lineas:[{pedido_linea_id:100,producto_id:1,cantidad_paquetes:600}]},{pedido_id:10,estado:'anulado',remito_lineas:[{pedido_linea_id:100,cantidad_paquetes:400}]},
  {pedido_id:10,estado:'emitido',remito_lineas:[{pedido_linea_id:null,producto_id:2,cantidad_paquetes:5000}]}];
const PEN=_pfePendientes(peds,rems,'2026-12-11');
A(PEN.length===2&&PEN[0].p.id===10&&Math.abs(PEN[0].kg-80)<1e-9&&PEN[0].dias===10,'pendiente contra remitos: el anulado no cuenta, el renglón sin pedido_linea_id se matchea por producto; 10 días tarde');
A(PEN[1].p.id===11&&PEN[1].borr&&Math.abs(PEN[1].kg-100)<1e-9,'el borrador con kilos aparece marcado');
A(!PEN.find(x=>x.p.id===13),'lo cancelado no queda pendiente (resto < 20 kg se ignora)');
A(_pfeCV([100,100,100,100])===0&&_pfeCV([1,2])===null&&Math.round(_pfeCV([50,150,100]))===41,'regularidad: coeficiente de variación');
A(_oeeNomCorto('MARTIN MASSI')==='Martin Massi'&&_oeeNomCorto('MATIAS DE LA CORDOBA')==='Matias Cordoba','nombre corto');
const B=[{extrusora_id:1,operario:'MARTIN MASSI',fecha_produccion:'2026-12-11',hora_produccion:'10:51'},{extrusora_id:1,operario:'MATIAS CORDOBA',fecha_produccion:'2026-12-11',hora_produccion:'14:30'},{extrusora_id:3,operario:'OTRO',fecha_produccion:'2026-12-11',hora_produccion:'11:30'}];
A(_oeeOperarioDe(B,{ext:1,desde:'2026-12-11T11:20:00'})==='MARTIN MASSI','operario de la parada: última bobina de esa máquina antes del inicio (+30 min)');
A(_oeeOperarioDe(B,{ext:1,desde:'2026-12-11T14:10:00'})==='MATIAS CORDOBA','toma la bobina que salió hasta 30 min después del inicio (cambio de turno)');
console.log(n+' ok · 0 fallas');
