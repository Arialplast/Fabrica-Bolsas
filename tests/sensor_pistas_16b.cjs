const fs=require('fs');const src=fs.readFileSync(process.argv[2],'utf8');
let ok=0,bad=0;const t=(c,m)=>{if(c)ok++;else{bad++;console.log('FAIL',m);}};
global._cvvMaqNom=m=>'CORTE-0'+m;
const i=src.indexOf('function _cvvAplicarSensor');eval(src.slice(i,src.indexOf('// Control por OC (todo el historial',i)));
// OC-1053278 (16/12 14:58): 12 bobinas en C2, 4 pistas, 8 terminadas + 4 montadas
const S=[];let id=1;
[[3,'ok',2632,2588],[4,'ok',2633,2605],[1,'ok',3100,3138],[2,'ok',2501,2759],[2,'ok',2650,2672],[4,'ok',2400,2552],[3,'ok',3000,3022],[1,'ok',2600,2619],
 [4,'en_curso',2463,2684],[2,'en_curso',2000,2586],[1,'en_curso',1500,2500],[3,'en_curso',1779,2697]].forEach(([p,e,b,x])=>S.push({ocb_id:id++,orden_corte_id:1310,maquina:2,pista:p,estado:e,bolsas_sensor:b,bolsas_esperadas:x}));
const o={id:1310,cargas:new Array(12).fill({}),golpes:6956,decl:null,scrapB:0,parciales:[],pistas:null,pConf:'dudoso'};
_cvvAplicarSensor(o,S);
t(o.pistas===4&&o.base==='sensor'&&o.pConf==='ok','4 pistas medidas (antes «?»)');
t(o.cortadas===S.reduce((a,r)=>a+r.bolsas_sensor,0),'cortadas = suma del sensor');
const eF=2588+2605+3138+2759+2672+2552+3022+2619,sF=2632+2633+3100+2501+2650+2400+3000+2600;
t(o.pstEsp===eF+2463+2000+1500+1779,'tenía que hacer = terminadas + lo cortado de las montadas');
t(Math.abs(o.pstDev-(sF/eF-1))<1e-9&&o.pstMontadas===4,'desvío sólo con las terminadas');
// sin sensor en una bobina → no toca
const o2={id:1310,cargas:new Array(12).fill({}),pistas:2,pConf:'ok'};const S2=S.map(r=>Object.assign({},r));S2[0].estado='sin_sensor';
_cvvAplicarSensor(o2,S2);t(o2.base!=='sensor'&&o2.pistas===2,'sin sensor: queda la deducción');
const o3={id:1310,cargas:new Array(13).fill({}),pistas:2};_cvvAplicarSensor(o3,S);t(o3.base!=='sensor','bobina sin fila de sensor: no toca');
// cerrada: OC-1053276 Vega
const S4=[[3,621,628],[3,906,909],[3,850,854],[3,837,855],[4,611,594],[4,830,827],[4,850,868],[4,837,849]].map(([p,b,x],k)=>({orden_corte_id:1308,maquina:1,pista:p,estado:'ok',bolsas_sensor:b,bolsas_esperadas:x}));
const o4={id:1308,cargas:new Array(8).fill({}),golpes:3218,decl:6170,scrapB:121,parciales:[]};
_cvvAplicarSensor(o4,S4);
t(o4.pistas===2&&o4.cortadas===6342&&o4.faltan===51&&o4.sem==='ok','Vega cerrada: 2 pistas, 6.342 cortadas, faltan 51 ✓');
// dos máquinas con distinta cantidad de pistas
const S5=[{orden_corte_id:9,maquina:1,pista:3,estado:'ok',bolsas_sensor:100,bolsas_esperadas:100},{orden_corte_id:9,maquina:1,pista:4,estado:'ok',bolsas_sensor:100,bolsas_esperadas:100},
 {orden_corte_id:9,maquina:2,pista:1,estado:'ok',bolsas_sensor:100,bolsas_esperadas:100},{orden_corte_id:9,maquina:2,pista:2,estado:'ok',bolsas_sensor:100,bolsas_esperadas:100},{orden_corte_id:9,maquina:2,pista:3,estado:'ok',bolsas_sensor:100,bolsas_esperadas:100},{orden_corte_id:9,maquina:2,pista:4,estado:'ok',bolsas_sensor:100,bolsas_esperadas:100}];
const o5={id:9,cargas:new Array(6).fill({})};_cvvAplicarSensor(o5,S5);
t(o5.pistas===4&&/2 en CORTE-01 y 4 en CORTE-02/.test(o5.pistasTxt),'pistas por máquina');
// panel: alarma BOBINA_PASADA
const j0=src.indexOf('function _snsMs');eval(src.slice(j0,src.indexOf('function _snsFresco',j0)));
const j=src.indexOf('function _snsAlKey');eval(src.slice(j,src.indexOf('async function _snsCargarEstado',j)));
const k=src.indexOf('function _snsPasadaTxt');eval(src.slice(k,src.indexOf('function _snsAck',k)));
global.SNS={VIEJO_S:120};global.PST={UMB:0.03};
const al=[{maquina:2,pista:4,tipo:'BOBINA_PASADA',severidad:'alta',desde:'2026-12-16T10:17:41Z',activa:true,detalle:'Bobina de la pista 4: 3130 bolsas medidas contra 2981 esperadas por sus metros (105 %)'},
  {maquina:2,pista:1,tipo:'PISTA_NO_ALIMENTA',severidad:'media',desde:'2026-12-16T11:43:00Z',activa:true}];
const ahora=new Date('2026-12-16T12:16:00Z').getTime();
const est=(e4)=>[{maquina:2,pista:4,estado:e4,actualizado_en:'2026-12-16T12:15:55Z'},{maquina:2,pista:1,estado:'Q',actualizado_en:'2026-12-16T12:15:55Z'}];
const a=_snsAlarmaMaq(al,2,[],{},est('C'),ahora);
t(a&&a.tipo==='BOBINA_PASADA','pista 4 cortando: la pasada (alta) va antes que «no alimenta»');
t(_snsAlarmaMaq(al,2,[],{},est('Q'),ahora).tipo==='PISTA_NO_ALIMENTA','pista quieta: la pasada no suena (movimiento suelto, C2 p1 09:22)');
t(_snsAlarmaMaq(al,2,[],{}).tipo==='PISTA_NO_ALIMENTA','sin estado vivo: no suena');
t(_snsPasadaTxt(a)==='La bobina escaneada traía 2.981 bolsas y ya van 3.130.','texto con números');
t(/PISTA '\+a\.pista\+' CORTÓ MÁS QUE SU BOBINA/.test(src)&&/ES LA MISMA BOBINA/.test(src),'cartel en el panel');
t(/v_corte_bobina_sensor'\)\.select\('ocb_id,orden_corte_id,maquina,pista,bolsas_sensor,bolsas_esperadas,estado'\)\.in\('orden_corte_id',ocIds\)/.test(src),'Corte en vivo trae el sensor por OC');
console.log(ok+' ok, '+bad+' fallas');process.exit(bad?1:0);
