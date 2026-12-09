// 09b: producción sin recargar la base (prioridades en paralelo, OC/OE puntual)
const fs=require('fs');const src=fs.readFileSync(process.argv[2],'utf8');let n=0;const A=(c,t)=>{if(!c){console.error('✗ '+t);process.exit(1);}n++;};
const pick=name=>{const m=src.match(new RegExp('(?:async )?function '+name+'\\([^)]*\\)\\{[^\\n]*(?:\\n  [^\\n]*)*\\n\\}'));if(!m)throw new Error('no está '+name);return m[0];};
const def=name=>eval('global.'+name+'='+pick(name).replace(/^(async )?function \w+/,(x,a)=>(a||'')+'function'));
['_cacheParchear','_ordenarPorPrioridad','_repintar','_repintarProduccion','_refrescarOrdenORecargar','_guardarPrioridades'].forEach(def);
global.console.warn=()=>{};global.window=global;
let reloads=0,pint=[],enVuelo=0,maxVuelo=0,updates=[],fallaId=null;
global.reload=async()=>{reloads++;};
['updateStats','renderDash','renderOrdenes','renderOrdenesCorte','renderGantt','renderGanttDiario','_planRefrescar'].forEach(f=>global[f]=()=>pint.push(f));
global.sb={from:t=>({update:u=>({eq:(c,id)=>{enVuelo++;maxVuelo=Math.max(maxVuelo,enVuelo);updates.push([t,id,u.prioridad]);
  return new Promise(r=>setTimeout(()=>{enVuelo--;r(id===fallaId?{error:{message:'falló '+id}}:{error:null});},2));}})})};
(async()=>{
  global.C={ord_corte:Array.from({length:20},(_,i)=>({id:i+1,prioridad:i+1,created_at:'x'})),ordenes:[{id:50,prioridad:1},{id:51,prioridad:2}],pedidos:[]};
  const nueva=C.ord_corte.map(o=>o.id).reverse();
  const r=await _guardarPrioridades('oc',nueva);
  A(r.errores.length===0,'sin errores');
  A(updates.length===20&&updates.every(u=>u[0]==='ordenes_corte'),'graba las 20 OC (todas, como antes)');
  A(maxVuelo>1&&maxVuelo<=8,'en paralelo, de a 8 como máximo (fueron '+maxVuelo+')');
  A(C.ord_corte[0].id===20&&C.ord_corte[0].prioridad===1&&C.ord_corte[19].id===1,'la caché queda con la cola nueva, ordenada');
  A(reloads===0,'no recarga la base');
  updates=[];fallaId=3;const r2=await _guardarPrioridades('oe',[51,50]);A(r2.errores.length===0&&C.ordenes[0].id===51,'OE: misma lógica');
  fallaId=7;const r3=await _guardarPrioridades('oc',[7,8]);A(r3.errores.length===1&&C.ord_corte.find(o=>o.id===7).prioridad!==1,'si una falla, se informa y esa fila no se parchea');
  // refresco puntual + pedidos embebidos
  global._refrescarOC=async id=>{const o={id,numero_orden:'OC-9',estado:'En proceso',fecha_completada:null};return o;};
  global._refrescarOE=async id=>({id});
  C.pedidos=[{pedido_ordenes_corte:[{orden_corte_id:4,ordenes_corte:{numero_orden:'OC-9',estado:'Pendiente'}},{orden_corte_id:5,ordenes_corte:{estado:'Pendiente'}}]}];
  pint=[];await _refrescarOrdenORecargar('oc',4);
  A(C.pedidos[0].pedido_ordenes_corte[0].ordenes_corte.estado==='En proceso'&&C.pedidos[0].pedido_ordenes_corte[1].ordenes_corte.estado==='Pendiente','el pedido ve el estado nuevo de SU OC y no toca otras');
  A(pint.includes('renderOrdenesCorte')&&pint.includes('renderGantt')&&reloads===0,'repinta sin reload');
  global._refrescarOC=async()=>null;await _refrescarOrdenORecargar('oc',4);A(reloads===1,'si falla el refetch: reload');
  // ganchos
  A(/async function guardarPlanificacion\(tipo\)\{[\s\S]{0,300}await _guardarPrioridades\(tipo,lista\)/.test(src),'Planificar usa el guardado en paralelo');
  A(/_guardarPrioridades\(tipo==='oe'\?'oe':'oc',nueva\)/.test(src),'⚡ Apurar usa el guardado en paralelo');
  A(/const\{errores:errs\}=await _guardarPrioridades\('oc',nueva\)/.test(src),'🧲 Acercar usa el guardado en paralelo');
  A(/if\(estado==='Cancelada'\)\{[\s\S]{0,300}await reload\(\);   \/\/ cancelar toca bobinas y stock/.test(src),'cancelar OC sigue recargando todo (toca stock)');
  A(/function cambiarEstadoCorte[\s\S]{0,200}if\(estado==='Completada'\)\{pedirAdminYEjecutar\(async\(\)=>\{await sb\.from\('ordenes_corte'\)\.update\(\{estado\}\)\.eq\('id',id\);await reload\(\);/.test(src),'completar OC a mano sigue recargando todo');
  console.log('✓ produccion_sin_reload: '+n+' asserts');
})();
