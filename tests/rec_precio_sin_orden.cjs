// 11d: recepción sin orden de compra nunca entra a $0
const fs=require('fs');const src=fs.readFileSync(process.argv[2],'utf8');let f=0;const A=(c,m)=>{if(!c){f++;console.log('✗ '+m);}};
const blk=n=>{let i=src.indexOf('async function '+n+'(');if(i<0)i=src.indexOf('function '+n+'(');return src.slice(i,src.indexOf('\n}\n',i)+2);};
const L=[{id:1,tipo_mp_id:9,proveedor_id:1,precio_kg:1580,fecha_ingreso:'2026-12-04',numero_lote:'LOTE-2026-180'},
         {id:2,tipo_mp_id:9,proveedor_id:7,precio_kg:1700,fecha_ingreso:'2026-12-08',numero_lote:'LOTE-2026-185'},
         {id:3,tipo_mp_id:9,proveedor_id:null,precio_kg:1600,fecha_ingreso:'2026-12-11',numero_lote:'PROV-20261211'},
         {id:4,tipo_mp_id:1,proveedor_id:1,precio_kg:0,fecha_ingreso:'2026-12-11',numero_lote:'LOTE-2026-187'}];
function Q(){let r=L.slice();const o={select(){return o;},eq(k,v){r=r.filter(x=>String(x[k])===String(v));return o;},gt(k,v){r=r.filter(x=>x[k]>v);return o;},
  not(k,op,pat){const p=pat.replace('%','');r=r.filter(x=>!String(x[k]).startsWith(p));return o;},order(k,{ascending}){r.sort((a,b)=>(a[k]>b[k]?1:a[k]<b[k]?-1:0)*(ascending?1:-1));return o;},
  limit(n){return Promise.resolve({data:r.slice(0,n)});}};return o;}
global.sb={from:()=>Q()};global.C={lotes_mp:[]};global._mpUltimoPrecioKg=()=>0;
eval(blk('_recPrecioOk')+blk('_recPrecioSinOrden'));
(async()=>{
  A(_recPrecioOk(null)===false&&_recPrecioOk(0)===false&&_recPrecioOk(1750)===true,'null y 0 no son precio');
  A(await _recPrecioSinOrden(9,1)===1580,'mismo proveedor: 1580 (no el de otro, ni el provisorio)');
  A(await _recPrecioSinOrden(9,99)===1700,'proveedor sin historia: el último de cualquiera');
  A(await _recPrecioSinOrden(1,1)===null,'sin precio válido: null (bloquea)');
  const r=blk('recConfirmar');A(/_recPrecioSinOrden\(f\.tipo,REC\.prov\)/.test(r)&&/No encontré precio/.test(r),'recConfirmar usa el precio y bloquea si no hay');
  console.log(f?'FALLÓ '+f:'OK rec_precio_sin_orden');process.exit(f?1:0);})();
