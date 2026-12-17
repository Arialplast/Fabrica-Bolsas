// 17h: cubrimiento del colorante, aviso de bobina en RECHAZO y pinchaduras por bobina
// uso: node tests/calidad_17h.cjs fabrica_bolsas_v6.html
const fs=require('fs');const src=fs.readFileSync(process.argv[2]||'fabrica_bolsas_v6.html','utf8');let f=0;const A=(c,m)=>{if(!c){f++;console.log('✗ '+m);}};
const blk=n=>{const i=src.indexOf('function '+n+'(');if(i<0)throw new Error('falta '+n);return src.slice(i,src.indexOf('\n}\n',i)+2);};
const cst=n=>{const i=src.indexOf('const '+n+'=');return src.slice(i,src.indexOf(';\n',i)+1).replace('const '+n+'=','global.'+n+'=');};
eval(cst('MEZCLA_NEGRO'));eval(cst('PF_PINCH'));
global.localDate=d=>{d=d||new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};
['_mzLataPct','_mzLatas','_mzLatasDePct','_mzLatasEfectivas','_mzInfo','_cubTipoColNegro','_mzDeBobina','_cubPrecio','_cubSugerido','_cubFilas','_bobRechazoTxt','_pfPinchResumen','_mzPlan','_mzStock','_mzFalta','_mzAvisos','_mzBalance','_mzEsperanMP'].forEach(n=>eval('global.'+n+'='+blk(n).replace(/^function \w+/,'function')));

// --- mezclas por latas (lata 280 g en pastón de 100 kg = 0,28 %) ---
A(Math.abs(_mzLataPct()-0.28)<1e-9,'una lata = 0,28 %');
A(_mzLatas(33)===4&&_mzLatas(27)===4,'27 µ o más: M4 (como hoy)');
A(_mzLatas(26)===6&&_mzLatas(24)===6&&_mzLatas(18)===6,'18 a 26 µ: M6 ('+_mzLatas(18)+')');
A(_mzLatas(17.5)===7&&_mzLatas(16)===7,'menos de 18 µ: M7');
A(_mzLatas(14.5)===7,'muy fina: la de más latas aunque no llegue');
A(_mzLatas(0)===null,'sin espesor: null');
A(_mzInfo(6).pct===1.68&&_mzInfo(7).pct===1.96&&_mzInfo(4).pct===1.12&&_mzInfo(6).key==='M6','% de cada mezcla');
let s=_cubSugerido(18,1.2);
A(s.ind===21.6&&s.falta&&s.mz.key==='M6'&&s.sug===1.68&&s.indMz===30.2&&s.cambia,'172: 18 µ hoy 21,6 → M6 = 30,2 ('+JSON.stringify(s)+')');
s=_cubSugerido(33,1.0);A(!s.falta&&s.mz.key==='M4'&&s.cambia&&s.sug===1.12,'346 33 µ al 1 % → M4 1,12 %');
s=_cubSugerido(33,1.12);A(!s.cambia,'ya en su mezcla: no cambia');
const tipos=[{id:1,nombre:'MATERIAL RECUPERADO NEGRO',categoria:'base'},{id:2,nombre:'COLORANTE NEGRO',categoria:'aditivo'},{id:3,nombre:'ANTIHUMEDAD'}];
const lotes=[{id:5,tipo_mp_id:2,precio_kg:5000,fecha_ingreso:'2026-11-01'},{id:9,tipo_mp_id:2,precio_kg:5200,fecha_ingreso:'2026-12-04'},{id:7,tipo_mp_id:1,precio_kg:1600,fecha_ingreso:'2026-12-01'},{id:8,tipo_mp_id:1,precio_kg:0,fecha_ingreso:'2026-12-10'}];
A(_cubPrecio(2,lotes)===5200&&_cubPrecio(1,lotes)===1600,'precio = último lote con precio');
const bobs=[{id:10,nombre:'172',espesor:'18'},{id:11,nombre:'178',espesor:'27'},{id:12,nombre:'CARAMELO',espesor:'20'}];
const form=[{id:1,bobina_id:10,tipo_mp_id:1,porcentaje:97.5,es_base:true},{id:2,bobina_id:10,tipo_mp_id:2,porcentaje:1.2},{id:3,bobina_id:11,tipo_mp_id:1,porcentaje:97.5,es_base:true},{id:4,bobina_id:11,tipo_mp_id:2,porcentaje:1.2},{id:5,bobina_id:12,tipo_mp_id:1,porcentaje:100,es_base:true}];
A(_mzDeBobina(bobs[0],form,tipos).key==='M6'&&_mzDeBobina(bobs[2],form,tipos)===null,'mezcla sólo para las que llevan colorante negro');
const R=_cubFilas(bobs,form,tipos,lotes,{10:3000,11:900});
A(R.filas.length===2,'sólo las bobinas con colorante negro ('+R.filas.length+')');
A(R.filas[0].id===11&&R.filas[1].id===10,'ordenadas por mezcla (M4 primero)');
const x=R.filas[1];A(Math.abs(x.difKg-0.0048*3600)<0.01,'diferencia/kg = (1,68−1,2)% × (5200−1600) = '+x.difKg);
A(Math.abs(x.difMes-x.difKg*1000)<0.01,'por mes = dif/kg × kilos de 90 días ÷ 3');
A(R.filas[0].difKg<0,'178 al 1,2 % pasa a M4 1,12 %: ahorra');
A(x.colRow.id===2&&x.baseRow.id===1,'guarda las filas de la fórmula para aplicar');

