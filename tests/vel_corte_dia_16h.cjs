const fs=require('fs');const src=fs.readFileSync(process.argv[2],'utf8');
let ok=0,bad=0;const t=(c,m)=>{if(c)ok++;else{bad++;console.log('FAIL',m);}};
global.escapeHtml=x=>String(x);global._velF=(v,d)=>v==null||isNaN(v)?'—':Number(v).toFixed(d||0);global._dkFecha=d=>d;
global.C={maq_corte:[{id:1,nombre:'CORTE-01'},{id:2,nombre:'CORTE-02'}]};global.VEL={corteVer:'kg'};
const i=src.indexOf('function _velPistasMaq');eval(src.slice(i,src.indexOf('function _velCorte(D,corteMaq)',src.indexOf('function _velCorteDias'))).replace(/^function (\w+)/gm,'global.$1=function $1'));
eval('global._velCorte='+src.slice(src.indexOf('function _velCorte(D,corteMaq)'),src.indexOf('\n}\n',src.indexOf('function _velCorte(D,corteMaq)'))+2));
const P=[{maquina:1,dia:'2026-12-15',minutos:420,golpes:12000,bolsas:24643,g1:0,g2:0,g3:12000,g4:12000,kg:'844.82'},
 {maquina:2,dia:'2026-12-15',minutos:480,golpes:16000,bolsas:64990,g1:16000,g2:16000,g3:16000,g4:16000,kg:'393.7'},
 {maquina:1,dia:'2026-12-16',minutos:300,golpes:9000,bolsas:47610,g1:0,g2:0,g3:9000,g4:9000,kg:'664.03'}];
const T={'1|2026-12-15':16,'2|2026-12-15':8,'1|2026-12-16':10,'2|2026-12-16':0};
const F=_velCorteDias(P,T);
t(F.ms.join()==='1,2'&&F.filas.length===2,'máquinas y días');
t(Math.abs(F.filas[0].por[1].uso-7/16)<1e-9&&F.filas[0].por[2].uso===1,'uso por cortadora = h cortando ÷ h de turno');
t(F.filas[1].por[2].uso===null&&F.filas[1].por[2].kg===null,'día sin corte ni turno: sin uso');
t(Math.abs(F.filas[0].kg-1238.52)<1e-6&&F.filas[0].b===89633,'total del día');
t(Math.abs(F.tot.uso-(7+8+5)/(16+8+10))<1e-9,'uso total = Σ h cortando ÷ Σ h de turno');
t(_velCorteDias(P,null).tot.uso===null,'sin plan: uso «—»');
const h=_velCorte({corte:{pistas:P,dias:[],vacias:[],turnos:T}},[]);
t(/Corte · producción por día/.test(h)&&/Total cortadoras/.test(h)&&/<svg/.test(h)&&/g\/bolsa/.test(h),'arma la pantalla');
VEL.corteVer='bolsas';const h2=_velCorte({corte:{pistas:P,dias:[],vacias:[],turnos:T}},[]);t(/89633 <span class="vel-u">bolsas/.test(h2)||/bolsas<\/span>/.test(h2),'modo bolsas');
console.log(ok+' ok, '+bad+' fallas');process.exit(bad?1:0);
