// 30a: sustitución de MP (rec caramelo usado como rec negro): candidatos, reparto FIFO con precio ponderado, lote que nace cerrado, descuento del sustituto y resumen de 30 días
const fs=require('fs');const src=fs.readFileSync(process.argv[2],'utf8');
const a=src.indexOf('// ===== 🔁 SUSTITUCIÓN DE MATERIAL'),b=src.indexOf('// ---- Panel de provisorios pendientes');
const block=src.slice(a,b);
global.r3=n=>Math.round(n*1000)/1000;global.r4=n=>Math.round(n*10000)/10000;global.r2=n=>Math.round(n*100)/100;
global.kgFmt=n=>String(n);global.escapeHtml=s=>String(s);
global.MP_PROV_PREFIJO='PROV-';global._mpEsProvisorio=l=>String(l.numero_lote||'').startsWith('PROV-');
global._mpFechaMenos=d=>'2026-10-31';
global.C={tipos_mp:[{id:1,nombre:'REC CARAMELO',categoria:'base'},{id:9,nombre:'REC NEGRO',categoria:'base'},{id:2,nombre:'COL NEGRO',categoria:'aditivo'}],
 lotes_mp:[{id:235,numero_lote:'L172',tipo_mp_id:1,kg_disponibles:274.702,precio_kg:1750,fecha_ingreso:'2026-11-19'},
           {id:248,numero_lote:'L178',tipo_mp_id:1,kg_disponibles:3105,precio_kg:1800,fecha_ingreso:'2026-11-27'},
           {id:249,numero_lote:'L179',tipo_mp_id:9,kg_disponibles:0,precio_kg:1580,fecha_ingreso:'2026-11-27'},
           {id:243,numero_lote:'C174',tipo_mp_id:2,kg_disponibles:125,precio_kg:5000,fecha_ingreso:'2026-11-25'}]};
const ins=[],upd=[];
global.sb={from:t=>({insert:x=>{ins.push([t,x]);const r={error:null};r.select=()=>({single:async()=>({data:{id:999},error:null})});r.then=(f)=>f({error:null});return r;},
 update:x=>({eq:async(k,v)=>{upd.push([t,x,v]);return{error:null};}})})};
eval(block.replace(/^const MP_SUST_REMITO/m,'global.MP_SUST_REMITO'));
let ok=0,fail=0;const t=(c,m)=>{if(c)ok++;else{fail++;console.log('FAIL',m);}};
// candidatos
const cn=_mpSustCandidatos(9);t(cn.length===1&&cn[0].id===1&&cn[0].hay===3379.702,'candidatos negro->caramelo '+JSON.stringify(cn));
t(_mpSustCandidatos(2).length===0,'aditivo sin sustituto (negro rec es base)');
// reparto FIFO cruza lotes
const r=_mpSustReparto(C.lotes_mp.filter(l=>l.tipo_mp_id===1),500);
t(r.alcanza&&r.filas.length===2&&r.filas[0].kg===274.702&&r.filas[1].kg===225.298,'fifo '+JSON.stringify(r.filas.map(f=>f.kg)));
t(Math.abs(r.precio-(274.702*1750+225.298*1800)/500)<0.001,'precio ponderado '+r.precio);
const r2b=_mpSustReparto(C.lotes_mp.filter(l=>l.tipo_mp_id===1),5000);t(!r2b.alcanza&&Math.abs(r2b.falta-1620.298)<0.001,'no alcanza');
t(_mpSustReparto([],10).alcanza===false,'vacío');
(async()=>{
 const d={tipo_mp_id:9,nombre:'REC NEGRO',hay:3.5,kg:250,sustNombre:'REC CARAMELO',rep:_mpSustReparto(C.lotes_mp.filter(l=>l.tipo_mp_id===1),250)};
 const e=await _mpSustCrear(d,'PROV-X-sust1','MATIAS','2026-11-30','04:00:00');
 t(e===null,'crear sin error '+e);
 const lote=ins.find(x=>x[0]==='lotes_mp')[1];
 t(lote.numero_remito==='SUSTITUCION'&&/\[REGULARIZADO sustitución/.test(lote.observaciones)&&lote.kg_disponibles===250&&lote.precio_kg===1750,'lote nace cerrado');
 const movs=ins.filter(x=>x[0]==='mov_mp');
 t(movs[0][1].kg===250&&movs[0][1].tipo_mov==='ajuste_pos','ajuste_pos destino');
 t(movs[1][1].length===1&&movs[1][1][0].kg===-250&&movs[1][1][0].lote_id===235&&movs[1][1][0].impacta_resultado===false,'ajuste_neg origen');
 t(upd[0][2]===235&&Math.abs(upd[0][1].kg_disponibles-24.702)<1e-9&&upd[0][1].estado==='en_uso','lote origen actualizado');
 // resumen
 C.lotes_mp.push({id:999,numero_lote:'PROV-X-sust1',tipo_mp_id:9,numero_remito:'SUSTITUCION',kg_ingresados:250,fecha_ingreso:'2026-11-30',observaciones:lote.observaciones,tipos_mp:{nombre:'REC NEGRO'}});
 const s=_mpSustResumen(30);t(s.length===1&&s[0].par==='REC CARAMELO → REC NEGRO'&&s[0].kg===250,'resumen '+JSON.stringify(s));
 console.log(ok+' ok, '+fail+' fail');process.exit(fail?1:0);
})();