// --- plan de mezclas por día ---
const ahora=new Date(2026,11,17,14,0).getTime(),H=3600000;
const bobsP=[{id:10,nombre:'172',espesor:'18',descripcion:'BOBINA 60'},{id:11,nombre:'178',espesor:'27'},{id:12,nombre:'CARAMELO',espesor:'20'},{id:13,nombre:'151',espesor:'14.5'}];
const mzDe=b=>_mzDeBobina(b,form.concat([{bobina_id:13,tipo_mp_id:2,porcentaje:1.2}]),tipos);
const ords=[
  {id:1,numero_orden:'OE-1',estado:'En proceso',bobina_id:10,cliente:'MUÑOZ EZEQUIEL',orden_extrusoras:[{extrusoras:{nombre:'EXT-01'}}]},
  {id:2,numero_orden:'OE-2',estado:'Pendiente',bobina_id:11,orden_extrusoras:[{extrusoras:{nombre:'EXT-03'}}]},
  {id:3,numero_orden:'OE-3',estado:'Pendiente',bobina_id:12,orden_extrusoras:[{extrusoras:{nombre:'EXT-07'}}]},
  {id:4,numero_orden:'OE-4',estado:'Completada',bobina_id:10},
  {id:5,numero_orden:'OE-5',estado:'Pendiente',bobina_id:13,orden_extrusoras:[]}];
const sched={1:{ini:new Date(ahora-5*H),fin:new Date(ahora+20*H),kgRestantes:1000},   // lo que falta va de ahora (14 h) al fin: 10 h hoy y 10 h mañana
  2:{ini:new Date(ahora+34*H),fin:new Date(ahora+44*H),kgRestantes:500},               // pasado mañana: no entra
  3:{ini:new Date(ahora+2*H),fin:new Date(ahora+6*H),kgRestantes:300},
  4:{ini:new Date(ahora),fin:new Date(ahora+H),kgRestantes:999},
  5:{ini:new Date(ahora+12*H),fin:new Date(ahora+16*H),kgRestantes:237}};
