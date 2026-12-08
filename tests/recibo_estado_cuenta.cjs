// 03b: el recibo dice si cada comprobante quedó cancelado o cuánto queda, y trae el estado de cuenta
const fs=require('fs');const s=fs.readFileSync(process.argv[2],'utf8');
let ok=true;const t=(n,c)=>{if(!c){ok=false;console.error('✗ '+n);}else console.log('✓ '+n);};
const fn=n=>{const i=s.indexOf('function '+n+'(');let j=s.indexOf('\nfunction ',i+5);if(n==='_docMensaje')j=s.indexOf("return L.join('\\n');}",i)+22;return s.slice(i,j);};
const C={rvs:[{id:385,cliente_id:7,numero:'RV-000385',fecha:'2026-12-01',total:1500000,estado:'parcial'},{id:380,cliente_id:7,numero:'RV-000380',fecha:'2026-11-20',total:400000,estado:'pendiente'}],facturas:[],saldos_iniciales:[],recibos:[{id:276,cliente_id:7,plano:'informal',total_cobrado:1000000,total_retenciones:0,total_aplicado:1000000,estado:'activo',numero:'RECI-000276',fecha:'2026-12-03',recibo_rvs:[{rv_id:385,monto_aplicado:1000000}],recibo_valores:[{metodo_nombre:'Efectivo',monto:1000000}]}],clientes:[{id:7,nombre:'BOLSA HORACIO'}],notas_debito:[]};
const sal={385:500000,380:400000};
const F=new Function('C','escapeHtml','fmtMoney','r2','localDate','getCfg','_saldoRV','_saldoFactura','_saldoInicial','_saldoND','_ndsCliente','_numALetras','_ndOrigenLbl',
  [fn('_recEstadoCuenta'),fn('_recDocDe'),fn('_recDoc'),fn('_docMensaje')].join('\n')+';return {_recDocDe,_docMensaje};')(
  C,x=>String(x),v=>'$ '+Number(v).toLocaleString('es-AR',{minimumFractionDigits:2}),x=>Math.round(x*100)/100,()=>'2026-12-03',(k,d)=>d,v=>v?sal[v.id]:0,()=>0,()=>0,()=>0,()=>[],()=>'',()=>'');
const D=F._recDocDe(C.recibos[0]);const sec=D.secciones.find(x=>/aplica/.test(x.t));
t('el título ya no dice «que cancela»',sec&&!D.secciones.some(x=>/que cancela/.test(x.t)));
t('el RV pagado en parte dice cuánto queda',/queda \$ 500\.000/.test(sec.filas[0][4]));
const ec=D.secciones.find(x=>/^Estado de cuenta/.test(x.t));
t('estado de cuenta con los pendientes y el saldo',ec&&ec.filas.length===2&&D.cuenta.saldo===900000);
const m=F._docMensaje(D,'ARIALPLAST S.A.');
t('el mensaje dice «aplicado» y «queda»',/aplicado \$ 1\.000\.000,00 \(queda \$ 500\.000,00\)/.test(m));
t('el mensaje trae el estado de cuenta',/Estado de cuenta al 03\/12\/2026: saldo pendiente \$ 900\.000,00 \(2 comprobantes\)/.test(m));
process.exit(ok?0:1);
