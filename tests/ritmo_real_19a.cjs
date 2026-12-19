// 19a: ritmo real de corte (una sola cuenta para fecha prometida, Gantt y capacidad)
const fs=require('fs');const s=fs.readFileSync(process.argv[2],'utf8');
const fn=n=>{const i=s.indexOf('function '+n+'(');if(i<0)throw new Error('falta '+n);return s.slice(i,s.indexOf('\nfunction ',i+5));};
global.window={};global.C={maq_corte:[{id:1,bolsas_por_hora:4000},{id:2,bolsas_por_hora:5000}]};
global._bphTab={bpm:{'1|10':50,'p10':50,'p20':80,'m2':110},A:{1:.7,2:.8}};
eval(['_bphTabla','_bphCorte','_bphOC'].map(fn).join('\n').replace(/^function (\w+)/gm,'global.$1=function $1').replace('let _bphTab',''));
global._bphTabla=()=>global._bphTab;
let ok=true;const A=(v,m)=>{if(!v){ok=false;console.log('✗',m);}};const near=(a,b)=>Math.abs(a-b)<1e-6;
A(near(_bphCorte({producto_id:10},1),50*60*.7),'producto en esa máquina × disponibilidad');
A(near(_bphCorte({producto_id:20},1),80*60*.7),'producto medido en otra máquina');
A(near(_bphCorte({producto_id:99},2),110*60*.8),'producto sin historia: la máquina');
A(_bphCorte({producto_id:99},1)===4000,'sin nada: la ficha');
window._bphModo='nominal';A(_bphCorte({producto_id:10},1)===4000,'modo nominal (para comparar)');window._bphModo=null;
A(near(_bphOC({producto_id:10,orden_corte_maquinas:[{maquina_id:1},{maquina_id:2}]}),50*60*.7+50*60*.8),'OC con dos máquinas suma');
A((s.match(/const capT=_bphOC\(o\)/g)||[]).length===3&&/bph:_bphCorte\(o,om\.maquina_id\)/.test(s),'el programa de corte usa el ritmo real');
A(/hm\/60\*\(_bphTabla\(\)\?1:FAC\.cor\)/.test(s),'capacidad: no descuenta el rendimiento dos veces');
console.log(ok?'OK ritmo_real_19a':'FAIL ritmo_real_19a');process.exit(ok?0:1);
