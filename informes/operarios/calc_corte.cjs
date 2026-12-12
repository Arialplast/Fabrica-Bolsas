// Cálculo de corte por turno fichado. Uso: node calc_corte.cjs <dir_trabajo> <desde ISO> <hasta ISO>
// Lee datos.json y tandas.json de <dir_trabajo>; escribe corte.json. Usa las mismas reglas que el MES (Corte en vivo).
const fs=require('fs'),path=require('path');
const W=process.argv[2],DESDE=new Date(process.argv[3]).getTime(),HASTA=new Date(process.argv[4]).getTime();
const src=fs.readFileSync(path.join(__dirname,'../../fabrica_bolsas_v6.html'),'utf8');
const CFG=JSON.parse(fs.readFileSync(path.join(__dirname,'config.json')));const AJ=JSON.parse(fs.readFileSync(path.join(__dirname,'ajustes.json')));
const D=JSON.parse(fs.readFileSync(path.join(W,'datos.json')));const TD=JSON.parse(fs.readFileSync(path.join(W,'tandas.json')))||[];
global.C={empleados:(D.emp||[]),maq_corte:[{id:1,nombre:'CORTE-01'},{id:2,nombre:'CORTE-02'},{id:3,nombre:'CORTE-3'}]};
global.localDate=()=>new Date(HASTA).toISOString().slice(0,10);global.escapeHtml=x=>String(x==null?'':x);global._plcHora=s=>new Date(s).toTimeString().slice(0,5);
const a=src.indexOf('// ===== ✂ CORTE EN VIVO (15b) =====');const b=src.indexOf('function _cvvCard(');
eval(src.slice(a,b).replace('const CVV=','global.CVV=').replace('const CVV_PAUSA_MIN=3,CVV_LARGA_MIN=20;','global.CVV_PAUSA_MIN=3;global.CVV_LARGA_MIN=20;').replace('const _CVV_OPCOL','global._CVV_OPCOL'));
const pa=src.indexOf('const PST={'),pb=src.indexOf('// ---- datos del panel ----');eval(src.slice(pa,pb).replace('const PST=','global.PST='));
global.PLC={cfg:{factor:{'1':{m_pulso:0.2475},'3':{m_pulso:0.793},'7':{m_pulso:0.793}}}};
// ajustes de salida
// salidas que faltan en el reloj (las da German)
(AJ.salida_falta||[]).forEach(t=>{if(!D.fich)D.fich=[];if(!D.fich.some(f=>f.empleado_id===t.emp&&f.fecha===t.fecha&&f.tipo==='salida'))D.fich.push({empleado_id:t.emp,fecha:t.fecha,hora:t.hora+':00',tipo:'salida'});});
// entradas que faltan en el reloj (las da German): se agregan si no hay ya un fichaje de ese empleado a esa hora
(AJ.entrada_falta||[]).forEach(t=>{if(!D.fich)D.fich=[];if(!D.fich.some(f=>f.empleado_id===t.emp&&f.fecha===t.fecha&&f.hora.slice(0,5)===t.hora))D.fich.push({empleado_id:t.emp,fecha:t.fecha,hora:t.hora+':00',tipo:'entrada'});});
// fichajes de más (doble fichaje, los da German): se sacan antes de armar los turnos
(AJ.fichaje_sobra||[]).forEach(t=>{if(D.fich)D.fich=D.fich.filter(f=>!(f.empleado_id===t.emp&&f.fecha===t.fecha&&f.hora.slice(0,5)===t.hora));});
D.fich&&D.fich.sort((a,b)=>(a.fecha+a.hora).localeCompare(b.fecha+b.hora));
(AJ.salida_tope||[]).forEach(t=>{(D.fich||[]).forEach(f=>{if(f.empleado_id===t.emp&&f.fecha===t.fecha&&f.tipo==='salida'&&f.hora.slice(0,5)>t.hasta)f.hora=t.hasta+':00';});});
const ocs={};(D.oc||[]).forEach(o=>ocs[o.id]=o);const ocNum=id=>(ocs[id]||{}).numero_orden;
const noMano=new Set((AJ.oc_no_cuenta_a_mano||[]).map(x=>x.oc));
const sinEsc=(AJ.cargas_sin_escanear||[]);
const cargas=(D.ocb||[]).filter(c=>CVV.maqs.includes(c.maquina_id)).map(c=>Object.assign({t:new Date(c.fecha_asignacion).getTime()},c));
const esSinEsc=c=>c.origen==='manual'&&sinEsc.some(s=>s.oc.includes(ocNum(c.orden_corte_id))&&c.t>=new Date(s.desde).getTime()&&c.t<new Date(s.hasta).getTime());
const turnos=_cvvTurnos(D.fich||[],HASTA);
const tandas=_cvvAsignar(TD.map(t=>Object.assign({ti:new Date(t.inicio).getTime(),tf:new Date(t.fin).getTime()},t)),cargas,ocs,turnos);
// Golpes sin dueño fichado: el que escaneó la bobina ya se fue y el MES se los da al último fichado que escaneó en esa
// máquina, aunque esté cortando en otra (16/11 15:07–16:41: la C1 siguió con la bobina de Celia y el MES se lo dio a
// Sergio, que estaba en la C2). Acá: si hay un solo cortador fichado que no estaba cortando en otra máquina (±10 min),
// los golpes son suyos. Si no hay uno solo, queda como lo asigna el MES.
const directa=td=>td.carga&&td.carga.empleado_id!=null&&td.emp===td.carga.empleado_id&&_cvvFichado(turnos,td.emp,td.ti);
// índice por cortador de sus tandas directas, ordenadas por inicio (antes era un some() sobre todas: minutos con un mes de datos)
const DIR={};tandas.forEach(x=>{if(!x.sin_hora&&directa(x))(DIR[String(x.emp)]=DIR[String(x.emp)]||[]).push(x);});
Object.values(DIR).forEach(l=>l.sort((a,b)=>a.ti-b.ti));
const cortaEnOtra=(o,td)=>{const l=DIR[o]||[];const lim=td.tf+600000;let lo=0,hi=l.length;while(lo<hi){const m=(lo+hi)>>1;if(l[m].ti<=lim)lo=m+1;else hi=m;}
  for(let k=lo-1;k>=0&&l[k].ti>=td.ti-600000-6*3600000;k--){const x=l[k];if(x.maquina!==td.maquina&&x.tf>=td.ti-600000)return true;}return false;};
