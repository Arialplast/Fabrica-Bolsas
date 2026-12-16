// 16a: Plan de 8 semanas — la semana en curso muestra lo ya hecho desde el lunes (entregado en la 1ª barra, cortado en la 3ª)
const fs=require('fs');const s=fs.readFileSync(process.argv[2],'utf8');
const fn=n=>{const i=s.indexOf('function '+n+'(');return s.slice(i,s.indexOf('\nfunction ',i+5));};
function lunesDeHoy(){const d=new Date();d.setHours(0,0,0,0);const day=d.getDay();d.setDate(d.getDate()-(day===0?6:day-1));return d;}
const localDate=(d)=>{d=d?new Date(d):new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};
const addDays=(d,n)=>{const r=new Date(d);r.setDate(r.getDate()+n);return r;};const escapeHtml=x=>String(x);
const _pmpKgPaq=p=>p?p.kg:0;
const lun=localDate(lunesDeHoy()),hoy=localDate();
const PMP={d:{bobAll:[{f:lun,kg:1000},{f:hoy,kg:600},{f:'2020-01-01',kg:999}],hecho:{cor:2700,nBob:111}},ult:null};
const C={productos:[{id:1,kg:2}],remitos:[{fecha:hoy,remito_lineas:[{producto_id:1,cantidad_paquetes:500}]},{fecha:'2020-01-01',remito_lineas:[{producto_id:1,cantidad_paquetes:9999}]},{fecha:hoy,estado:'anulado',remito_lineas:[{kg_reales:5000}]}]};
eval(fn('_pmpHecho')+'\n'+fn('_pmpChart'));
let ok=true;const chk=(c,m)=>{if(!c){ok=false;console.log('✗',m);}};
const H=_pmpHecho();chk(H.cor===2700&&H.ext===1600&&H.ent===1000,'hecho: '+JSON.stringify(H));
const mk=(i,o)=>Object.assign({i,ini:addDays(lunesDeHoy(),7*i),arr:0,firme:2000,pron:1000,aCortar:3000,capE:4000,capC:3300,cortado:3000,bkl:0,wip:500,fr:i?1:0.5,cuello:null},o);
const svg=_pmpChart([mk(0),mk(1,{capC:7000})],null,800);
chk(/ya cortado desde el lunes: 2,7 t/.test(svg)&&/ya entregado desde el lunes: 1,0 t/.test(svg),'segmentos de lo hecho');
chk(/>6,0<\/text>/.test(svg)&&/>4,0<\/text>/.test(svg),'números arriba = hecho + desde hoy (corte 6,0 · hay que hacer 4,0)');
chk(/se entrega 4,0 t/.test(svg)&&/se entrega 3,0 t/.test(svg),'se entrega: semana en curso suma lo entregado');
chk((svg.match(/ya cortado desde el lunes:/g)||[]).length===1,'sólo la semana en curso');
PMP.d.hecho=null;const svg2=_pmpChart([mk(0)],null,800);chk(!/ya cortado desde/.test(svg2),'sin dato de corte no dibuja');
console.log(ok?'OK pmp_hecho_semana':'FAIL pmp_hecho_semana');process.exit(ok?0:1);
