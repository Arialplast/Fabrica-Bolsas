// 10g: evolución del año en la ficha de Precios — plan de cada mes, semáforo, aumento vs mezcla
const fs=require('fs');const src=fs.readFileSync(process.argv[2],'utf8');let n=0;const A=(c,t)=>{if(!c){console.error('✗ '+t);process.exit(1);}n++;};
const one=nm=>{const m=src.match(new RegExp('function '+nm+'\\(.*\\}'));if(!m)throw new Error('no '+nm);return m[0];};
const fn=nm=>{const m=src.match(new RegExp('function '+nm+'\\([^)]*\\)\\{[\\s\\S]*?\\n\\}'));if(!m)throw new Error('no '+nm);return m[0];};
globalThis.C={metas_mes:[{mes:'2027-01',clave:'venta',valor:115236000},{mes:'2027-01',clave:'kg',valor:36000},{mes:'2027-01',clave:'margen',valor:49104000},{mes:'2027-05',clave:'precio_meta',valor:3458}]};
eval([one('_rmMetasDe'),one('_pfSemMes'),fn('_pfDescomp'),one('_pfPlanPk'),one('_pfMetaPk'),one('_pfMesSig'),fn('_pePlanRatioMes')].join('\n').replace(/function (\w+)\(/g,'globalThis.$1=function('));
const near=(a,b,e=0.01)=>Math.abs(a-b)<e;
A(near(_pfPlanPk('2027-01'),3201),'plan de enero = venta ÷ kilos de las metas ($ 3.201)');
A(_pfPlanPk('2027-02')==null,'mes sin metas: sin plan');A(_pfMetaPk('2027-05')===3458,'Meta del mes desde metas_mes');
A(near(_pePlanRatioMes('precio_kg','2027-01'),3201)&&near(_pePlanRatioMes('margen_kg','2027-01'),1364)&&near(_pePlanRatioMes('margen_pct','2027-01'),42.611,0.01),'Plan de empresa juzga precio/margen contra el plan del mes');
A(_pfSemMes(3201,3201)==='ok'&&_pfSemMes(3150,3201)==='aviso'&&_pfSemMes(3100,3201)==='mal'&&_pfSemMes(null,3201)==='sin','semáforo: en plan verde · hasta 2 % abajo amarillo · más abajo rojo');
A(_pfMesSig('2026-12')==='2027-01'&&_pfMesSig('2027-03')==='2027-04','mes siguiente');
// base: cliente A producto 1 a 3000 (1000 kg), cliente B producto 2 a 2500 (1000 kg) → base 2750
const base={'A|1':{kg:1000,v:3e6},'B|2':{kg:1000,v:2.5e6}};
let d=_pfDescomp(base,[{k:'A|1',kg:1000,v:3.06e6},{k:'B|2',kg:1000,v:2.55e6}]);A(near(d.pBase,2750)&&near(d.aum,55)&&near(d.mez,0),'aumento del 2 % a todos, misma mezcla: todo es aumento');
d=_pfDescomp(base,[{k:'A|1',kg:1500,v:4.5e6},{k:'B|2',kg:500,v:1.25e6}]);A(near(d.real,2875)&&near(d.aum,0)&&near(d.mez,125),'mismos precios, más del caro: todo es mezcla');
d=_pfDescomp(base,[{k:'C|9',kg:1000,v:3.5e6}]);A(near(d.aum,0)&&near(d.mez,750),'cliente nuevo (no estaba en la base) cuenta como mezcla');
A(_pfDescomp(base,[])===null,'sin ventas no hay descomposición');
A(/typeof _pePlanRatioMes==='function'\?_pePlanRatioMes\(o\.ind,y\.ym\)/.test(src),'_peAvance usa el plan del mes en los indicadores de relación');
console.log(n+' ok · 0 fallas');
