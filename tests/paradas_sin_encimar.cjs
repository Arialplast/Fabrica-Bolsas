// 11a: _parMinCorregir no alarga una fila más allá del comienzo de la siguiente de la misma máquina
const fs=require('fs');const src=fs.readFileSync(process.argv[2],'utf8');let n=0;const A=(c,t)=>{if(!c){console.error('✗ '+t);process.exit(1);}n++;};
const fn=nm=>{const m=src.match(new RegExp('function '+nm+'\\([^)]*\\)\\{[\\s\\S]*?\\n\\}'));if(!m)throw new Error('no '+nm);return m[0];};
eval([fn('_parMotivoDe'),fn('_parMinCorregir')].join('\n').replace(/function (\w+)\(/g,'globalThis.$1=function('));
const iso=s=>new Date(s).toISOString();
// parada real del PLC: 02:00 → 13:00 (660 min). Dos filas con motivo: una a las 02:00 (cargada en curso, hasta 02:10) y otra a las 05:00
const rows=[{id:1,area:'extrusion',maquina_id:1,desde:iso('2026-11-19T02:00:00'),hasta:iso('2026-11-19T02:10:00'),minutos:10},{id:2,area:'extrusion',maquina_id:1,desde:iso('2026-11-19T05:00:00'),hasta:iso('2026-11-19T05:05:00'),minutos:5}];
const P=[{ext:1,k:iso('2026-11-19T02:00:00'),desde:iso('2026-11-19T02:00:00'),hasta:iso('2026-11-19T13:00:00'),min:660}];
let L=_parMinCorregir(rows,'extrusion',P);A(L.length===1&&L[0].id===1&&L[0].hasta===iso('2026-11-19T05:00:00')&&L[0].minutos===180,'la fila 1 se alarga sólo hasta que empieza la fila 2 (180 min, no 660)');
// sin otra fila después: se alarga hasta el fin real
L=_parMinCorregir([rows[0]],'extrusion',P);A(L.length===1&&L[0].minutos===660,'sola: se alarga hasta el fin real (como antes)');
// otra máquina no la corta
L=_parMinCorregir([rows[0],{...rows[1],maquina_id:3}],'extrusion',P);A(L[0].minutos===660,'una fila de otra máquina no la corta');
// parada en curso: no se toca
A(_parMinCorregir(rows,'extrusion',[{...P[0],sigue:true}]).length===0,'parada en curso: no se toca');
console.log(n+' ok · 0 fallas');
