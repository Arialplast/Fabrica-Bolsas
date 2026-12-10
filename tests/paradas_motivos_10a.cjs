const fs=require('fs');const src=fs.readFileSync(process.argv[2],'utf8');
function grab(a,b){const i=src.indexOf(a);const j=src.indexOf(b,i);return src.slice(i,j);}
global.C={ord_corte:[
 {numero_orden:'OC-1',cliente:'A',estado:'Pendiente',orden_corte_maquinas:[{maquina_id:2}]},
 {numero_orden:'OC-2',cliente:'B',estado:'Completada',orden_corte_maquinas:[{maquina_id:1}]},
 {numero_orden:'OC-3',cliente:'C',estado:'Pendiente empaque',orden_corte_maquinas:[{maquina_id:1}]}]};
let ok=0,bad=0;const t=(c,m)=>{if(c)ok++;else{bad++;console.log('FAIL',m);}};
global.PAR_MOT_DET=eval('('+grab('const PAR_MOT_DET=','};').replace('const PAR_MOT_DET=','')+'})');
eval(grab('function _parOCsMaq','function _parSinProgNo'));
t(_parOCsMaq(2).length===1,'C2 tiene 1 OC pendiente');
t(_parOCsMaq(1).length===0,'C1 sin OC cortables (completada/empaque no cuentan)');
t(_parOCsMaq('2').length===1,'id como texto');
const lista=src.match(/const OEE_MOTIVOS_C=(\[[^\]]+\])/)[1];const L=eval(lista);
t(!L.includes('Rotura o ajuste de máquina'),'ya no se ofrece Rotura o ajuste');
['Cambio de teflón','Pirómetro de una pista','Una pista no anda','Otro problema eléctrico','Otro problema mecánico','Sin programa','Otro'].forEach(m=>t(L.includes(m),'falta '+m));
['Pirómetro de una pista','Una pista no anda','Otro problema eléctrico','Otro problema mecánico','Otro','Rotura mecánica','Rotura eléctrica'].forEach(m=>t(!!PAR_MOT_DET[m],'sin detalle '+m));
t(!PAR_MOT_DET['Cambio de teflón'],'teflón no pide detalle');
t(/'Rotura o ajuste de máquina':'Anotar/.test(src),'informe conserva el motivo viejo');
console.log(ok+' ok, '+bad+' fallas');process.exit(bad?1:0);