tandas.forEach(td=>{if(td.sin_hora||directa(td))return;
  const cand=Object.keys(CFG.cortadores).filter(o=>_cvvFichado(turnos,o,td.ti)&&!cortaEnOtra(o,td));
  if(cand.length===1&&String(td.emp)!==cand[0]){td.emp=+cand[0];td.fichado=true;td.reasignada=true;}});
const ocsR=_cvvOCs(tandas,cargas,ocs);const ocPor={};ocsR.forEach(o=>ocPor[o.id]=o);
// huecos del registrador (ninguna cortadora con golpes > 3 h)
const fins=tandas.map(t=>t.tf).sort((x,y)=>x-y);const huecos=[];
for(let i=1;i<fins.length;i++)if(fins[i]-fins[i-1]>3*3600000)huecos.push([fins[i-1],fins[i]]);
const hhmm=t=>new Date(t).toLocaleTimeString('es-AR',{hour:'2-digit',minute:'2-digit',hour12:false,timeZone:'America/Argentina/Buenos_Aires'});
// motivos que anotan en la estación (paradas_motivos, corte): el de la misma cortadora cuyo inicio cae en la parada (± 2 min)
// o que se superpone con ella; misma regla que _parMotivoDe del MES. «nota» = «estación · NOMBRE» (quién estaba logueado).
if(D.mot===undefined)console.error('AVISO: datos.json sin motivos de parada (correr sql/datos.sql actualizado)');
const MOT=(D.mot||[]).map(r=>Object.assign({ta:new Date(r.desde).getTime(),tz:r.hasta?new Date(r.hasta).getTime():null},r));
const motivoDe=(maq,a,z)=>{const mia=r=>String(r.maq)===String(maq);
  const r=MOT.find(r=>mia(r)&&r.ta>=a-120000&&r.ta<=z+60000)||MOT.find(r=>mia(r)&&r.tz&&r.ta<=z+60000&&r.tz>=a+120000);
  if(!r)return null;const ps=(r.nota||'').split('·');const q=ps[1];const dt=ps.slice(2).join('·').trim();   // 08b: «estación · quién · detalle» (el detalle de «Otro»)
  return {motivo:r.motivo,quien:q&&q.trim()!=='sin nombre'?q.trim():null,detalle:dt||null};};