const D=_mzPlan(sched,ords,bobsP,mzDe,o=>o.id===1?[{codigo:'00043',descripcion:'BOLSA 60X90'}]:[],ahora,2);
A(D.length===2&&D[0].fecha==='2026-12-17'&&D[1].fecha==='2026-12-18','hoy y mañana');
const g0=D[0].grupos.M6;A(g0&&Math.abs(g0.kg-500)<0.01,'hoy: lo que falta (1000 kg) se reparte desde ahora: 10/20 h = 500 kg de M6 ('+(g0&&g0.kg)+')');
A(g0.pastones===5&&g0.latasTot===30&&g0.kgCol===8.4,'500 kg → 5 pastones · 30 latas · 8,4 kg de colorante');
A(D[0].otros.length===1&&D[0].otros[0].oe==='OE-3'&&Math.abs(D[0].otros[0].kg-300)<0.01,'sin colorante negro va a «Otros»');
const g1=D[1].grupos.M6,g7=D[1].grupos.M7;A(g1&&Math.abs(g1.kg-500)<0.01,'mañana: los otros 500 kg de OE-1');
A(g7&&Math.abs(g7.kg-237)<0.01&&g7.pastones===3,'M7 237 kg → 3 pastones');
A(D[1].lista[0].mz.key==='M7','primero la de más latas');
A(!D[0].grupos.M4&&!D[1].grupos.M4,'la que arranca pasado mañana no entra; la completada tampoco');
A(g0.filas[0].prods[0].codigo==='00043'&&g0.filas[0].exts[0]==='EXT-01','fila con productos y máquina');
A(_mzPlan({},[],[],mzDe,()=>[],ahora,2)[0].lista.length===0,'sin programa: vacío');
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
A(/_mzPanelHtml\(\)/.test(blk('_eePintar'))&&/_mzChipOE\(oe\)/.test(src),'la estación pinta el cuadro y la mezcla de la orden');
A(/_pfPinchHtml\(X\)/.test(src)&&/plc_pinchaduras_bobinas/.test(blk('_pfProdCargar')),'la ficha lee la función y pinta la tarjeta');

// --- 17m: tandas, tachos y lo que falta ---
const T=(m,k,h,tipo)=>({mezcla:m,kg:k,tipo:tipo||'tanda',creado_en:new Date(2026,11,17,h).toISOString()});
const Bx=(tipo,k,h)=>({bobina_tipo_id:tipo,kg:k,created_at:new Date(2026,11,17,h,30).toISOString()});
const keyDe=id=>({1:'M6',2:'M7',3:null})[id];
let S=_mzStock([T('M6',500,6),T('M6',500,12)],[Bx(1,200,5),Bx(1,300,7),Bx(1,250,13),Bx(2,90,8),Bx(3,999,9)],keyDe);
A(S.M6&&S.M6.kg===450&&S.M6.prep===1000&&S.M6.ext===550,'M6: 1000 preparados − 550 extruidos desde la primera tanda (la de antes no cuenta) = 450 ('+JSON.stringify(S.M6)+')');
A(!S.M7,'M7 sin tandas: no hay cuenta todavía');
S=_mzStock([T('M6',500,6),T('M6',120,10,'conteo'),T('M6',500,12)],[Bx(1,300,7),Bx(1,250,13)],keyDe);
A(S.M6.kg===370&&S.M6.conteo,'conteo pisa: 120 contados + 500 − 250 = 370');
S=_mzStock([T('M7',300,6)],[Bx(2,250,7),Bx(2,200,9)],keyDe);
A(S.M7.kg===-150,'se extruyó más de lo preparado: −150');
A(_mzAvisos('M7',S.M7,500,0)[0][0]==='bad','aviso rojo si falta más de 50 kg en la cuenta');
A(_mzAvisos('M6',{kg:1500},400,300)[0][0]==='warn','aviso si sobra mucho sin programa');
A(_mzAvisos('M6',{kg:200},400,300).length===0,'sin aviso cuando está normal');
A(_mzAvisos('M4',null,300,0)[0][0]==='info'&&_mzAvisos('M4',null,0,0).length===0,'sin tandas: sólo informa si hay programa');
let F=_mzFalta(1200,1100,350);A(F.hoy===850&&F.man===1100,'falta hoy 850; mañana todo');
F=_mzFalta(400,600,700);A(F.hoy===0&&F.man===300,'sobran 300 de hoy: mañana falta 300');
F=_mzFalta(400,0,-150);A(F.hoy===400,'cuenta negativa cuenta como 0');
A(/_mzCargar\(\)/.test(blk('renderEstacionExt')),'la estación lee las tandas en su ciclo');

