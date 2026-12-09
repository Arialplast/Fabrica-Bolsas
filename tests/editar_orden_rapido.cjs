// 09a: editar OE/OC desde su modal no recarga la base entera
const fs=require('fs');const src=fs.readFileSync(process.argv[2],'utf8');let n=0;const A=(c,t)=>{if(!c){console.error('✗ '+t);process.exit(1);}n++;};
const pick=name=>{const m=src.match(new RegExp('(?:async )?function '+name+'\\([^)]*\\)\\{[^\\n]*(?:\\n  [^\\n]*)*\\n\\}'));if(!m)throw new Error('no está '+name);return m[0];};
const def=name=>eval('global.'+name+'='+pick(name).replace(/^(async )?function \w+/,(x,a)=>(a||'')+'function'));
['_ordenarPorPrioridad','_repintar','_refrescarOE','_repintarProduccion','_refrescarOrdenORecargar','_trasEditarOrden'].forEach(def);
global.console.warn=()=>{};
let fila={id:7,prioridad:2,created_at:'b',orden_extrusoras:[{extrusora_id:3}]},falla=false,sel=null,reloads=0,pint=[];
global.sb={from:t=>({select:x=>{sel=t+'|'+x;return{eq:()=>({single:async()=>falla?{data:null,error:{message:'x'}}:{data:fila}})};}})};
global.reload=async()=>{reloads++;};global._refrescarOC=async id=>falla?null:{id};
let removido=null;global.document={getElementById:id=>({remove(){removido=id;}})};
['updateStats','renderDash','renderOrdenes','renderOrdenesCorte','renderGantt','renderGanttDiario','_planRefrescar'].forEach(f=>global[f]=()=>pint.push(f));
global.window=global;
(async()=>{
  global.C={ordenes:[{id:5,prioridad:1,created_at:'a'},{id:7,prioridad:9,created_at:'b',orden_extrusoras:[{extrusora_id:1}]},{id:8,prioridad:3,created_at:'c'}]};
  const r=await _refrescarOE(7);
  A(sel==='ordenes|*, bobinas(*), orden_extrusoras(*, extrusoras(*))','trae la OE con los mismos embeds que reload');
  A(C.ordenes.length===3&&C.ordenes.find(o=>o.id===7).orden_extrusoras[0].extrusora_id===3,'reemplaza la fila en la caché con las extrusoras nuevas');
  A(C.ordenes.map(o=>o.id).join()==='5,7,8','reordena por prioridad');
  await _trasEditarOrden('oe',7,'edit-oe-modal');
  A(reloads===0,'no recarga la base');A(removido==='edit-oe-modal','cierra el modal enseguida');
  A(['updateStats','renderOrdenes','renderOrdenesCorte','renderGantt','renderGanttDiario','_planRefrescar'].every(f=>pint.includes(f)),'repinta producción y Gantt');
  pint=[];await _trasEditarOrden('oc',3,'edit-oc-modal');A(reloads===0&&removido==='edit-oc-modal'&&pint.includes('renderOrdenesCorte'),'OC: igual, sin reload');
  falla=true;await _trasEditarOrden('oe',7,'edit-oe-modal');A(reloads===1,'si el refetch falla, cae a reload (nunca queda viejo)');
  global.renderGantt=()=>{throw new Error('boom');};pint=[];falla=false;await _trasEditarOrden('oe',7,'x');A(pint.includes('_planRefrescar'),'un render que falla no frena a los demás');
  A(!/confirmarEditarOrdenExtrusion[\s\S]{0,3000}?await reload\(\);\n  setTimeout/.test(src),'el modal de OE ya no hace reload + espera');
  A(/await _trasEditarOrden\('oe',id,'edit-oe-modal'\)/.test(src)&&/await _trasEditarOrden\('oc',id,'edit-oc-modal'\)/.test(src),'los dos modales usan el refresco puntual');
  console.log('✓ editar_orden_rapido: '+n+' asserts');
})();
