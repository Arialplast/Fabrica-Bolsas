// 10i: ficha Producción y costos — semanas, pareto y prueba de antihumedad
const fs=require('fs');const src=fs.readFileSync(process.argv[2],'utf8');let n=0;const A=(c,t)=>{if(!c){console.error('✗ '+t);process.exit(1);}n++;};
const one=nm=>{const m=src.match(new RegExp('function '+nm+'\\(.*\\}'));if(!m)throw new Error('no '+nm);return m[0];};
const fn=nm=>{const m=src.match(new RegExp('function '+nm+'\\([^)]*\\)\\{[\\s\\S]*?\\n\\}'));if(!m)throw new Error('no '+nm);return m[0];};
globalThis.localDate=d=>{d=d||new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};
eval('globalThis.PF_NOEV=/Descanso|comida/i;'+[one('_pfLunes'),fn('_pfSemanas'),fn('_pfSinEncimar'),fn('_pfPareto'),fn('_pfPorExtrusora'),fn('_pfPorCortadora'),fn('_pfPrueba')].join('\n').replace(/function (\w+)\(/g,'globalThis.$1=function('));
A(_pfLunes('2026-12-10')==='2026-12-07'&&_pfLunes('2026-12-13')==='2026-12-07'&&_pfLunes('2026-12-14')==='2026-12-14','lunes de la semana');
const t=s=>new Date(s).getTime();
let S=_pfSemanas(['2026-11-30','2026-12-07'],[{f:'2026-12-01',kg:4000},{f:'2026-12-08',kg:5000}],[{f:'2026-12-02',kg:3000}],[{ini:t('2026-12-08T10:00:00'),fin:t('2026-12-08T13:00:00')}]);
A(S[0].corteKg===4000&&S[1].corteKg===5000&&S[0].extKg===3000&&Math.abs(S[1].corteH-3)<1e-9,'semanas: kilos de corte, de extrusión y horas del PLC2');
const P=[{area:'corte',motivo:'Cambio de pedido o de medida',minutos:600},{area:'corte',motivo:'Descanso o comida',minutos:1200},{area:'corte',motivo:'Cambio de pedido o de medida',minutos:300},{area:'extrusion',motivo:'Pinchadura de globo',minutos:120}];
const PC=_pfPareto(P,'corte',4);A(PC[0].causa==='Descanso o comida'&&!PC[0].evitable&&PC[1].evitable&&Math.abs(PC[1].hSem-3.75)<1e-9&&PC[1].veces===2,'pareto: horas por semana, veces, descanso no evitable');
const pr={ext:7,ctrl:3,desde:'2026-12-14',hasta:'2026-12-27'};
const B=[{extrusora_id:7,kg_reales:1200,fecha_produccion:'2026-12-15',fuera_de_rango:false},{extrusora_id:3,kg_reales:1300,fecha_produccion:'2026-12-15',fuera_de_rango:false},{extrusora_id:7,kg_reales:900,fecha_produccion:'2026-12-10'}];
const PP=[{area:'extrusion',maquina_id:7,motivo:'Pinchadura de globo',desde:'2026-12-15T10:00'},{area:'extrusion',maquina_id:3,motivo:'Pinchadura de globo',desde:'2026-12-16T10:00'}];
let R=_pfPrueba(pr,B,PP,'2026-12-20');A(R.a.kg===1200&&R.c.kg===1300&&R.est==='en curso'&&R.dias===7,'prueba: sólo kilos desde el inicio; en curso, día 7');
A(R.ver==='pasa','con pinchaduras parecidas (≤ +20 %) pasa');
R=_pfPrueba(pr,B,PP.concat([{area:'extrusion',maquina_id:7,motivo:'Pinchadura de globo',desde:'2026-12-17T10:00'}]),'2026-12-28');A(R.ver==='no pasa'&&R.est==='terminada','el doble de pinchaduras: no pasa');
A(_pfPrueba(pr,B,PP,'2026-12-10').est==='por empezar','antes del inicio: por empezar');
// 10j: paradas encimadas de la misma máquina no se cuentan dos veces
const E=[{area:'extrusion',maquina_id:1,motivo:'Falta de materia prima',desde:'2026-11-19T02:00:00',hasta:'2026-11-19T13:00:00',minutos:660},{area:'extrusion',maquina_id:1,motivo:'Falta de materia prima',desde:'2026-11-19T05:00:00',hasta:'2026-11-19T13:00:00',minutos:480},{area:'extrusion',maquina_id:1,motivo:'Falta de materia prima',desde:'2026-11-19T09:00:00',hasta:'2026-11-19T13:00:00',minutos:240},{area:'extrusion',maquina_id:3,motivo:'Falta de materia prima',desde:'2026-11-19T02:00:00',hasta:'2026-11-19T04:00:00',minutos:120}];
const PX=_pfPareto(E,'extrusion',1);A(Math.abs(PX[0].hSem-13)<1e-9,'encimadas: 11 h de EXT-01 + 2 h de EXT-03 = 13 h (no 25 h)');
// 10k: máquina por máquina
const PE2=_pfSinEncimar([{area:'extrusion',maquina_id:7,motivo:'Pinchadura de globo',desde:'2026-12-01T10:00:00',hasta:'2026-12-01T11:00:00'},{area:'extrusion',maquina_id:7,motivo:'Pinchadura de globo',desde:'2026-12-02T10:00:00',hasta:'2026-12-02T10:30:00'},{area:'extrusion',maquina_id:3,motivo:'Falta de materia prima',desde:'2026-12-01T10:00:00',hasta:'2026-12-01T14:00:00'},{area:'extrusion',maquina_id:3,motivo:null,desde:'2026-12-03T10:00:00',hasta:'2026-12-03T10:30:00'}]);
const EX=_pfPorExtrusora([{extrusora_id:7,kg_reales:2000,fecha_produccion:'2026-12-01'},{extrusora_id:7,kg_reales:2000,fecha_produccion:'2026-12-02'},{extrusora_id:3,kg_reales:3000,fecha_produccion:'2026-12-01'}],PE2,['7','3']);
A(EX[0].nPin===2&&Math.abs(EX[0].pin-1.5)<1e-9&&Math.abs(EX[0].pin1000-0.5)<1e-9&&EX[0].kgDia===2000,'extrusora: pinchaduras (veces, horas, cada 1.000 kg) y kg por día');
A(Math.abs(EX[1].mp-4)<1e-9&&Math.abs(EX[1].sin-0.5)<1e-9&&Math.abs(EX[1].tot-4.5)<1e-9,'extrusora: falta de MP, sin motivo y total');
const KC=_pfPorCortadora([{maquina:1,ini:0,fin:8*3600000}],[{area:'corte',maquina_id:1,motivo:'Cambio de pedido o de medida',minutos:120},{area:'corte',maquina_id:1,motivo:'Descanso o comida',minutos:60}],['1'],2);
A(Math.abs(KC[0].hSem-4)<1e-9&&Math.abs(KC[0].parSem-1)<1e-9&&KC[0].top[0][0]==='Cambio de pedido o de medida','cortadora: horas cortando y paradas evitables por semana');
console.log(n+' ok · 0 fallas');