const out=[];const corteDesde=new Date(CFG.corte_desde).getTime();
for(const e of Object.keys(CFG.cortadores)){(turnos[e]||[]).forEach(([ta,tz])=>{if(ta<DESDE||ta>=HASTA)return;
  const O=_cvvOperarios(tandas,cargas,{[e]:[[ta,tz]]},ta-1,tz+1).find(x=>x.emp===e);
  const tds=tandas.filter(t=>String(t.emp)===e&&t.ti>=ta-60000&&t.ti<=tz+60000);
  let bolsas=0;tds.forEach(t=>{const o=ocPor[t.oc];if(o&&o.pistas)bolsas+=t.golpes*o.pistas;});
  const cs=cargas.filter(c=>String(c.empleado_id)===e&&c.t>=ta-3600000&&c.t<=tz);
  // paradas: cambio de bobina si se escaneó una bobina en esa cortadora durante la parada o hasta 5 min después
  const JW=(AJ.parada_justificada||[]).filter(x=>/^C\d+$/.test(x.maq)&&tds.some(t=>String(t.maquina)===x.maq.slice(1)))
    .map(x=>({a:new Date(x.desde).getTime(),z:new Date(x.desde).getTime()+x.minutos*60000,motivo:x.motivo})).filter(w=>w.a<tz&&w.z>ta);
  const justOv=(g0,g1)=>JW.reduce((s,w)=>s+Math.max(0,Math.min(g1,w.z)-Math.max(g0,w.a)),0);
  const runs=_cvvCorridas(tds,null);const P=[];
  for(let i=1;i<runs.length;i++){const g0=runs[i-1].z,g1=runs[i].a,min=(g1-g0)/60000;if(min<=CVV_PAUSA_MIN)continue;
    const mq=[runs[i-1].maq,runs[i].maq];const sc=cargas.filter(c=>mq.includes(c.maquina_id)&&c.t>=g0-60000&&c.t<=g1+300000);
    P.push({min,larga:min>CVV_LARGA_MIN,cambio:sc.length>0,g0,g1});}
  let excl=null;
  if(ta<corteDesde)excl='el registrador de golpes todavía no funcionaba';
  huecos.forEach(([h0,h1])=>{const ov=Math.min(h1,tz)-Math.max(h0,ta);if(!(ov>3*3600000&&ov>0.4*(tz-ta)))return;
    // sólo es «sin datos» si había otro cortador fichado que tampoco cortó; si estaba solo, el tiempo es suyo
    const a0=Math.max(h0,ta),z0=Math.min(h1,tz);
    const otros=Object.keys(CFG.cortadores).filter(o=>o!==e&&(turnos[o]||[]).some(([x,y])=>Math.min(y,z0)-Math.max(x,a0)>2*3600000));
    if(otros.length)excl=`ninguna cortadora dio golpes de ${hhmm(h0)} a ${hhmm(h1)} con dos cortadores fichados (revisar: corte de luz o registrador)`;});
  (AJ.excluir_turno||[]).forEach(x=>{if(String(x.emp)===e&&new Date(ta).toISOString().slice(0,10)===x.fecha)excl=x.motivo;});
  const conOrigen=ta>=new Date(CFG.origen_carga_desde).getTime();
  out.push({emp:+e,a:ta,z:tz,excl,fich:(tz-ta)/60000,cort:O?O.cort/60000:0,larga:O?O.larga/60000:0,nLarga:O?O.nLarga:0,arr:O?O.arr/60000:0,cie:O?O.cie/60000:0,sinG:O?O.sinG/60000:0,
    golpes:O?O.golpes:0,bolsas,cargas:cs.length,conOrigen,
    mano:conOrigen?cs.filter(c=>c.origen==='manual'&&!noMano.has(ocNum(c.orden_corte_id))&&!esSinEsc(c)).length:null,
    sinEsc:conOrigen?cs.filter(esSinEsc).length:null,
    cbN:P.filter(p=>p.cambio&&!p.larga).length,cbT:P.filter(p=>p.cambio&&!p.larga).reduce((s,p)=>s+p.min,0),cbL:P.filter(p=>p.cambio&&!p.larga).map(p=>p.min),
    ocN:P.filter(p=>!p.cambio&&!p.larga).length,ocT:P.filter(p=>!p.cambio&&!p.larga).reduce((s,p)=>s+p.min,0),
    largas:O?O.largas.filter(l=>!(l.z-l.a-justOv(l.a,l.z)<=CVV_LARGA_MIN*60000)).map(l=>{const m=D.mot===undefined?undefined:motivoDe(l.maq,l.a,l.z);return {a:hhmm(l.a),z:hhmm(l.z),min:Math.round((l.z-l.a-justOv(l.a,l.z))/60000),maq:l.maq,motivo:m===undefined?undefined:(m&&m.motivo),quien:m?m.quien:null,detalle:m?m.detalle:null};}):[]});
  // parada justificada de una cortadora (ajustes.json, maq «C1»/«C2»): el tiempo sin golpes dentro de la ventana
  // no es del operario: se saca del fichado y de las paradas (como salida_tope), así el % cortando y golpes/h no se inflan
  const r=out[out.length-1];
  if(JW.length){let J=0;
    P.forEach(p=>{const ov=justOv(p.g0,p.g1);if(!ov)return;J+=ov;const m=ov/60000;
      if(p.larga){r.larga-=m;if(p.min-m<=CVV_LARGA_MIN)r.nLarga-=1;}
      else if(p.cambio){r.cbT-=m;if(p.min-m<=CVV_PAUSA_MIN){r.cbN-=1;r.cbL=r.cbL.filter(x=>x!==p.min);}}
      else{r.ocT-=m;if(p.min-m<=CVV_PAUSA_MIN)r.ocN-=1;}});
    r.larga=Math.max(0,r.larga);r.fich-=J/60000;r.just=J/60000;r.justMotivo=JW.map(w=>w.motivo).join('; ');}
  });}
