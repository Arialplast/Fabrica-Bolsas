// 04d: «Lo trajo» + liquidación de comisiones — 10 % del NETO (sin IVA) de lo COBRADO a los clientes que trajo, cada cobro una vez
const fs=require('fs');const src=fs.readFileSync(process.argv[2],'utf8');let n=0;const A=(c,t)=>{if(!c){console.error('✗ '+t);process.exit(1);}n++;};
const dev=eval('('+src.match(/function _lcomDevengado\(recibos,facturas,rvs,clis,pct,desde,hasta,ya,pctCli\)\{[^\n]*[\s\S]*?\n  return out\.sort[^\n]*\n\}/)[0]+')');
const fac=[{id:1,numero:'A-1',cliente_id:50,fecha:'2026-12-10',subtotal:100000,total:121000},   // cliente que trajo
           {id:2,numero:'A-2',cliente_id:60,fecha:'2026-12-10',subtotal:100000,total:121000},   // cliente directo
           {id:3,numero:'A-3',cliente_id:50,fecha:'2026-11-20',subtotal:100000,total:121000},   // de antes de traerlo
           {id:4,numero:'A-4',cliente_id:50,fecha:'2026-12-11',subtotal:50000,total:60500,estado:'anulada'}];
const rvs=[{id:9,numero:'RV-9',cliente_id:50,fecha:'2026-12-12',subtotal:80000,total:80000}];
const rec=[{id:100,numero:'REC-1',cliente_id:50,fecha:'2026-12-20',recibo_facturas:[{factura_id:1,monto_aplicado:121000},{factura_id:3,monto_aplicado:121000},{factura_id:4,monto_aplicado:60500}],recibo_rvs:[{rv_id:9,monto_aplicado:40000}]},
           {id:101,numero:'REC-2',cliente_id:60,fecha:'2026-12-20',recibo_facturas:[{factura_id:2,monto_aplicado:121000}]},
           {id:102,numero:'REC-3',cliente_id:50,fecha:'2026-12-21',estado:'anulado',recibo_facturas:[{factura_id:1,monto_aplicado:121000}]},
           {id:103,numero:'REC-4',cliente_id:50,fecha:'2027-01-05',recibo_facturas:[{factura_id:1,monto_aplicado:60500}]}];
const clis={50:'2026-12-01'};
let L=dev(rec,fac,rvs,clis,10,null,'2026-12-31',new Set());
A(L.length===2,'sólo cobra lo de sus clientes, desde que los trajo, sin anulados ni recibos anulados ni fuera del período');
const f1=L.find(x=>x.doc==='A-1'),r9=L.find(x=>x.doc==='RV-9');
A(f1&&f1.neto===100000&&f1.com===10000,'factura cobrada entera: base sin IVA 100.000 → comisión 10.000');
A(r9&&r9.neto===40000&&r9.com===4000,'RV cobrado a medias: comisión sobre lo cobrado (40.000 → 4.000)');
A(!L.some(x=>x.doc==='A-2')&&!L.some(x=>x.doc==='A-3')&&!L.some(x=>x.doc==='A-4'),'ni cliente directo, ni factura de antes de traerlo, ni factura anulada');
L=dev(rec,fac,rvs,clis,10,null,'2027-01-31',new Set(['100:Factura:1','100:RV:9']));
A(L.length===1&&L[0].recibo==='REC-4'&&L[0].neto===50000&&L[0].com===5000,'lo ya liquidado no se vuelve a contar; el pago parcial siguiente (60.500 con IVA → 50.000) sí');
A(dev(rec,fac,rvs,clis,10,'2027-01-01','2027-01-31',new Set()).length===1,'el filtro de período es por fecha del cobro');
A(/function _bolsilloCond[\s\S]{0,700}_cvPctDe\(cliId\)/.test(src),'si el campo de comisión está vacío y lo trajo un vendedor, el bolsillo usa el % del vendedor');
A(/id="cpc-vend"/.test(src)&&/clave:'cliente_vendedor',valor/.test(src),'«Lo trajo» se elige en las condiciones y se guarda en configuracion');
A(/function lcomLiqRegistrar[\s\S]{0,1500}pedirAdminYEjecutar/.test(src)&&/claves:cl\}/.test(src),'registrar la liquidación pide clave y guarda qué cobros incluyó');
A(/function lcomLiqRegistrar[\s\S]{0,2500}from\('compras_gastos'\)\.insert\(\{[^}]*categoria:'comisiones'[\s\S]{0,400}plano:'negro'[\s\S]{0,200}estado_pago:'pendiente'/.test(src),'registrar carga sola el gasto: comisiones, en negro, pendiente');
A(/if\(error\)\{await sb\.from\('compras_gastos'\)\.delete\(\)\.eq\('id',g\.id\)/.test(src),'si no se puede guardar la liquidación, deshace el gasto');
console.log('✓ lcom_liquidacion '+n+' ok');
