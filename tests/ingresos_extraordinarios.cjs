// 01b: ingresos extraordinarios — marcados en el movimiento de caja, suman al Resultado FINAL del mes
const fs=require('fs');const src=fs.readFileSync(process.argv[2],'utf8');let f=0;const A=(c,m)=>{if(!c){f++;console.log('✗ '+m);}};
const blk=n=>{const i=src.indexOf('function '+n+'(');if(i<0)throw new Error('FALTA '+n);return src.slice(i,src.indexOf('\n}\n',i)+2);};
global.r2=x=>Math.round(x*100)/100;global.escapeHtml=x=>String(x);global.C={};
eval(blk('_mcEsIngExtra'));eval(blk('_rmIngExtraDelMes'));eval(blk('_rmExtraHtml'));
const M=[
  {fecha:'2026-11-20',tipo:'ingreso',monto:1260005.54,concepto:'Reintegro',notas:'[EXTRAORDINARIO]'},
  {fecha:'2026-11-25',tipo:'ingreso',monto:10600000,concepto:'Liquidación préstamo',notas:null},          // préstamo: no
  {fecha:'2026-10-30',tipo:'ingreso',monto:500,concepto:'x',notas:'[EXTRAORDINARIO]'},                    // otro mes
  {fecha:'2026-11-10',tipo:'egreso',monto:999,concepto:'y',notas:'[EXTRAORDINARIO]'},                      // egreso: no
];
const ing=_rmIngExtraDelMes('2026-11-01','2026-11-30',M);
A(ing.docs.length===1&&ing.total===1260005.54,'sólo el ingreso marcado de noviembre ('+ing.total+')');
const fila=(t,v,s)=>'<F '+t+' '+s+v+'>';
let h=_rmExtraHtml({total:0,docs:[]},-500000,fila,ing);
A(/Ingresos extraordinarios/.test(h)&&/\$760\.005,54|\$760005\.54|760\.005/.test(h),'Resultado FINAL = resultado + ingreso extraordinario (−500.000 + 1.260.005,54)');
h=_rmExtraHtml({total:200000,docs:[{descripcion:'multa'}]},1000000,fila,ing);
A(/2\.060\.005|2060005/.test(h),'con gasto e ingreso: 1.000.000 − 200.000 + 1.260.005,54');
A(_rmExtraHtml({total:0,docs:[]},5,fila,{total:0,docs:[]})==='','sin extraordinarios no muestra nada');
A(/_rmExtraHtml\(extraCalcA,resultadoA,filaCasc,ingExtraCalcA\)/.test(src),'el resultado del mes pasa los ingresos extraordinarios');
A(/id="mc-extra"/.test(src),'el formulario de movimiento tiene el tilde');
console.log(f?('FALLÓ '+f):'OK ingresos_extraordinarios');process.exit(f?1:0);
