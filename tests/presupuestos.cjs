// 28a: 📄 Presupuestos — totales, estado derivado, aviso de precios sin cargar
const fs=require('fs');const src=fs.readFileSync(process.argv[2]||'fabrica_bolsas_v6.html','utf8');
const a=src.indexOf('// ===== 📄 PRESUPUESTOS (28a) =====');const b=src.indexOf('// ---------- Ver un presupuesto ----------');
if(a<0||b<a){console.log('✗ no encuentro el bloque');process.exit(1);}
let n=0,f=0;const A=(c,m)=>{if(c)n++;else{f++;console.log('✗ '+m);}};
global.r2=x=>Math.round(x*100)/100;global.localDate=d=>d?new Date(d.getTime()-3*3600e3).toISOString().slice(0,10):'2026-12-28';
global.C={productos:[{id:1,empaque_id:2,peso_por_bolsa:0.0082}],emp:[{id:2,unidades:1}],cli_precios_esp:[{cliente_id:7,producto_id:1,precio_paquete_final:20}]};
global.getPrecioVenta=(p,c)=>{const e=C.cli_precios_esp.find(x=>x.cliente_id===c&&x.producto_id===p);return e?{precio_paquete:e.precio_paquete_final}:null;};
eval(src.slice(a,b).replace(/^const (PRE|PRE_COND_DEF|PRE_EST)=/mg,'global.$1='));
A(_preEstado({estado:'enviado',valido_hasta:'2026-12-20'})==='vencido','enviado pasado de validez = vencido');
A(_preEstado({estado:'enviado',valido_hasta:'2026-12-30'})==='enviado','enviado vigente');
A(_preEstado({estado:'enviado',valido_hasta:null})==='enviado','sin validez no vence');
A(_preEstado({estado:'aceptado',valido_hasta:'2026-12-01'})==='aceptado','aceptado no vence');
const L=[{orden:0,opcion:'principal',cantidad:100,precio_unitario:10,peso_kg:0.005},{orden:1,opcion:'alternativa',cantidad:100,precio_unitario:9,peso_kg:0.0045},{orden:2,opcion:'principal',cantidad:50,precio_unitario:20,peso_kg:0.01}];
const T=_preTotales(L);A(T.t1===2000,'total pedido 2000 ('+T.t1+')');A(T.t2===1900,'total con alternativas 1900 ('+T.t2+')');A(T.hayAlt,'hay alternativas');A(Math.abs(T.pkg-2000)<1e-6,'$/kg 2000');
A(Math.abs(_preTotales([{opcion:'principal',cantidad:10,precio_unitario:5},{opcion:'principal',cantidad:10,precio_unitario:10,peso_kg:0.01}]).pkg-1000)<1e-6,'$/kg ignora renglones sin peso');
A(_preTotales([{opcion:'principal',cantidad:0,precio_unitario:31.16}]).t1===0,'lista sin cantidades: total 0');
const M=_preTotales([{orden:0,opcion:'principal',cantidad:10,precio_unitario:10},{orden:1,opcion:'alternativa',cantidad:10,precio_unitario:5},{orden:2,opcion:'alternativa',cantidad:10,precio_unitario:3}]);A(M.multiAlt&&!M.hayAlt&&M.t1===100,'varias opciones: sin total con alternativas');
const p={estado:'aceptado',cliente_id:7};
A(_preSinCargar(p,[{producto_id:1,opcion:'principal',precio_unitario:31.16}]).length===1,'precio distinto al que factura → aviso');
A(_preSinCargar(p,[{producto_id:1,opcion:'principal',precio_unitario:20}]).length===0,'mismo precio → sin aviso');
A(_preSinCargar(p,[{producto_id:1,opcion:'principal',precio_unitario:31.16,precio_aplicado_el:'2026-12-28'}]).length===0,'ya cargado → sin aviso');
A(_preSinCargar(p,[{producto_id:1,opcion:'alternativa',precio_unitario:31.16}]).length===0,'alternativa no se carga');
A(_preSinCargar({estado:'rechazado',cliente_id:7},[{producto_id:1,opcion:'principal',precio_unitario:31.16}]).length===0,'rechazado no avisa');
A(_preSinCargar({estado:'aceptado',cliente_id:null},[{producto_id:1,opcion:'principal',precio_unitario:31.16}]).length===0,'sin cliente no avisa');
// regla de German: nada del bloque escribe precios salvo _preAplicar, y ese va con clave y con la confirmación de Precios
const todo=src.slice(a,src.indexOf("document.addEventListener('DOMContentLoaded',()=>{try{_precHubPintar();}catch(e){}});",a));
const esc=(todo.match(/from\('cliente_precios_especiales'\)\.(upsert|update|insert|delete)/g)||[]).length;
const ap=todo.slice(todo.indexOf('function _preAplicar('),todo.indexOf('// ---------- 28c: 🧾 Armar'));
A(esc===2&&(ap.match(/from\('cliente_precios_especiales'\)\.(upsert|update|insert)/g)||[]).length===2,'sólo _preAplicar escribe precios del cliente');
A(/^\s*pedirAdminYEjecutar\(async\(\)=>/m.test(ap)&&/_pcPreparar\(/.test(ap),'cargar precios pide clave y pasa por la confirmación de Precios');
// 28c: armar el pedido
const c0=src.indexOf('// ---------- 28c: 🧾 Armar'),c1=src.indexOf('function preArmarPedido(');
global._npPV=(pid,cid)=>getPrecioVenta(pid,cid);global._cpBajaDe=(c,p)=>(c===7&&p===9)?{desde:'2026-01-01'}:null;
C.productos.push({id:5,empaque_id:4},{id:9,empaque_id:2});C.emp.push({id:4,unidades:50});
eval(src.slice(c0,c1));
const G=_preGrupos([{id:1,orden:0,opcion:'principal'},{id:2,orden:1,opcion:'alternativa'},{id:3,orden:2,opcion:'alternativa'},{id:4,orden:3,opcion:'principal'}]);
A(G.length===2&&G[0].opts.length===3&&G[1].opts.length===1,'grupos: medida con sus opciones');
A(_preBolsasAPaq(1500,50)===30&&_preBolsasAPaq(1510,50)===31&&_preBolsasAPaq(120000,1)===120000&&_preBolsasAPaq(0,50)===0,'bolsas → paquetes (redondea para arriba)');
const W={cli:7};
let r=_preWzFila(W,{opts:[{id:1,precio_unitario:20}],sel:1,prod:1,bolsas:100,incl:true});A(r.ok&&r.paq===100&&r.hoy===20&&Math.abs(r.dif)<1e-9,'mismo precio: listo');
r=_preWzFila(W,{opts:[{id:1,precio_unitario:31.16}],sel:1,prod:1,bolsas:100,incl:true});A(r.ok&&r.dif<-30,'precio distinto: se marca, el pedido sale con el de hoy');
r=_preWzFila(W,{opts:[{id:1,precio_unitario:20}],sel:1,prod:null,bolsas:100,incl:true});A(!r.ok,'sin producto: no deja');
r=_preWzFila(W,{opts:[{id:1,precio_unitario:20}],sel:1,prod:9,bolsas:100,incl:true});A(!r.ok&&r.baja,'dado de baja para el cliente: no deja');
r=_preWzFila(W,{opts:[{id:1,precio_unitario:151.5}],sel:1,prod:5,bolsas:1500,incl:true});A(r.paq===30&&r.upq===50&&r.hoy==null,'paquete x50: 1.500 bolsas = 30 paquetes; sin precio en lista');
// KPI tasa de aceptación
const LK=[{fecha:'2026-12-10',_e:'aceptado',_t:{t1:100}},{fecha:'2026-12-01',_e:'rechazado',_t:{t1:300}},{fecha:'2026-12-20',_e:'enviado',_t:{t1:50}},{fecha:'2026-08-01',_e:'aceptado',_t:{t1:999}}];
const K=_preKpi(LK,'2026-12-28');A(K.resp===2&&K.ac===1&&K.tasa===50&&K.cot===400&&K.gan===100,'tasa de aceptación 90 días');
// enlace pedido ↔ presupuesto en guardarPedidoFinal, y se limpia al abrir un pedido nuevo
A(/_preEnlazarPedido\(ped\.id,cliId\)/.test(src.slice(src.indexOf('async function guardarPedidoFinal'))),'guardar pedido enlaza el presupuesto');
A(/function initNuevoPedidoV2\(\)\{\n\s*window\._v2Pre=null/.test(src),'pedido nuevo a mano no queda enlazado');
console.log((f?'✗':'✓')+' presupuestos '+n+' ok'+(f?' · '+f+' mal':''));process.exit(f?1:0);
