// 17i: análisis de un día — estados por minuto y máquina
const fs=require('fs');const s=fs.readFileSync(process.argv[2],'utf8');
const fn=n=>{const i=s.indexOf('function '+n+'(');return s.slice(i,s.indexOf('\nfunction ',i+5));};
global.OEEC_MAQS=[1,2];global._oeeMotivoCorte=p=>p.mot?{motivo:p.mot}:null;
eval(fn('_cgMot')+'\n'+fn('_cgDiaEstados'));
const t0=Date.UTC(2026,11,16,3);const T=mn=>t0+mn*60000;const n=new Uint8Array(1440);for(let i=360;i<1080;i++)n[i]=2;for(let i=1080;i<1200;i++)n[i]=1;
const R={t0,N:1440,nGrid:n,RUNS:{1:[{a:T(0),z:T(60)},{a:T(400),z:T(500)}],2:[{a:T(400),z:T(450)}]},
  PAR:[{ext:1,desde:new Date(T(500)).toISOString(),hasta:new Date(T(520)).toISOString(),scans:2},{ext:2,desde:new Date(T(450)).toISOString(),hasta:new Date(T(470)).toISOString(),scans:0,mot:'Limpieza'}],
  MIC:[{m:1,a:T(520),z:T(523)}]};
const X=_cgDiaEstados(R,0);const c=(m,a,b)=>{const o={};for(let i=a;i<b;i++)o[X.ES[m][i]]=(o[X.ES[m][i]]||0)+1;return o;};
let ok=true;const A=(v,m)=>{if(!v){ok=false;console.log('✗',m,JSON.stringify(c(1,0,1440)),JSON.stringify(c(2,0,1440)));}};
A(c(1,0,60).cutF===60,'cortó sin cortador en el rol = fuera del rol');
A(c(1,400,500).cut===100&&c(1,500,520).bob===20&&c(1,520,523).mic===3,'corta, cambio de bobina detectado, microparada');
A(c(2,450,470).mot===20,'parada con motivo');
A(c(1,600,1080).nou===480&&c(2,600,1080).nou===480,'dos cortadores en el rol y nadie corta: las dos máquinas sin usar');
A(c(1,1080,1200).nou===120&&c(2,1080,1200).off===120,'un cortador: una sola máquina cuenta como sin usar');
A(c(1,1200,1440).off===240,'sin cortador en el rol');
console.log(ok?'OK oee_dia_17i':'FAIL oee_dia_17i');process.exit(ok?0:1);
