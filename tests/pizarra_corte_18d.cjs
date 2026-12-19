// 18d: pizarra hora a hora — real = golpes × pistas; objetivo = ritmo ref × pistas × minutos × 80 %, sólo con cortador
const fs=require('fs');const s=fs.readFileSync(process.argv[2],'utf8');
const fn=n=>{const i=s.indexOf('function '+n+'(');if(i<0)throw new Error('falta '+n);return s.slice(i,s.indexOf('\nfunction ',i+5));};
global.CPZ_OBJ=0.80;global.CVV={maqs:[1,2]};
eval(['_cvvTurnoIni','_cvvModa','_cpzRefDe','_cpzGrilla'].map(fn).join('\n').replace(/^function (\w+)/gm,'global.$1=function $1'));
const a=new Date(2026,11,18,14,0,0).getTime(),ahora=a+2.5*3600000;   // 16:30
global.CPZ={ref:{REF:{'1|10':30},refM:{2:40}}};
// 2 cortadores todo el turno
global._corteDotacion=(t0,t1)=>({n:new Uint8Array(Math.ceil((t1-t0)/60000)).fill(2)});
const T=(m,min,g,oc)=>({maquina:m,ti:a+min*60000,tf:a+min*60000+60000,golpes:g,oc,sin_hora:false});
const D={ahora,tandas:[T(1,10,1000,100),T(1,70,900,100),T(1,130,500,100)],cargas:[{maquina_id:1,t:a,orden_corte_id:100},{maquina_id:2,t:a,orden_corte_id:200}],
  ocsT:[{id:100,pistas:2},{id:200,pistas:4}],ocsR:[],ocs:{100:{id:100,producto_id:10},200:{id:200,producto_id:20}}};
const G=_cpzGrilla(D);let ok=true;const A=(v,m)=>{if(!v){ok=false;console.log('✗',m,JSON.stringify(G.H[0].celdas));}};
A(G.H.length===8&&G.a===a,'turno de 8 horas desde las 14');
A(G.H[0].celdas[0].real===2000,'real = golpes × pistas');
A(Math.round(G.H[0].celdas[0].obj)===Math.round(30*2*60*0.8),'objetivo = ref × pistas × 60 × 80 %');
A(G.H[0].celdas[1].obj!=null&&Math.round(G.H[0].celdas[1].obj)===Math.round(40*4*60*0.8),'la máquina 2 tiene cortador aunque no cortó: objetivo con el ritmo de la máquina');
A(G.H[2].cur&&Math.round(G.H[2].minDisp)===30,'hora en curso prorrateada');
A(G.H[3].fut,'horas futuras');
global._corteDotacion=(t0,t1)=>({n:new Uint8Array(Math.ceil((t1-t0)/60000)).fill(1)});
const G1=_cpzGrilla(D);A(G1.H[0].celdas[0].turno&&!G1.H[0].celdas[1].turno&&G1.H[0].celdas[1].obj==null,'con 1 cortador sólo se exige la máquina que cortó');
A(/try\{h\+=_cpzAlarmaHTML\(AND\);\}catch/.test(s)&&/try\{h\+=_cpzPizarraHTML\(D\)\+_cpzTendenciaHTML\(D\);\}catch/.test(s),'la pizarra nunca rompe Corte en vivo');
console.log(ok?'OK pizarra_corte_18d':'FAIL pizarra_corte_18d');process.exit(ok?0:1);
