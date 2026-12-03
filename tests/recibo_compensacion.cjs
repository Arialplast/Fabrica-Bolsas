// 01c: recibo con valor «Compensación con proveedor» — no es plata (no entra a caja ni cruza), cancela deuda con el proveedor
const fs=require('fs');const src=fs.readFileSync(process.argv[2],'utf8');let f=0;const A=(c,m)=>{if(!c){f++;console.log('✗ '+m);}};
const blk=n=>{const i=src.indexOf('function '+n+'(');if(i<0)throw new Error('FALTA '+n);return src.slice(i,src.indexOf('\n}',i)+2);};
global.r2=x=>Math.round(x*100)/100;global.fmtMoney=x=>'$'+x;global.C={};
eval(blk('chEsCheque'));eval(blk('_recEsMetodoComp'));eval(blk('_recValNoCaja'));eval(blk('_recCashRecibo'));eval(blk('_recProvDeCliente'));
eval(blk('_recEsMetodoCheque'));eval(blk('_recValoresParaGuardar'));
const comp={id:5,nombre:'Compensación con proveedor'},ef={id:1,nombre:'Efectivo'},ch={id:3,nombre:'Cheque'};
A(_recEsMetodoComp(comp)&&!_recEsMetodoComp(ef),'reconoce el método de compensación');
const r={total_cobrado:1500000,recibo_valores:[{metodo_nombre:'Compensación con proveedor',monto:1260005.54},{metodo_nombre:'Efectivo',monto:200000},{metodo_nombre:'Cheque',numero_cheque:'1',fecha_vto:'2026-12-30',monto:39994.46}]};
A(_recCashRecibo(r)===200000,'a caja entra sólo el efectivo ('+_recCashRecibo(r)+')');
A(_recCashRecibo({total_cobrado:1260005.54,recibo_valores:[{metodo_nombre:'Compensación con proveedor',monto:1260005.54}]})===0,'recibo sólo de compensación: no entra plata');
const provs=[{id:5,nombre:'PAPELERA FENIX COMPRAS'},{id:9,nombre:'OTRO'}];
A(_recProvDeCliente({nombre:'PAPELERA FENIX'},provs)?.id===5,'sugiere el proveedor del mismo nombre');
A(_recProvDeCliente({nombre:'NADIE'},provs)===null,'sin coincidencia no sugiere');
let g=_recValoresParaGuardar([{metodo_id:5,monto:1260005.54}],[comp,ef,ch],[],1,'2026-12-01');
A(g.error&&/proveedor/.test(g.error),'sin proveedor no deja guardar');
g=_recValoresParaGuardar([{metodo_id:5,monto:1260005.54,proveedor_id:5}],[comp,ef,ch],[],1,'2026-12-01');
A(!g.error&&g.rows[0].estado==='compensado'&&!g.rows[0].numero_cheque&&!g.rows[0].fecha_vto,'se guarda compensado y no parece cheque');
// el libro de caja y los cruces usan el cash sin compensaciones
A(/const monto=_recCashRecibo\(r\);/.test(src),'libro de caja usa _recCashRecibo');
A((src.match(/_recCashRecibo\(/g)||[]).length>=5,'cruces usan _recCashRecibo');
A(/medio_pago:_recCompMedio\(numero\)/.test(src)&&/afecta_caja:false,\s*\n?\s*observaciones:'Compensado con el recibo/.test(src),'guardar crea el pago al proveedor sin caja');
A(/_recCompMedio\(r\.numero\)/.test(src),'anular deshace la compensación');
console.log(f?('FALLÓ '+f):'OK recibo_compensacion');process.exit(f?1:0);
