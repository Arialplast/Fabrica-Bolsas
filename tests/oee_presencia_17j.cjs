// 17j: presencia en la máquina separa «sin usar» en anotado sin cortar (nou) y sin nadie (nad); puestos y opciones del rol
const fs=require('fs');const s=fs.readFileSync(process.argv[2],'utf8');
const fn=n=>{const i=s.indexOf('function '+n+'(');if(i<0)throw new Error('falta '+n);return s.slice(i,s.indexOf('\nfunction ',i+5));};
global.OEEC_MAQS=[1,2];global.CP_MAX_H=12;global._oeeMotivoCorte=p=>p.mot?{motivo:p.mot}:null;
global.C={corte_presencia:[],corte_puestos:[],maq_corte:[{id:1,nombre:'CORTE-01'},{id:2,nombre:'CORTE-02'},{id:3,nombre:'CORTE-3',en_servicio:false}]};
global._lunesDeStr=f=>f;
eval(['_cgMot','_cgDiaEstados','_cpIntervalos','_cpPresDia','_cpPuesto','_cpPuestoMaqs','_cpMaqNom','_cpPuestoTxt','_cpOpciones'].map(fn).join('\n').replace(/^function (\w+)/gm,'global.$1=function $1'));
const t0=Date.UTC(2026,11,16,3);const T=mn=>t0+mn*60000;const iso=mn=>new Date(T(mn)).toISOString();
const n=new Uint8Array(1440);for(let i=360;i<1080;i++)n[i]=2;
C.corte_presencia=[{id:1,empleado_id:7,maquina_id:1,desde:iso(360),hasta:iso(1080)},{id:2,empleado_id:8,maquina_id:1,desde:iso(1100),hasta:iso(1140)}];
const R={t0,N:1440,nGrid:n,RUNS:{1:[{a:T(400),z:T(500)}],2:[]},PAR:[],MIC:[]};
const X=_cgDiaEstados(R,0);const c=(m,a,b)=>{const o={};for(let i=a;i<b;i++)o[X.ES[m][i]]=(o[X.ES[m][i]]||0)+1;return o;};
let ok=true;const A=(v,m)=>{if(!v){ok=false;console.log('✗',m,JSON.stringify(c(1,0,1440)),JSON.stringify(c(2,0,1440)));}};
A(!!X.P,'hay presencia ese día');
A(c(1,400,500).cut===100,'corta');
A(c(1,500,1080).nou===580,'anotado sin cortar = nou');
A(c(2,360,1080).nad===720,'rol con 2 cortadores y nadie anotado en la 2 = sin nadie');
A(c(1,1100,1140).nou===40,'anotado fuera del rol sin cortar sigue siendo nou');
A(c(1,1200,1440).off===240&&c(2,1080,1440).off===360,'sin rol ni presencia = off');
A(X.P.PE[7].m.size===720&&X.P.PE[8].m.size===40,'minutos anotados por persona');
// sin presencia: lo de antes
C.corte_presencia=[];const Y=_cgDiaEstados(R,0);A(!Y.P&&Y.ES[2][600]==='nou','sin presencia se comporta como 17i');
// presencia abierta: tope de 12 h
C.corte_presencia=[{id:3,empleado_id:7,maquina_id:2,desde:iso(0),hasta:null}];const I=_cpIntervalos(T(2000));A(I[0].z-I[0].a===12*3600000&&!I[0].abierta,'abierta se corta a 12 h');
// opciones y textos del puesto
A(JSON.stringify(_cpOpciones())===JSON.stringify(['m:1','m:2','m:1,2','empaque']),'opciones: máquinas en servicio, el par y empaque');
A(_cpPuestoTxt('m:1,2')==='CORTE-01 y CORTE-02'&&_cpPuestoTxt('empaque')==='Empaque','texto del puesto');
C.corte_puestos=[{semana:'2026-12-14',empleado_id:7,puesto:'m:2'}];A(_cpPuesto(7,'2026-12-14')==='m:2'&&_cpPuesto(8,'2026-12-14')===null,'puesto de la semana');
// motivo baño
A(/'Descanso o comida','Baño \/ necesidad personal'/.test(s),'motivo baño en OEE_MOTIVOS_C');
console.log(ok?'OK oee_presencia_17j':'FAIL oee_presencia_17j');process.exit(ok?0:1);