// otra_tarea (ajustes.json): rato del turno en que German dice que el cortador estuvo en otra cosa (ej. envasando).
// Se descuenta del fichado y de la parada larga que lo contiene; si lo que queda de esa parada es ≤ 20 min deja de ser larga.
(AJ.otra_tarea||[]).forEach(x=>{const a=new Date(x.desde).getTime(),z=new Date(x.hasta).getTime();
  out.filter(r=>String(r.emp)===String(x.emp)).forEach(r=>{const ov=(Math.min(z,r.z)-Math.max(a,r.a))/60000;if(ov<=0)return;
    r.fich-=ov;r.otra=(r.otra||[]).concat([{a:hhmm(Math.max(a,r.a)),z:hhmm(Math.min(z,r.z)),min:Math.round(ov),motivo:x.motivo}]);
    // también se descuenta del fichado sin cortar al entrar (arr) y al salir (cie): ej. corte de luz hasta la salida (11/12/2026)
    {const az=r.a+r.arr*60000,ca=r.z-r.cie*60000;
     r.arr-=Math.max(0,Math.min(z,az)-Math.max(a,r.a))/60000;r.cie-=Math.max(0,Math.min(z,r.z)-Math.max(a,ca))/60000;}
    const toMin=h=>{const[H,M]=h.split(':').map(Number);return H*60+M;};const a0=toMin(hhmm(a)),z0=toMin(hhmm(z));
    r.largas=r.largas.filter(l=>{const la=toMin(l.a),lz=toMin(l.z),o=Math.max(0,Math.min(lz,z0)-Math.max(la,a0));if(!o)return true;
      const resto=l.min-o;if(resto<=CVV_LARGA_MIN){r.larga-=l.min;r.nLarga-=1;r.ocN+=resto>CVV_PAUSA_MIN?1:0;r.ocT+=resto>CVV_PAUSA_MIN?resto:0;return false;}
      r.larga-=o;l.min=resto;if(la>=a0)l.a=hhmm(z);else if(lz<=z0)l.z=hhmm(a);return true;});});});
