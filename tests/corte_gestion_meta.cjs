// 17g: tablero de corte — meta de OEE demostrada y mejoras cortadas por el próximo cuello, en t y $
const fs=require('fs');const s=fs.readFileSync(process.argv[2],'utf8');
const fn=n=>{const i=s.indexOf('function '+n+'(');return s.slice(i,s.indexOf('\nfunction ',i+5));};
let PMP={};eval(['_cgMeta','_cgPlanCtx','_cgPalanca'].map(fn).join('\n'));
let ok=true;const A=(c,m)=>{if(!c){ok=false;console.log('✗',m);}};
const D=o=>o.map(x=>({dispH:x[0],oee:x[1]}));
let M=_cgMeta(D([[10,.30],[10,.42],[12,.48],[9,.52],[11,.38],[3,.95],[0,null]]));
A(Math.abs(M.m-.55)<1e-9&&/mejores días: 48 %, piso 55 %/.test(M.txt),'meta con piso 55 % y sin contar días cortos: '+JSON.stringify(M));
M=_cgMeta(D([[10,.6],[10,.7],[10,.72],[10,.65],[10,.9]]));A(Math.abs(M.m-.72)<1e-9,'meta = percentil 80 de días con turno: '+M.m);
A(_cgMeta(D([[10,.5]])).m===.65,'pocos días: 65 %');
A(_cgPlanCtx()===null,'sin plan abierto: null');
PMP.ultFirme={F:9000,demPctM:0,B:[{},{capC:7000,capE:8000,cortado:7000,margen:7000*900,energia:7000*100},{capC:7000,capE:8000,cortado:7000,margen:7000*900,energia:7000*100}]};
const X=_cgPlanCtx();A(Math.abs(X.techo-8000/7000)<1e-9&&X.cuello==='extrusión'&&Math.abs(X.mgKg-800)<1e-9,'contexto del plan '+JSON.stringify(X));
const h=_cgPalanca('Subir OEE',.8,X);A(/\+80 % de bolsas/.test(h)&&/sirve sólo hasta <b>\+14 %<\/b>: ahí frena extrusión/.test(h)&&/\+1,0 t por semana/.test(h)&&/\$ 800 mil de contribución/.test(h),'palanca cortada: '+h);
const h2=_cgPalanca('x',.8,{capC:9000,capE:8000,dem:9500,techo:8000/9000,cuello:'extrusión',mgKg:800});A(/Hoy no suma/.test(h2),'si corte ya supera a extrusión, no suma');
console.log(ok?'OK corte_gestion_meta':'FAIL corte_gestion_meta');process.exit(ok?0:1);
