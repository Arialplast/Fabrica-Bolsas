const fs=require('fs');const src=fs.readFileSync(process.argv[2],'utf8');
let ok=0,bad=0;const t=(c,m)=>{if(c)ok++;else{bad++;console.log('FAIL',m);}};const cerca=(a,b)=>Math.abs(a-b)<1e-6;
global.escapeHtml=x=>String(x);global._velF=(v,d)=>v==null||isNaN(v)?'—':Number(v).toFixed(d||0);global._dkFecha=d=>d;
global.localDate=d=>{d=d||new Date();return new Date(d.getTime()-3*3600000).toISOString().slice(0,10);};
global.C={maq_corte:[{id:1,nombre:'CORTE-01'},{id:2,nombre:'CORTE-02'}]};global.VEL={corteVer:'kg'};
const i=src.indexOf('function _velPistasMaq');eval(src.slice(i,src.indexOf('function _velCorte(D,corteMaq)',src.indexOf('function _velCorteDias'))).replace(/^function (\w+)/gm,'global.$1=function $1'));
eval('global._velCorte='+src.slice(src.indexOf('function _velCorte(D,corteMaq)'),src.indexOf('\n}\n',src.indexOf('function _velCorte(D,corteMaq)'))+2));
const P=[{maquina:1,dia:'2026-12-15',minutos:420,golpes:12000,bolsas:24643,kg:'844.82'},{maquina:2,dia:'2026-12-15',minutos:480,golpes:16000,bolsas:64990,kg:'393.7'},
 {maquina:1,dia:'2026-12-16',minutos:300,golpes:9000,bolsas:47610,kg:'664.03'}];
const F=_velCorteDias(P,new Date('2026-12-17T12:00:00-03:00').getTime());
t(F.ms.join()==='1,2'&&F.filas.length===2,'máquinas y días');
t(cerca(F.filas[0].por[1].uso,7/24)&&cerca(F.filas[0].por[2].uso,8/24),'uso de las 24 h por cortadora');
t(cerca(F.filas[0].uso,15/48),'uso del día = Σ horas ÷ (24 × cortadoras)');
const Fh=_velCorteDias([{maquina:1,dia:'2026-12-17',minutos:300,bolsas:1,kg:'1'}],new Date('2026-12-17T10:00:00-03:00').getTime());
t(cerca(Fh.filas[0].uso,5/10),'hoy: contra las horas transcurridas');
// OEE por día
const od=_velOeeDias([{fs:'2026-12-16',disp:1440,cut:1080,g:30000,gRef:36000},{fs:'2026-12-15',disp:0,cut:0}],[{estado:'Completada',fecha_completada:'2026-12-16T18:00:00Z',unidades_reales:10000,peso_por_bolsa:0,productos:{peso_por_bolsa:0.01},peso_scrap_kg:2}]);
t(od.length===1&&cerca(od[0].A,0.75)&&cerca(od[0].P,30000/36000)&&cerca(od[0].Q,100/102)&&cerca(od[0].oee,0.75*30000/36000*100/102),'OEE del día = A × P × Q');
t(cerca(od[0].planH,24)&&cerca(od[0].cutH,18),'horas del turno y cortando');
global._corteGestion=(R,o)=>'[GESTION '+(R?R.oee:'-')+(o&&o.link?' link':'')+']';
const h=_velCorte({corte:{pistas:P,dias:[],vacias:[],oeeR:{oee:.62,N:7*1440},oee:{A:.7,P:.9,Q:.98,oee:.62,dias:7,porDia:od}}},[]);
t(/Corte · producción por día/.test(h)&&/Uso de las 24 h/.test(h)&&/Corte · gestión por día/.test(h)&&h.includes('[GESTION 0.62 link]'),'dos bloques: producción (24 h) y el tablero de gestión (mismo que 📊 OEE)');
t((h.match(/class="card dk-card vel-c"/g)||[]).length===3,'tres tarjetas bien cerradas');
console.log(ok+' ok, '+bad+' fallas');process.exit(bad?1:0);
