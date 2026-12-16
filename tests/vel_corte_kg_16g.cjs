const fs=require('fs');const src=fs.readFileSync(process.argv[2],'utf8');
let ok=0,bad=0;const t=(c,m)=>{if(c)ok++;else{bad++;console.log('FAIL',m);}};
const i=src.indexOf('function _velPistasMaq');eval(src.slice(i,src.indexOf('function _velMaqNom',i)));
const P=[{maquina:1,dia:'2026-12-15',minutos:400,golpes:12000,bolsas:24000,g1:0,g2:0,g3:12000,g4:12000,kg:'610.5'},
 {maquina:2,dia:'2026-12-15',minutos:500,golpes:15000,bolsas:60000,g1:15000,g2:15000,g3:15000,g4:15000,kg:'420.25'},
 {maquina:1,dia:'2026-12-16',minutos:100,golpes:3000,bolsas:6000,g1:0,g2:0,g3:3000,g4:3000,kg:'150'}];
const R=_velPistasMaq(P);
t(R.length===2&&R[0].maq===1&&R[1].maq===2,'una por cortadora (antes se sumaban con el nombre de la primera)');
t(R[0].b===30000&&Math.abs(R[0].kg-760.5)<1e-9&&R[0].mins===500&&R[0].desde==='2026-12-15','C1: bolsas, kg y minutos');
t(R[1].gp.join()==='15000,15000,15000,15000','golpes por pista');
t(_velPistasMaq([{maquina:1,dia:'2026-12-15',golpes:1,bolsas:1,minutos:1}])[0].kg===null,'sin columna kg (función vieja): null, no 0');
t(/Corte · producción por día/.test(src),'sección producción por día (16h)');
console.log(ok+' ok, '+bad+' fallas');process.exit(bad?1:0);
