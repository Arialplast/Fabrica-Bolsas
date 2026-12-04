// 04a: la llegada de MP explica el atraso típico del proveedor y una compra confirmada se planifica con la prometida
const fs=require('fs');const s=fs.readFileSync(process.argv[2],'utf8');
let ok=true;const t=(n,c)=>{if(!c){ok=false;console.error('✗ '+n);}else console.log('✓ '+n);};
const fn=n=>{const i=s.indexOf('function '+n+'(');return s.slice(i,s.indexOf('\nfunction ',i+5));};
const F=new Function('C',fn('_ocmpConfirmada')+'\n'+fn('_ocmpLlegaTxt')+';return {_ocmpConfirmada,_ocmpLlegaTxt};')({ocmp_conf:[{orden_id:6,confirmada_el:'2026-12-04T12:00:00Z'}]});
t('explica el atraso',F._ocmpLlegaTxt({prometida:'2026-12-04',atraso:1,fecha:new Date('2026-12-05T06:00:00'),pc:'PC-00006'})==='prometida 04/12 · este proveedor suele atrasarse 1 día → 05/12');
t('confirmada lo dice',/confirmada por el proveedor/.test(F._ocmpLlegaTxt({prometida:'2026-12-04',atraso:0,confirmada:true,fecha:new Date('2026-12-04T06:00:00')})));
t('lee la confirmación',!!F._ocmpConfirmada(6)&&!F._ocmpConfirmada(7));
t('confirmada = sin atraso en el plan',/atr=conf\?0:Math\.max\(0,s\.atraso\|\|0\)/.test(s));
t('la tarjeta muestra el porqué',/_ocmpLlegaTxt\(c\)/.test(s));
process.exit(ok?0:1);