// cierres de OC completadas en el período
// corte_restos (MES 27c): restos de bobina pasados a otra pista; sin esta tabla el cierre da SOBRAN falsos (OC-1053017)
if(D.restos===undefined){console.error('FALTA corte_restos en datos.json: correr sql/datos.sql actualizado');process.exit(1);}
const tabla={orden_corte_bobinas:D.ocb||[],corte_tandas:TD,ordenes_corte:D.oc||[],corte_restos:D.restos||[]};
const q=n=>{if(!tabla[n])throw new Error('tabla no simulada en calc_corte.cjs: '+n);let rows=tabla[n].slice();const o={select(){return o;},eq(c,v){rows=rows.filter(r=>r[c]===v);return o;},in(c,v){rows=rows.filter(r=>v.includes(r[c]));return o;},
 gte(c,v){rows=rows.filter(r=>new Date(r[c])>=new Date(v));return o;},order(){return o;},range(x,y){return Promise.resolve({data:rows.slice(x,y+1),error:null});},then(f,r){return Promise.resolve({data:rows,error:null}).then(f,r);}};return o;};
global._plcCfg=async()=>PLC.cfg;global.sb={from:q};global._traerQ=async b=>b().range(0,999999);
(async()=>{const cierres=[];
 for(const oc of (D.oc||[])){if(oc.estado!=='Completada'||!oc.fecha_completada)continue;const fc=new Date(oc.fecha_completada).getTime();if(fc<DESDE||fc>=HASTA)continue;
  if(!cargas.some(c=>c.orden_corte_id===oc.id))continue;
  const obs=(oc.observaciones||'').split('\n✂')[0];
  try{const R=await _cvvControlCierre({id:oc.id,numero_orden:oc.numero_orden,observaciones:obs},oc.unidades_reales,parseFloat(oc.peso_scrap_kg||0),oc.productos);if(!R)continue;
   const emps={};R.tds.forEach(t=>{if(t.emp!=null)emps[t.emp]=(emps[t.emp]||0)+t.golpes;});
   const main=Object.keys(emps).sort((x,y)=>emps[y]-emps[x])[0]||null;
   const cb=cargas.filter(c=>c.orden_corte_id===oc.id);const sinPlc=cb.filter(c=>!(c.bobinas_producidas&&c.bobinas_producidas.plc_cierre_id)).length;
   cierres.push({sinPlc,nb:cb.length,n:oc.numero_orden,cli:oc.cliente,prod:oc.productos.descripcion,decl:oc.unidades_reales,scrap:+oc.peso_scrap_kg,teo:R.teo,faltan:R.faltan,pct:R.pct,golpes:R.golpes,gEsp:R.gEsp,dif:R.difGolpes,emps,main:main?+main:null,
     expl:((oc.observaciones||'').match(/EXPLICACIÓN DEL OPERARIO: ([^\n\]]*)/)||[])[1]||null,fecha:oc.fecha_completada});}catch(e){console.error('ERROR cierre',oc.numero_orden,e.message);}}
 fs.writeFileSync(path.join(W,'corte.json'),JSON.stringify({turnos:out,cierres,huecos}));
 console.log('corte:',out.length,'turnos,',cierres.length,'cierres');})();
