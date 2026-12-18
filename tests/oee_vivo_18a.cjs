// 18a: OEE en vivo — mezcla incremental de tandas por id, motivos e impresora; el período termina en la hora de los datos
const fs=require('fs');const s=fs.readFileSync(process.argv[2],'utf8');
const fn=n=>{const i=s.indexOf('async function '+n+'(')>=0?s.indexOf('async function '+n+'('):s.indexOf('function '+n+'(');if(i<0)throw new Error('falta '+n);return s.slice(i,s.indexOf('\nfunction ',i+5)).split('\nasync function ')[0].split('\nif(typeof window')[0];};
global.localDate=()=>'2026-12-18';
let calls=[];
const RES={paradas_motivos:{data:[{id:9}]},impresion_bobinas:{data:[{id:1,estado:'anulada',inicio:'2026-12-18T10:00:00Z'},{id:5,estado:'ok',inicio:'2026-12-18T11:00:00Z'}]}};
const q=(tabla)=>{const o={t:tabla,f:[]};const ch=new Proxy(o,{get(t,k){if(k==='then')return RES[tabla]?(res=>res(RES[tabla])):undefined;if(k in t)return t[k];return (...a)=>{t.f.push([k,a]);return ch;};}});return ch;};
global.sb={from:t=>q(t)};
global._traerQ=async b=>{const x=b();calls.push(x.f);return {data:[{id:2,maquina:1,inicio:'2026-12-18T12:00:00Z',fin:'2026-12-18T12:05:00Z',golpes:50},{id:3,maquina:2,inicio:'2026-12-18T13:00:00Z',fin:'2026-12-18T13:10:00Z',golpes:80},{id:4,maquina:1,inicio:'2026-12-18T13:20:00Z',fin:'2026-12-18T13:21:00Z',sin_hora:true}]};};
global.OEE={cCargando:false,cVivo:false};global._oeeCorteCargar=async()=>{throw new Error('no debía recargar todo');};
eval('global._oeeCorteVivo='+fn('_oeeCorteVivo').replace(/^async function _oeeCorteVivo/,'async function'));
const t0=Date.parse('2026-12-04T03:00:00Z');
OEE.c={t:Date.now()-5*60000,full:Date.now()-5*60000,dia:'2026-12-18',t0,tMax:Date.parse('2026-12-18T12:00:00Z'),tandas:[{id:1,maquina:1,ti:Date.parse('2026-12-18T11:00:00Z'),tf:0,golpes:1},{id:2,maquina:1,ti:Date.parse('2026-12-18T12:00:00Z'),tf:0,golpes:10}],mot:[],imp:[{id:1,estado:'ok',inicio:'2026-12-18T10:00:00Z'}]};
let ok=true;const A=(v,m)=>{if(!v){ok=false;console.log('✗',m);}};
(async()=>{
  const r=await _oeeCorteVivo();
  A(r===true,'devuelve true');
  A(OEE.c.tandas.length===3,'agrega solo la nueva (y no la sin hora): '+OEE.c.tandas.length);
  A(OEE.c.tandas.find(t=>t.id===2).golpes===50,'la que ya estaba se reemplaza por id');
  A(OEE.c.tMax===Date.parse('2026-12-18T13:00:00Z'),'última tanda avanzada');
  A(Date.now()-OEE.c.t<2000&&!OEE.c.vivoErr,'hora de los datos = ahora');
  A(JSON.stringify(OEE.c.mot)==='[{"id":9}]','motivos releídos');
  A(OEE.c.imp.length===1&&OEE.c.imp[0].id===5,'impresora: anulada sale, nueva entra');
  const gte=calls[0].find(x=>x[0]==='gte');A(gte&&gte[1][1]===new Date(Date.parse('2026-12-18T12:00:00Z')-20*60000).toISOString(),'pide desde la última tanda − 20 min');
  // falla: conserva datos, marca error, no avanza la hora
  global._traerQ=async()=>({error:{message:'timeout'}});const tAntes=OEE.c.t;await _oeeCorteVivo();
  A(OEE.c.vivoErr==='timeout'&&OEE.c.t===tAntes&&OEE.c.tandas.length===3,'si falla conserva lo último y marca el error');
  // día nuevo o más de 30 min: recarga completa
  let full=0;global._oeeCorteCargar=async()=>{full++;};OEE.c.dia='2026-12-17';await _oeeCorteVivo();A(full===1,'cambio de día → recarga completa');
  A(/const ahora=Math\.min\(Date\.now\(\),D\.t\|\|Date\.now\(\)\);const dRef0=D\.t0;/.test(s),'el período de _oeeCorte termina en la hora de los datos');
  A(/setInterval\(_oeeVivoTick,60000\)/.test(s)&&/_oeeVivoChip\(\)\+\[7,14\]/.test(s),'reloj de 1 min e indicador en la barra');
  console.log(ok?'OK oee_vivo_18a':'FAIL oee_vivo_18a');process.exit(ok?0:1);
})();
