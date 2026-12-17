const fs=require('fs');const src=fs.readFileSync(process.argv[2],'utf8');
let ok=0,bad=0;const t=(c,m)=>{if(c)ok++;else{bad++;console.log('FAIL',m);}};const cerca=(a,b,e)=>Math.abs(a-b)<(e||0.02);
const i=src.indexOf('function _ivUnion');eval(src.slice(i,src.indexOf('// Plan puro de cada cortadora',i)).replace(/^function (\w+)/gm,'global.$1=function $1'));
const T=hm=>new Date('2026-12-16T'+hm+':00-03:00').getTime();
const mf=[29,49,60,37,60,50,40,47,33,48,48,37];const horas=mf.map((m,k)=>({hora:T(String(6+k).padStart(2,'0')+':00'),minutos_film:m}));
const par=[['06:45','06:53','Cambio de bobina'],['08:58','09:05','Cambio de pedido o de medida'],['14:23','14:47','Otro problema mecánico']].map(([a,b,m])=>({desde:T(a),hasta:T(b),motivo:m}));
// C2 16/12: plan 6–18, Acevedo fichó 06:18–18:04
const u=_velUsoDia([[T('06:00'),T('18:00')]],[[T('06:18'),T('18:04')]],horas,par);
t(cerca(u.plan,12)&&cerca(u.pres,11.7)&&cerca(u.cort,538/60),'plan 12 h · presente 11,7 h · cortando 8,97 h');
t(cerca(u.sinOp,0.3),'llegó 06:18: 0,3 h sin operario');
t(cerca(u.parH,0.65,0.03)&&cerca(u.par['Otro problema mecánico'],0.4),'paradas anotadas por motivo');
t(cerca(u.sinExpl,11.7-538/60-0.65,0.03),'sin explicar = presente − cortando − paradas');
t(cerca(u.uso,538/60/12,0.002)&&cerca(u.usoOp,538/60/11.7,0.003),'uso del turno 74,7 % · con operario 76,6 %');
t(cerca(u.sinOp+u.parH+u.sinExpl+u.cort,u.plan),'las pérdidas suman el turno');
// fichó 1 h y cortó 1 h dentro de un turno de 12 h → uso 8 %, no 100 %
const u2=_velUsoDia([[T('06:00'),T('18:00')]],[[T('10:00'),T('11:00')]],[{hora:T('10:00'),minutos_film:60}],[]);
t(cerca(u2.uso,1/12,0.001)&&cerca(u2.usoOp,1)&&cerca(u2.sinOp,11),'1 h fichada y cortada en turno de 12 h: uso 8 %, sin operario 11 h');
// cortó fuera del turno (noche): no sube el uso
const u3=_velUsoDia([[T('06:00'),T('18:00')]],[],[{hora:T('02:00'),minutos_film:50},{hora:T('08:00'),minutos_film:30}],[]);
t(cerca(u3.fuera,50/60)&&cerca(u3.cort,0.5)&&cerca(u3.pres,0.5),'lo de la noche va aparte; sin fichaje, presente al menos lo cortado');
// sin turno planeado
t(_velUsoDia([],[],[{hora:T('08:00'),minutos_film:30}],[]).uso===null,'sin turno: uso «—»');
console.log(ok+' ok, '+bad+' fallas');process.exit(bad?1:0);
