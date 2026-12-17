// 17h: cubrimiento del colorante, aviso de bobina en RECHAZO y pinchaduras por bobina
// uso: node tests/calidad_17h.cjs fabrica_bolsas_v6.html
const fs=require('fs');const src=fs.readFileSync(process.argv[2]||'fabrica_bolsas_v6.html','utf8');let f=0;const A=(c,m)=>{if(!c){f++;console.log('✗ '+m);}};
const blk=n=>{const i=src.indexOf('function '+n+'(');if(i<0)throw new Error('falta '+n);return src.slice(i,src.indexOf('\n}\n',i)+2);};
const cst=n=>{const i=src.indexOf('const '+n+'=');return src.slice(i,src.indexOf(';\n',i)+1).replace('const '+n+'=','global.'+n+'=');};
eval(cst('COLOR_CUB'));eval(cst('PF_PINCH'));
['_cubTipoColNegro','_cubPrecio','_cubSugerido','_cubFilas','_bobRechazoTxt','_pfPinchResumen'].forEach(n=>eval('global.'+n+'='+blk(n).replace(/^function \w+/,'function')));

// --- cubrimiento ---
let s=_cubSugerido(18,1.2,30,3);
A(s.ind===21.6&&s.falta&&s.sug===1.67,'18 µ × 1,2 % = 21,6 → sugerido 1,67 % ('+JSON.stringify(s)+')');
s=_cubSugerido(27,1.2,30,3);A(s.ind===32.4&&!s.falta&&s.sug===1.2,'27 µ × 1,2 % pasa el mínimo y no se toca');
s=_cubSugerido(25,1.2,30,3);A(!s.falta,'25 µ × 1,2 % = 30 justo: no falta');
s=_cubSugerido(8,1.2,30,3);A(s.sug===3,'tope 3 % aunque el cálculo dé más ('+s.sug+')');
s=_cubSugerido(20,2,30,3);A(!s.falta&&s.sug===2,'nunca baja el % de una que ya pasa');
A(_cubSugerido(0,1.2,30,3)===null,'sin espesor: null');
const tipos=[{id:1,nombre:'MATERIAL RECUPERADO NEGRO',categoria:'base'},{id:2,nombre:'COLORANTE NEGRO',categoria:'aditivo'},{id:3,nombre:'ANTIHUMEDAD'}];
const lotes=[{id:5,tipo_mp_id:2,precio_kg:5000,fecha_ingreso:'2026-11-01'},{id:9,tipo_mp_id:2,precio_kg:5200,fecha_ingreso:'2026-12-04'},{id:7,tipo_mp_id:1,precio_kg:1600,fecha_ingreso:'2026-12-01'},{id:8,tipo_mp_id:1,precio_kg:0,fecha_ingreso:'2026-12-10'}];
A(_cubPrecio(2,lotes)===5200&&_cubPrecio(1,lotes)===1600,'precio = último lote con precio');
const bobs=[{id:10,nombre:'172',espesor:'18'},{id:11,nombre:'178',espesor:'27'},{id:12,nombre:'CARAMELO',espesor:'20'}];
const form=[{bobina_id:10,tipo_mp_id:1,porcentaje:97.5,es_base:true},{bobina_id:10,tipo_mp_id:2,porcentaje:1.2},{bobina_id:11,tipo_mp_id:1,porcentaje:97.5,es_base:true},{bobina_id:11,tipo_mp_id:2,porcentaje:1.2},{bobina_id:12,tipo_mp_id:1,porcentaje:100,es_base:true}];
const R=_cubFilas(bobs,form,tipos,lotes,{10:3000,11:900},30,3);
A(R.filas.length===2,'sólo las bobinas con colorante negro ('+R.filas.length+')');
A(R.filas[0].id===10&&R.filas[0].falta,'primero las que faltan');
const x=R.filas[0];A(Math.abs(x.extraKg-0.0047*3600)<0.01,'costo extra/kg = (1,67−1,2)% × (5200−1600) = '+x.extraKg);
A(Math.abs(x.extraMes-x.extraKg*1000)<0.01,'por mes = extra/kg × kilos de 90 días ÷ 3');
A(R.filas[1].extraKg===0,'la que pasa no cuesta de más');

// --- rechazo ---
A(_bobRechazoTxt({estado_calidad:'OK'})==='','OK no avisa');
A(_bobRechazoTxt({estado_calidad:'ADVERTENCIA'})==='','ADVERTENCIA no avisa');
let t=_bobRechazoTxt({estado_calidad:'RECHAZO',numero_bobina:'BOB-03871',error_pct:-8.27});
A(/BOB-03871/.test(t)&&/-8,3 %/.test(t)&&/FINO/.test(t),'RECHAZO avisa con número y % ('+t.split('\n')[2]+')');
A(_bobRechazoTxt(null)==='','sin bobina no avisa');
// los tres caminos de carga en corte preguntan
const pc=blk('_pcorteCargarBobina'),as=blk('asociarBobinasOrdenCorte'),cv=blk('_cvvCargarBobina');
A(/_bobRechazoTxt\(b\)/.test(pc),'panel de corte pregunta');A(/_bobRechazoTxt\(b\)/.test(as),'confección pregunta');A(/_bobRechazoTxt\(b\)/.test(cv),'cierre de OC pregunta');
A(/estado_calidad,error_pct/.test(blk('_cvvMostrarBobinas')),'la lista del cierre trae estado_calidad');

// --- pinchaduras ---
const rows=[];
const add=(n,ext,tipo,pin,cli)=>rows.push({bobina_producida_id:rows.length+1,numero_bobina:'BOB-'+n,fecha:'2026-12-0'+(rows.length%9+1),extrusora:ext,bobina_tipo:tipo,pinchaduras:pin,kg:30,clientes:cli});
for(let i=0;i<10;i++)add(i,'EXT-03','172',i<4?2:0,'MUÑOZ EZEQUIEL ALEJANDRO');
for(let i=0;i<10;i++)add(100+i,'EXT-01','172',0,i<5?'LYME SA · MUÑOZ EZEQUIEL ALEJANDRO':null);
add(999,'EXT-07','160',4,'VEGA RODOLFO');
const P=_pfPinchResumen(rows);
A(P.n===21&&P.tot===12,'total 12 en 21 bobinas ('+P.tot+'/'+P.n+')');
A(P.porExt[0].k==='EXT-07'&&P.porExt.find(o=>o.k==='EXT-03').porBob===0.8,'por extrusora');
const ez=P.porCli.find(o=>o.k==='MUÑOZ EZEQUIEL ALEJANDRO');A(ez&&ez.bob===15&&ez.pin===8,'cliente con dos en la misma bobina se separa ('+JSON.stringify(ez)+')');
A(!P.porCli.find(o=>o.k==='VEGA RODOLFO'),'cliente con pocas bobinas no entra');
A(P.mas2.length===1&&P.mas2[0].numero_bobina==='BOB-999','aviso: sólo más de 2 (2 justo no avisa)');
A(_pfPinchResumen([]).n===0,'sin datos');
A(/_pfPinchHtml\(X\)/.test(src)&&/plc_pinchaduras_bobinas/.test(blk('_pfProdCargar')),'la ficha lee la función y pinta la tarjeta');
console.log(f?('FALLÓ '+f):'OK calidad_17h');process.exit(f?1:0);
