// 18c: compuerta de tolerancia del costo — un salto del $/kWh no entra sin aprobación; misma cifra en todas las PC
const fs=require('fs');const s=fs.readFileSync(process.argv[2],'utf8');
const fn=n=>{const i=s.indexOf('function '+n+'(');if(i<0)throw new Error('falta '+n);return s.slice(i,s.indexOf('\nfunction ',i+5));};
global.localDate=()=>'2026-12-18';global.CAU_TOL={ene_precio_kwh:0.10,ene_kwh_kg:0.15};
eval(['_cauRef','_cauPend','_cauUsar'].map(fn).join('\n').replace(/^function (\w+)/gm,'global.$1=function $1'));
let ok=true;const A=(v,m)=>{if(!v){ok=false;console.log('✗',m);}};
global.C={controles_valores:[]};
A(_cauUsar('ene_precio_kwh',152)===152,'sin historia usa el valor nuevo');
A(_cauUsar('ene_precio_kwh',null)===null,'sin nada devuelve null (cae a configuración)');
C.controles_valores=[{clave:'ene_precio_kwh',fecha:'2026-12-08',valor:'287.3',aprobado:true}];
A(_cauUsar('ene_precio_kwh',152)===287.3,'el salto de 287 a 152 NO entra al costo');
A(_cauUsar('ene_precio_kwh',300)===300,'un cambio normal (+4,4 %) sí entra');
A(_cauUsar('ene_precio_kwh',null)===287.3,'una PC sin cálculo usa el aprobado de la base (no la configuración)');
C.controles_valores.push({clave:'ene_precio_kwh',fecha:'2026-12-18',valor:'152',aprobado:false,id:9});
A(_cauPend('ene_precio_kwh').id===9,'queda pendiente de aprobación');
C.controles_valores[1].aprobado=true;A(_cauUsar('ene_precio_kwh',152)===152,'aprobado a mano, entra');
A(/try\{const g=_cauUsar\('ene_precio_kwh',raw\);if\(g>0\)return g;\}/.test(s)&&/try\{const g=_cauUsar\('ene_kwh_kg',kA\);if\(g>0\)kA=g;\}/.test(s),'el costo pasa por la compuerta');
A(/try\{await _cauCargar\(true\);\}catch\(e\)\{\}   \/\/ 18c/.test(s),'se carga en reload antes de calcular costos');
console.log(ok?'OK controles_18c':'FAIL controles_18c');process.exit(ok?0:1);
