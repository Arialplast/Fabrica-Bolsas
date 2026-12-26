// 19e: motivo obligatorio en la tablet de corte, «escaneá la bobina», registro por operario
const fs=require('fs');const s=fs.readFileSync(process.argv[2],'utf8');
const fn=n=>{const i=s.indexOf('function '+n+'(');if(i<0)throw new Error('falta '+n);return s.slice(i,s.indexOf('\nfunction ',i+5));};
let ok=true;const A=(v,m)=>{if(!v){ok=false;console.log('✗',m);}};
A(/const PAR_BLOQ_MIN=\{corte:5,extrusion:10\}/.test(s),'corte frena desde 5 min');
// modal obligatorio sin «Cerrar»
global.document={_h:'',getElementById:()=>null,body:{insertAdjacentHTML:(p,h)=>{global.document._h=h;}}};global.escapeHtml=x=>String(x);global.setTimeout=()=>{};
eval(fn('_parBloqModal').replace(/^function (\w+)/,'global.$1=function $1'));
_parBloqModal('¿Por qué está parada?','<b>x</b>',true);A(!/Cerrar/.test(document._h)&&/No se cierra hasta elegir/.test(document._h),'obligatorio: sin botón cerrar');
_parBloqModal('t','<b>x</b>');A(/Cerrar/.test(document._h),'el freno de siempre (extrusión) mantiene cerrar');
A(/_parBloqModal\(b\[0\]\.sigue\?'¿Por qué está parada\?'/.test(fn('_pcorteParPintar')),'la pregunta aparece sola');
// registro por operario
global.CPZ={mot:[{area:'corte',maquina_id:1,desde:new Date(10*60000+30000).toISOString(),hasta:null,motivo:'Cambio de pedido o de medida',creado_el:new Date(14*60000).toISOString()}]};
global.CVV={maqs:[1]};global.OEE_MIN_PARADA=5;global.CVV_PAUSA_MIN=3;global._cvvMaqNom=m=>'CORTE-0'+m;global._cvvEmpNom=e=>'EMP'+e;
eval(['_cvvCorridas','_oeeCorteHueco','_parMotivoDe','_cvvRegistro'].map(fn).join('\n').replace(/^function (\w+)/gm,'global.$1=function $1'));
const T=(a,b,emp)=>({maquina:1,ti:a*60000,tf:b*60000,golpes:10,emp,oc:1});
const D={t0:0,cargas:[],tandas:[T(1,10,7),T(20,30,7),T(40,50,7),T(52,60,8)]};
const L=_cvvRegistro(D);const X=L.find(x=>x.emp===7);
A(X&&X.n===2&&X.sin===1&&Math.round(X.minSin)===10,'2 paradas de 7, una sin motivo (10 min)');
A(X&&Math.round(X.respMed)===4,'contestó a los 4 min');A(!L.find(x=>x.emp===8),'parada de 2 min no cuenta');
A(!/pcb-modal/.test(s)&&/function _pcBobinaIniciar\(\)\{\}/.test(s),'26a: sin ventana que trabe la tablet (la tarjeta ya avisa la pista sin escanear)');
A(/pcNumAbrir\(\)/.test(s)&&/_pcorteProcesarEscaneo\('BOB-'\+v\.padStart\(5,'0'\)\)/.test(s),'26a: número de bobina a mano');
A(/!document\.querySelector\('\.modal-overlay'\)/.test(fn('_pcorteParPintar')),'26a: la pregunta no tapa otra ventana');
console.log(ok?'OK corte_disciplina_19e':'FAIL corte_disciplina_19e');process.exit(ok?0:1);
