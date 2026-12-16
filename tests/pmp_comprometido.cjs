// 16b: plan de 8 semanas — propuestas fuera de los números de dirección, semana sin plan = no aplica, plan viejo, cortado = bobinas cargadas
const fs=require('fs');const s=fs.readFileSync(process.argv[2],'utf8');
const fn=n=>{const i=s.indexOf('function '+n+'(');if(i<0)throw n;return s.slice(i,s.indexOf('\nfunction ',i+5));};
eval(['_pmpAccProp','_pmpAccFirmes','_pmpPlanEdad','_pmpPlanVsReal'].map(fn).join('\n'));
let ok=true;const A=(c,m)=>{if(!c){ok=false;console.log('✗',m);}};
const acc=[{t:'paradas',est:'pend'},{t:'cortador'},{t:'hx_corte',est:'curso'},{t:'feriado',est:'hecha'},{t:'x',est:'pend',off:true},{t:'y',est:'cancel'}];
A(_pmpAccProp(acc).length===2,'propuestas: pend explícita y sin estado');
A(_pmpAccFirmes(acc).map(a=>a.t).join()==='hx_corte,feriado,y','firmes: en marcha, hecha (descartada no suma igual)');
A(_pmpPlanEdad({aprobado_el:new Date(Date.now()-30*86400000).toISOString()})===30,'edad del plan');
const X=_pmpPlanVsReal([{ini:'2026-11-09',cortado:0,ext:0},{ini:'2026-11-16',cortado:9500,ext:8000}],{'2026-11-09':{ent:0,cor:0,ext:0,venta:0},'2026-11-16':{ent:9400,cor:9500,ext:8000,venta:0}},'2026-12-16');
A(X.filas[0].noAplica&&X.nC===1&&X.nOk===1&&X.filas[0].pct==null,'semana sin plan no cuenta');
A(/const CB=D&&D\.corBob;/.test(s)&&/if\(CB&&a>=CB\.desde\)CB\.L\.forEach/.test(s),'cortado real = bobinas cargadas al corte');
A(/hoyPlan\[k0_\]\+=REAL\[k0_\]\.ent/.test(s),'semana en curso: el plan de hoy suma lo ya entregado');
A(/if\(_pp\.length\)\{_pp\.forEach\(a=>\{a\.est='curso';\}\)/.test(s),'aprobar compromete las propuestas');
console.log(ok?'OK pmp_comprometido':'FAIL pmp_comprometido');process.exit(ok?0:1);
