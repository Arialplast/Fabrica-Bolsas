const fs=require('fs');const src=fs.readFileSync(process.argv[2],'utf8');
const i=src.indexOf('function _pcorteColaBobinas');const j=src.indexOf('function _pcorteColaAbrir');
let ok=0,bad=0;const t=(c,m)=>{if(c)ok++;else{bad++;console.log('FAIL',m);}};
global.C={productos:[{id:4,bobina_id:86}],ord_corte:[],bobinas_prod:[
 {id:1,numero_bobina:'B1',en_stock:true,orden_id:50,bobina_tipo_id:86,metros_reales:1500,fecha_produccion:'2026-12-01'},
 {id:2,numero_bobina:'B2',en_stock:true,orden_id:50,bobina_tipo_id:86,metros_reales:1600,reservada_oc_id:99,fecha_produccion:'2026-12-01'},
 {id:3,numero_bobina:'B3',en_stock:true,orden_id:null,bobina_tipo_id:86,metros_reales:1400,reservada_oc_id:10},
 {id:4,numero_bobina:'B4',en_stock:true,orden_id:null,bobina_tipo_id:86,metros_reales:1400},
 {id:5,numero_bobina:'B5',en_stock:false,orden_id:50,bobina_tipo_id:86,metros_reales:1400},
 {id:6,numero_bobina:'B6',en_stock:true,orden_id:50,bobina_tipo_id:86,metros_reales:1400,fuera_de_rango:true}]};
global._bobDuenaViva=()=>null;
eval(src.slice(i,j));
const oc={id:10,producto_id:4,orden_extrusion_id:50,metros_necesarios:5000,orden_corte_bobinas:[{bobina_producida_id:7,metros_usados:1000}]};
const B=_pcorteColaBobinas(oc);
t(B.deOC.map(b=>b.id).sort().join()==='1,3','de su OE sin reserva ajena + reservada a ella (no la reservada a otra OC, no consumidas, no fuera de rango)');
t(B.libres===1,'1 libre del mismo tipo');t(B.mDeOC===2900,'metros');t(B.usados===1000,'usados');
C.ord_corte=[{id:1,estado:'Pendiente',prioridad:2,orden_corte_maquinas:[{maquina_id:2}],created_at:'2026-12-01'},{id:2,estado:'En proceso',orden_corte_maquinas:[{maquina_id:2}]},{id:3,estado:'Pendiente empaque',orden_corte_maquinas:[{maquina_id:2}]},{id:4,estado:'Pendiente',prioridad:1,orden_corte_maquinas:[{maquina_id:1}]},{id:5,estado:'Pendiente',prioridad:1,orden_corte_maquinas:[{maquina_id:2}],created_at:'2026-12-02'}];
t(_pcorteColaOCs(2,{}).map(o=>o.id).join()==='2,5,1','en proceso primero, luego por prioridad; sin empaque ni otra máquina');
t(/await _pcorteProcesarEscaneo\(oc\.numero_orden\)/.test(src),'Empezar usa el mismo camino que la pistola');
t(/onclick="_pcorteColaAbrir\('\+maq\.id\+'\)"/.test(src),'botón en la tarjeta');
console.log(ok+' ok, '+bad+' fallas');process.exit(bad?1:0);
