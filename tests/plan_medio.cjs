// 13g: balance puro del plan de mediano plazo
const fs=require('fs');const src=fs.readFileSync(process.argv[2],'utf8');
// 23f: _pmpEfectos consulta el estado de cada acción
{const i=src.indexOf('const PMP_EST=');(0,eval)(src.slice(i,src.indexOf('// Pura: acciones → efecto por semana',i)).replace(/^const /gm,'var '));}
const m=src.match(/function _pmpBalance\(S,wip0\)\{[\s\S]*?\n\}/);if(!m){console.error('no _pmpBalance');process.exit(1);}
const _pmpBalance=eval('('+m[0]+')');let ok=0;const A=(c,t)=>{if(!c){console.error('✗ '+t);process.exit(1);}ok++;};
const near=(a,b)=>Math.abs(a-b)<1e-6;
let B=_pmpBalance([{firme:100,pron:0,capE:200,capC:200},{firme:50,pron:50,capE:200,capC:200}],0);
A(near(B[0].cortado,100)&&near(B[0].bkl,0)&&B[0].cuello===null,'holgado: entrega todo');
A(near(B[1].dem,100)&&near(B[1].arr,0),'demanda = firme + pronóstico');
B=_pmpBalance([{firme:300,pron:0,capE:500,capC:200},{firme:0,pron:100,capE:500,capC:200}],0);
A(near(B[0].cortado,200)&&near(B[0].bkl,100)&&B[0].cuello==='corte','cuello corte y arrastre');
A(near(B[1].arr,100)&&near(B[1].aCortar,200)&&near(B[1].bkl,0),'el arrastre pasa a la semana siguiente');
A(near(B[0].wip,100),'lo extruido sin cortar queda como bobinas');
A(near(B[1].ext,100),'la semana siguiente extruye sólo lo que falta');
B=_pmpBalance([{firme:300,pron:0,capE:100,capC:500}],0);
A(near(B[0].cortado,100)&&B[0].cuello==='extrusion'&&near(B[0].bkl,200),'cuello extrusión');
B=_pmpBalance([{firme:300,pron:0,capE:100,capC:500}],150);
A(near(B[0].cortado,250)&&near(B[0].bkl,50),'el stock de bobinas se usa primero');
B=_pmpBalance([{firme:300,pron:0,capE:100,capC:100}],0);A(B[0].cuello==='ambos','los dos al tope = ambos');
A(near(B[0].cargaC,3),'carga del corte = a cortar / capacidad');
A(/id="page-plan-medio"/.test(src)&&/if\(name==='plan-medio'\)renderPlanMedio\(\)/.test(src)&&/goAdmin\('plan-medio'\)/.test(src),'página, dispatch y nav');
A(/#page-adherencia,#page-plan-medio\{/.test(src)||/#page-adherencia,#page-plan-medio /.test(src)||/#page-plan-medio/.test(src),'tema claro');
console.log('✓ plan_medio '+ok+' ok');
// 14a: cascada y metas
{const g=n=>{const m=src.match(new RegExp('function '+n+'\\([^)]*\\)\\{[\\s\\S]*?\\n\\}'));if(!m){console.error('no '+n);process.exit(1);}return eval('('+m[0]+')');};
 const casc=g('_pmpCascada'),meta=g('_pmpMetaMes');let n=0;const A=(c,t)=>{if(!c){console.error('✗ '+t);process.exit(1);}n++;};const near=(a,b)=>Math.abs(a-b)<1e-6;
 const c=casc({nTot:3,nAct:2,nom:100,rit:60,hBase:200,hFer:20,hParo:10,hDisp:150,hGente:20,hImp:5,A:0.8,P:0.9});
 A(near(c.inst,50400),'instalada = máquinas × 168 × ficha');
 A(near(c.F.reduce((s,f)=>f.k==='dem'?s:s+f.kg,0),c.dem),'la cascada cierra: instalada − pérdidas = demostrada');
 A(near(c.F.find(f=>f.k==='fer').kg,-2000)&&near(c.F.find(f=>f.k==='imp').kg,-500)&&near(c.F.find(f=>f.k==='gente').kg,-1500),'feriados, impresora y sin cortador');
 A(c.F.find(f=>f.k==='par')&&c.F.find(f=>f.k==='rit'),'con OEE separa paradas de ritmo');
 A(!casc({nTot:1,nAct:1,nom:100,rit:60,hBase:100,hFer:0,hParo:0,hDisp:100}).F.find(f=>f.k==='rit'),'sin OEE van juntos');
 A(near(casc({nTot:1,nAct:1,nom:50,rit:60,hBase:100,hFer:0,hParo:0,hDisp:100}).nom,60),'ficha por debajo de lo demostrado: manda lo demostrado');
 let m=meta({kg:30000,venta:90e6,margen:30e6,gastos:20e6,resultado:10e6},{kg:10000,venta:30e6,margen:10e6},15000,3000,1000);
 A(near(m.llegaKg,25000)&&!m.ok&&near(m.gap,5000),'no alcanza: faltan 5 t');
 A(near(m.filas.find(f=>f.k==='venta').llega,75e6)&&near(m.filas.find(f=>f.k==='resultado').llega,5e6),'cierre en $ de venta y resultado');
 A(near(m.filas.find(f=>f.k==='margen').kgNec,30000),'kilos que pide la meta de margen');
 m=meta({kg:20000},{kg:10000,venta:0,margen:0},15000,3000,1000);A(m.ok&&m.gap===0,'alcanzable');
 m=meta({resultado:5e6},{kg:0,venta:0,margen:0},1000,3000,1000);A(m.filas.length===0,'resultado sin meta de gastos no se traduce');
 console.log('✓ plan_medio 14a '+n+' ok');}
// 14c: plan aprobado contra lo real
{const m=src.match(/function _pmpPlanVsReal\(sem,real,hoyS\)\{[\s\S]*?\n\}/);if(!m){console.error('no _pmpPlanVsReal');process.exit(1);}const f=eval('('+m[0]+')');let n=0;const A=(c,t)=>{if(!c){console.error('✗ '+t);process.exit(1);}n++;};
 const sem=[{ini:'2026-11-02',cortado:8000,ext:8000,venta:24e6},{ini:'2026-11-09',cortado:8000,ext:8000,venta:24e6},{ini:'2026-11-16',cortado:8000,ext:8000,venta:24e6},{ini:'2026-11-23',cortado:8000,ext:8000,venta:24e6},{ini:'2026-11-30',cortado:8000,ext:8000,venta:24e6},{ini:'2026-12-07',cortado:8000,ext:8000,venta:24e6}];
 const X=f(sem,{'2026-11-02':{ent:8100,cor:8000,ext:8000,venta:24e6},'2026-11-09':{ent:6000,cor:6100,ext:7900,venta:18e6},'2026-11-16':{ent:6000,cor:7900,ext:8000,venta:18e6},'2026-11-23':{ent:5000,cor:5000,ext:4000,venta:1},'2026-11-30':{ent:1000,cor:0,ext:0,venta:0}},'2026-12-02');
 A(X.filas[0].est==='cerrada'&&X.filas[0].causa===null,'semana cumplida');
 A(X.filas[1].causa==='corte','faltó corte');A(X.filas[2].causa==='entrega','se cortó pero no se entregó');A(X.filas[3].causa==='extrusion','faltó extrusión');
 A(X.filas[4].est==='curso'&&X.filas[4].causa===null&&X.filas[5].est==='futura'&&X.filas[5].pct===null,'en curso y futura no se juzgan');
 A(X.nC===4&&X.nOk===1&&X.pAc===32000&&X.rAc===25100,'acumulado sólo de semanas cerradas');
 A(/from\('planes_medio_plazo'\)\.insert/.test(src)&&!/from\('planes_medio_plazo'\)\.(update|delete|upsert)/.test(src),'planes aprobados: solo alta');
 console.log('✓ plan_medio 14c '+n+' ok');}
// 14d: acciones → efecto por semana
{const m=src.match(/function _pmpEfectos\(acc,N,ctx\)\{[\s\S]*?\n\}/);if(!m){console.error('no _pmpEfectos');process.exit(1);}const f=eval('('+m[0]+')');let n=0;const A=(c,t)=>{if(!c){console.error('✗ '+t);process.exit(1);}n++;};const near=(a,b)=>Math.abs(a-b)<1e-6;
 const ctx={fers:[{f:'2026-11-20',w:1,hC:30,hE:72}],M:2,hSemC:60,AC:0.7,PE:0.9,ociosas:{4:{kgSem:1400}}};
 let E=f([{t:'cortador',v:45,desde:1,hasta:3,costo:1000}],8,ctx);A(E[0].dHC===0&&E[1].dHC===45&&E[3].dHC===45&&E[4].dHC===0&&E[2].costo===45000,'cortador: sólo entre desde y hasta, con su costo');
 E=f([{t:'cortador',v:45,desde:0,hasta:7,off:true}],8,ctx);A(E[2].dHC===0,'acción apagada no cuenta');
 E=f([{t:'sab_corte',v:6,n:2,desde:2,hasta:2,costo:2000}],8,ctx);A(E[2].dHC===12&&E[2].costo===24000,'sábado = horas × cortadores');
 E=f([{t:'feriado',f:'2026-11-20',sec:'ambos',costo:100}],8,ctx);A(E[1].dHC===30&&E[1].dHE===72&&E[1].costo===10200&&E[2].dHC===0,'feriado: sólo esa semana, los dos sectores');
 E=f([{t:'feriado',f:'2026-11-20',sec:'corte',costo:0}],8,ctx);A(E[1].dHC===30&&E[1].dHE===0,'feriado sólo corte');
 E=f([{t:'ext_maq',ext:4,desde:0,hasta:7,costo:500}],8,ctx);A(E[5].dKgE===1400&&E[5].costo===500,'otra extrusora: kilos por semana y costo semanal');
 E=f([{t:'paradas',v:84,desde:0,hasta:7}],8,ctx);A(near(E[0].multC,1.2),'bajar paradas multiplica el ritmo de corte');
 E=f([{t:'paradas',v:60,desde:0,hasta:7}],8,ctx);A(E[0].multC===1,'un objetivo peor que el actual no empeora');
 E=f([{t:'ritmo',v:99,desde:0,hasta:7}],8,ctx);A(near(E[0].multE,1.1),'ritmo de extrusión');
 E=f([{t:'demanda',v:10,desde:0,hasta:7},{t:'pedido',v:2000,desde:3,hasta:3}],8,ctx);A(E[0].demPct===10&&E[3].demKg===2000&&E[4].demKg===0,'demanda % y pedido puntual');
 E=f([{t:'cortador',v:10,desde:0,hasta:7},{t:'cort_maq',desde:0,hasta:7}],8,ctx);A(E[0].dHC===70,'las acciones se suman');
 A(!/PMP\.L\b/.test(src)&&/_pmpAccionCard\(R\)/.test(src),'las palancas sueltas ya no existen');
 console.log('✓ plan_medio 14d '+n+' ok');}
// 14e: mezcla de productos
{let n=0;const A=(c,t)=>{if(!c){console.error('✗ '+t);process.exit(1);}n++;};
 A(/return \{(REF:ref,)?gpmP,gpmAll,impMin/.test(src),'OEE de corte expone bolsas por minuto por producto');
 A(/const hpkDe=pk=>\{if\(pk==='granel'\)return 0;/.test(src),'las bobinas a granel no usan cortadora');
 A(/capC:hC\*rCi\*ef\.multC/.test(src)&&/Math\.max\(rC\*0\.4,Math\.min\(rC\*2\.5/.test(src),'la capacidad de corte de la semana usa su mezcla, acotada');
 A(/const phi=\(hN_>0&&rC>0\)\?rC\/\(kgN_\/hN_\):1;/.test(src),'los ritmos por producto se normalizan al ritmo demostrado');
 A(/No cambia ningún precio ni ninguna orden/.test(src),'la mezcla es sólo análisis');
 console.log('✓ plan_medio 14e '+n+' ok');}
// 15a: pronóstico con error medido + aporte en cadena
{const m=src.match(/function _pmpPronostico\(x\)\{[\s\S]*?\n\}/);if(!m){console.error('no _pmpPronostico');process.exit(1);}const f=eval('('+m[0]+')');let n=0;const A=(c,t)=>{if(!c){console.error('✗ '+t);process.exit(1);}n++;};const near=(a,b,e)=>Math.abs(a-b)<(e||1e-6);
 let P=f(new Array(24).fill(8000));A(near(P.mejor.F,8000)&&near(P.mejor.e1,0)&&near(P.mejor.e4,0),'serie plana: pronóstico exacto, error 0');
 const sube=[];for(let i=0;i<24;i++)sube.push(4000+i*300);P=f(sube);A(P.mejor.k!=='prom8'&&P.mejor.sesgo<0,'serie que sube: elige un método que pesa lo reciente y marca que pronostica de menos');
 A(P.metodos.prom4.F>P.metodos.prom8.F,'promedio de 4 > promedio de 8 cuando sube');
 P=f([5000,7000,6000]);A(P.mejor.k==='prom8'&&P.K===0&&near(P.mejor.F,6000),'poca historia: promedio simple, sin comparar métodos');
 P=f(sube);A(P.metodos.prom8.bt.length===12&&near(P.metodos.prom8.bt[0].f,(sube.slice(4,12).reduce((a,b)=>a+b,0))/8),'la prueba hacia atrás usa sólo las semanas anteriores');
 const a=[1000,2000,3000,4000,5000,6000,7000,8000];A(near(P.f(a),(6500+4500)/2)||near(P.f(a),6500)||P.f(a)>0,'el método elegido se puede aplicar a la serie de un cliente');
 A(/const cad=\[\];\{let prev=base,prevR=_pmpCalc\(\[\],true\),pref=\[\];/.test(src)&&/ahora frena extrusión/.test(src),'aporte en cadena con motivo cuando no suma');
 A(/const pistasDe=pr=>/.test(src)&&/Math\.min\(p2,2\)/.test(src),'pistas: ficha de la bobina, cortadora 1 hasta 2');
 console.log('✓ plan_medio 15a '+n+' ok');}
// 15b: planificar para la meta
{const m=src.match(/function _pmpDemMeta\(meses,fc,cub\)\{[\s\S]*?\n\}/);if(!m){console.error('no _pmpDemMeta');process.exit(1);}const f=eval('('+m[0]+')');let n=0;const A=(c,t)=>{if(!c){console.error('✗ '+t);process.exit(1);}n++;};const near=(a,b)=>Math.abs(a-b)<1e-6;
 let d=f([{falta:9000,w:[10,40,40,0,0]}],[1000,8000,8000,8000,8000],[1,1,1,0,0]);
 A(near(d[0],1000)&&near(d[1],4000)&&near(d[2],4000),'lo que falta de la meta se reparte por horas de las semanas del mes');
 A(near(d[3],8000)&&near(d[4],8000),'fuera del mes con meta sigue el pronóstico');
 A(near(d.reduce((a,b)=>a+b,0),9000+16000),'no se pierde ni se duplica demanda');
 d=f([{falta:6000,w:[0,30,15,0]},{falta:12000,w:[0,0,15,30]}],[0,8000,8000,8000],[0,1,1,1]);A(near(d[2],6000*15/45+12000*15/45)&&near(d[1],4000)&&near(d[3],8000),'semana partida entre dos meses con meta');
 d=f([],[5,6],[0,0]);A(near(d[0],5)&&near(d[1],6),'sin metas = pronóstico');
 A(/pmpBaseDem\(\\'meta\\'\)/.test(src)&&/Lo que viene: el mercado/.test(src)&&/Lo que puedo: la planta/.test(src),'selector y las tres cifras');
 console.log('✓ plan_medio 15b '+n+' ok');}
// 15c: costo de la hora desde Sueldos
{const m=src.match(/function _pmpCostoAcc\(a,CH,nExt\)\{[\s\S]*?\n  return \{costo:Math\.round\(CH\.cor\[th\]\)\};\}/);if(!m){console.error('no _pmpCostoAcc');process.exit(1);}const PMP_TH={cortador:'n',cort_maq:'n',sab_corte:'x',ext_horas:'x',feriado:'f'};const f=eval('('+m[0]+')');let n=0;const A=(c,t)=>{if(!c){console.error('✗ '+t);process.exit(1);}n++;};
 const CH={cor:{n:11000,x:17000,f:23000},ext:{n:12000,x:18000,f:24000}};
 A(f({t:'cortador'},CH,3).costo===11000,'cortador: hora normal por defecto');A(f({t:'cortador',th:'x'},CH,3).costo===17000,'cortador con hora extra');
 A(f({t:'sab_corte'},CH,3).costo===17000,'sábado: hora extra por defecto');A(f({t:'ext_horas'},CH,3).costo===6000,'extrusión: hora-máquina = hora-persona ÷ extrusoras');
 const fe=f({t:'feriado',th:'n'},CH,3);A(fe.costo===23000&&fe.costoE===8000,'feriado: siempre al 100 %, corte y extrusión por separado');
 const me=src.match(/function _pmpEfectos\(acc,N,ctx\)\{[\s\S]*?\n\}/);const ef=eval('('+me[0]+')');const E=ef([{t:'feriado',f:'2026-11-20',sec:'ambos',costo:23000,costoE:8000}],4,{fers:[{f:'2026-11-20',w:1,hC:30,hE:72}]});A(E[1].costo===30*23000+72*8000,'el feriado usa el costo propio de extrusión');
 A(/if\(k==='costo'&&PMP_ACC\[a\.t\]\.u==='h'\)a\.cm=true;/.test(src)&&/\|\|a\.cm\)return;/.test(src),'un costo cargado a mano no se pisa');
 console.log('✓ plan_medio 15c '+n+' ok');}
// 15d: horas extra de cortadores y coherencia de qué frena
{const me=src.match(/function _pmpEfectos\(acc,N,ctx\)\{[\s\S]*?\n\}/);const ef=eval('('+me[0]+')');let n=0;const A=(c,t)=>{if(!c){console.error('✗ '+t);process.exit(1);}n++;};
 const E=ef([{t:'hx_corte',v:15,desde:1,hasta:2,costo:17000}],4,{});A(E[1].dHC===15&&E[2].costo===255000&&E[3].dHC===0,'horas extra de cortadores: horas de corte con su costo');
 A(/hx_corte:\{n:'Horas extra de los cortadores'/.test(src)&&/cortador:\{n:'Tomar o reasignar un cortador'/.test(src),'tomar un cortador y horas extra son acciones distintas');
 A(/hx_corte:'x'/.test(src),'las horas extra se costean al 50 %');
 A(/el corte alcanza: lo que frena es extrusión/.test(src)&&/l:'Qué frena'/.test(src),'la meta y el indicador dicen qué sector frena de verdad');
 console.log('✓ plan_medio 15d '+n+' ok');}
// 15e: vista larga
{let n=0;const A=(c,t)=>{if(!c){console.error('✗ '+t);process.exit(1);}n++;};
 A(/function _pmpCalcLargo\(\)\{[\s\S]*?finally\{PMP\.N=N0;PMP\.memo=m0;PMP\._crec=0;\}/.test(src),'la vista larga restaura el horizonte y el caché de las 8 semanas aunque falle');
 A(/Math\.pow\(1\+crec_\/100,s\.i\/4\.345\)/.test(src),'crecimiento mensual compuesto por semana');
 A(/a\.hasta>=N0-1\)&&a\.t!=='pedido'&&a\.t!=='feriado'\?\{hasta:25\}/.test(src),'las acciones que llegan al final del plan siguen en la vista larga');
 A(/function _pmpPorMes\(R,max\)/.test(src)&&/const G_=_pmpPorMes\(R,4\)/.test(src),'un solo agrupador por mes para las dos vistas');
 console.log('✓ plan_medio 15e '+n+' ok');}
// 15f: energía en el resultado del plan
{let n=0;const A=(c,t)=>{if(!c){console.error('✗ '+t);process.exit(1);}n++;};
 A(/b\.energia=b\.cortado\*eKg;/.test(src)&&/b\.res=b\.margen-b\.energia-b\.fijo-b\.costoExtra;/.test(src),'el resultado descuenta la energía por kilo entregado');
 A(/const eKg=mm_\('eKg',\(\)=>\{try\{const E=_cstEnergiaKg\(\);/.test(src),'un solo dato de energía: el del costo estándar');
 A(/mkgP=\(v\.venta-v\.costo\)\/v\.kg-eKg;/.test(src),'el margen por producto es neto de energía');
 A(!/sb\.from\('(energia|ene)[a-z_]*'\)\.(insert|update|upsert|delete)/.test(src.slice(src.indexOf('const PMP='),src.indexOf('function oeeDias'))),'el plan no escribe en tablas de energía');
 console.log('✓ plan_medio 15f '+n+' ok');}
// 15g: gráfico de tres barras
{let n=0;const A=(c,t)=>{if(!c){console.error('✗ '+t);process.exit(1);}n++;};
 A(/function _pmpChart\(B,Bb,wip0\)\{/.test(src)&&/_pmpChart\(B,Rb_\?Rb_\.B:null,R\.wip0\)/.test(src),'el gráfico recibe la planta sin plan y el stock de bobinas');
 A(!/el % es la carga del corte/.test(src),'el gráfico ya no usa un porcentaje ambiguo');
 A(/fila\('<b>Puedo cortar<\/b>'/.test(src)&&/fila\('<b>Puedo extruir<\/b>'/.test(src)&&/bobinas en stock al empezar/.test(src),'la tabla dice qué se puede cortar y extruir');
 A(/da capacidad para /.test(src),'cada acción dice qué capacidad agrega');
 console.log('✓ plan_medio 15g '+n+' ok');}
// 15h: la semana en palabras
{const m=src.match(/function _pmpExplicaSemana\(b,wIni,base\)\{[\s\S]*?\n\}/);if(!m){console.error('no _pmpExplicaSemana');process.exit(1);}const f=eval('('+m[0]+')');let n=0;const A=(c,t)=>{if(!c){console.error('✗ '+t);process.exit(1);}n++;};
 const b0={fr:1,arr:1000,firme:2000,pron:6000,aCortar:9000,capE:8000,capC:7000,cortado:7000,bkl:2000,wip:3000,cuello:'corte'};
 let x=f(b0,2000,null);A(x.tit==='frena el corte'&&/más extrusión no entrega nada más/.test(x.txt)&&/10,0 t/.test(x.txt),'frena el corte: lo dice y suma stock + extrusión');
 x=f({...b0,capC:12000,cortado:8500,bkl:500,wip:0,cuello:'extrusion'},500,null);A(x.tit==='frena extrusión'&&/más cortadores no entregan nada más/.test(x.txt),'frena extrusión');
 x=f({...b0,cuello:'ambos',wip:0},0,null);A(x.tit==='frenan los dos'&&/hay que subir corte y extrusión juntos/.test(x.txt),'frenan los dos: explica por qué y qué hacer');
 x=f({...b0,capC:12000,capE:12000,cortado:9000,bkl:0,cuello:null},0,null);A(x.tit==='se hace todo'&&/se entrega todo/.test(x.txt),'se hace todo');
 x=f({fr:0,capC:0,capE:0,aCortar:3400,arr:0,firme:3400,pron:0,cortado:0,bkl:3400,wip:4100,cuello:'corte'},4100,null);A(x.tit==='sin horas','semana sin horas');
 x=f(b0,2000,{cortado:5000});A(/sin el plan serían 5,0 t/.test(x.txt),'compara con plan y sin plan');
 A(/Cómo se lee, y qué pasa cada semana/.test(src),'las reglas de lectura están en pantalla');
 console.log('✓ plan_medio 15h '+n+' ok');}
// 15i: caja del plan
{const m=src.match(/function _pmpCajaSemanas\(items,lun0S,N,hoyS,vencAlDia\)\{[\s\S]*?\n\}/);if(!m){console.error('no _pmpCajaSemanas');process.exit(1);}const f=eval('('+m[0]+')');let n=0;const A=(c,t)=>{if(!c){console.error('✗ '+t);process.exit(1);}n++;};
 const it=[{f:'2026-11-10',k:'pagComp',m:100},{f:'2026-11-15',k:'cobDoc',m:50},{f:'2026-11-16',k:'cobDoc',m:70},{f:'2026-11-24',k:'pagDeuda',m:30},{f:'2027-02-01',k:'cobDoc',m:999},{f:'2026-11-17',k:'cobDoc',m:0}];
 let S=f(it,'2026-11-09',8,'2026-11-15',false);
 A(S.venc.pagComp===100&&!S.W[0].pagComp,'lo vencido queda aparte, fuera de las semanas');
 A(S.W[0].cobDoc===50&&S.W[1].cobDoc===70&&S.W[2].pagDeuda===30,'cada monto cae en la semana de su fecha');
 A(S.W.every(w=>(w.cobDoc||0)<900),'lo que vence después del horizonte no entra');
 S=f(it,'2026-11-09',8,'2026-11-15',true);A(S.W[0].pagComp===100&&S.venc.pagComp===100,'«ponerme al día» lo pone en la primera semana');
 A(/fcItemsProyectados\(finS\)/.test(src)&&/ccSaldos\(\)/.test(src),'la caja del plan parte del Flujo de caja y del saldo real de las cuentas');
 const seg=src.slice(src.indexOf('function _pmpCaja(R){'),src.indexOf('function _pmpMesesCard'));A(!/sb\.from\(/.test(seg),'la caja del plan no escribe ni lee tablas por su cuenta');
 console.log('✓ plan_medio 15i '+n+' ok');}
// 15j: solapas por área y falta por sector
{const m=src.match(/function _pmpFaltaSector\(W\)\{[\s\S]*?\n\}/);if(!m){console.error('no _pmpFaltaSector');process.exit(1);}const f=eval('('+m[0]+')');let n=0;const A=(c,t)=>{if(!c){console.error('✗ '+t);process.exit(1);}n++;};const near=(a,b)=>Math.abs(a-b)<1e-6;
 let X=f([{firme:1000,pron:8000,capC:7700,capE:7800},{firme:0,pron:8600,capC:7700,capE:7800}]);A(near(X.dem,8800)&&near(X.fC,1100)&&near(X.fE,1000),'faltan los dos sectores: corte 1,1 t y extrusión 1,0 t');
 X=f([{firme:0,pron:7000,capC:7700,capE:6500}]);A(X.fC===0&&near(X.fE,500),'sólo falta extrusión');
 X=f([{firme:0,pron:5000,capC:7700,capE:7800}]);A(X.fC===0&&X.fE===0,'la capacidad cubre la demanda');
 A(/const SEC=\{res:'',com:'',pro:'',eco:'',fin:''\}/.test(src)&&/body\.innerHTML=_pmpTabs\(tab,R\)\+selDem\+(banProp\+)?SEC\[tab\];/.test(src),'el plan se muestra por solapa de área');
 A(/Corte, y extrusión detrás/.test(src)&&/si se suma corte por más que eso, pasa a frenar extrusión/.test(src),'avisa que el otro sector viene detrás');
 console.log('✓ plan_medio 15j '+n+' ok');}
// 19a: demanda = lo que piden
{const fs=require('fs');const src=fs.readFileSync(process.argv[2],'utf8');const f=eval('('+src.match(/function _pmpSerieAjustada\(.*\}/)[0]+')');let n=0;const A=(c,t)=>{if(!c){console.error('✗ '+t);process.exit(1);}n++;};
 let r=f([8000,9000,3400],[1,1,0.6],2500);A(Math.abs(r.serie[2]-(3400/0.6+2500))<1e-6&&r.serie[0]===8000&&r.cortas===1&&r.venc===2500,'semana corta a semana completa + lo que quedó sin entregar');
 r=f([8000,2000],[1,0.2],0);A(Math.abs(r.serie[1]-4000)<1e-6,'el ajuste tiene piso: nunca más que duplicar');
 r=f([8000,3400],null,0);A(r.serie[1]===3400&&r.cortas===0,'sin calendario no ajusta');
 A(/borr\[x\.w\]\+=x\.kg/.test(src)&&/-fi-fb\)\+fb\+ef\.demKg/.test(src),'los borradores entran en la demanda sin sumarse dos veces con el pronóstico');
 console.log('✓ plan_medio 19a '+n+' ok');}
// 19d: pedidos abiertos repartidos
{const fs=require('fs');const src=fs.readFileSync(process.argv[2],'utf8');const f=eval('('+src.match(/function _pmpRepartir\(.*\}/)[0]+')');let n=0;const A=(c,t)=>{if(!c){console.error('✗ '+t);process.exit(1);}n++;};
 let r=f(1400,6,8,true);A(r.partes.length===7&&Math.abs(r.partes[0].kg-200)<1e-9&&r.fuera===0,'abierto: parejo entre hoy y su fecha');
 r=f(1000,9,8,true);A(r.partes.length===8&&Math.abs(r.partes[0].kg-100)<1e-9&&Math.abs(r.fuera-200)<1e-9,'lo que cae después del horizonte queda fuera');
 r=f(500,3,8,false);A(r.partes.length===1&&r.partes[0].w===3&&r.partes[0].kg===500,'pedido normal: entero en su semana');
 r=f(500,9,8,false);A(r.partes.length===0&&r.fuera===500,'normal fuera del horizonte');r=f(500,0,8,true);A(r.partes.length===1&&r.partes[0].w===0,'abierto que vence esta semana no se reparte');
 console.log('✓ plan_medio 19d '+n+' ok');}
// 20a: acciones comerciales
{const fs=require('fs');const src=fs.readFileSync(process.argv[2],'utf8');const ef=eval('('+src.match(/function _pmpEfectos\([^)]*\)\{[\s\S]*?\n\}/)[0]+')');let n=0;const A=(c,t)=>{if(!c){console.error('✗ '+t);process.exit(1);}n++;};
 const E=ef([{t:'cli_nuevo',v:500,desde:2,hasta:7,costo:1000},{t:'cli_mas',cli:'7',v:20,desde:1,hasta:7},{t:'cli_baja',cli:'9',desde:1,hasta:3},{t:'cli_rec',cli:'5',v:300,desde:4,hasta:4,off:true}],8,{cliFc:{7:1000,9:400}});
 A(E[0].demKg===0&&E[1].demKg===200-400&&E[2].demKg===500+200-400&&E[4].demKg===700&&E[2].costo===1000,'clientes: nuevo suma kilos, más = % de su pronóstico, baja resta su pronóstico; apagada no cuenta');
 A(/g:'com'/.test(src)&&/bot\('com'\)/.test(src)&&/Math\.max\(0,Math\.max\(0,F\*/.test(src),'fila Comercial en el plan de acción; la demanda no queda negativa');
 console.log('✓ plan_medio 20a '+n+' ok');}
// 21d: adelanta
{const fs=require('fs');const src=fs.readFileSync(process.argv[2],'utf8');const f=eval('('+src.match(/function _pmpAdelanta\(.*\}/)[0]+')');let n=0;const A=(c,t)=>{if(!c){console.error('✗ '+t);process.exit(1);}n++;};
 const P=[{cortado:6400},{cortado:9700},{cortado:8400}],C2=[{cortado:7000},{cortado:9100},{cortado:8400}];
 A(f(P,C2,0,0)===600&&f(P,C2,0,2)===600&&f(P,C2,1,1)===0&&f(P,C2,null,null)===0,'adelanta = kilos de más en las semanas de la acción (lo que después se corta de menos no resta)');
 A(/adelanta '\+t\(cd\.adel\)/.test(src)&&/Esta semana todavía frena/.test(src),'se muestra «adelanta» y la nota de esta semana');
 console.log('✓ plan_medio 21d '+n+' ok');}
