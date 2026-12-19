// 19b: Corte en vivo por niveles — la tarjeta de «Ahora» se arma sin errores con datos mínimos
const fs=require('fs');const s=fs.readFileSync(process.argv[2],'utf8');
const fn=n=>{const i=s.indexOf('function '+n+'(');if(i<0)throw new Error('falta '+n);return s.slice(i,s.indexOf('\nfunction ',i+5));};
global._cvvSt=()=>({k:'P',t:'CORTANDO'});global._cvvFichado=()=>true;global._cpzRefDe=()=>30;global._evvF=(x,d)=>Number(x).toFixed(d||0);
global._cvvHM=x=>x+' min';global.escapeHtml=x=>String(x);global._cvvEmpNom=()=>'PEREZ';global._cvvPstHTML=()=>'<div>pistas</div>';global._cvvPstMaq=()=>[];
eval(['_cvvTile','_cvvMetrosHoy'].map(fn).join('\n').replace(/^function (\w+)/gm,'global.$1=function $1'));
let ok=true;const A=(v,m)=>{if(!v){ok=false;console.log('✗',m);}};
const M={m:1,nom:'CORTE-01',est:{},ocA:{pistas:2,oc:{numero_orden:'OC-1',producto_id:5,productos:{codigo:'00311',descripcion:'BOLSA'}}},ult:{empleado_id:3,orden_corte_id:1},g10:300,hoyG:1000};
const D={ahora:Date.now(),turnos:{},t0:Date.now()-6*3600000,cargas:[{t:Date.now()-3600000,metros_usados:2000,bobinas_producidas:{metros_reales:2000,kg_reales:46}}]};
const G={H:[{cur:true,celdas:[{m:1,real:900,obj:1000}]}]};
let h='';try{h=_cvvTile(M,D,G);}catch(e){A(false,'la tarjeta no rompe: '+e.message);}
A(/90<small>%/.test(h),'esta hora 90 %');A(/100 % de su mejor/.test(h),'ritmo contra su mejor');A(/pistas/.test(h),'muestra las pistas');A(/00311/.test(h),'código del producto');
const K=_cvvMetrosHoy(D);A(Math.abs(K.km-2)<1e-9&&K.kg===46&&Math.abs(K.gm-23)<1e-9&&K.mezcla==='normal','metros, kg y gramaje');
A(/_cvvTile\(M,D,G\)/.test(s)&&/data-k="'\+k\+'"/.test(s),'pintar usa la tarjeta y el detalle plegable');
console.log(ok?'OK corte_vivo_niveles_19b':'FAIL corte_vivo_niveles_19b');process.exit(ok?0:1);
