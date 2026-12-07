// 05c: condiciones de venta — escala por forma de pago, banda del vendedor (el descuento sale de su comisión), liquidación por cliente
const fs=require('fs');const src=fs.readFileSync(process.argv[2],'utf8');let n=0;const A=(c,t)=>{if(!c){console.error('✗ '+t);process.exit(1);}n++;};
const pcd=eval('('+src.match(/function _cvPctConDesc\(pct,desc\)\{[^\n]*\}/)[0]+')');
A(pcd(10,0)===10&&pcd(10,null)===10,'sin descuento: la comisión de la regla');
A(pcd(10,5)===5.26,'−5 %: 5,26 % de lo cobrado (= 5 % de la lista)');
const L=1000,P=L*0.95;A(Math.abs(P*pcd(10,5)/100-50)<0.1&&Math.abs(P-P*pcd(10,5)/100-900)<0.1,'con −5 % Arialplast cobra igual ($900 de $1.000) y él $50');
A(pcd(10,10)===0&&pcd(10,12)===0,'si regala toda su comisión (o más), no cobra comisión');
const dev=eval('('+src.match(/function _lcomDevengado\(recibos,facturas,rvs,clis,pct,desde,hasta,ya,pctCli\)\{[^\n]*\n[\s\S]*?\n  return out\.sort[^\n]*\n\}/)[0]+')');
const fac=[{id:1,numero:'A-1',cliente_id:50,fecha:'2026-12-10',subtotal:95000,total:114950},{id:2,numero:'A-2',cliente_id:51,fecha:'2026-12-10',subtotal:100000,total:121000}];
const rec=[{id:9,numero:'R-9',fecha:'2026-12-20',recibo_facturas:[{factura_id:1,monto_aplicado:114950},{factura_id:2,monto_aplicado:121000}]}];
const Lq=dev(rec,fac,[],{50:'2026-12-01',51:'2026-12-01'},10,null,'2026-12-31',new Set(),{50:5.26});
A(Lq.find(x=>x.cliente_id===50).com===4997&&Lq.find(x=>x.cliente_id===50).pct===5.26&&Lq.find(x=>x.cliente_id===51).com===10000,'liquidación: cada cliente con su %, el que tiene descuento de la banda cobra menos comisión');
const CV=src.match(/const CV_DEFAULT=\{[\s\S]*?\]\};/)[0];const K=eval('('+CV.replace(/^const CV_DEFAULT=/,'').replace(/;$/,'')+')');
A(K.escala.map(e=>e.a).join()==='-2,0,1,2'&&K.escala[1].d===30&&K.banda===5,'escala por defecto: contado −2 % · 30 días lista · 45 +1 % · 60 +2 %; banda 5 %');
A(/cond:_cvCondHTML\(cliId\)/.test(src)&&/cond:_cvCondHTML\(null\)/.test(src)&&/condTxt:_cvCondTxt\(\)/.test(src),'las condiciones salen al pie de la lista del cliente y de la de comisión (impresa y WhatsApp)');
A(/function cvGuardar[\s\S]{0,1500}pedirAdminYEjecutar/.test(src)&&/clave:'condiciones_venta',valor/.test(src),'editar las condiciones pide clave y se guarda en configuracion');
A(/function cvGuardar[\s\S]{0,900}ajuste 0/.test(src),'tiene que haber una forma de pago con ajuste 0 (para la que vale la lista)');
console.log('✓ condiciones_venta '+n+' ok');