// --- 17n: balance entre conteos ---
const Bal=_mzBalance([T('M6',500,6),T('M6',500,9),T('M6',220,12,'conteo'),T('M6',300,13),T('M6',100,16,'conteo')],
  [Bx(1,300,7),Bx(1,420,10),Bx(1,999,4),Bx(1,350,14),Bx(2,50,8)],keyDe,new Date(2026,11,17,20).getTime());
const P0=Bal.M6.periodos[0],P1=Bal.M6.periodos[1];
A(P0.inicial&&P0.ini===0&&P0.prep===1000&&P0.ext===720&&P0.fin===220&&P0.dif===60,'1er período: 0 + 1000 − 720 − 220 = 60 sin explicar ('+JSON.stringify(P0)+')');
A(Math.abs(P0.pct-6)<1e-9,'60 de 1000 = 6 %');
A(P1.ini===220&&P1.prep===300&&P1.ext===350&&P1.fin===100&&P1.dif===70,'2º: 220 + 300 − 350 − 100 = 70');
A(Bal.M6.actual.teorico===100&&Bal.M6.actual.ini===100,'ahora: desde el último conteo');
A(!Bal.M7,'sin tandas de M7: no aparece');
A(!/eeMzConteo\(\)/.test(blk('_mzPanelHtml')),'la estación ya no tiene el botón de conteo');

// --- 17p: la fórmula manda si es de más latas ---
A(_mzLatasDePct(1.68)===6&&_mzLatasDePct(1.2)===null,'1,68 % es M6; 1,2 % no es mezcla');
s=_cubSugerido(27,1.68);A(s.mz.key==='M6'&&!s.cambia,'178 (27 µ) con 1,68 %: queda M6 y no se cambia');
s=_cubSugerido(27,1.2);A(s.mz.key==='M4'&&s.cambia,'27 µ con 1,2 %: M4 por espesor');
s=_cubSugerido(18,1.12);A(s.mz.key==='M6','18 µ con 1,12 % (menos latas): sigue M6, nunca menos');
A(_mzDeBobina({id:11,espesor:27},[{bobina_id:11,tipo_mp_id:2,porcentaje:1.68}],tipos).key==='M6','la estación ve la 178 en M6');

// --- 17q: esperando materia prima ---
const hasta=new Date(2026,11,19).getTime();
const W=_mzEsperanMP({1:{kgRestantes:3470,ini:new Date(2026,11,22,6),mpLlega:new Date(2026,11,22),mpEstimado:true,mpFalta:{6:19}},2:{kgRestantes:200,ini:new Date(2026,11,17,12),mpLlega:new Date(2026,11,17,12),mpFalta:{6:2}},3:{kgRestantes:150}},
  [{id:1,numero_orden:'ORD-06521',estado:'Pendiente',cliente:'SOLBAYRES'},{id:2,numero_orden:'X',estado:'Pendiente'},{id:3,numero_orden:'Y',estado:'En proceso'}],hasta);
A(W.kg===3470&&W.ordenes.length===1&&W.falta[6]===19&&W.estimado,'sólo la que la MP corre fuera de hoy/mañana ('+JSON.stringify(W)+')');
A(_mzEsperanMP({},[],hasta).kg===0,'sin esperas: nada');
console.log(f?('FALLÓ '+f):'OK calidad_17h');process.exit(f?1:0);
